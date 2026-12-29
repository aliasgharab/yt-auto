"""Agents around the build pipeline: idea research, video QA, analytics -> "What works" guidance.

All LLM calls are headless `claude -p` on the user's subscription (no API key). Everything that can
be computed deterministically (network signals, ffprobe checks, word counts) is done in Python first
and handed to the model as facts.
"""

import concurrent.futures as cf
import difflib
import hashlib
import json
import os
import re
import string
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from . import helper, script

PROMPTS = Path(__file__).resolve().parent / "prompts"
UA = "yt-auto-research/0.1"


def load_prompt(name: str, **kw) -> str:
    """prompts/<name>.md with $placeholders filled (string.Template; unknown $words are left alone)."""
    return string.Template((PROMPTS / f"{name}.md").read_text()).safe_substitute(**kw)


def _claude(prompt: str, cfg: dict, schema: dict, *, tools: str = "", add_dirs: list[Path] = (),
            cwd: Path | None = None, timeout: int = 900) -> dict:
    """claude -p with structured output. tools="" disables every tool; tools="Read" allows reading
    only (pre-approved, confined to cwd + add_dirs)."""
    llm = cfg["llm"]
    if llm["backend"] != "claude-cli":
        raise ValueError(f"unknown llm backend {llm['backend']}")
    cmd = ["claude", "-p", "--output-format", "json", "--model", llm["model"],
           "--json-schema", json.dumps(schema), "--tools", tools, "--no-session-persistence"]
    if tools:
        cmd += ["--allowedTools", tools]
    for d in add_dirs:
        cmd += ["--add-dir", str(d)]
    try:
        res = subprocess.run(cmd, input=prompt, capture_output=True, text=True, timeout=timeout,
                             cwd=str(cwd) if cwd else None)
        return _parse_claude_output(res)
    except Exception as claude_err:
        # Subscription exhausted (429 usage_limit_reached) or claude missing: opencode's free
        # models answer instead (forced helper call; cloud-hosted, laptop-off). Tool calls
        # (QA vision via Read) cannot be honored that way -- those keep the original error.
        if tools:
            helper._limit_alert(str(claude_err), ok=False)   # no free-model fallback for tool calls
            raise
        obj = helper.call_json(prompt, schema, cfg, "claude-fallback", force=True, reason=str(claude_err))
        if obj is not None:
            return obj
        raise claude_err


def _parse_claude_output(res: subprocess.CompletedProcess) -> dict:
    if res.returncode != 0:
        raise RuntimeError(f"claude CLI failed ({res.returncode}): {(res.stderr or res.stdout)[-2000:]}")
    out = json.loads(res.stdout)
    from . import claudebudget
    claudebudget.add(out)   # weekly budget meter (also covers film._claude_json via this parser)
    if out.get("is_error"):
        raise RuntimeError(f"claude CLI error: {str(out.get('result'))[:2000]}")
    if isinstance(out.get("structured_output"), dict):
        return out["structured_output"]
    return script._extract_json(out.get("result", ""))


# ============================================================================ 1. research
HN_KEYWORDS = ["interrupt", "watchdog timer", "DMA", "bootloader", "RTOS", "context switch", "virtual memory",
               "deadlock", "race condition", "system call", "device driver", "microcontroller", "scheduler",
               "page fault", "firmware"]
SUBREDDITS = ["embedded", "osdev", "arduino", "explainlikeimfive", "learnprogramming"]
ELI5_QUERY = "computer OR memory OR processor OR phone OR chip OR operating system"
YT_QUERIES = ["computer explained shorts", "how does a cpu work shorts", "operating system explained shorts",
              "embedded systems explained shorts", "microcontroller explained shorts"]
NET_BUDGET_S = 45
# films (true tech stories): where people talk about computing history, famous bugs, hacks and disasters
FILM_HN_KEYWORDS = ["computer history", "postmortem", "famous bug", "Y2K", "worm", "hack", "outage", "cryptography",
                    "Apollo guidance computer", "Therac-25", "Unix history", "early internet", "reverse engineering"]
FILM_SUBREDDITS = ["computerscience", "history", "cybersecurity", "programming", "retrocomputing"]
FILM_YT_QUERIES = ["tech history documentary", "how a hacker", "the bug that", "computer history explained",
                   "true story engineering disaster"]


def _get_json(url: str, timeout: float = 8) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "replace"))


def _hn(keyword: str) -> list[dict]:
    since = int(time.time()) - 365 * 86400
    q = urllib.parse.urlencode({"query": keyword, "tags": "story", "hitsPerPage": 6,
                                "numericFilters": f"created_at_i>{since},points>20"})
    hits = _get_json(f"https://hn.algolia.com/api/v1/search?{q}").get("hits", [])
    return [{"source": "hn", "query": keyword, "title": h.get("title") or "",
             "url": f"https://news.ycombinator.com/item?id={h['objectID']}",
             "score": h.get("points") or 0, "comments": h.get("num_comments") or 0} for h in hits]


def _reddit(sub: str) -> list[dict]:
    if sub == "explainlikeimfive":
        q = urllib.parse.urlencode({"q": ELI5_QUERY, "restrict_sr": 1, "sort": "top", "t": "year", "limit": 15})
        path = f"r/{sub}/search.json?{q}"
    else:
        path = f"r/{sub}/top.json?t=month&limit=15"
    data = None
    for host in ("https://www.reddit.com", "https://old.reddit.com"):
        try:
            data = _get_json(f"{host}/{path}")
            break
        except Exception as e:  # reddit often 403s anonymous clients; try the other host once
            err = e
    if data is None:
        raise err
    out = []
    for c in data.get("data", {}).get("children", []):
        d = c.get("data", {})
        if d.get("stickied") or d.get("over_18"):
            continue
        out.append({"source": f"r/{sub}", "title": d.get("title", ""),
                    "url": "https://www.reddit.com" + d.get("permalink", ""),
                    "score": d.get("score", 0), "comments": d.get("num_comments", 0)})
    return out


def _youtube(query: str) -> list[dict]:
    res = subprocess.run([sys.executable, "-m", "yt_dlp", "--flat-playlist", "-J", "--no-warnings",
                          "--socket-timeout", "10", f"ytsearch20:{query}"],
                         capture_output=True, text=True, timeout=40)
    if res.returncode != 0:
        raise RuntimeError(res.stderr[-300:])
    out = []
    for e in json.loads(res.stdout).get("entries") or []:
        dur = e.get("duration")
        url = e.get("url") or f"https://www.youtube.com/watch?v={e.get('id')}"
        is_short = "/shorts/" in url or (dur is not None and dur <= 61)
        out.append({"source": "youtube", "query": query, "title": e.get("title") or "", "url": url,
                    "views": e.get("view_count"), "duration": dur, "short": is_short,
                    "channel": e.get("channel")})
    return out


def gather_signals(budget_s: float = NET_BUDGET_S, film: bool = False) -> tuple[list[dict], list[str]]:
    """Runs every source in parallel under one wall-clock budget. Returns (signals, errors)."""
    hn, subs, yq = (FILM_HN_KEYWORDS, FILM_SUBREDDITS, FILM_YT_QUERIES) if film else (HN_KEYWORDS, SUBREDDITS, YT_QUERIES)
    jobs = ([(f"hn:{k}", _hn, k) for k in hn] + [(f"reddit:{s}", _reddit, s) for s in subs]
            + [(f"yt:{q}", _youtube, q) for q in yq])
    signals, errors = [], []
    ex = cf.ThreadPoolExecutor(max_workers=12)
    futs = {ex.submit(fn, arg): name for name, fn, arg in jobs}
    done, pending = cf.wait(futs, timeout=budget_s)
    for f in done:
        try:
            signals += f.result()
        except Exception as e:
            errors.append(f"{futs[f]}: {type(e).__name__}: {str(e)[:120]}")
    errors += [f"{futs[f]}: timed out" for f in pending]
    ex.shutdown(wait=False, cancel_futures=True)
    return _dedupe_signals(signals), errors


def _dedupe_signals(signals: list[dict]) -> list[dict]:
    seen, out = set(), []
    for s in signals:
        if s["url"] in seen or not s["title"]:
            continue
        seen.add(s["url"])
        out.append(s)
    return out


def format_signals(signals: list[dict], per_source: int = 25) -> str:
    """Compact, ranked text block for the prompt (highest score/views first per source family)."""
    def rank(s):
        return s.get("views") or s.get("score") or 0
    fams = {"hn": [], "reddit": [], "youtube": []}
    for s in signals:
        fams["reddit" if s["source"].startswith("r/") else s["source"]].append(s)
    parts = []
    for fam, items in fams.items():
        items = sorted(items, key=rank, reverse=True)[:per_source]
        if not items:
            parts.append(f"[{fam}] (no data: source unavailable)")
            continue
        parts.append(f"[{fam}]")
        for s in items:
            title = s["title"][:110]
            if fam == "youtube":
                v = s.get("views")
                kind = "Short" if s.get("short") else f"{s.get('duration') or '?'}s video"
                parts.append(f"- {title} | {v if v is not None else '?'} views | {kind} | {s['url']}")
            else:
                parts.append(f"- {title} | {s['source']} | {s['score']} pts, {s['comments']} comments | {s['url']}")
    return "\n".join(parts)


def _norm_title(t: str) -> str:
    return re.sub(r"[^a-z0-9 ]+", "", t.lower().replace("baymax,", "")).strip()


def dedupe_ideas(ideas: list[dict], existing_titles: list[str], n: int, threshold: float = 0.8) -> list[dict]:
    kept, seen = [], [_norm_title(t) for t in existing_titles]
    for idea in ideas:
        t = _norm_title(idea.get("title", ""))
        if not t or any(difflib.SequenceMatcher(None, t, s).ratio() >= threshold for s in seen):
            continue
        seen.append(t)
        kept.append({"title": idea["title"].strip(), "topic": idea.get("topic", "").strip(),
                     "notes": idea.get("notes", "").strip()})
    return kept[:n]


IDEAS_SCHEMA = {
    "type": "object", "required": ["ideas"],
    "properties": {"ideas": {"type": "array", "items": {
        "type": "object", "required": ["title", "topic", "notes"],
        "properties": {"title": {"type": "string", "maxLength": 80}, "topic": {"type": "string"},
                       "notes": {"type": "string"}}}}},
}


def research_ideas(cfg: dict, existing_titles: list[str], n: int, searched: list[str] | None = None) -> list[dict]:
    """Free public signals (HN, Reddit, YouTube search) -> one claude call -> n question-style ideas."""
    fmt = cfg.get("default_format")
    film = fmt in ("film", "toon")
    signals, errors = gather_signals(film=True) if film else gather_signals()
    for e in errors:
        print(f"  [research] source failed: {e}", file=sys.stderr)
    duo = cfg["duo"]
    prompt = load_prompt(
        "research_toon" if fmt == "toon" else "research_film" if film else "research", A=duo["asker"], B=duo["explainer"], niche=" ".join(cfg["channel"]["niche"].split()),
        signals=(format_signals(signals) if signals else "(all sources failed today: rely on the niche)")
        + ("\n\nYOUTUBE SEARCHES THAT ALREADY BRING VIEWERS TO THIS CHANNEL (term (views)); favour adjacent stories:\n"
           + "\n".join(f"- {t}" for t in (searched or [])[:40]) if searched else ""),
        existing="\n".join(f"- {t}" for t in existing_titles[-150:]) or "(none yet)", n=n + 2)
    res = helper.call_json(prompt, IDEAS_SCHEMA, cfg, "research")
    ideas = (res if res and res.get("ideas") else _claude(prompt, cfg, IDEAS_SCHEMA)).get("ideas", [])
    return dedupe_ideas(ideas, existing_titles, n)


# ============================================================================ 3. QA
QA_FRAMES = 6
SCHEMA_QA = {
    "type": "object", "required": ["verdict", "issues", "summary"],
    "properties": {
        "verdict": {"enum": ["pass", "warn", "fail"]},
        "summary": {"type": "string"},
        "issues": {"type": "array", "items": {
            "type": "object", "required": ["frame", "severity", "problem"],
            "properties": {"frame": {"type": "string"}, "severity": {"enum": ["warn", "fail"]},
                           "problem": {"type": "string"}}}},
    },
}
_RANK = {"pass": 0, "warn": 1, "fail": 2}


def _worst(*verdicts: str) -> str:
    return max(verdicts, key=lambda v: _RANK[v], default="pass")


def _words(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+(?:'[a-z]+)?", text.lower().replace("’", "'"))


def srt_text(srt: str) -> str:
    keep = [ln for ln in srt.splitlines()
            if ln.strip() and not ln.strip().isdigit() and "-->" not in ln]
    return " ".join(keep)


def ass_text(ass: str) -> str:
    out = []
    for ln in ass.splitlines():
        if ln.startswith("Dialogue:"):
            out.append(re.sub(r"\{[^}]*\}", "", ln.split(",", 9)[-1]).replace("\\N", " "))
    return " ".join(out)


def word_overlap(script_text: str, caption_text: str) -> float:
    """Fraction of script words (as a multiset) that appear in the captions."""
    s, c = _words(script_text), _words(caption_text)
    if not s:
        return 0.0
    pool = {}
    for w in c:
        pool[w] = pool.get(w, 0) + 1
    hit = 0
    for w in s:
        if pool.get(w, 0) > 0:
            pool[w] -= 1
            hit += 1
    return hit / len(s)


def ffprobe(path: Path) -> dict:
    res = subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams",
                          str(path)], capture_output=True, text=True, timeout=60)
    if res.returncode != 0:
        raise RuntimeError(res.stderr[-500:])
    return json.loads(res.stdout)


def volumedetect(path: Path) -> dict:
    res = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-vn", "-af", "volumedetect",
                          "-f", "null", "-"], capture_output=True, text=True, timeout=120)
    vals = dict(re.findall(r"(mean_volume|max_volume): (-?[\d.]+|-inf) dB", res.stderr))
    return {k: float(v) for k, v in vals.items()}


def _popup_refs(job: Path, sc: dict) -> tuple[list[Path], list[str]]:
    """Popup images the video depends on: ffmpeg_cmd.txt references (authoritative) plus, per script
    line with a popup, popup_XX.png (older renderer) or cards/XX/0000.png (animated renderer)."""
    refs, missing = [], []
    cmdf = job / "ffmpeg_cmd.txt"
    if cmdf.exists():
        marker = f"/{job.name}/"
        for tok in cmdf.read_text().split():
            if marker not in tok or not tok.endswith(".png"):
                continue
            rel = tok.split(marker, 1)[1]  # re-anchor on this job dir, in case it was moved
            if not (rel.startswith("popup_") or rel.startswith("cards/")):
                continue
            p = job / rel
            refs.append(p)
            first = p.parent / "0000.png" if "%" in p.name else p
            if not first.exists():
                missing.append(str(first.relative_to(job)))
    for i, ln in enumerate(sc.get("lines", [])):
        if not ln.get("popup"):
            continue
        cands = [job / f"popup_{i:02d}.png", job / "cards" / f"{i:02d}" / "0000.png"]
        if not any(c.exists() for c in cands):
            missing.append(f"popup for line {i} (popup_{i:02d}.png or cards/{i:02d}/)")
    return refs, sorted(set(missing))


def _job_meta(job: Path) -> dict:
    try:
        return json.loads((Path(job) / "job.json").read_text())
    except (OSError, ValueError):
        return {}


def _job_style(job: Path) -> str:
    return _job_meta(job).get("style") or ""


# ---------------------------------------------------------------- media checks (films, compilations, film cuts)
TITLE_RE = re.compile(r".+ Explained in Under \d+ Minutes?$")


def parse_ebur128(out: str) -> tuple[float | None, float | None, float | None]:
    """(integrated LUFS, true peak dBFS, loudness range LU) from ffmpeg ebur128 stderr text."""
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", out)
    p = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", out)
    lra = re.findall(r"LRA:\s+(-?[\d.]+) LU", out)
    return (float(i[-1]) if i else None), (float(p[-1]) if p else None), (float(lra[-1]) if lra else None)


def ebur_loudness(video: Path) -> tuple[float | None, float | None, float | None]:
    out = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(video), "-af", "ebur128=peak=true", "-f", "null", "-"],
                         capture_output=True, text=True, timeout=600).stderr
    return parse_ebur128(out)


def ebur128(video: Path) -> tuple[float | None, float | None]:
    lufs, peak, _lra = ebur_loudness(video)
    return lufs, peak


def black_gaps(video: Path, duration: float, min_s: float = 2.0, fps: int = 4) -> list[tuple[float, float]]:
    """Stretches longer than min_s where NOTHING in the frame is brighter than near-black (a dropped shot),
    ignoring the last 3 s fade-out. A frame counts as blank by its brightest pixel, not by how much of it is
    dark: chapter cards and headlines are white text on black and must pass (2026-11-25: blackdetect's
    "98% dark" rule failed Taum Sauk's 'PART II / PART III' cards)."""
    out = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(video), "-vf",
                          f"fps={fps},signalstats,metadata=print:key=lavfi.signalstats.YMAX", "-an", "-f", "null", "-"],
                         capture_output=True, text=True, timeout=900).stderr
    ymax = [float(v) for v in re.findall(r"lavfi\.signalstats\.YMAX=([\d.]+)", out)]
    gaps, start = [], None
    for i, y in enumerate(ymax + [255.0]):
        t = i / fps
        if y < 40 and start is None:
            start = t
        elif y >= 40 and start is not None:
            if t - start > min_s and start < duration - 3:
                gaps.append((round(start, 2), round(t, 2)))
            start = None
    return gaps


def palette_letterbox(video: Path, duration: float, n: int = 40, letterbox: bool = True) -> dict:
    """Sampled frames: share of saturated non-red pixels (the look allows ONE red accent) and whether the
    top/bottom letterbox bars are black. Calibrated on Enigma: 0.0% non-red, bars at 0.0 brightness."""
    import numpy as np
    W, H = 192, 108
    worst, bars = 0.0, 0.0
    for k in range(n):
        t = duration * (k + 0.5) / n
        raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.2f}", "-i", str(video), "-frames:v", "1", "-vf",
                              f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, timeout=60).stdout
        if len(raw) != W * H * 3:
            continue
        a = np.frombuffer(raw, np.uint8).reshape(H, W, 3) / 255.0
        mx, mn = a.max(2), a.min(2)
        sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
        hue = np.degrees(np.arctan2(np.sqrt(3) * (a[..., 1] - a[..., 2]), 2 * a[..., 0] - a[..., 1] - a[..., 2])) % 360
        nonred = (sat > 0.35) & (mx > 0.25) & ~((hue < 25) | (hue > 335))
        worst = max(worst, float(nonred.mean()))
        if letterbox and t < duration - 13:   # the title card has no letterbox
            bars = max(bars, float(a[:4].mean()), float(a[-4:].mean()))
    return {"nonred_pct": round(worst * 100, 3), "bar_brightness": round(bars, 3)}


def media_checks(job: Path, fmt: str, style: str, dur: float, add, facts: dict) -> None:
    video = job / "video.mp4"
    meta = json.loads((job / "metadata.json").read_text()) if (job / "metadata.json").exists() else {}
    sc = json.loads((job / "script.json").read_text()) if (job / "script.json").exists() else {}
    lufs, peak = ebur128(video)
    facts.update({"lufs": lufs, "peak_dbfs": peak})
    if lufs is None or not -15.5 <= lufs <= -13.0:
        add("fail", f"loudness {lufs} LUFS (want -14 +/- 1)")
    elif peak is not None and peak > -0.5:
        add("fail", f"audio peak {peak} dBFS (clipping risk, want <= -0.5)")
    else:
        add("ok", f"loudness {lufs} LUFS, peak {peak} dBFS")
    cov = meta.get("speech_coverage")
    if fmt == "film":
        if cov is None:
            add("warn", "speech coverage not measured")
        else:
            add("ok" if cov >= 0.95 else "warn" if cov >= 0.90 else "fail", f"Whisper heard {cov:.0%} of the narration")
    gaps = black_gaps(video, dur)
    facts["black_gaps"] = gaps
    add("fail" if gaps else "ok", f"blank frames > 2 s at (start s, end s): {gaps}" if gaps else "no blank frames")
    pl = palette_letterbox(video, dur, letterbox=fmt == "film")
    facts.update(pl)
    add("ok" if pl["nonred_pct"] < 0.3 else "warn" if pl["nonred_pct"] < 1.5 else "fail",
        f"colour other than the red accent on {pl['nonred_pct']}% of the worst frame")
    if fmt == "film":
        add("ok" if pl["bar_brightness"] < 0.04 else "fail", f"letterbox bars brightness {pl['bar_brightness']}")
    title, desc = meta.get("title", ""), meta.get("description", "")
    if fmt in ("film", "compilation"):
        add("ok" if TITLE_RE.match(title) and len(title) <= 100 else "fail", f"title pattern: {title!r}")
        srcs = len(re.findall(r"^• .+: https?://", desc, re.M))
        add("ok" if srcs >= 2 else "warn" if srcs == 1 else "fail", f"{srcs} checked source(s) credited")
        add("ok" if re.search(r"(^|\s)#\w", desc) else "warn", "hashtags in description")
    else:
        add("ok" if title and len(title) <= 100 else "fail", f"short title: {title!r}")
        add("ok" if "Full story" in desc else "warn", "description links the full film")


SCRIPT_QA_SCHEMA = {
    "type": "object", "required": ["verdict", "issues"],
    "properties": {"verdict": {"enum": ["pass", "warn", "fail"]},
                   "issues": {"type": "array", "items": {"type": "object", "required": ["severity", "problem"],
                              "properties": {"severity": {"enum": ["warn", "fail"]}, "problem": {"type": "string"}}}}},
}


def script_issues(cfg: dict, title: str, description: str, lines: list[dict]) -> dict:
    text = "\n".join(f"{i + 1}. {ln['text']}" for i, ln in enumerate(lines))
    prompt = load_prompt("qa_script", title=title, description=description, script=text)
    return _claude(prompt, cfg, SCRIPT_QA_SCHEMA, timeout=600)


def script_check(cfg: dict, job: Path) -> dict:
    sc = json.loads((job / "script.json").read_text())
    meta = json.loads((job / "metadata.json").read_text()) if (job / "metadata.json").exists() else {}
    return script_issues(cfg, meta.get("title", ""), meta.get("description", ""), sc.get("lines", []))


def _job_format(job: Path) -> str:
    try:
        return json.loads((Path(job) / "job.json").read_text()).get("format") or "short"
    except (OSError, ValueError):
        return "short"


def deterministic_checks(job: Path, cfg: dict | None = None) -> tuple[list[tuple[str, str]], dict]:
    """Returns ([(severity, message)], facts). severity in ok|warn|fail. cfg: needed for format toon (else loaded)."""
    res, facts = [], {}
    add = lambda sev, msg: res.append((sev, msg))  # noqa: E731
    video = job / "video.mp4"
    sc = json.loads((job / "script.json").read_text()) if (job / "script.json").exists() else {}
    timing = json.loads((job / "timing.json").read_text()) if (job / "timing.json").exists() else []
    fmt = _job_format(job)
    style = _job_style(job)
    film = fmt == "film"
    toon = fmt == "toon"
    longform = fmt in ("film", "compilation")
    if not sc:
        add("fail", "script.json missing")
    if not video.exists() or video.stat().st_size < 10_000:
        add("fail", "video.mp4 missing or empty")
        return res, facts

    try:
        info = ffprobe(video)
    except Exception as e:
        add("fail", f"ffprobe failed: {e}")
        return res, facts
    dur = float(info.get("format", {}).get("duration", 0))
    facts["duration_s"] = round(dur, 2)
    vs = [s for s in info.get("streams", []) if s.get("codec_type") == "video"]
    aus = [s for s in info.get("streams", []) if s.get("codec_type") == "audio"]
    lo, hi = (100, 240) if film else (300, 900) if fmt == "compilation" else (48, 100) if toon else (15, 60)   # toons: both length arms (s60/s90, 2026-12-17); fit_length enforces the arm itself
    if not lo <= dur <= hi:
        add("fail", f"duration {dur:.1f}s outside {lo}-{hi}s")
    else:
        add("ok", f"duration {dur:.1f}s")
    if fmt == "compilation" or style == "film-cut":
        pass   # timing.json is captions, not the cut (chapters / end card / cliffhanger pause)
    elif timing:
        expect = timing[-1]["end"] + (13.0 if film else 0.75 if toon else 0.5)   # films end on a 12 s title card
        facts["expected_duration_s"] = round(expect, 2)
        if abs(dur - expect) > 1.5:
            add("warn", f"duration {dur:.1f}s differs from timing.json ({expect:.1f}s) by {abs(dur - expect):.1f}s")
        else:
            add("ok", f"duration matches timing.json ({expect:.1f}s)")
    else:
        add("warn", "timing.json missing")
    if not vs:
        add("fail", "no video stream")
    else:
        w, h = vs[0].get("width"), vs[0].get("height")
        facts["size"] = f"{w}x{h}"
        add("ok" if (w, h) == ((1920, 1080) if longform else (1080, 1920)) else "fail", f"resolution {w}x{h}")
    if not aus:
        add("fail", "no audio stream")
    else:
        vol = volumedetect(video)
        facts.update(vol)
        mean, peak = vol.get("mean_volume", -999), vol.get("max_volume", -999)
        if peak < -40 or mean < -50:
            add("fail", f"audio silent (mean {mean} dB, peak {peak} dB)")
        elif mean < -35:
            add("warn", f"audio very quiet (mean {mean} dB)")
        else:
            add("ok", f"audio mean {mean} dB, peak {peak} dB")

    text = " ".join(ln.get("text", "") for ln in sc.get("lines", []))
    cap = ""
    if (job / "captions.srt").exists():
        cap = srt_text((job / "captions.srt").read_text())
    elif (job / "captions.ass").exists():
        cap = ass_text((job / "captions.ass").read_text())
    if text:
        ov = word_overlap(text, cap)
        facts["caption_overlap"] = round(ov, 3)
        sev = "ok" if ov >= 0.85 else "warn" if ov >= 0.60 else "fail"
        add(sev, f"captions cover {ov:.0%} of script words")

    if longform or style == "film-cut":
        try:
            media_checks(job, fmt, style, dur, add, facts)
        except Exception as e:  # noqa: BLE001
            add("warn", f"media checks failed to run: {type(e).__name__}: {e}"[:300])
    elif toon:   # motion gate, face check, -14 LUFS, speech, blank frames, title/sources (toon.qa_checks)
        try:
            from .config import load_config
            from .toon import qa_checks
            qa_checks(cfg or load_config(), job, add, facts)
        except Exception as e:  # noqa: BLE001
            add("warn", f"toon checks failed to run: {type(e).__name__}: {e}"[:300])
    refs, missing = _popup_refs(job, sc)
    if missing:
        add("fail", "missing popup images: " + ", ".join(missing))
    else:
        n = sum(1 for ln in sc.get("lines", []) if ln.get("popup"))
        add("ok", f"all {n} popup cards present")
    return res, facts


def extract_frames(job: Path, duration: float, n: int = QA_FRAMES) -> list[tuple[Path, float]]:
    out = job / "qa_frames"
    out.mkdir(exist_ok=True)
    for old in out.glob("frame_*.jpg"):
        old.unlink()
    frames = []
    times = [0.0] + [duration * (k + 0.5) / (n - 1) for k in range(n - 1)] if n > 1 else [0.0]
    for k, t in enumerate(times):   # frame 0 first: it is the feed thumbnail, vision QA judges it (qa_toon_vision)
        p = out / f"frame_{k + 1:02d}.jpg"
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-ss", f"{t:.2f}",
                        "-i", str(job / "video.mp4"), "-frames:v", "1", "-vf", "scale=540:-2", "-q:v", "3",
                        str(p)], check=True, timeout=60)
        frames.append((p, t))
    return frames


def _frame_context(frames, sc, timing) -> str:
    lines = sc.get("lines", [])
    rows = []
    for p, t in frames:
        cur = max((i for i, tm in enumerate(timing) if tm["start"] <= t), default=None)
        if cur is None or cur >= len(lines):
            rows.append(f"- {p.name} @ {t:.1f}s: (no line)")
            continue
        card = next((i for i in range(cur, -1, -1) if lines[i].get("popup")), None)
        cdesc = json.dumps(lines[card]["popup"], ensure_ascii=False) if card is not None else "none"
        rows.append(f"- {p.name} @ {t:.1f}s: {lines[cur]['speaker']} says \"{lines[cur]['text']}\"; "
                    f"card on screen (from line {card}): {cdesc}")
    return "\n".join(rows)


def _film_frame_context(frames, timing) -> str:
    rows = []
    for p, t in frames:
        cur = next((tm for tm in reversed(timing) if tm["start"] <= t), None)
        rows.append(f"- {p.name} @ {t:.1f}s: " + (f"narrator: \"{cur['text']}\"" if cur and t <= cur["end"] + 3
                                                    else "(no line: pause, shot hold or title card)"))
    return "\n".join(rows)


def vision_check(cfg: dict, job: Path, frames, sc: dict, timing: list) -> dict:
    fmt = _job_format(job)
    if fmt in ("film", "compilation", "toon") or _job_style(job) == "film-cut":
        prompt = load_prompt("qa_toon_vision" if fmt == "toon" else "qa_film_vision",
                             frames="\n".join(f"- {p.name}" for p, _ in frames),
                             frame_context=_film_frame_context(frames, timing))
        fdir = frames[0][0].parent
        return _claude(prompt, cfg, SCHEMA_QA, tools="Read", add_dirs=[fdir], cwd=fdir, timeout=900)
    duo = cfg["duo"]
    prompt = load_prompt(
        "qa_vision", A=duo["asker"], B=duo["explainer"],
        frames="\n".join(f"- {p.name}" for p, _ in frames),
        frame_context=_frame_context(frames, sc, timing),
        script="\n".join(f"{i}. {ln['speaker']}: {ln['text']}" for i, ln in enumerate(sc.get("lines", []))))
    fdir = frames[0][0].parent
    return _claude(prompt, cfg, SCHEMA_QA, tools="Read", add_dirs=[fdir], cwd=fdir, timeout=600)


def stamp_frames(issues: list[dict], frames: list[tuple[Path, float]]) -> None:
    """Add the time to every issue's frame name: "frame_10" -> "frame_10.jpg @ 73.3s". The checker names frames with or
    without the extension; matching only "frame_10.jpg" dropped the time, and the repair director then could not tell
    which moment was broken (2026-12-21 faxstudio, two repairs in a row)."""
    when = {p.stem.lower(): (p.name, t) for p, t in frames}
    for i in issues:
        hit = when.get(Path(str(i.get("frame") or "").strip().lower()).stem)
        if hit:
            i["frame"] = f"{hit[0]} @ {hit[1]:.1f}s"


def combine_qa(checks: list[tuple[str, str]], vision: dict | None, vision_error: str | None = None) -> dict:
    det = _worst(*("pass" if s == "ok" else s for s, _ in checks))
    notes = [f"[{s}] {m}" for s, m in checks if s != "ok"]
    vis = "pass"
    if vision_error:
        vis = "warn"
        notes.append(f"[warn] visual check unavailable: {vision_error}")
    elif vision is not None:
        issues = vision.get("issues", [])
        vis = _worst(vision.get("verdict", "pass"), *(i.get("severity", "warn") for i in issues))
        notes += [f"[{i.get('severity', 'warn')}] {i.get('frame', '?')}: {i.get('problem', '')}" for i in issues]
        if vision.get("summary"):
            notes.append(f"visual: {vision['summary']}")
    verdict = _worst(det, vis)
    if not notes:
        notes.append("all checks passed")
    return {"verdict": verdict, "notes": "\n".join(notes)}


def _once_per_script(job: Path, name: str, check, keep=lambda r: True):
    """The result of a check that reads only the script and metadata, kept in job/script_qa.json until either changes.
    Scene repairs re-run the whole QA, and two of its three Claude calls judged the same words again every round."""
    f, meta = Path(job) / "script_qa.json", {}
    try:
        sc = json.loads((Path(job) / "script.json").read_text())
        if (Path(job) / "metadata.json").exists():
            meta = json.loads((Path(job) / "metadata.json").read_text())
        key = hashlib.sha256(json.dumps([sc.get("lines"), sc.get("summary"), meta.get("title"), meta.get("description")],
                                        sort_keys=True).encode()).hexdigest()
    except (OSError, ValueError):
        return check()
    try:
        saved = json.loads(f.read_text())
    except (OSError, ValueError):
        saved = {}
    if saved.get("key") != key:
        saved = {"key": key}
    if name not in saved:
        res = check()
        if not keep(res):
            return res
        saved[name] = res
        f.write_text(json.dumps(saved, ensure_ascii=False))
    return saved[name]


def qa_review(cfg: dict, job: Path, force: bool = False) -> dict:
    """Deterministic checks + a read-only claude look at frames (+ a script check for long-form).
    Writes job/qa.json; a qa.json newer than video.mp4 is reused unless force."""
    job = Path(job)
    cached = job / "qa.json"
    if not force and cached.exists() and (job / "video.mp4").exists() and \
            cached.stat().st_mtime >= (job / "video.mp4").stat().st_mtime:
        try:
            old = json.loads(cached.read_text())
        except ValueError:   # cut off by a killed job: judge the video again
            old = {}
        if old.get("verdict"):
            return {"verdict": old["verdict"], "notes": old.get("notes", "")}
    fmt, style = _job_format(job), _job_style(job)
    longform = fmt in ("film", "compilation")
    checks, facts = deterministic_checks(job, cfg) if fmt == "toon" else deterministic_checks(job)
    vision, verr, script = None, None, None
    if any(s == "fail" for s, m in checks if "video.mp4" in m or "ffprobe" in m):
        verr = "skipped (no playable video)"
    else:
        try:
            sc = json.loads((job / "script.json").read_text())
            timing = json.loads((job / "timing.json").read_text()) if (job / "timing.json").exists() else []
            dur = facts.get("duration_s", 20)
            n = 24 if longform else 8 if style == "film-cut" else 18 if fmt == "toon" else None
            frames = extract_frames(job, dur, n=n) if n else extract_frames(job, dur)
            vision = vision_check(cfg, job, frames, sc, timing)
            stamp_frames((vision or {}).get("issues", []), frames)
        except Exception as e:
            verr = f"{type(e).__name__}: {str(e)[:300]}"
            if fmt == "toon":   # nobody has seen this video and a warn auto-publishes: hold it (heal.UNSEEN), check it next night
                from .heal import UNSEEN
                checks.append(("fail", f"{UNSEEN.removeprefix('[fail] ')}, trying again next night: {' '.join(verr.split())}"))
                verr = None
    if longform or fmt == "toon":
        try:
            script = _once_per_script(job, "script", lambda: script_check(cfg, job))
            for i in script.get("issues", []):
                checks.append((i.get("severity", "warn"), f"script: {i.get('problem', '')}"))
        except Exception as e:  # noqa: BLE001
            checks.append(("warn", f"script check unavailable: {type(e).__name__}: {str(e)[:200]}"))
    if fmt == "toon":   # the story rules are a hard gate: pass and warn both auto-publish
        from .toon import story_qa
        sc_now = json.loads((job / "script.json").read_text()) if (job / "script.json").exists() else {"lines": []}
        checks += [tuple(c) for c in _once_per_script(job, "story", lambda: story_qa(cfg, sc_now),
                                                      keep=lambda r: not any("unavailable" in m for _, m in r))]
    result = combine_qa(checks, vision, verr)
    tmp = cached.with_suffix(".tmp")   # then renamed: a job killed mid-write must not leave half a verdict
    tmp.write_text(json.dumps({**result, "checks": [{"severity": s, "check": m} for s, m in checks],
                                  "facts": facts, "vision": vision, "script": script, "at": time.time()},
                                 indent=2, ensure_ascii=False, default=str))
    os.replace(tmp, cached)
    return result


# ============================================================================ 4. analytics
ANALYZE_SCHEMA = {"type": "object", "required": ["guidance_markdown"],
                  "properties": {"guidance_markdown": {"type": "string"}}}
_ROW_KEYS = ["title", "topic", "duration_s", "views", "likes", "avg_view_pct", "avg_view_s", "publish_at",
             "views_1h", "views_24h", "views_72h", "views_7d", "engaged_views", "shares", "subs_gained", "comments",
             "verdict", "ratio_72h", "hook_pattern", "hook_check", "series", "hook", "search_terms"]
# Notion column -> analyst key
_NOTION_KEYS = {"Search Terms": "search_terms", "Title": "title", "Topic": "topic", "Duration (s)": "duration_s", "Views": "views", "Likes": "likes",
                "Avg View %": "avg_view_pct", "Avg View (s)": "avg_view_s", "Publish At": "publish_at",
                "Views 1h": "views_1h", "Views 24h": "views_24h", "Views 72h": "views_72h", "Views 7d": "views_7d",
                "Engaged Views": "engaged_views", "Shares": "shares", "Subs Gained": "subs_gained",
                "Comments": "comments", "Verdict": "verdict", "Ratio 72h": "ratio_72h", "Hook Pattern": "hook_pattern",
                "Hook Check": "hook_check", "Series": "series", "Hook": "hook", "Script": "script"}


def _keys(r: dict) -> dict:
    return {_NOTION_KEYS.get(k, k): v for k, v in r.items()}


def _has_stats(r: dict) -> bool:
    return r.get("views") is not None


def format_rows(rows: list[dict]) -> str:
    out = []
    rows = [_keys(r) for r in rows]
    for r in sorted(rows, key=lambda r: str(r.get("publish_at") or "")):
        head = " | ".join(f"{k}={r.get(k)}" for k in _ROW_KEYS if r.get(k) is not None)
        txt = " ".join(str(r.get("script") or r.get("script_text") or "").split())[:600]
        out.append(f"- {head}\n  script: {txt}")
    return "\n".join(out)


def analyze(cfg: dict, rows: list[dict], current_guidance: str, signals: str = "") -> str:
    """Performance rows (+ the deterministic scoreboard) -> concise markdown "What works" guidance."""
    rows = [_keys(r) for r in rows]
    with_stats = sum(1 for r in rows if _has_stats(r))
    small = ("FEWER THAN 5 VIDEOS HAVE STATS. This is far too little data for conclusions: say so in one "
             "line at the top, keep the current guidance almost unchanged, and add at most one or two "
             "clearly-labelled weak signals." if with_stats < 5 else "")
    duo = cfg["duo"]
    prompt = load_prompt("analyze", A=duo["asker"], B=duo["explainer"], videos_with_stats=with_stats,
                         videos_total=len(rows), small_sample_note=small, rows=format_rows(rows) or "(none)",
                         current=current_guidance.strip() or "(empty)",
                         signals=(signals or "").strip() or "(none yet)")
    res = helper.call_json(prompt, ANALYZE_SCHEMA, cfg, "analyze")
    if not res or len(res.get("guidance_markdown", "").strip()) < 80:
        res = _claude(prompt, cfg, ANALYZE_SCHEMA)
    return res["guidance_markdown"].strip()


# ============================================================================ CLI
def _existing_titles(cfg: dict) -> list[str]:
    titles = []
    for p in sorted((cfg["_root"] / cfg["output_dir"]).glob("*/script.json")):
        try:
            titles.append(json.loads(p.read_text())["title"])
        except Exception:
            pass
    return titles


def _cmd_qa(a, cfg):
    r = qa_review(cfg, a.job.resolve())
    print(f"QA verdict: {r['verdict'].upper()}\n{r['notes']}")
    return 0 if r["verdict"] != "fail" else 1


def _cmd_ideas(a, cfg):
    for i, idea in enumerate(research_ideas(cfg, _existing_titles(cfg), a.n), 1):
        print(f"{i}. {idea['title']}\n   topic: {idea['topic']}\n   notes: {idea['notes']}\n")
    return 0


def register(subparsers) -> None:
    qa = subparsers.add_parser("qa", help="QA-check a finished job (writes <job>/qa.json)")
    qa.add_argument("--from", dest="job", type=Path, required=True)
    qa.set_defaults(func=_cmd_qa)
    ide = subparsers.add_parser("ideas", help="research video ideas (prints only)")
    ide.add_argument("--n", type=int, default=3)
    ide.set_defaults(func=_cmd_ideas)
