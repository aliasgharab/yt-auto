"""yt-auto: automated faceless tech-explainer pipeline.

  yt-auto make --format film [--topic "..."]    # 2-3 min documentary film (Remotion, film/) -> out/<date>-<slug>-film/
  yt-auto make --format toon [--topic "..."]    # 40-65 s cartoon story Short (film/TOON.md) -> out/<date>-<slug>-toon/
  yt-auto make --format short [--topic "..."]   # full local build -> out/<slug>-<format>/
  yt-auto make --from out/<dir>                  # rebuild an existing job, reusing its script
  yt-auto youtube-auth / youtube-check            # one-time YouTube login / verify (docs/youtube-setup.md)
  yt-auto qa --from out/<dir>                    # QA-check a finished job -> <dir>/qa.json
  yt-auto ideas --n 3                            # research video ideas (prints only)
"""

import argparse
import json
import re
import time
from datetime import date
from pathlib import Path

from .config import load_config


def _slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:50]


def _stage(name: str):
    print(f"\n▶ {name}", flush=True)
    return time.time()


def _done(t0):
    print(f"  done in {time.time() - t0:.1f}s", flush=True)


def build(cfg: dict, fmt: str, topic: str | None = None, job: Path | None = None) -> Path:
    from . import assemble, captions, render, script, thumbnail, tts

    root = cfg["_root"]
    out_root = root / cfg["output_dir"]
    out_root.mkdir(exist_ok=True)

    # --- script (cached) ---
    if job and (job / "script.json").exists():
        sc = json.loads((job / "script.json").read_text())
        fmt = json.loads((job / "job.json").read_text())["format"]
    else:
        t0 = _stage("script + fact-check (claude -p)")
        past = [json.loads(p.read_text())["title"] for p in out_root.glob("*/script.json")]
        sc = script.write_script(cfg, fmt, topic, past)
        _done(t0)
        job = job or out_root / f"{date.today():%Y%m%d}-{_slug(sc['title'])}-{fmt}"
        job.mkdir(parents=True, exist_ok=True)
        (job / "script.json").write_text(json.dumps(sc, indent=2))
        (job / "job.json").write_text(json.dumps({"format": fmt, "created": time.time()}))
    size = tuple(cfg["formats"][fmt]["size"])
    words = sum(len(s["narration"].split()) for s in sc["scenes"])
    print(f"  {sc['title']!r}: {len(sc['scenes'])} scenes, {words} words")

    t0 = _stage("voice (kokoro)")
    durs = tts.synth_scenes(sc["scenes"], cfg, job)
    _done(t0)
    print(f"  {sum(durs):.1f}s of narration")

    t0 = _stage("visuals")
    frames_dir = job / "frames"
    frames_dir.mkdir(exist_ok=True)
    frames = [render.render_scene(s["visual"], size, cfg, frames_dir, i) for i, s in enumerate(sc["scenes"])]
    _done(t0)

    t0 = _stage("captions (faster-whisper alignment)")
    full_text = " ".join(s["narration"] for s in sc["scenes"])
    words_t = captions.word_timings(job / "narration.wav", full_text)
    captions.write_srt(words_t, job / "captions.srt")
    ass = None
    if fmt == "short":
        ass = job / "captions.ass"
        captions.write_ass(words_t, size, ass)
    _done(t0)

    t0 = _stage("assemble (ffmpeg)")
    assemble.assemble(frames, durs, job / "narration.wav", ass, size, cfg, job / "video.mp4",
                      music_dir=root / "assets" / "music")
    _done(t0)

    thumbnail.make_thumbnail(sc, cfg, job / "thumbnail.jpg")
    meta = {"title": sc["title"], "description": sc["description"], "tags": sc["tags"],
            "format": fmt, "duration_s": round(sum(durs), 1)}
    if fmt == "short" and "#shorts" not in meta["description"].lower():
        meta["description"] += "\n#shorts"
    (job / "metadata.json").write_text(json.dumps(meta, indent=2))
    print(f"\n✔ {job / 'video.mp4'}")
    return job


def _write_duo_script(cfg: dict, topic, past, guidance: str = "", feedback: list[str] | None = None) -> dict:
    """Call duo.write_script with guidance/feedback when it supports them (older 3-arg signature otherwise)."""
    import inspect

    from . import duo

    params = inspect.signature(duo.write_script).parameters
    kw = {}
    if "guidance" in params:
        kw["guidance"] = guidance
    if "feedback" in params:
        kw["feedback"] = feedback
    return duo.write_script(cfg, topic, past, **kw)


def write_unique_script(cfg: dict, topic, past, guidance: str = "", feedback: list[str] | None = None,
                        recent: list[dict] | None = None, write=None) -> dict:
    """Writer + editor, then the policy guard (YouTube "inauthentic content"): a script too similar to
    one of the last N titles/scripts is regenerated with that feedback; after 3 tries it raises."""
    from .analytics import acfg, script_text, too_similar

    a = acfg(cfg)
    write = write or _write_duo_script
    recent = (recent or [])[-a["similarity_window"]:]
    fb = list(feedback or [])
    for attempt in range(3):
        sc = write(cfg, topic, past, guidance, fb)
        hit = too_similar(sc.get("title", ""), script_text(sc), recent, a["similarity_threshold"])
        if not hit:
            sc["similarity_tries"] = attempt + 1
            return sc
        print(f"  policy guard: {hit[0]:.2f} similar to {hit[1]!r}, rewriting", flush=True)
        fb.append(f"POLICY GUARD: your last draft ({sc.get('title')!r}) was {hit[0]:.0%} similar to our existing "
                  f"video {hit[1]!r}. Repetitive videos break YouTube's inauthentic-content rule: choose a clearly "
                  "different subtopic, title and wording.")
    raise RuntimeError(f"policy guard: 3 drafts were all >= {a['similarity_threshold']} similar to existing videos "
                       f"(last: {hit[1]!r}, {hit[0]:.2f})")


DUO_RETIRED = ("the Hiro/Baymax duo Short format is retired: its characters, voice clones and gameplay "
               "background are other people's copyrighted work (claims, strikes, no monetisation). "
               "Set duo.enabled: true in config.yaml only if you own the rights.")


class DuoRetired(RuntimeError):
    pass


def duo_enabled(cfg: dict) -> bool:
    return bool((cfg.get("duo") or {}).get("enabled", False))


def build_short(cfg: dict, topic: str | None = None, job: Path | None = None, guidance: str = "",
                feedback: list[str] | None = None, on_script=None, past: list[str] | None = None,
                recent: list[dict] | None = None) -> Path:
    """Two-character dialogue Short over gameplay. on_script(sc, job) is called once the script exists.
    past: titles already made (e.g. from Notion); merged with the titles found in out/.
    recent: [{"title", "text"}] of recent videos for the similarity guard (merged with out/)."""
    from . import duo

    if not duo_enabled(cfg):
        raise DuoRetired(DUO_RETIRED)
    out_root = cfg["_root"] / cfg["output_dir"]
    out_root.mkdir(exist_ok=True)
    if job and (job / "script.json").exists():
        sc = json.loads((job / "script.json").read_text())
    else:
        t0 = _stage("dialogue script + edit pass (claude -p)")
        from .analytics import script_text
        local = [json.loads(p.read_text()) for p in sorted(out_root.glob("*/script.json"))]
        past = list(dict.fromkeys([*(past or []), *(x["title"] for x in local)]))
        recent = [*(recent or []), *({"title": x["title"], "text": script_text(x)} for x in local if "lines" in x)]
        sc = write_unique_script(cfg, topic, past, guidance, feedback, recent)
        _done(t0)
        job = job or out_root / f"{date.today():%Y%m%d}-{_slug(sc['title'])}-short"
        job.mkdir(parents=True, exist_ok=True)
        (job / "script.json").write_text(json.dumps(sc, indent=2))
        (job / "job.json").write_text(json.dumps({"format": "short", "style": "duo", "created": time.time()}))
    if on_script:
        on_script(sc, job)
    words = sum(len(ln["text"].split()) for ln in sc["lines"])
    print(f"  {sc['title']!r}: {len(sc['lines'])} lines, {words} words")
    for ln in sc["lines"]:
        print(f"    {ln['speaker']:>7}: {ln['text']}" + ("   [popup]" if ln.get("popup") else ""))

    t0 = _stage("voices, captions, composite")
    timing = duo.build_audio_and_video(sc, cfg, job)
    _done(t0)
    meta = {"title": sc["title"], "description": sc["description"], "tags": sc["tags"],
            "format": "short", "duration_s": round(timing[-1]["end"] + 0.6, 1)}
    if "#shorts" not in meta["description"].lower():
        meta["description"] += "\n#shorts"
    (job / "metadata.json").write_text(json.dumps(meta, indent=2))
    print(f"\n✔ {job / 'video.mp4'}  ({meta['duration_s']}s)")
    return job


def main():
    ap = argparse.ArgumentParser(prog="yt-auto")
    sub = ap.add_subparsers(dest="cmd", required=True)
    mk = sub.add_parser("make", help="build one video locally")
    mk.add_argument("--format", choices=["short", "long", "film", "toon"], default=None,
                    help="default: config default_format")
    mk.add_argument("--topic")
    mk.add_argument("--from", dest="job", type=Path, help="existing job dir to rebuild")
    from . import agents, heal, pipeline, report, social, youtube
    heal.register(sub)
    youtube.register(sub)
    pipeline.register(sub)
    agents.register(sub)
    report.register(sub)
    social.register(sub)
    a = ap.parse_args()
    if youtube.run(a.cmd):
        return
    cfg = load_config()
    if getattr(a, "func", None):
        raise SystemExit(a.func(a, cfg))
    if a.cmd == "make":
        job = a.job.resolve() if a.job else None
        jj = json.loads((job / "job.json").read_text()) if job else {}
        style = jj.get("style")
        fmt = jj.get("format") or a.format or cfg.get("default_format") or "short"
        if fmt == "film":
            from .film import build_film
            build_film(cfg, a.topic, job)
        elif fmt == "toon":
            from .toon import build_toon
            build_toon(cfg, a.topic, job)
        elif (fmt == "short" and not job) or style == "duo":
            build_short(cfg, a.topic, job)
        else:
            build(cfg, fmt, a.topic, job)
