"""Toon format: vertical cartoon story Shorts, length by the learn.py arm (60/90 s; rules: film/TOON.md;
research + plan: docs/toon-format.md).

  build_toon(cfg, topic, job)   script (toon_writer) -> script check -> narration JSON -> voice (Kaggle T4, CPU
                                fallback) -> scenes (headless Claude Code, toon_director) -> face check -> music + SFX
                                -> Remotion bundle -> render (Kaggle T4 --gl=angle-egl, else this machine) -> master
                                (face glow, -14 LUFS) -> speech check -> captions -> thumbnails -> metadata.json -> QA

Every stage is cached in the job dir and film/, so a failed night resumes where it stopped. The laptop GPU is never
used: GPU modes run only on Kaggle's T4; a fallback render uses --gl=angle-egl (Mesa llvmpipe, ~3.5x faster than
swangle) only on the CI runner, which has no GPU, and --gl=swangle (CPU) anywhere else. Review stills and
thumbnail frames always render with --gl=swangle.
"""
from __future__ import annotations

import json
import keyword
import os
import re
import shutil
import string
import subprocess
import sys
import tempfile
import time
import uuid
from contextlib import contextmanager
from datetime import date
from pathlib import Path

from .film import _run, check_sources, film_root, kill_group, make_description, precheck_script, speech_coverage, write_srt

FPS = 30
PAUSE = 0.07                 # between lines (phreak: 0.06-0.07 s; TOON.md: no pause over ~0.45 s)
TITLE_STYLES = ("that_did", "doesnt_work", "nobody", "why_group", "breaks_rule")
SPEECH_S = (82.0, 95.0)      # narration length a toon may have: ~90 s Shorts, fixed (user, 2026-12-10)
WANT_S = 89.0               # the narration length a rewrite aims for
# Length experiment (2026-12-17, Rick's Clips research: 55-66 s was his winning bin): learn.py picks the arm,
# so the channel's own rewards arbitrate 60 s vs 90 s instead of one-off comparisons. Unknown arms (a retired
# row's pick) fall back to s90, the config budget.
LENGTHS = {"s60": {"words": (185, 215), "speech": (52.0, 68.0)},
           "s90": {"words": None, "speech": SPEECH_S}}   # words None -> formats.toon.words from config
INTENTS = ("informational", "how-to", "comparison", "problem-solving")
CAPTION_STYLES = ("curiosity", "direct", "relatable")
GENERIC_TAGS = {"fyp", "foryou", "foryoupage", "fy", "viral", "viralvideo", "trending", "trend", "explore", "explorepage",
                "xyzbca", "reels", "reel", "tiktok", "shorts", "youtubeshorts", "instagood", "follow", "like", "subscribe"}
VOICE = {"ref": "tools/voice/refs/storyteller.wav", "exaggeration": 0.72, "cfg_weight": 0.32}
CPU_GL = "swangle"
FINISH_RESERVE_MIN = 60      # minutes a resume or repair leaves for the render, QA and upload after it
CAMERA_LEFTOVERS = 12        # flagged moments a Short may still have after its repairs (Dec 2026 Shorts: 58-239)
RUNNER_GL = "angle-egl"      # Mesa llvmpipe on a GPU-less runner
DEFAULTS = {"director_model": "sonnet", "writer_model": "sonnet", "director_timeout_min": 150, "director_resume_min": 35,
            "director_reserve_min": 90, "director_min_start_min": 45, "proxy_renders": 1, "reference": "phreak", "takes": 3,
            "retake_rounds": 2, "cpu_takes": 1, "fallback_gl": "auto", "concurrency": None, "repairs": 2,
            "kaggle": {"voice": True, "render": True, "voice_timeout_min": 60, "render_timeout_min": 90,
                       "queue_timeout_min": 20},
            "modal": {"voice": False, "render": False, "month_cap_usd": 9.5}}   # off unless config.yaml turns it on (owner, 2026-12-29)


def tcfg(cfg: dict) -> dict:
    user = cfg.get("toon") or {}
    out = {**DEFAULTS, **user, "kaggle": {**DEFAULTS["kaggle"], **(user.get("kaggle") or {})},
           "modal": {**DEFAULTS["modal"], **(user.get("modal") or {})}}
    out["words"] = list(((cfg.get("formats") or {}).get("toon") or {}).get("words") or [285, 305])
    return out


# ---------------------------------------------------------------- pure helpers (tested)

def _queue_min(t: dict) -> float | None:
    """How long a Kaggle kernel may sit QUEUED before the CPU fallback takes over (0 / None = wait the full timeout)."""
    q = (t.get("kaggle") or {}).get("queue_timeout_min")
    return float(q) if q else None


def word_range(cfg: dict, levers: dict | None = None) -> tuple[int, int]:
    """The writer's word budget for the length arm learn.py picked: s60 is the fixed ~200-word budget
    (~60 s at the storyteller's ~3.3 words/s); s90 (and any unknown/retired arm) uses formats.toon.words."""
    arm = LENGTHS.get(str((levers or {}).get("length") or ""))
    if arm and arm["words"]:
        return arm["words"]
    lo, hi = tcfg(cfg)["words"]
    return int(lo), int(hi)


def speech_range(levers: dict | None = None) -> tuple[float, float]:
    """The narration-length range fit_length enforces for the length arm (speech seconds, not duration)."""
    arm = LENGTHS.get(str((levers or {}).get("length") or ""))
    return arm["speech"] if arm else SPEECH_S


def toon_title(sc: dict) -> str:
    """The lever's title style (learn.py), else the writer's best_title, else the first title it wrote."""
    titles = sc.get("titles") or {}
    for key in (sc.get("title_style"), sc.get("best_title"), *TITLE_STYLES):
        t = " ".join(str(titles.get(key) or "").split()).strip() if key else ""
        if t:
            return t[:100]
    return " ".join(str(sc.get("subject") or "").split())[:100]


def clean_slug(slug: str, taken: set[str]) -> str:
    """One lowercase word that is also a safe Python function name in toon_sounds.py and not a used folder."""
    s = re.sub(r"[^a-z0-9]", "", (slug or "").lower())
    s = s if re.match(r"^[a-z][a-z0-9]{2,}$", s) else f"toon{s}"
    s = s[:20]
    if keyword.iskeyword(s) or s in taken:
        base, n = s[:18], 2
        while f"{base}{n}" in taken:
            n += 1
        s = f"{base}{n}"
    return s


def comp_id(slug: str) -> str:
    return "Toon" + slug[:1].upper() + slug[1:]


def _norm_words(text: str) -> str:
    return " ".join(re.sub(r"[^a-z0-9' -]", " ", text.lower().replace("-", " - ")).split()).replace(" - ", "-")


def caption_merges(sc: dict) -> dict[str, str]:
    """Spoken number phrases -> how the caption shows them ("twenty-six hundred" -> "2600"), keeping only phrases
    the narration really says (toon_voice.merge_words matches them word by word)."""
    text = f" {_norm_words(' '.join(ln['text'] for ln in sc.get('lines') or []))} "
    out = {}
    for n in sc.get("numbers") or []:
        spoken, shown = _norm_words(str(n.get("spoken") or "")), " ".join(str(n.get("shown") or "").split())
        if spoken and shown and len(shown) <= 12 and shown.lower() != spoken and f" {spoken} " in text:
            out[spoken] = shown
    return out


def narration_spec(sc: dict) -> dict:
    """film/narration/<slug>.json for film/scripts/toon_voice.py."""
    return {"voice": dict(VOICE), "captions": {"merge": caption_merges(sc)},
            "lines": [{"text": " ".join(ln["text"].split()), "pause": PAUSE} for ln in sc["lines"]]}


def fallback_gl(cfg: dict, env: dict | None = None) -> str:
    """--gl for a render that is not on Kaggle: llvmpipe (angle-egl) only on the CI runner (no GPU there); swangle on
    every other machine, so the laptop's GPU is never touched."""
    env = os.environ if env is None else env
    want = str(tcfg(cfg).get("fallback_gl") or "auto")
    on_runner = env.get("GITHUB_ACTIONS") == "true"
    if want == CPU_GL or not on_runner:
        return CPU_GL
    return RUNNER_GL


def concurrency(cfg: dict, cpus: int | None = None) -> int:
    n = tcfg(cfg).get("concurrency")
    return int(n) if n else max(1, min(8, cpus or os.cpu_count() or 4))


def numbered(timings: dict, sc: dict) -> str:
    """The director's line list: frame range (the voice starts at frame 0), beat, text, and the writer's staging."""
    rows = []
    for i, (tm, ln) in enumerate(zip(timings["lines"], sc["lines"])):
        rows.append(f"{i + 1:>2}. [{tm['startFrame']}-{tm['endFrame']}] ({ln.get('beat', '')}) {tm['text']}\n"
                    f"      action: {ln.get('action', '')} | reaction: {ln.get('reaction') or '-'} | camera: {ln.get('camera', '')}")
    return "\n".join(rows)


def bullets(items: list[dict], keys: list[str]) -> str:
    return "\n".join("  - " + "; ".join(f"{k}: {it.get(k, '')}" for k in keys) for it in items or []) or "  - (none)"


def clean_hashtags(tags: list[str], n: int = 6) -> list[str]:
    """Topic and niche tags only: no #fyp / #foryou / #viral-style spam, no duplicates, at most n, without '#'."""
    out, seen = [], set()
    for t in tags or []:
        w = re.sub(r"[^0-9A-Za-z]", "", str(t))
        if len(w) >= 2 and w.lower() not in GENERIC_TAGS and w.lower() not in seen:
            seen.add(w.lower())
            out.append(w)
    return out[:n]


def phrases(sc: dict) -> list[str]:
    """The search phrases as plain strings (older scripts stored bare strings)."""
    out = []
    for p in sc.get("search_phrases") or []:
        t = " ".join(str(p.get("phrase") if isinstance(p, dict) else p).split()).strip()
        if t and t.lower() not in (x.lower() for x in out):
            out.append(t)
    return out


def best_caption(sc: dict) -> str:
    caps = sc.get("captions") or {}
    for key in (sc.get("best_caption"), *CAPTION_STYLES):
        t = " ".join(str(caps.get(key) or "").split()) if key else ""
        if t:
            return t[:220]
    return ""


def social_meta(sc: dict) -> dict:
    """What TikTok/Instagram post (social.stash copies it into the Crosspost column): the best caption + hashtags."""
    return {"caption": best_caption(sc), "hashtags": clean_hashtags(sc.get("hashtags") or [])}


def word_target(words: int, speech_s: float, want_s: float = WANT_S) -> int:
    """Words that would voice to about want_s, given what this script measured."""
    return max(100, int(round(words * want_s / max(speech_s, 1.0) / 5.0) * 5))


def motion_summary(res: dict) -> str:
    v = res.get("values") or {}
    keys = ["anything moving %", "dead frames %", "avg moving area %", "composition change every s", "hard cuts"]
    return ", ".join(f"{k} {v[k]:.1f}" for k in keys if k in v)


def cut_advice(frames: list[int]) -> str:
    """Where the hard cuts are and how to lose them: without the frames, repairs guessed and added cuts (2026-12-24)."""
    at = "the cuts are at " + ", ".join(f"{f / 30:.1f}s (frame {f})" for f in frames) + ": " if frames else ""
    return at + "keep at most 2, cover the other set changes with a transition from TOON.md, add no new `cut: true`"


# Advisory measurements (2026-12-17 research: report, never fail a build on these alone -- they are
# reference-channel ranges, and duration/pace stay governed by the length arm, not by Rick's numbers).
def title_flags(title: str) -> list[str]:
    """Title patterns the research associates with flops: textbook phrasing, a question, >7 words."""
    t = " ".join(str(title or "").split())
    low = t.lower()
    flags = []
    for bad in ("science behind", "actually work", "hates you"):
        if bad in low:
            flags.append(f"banned phrase {bad!r}")
    if low.startswith("every "):
        flags.append("starts with 'Every'")
    if t.endswith("?"):
        flags.append("question mark")
    if len(t.split()) > 7:
        flags.append(f"{len(t.split())} words (reference titles run 4-7)")
    return flags


def speech_timing(words: list, duration: float) -> dict | None:
    """First word start and last-word-to-end gap from word timings [{s, e}, ...]; None if unusable."""
    pts = [(float(w.get("s")), float(w.get("e"))) for w in words or []
           if isinstance(w, dict) and w.get("s") is not None and w.get("e") is not None]
    if not pts or not duration:
        return None
    return {"first_start_s": round(min(s for s, _ in pts), 2),
            "end_gap_s": round(float(duration) - max(e for _, e in pts), 2)}


def colour_means(data: bytes, w: int = 90, h: int = 160) -> tuple[float, float] | None:
    """Mean HSV brightness/saturation (0-255) over raw RGB frames w*h*3 bytes each; None if no full frame."""
    from PIL import Image, ImageStat
    n = len(data) // (w * h * 3)
    if not n:
        return None
    tot_v = tot_s = 0.0
    for i in range(n):
        img = Image.frombytes("RGB", (w, h), data[i * w * h * 3:(i + 1) * w * h * 3]).convert("HSV")
        _h, s, v = ImageStat.Stat(img).mean
        tot_s, tot_v = tot_s + s, tot_v + v
    return round(tot_v / n, 1), round(tot_s / n, 1)


def colour_stats(video) -> tuple[float, float] | None:
    """1 fps frames at 90x160 through colour_means (the research's measurement shape)."""
    try:
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-vf", "fps=1,scale=90:160:flags=area",
                            "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], capture_output=True, timeout=600)
        return colour_means(r.stdout) if r.returncode == 0 else None
    except Exception:  # noqa: BLE001 - advisory only
        return None


# ---------------------------------------------------------------- 1. script

TOON_SCHEMA = {
    "type": "object",
    "required": ["slug", "subject", "titles", "best_title", "summary", "cast", "sets", "signs", "trick_object", "lines",
                 "numbers", "hook_text", "captions", "best_caption", "hashtags", "tags", "search_phrases", "sources"],
    "properties": {
        "slug": {"type": "string", "pattern": "^[a-z][a-z0-9]{2,19}$"},
        "subject": {"type": "string"},
        "titles": {"type": "object", "required": list(TITLE_STYLES),
                   "properties": {k: {"type": "string"} for k in TITLE_STYLES}},
        "best_title": {"enum": list(TITLE_STYLES)},
        "summary": {"type": "string"},
        "cast": {"type": "array", "minItems": 2, "maxItems": 8, "items": {
            "type": "object", "required": ["id", "role", "look"],
            "properties": {"id": {"type": "string"}, "role": {"type": "string"}, "look": {"type": "string"}}}},
        "sets": {"type": "array", "minItems": 2, "maxItems": 4, "items": {
            "type": "object", "required": ["id", "description", "light", "life"],
            "properties": {"id": {"type": "string"}, "description": {"type": "string"},
                           "light": {"enum": ["day", "golden", "night", "rain", "interior", "stage"]},
                           "life": {"type": "string"}}}},
        "signs": {"type": "array", "minItems": 3, "maxItems": 6, "items": {
            "type": "object", "required": ["text", "where"],
            "properties": {"text": {"type": "string"}, "where": {"type": "string"}}}},
        "trick_object": {"type": "string"},
        "lines": {"type": "array", "minItems": 14, "maxItems": 32, "items": {
            "type": "object", "required": ["text", "beat", "action", "reaction", "camera"],
            "properties": {"text": {"type": "string"},
                           "beat": {"enum": ["hook", "context", "mockery", "escalation", "wait", "twist", "you_see", "ending"]},
                           "action": {"type": "string"}, "reaction": {"type": "string"}, "camera": {"type": "string"}}}},
        "numbers": {"type": "array", "maxItems": 12, "items": {
            "type": "object", "required": ["spoken", "shown"],
            "properties": {"spoken": {"type": "string"}, "shown": {"type": "string"}}}},
        "hook_text": {"type": "array", "minItems": 1, "maxItems": 2, "items": {"type": "string", "maxLength": 40}},
        "captions": {"type": "object", "required": list(CAPTION_STYLES),
                     "properties": {k: {"type": "string", "maxLength": 200} for k in CAPTION_STYLES}},
        "best_caption": {"enum": list(CAPTION_STYLES)},
        "hashtags": {"type": "array", "minItems": 4, "maxItems": 6, "items": {"type": "string"}},
        "tags": {"type": "array", "minItems": 5, "maxItems": 15, "items": {"type": "string"}},
        "search_phrases": {"type": "array", "minItems": 5, "maxItems": 8, "items": {
            "type": "object", "required": ["phrase", "intent"],
            "properties": {"phrase": {"type": "string"}, "intent": {"enum": list(INTENTS)}}}},
        "sources": {"type": "array", "minItems": 1, "maxItems": 4, "items": {
            "type": "object", "required": ["title", "url"],
            "properties": {"title": {"type": "string"}, "url": {"type": "string"}}}},
    },
}


def taken_slugs(cfg: dict) -> set[str]:
    """Names a new slug can't use: existing toon/film folders and the functions in scripts/toon_sounds.py."""
    root = film_root(cfg)
    names = {p.name for d in ("src/toons", "src/films") if (root / d).is_dir() for p in (root / d).iterdir()}
    sounds = root / "scripts/toon_sounds.py"
    if sounds.exists():
        names |= set(re.findall(r"^def (\w+)", sounds.read_text(), re.M))
    return names | {"np", "os", "sys", "wave", "rng", "sr", "fps", "out", "voice"}


QUESTION_WORDS = ("how", "why", "what", "who", "when", "where", "did", "does", "do", "can", "is", "was")
FILLER = set("how why what who when where did does do can is was the a an to of in on for and with by".split())


def covers(text: str, phrase: str) -> bool:
    """The text already says the phrase: at least 3/4 of its content words appear in it."""
    words = [w for w in re.findall(r"[a-z0-9$]+", phrase.lower()) if w not in FILLER]
    have = set(re.findall(r"[a-z0-9$]+", text.lower()))
    return bool(words) and sum(w in have for w in words) >= 0.75 * len(words)


def lead(summary: str, phrase: str) -> str:
    """The description's first sentence carries the main search phrase (shown before 'more'), naturally."""
    s = " ".join(summary.split())
    p = " ".join(phrase.split()).strip(" ?.:")
    if not p or covers(s[:160], p):
        return s
    p = p[:1].upper() + p[1:]
    return f"{p}? {s}" if p.split()[0].lower() in QUESTION_WORDS else f"{p}: {s}"


def describe(sc: dict) -> str:
    """Summary led by the top search phrase, checked sources, disclosure, topic hashtags."""
    ph = phrases(sc)
    summary = lead(sc["summary"], ph[0]) if ph else " ".join(sc["summary"].split())
    return make_description(summary, sc.get("sources") or [], clean_hashtags(sc.get("hashtags") or []))


def finish_script(sc: dict, levers: dict | None, taken: set[str]) -> dict:
    sc["slug"] = clean_slug(sc.get("slug", ""), taken)
    sc["title_style"] = (levers or {}).get("title_style")
    sc["title"] = toon_title(sc)
    sc["hashtags"] = clean_hashtags(sc.get("hashtags") or [])
    sc["description"] = describe(sc)
    return sc


# ---------------------------------------------------------------- the story rules (a hard gate: QA pass and warn publish)

class StoryRejected(RuntimeError):
    """The topic can't make a toon under the story rules (a tragedy, an outage with no hero, no person/trick/twist).
    pipeline.produce closes the row as Rejected with `reject_reason`."""

    def __init__(self, reason: str):
        self.reject_reason = " ".join(str(reason or "breaks the toon story rules").split())[:300]
        super().__init__(f"toon story rejected: {self.reject_reason}")


STORY_SCHEMA = {"type": "object", "required": ["verdict", "reason", "issues"],
                "properties": {"verdict": {"enum": ["pass", "fix", "reject"]}, "reason": {"type": "string"},
                               "issues": {"type": "array", "items": {"type": "string"}}}}


def story_check(cfg: dict, sc: dict, topic: str = "") -> dict:
    """The toon story rules (toon_writer.md, docs/toon-format.md section 8): pass | fix (rewrite) | reject (close)."""
    from .agents import _claude, load_prompt
    prompt = load_prompt("toon_story_check", title=sc.get("title", ""), subject=sc.get("subject", ""),
                         topic=topic or "(the writer picked it)", summary=sc.get("summary", ""),
                         script="\n".join(f"{i + 1}. ({ln.get('beat', '')}) {ln['text']}" for i, ln in enumerate(sc["lines"])))
    res = _claude(prompt, cfg, STORY_SCHEMA, timeout=600)
    if res.get("verdict") not in ("pass", "fix", "reject"):
        raise RuntimeError(f"story check returned no verdict: {res}")
    return res


def story_qa(cfg: dict, sc: dict) -> list[tuple[str, str]]:
    """QA lines for the story rules. A "reject" (the idea can't be a toon) FAILS; a "fix" (minor slips such as a small
    factual detail) only WARNS, so the Short still auto-publishes with the issues in QA Notes (owner, 2026-12-20:
    minor mistakes must not block a video). If the check can't run, a script that passed the build-time check (or
    passed it with minor issues) only warns; one that never got through it fails."""
    try:
        res = story_check(cfg, sc, sc.get("topic") or "")
    except Exception as e:  # noqa: BLE001
        passed = (sc.get("story_check") or {}).get("verdict") in ("pass", "fix")
        return [("warn" if passed else "fail", f"script: story rules check unavailable: {type(e).__name__}: {str(e)[:200]}")]
    if res["verdict"] == "pass":
        return [("ok", "story rules: person, trick, twist; true mechanism; no tragedy")]
    sev = "warn" if res["verdict"] == "fix" else "fail"
    return [(sev, f"script: story rule broken ({res['verdict']}): {res.get('reason', '')}")] + \
        [(sev, f"script: story rule: {i}") for i in res.get("issues") or []]


def write_script(cfg: dict, topic: str | None, past: list[str], guidance: str = "", feedback: list[str] | None = None,
                 levers: dict | None = None, words: tuple[int, int] | None = None) -> dict:
    from .agents import load_prompt
    from .film import _claude_json
    lo, hi = words or word_range(cfg, levers)
    prompt = load_prompt(
        "toon_writer", niche=" ".join(cfg["channel"]["niche"].split()),
        topic=topic or "(pick one yourself from the niche: a true story with a person, a trick and a twist, not in PAST TITLES)",
        past="\n".join(f"- {t}" for t in past[-60:]) or "(none yet)",
        guidance=guidance or "(no performance data yet)",
        feedback="\n".join(f"- {f}" for f in (feedback or [])) or "(none)", words_lo=lo, words_hi=hi)
    sc = _claude_json(prompt, cfg, TOON_SCHEMA, model=tcfg(cfg).get("writer_model") or tcfg(cfg)["director_model"])
    return finish_script(sc, levers, taken_slugs(cfg))


# ---------------------------------------------------------------- 2. voice

def _note(job: Path, **kw) -> None:
    p = Path(job) / "build.json"
    try:
        data = json.loads(p.read_text()) if p.exists() else {}
    except ValueError:   # cut off by a killed job
        data = {}
    data.update(kw)
    p.write_text(json.dumps(data, indent=1))


def stage_voice(cfg: dict, sc: dict, job: Path) -> dict:
    """Storyteller narration: Modal T4, then Kaggle T4, then film/scripts/toon_voice.py on this machine's CPU."""
    from . import toon_kaggle, toon_modal
    root, slug, t = film_root(cfg), sc["slug"], tcfg(cfg)
    narr = root / "narration" / f"{slug}.json"
    vdir = root / "public/voice"
    outs = [vdir / f"{slug}.wav", vdir / f"{slug}.json", vdir / f"{slug}.words.json"]
    spec = narration_spec(sc)
    if narr.exists() and json.loads(narr.read_text()) == spec and all(p.exists() for p in outs):
        print("  voice exists, skipping")
        return json.loads(outs[1].read_text())
    narr.parent.mkdir(exist_ok=True)
    narr.write_text(json.dumps(spec, indent=2, ensure_ascii=False))
    where = None
    if t["modal"].get("voice", False):
        cap = float(t["modal"]["month_cap_usd"])
        ok, why = toon_modal.available(cap)
        if ok:
            try:
                res = toon_modal.voice(slug, narr, root / VOICE["ref"], root, vdir, Path(job), takes=int(t["takes"]),
                                       retake_rounds=int(t["retake_rounds"]), timeout_min=float(t["kaggle"]["voice_timeout_min"]),
                                       cap_usd=cap)
                where = {"where": "modal-t4", "minutes": res.get("_minutes"), "report": res.get("report")}
            except Exception as e:  # noqa: BLE001 - Kaggle, then the CPU
                print(f"  modal voice failed, trying Kaggle: {type(e).__name__}: {e}", flush=True)
        else:
            print(f"  modal unavailable ({why})", flush=True)
    if where is None and t["kaggle"].get("voice", True):
        ok, why = toon_kaggle.available()
        if ok:
            try:
                res = toon_kaggle.voice(slug, narr, root / VOICE["ref"], root, vdir, Path(job), takes=int(t["takes"]),
                                        retake_rounds=int(t["retake_rounds"]), timeout_min=float(t["kaggle"]["voice_timeout_min"]),
                                        queue_timeout_min=_queue_min(t))
                where = {"where": "kaggle-t4", "minutes": res.get("_minutes"), "report": res.get("report")}
            except Exception as e:  # noqa: BLE001 - the CPU voice is slower but always there
                print(f"  kaggle voice failed, voicing on this machine's CPU: {type(e).__name__}: {e}", flush=True)
        else:
            print(f"  kaggle unavailable ({why}): voicing on this machine's CPU", flush=True)
    if where is None:
        t0 = time.time()
        # CPU: ~70 s a take, so ONE take per line first (a 90 s toon is ~35 lines) and retakes only for the lines
        # Whisper didn't hear right; three takes each would not fit the CI job next to the director and the render
        _run([sys.executable, "scripts/toon_voice.py", slug, "--takes", str(t.get("cpu_takes") or 1),
              "--retake-rounds", str(t["retake_rounds"])],
             root, what="toon_voice.py",   # was a fixed 3 h: now it leaves room for the director + the rest
             timeout=stage_seconds(cfg, 3 * 3600, float(t["director_min_start_min"]) + float(t["director_reserve_min"]),
                                   "toon CPU voice"))
        rep = cfg["_root"] / "out/voice" / slug / "report.json"
        where = {"where": "cpu", "minutes": round((time.time() - t0) / 60, 1),
                 "report": json.loads(rep.read_text()) if rep.exists() else None}
    _note(job, voice=where)
    return json.loads(outs[1].read_text())


# ---------------------------------------------------------------- 3. scenes (headless Claude Code)

DIRECTOR_TOOLS = ["Read", "Edit", "Write", "Glob", "Grep", "Bash(npx tsc:*)", "Bash(npx remotion still:*)",
                  "Bash(npx remotion render:*)", "Bash(node scripts/toon_faces.mjs:*)", "Bash(node scripts/toon_stills.mjs:*)",
                  "Bash(node scripts/toon_joints.mjs:*)", "Bash(node scripts/toon_camera.mjs:*)",
                  "Bash(python3 scripts/toon_sounds.py:*)", "Bash(python3 scripts/qa_motion.py:*)", "Bash(ffmpeg:*)",
                  "Bash(ffprobe:*)", "Bash(ls:*)", "Bash(mkdir:*)"]
# A whole-video proxy takes ~40 min on the CI runner; repairs that started one ran out of time and lost the night
# (2026-12-18..21). The pipeline renders and gates the full video after every repair anyway.
NO_RENDER = "Bash(npx remotion render:*)"


class DirectorFailed(RuntimeError):
    """A director/repair session that exited with an error. `transient` is decided from Claude Code's own signals
    (the result event / the CLI's last lines: usage limit, overload, 5xx, network), never from the 2500 characters
    of scene code it printed, which used to make a stray "500" or "timeout" in TSX requeue a real bug forever and a
    stray "401" redden the run (heal.is_transient honours this attribute first)."""

    def __init__(self, msg: str, transient: bool):
        super().__init__(msg)
        self.transient = transient


CLAUDE_TRANSIENT_RX = re.compile(r"usage limit|limit reached|hit your [^.·\n]{0,40}limit|rate.?limit|overloaded|\b(429|500|502|503|504|529)\b|"
                                 r"api error|connection (error|reset|refused)|network|timed? ?out|econnreset|etimedout|"
                                 r"socket hang up|fetch failed|service unavailable|internal server error", re.I)


def claude_failure_is_transient(rc: int | None, result: str, tail: str) -> bool:
    """rc 0 with is_error=false never gets here. A non-zero exit with no result event at all (the CLI died before
    the session ran: network, auth refresh, a limit) is transient; with a result, its text decides."""
    text = result.strip() or "\n".join(tail.strip().splitlines()[-6:])
    if re.search(r"invalid api key|please run /login|oauth token (has )?expired|unauthori[sz]ed", text, re.I):
        return False
    return bool(CLAUDE_TRANSIENT_RX.search(text)) or (not result.strip() and rc not in (0, None))


class DirectorTimeout(subprocess.TimeoutExpired):
    """The director ran out of time even after its resume (or there was no time left to start it). heal.diagnose
    calls this 'timeout' (the row goes Failed and resumes next night); heal.retry does NOT re-run it inside the night:
    a second from-scratch director session is exactly what used to burn the whole job (2026-12-15/16)."""
    no_retry = True

    def __init__(self, what: str, minutes: float, detail: str = ""):
        super().__init__(cmd="claude", timeout=minutes * 60)
        self.what, self.minutes, self.detail = what, minutes, detail

    def __str__(self) -> str:
        return f"{self.what} timed out after {self.minutes:.0f} min{(': ' + self.detail) if self.detail else ''}"


def _parse_stream(text: str) -> dict:
    """A `claude -p --output-format stream-json` log -> {result, is_error, usage, tools, last_tool, turns}. Usage comes
    from the final `result` event when there is one, else it is summed per assistant message (deduped by id), so a
    session killed by the timeout is still metered."""
    out = {"result": "", "is_error": False, "usage": None, "tools": 0, "last_tool": "", "turns": 0}
    per_msg: dict[str, dict] = {}
    for ln in text.splitlines():
        ln = ln.strip()
        if not ln.startswith("{"):
            continue
        try:
            ev = json.loads(ln)
        except ValueError:
            continue
        kind = ev.get("type")
        if kind == "assistant":
            msg = ev.get("message") or {}
            if msg.get("usage"):
                per_msg[msg.get("id") or str(len(per_msg))] = msg["usage"]
            for blk in msg.get("content") or []:
                if isinstance(blk, dict) and blk.get("type") == "tool_use":
                    out["tools"] += 1
                    inp = blk.get("input") or {}
                    arg = inp.get("command") or inp.get("file_path") or inp.get("pattern") or ""
                    out["last_tool"] = f"{blk.get('name')} {str(arg)[:90]}".strip()
        elif kind == "result":
            out.update(result=str(ev.get("result") or ""), is_error=bool(ev.get("is_error")),
                       usage=ev.get("usage"), turns=int(ev.get("num_turns") or 0))
    if out["usage"] is None and per_msg:
        keys = ("input_tokens", "output_tokens", "cache_creation_input_tokens")
        out["usage"] = {k: sum(int((u or {}).get(k) or 0) for u in per_msg.values()) for k in keys}
    return out


def director_minutes(cfg: dict, want_min: float, now: float | None = None, reserve_min: float | None = None) -> float:
    """How long a director session may run: its configured timeout, cut so the render, QA and upload after it still
    fit inside the CI job (cfg['_job_end'], set by the nightly; absent = no cap). `reserve_min` replaces the configured
    reserve: a resume or a repair may use the slack the first session had to leave (FINISH_RESERVE_MIN)."""
    end = cfg.get("_job_end")
    if not end:
        return float(want_min)
    now = time.time() if now is None else now
    left = (float(end) - now) / 60 - float(tcfg(cfg)["director_reserve_min"] if reserve_min is None else reserve_min)
    return max(0.0, min(float(want_min), left))


def stage_seconds(cfg: dict, want_s: float, after_min: float, what: str, now: float | None = None) -> int:
    """A long CPU stage's timeout (CPU voice, fallback render): `want_s`, cut so `after_min` minutes of later stages
    still fit inside the CI job (cfg['_job_end']). Raises DirectorTimeout when under 10 minutes would be left: the
    row resumes from the cached stages next night instead of being killed by the job cap mid-stage."""
    end = cfg.get("_job_end")
    if not end:
        return int(want_s)
    now = time.time() if now is None else now
    left = float(end) - now - after_min * 60
    if left < 600:
        raise DirectorTimeout(what, max(0.0, left) / 60, "not enough of the CI job left to start it tonight")
    return int(min(want_s, left))


def _director_log(cfg: dict, slug: str) -> Path:
    d = Path(cfg.get("_root") or film_root(cfg).parent) / cfg.get("output_dir", "out") / "artifacts" / "director"
    d.mkdir(parents=True, exist_ok=True)
    return d / f"{slug}.jsonl"


def _claude_code(cfg: dict, prompt: str, timeout_s: int, what: str, *, slug: str = "toon",
                 resume_prompt: str | None = None, deny: tuple[str, ...] = (), add_dirs: tuple[Path, ...] = ()) -> dict:
    """One headless Claude Code session in film/, streamed to out/artifacts/director/<slug>.jsonl (uploaded with the
    run's artifacts, so a stuck director can be read afterwards) with a progress line every 10 min. On a timeout the
    SAME session is resumed once with `resume_prompt` (finish now, keep the work) instead of starting over.
    Returns the parsed stream (see _parse_stream). Raises DirectorTimeout / RuntimeError."""
    root = film_root(cfg)
    t = tcfg(cfg)
    # The director is an LLM with a Read tool working in a PUBLIC repo: it never needs the job's
    # secrets (the doctor workflow quarantines its token the same way). Scrub them from its env.
    scrub = {k: v for k, v in os.environ.items()
             if not k.startswith(("KAGGLE_", "ZERNIO_", "MODAL_")) and k not in ("GH_TOKEN", "GITHUB_TOKEN")}
    env = {**scrub, "PATH": f"{Path(sys.executable).parent}:{os.environ.get('PATH', '')}"}   # python3 -> our venv
    # Renders must really run in the foreground (2026-12-20 purifierfree): with the default 2-min Bash timeout a CPU
    # proxy render was moved to the background, the headless director "waited for a notification" that never comes
    # in -p mode and ended its turn, twice, until the 60-min repair timed out. No backgrounding + a Bash timeout as
    # long as the whole session lets one render run to completion inside the call.
    ms = str(max(int(timeout_s * 1000), 600_001))
    env.update({"CLAUDE_CODE_DISABLE_BACKGROUND_TASKS": "1", "BASH_DEFAULT_TIMEOUT_MS": ms, "BASH_MAX_TIMEOUT_MS": ms})
    sid = str(uuid.uuid4())
    base = ["claude", "-p", "--output-format", "stream-json", "--verbose", "--model", t["director_model"],
            "--permission-mode", "acceptEdits", "--allowedTools", *(x for x in DIRECTOR_TOOLS if x not in deny)]
    if deny:
        base += ["--disallowedTools", *deny]
    for d in add_dirs:
        base += ["--add-dir", str(d)]
    logp = _director_log(cfg, slug)

    def run(cmd: list[str], text: str, limit_s: float) -> tuple[dict, bool]:
        with open(logp, "a") as fh:
            start = fh.tell()
            fh.write(json.dumps({"type": "yt-auto", "what": what, "at": time.strftime("%Y-%m-%dT%H:%M:%S"),
                                 "limit_min": round(limit_s / 60)}) + "\n")
            fh.flush()
            p = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=fh, stderr=subprocess.STDOUT, cwd=str(root),
                                 env=env, text=True, start_new_session=True)
            try:
                p.stdin.write(text)
                p.stdin.close()
            except BrokenPipeError:
                pass
            t0, last, killed = time.time(), time.time(), False
            while p.poll() is None:
                time.sleep(5)
                now = time.time()
                if now - t0 > limit_s:
                    p.terminate()
                    try:
                        p.wait(30)
                    except subprocess.TimeoutExpired:
                        pass
                    kill_group(p)   # and the renders it started: they kept the CPU from the next stage
                    p.wait()
                    killed = True
                    break
                if now - last >= 600:
                    last = now
                    info = _parse_stream(logp.read_text(errors="replace")[start:])
                    print(f"  {what}: {(now - t0) / 60:.0f} min, {info['tools']} tool calls, last: {info['last_tool']}",
                          flush=True)
        info = _parse_stream(logp.read_text(errors="replace")[start:])
        info["rc"] = p.returncode
        try:   # meter EVERY session, killed ones included (the budget governor used to miss them), and write it
            from . import claudebudget   # now: a job-cap kill later in the night must not lose it
            claudebudget.add({"usage": info["usage"]})
            claudebudget.flush(cfg)
        except Exception:  # noqa: BLE001 - metering is advisory
            pass
        return info, killed

    info, killed = run([*base, "--session-id", sid], prompt, timeout_s)
    if killed and resume_prompt:
        more = director_minutes(cfg, float(t["director_resume_min"]), reserve_min=FINISH_RESERVE_MIN)
        if more >= 10:
            print(f"  {what}: out of time after {timeout_s / 60:.0f} min ({info['tools']} tool calls); resuming the same "
                  f"session for up to {more:.0f} min to finish", flush=True)
            info, killed = run([*base, "--resume", sid], resume_prompt, more * 60)
    if killed:
        raise DirectorTimeout(what, timeout_s / 60, f"last tool: {info['last_tool']} (log: {logp.name})")
    if info["rc"] != 0 or info["is_error"]:
        # No director fallback: the opencode fallback covers JSON tasks only (a free chat model
        # cannot drive this tool session reliably). A Claude failure here -- e.g. the 2026-12-13
        # monthly limit -- is transient and re-queues, which is the designed degradation.
        log_tail = logp.read_text(errors="replace")[-4000:]
        last = [ln for ln in log_tail.splitlines() if not ln.lstrip().startswith("{")]   # the CLI's own words
        transient = claude_failure_is_transient(info["rc"], info["result"], "\n".join(last))
        tail = info["result"] or "\n".join(last) or log_tail
        raise DirectorFailed(f"{what} failed (rc {info['rc']}, {'transient' if transient else 'not transient'}): "
                             f"{tail[-1500:]}", transient)
    return info


RESUME_PROMPT = """TIME IS UP for polishing: you have about $minutes minutes left in this session. Keep everything you
built. Do only what is still missing, in this order: `npx tsc --noEmit -p .` passes; the Short is registered in
src/Root.tsx; `python3 scripts/toon_sounds.py $slug` has run; `node scripts/toon_faces.mjs $slug` and
`node scripts/toon_camera.mjs $slug` once (fix only what they flag); at most ONE proxy render + `python3 scripts/qa_motion.py out/review/proxy.mp4`; then WRITE
`src/toons/$slug/film.json` even if the gate did not pass (the pipeline's QA decides).
Reply with one line."""


def stage_direct(cfg: dict, sc: dict, timings: dict) -> dict:
    """Claude Code (headless) builds src/toons/<slug>/ from the toon bible and the reference Short, registers the
    composition, makes the music + SFX, checks faces, stills and a proxy motion gate, and writes film.json."""
    from .agents import load_prompt
    root, slug = film_root(cfg), sc["slug"]
    fj = root / "src/toons" / slug / "film.json"
    if fj.exists():
        print("  scenes exist, skipping")
        return json.loads(fj.read_text())
    comp = comp_id(slug)
    t = tcfg(cfg)
    mins = director_minutes(cfg, float(t["director_timeout_min"]))
    if mins < float(t["director_min_start_min"]):
        raise DirectorTimeout("toon director", mins, "not enough of the CI job left to start it tonight")
    clear_partial(root, slug)          # a director run that died midway (usage limit, timeout) left half a Short
    prompt = load_prompt("toon_director", slug=slug, comp=comp, reference=t["reference"],
                         duration_s=round(timings["duration"], 1), trick_object=sc.get("trick_object", ""),
                         cast=bullets(sc.get("cast"), ["id", "role", "look"]),
                         sets=bullets(sc.get("sets"), ["id", "description", "light", "life"]),
                         signs=bullets(sc.get("signs"), ["text", "where"]), numbered=numbered(timings, sc),
                         hook_text=((sc.get("hook_text") or [""])[0]), gl=director_gl(cfg), minutes=int(mins),
                         proxies=int(t["proxy_renders"]))
    print(f"  director: Claude Code ({t['director_model']}) is building {comp} (up to {mins:.0f} min, "
          f"--gl={director_gl(cfg)})", flush=True)
    resume = string.Template(RESUME_PROMPT).safe_substitute(slug=slug, minutes=int(t["director_resume_min"]))
    try:
        res = _claude_code(cfg, prompt, int(mins * 60), "toon director", slug=slug, resume_prompt=resume)
    except DirectorTimeout as e:
        if not salvage(cfg, slug):
            raise
        print(f"  director: {e}; its Short is complete and type-checks, carrying on with it (QA decides)", flush=True)
        res = {"turns": None, "tools": 0, "result": "salvaged after a timeout"}
    if not fj.exists():
        raise RuntimeError(f"toon director finished without writing {fj.relative_to(root)}: {res['result'][-1500:]}")
    print(f"  director: done in {res.get('turns') or '?'} turns, {res['tools']} tool calls", flush=True)
    _run(["npx", "tsc", "--noEmit", "-p", "."], root, timeout=600, what="type-check")
    return json.loads(fj.read_text())


def salvage(cfg: dict, slug: str) -> bool:
    """A director that ran out of time only for the last step (film.json) used to lose the whole night: the next one
    cleared its work and started over. If everything the render needs is there and type-checks, keep it."""
    root, ref = film_root(cfg), tcfg(cfg)["reference"]
    d, comp = root / "src/toons" / slug, comp_id(slug)
    have = all((d / n).exists() for n in ("story.ts", "world.ts", "Short.tsx")) \
        and f'id="{comp}"' in (root / "src/Root.tsx").read_text() \
        and re.search(rf"^def {re.escape(slug)}\(\):", (root / "scripts/toon_sounds.py").read_text(), re.M)
    if not have or any(f"{ref}.words.json" in p.read_text() for p in d.glob("*.ts*")):   # still a copy of the reference
        return False
    try:
        _run(["npx", "tsc", "--noEmit", "-p", "."], root, timeout=600, what="type-check")
        stage_sounds(cfg, slug)
        if faces_check(cfg, slug)[0] is None:   # the story does not run at all
            return False
    except (RuntimeError, OSError, subprocess.TimeoutExpired):
        return False
    (d / "film.json").write_text(json.dumps({"composition": comp, "format": "toon", "salvaged": True}, indent=1))
    return True


def director_gl(cfg: dict, env: dict | None = None) -> str:
    """--gl for the director's stills and proxy renders: llvmpipe on the CI runner (no GPU there, ~3.5x faster than
    swangle, which made each proxy of a 90 s Short take most of an hour on 4 cores), swangle anywhere else."""
    return fallback_gl(cfg, env)


@contextmanager
def scenes_or_rollback(root: Path, slug: str):
    """Undo every scene edit if the block fails: a repair killed half-way must not leave a half-edited Short behind."""
    keep = [Path(root) / p for p in (f"src/toons/{slug}", "src/toon", "src/Root.tsx", "scripts/toon_sounds.py")]
    with tempfile.TemporaryDirectory(prefix="toon-scenes-") as tmp:
        saved = [(p, Path(tmp) / str(n)) for n, p in enumerate(keep) if p.exists()]
        for p, to in saved:
            (shutil.copytree if p.is_dir() else shutil.copy2)(p, to)
        try:
            yield
        except BaseException:
            for p, at in saved:
                if at.is_dir():
                    shutil.rmtree(p, ignore_errors=True)
                    shutil.copytree(at, p)
                else:
                    shutil.copy2(at, p)
            raise


@contextmanager
def render_or_rollback(job: Path):
    """Set the finished render and its QA aside while a new one is made; put them back if that fails."""
    job = Path(job)
    prev = Path(tempfile.mkdtemp(prefix=".prev-", dir=job))   # its own folder: a heal nests this inside a build's repair loop
    names = ("video.mp4", "qa.json", "metadata.json", "qa_motion.json")
    for n in names:
        if (job / n).exists():
            (job / n).rename(prev / n)
    try:
        yield
    except BaseException:
        if (prev / "video.mp4").exists():
            for n in names:
                (job / n).unlink(missing_ok=True)
                if (prev / n).exists():
                    (prev / n).rename(job / n)
        raise
    finally:
        shutil.rmtree(prev, ignore_errors=True)


def repair_gave_up(e: Exception) -> bool:
    """A repair pass that ran out of time or hit a Claude limit: keep the finished (QA-failed) video for the next heal.
    Anything else (login expired, a broken build) still fails loudly."""
    return isinstance(e, subprocess.TimeoutExpired) or (isinstance(e, DirectorFailed) and e.transient)


def stage_repair(cfg: dict, sc: dict, issues: str, job: Path | None = None) -> None:
    """Hand QA failures (motion gate, face check, visual review) back to the director. All or nothing: a timeout, a
    failed session or code that does not type-check restores the scenes as they were, then raises."""
    from .agents import load_prompt
    root = film_root(cfg)
    mins = director_minutes(cfg, 60, reserve_min=FINISH_RESERVE_MIN)
    if mins < 15:
        raise DirectorTimeout("toon repair", mins, "not enough of the CI job left to start it tonight")
    if not (root / "public/sfx" / f"{sc['slug']}_bed.wav").exists():   # not in git: on a fresh runner every still crashed
        stage_sounds(cfg, sc["slug"])
    if job:
        _note(job, repair="started")
    fdir = (Path(job) / "qa_frames").resolve() if job else None
    seen = [fdir / n for n in sorted(set(re.findall(r"frame_\d+\.jpg", issues))) if (fdir / n).exists()] if fdir else []
    images = ("The frames QA flagged, as images (open them with Read first):\n" + "\n".join(f"- {p}" for p in seen)) if seen else ""
    prompt = load_prompt("toon_repair", slug=sc["slug"], comp=comp_id(sc["slug"]), issues=issues, images=images,
                         reference=tcfg(cfg)["reference"], gl=director_gl(cfg), minutes=int(mins))
    print(f"  repair: sending the problems back to the director (up to {mins:.0f} min)", flush=True)
    with scenes_or_rollback(root, sc["slug"]):
        _claude_code(cfg, prompt, int(mins * 60), "toon repair", slug=sc["slug"], deny=(NO_RENDER,),
                     add_dirs=(fdir,) if seen else ())
        _run(["npx", "tsc", "--noEmit", "-p", "."], root, timeout=600, what="type-check after repair")


def clear_partial(root: Path, slug: str) -> None:
    """Remove a Short's folder, its Root.tsx lines and its toon_sounds.py function before the director starts over."""
    root = Path(root)
    unregister(root, slug)
    shutil.rmtree(root / "src/toons" / slug, ignore_errors=True)
    sp = root / "scripts/toon_sounds.py"
    if sp.exists():
        txt = sp.read_text()
        new = re.sub(rf"^def {re.escape(slug)}\(\):\n.*?(?=^def |^if __name__)", "", txt, flags=re.S | re.M)
        if new != txt:
            sp.write_text(new)


def unregister(root: Path, slug: str) -> None:
    """Drop a Short's import and <Composition> lines from src/Root.tsx (its folder is about to be rebuilt)."""
    rt = Path(root) / "src/Root.tsx"
    if rt.exists():
        comp = comp_id(slug)
        keep = [ln for ln in rt.read_text().splitlines(keepends=True)
                if f"./toons/{slug}/" not in ln and f'id="{comp}"' not in ln]
        rt.write_text("".join(keep))


def faces_check(cfg: dict, slug: str) -> tuple[bool | None, str]:
    """`node scripts/toon_faces.mjs <slug>`: (True, out) on OK, (False, out) when it flags frames, (None, why) if it
    could not run."""
    root = film_root(cfg)
    try:
        res = subprocess.run(["node", "scripts/toon_faces.mjs", slug], cwd=str(root), capture_output=True, text=True, timeout=900)
    except (OSError, subprocess.TimeoutExpired) as e:
        return None, f"{type(e).__name__}: {e}"
    out = (res.stdout + res.stderr).strip()
    if res.returncode == 0 and "OK" in out:
        return True, out.splitlines()[-1] if out else "OK"
    if res.returncode == 1 and "problem ranges" in out:
        return False, out
    return None, out[-800:]


def timing_files(cfg: dict, job: Path, timings: dict | None = None) -> None:
    """captions.srt (YouTube captions) and timing.json (which line each QA frame belongs to), from the voice timings."""
    job = Path(job)
    if timings is None:
        slug = json.loads((job / "script.json").read_text())["slug"]
        timings = json.loads((film_root(cfg) / "public/voice" / f"{slug}.json").read_text())
    write_srt(timings, job / "captions.srt", offset=0.0)
    (job / "timing.json").write_text(json.dumps([{"start": ln["start"], "end": ln["end"], "text": ln["text"]}
                                                 for ln in timings["lines"]]))


def joints_check(cfg: dict, slug: str) -> tuple[bool | None, str]:
    """`node scripts/toon_joints.mjs <slug>`: arms that snap between poses in one frame. Same returns as faces_check."""
    try:
        res = subprocess.run(["node", "scripts/toon_joints.mjs", slug], cwd=str(film_root(cfg)), capture_output=True,
                             text=True, timeout=300)
    except (OSError, subprocess.TimeoutExpired) as e:
        return None, f"{type(e).__name__}: {e}"
    out = (res.stdout + res.stderr).strip()
    if res.returncode == 0 and "OK" in out:
        return True, out.splitlines()[-1]
    if res.returncode == 1 and "arm jumps over" in out:
        return False, out
    return None, out[-300:]


def camera_check(cfg: dict, slug: str) -> tuple[bool | None, str]:
    """`node scripts/toon_camera.mjs <slug>`: shaking, flickering characters, faces behind the set. Same returns as faces_check."""
    try:
        res = subprocess.run(["node", "scripts/toon_camera.mjs", slug], cwd=str(film_root(cfg)), capture_output=True,
                             text=True, timeout=600)
    except (OSError, subprocess.TimeoutExpired) as e:
        return None, f"{type(e).__name__}: {e}"
    out = (res.stdout + res.stderr).strip()
    if res.returncode == 0 and "OK" in out:
        return True, out.splitlines()[-1]
    if res.returncode == 1 and "camera problems over" in out:
        return False, out
    return None, out[-300:]


def scene_problems(cfg: dict, slug: str) -> str:
    """Everything the no-render checks flag, as one text for one repair session ("" = clean, or a check could not run)."""
    out = []
    for name, check in (("FACE CHECK (node scripts/toon_faces.mjs", faces_check), ("CAMERA CHECK (node scripts/toon_camera.mjs", camera_check),
                        ("JOINT CHECK (node scripts/toon_joints.mjs", joints_check)):
        ok, text = check(cfg, slug)
        print(f"  {check.__name__}: {'OK' if ok else 'flagged' if ok is False else 'could not run: ' + text[-200:]}", flush=True)
        if ok is False and not (check is joints_check and not out):   # arm snaps alone are not worth a repair session
            out.append(f"{name} {slug}):\n{text[-9000:]}")   # a 65-line list is ~6000 characters
    return "\n\n".join(out)


def stage_sounds(cfg: dict, slug: str) -> None:
    """The Short's music bed + SFX (its own function in scripts/toon_sounds.py, written by the director)."""
    _run([sys.executable, "scripts/toon_sounds.py", slug], film_root(cfg), timeout=1800, what="toon_sounds.py")


# ---------------------------------------------------------------- 4. render

def _versions(root: Path) -> tuple[str, str]:
    deps = json.loads((root / "package.json").read_text()).get("dependencies", {})
    return deps.get("remotion", "4.0.545").lstrip("^~"), deps.get("react", "19.3.1").lstrip("^~")


def bundle_public(root: Path, slug: str, dst: Path) -> Path:
    """A public/ folder for the bundle with only this Short's audio (other Shorts' and films' wavs, cut clips and
    thumbnail frames stay home: smaller Kaggle upload)."""
    src = root / "public"
    shutil.rmtree(dst, ignore_errors=True)

    def skip(d: str, names: list[str]) -> set[str]:
        rel = Path(d).relative_to(src)
        drop = {n for n in names if str(rel) == "." and n in ("cuts", "thumbs")}
        if str(rel) in ("voice", "sfx"):
            drop |= {n for n in names if n.endswith((".wav", ".mp3")) and not n.startswith((f"{slug}.", f"{slug}_"))}
        return drop
    shutil.copytree(src, dst, ignore=skip)
    return dst


def stage_bundle(cfg: dict, slug: str, job: Path) -> Path:
    root = film_root(cfg)
    job = Path(job).resolve()
    out = job / "bundle"
    shutil.rmtree(out, ignore_errors=True)
    pub = bundle_public(root, slug, job / "bundle_public")
    _run(["npx", "remotion", "bundle", "src/index.ts", "--out-dir", str(out), f"--public-dir={pub}", "--log=error"],
         root, timeout=1800, what="remotion bundle")
    shutil.rmtree(pub, ignore_errors=True)
    return out          # keep the source maps: `remotion render <bundle>` reads bundle.js.map when it starts


def stage_render(cfg: dict, sc: dict, job: Path) -> Path:
    """Modal T4, then Kaggle T4 (each asserts the T4 drew the frames), else this machine (fallback_gl: never the laptop GPU)."""
    from . import toon_kaggle, toon_modal
    root, slug, t = film_root(cfg), sc["slug"], tcfg(cfg)
    job = Path(job).resolve()
    comp, raw = comp_id(slug), job / "raw.mp4"
    bundle = stage_bundle(cfg, slug, job)
    info = None
    if t["modal"].get("render", True):
        cap = float(t["modal"]["month_cap_usd"])
        ok, why = toon_modal.available(cap)
        if ok:
            try:
                rv, react = _versions(root)
                res = toon_modal.render(slug, comp, bundle, raw, job, remotion=rv, react=react,
                                        timeout_min=float(t["kaggle"]["render_timeout_min"]), cap_usd=cap)
                info = {"where": "modal-t4", "gl": "angle-egl", "renderer": res.get("renderer"), "minutes": res.get("_minutes"),
                        "render_s": (res.get("render") or {}).get("seconds")}
            except Exception as e:  # noqa: BLE001 - Kaggle, then here
                print(f"  modal render failed, trying Kaggle: {type(e).__name__}: {e}", flush=True)
        else:
            print(f"  modal unavailable ({why})", flush=True)
    if info is None and t["kaggle"].get("render", True):
        ok, why = toon_kaggle.available()
        if ok:
            try:
                rv, react = _versions(root)
                res = toon_kaggle.render(slug, comp, bundle, raw, job, remotion=rv, react=react,
                                         timeout_min=float(t["kaggle"]["render_timeout_min"]),
                                         queue_timeout_min=_queue_min(t))
                info = {"where": "kaggle-t4", "gl": "angle-egl", "renderer": res.get("renderer"), "minutes": res.get("_minutes"),
                        "render_s": (res.get("render") or {}).get("seconds")}
            except Exception as e:  # noqa: BLE001 - render here instead
                print(f"  kaggle render failed, rendering on this machine: {type(e).__name__}: {e}", flush=True)
        else:
            print(f"  kaggle unavailable ({why}): rendering on this machine", flush=True)
    if info is None:
        gl, n = fallback_gl(cfg), concurrency(cfg)
        t0 = time.time()
        print(f"  render: {comp} on this machine, --gl={gl} --concurrency={n}", flush=True)
        _run(["npx", "remotion", "render", str(bundle), comp, str(raw), f"--gl={gl}", f"--concurrency={n}", "--crf=16",
              "--timeout=240000", "--log=error"], root, what="remotion render",   # llvmpipe ~36 min
             timeout=stage_seconds(cfg, 3 * 3600, 20, "toon fallback render"))   # 20 min: master, QA, upload after it
        info = {"where": "github-runner" if os.environ.get("GITHUB_ACTIONS") == "true" else "local-cpu", "gl": gl,
                "minutes": round((time.time() - t0) / 60, 1)}
    shutil.rmtree(bundle, ignore_errors=True)
    _note(job, render=info)
    return raw


def master(cfg: dict, raw: Path, out: Path) -> None:
    """film/scripts/toon_master.py: face glow (RGB screen blend at 0.4), two-pass loudnorm to -14 LUFS / -2 dBTP, CPU encoder."""
    _run([sys.executable, "scripts/toon_master.py", str(raw), str(out)], film_root(cfg), timeout=3600, what="toon_master.py")


def motion_gate(cfg: dict, video: Path, job: Path, force: bool = False) -> dict:
    """film/scripts/qa_motion.py on the final render; cached in job/qa_motion.json while newer than the video."""
    cache = Path(job) / "qa_motion.json"
    if not force and cache.exists() and cache.stat().st_mtime >= Path(video).stat().st_mtime:
        try:
            return json.loads(cache.read_text())
        except ValueError:   # cut off by a killed job: measure again
            pass
    cache.unlink(missing_ok=True)
    res = subprocess.run([sys.executable, str(film_root(cfg) / "scripts/qa_motion.py"), str(video), "--json", str(cache)],
                         capture_output=True, text=True, timeout=3600)
    if not cache.exists():
        return {"error": (res.stderr or res.stdout)[-600:] or f"exit {res.returncode}"}
    return json.loads(cache.read_text())


# ---------------------------------------------------------------- 5. QA (called by agents.deterministic_checks)

def could_not_run(name: str, out: str) -> str:
    """The fail line for a check with no verdict. This machine's fault (no node, a timeout): hold the video and check it next
    night. The script itself crashed: the Short's code is broken (a missing export, an exception), which only a repair fixes,
    and holding it would wait forever."""
    from .heal import UNSEEN
    out = " ".join(out[-300:].split())
    if re.match(r"(OSError|FileNotFoundError|PermissionError|TimeoutExpired): ", out):
        return f"{UNSEEN.removeprefix('[fail] ')}: {name}: {out}"
    return f"{name}: the Short's code crashed it: {out}"


def qa_checks(cfg: dict, job: Path, add, facts: dict) -> None:
    """Toon gates: loudness -14 LUFS, speech heard, motion gate PASS, face check OK, no blank stretch, metadata."""
    from .agents import black_gaps, ebur_loudness
    job = Path(job)
    video = job / "video.mp4"
    meta = json.loads((job / "metadata.json").read_text()) if (job / "metadata.json").exists() else {}
    sc = json.loads((job / "script.json").read_text()) if (job / "script.json").exists() else {}
    lufs, peak, lra = ebur_loudness(video)
    facts.update({"lufs": lufs, "peak_dbfs": peak, "lra": lra})
    if lra is not None and lra > 3.0:   # advisory: the reference channel sits ~2.3 LU; measured, not the loudnorm LRA= target
        add("warn", f"loudness range {lra} LU (reference ~2.3, advisory only)")
    if lufs is None or not -15.0 <= lufs <= -13.0:
        add("fail", f"loudness {lufs} LUFS (want -14 +/- 1)")
    elif peak is not None and peak > -1.0:
        add("fail", f"audio true peak {peak} dBFS (want <= -1, mastered to -2)")
    else:
        add("ok", f"loudness {lufs} LUFS, true peak {peak} dBFS")
    cov = meta.get("speech_coverage")
    if cov is None:
        add("warn", "speech coverage not measured")
    else:
        add("ok" if cov >= 0.95 else "warn" if cov >= 0.90 else "fail", f"Whisper heard {cov:.0%} of the narration")
    gate = motion_gate(cfg, video, job)
    facts["qa_motion"] = gate.get("values")
    if gate.get("error"):
        add("warn", f"motion gate could not run: {gate['error'][-300:]}")   # the camera check below still covers shaking
    elif gate.get("passed"):
        add("ok", f"motion gate PASS ({motion_summary(gate)})")
    else:
        v = gate.get("values") or {}
        shake = {"roll flip p99 deg/frame", "camera shake px/frame", "worst 2 s shake px/frame"}   # qa_motion.SHAKE
        fails = set(gate.get("fails", []))
        advice = "; ".join(p for p, on in (
            ("calm the camera there (kit roll/kick/hand defaults — never add wiggle)", bool(fails & shake)),
            (cut_advice(gate.get("cut_frames") or []), "hard cuts" in fails),
            ("add story actions, reactors, background life and parallax there", bool(fails - shake - {"hard cuts"}))) if on)
        add("fail", "motion gate FAIL: " + ", ".join(f"{k} {v.get(k, 0):.2f}" for k in gate.get("fails", []))
            + f" ({advice})")
    if sc.get("slug"):
        ok, out = faces_check(cfg, sc["slug"])
        facts["faces"] = out[-400:]
        if ok is None:
            add("fail", could_not_run("face check", out))
        else:
            add("ok" if ok else "fail", "face check OK: no caption over a face, no edge crops" if ok
                else "face check: " + " | ".join(out.splitlines()[:6]))
        ok, out = camera_check(cfg, sc["slug"])   # shaking, flicker, faces behind the set
        facts["camera"] = out[-1500:]
        if ok is None:
            add("fail", could_not_run("camera check", out))
        else:
            # owner, 2026-12-20: small leftovers must not block a video. The repairs aim for zero; a handful only warns.
            left = int((re.findall(r"(\d+) camera problems over", out) or [0])[-1])
            add("ok" if ok else "fail" if left > CAMERA_LEFTOVERS else "warn", "camera check OK: steady, no flicker, no blocked faces" if ok
                else "camera check: " + " | ".join(ln for ln in out.splitlines()[:12] if ln.strip()))
        ok, out = joints_check(cfg, sc["slug"])   # advisory: never blocks a video
        facts["joints"] = out[-200:]
        if ok:
            add("ok", "joint check OK: no arm snaps between poses")
        else:
            add("warn", f"joint check: {out.splitlines()[-1][:200]}" if ok is False else f"joint check could not run: {out[-200:]}")
    dur = float(facts.get("duration_s") or meta.get("duration_s") or 0)
    gaps = black_gaps(video, dur)
    add("fail" if gaps else "ok", f"blank frames > 2 s at (start s, end s): {gaps}" if gaps else "no blank frames")
    cs = colour_stats(video)   # advisory ranges from the 31-short research (HSV means, 0-255)
    if cs:
        facts["brightness"], facts["saturation"] = cs
        if not (130 <= cs[0] <= 170 and 95 <= cs[1] <= 130):
            add("warn", f"colour brightness {cs[0]:.0f}, saturation {cs[1]:.0f} (reference 130-170 / 95-130, advisory only)")
    if sc.get("slug") and dur:   # advisory: speech from frame 0, short tail after the last word
        wf = film_root(cfg) / "public" / "voice" / f"{sc['slug']}.words.json"
        try:
            st = speech_timing(json.loads(wf.read_text()) if wf.exists() else [], dur)
        except Exception:  # noqa: BLE001 - advisory only
            st = None
        if st:
            facts["speech_timing"] = st
            if st["first_start_s"] > 0.25 or not (0.4 <= st["end_gap_s"] <= 1.5):
                add("warn", f"speech timing first word at {st['first_start_s']} s, ends {st['end_gap_s']} s before the end "
                            f"(reference 0.00 s / 0.4-1.0 s tail, advisory only)")
    title, desc = meta.get("title", ""), meta.get("description", "")
    add("ok" if title and len(title) <= 100 and "Explained in Under" not in title else "fail", f"toon title: {title!r}")
    if title_flags(title):       # advisory only: the winnable patterns still come from the title_style lever
        add("warn", f"toon title style flags (advisory): {', '.join(title_flags(title))}")
    srcs = len(re.findall(r"^• .+: https?://", desc, re.M))
    add("ok" if srcs >= 1 else "warn", f"{srcs} checked source(s) credited")
    add("ok" if (job / "thumbnail.jpg").exists() else "warn", "topic thumbnails made" if (job / "thumbnail.jpg").exists()
        else "no thumbnail.jpg")


# ---------------------------------------------------------------- 6. thumbnails, persistence

def stage_thumbnails(cfg: dict, sc: dict, job: Path) -> list[Path]:
    """Three topic thumbnails from the Short's own frames (thumbs.py), frames re-rendered clean on the CPU."""
    from .thumbs import make
    guidance = (f"Only the trick object ({sc.get('trick_object', '')}) may get the red ring. Frame 0 shows the stakes "
                "in the world; a stakes thumbnail must not put its headline on top of an in-world sign.")
    try:
        t0 = time.monotonic()
        files = make(cfg, sc, job, comp_id(sc["slug"]), "toon", frame_props={"thumb": True}, gl=CPU_GL, guidance=guidance)
        print(f"  topic thumbnails: {', '.join(f.name for f in files)} ({time.monotonic() - t0:.0f} s)", flush=True)
        return files
    except Exception as e:  # noqa: BLE001 - QA warns; the Short can still go out with YouTube's frame
        print(f"  topic thumbnails failed: {type(e).__name__}: {e}", flush=True)
        return []


def _reviewed(job: Path) -> bool:
    v, q = Path(job) / "video.mp4", Path(job) / "qa.json"
    return v.exists() and q.exists() and q.stat().st_mtime >= v.stat().st_mtime


def passed_qa(job: Path) -> bool:
    """The job holds a finished video whose own QA (newer than the video) was pass or warn."""
    try:
        return _reviewed(job) and (Path(job) / "metadata.json").exists() and \
            json.loads((Path(job) / "qa.json").read_text()).get("verdict") in ("pass", "warn")
    except (OSError, ValueError):
        return False


def persist_toon(cfg: dict, job: Path, sc: dict, release_only: bool = False) -> str | None:
    """CI only: commit the generated Short (scenes, score, narration + timings) back and attach the render, script,
    thumbnails and the voice wav to the release toon-<slug>. release_only=True uploads the release WITHOUT the git
    commit -- for a build that died mid-director, whose scenes may not type-check and must not poison main."""
    from .cuts import persist
    slug = sc["slug"]
    wav = film_root(cfg) / "public/voice" / f"{slug}.wav"
    if wav.exists():
        shutil.copy2(wav, Path(job) / "voice.wav")   # without it every heal night re-voices from scratch
    # the narration spec + timings ride along too: stage_voice's cache needs all of them to skip
    for src, name in ((film_root(cfg) / "narration" / f"{slug}.json", "narration.json"),
                      (film_root(cfg) / "public/voice" / f"{slug}.json", "voice-timings.json"),
                      (film_root(cfg) / "public/voice" / f"{slug}.words.json", "voice-words.json")):
        if src.exists():
            shutil.copy2(src, Path(job) / name)
    paths = [] if release_only else [f"film/src/toons/{slug}", "film/src/toon", "film/src/Root.tsx",
                                     "film/scripts/toon_sounds.py", f"film/narration/{slug}.json",
                                     f"film/public/voice/{slug}.json", f"film/public/voice/{slug}.words.json"]
    return persist(cfg, job, paths, f"toon: {sc.get('subject', slug)} ({slug}) [skip ci]", f"toon-{slug}",
                   sc.get("subject", slug), "Toon Short render, script, voice and thumbnail variants (yt-auto).",
                   # never overwrite the release's reviewed video with a cut-off or unreviewed one
                   skip=() if _reviewed(job) else ("video.mp4", "metadata.json", "qa.json"))


def _persist_quiet(cfg: dict, job: Path, sc: dict) -> None:
    """Incremental persist between stages (best effort): the nightly heal resumes from the release,
    so script/voice/scenes must leave the runner before the expensive render even starts."""
    try:
        persist_toon(cfg, job, sc)
    except Exception as e:  # noqa: BLE001 - the final persist reports properly; never fail a build on this
        print(f"  incremental persist failed (final persist will retry): {e}", flush=True)


# ---------------------------------------------------------------- the builder (format contract)

def build_toon(cfg: dict, topic: str | None = None, job: Path | None = None, *, guidance: str = "",
               feedback: list[str] | None = None, on_script=None, past: list[str] | None = None,
               recent: list[dict] | None = None, levers: dict | None = None, repair: str | None = None) -> Path:
    """levers: learn.py picks (title_style picks the title, length the word budget, hook_style goes to the writer
    through `guidance`). repair: QA failures to hand the director before re-rendering (heal pass)."""
    box: dict = {}
    try:
        return _build_toon(cfg, topic, job, guidance=guidance, feedback=feedback, on_script=on_script, past=past,
                           recent=recent, levers=levers or {}, repair=repair, box=box)
    except Exception:
        if box.get("sc") and box.get("job"):
            try:   # release only: a half-written director output must never reach main's type-check
                persist_toon(cfg, box["job"], box["sc"], release_only=True)
            except Exception as e2:  # noqa: BLE001 - never mask the real error
                print(f"  persist after failure failed: {e2}", flush=True)
        raise


def _script(cfg: dict, topic, past, recent, guidance, feedback, levers) -> dict:
    from . import _done, _stage
    from .analytics import acfg, script_text, too_similar
    t0 = _stage("toon script (claude -p)")
    out_root = cfg["_root"] / cfg["output_dir"]
    local = [json.loads(p.read_text()) for p in sorted(out_root.glob("*/script.json"))]
    past = list(dict.fromkeys([*(past or []), *(x.get("subject") or x.get("title", "") for x in local)]))
    recent = [*(recent or []), *({"title": x.get("title", ""), "text": script_text(x)} for x in local if "lines" in x)]
    fb, a = list(feedback or []), acfg(cfg)
    for _ in range(3):
        sc = write_script(cfg, topic, past, guidance, fb, levers)
        hit = too_similar(sc["title"], script_text(sc), recent[-a["similarity_window"]:], a["similarity_threshold"])
        if not hit:
            break
        fb.append(f"POLICY GUARD: {sc['subject']!r} is too close to {hit[1]!r}. Pick a different story and slug.")
    else:
        raise RuntimeError(f"toon writer: 3 drafts all repeated earlier videos (last: {hit[1]!r})")
    sc = gate_script(cfg, sc, topic, past, guidance, fb, levers)
    kept = check_sources(sc.get("sources") or [])
    if not kept:
        raise RuntimeError("toon writer: none of the cited source URLs load; refusing to publish uncredited")
    sc["sources"] = kept
    sc["description"] = describe(sc)
    sc["levers"], sc["topic"] = levers, topic or ""
    _done(t0)
    return sc


def gate_script(cfg: dict, sc: dict, topic, past, guidance, fb, levers, rewrites: int = 2,
                words: tuple[int, int] | None = None) -> dict:
    """The story rules (hard: reject closes the row; fix rewrites, and minor issues still left after `rewrites` are
    accepted and recorded in sc["story_check"], owner 2026-12-20) plus the factual script check (rewrites; QA's
    script check has the last word)."""
    for attempt in range(rewrites + 1):
        story = story_check(cfg, sc, topic or "")
        if story["verdict"] == "reject":
            raise StoryRejected(story.get("reason") or "breaks the toon story rules")
        issues = precheck_script(cfg, sc) if attempt < rewrites or story["verdict"] == "pass" else []
        if story["verdict"] == "fix":
            issues = [f"STORY RULE: {i}" for i in (story.get("issues") or [story.get("reason", "")])] + issues
        if not issues:
            sc["story_check"] = {"verdict": "pass", "reason": story.get("reason", "")}
            return sc
        if attempt == rewrites:
            break
        print(f"  script checks found {len(issues)} problem(s), rewriting: {issues}", flush=True)
        slug = sc["slug"]
        sc = write_script(cfg, sc["subject"], past, guidance, fb + [
            f"SCRIPT CHECK (fix these, keep the same story and subject {sc['subject']!r}): " + " | ".join(issues)], levers, words=words)
        sc["slug"] = slug
    if story["verdict"] != "pass":   # "fix" only: minor slips don't block the video, they're noted for the owner
        print(f"  story check: minor issues left after {rewrites} rewrites, accepting: {story.get('reason', '')}", flush=True)
        sc["story_check"] = {"verdict": "fix", "reason": story.get("reason", ""), "issues": story.get("issues") or []}
        return sc
    sc["story_check"] = {"verdict": "pass", "reason": story.get("reason", "")}
    return sc


def fit_length(cfg: dict, sc: dict, job: Path, timings: dict) -> tuple[dict, dict]:
    """The voice decides the length: narration outside the arm's speech range gets up to TWO rewrites of the same story to the
    word count that measured voice would need, re-voicing after each. One rewrite is not always enough: the pace
    drifts between drafts (2026-12-13: 303 words at 96 s, the ~280-word rewrite voiced at 102 s -- CPU pace is
    not the T4 pace, and line lengths move it too). Still outside -> RuntimeError (heal.diagnose maps it to
    timeout/resume, never a 75 s 'Short', never a bug)."""
    lo, hi = speech_range(sc.get("levers") or {})
    for attempt in range(3):
        d = float(timings["duration"])
        if lo <= d <= hi:
            return sc, timings
        if attempt == 2:
            break
        words = sum(len(ln["text"].split()) for ln in sc["lines"])
        want = word_target(words, d, want_s=(lo + hi) / 2)
        print(f"  narration is {d:.1f} s ({words} words), outside {lo:.0f}-{hi:.0f} s: rewriting to ~{want} words", flush=True)
        budget = (want - 5, want + 5)   # every rewrite below keeps it: with the arm's normal budget in the prompt, the story
        fb = [                          # check's rewrite undid the cut (2026-12-22 venonapile: 98 -> 95 -> 105 s)
            f"LENGTH: the voiced narration of your last draft ran {d:.0f} seconds at {words} words "
            f"({words / max(d, 1):.1f} words/second). Keep the same story, hook and twist but write "
            f"{want - 5}-{want + 5} words in total (it must voice to {lo:.0f}-{hi:.0f} seconds)."]
        new = write_script(cfg, sc["subject"], [], "", fb, sc.get("levers") or {}, words=budget)
        new = gate_script(cfg, {**new, "slug": sc["slug"]}, sc.get("topic"), [], "", fb, sc.get("levers") or {}, rewrites=1,
                          words=budget)
        new["slug"], new["levers"], new["topic"] = sc["slug"], sc.get("levers"), sc.get("topic", "")
        new["sources"] = check_sources(new.get("sources") or []) or sc.get("sources") or []
        new["description"] = describe(new)
        sc = new
        (Path(job) / "script.json").write_text(json.dumps(sc, indent=2, ensure_ascii=False))
        clear_partial(film_root(cfg), sc["slug"])   # new lines: the old scenes no longer match (stage_direct skips on film.json)
        timings = stage_voice(cfg, sc, job)
    raise RuntimeError(f"toon narration is {timings['duration']:.1f} s even after a rewrite to length (want {lo:.0f}-{hi:.0f} s)")


def _build_toon(cfg: dict, topic, job, *, guidance, feedback, on_script, past, recent, levers, repair, box) -> Path:
    from . import _done, _slug, _stage
    out_root = cfg["_root"] / cfg["output_dir"]
    out_root.mkdir(exist_ok=True)
    if job and (Path(job) / "script.json").exists():
        sc = json.loads((Path(job) / "script.json").read_text())
        jj = Path(job) / "job.json"
        if not jj.exists():   # a job restored from its release on a fresh runner: without this QA took it for a
            # duo Short (15-60 s bound, no toon gates, KeyError 'speaker' in the vision check), 2026-12-13..16
            jj.write_text(json.dumps({"format": "toon", "style": "toon", "created": time.time()}))
    else:
        sc = _script(cfg, topic, past, recent, guidance, feedback, levers)
        job = Path(job or out_root / f"{date.today():%Y%m%d}-{_slug(sc['slug'])}-toon")
        job.mkdir(parents=True, exist_ok=True)
        (job / "script.json").write_text(json.dumps(sc, indent=2, ensure_ascii=False))
        (job / "job.json").write_text(json.dumps({"format": "toon", "style": "toon", "created": time.time()}))
    job = Path(job)
    box.update(sc=sc, job=job)
    if not repair and passed_qa(job):   # resumed after its upload failed: the video is finished and judged, only send it
        print("  finished video with a passed QA found, nothing to rebuild", flush=True)
        return job
    if on_script:
        on_script(sc, job)
    slug = sc["slug"]
    print(f"  {sc['title']!r} ({slug}): {len(sc['lines'])} lines, {sum(len(ln['text'].split()) for ln in sc['lines'])} words")

    t0 = _stage("voice (Chatterbox on Kaggle's T4, Whisper-checked takes)")
    timings = stage_voice(cfg, sc, job)
    sc, timings = fit_length(cfg, sc, job, timings)
    box.update(sc=sc)
    _done(t0)
    print(f"  {timings['duration']:.1f}s of narration")
    _persist_quiet(cfg, job, sc)   # script + voice off the runner NOW: a later kill must not lose them

    t0 = _stage("scenes (Claude Code director, film/TOON.md)")
    stage_direct(cfg, sc, timings)   # type-checked inside: committing after this is safe
    _done(t0)
    _persist_quiet(cfg, job, sc)
    if repair:
        t0 = _stage("repair (QA failures back to the director)")
        stage_repair(cfg, sc, repair, job)
        _done(t0)

    t0 = _stage("scene checks before the render (faces, camera, arms)")
    todo = scene_problems(cfg, slug)
    if todo:
        print(f"  flagged, one repair pass:\n{todo[-2000:]}", flush=True)
        try:
            stage_repair(cfg, sc, todo)
            todo = scene_problems(cfg, slug)
        except Exception as e:  # noqa: BLE001 - out of time / usage: render what we have, QA decides
            if not repair_gave_up(e):
                raise
            print(f"  scene repair gave up: {type(e).__name__}: {str(e)[:300]}", flush=True)
    print(f"  scene checks: {'still flagged (QA decides)' if todo else 'done'}")
    _done(t0)

    t0 = _stage("music + sound effects (code-made)")
    stage_sounds(cfg, slug)
    _done(t0)

    timing_files(cfg, job, timings)

    def render_and_check() -> dict:
        t0 = _stage("render (Kaggle T4, else this machine)")
        raw = stage_render(cfg, sc, job)
        _done(t0)
        t0 = _stage("master (face glow, -14 LUFS) + speech check")
        master(cfg, raw, job / "video.mp4")
        raw.unlink(missing_ok=True)
        from .agents import ebur128
        lufs, peak = ebur128(job / "video.mp4")
        cover = speech_coverage(job / "video.mp4", sc["lines"])
        print(f"  {lufs} LUFS, true peak {peak} dBFS, Whisper heard {cover:.0%} of the script")
        _done(t0)
        dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                    str(job / "video.mp4")], capture_output=True, text=True).stdout.strip())
        from .seo import tags
        ph = phrases(sc)
        meta = {"title": sc["title"], "description": sc["description"], "format": "toon",
                "tags": tags(ph[0] if ph else sc.get("subject", ""), ph[1:], [sc.get("subject", ""), *(sc.get("tags") or [])]),
                "playlist": None, "duration_s": round(dur, 1), "loudness_lufs": lufs, "peak_dbfs": peak,
                "speech_coverage": round(cover, 3), "composition": comp_id(slug),
                "search_phrases": sc.get("search_phrases") or [], "hook_text": sc.get("hook_text") or [],
                "captions": sc.get("captions") or {}, "best_caption": sc.get("best_caption"),
                "hashtags": sc.get("hashtags") or [], "social": social_meta(sc)}
        bj = job / "build.json"
        if bj.exists():
            meta.update({k: v for k, v in json.loads(bj.read_text()).items() if k in ("voice", "render")})
        (job / "metadata.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False))
        return meta

    meta = render_and_check()
    t0 = _stage("thumbnails (topic, from the Short's frames)")
    if not stage_thumbnails(cfg, sc, job):
        # Warn-QA would publish with a random YouTube frame, silently, every night. This one
        # needs a human/code fix, so it earns the phone push.
        from .notify import alert
        alert("yt-auto: toon went out without thumbnails",
              f"{sc['title']!r}: thumbnail generation failed; Shorts have no thumbnail slot, "
              "so YouTube picks a frame. See the nightly run log.")
    _done(t0)

    from .agents import qa_review
    from .heal import fail_lines
    t0 = _stage("QA (motion gate, faces, loudness, visual review, script check)")
    qa = qa_review(cfg, job, force=True)
    for _ in range(int(tcfg(cfg).get("repairs", 1))):
        visual = fail_lines(qa["notes"], "visual")
        if qa["verdict"] != "fail" or not visual:
            break
        try:
            # QA notes quote only the first lines of a check: fixing 12 of 58 problems per render never converges
            stage_repair(cfg, sc, "\n\n".join(x for x in (visual, scene_problems(cfg, slug)) if x), job)
            with render_or_rollback(job):
                meta = render_and_check()
        except Exception as e:  # noqa: BLE001 - re-raised below unless the repair just ran out of time / usage
            if not repair_gave_up(e):
                raise
            _note(job, repair="gave_up")
            print(f"  repair gave up, keeping the finished video with its QA fail: {type(e).__name__}: {str(e)[:300]}", flush=True)
            break
        qa = qa_review(cfg, job, force=True)
    print(f"  QA {qa['verdict']}")
    _done(t0)
    rel = persist_toon(cfg, job, sc)
    if rel:
        meta["release_url"] = rel
        (job / "metadata.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False))
    elif os.environ.get("GITHUB_ACTIONS") == "true":
        # The row still publishes (the preview upload carries it), but heal/resume would find
        # nothing on the release: say so loudly in the job record instead of a bare print.
        print("  WARNING: persist failed on CI -- scenes/video did not leave this runner", flush=True)
        _note(job, persist="failed")
    print(f"\n✔ {job / 'video.mp4'}  {meta['title']!r}")
    return job


# ---------------------------------------------------------------- self-healing (pipeline.repairer_for)

def repair_toon(cfg: dict, job: Path, qa_notes: str) -> Path:
    """Fix a QA-failed toon in place and rebuild it from its cached stages: script fails -> rewrite the same story and
    drop its narration + scenes; motion/face/visual fails -> the director repairs the scenes; audio fails -> the
    re-render and master fix them."""
    from .heal import fail_lines
    job = Path(job)
    sc = json.loads((job / "script.json").read_text())
    script_issues = fail_lines(qa_notes, "script")
    if script_issues:
        print(f"  heal: rewriting the script ({len(script_issues.splitlines())} issue(s))", flush=True)
        new = write_script(cfg, sc["subject"], [], "", [
            f"SCRIPT CHECK (fix these, keep the same story and subject {sc['subject']!r}):\n{script_issues}"],
            sc.get("levers") or {"title_style": sc.get("title_style")})
        new["slug"], new["levers"] = sc["slug"], sc.get("levers")
        new["sources"] = check_sources(new.get("sources") or []) or sc.get("sources") or []
        new["topic"] = sc.get("topic", "")
        new = gate_script(cfg, new, new["topic"], [], "", [], new.get("levers") or {}, rewrites=1)
        new["slug"], new["levers"], new["topic"] = sc["slug"], sc.get("levers"), sc.get("topic", "")
        new["description"] = describe(new)
        root, slug = film_root(cfg), sc["slug"]
        unregister(root, slug)
        shutil.rmtree(root / "src/toons" / slug, ignore_errors=True)
        for p in (root / "narration" / f"{slug}.json", *(root / "public/voice" / f"{slug}{e}" for e in (".wav", ".json", ".words.json"))):
            p.unlink(missing_ok=True)
        (job / "script.json").write_text(json.dumps(new, indent=2, ensure_ascii=False))
    visual = fail_lines(qa_notes, "visual")
    kept = _reviewed(job) and (job / "metadata.json").exists()
    if script_issues or not kept:   # the old video no longer matches the script, or there is none: nothing to keep
        for name in ("video.mp4", "qa.json", "metadata.json", "qa_motion.json"):
            (job / name).unlink(missing_ok=True)
        return build_toon(cfg, None, job, repair=visual or None)
    try:
        with render_or_rollback(job):
            return build_toon(cfg, None, job, repair=visual or None)
    except Exception as e:  # noqa: BLE001 - re-raised unless the repair just ran out of time / usage
        if not repair_gave_up(e):
            raise
        _note(job, repair="gave_up")
        print(f"  heal gave up, keeping the earlier video with its QA fail: {type(e).__name__}: {str(e)[:300]}", flush=True)
        return job
