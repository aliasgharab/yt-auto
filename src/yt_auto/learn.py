"""Adaptive learning, format-agnostic: every new video is a small experiment, and every live video that
under-performs gets a search/CTR experiment of its own. Both learn from the channel's own numbers.

1. LEVERS (before a build). A lever is one choice the writer makes (title style, opening style,
   length...). For each lever this picks an arm by Thompson sampling over the rewards of earlier videos
   of the SAME format that used it (arms with fewer than `min_trials` videos are tried first), and turns
   the picks into plain instructions appended to the writer's guidance. Any builder gets them that way;
   a builder that wants to act on a pick in code (film.py builds titles in code) also receives `levers`.

2. RETITLE (live videos). A live video whose reward is in the bottom of its format after `min_age_days`
   gets a new title in a different style (LLM, grounded in the YouTube search terms that already bring
   viewers). After `evaluate_after_days` the views-per-day after the change are compared with before:
   kept when it helped, reverted when it hurt. The outcome is the reward of that retitle style.

Reward (0..1) of a published video, relative to its own format (so a new format starts fresh), a weighted mix
of one score per platform (learning.platform_weights; user 2026-12-10: grow all three, YouTube first):
   YouTube   views_weight * percentile(72 h views) + retention_weight * percentile(average % viewed)
             (only the views part until the Analytics API has retention, from about day 4)
   TikTok, Instagram   percentile(views 72 h after posting), from Zernio (social.sync_stats)
A platform counts once at least min_comparable videos of the format have its score; the weights of the
platforms a video has are renormalised, so a video posted only to YouTube is still scored.

State: Notion only (runners are ephemeral). Column "Levers" (JSON) holds a row's picks and any retitle
experiment; rewards are recomputed from the row's stats on every run.
"""

from __future__ import annotations

import json
import logging
import random
import shutil
from datetime import datetime, timezone

from . import notify

log = logging.getLogger("yt_auto.learn")

COLUMN = "Levers"

DEFAULT_LEVERS: dict[str, dict[str, str]] = {
    "title_style": {
        "explained": "TITLE STYLE: the search formula '<Subject> Explained in Under N Minutes'.",
        "curiosity": "TITLE STYLE: a curiosity gap that teases the surprising outcome without giving it away "
                     "(e.g. 'The moth that stopped a Harvard computer'). Honest, no clickbait lies.",
        "stakes": "TITLE STYLE: lead with the concrete stakes or one striking number "
                  "(e.g. 'The 125 million dollar unit mistake').",
        "question": "TITLE STYLE: one direct question the viewer needs answered "
                    "(e.g. 'How did a teenager get the CIA director's email?').",
    },
    "hook_style": {
        "cold_open": "OPENING (first 3 seconds): drop the viewer into the most dramatic moment, mid-action.",
        "question": "OPENING (first 3 seconds): ask the one question the whole video answers.",
        "number": "OPENING (first 3 seconds): start with the single most striking number or stake.",
        "myth": "OPENING (first 3 seconds): state what everyone believes, then say it is wrong.",
    },
    "length": {
        "tight": "LENGTH: aim for the LOW end of the allowed length; cut anything that does not move the story.",
        "full": "LENGTH: use the full allowed length; add one more concrete detail per act.",
    },
}

DEFAULTS = {
    "enabled": True,
    "views_weight": 0.5,
    "retention_weight": 0.5,
    "min_trials": 2,             # every arm is tried this often before sampling takes over
    "min_comparable": 3,         # fewer scored videos of a format than this -> rewards are not computed yet
    "platform_weights": {"youtube": 1.0, "tiktok": 0.0, "instagram": 0.0},   # config.yaml sets the real mix
    "levers": None,              # override DEFAULT_LEVERS for every format
    "formats": {},               # {fmt: {"levers": {...}}}: per-format levers (a new format brings its own)
    "retitle": {
        "enabled": True,
        "min_age_days": 4,       # retention + search data exist from about day 4
        "max_age_days": 30,
        "below_reward": 0.4,     # candidates: reward under this (bottom ~40 % of the format)
        "per_run": 2,            # at most this many retitles per sweep (~51 quota units each)
        "evaluate_after_days": 5,
        "keep_lift": 0.9,        # views/day after vs before; below this the old title comes back
    },
}


def lcfg(cfg: dict) -> dict:
    user = cfg.get("learning") or {}
    out = {**DEFAULTS, **user}
    out["retitle"] = {**DEFAULTS["retitle"], **(user.get("retitle") or {})}
    out["platform_weights"] = {**DEFAULTS["platform_weights"], **(user.get("platform_weights") or {})}
    return out


def levers_for(cfg: dict, fmt: str) -> dict[str, dict[str, str]]:
    lc = lcfg(cfg)
    per = ((lc.get("formats") or {}).get(fmt) or {}).get("levers")
    return per or lc.get("levers") or DEFAULT_LEVERS


def parse(row: dict) -> dict:
    v = row.get(COLUMN)
    if isinstance(v, dict):
        return dict(v)
    try:
        d = json.loads(v or "{}")
        return d if isinstance(d, dict) else {}
    except ValueError:
        return {}


def dump(d: dict) -> str:
    return json.dumps(d, separators=(",", ":"), sort_keys=True)[:1900]


# ---------------------------------------------------------------- reward

def _fmt(row: dict) -> str:
    return (row.get("Format") or "short").lower()


def _pct_rank(x: float, xs: list[float]) -> float:
    """Share of xs below x (ties count half): 0 = worst, 1 = best."""
    if not xs:
        return 0.5
    below = sum(1 for v in xs if v < x)
    same = sum(1 for v in xs if v == x)
    return (below + 0.5 * same) / len(xs)


def _views72(row: dict) -> float | None:
    from .analytics import cp_views
    v = cp_views(row, "72h")
    return v if v is not None else cp_views(row, "7d")


def _social72(row: dict) -> dict[str, float]:
    from .social import views72
    try:
        return views72(row)
    except Exception:  # noqa: BLE001 - a malformed Crosspost column must not stop the learning loop
        return {}


def rewards(cfg: dict, rows: list[dict]) -> dict[str, float]:
    """{row _id: reward} for every published row with a 72 h score on any platform, scored within its format."""
    lc = lcfg(cfg)
    pw = {p: float(w or 0) for p, w in lc["platform_weights"].items()}
    others = [p for p in pw if p != "youtube" and pw[p] > 0]
    by_fmt: dict[str, list[dict]] = {}
    for r in rows:
        if r.get("Status") in ("Scheduled", "Live") and (_views72(r) is not None or _social72(r)):
            by_fmt.setdefault(_fmt(r), []).append(r)
    out = {}
    for group in by_fmt.values():
        if len(group) < lc["min_comparable"]:
            continue
        yt = [r for r in group if _views72(r) is not None]
        views = [_views72(r) for r in yt]
        rets = [float(r["Avg View %"]) for r in yt if r.get("Avg View %") is not None]
        soc = {p: [s[p] for s in map(_social72, group) if p in s] for p in others}
        for r in group:
            parts = []
            if pw.get("youtube", 0) > 0 and _views72(r) is not None and len(yt) >= lc["min_comparable"]:
                pv = _pct_rank(_views72(r), views)
                if r.get("Avg View %") is not None and len(rets) >= lc["min_comparable"]:
                    w = lc["views_weight"] + lc["retention_weight"]
                    pv = (lc["views_weight"] * pv + lc["retention_weight"] * _pct_rank(float(r["Avg View %"]), rets)) / w
                parts.append((pw["youtube"], pv))
            mine = _social72(r)
            for p in others:
                if p in mine and len(soc[p]) >= lc["min_comparable"]:
                    parts.append((pw[p], _pct_rank(mine[p], soc[p])))
            if parts:
                out[r["_id"]] = round(sum(w * x for w, x in parts) / sum(w for w, _ in parts), 3)
    return out


def arm_stats(cfg: dict, rows: list[dict], fmt: str) -> dict[str, dict[str, dict]]:
    """{lever: {arm: {"n": videos, "sum": reward sum}}} for one format (retitle styles under "retitle")."""
    rw = rewards(cfg, rows)
    stats: dict[str, dict[str, dict]] = {lv: {a: {"n": 0, "sum": 0.0} for a in arms}
                                         for lv, arms in levers_for(cfg, fmt).items()}
    stats["retitle"] = {a: {"n": 0, "sum": 0.0} for a in levers_for(cfg, fmt).get("title_style", {})}
    for r in rows:
        if _fmt(r) != fmt:
            continue
        lv = parse(r)
        score = rw.get(r.get("_id"))
        if score is not None:
            for lever, arm in (lv.get("picks") or {}).items():
                if lever in stats and arm in stats[lever]:
                    stats[lever][arm]["n"] += 1
                    stats[lever][arm]["sum"] += score
        rt = lv.get("retitle") or {}
        if rt.get("lift") is not None and rt.get("style") in stats["retitle"]:
            stats["retitle"][rt["style"]]["n"] += 1
            stats["retitle"][rt["style"]]["sum"] += min(1.0, float(rt["lift"]) / 2)   # lift 1.0 = neutral 0.5
    return stats


def _thompson(arms: dict[str, dict], min_trials: int, rng: random.Random, exclude: set[str] = frozenset()) -> str | None:
    cand = {a: s for a, s in arms.items() if a not in exclude}
    if not cand:
        return None
    fresh = sorted((s["n"], a) for a, s in cand.items() if s["n"] < min_trials)
    if fresh:   # explore: the least-tried arm first (ties: random)
        low = fresh[0][0]
        return rng.choice([a for n, a in fresh if n == low])
    return max(cand, key=lambda a: rng.betavariate(1 + cand[a]["sum"], 1 + cand[a]["n"] - cand[a]["sum"]))


def choose(cfg: dict, rows: list[dict], fmt: str, rng: random.Random | None = None) -> dict[str, str]:
    """{lever: arm} for the next video of `fmt`. {} when learning is off."""
    lc = lcfg(cfg)
    if not lc["enabled"]:
        return {}
    rng = rng or random.Random()
    stats = arm_stats(cfg, rows, fmt)
    return {lv: _thompson(stats[lv], lc["min_trials"], rng) for lv in levers_for(cfg, fmt) if stats.get(lv)}


def instructions(cfg: dict, fmt: str, picks: dict[str, str]) -> str:
    levers = levers_for(cfg, fmt)
    lines = [levers[lv][arm] for lv, arm in picks.items() if lv in levers and arm in levers[lv]]
    if not lines:
        return ""
    return ("THIS VIDEO'S EXPERIMENT (the channel tests one style per lever and learns from views and "
            "watch time; follow these exactly, they override any conflicting style advice above):\n- "
            + "\n- ".join(lines))


def summary(cfg: dict, rows: list[dict], fmt: str) -> list[str]:
    """Human lines: per lever, arms by mean reward (n)."""
    out = []
    for lever, arms in arm_stats(cfg, rows, fmt).items():
        tried = [(s["sum"] / s["n"], a, s["n"]) for a, s in arms.items() if s["n"]]
        if tried:
            tried.sort(reverse=True)
            out.append(f"{lever}: " + ", ".join(f"{a} {m:.2f} (n={n})" for m, a, n in tried))
    return out


# ---------------------------------------------------------------- retitle (live SEO / CTR experiments)

RETITLE_SCHEMA = {"type": "object", "required": ["title"],
                  "properties": {"title": {"type": "string", "description": "the new title, max 70 characters"}}}


def _age_days(row: dict, now: datetime) -> float | None:
    from .analytics import age_hours
    h = age_hours(row, now)
    return None if h is None else h / 24


def _ask_title(cfg: dict, row: dict, current: str, style_text: str) -> str:
    from . import helper
    from .agents import _claude
    prompt = (f"Rewrite the title of a YouTube video that is getting too few views.\n\n"
              f"Current title: {current}\nTopic: {row.get('Topic') or row.get('Title')}\n"
              f"Opening line: {row.get('Hook') or '-'}\n"
              f"YouTube searches that already bring viewers (term (views)): {row.get('Search Terms') or 'none yet'}\n\n"
              f"{style_text}\nRules: max 70 characters; must be true to the video; put the words people search "
              "for near the start; different from the current title; no ALL CAPS, no emoji.")
    res = helper.call_json(prompt, RETITLE_SCHEMA, cfg, "retitle")
    if res is None and shutil.which("claude"):
        try:
            res = _claude(prompt, cfg, RETITLE_SCHEMA)   # itself falls back to opencode free models
        except Exception:  # noqa: BLE001 - claude present but exhausted/broken: forced fallback below still gets a try
            res = None
    if res is None:   # no claude binary on publish runners: free models are the retitle brain there where installed
        res = helper.call_json(prompt, RETITLE_SCHEMA, cfg, "retitle-fallback", force=True)
    if res is None:
        return ""
    return " ".join(str(res.get("title", "")).split())[:100]


def tick(cfg: dict, nc, yt, now: datetime | None = None, ask=None, rng: random.Random | None = None) -> dict:
    """Evaluate finished retitles (keep or revert), then start new ones. yt: the youtube module."""
    lc = lcfg(cfg)
    rc = lc["retitle"]
    out = {"evaluated": 0, "reverted": 0, "started": 0}
    if not (lc["enabled"] and rc["enabled"]):
        return out
    now = now or datetime.now(timezone.utc)
    rng = rng or random.Random()
    rows = nc.query(["Scheduled", "Live"])
    live = [r for r in rows if r.get("Status") == "Live" and r.get("Video ID")]

    for r in live:   # 1. evaluate
        lv = parse(r)
        rt = lv.get("retitle")
        if not rt or rt.get("lift") is not None or r.get("Views") is None:
            continue
        at = datetime.fromisoformat(rt["at"])
        days = (now - at).total_seconds() / 86400
        if days < rc["evaluate_after_days"]:
            continue
        before = float(rt.get("rate_before") or 0)
        after = (float(r["Views"]) - float(rt.get("views_at") or 0)) / days
        lift = after / max(before, 0.1)
        rt.update({"lift": round(lift, 2), "rate_after": round(after, 2), "kept": lift >= rc["keep_lift"]})
        if not rt["kept"]:
            try:
                yt.update_snippet(r["Video ID"], title=rt["from"])
                out["reverted"] += 1
            except Exception as e:  # noqa: BLE001 - the result is still recorded
                log.warning("revert title failed for %s: %s", r["Video ID"], e)
                rt["revert_error"] = str(e)[:200]
        lv["retitle"] = rt
        nc.update_row(r["_id"], {COLUMN: dump(lv)})
        out["evaluated"] += 1
        notify.event("retitle result", f"{rt['from']!r} -> {rt['to']!r}: {lift:.2f}x views/day, "
                     f"{'kept' if rt['kept'] else 'reverted'}")

    rw = rewards(cfg, rows)   # 2. start new ones on the weakest videos
    cands = []
    for r in live:
        age = _age_days(r, now)
        score = rw.get(r["_id"])
        if age is None or not (rc["min_age_days"] <= age <= rc["max_age_days"]) or "retitle" in parse(r):
            continue
        if score is not None and score < rc["below_reward"]:
            cands.append((score, r))
    for score, r in sorted(cands, key=lambda x: x[0])[:rc["per_run"]]:
        fmt = _fmt(r)
        styles = levers_for(cfg, fmt).get("title_style") or DEFAULT_LEVERS["title_style"]
        lv = parse(r)
        current = (lv.get("title") or r.get("Title") or "").strip()
        style = _thompson(arm_stats(cfg, rows, fmt)["retitle"], lc["min_trials"], rng,
                          exclude={(lv.get("picks") or {}).get("title_style", "")})
        if not style or style not in styles:
            continue
        try:
            new = (ask or _ask_title)(cfg, r, current, styles[style])
            if not new or new.lower() == current.lower():
                continue
            yt.update_snippet(r["Video ID"], title=new)
        except Exception as e:  # noqa: BLE001 - try again next sweep
            log.warning("retitle failed for %r: %s", current, e)
            continue
        age_h = _age_days(r, now) * 24
        v72 = _views72(r) or 0.0
        views = float(r.get("Views") or 0)
        rate_before = (views - v72) / ((age_h - 72) / 24) if age_h > 96 else views / max(age_h / 24, 1)
        lv["retitle"] = {"style": style, "from": current, "to": new, "at": now.isoformat(timespec="minutes"),
                         "views_at": views, "rate_before": round(max(rate_before, 0.0), 2), "reward_before": score}
        nc.update_row(r["_id"], {COLUMN: dump(lv)})
        out["started"] += 1
        notify.event("retitle started", f"{current!r} -> {new!r} ({style}, reward {score:.2f})")
    log.info("learn tick: %s", out)
    return out
