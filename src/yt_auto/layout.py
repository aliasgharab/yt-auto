"""Layout check: catches clipped, unsafe, covered and colliding text BEFORE the (slow) full render.

  probe(root, comp, out, ...)   film/scripts/probe.mjs: evaluates sampled frames in headless Chrome (CPU,
                                no screenshots) and returns every visible text box, face and media box
                                (and, with all_frames, a fingerprint of every frame for segments.py)
  check(report) -> [issue]      the rules below, grouped over consecutive sampled frames
  lines(issues) -> [str]        "[fail] layout: ..." lines for QA notes and the director's repair prompt

  python -m yt_auto.layout FilmTanstack [--frames 900-1200] [--props p.json]   (also: yt-auto layout)

The boxes are measured in the browser after every CSS/SVG transform (a Cam push-in, an SVG viewBox), so
FitText, HTML text and raw SVG <text> are all covered. Rules (the text rules in film/CLAUDE.md):
  cut      text partly outside the frame, or partly hidden by the container that clips it
  safe     text outside the safe area (film/src/components/safe.ts: 96/64 px in 16:9; 72 px sides,
           180 top, 360 bottom in 9:16 Shorts)
  overlap  two texts drawn over each other
  face     text over a face (Hero's or the Shadow's head)
  fit      a FitText whose text does not fit its box even at minFontSize
  covered  something opaque drawn over the text
  small    text rendered smaller than MIN_FONT px (on a 1080 px short side)
  crop     film footage (video/canvas) cropped by its frame: text inside it may be cut ("$570,000,(")
A problem seen on one sampled frame only (shorter than ~2 samples) is a warning; seen on two or more
consecutive samples it fails, except for safe-area overhangs of a few px and covered/small text (warnings).
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

EVERY = 12                 # layout sample spacing in frames (0.4 s at 30 fps)
SAFE_WIDE = (96, 96, 64, 64)          # left, right, top, bottom (film/src/components/safe.ts)
SAFE_TALL = (72, 72, 180, 360)
SAFE_SLACK = 8             # px a text may overhang the safe line before it counts
SAFE_FAIL = 32             # px over the safe line: more fails (when it persists), less is a warning
MOVING = 12                # px per sample (median): text moving through an edge (a crate on a belt) only warns
CUT_SLACK = 3              # px of glyph overhang ignored at an edge
MIN_FONT = 18              # px on a 1080 px short side; smaller is a warning
MIN_FONT_FAIL = 13
MIN_OPACITY = 0.3          # fainter text is ignored (fading in/out)
OVERLAP_SHARE = 0.25       # of the smaller text's area
FACE_SHARE = 0.12          # of the face area (or 40% of the text)
COVERED_SHARE = 0.55       # of the text's sample points


# ---------------------------------------------------------------- geometry

def _area(b) -> float:
    return max(0.0, b[2]) * max(0.0, b[3])


def _inter(a, b):
    x, y = max(a[0], b[0]), max(a[1], b[1])
    w = min(a[0] + a[2], b[0] + b[2]) - x
    h = min(a[1] + a[3], b[1] + b[3]) - y
    return (x, y, w, h) if w > 0 and h > 0 else (x, y, 0.0, 0.0)


def _shrink(b, k):
    return (b[0] + b[2] * k, b[1] + b[3] * k, b[2] * (1 - 2 * k), b[3] * (1 - 2 * k))


def safe_rect(w: int, h: int):
    left, right, top, bottom = SAFE_TALL if h > w else SAFE_WIDE
    return (left, top, w - left - right, h - top - bottom)


def _overhang(b, r) -> dict:
    """px by which box b sticks out of rect r on each side (only the sides that do)."""
    out = {"left": r[0] - b[0], "right": b[0] + b[2] - (r[0] + r[2]),
           "top": r[1] - b[1], "bottom": b[1] + b[3] - (r[1] + r[3])}
    return {k: round(v) for k, v in out.items() if v > 0}


def _sides(o: dict) -> str:
    return ", ".join(f"{k} {v} px" for k, v in sorted(o.items(), key=lambda kv: -kv[1]))


def _q(t: str) -> str:
    t = " ".join(str(t).split())
    return json.dumps(t if len(t) <= 48 else t[:46] + "…", ensure_ascii=False)


# ---------------------------------------------------------------- per frame

FIX = {
    "cut": "keep the whole text inside the frame and its container: move the box inside safeRect / clampBox "
           "(src/components/safe.ts) and, if a Cam push-in or a pan carries it out, lower the push or move "
           "the focus; use FitText so long words shrink instead of running off",
    "safe": "move the box inside safeRect(width, height) with clampBox (src/components/safe.ts)",
    "overlap": "give each text its own region or time: fixed row heights, a label replaces (not stacks on) "
               "the old one, fade one out before the other appears",
    "face": "move the text off the face (above the head, to the side, or to a fixed caption slot)",
    "fit": "the text is too long for its FitText box even at minFontSize: shorten it or give the box more room",
    "covered": "something opaque is drawn over the text: reorder the layers or move one of them",
    "small": "the text renders too small to read on a phone: enlarge it, or cut words so it fits bigger",
    "crop": "the footage is cropped by its frame, so text inside it is cut: show it full width (no crop)",
}


def frame_issues(L: dict, w: int, h: int) -> list[dict]:
    """Problems on one sampled frame: [{kind, key, sev, msg}] (sev: the severity if it persists)."""
    out = []
    scale = min(w, h) / 1080
    safe = safe_rect(w, h)
    texts = [t for t in L.get("texts", []) if t.get("o", 1) >= MIN_OPACITY]
    by_i = {t["i"]: t for t in L.get("texts", [])}

    def ancestors(t):
        seen, p = set(), t.get("p", -1)
        while p is not None and p >= 0 and p not in seen:
            seen.add(p)
            p = by_i.get(p, {}).get("p", -1)
        return seen

    vis = {}
    for t in texts:
        b, c = t["b"], t["c"]
        v = _inter(b, c)
        share = _area(v) / _area(b) if _area(b) else 0
        vis[t["i"]] = v
        if share < 0.02:
            continue   # entirely off screen / clipped away: invisible, not a layout problem
        o = {k: x for k, x in _overhang(b, c).items() if x > CUT_SLACK}
        full = abs(c[0]) < 1 and abs(c[1]) < 1 and abs(c[2] - w) < 1 and abs(c[3] - h) < 1
        if o:
            where = "at the frame edge" if full else f"by its container {[round(x) for x in c]}"
            out.append({"kind": "cut", "key": t["t"], "sev": "fail", "k": t["k"], "box": b,
                        "msg": f"text {_q(t['t'])} ({t['k']}) is cut off {where} ({_sides(o)})"})
        else:
            o = {k: x for k, x in _overhang(v, safe).items() if x > SAFE_SLACK}
            if o:
                out.append({"kind": "safe", "key": t["t"], "sev": "fail" if max(o.values()) > SAFE_FAIL * scale else "warn",
                            "k": t["k"], "over": max(o.values()),
                            "msg": f"text {_q(t['t'])} ({t['k']}) is outside the safe area ({_sides(o)})"})
        if t.get("fo") or (t.get("fit") and _overhang(b, t["fit"]) and max(_overhang(b, t["fit"]).values()) > 4):
            out.append({"kind": "fit", "key": t["t"], "sev": "fail", "k": t["k"],
                        "msg": f"text {_q(t['t'])} does not fit its FitText box {[round(x) for x in t['fit']]} even at its minFontSize"})
        fs = t.get("fs", 99) / scale
        if fs < MIN_FONT and t.get("o", 1) >= 0.5:
            out.append({"kind": "small", "key": t["t"], "sev": "fail" if fs < MIN_FONT_FAIL else "warn", "k": t["k"],
                        "msg": f"text {_q(t['t'])} renders at {fs:.0f} px (min {MIN_FONT} px at 1080p)"})
        if t.get("cov", 0) >= COVERED_SHARE:
            out.append({"kind": "covered", "key": t["t"], "sev": "warn", "k": t["k"],
                        "msg": f"text {_q(t['t'])} is covered by an opaque {t.get('by') or 'shape'} drawn over it ({t['cov']:.0%} of it)"})
        for face in L.get("faces", []):
            if face.get("o", 1) < 0.5:
                continue
            fb = _shrink(face["b"], 0.12)
            x = _area(_inter(v, fb))
            if x and (x >= FACE_SHARE * _area(fb) or x >= 0.4 * _area(v)):
                out.append({"kind": "face", "key": f"{t['t']}|{face.get('kind')}", "sev": "fail", "k": t["k"],
                            "msg": f"text {_q(t['t'])} sits on a face ({face.get('kind', 'face')}'s head at "
                                   f"{[round(z) for z in face['b']]})"})
    # text on text
    for ai, a in enumerate(texts):
        for b in texts[ai + 1:]:
            if a.get("o", 1) < 0.5 or b.get("o", 1) < 0.5:
                continue
            if a["i"] in ancestors(b) or b["i"] in ancestors(a):
                continue
            va, vb = vis[a["i"]], vis[b["i"]]
            x = _inter(va, vb)
            small = min(_area(va), _area(vb))
            if not small or _area(x) < OVERLAP_SHARE * small:
                continue
            if x[3] < 0.3 * min(va[3], vb[3]):
                continue
            iou = _area(x) / (_area(va) + _area(vb) - _area(x))
            if a["t"] == b["t"] and iou > 0.6:
                continue   # the same text drawn twice (a glow or shadow copy)
            key = "|".join(sorted([a["t"], b["t"]]))
            out.append({"kind": "overlap", "key": key, "sev": "fail", "k": f"{a['k']} / {b['k']}",
                        "msg": f"text {_q(a['t'])} overlaps text {_q(b['t'])} ({_area(x) / small:.0%} of the smaller one)"})
    for m in L.get("media", []):
        if m["k"] in ("video", "canvas") and m["b"][2] >= 0.5 * w:
            v = _inter(m["b"], m["c"])
            o = {k: x for k, x in _overhang(m["b"], m["c"]).items() if x > 2}
            if o and _area(v) / _area(m["b"]) < 0.985:
                out.append({"kind": "crop", "key": m["k"], "sev": "fail", "k": m["k"],
                            "msg": f"the {m['k']} footage is cropped ({_sides(o)} hidden): text in it can be cut off"})
    return out


# ---------------------------------------------------------------- whole report

def check(report: dict) -> list[dict]:
    """Group per-frame problems into runs over consecutive samples. Returns issues sorted worst first:
    {kind, severity, frames: [first, last], samples, message, fix}."""
    w, h, fps = report["width"], report["height"], report.get("fps", 30)
    every = report.get("every", EVERY)
    runs: dict[tuple, list] = {}
    for f in sorted(report.get("layout", {}), key=int):
        for p in frame_issues(report["layout"][f], w, h):
            key = (p["kind"], re.sub(r"\d", "#", p["key"]))   # a counting number is one text
            cur = runs.setdefault(key, [])
            if cur and int(f) - cur[-1]["last"] <= every:
                r = cur[-1]
                r["last"] = int(f)
                r["n"] += 1
                if p["sev"] == "fail":
                    r["sev"] = "fail"
                if p.get("over", 0) > r.get("over", 0):
                    r.update(msg=p["msg"], over=p["over"])
                if p.get("box"):
                    r["boxes"].append(p["box"])
            else:
                cur.append({"first": int(f), "last": int(f), "n": 1, "sev": p["sev"], "msg": p["msg"],
                            "over": p.get("over", 0), "kind": p["kind"], "boxes": [p["box"]] if p.get("box") else []})
    issues = []
    for (kind, _), rs in runs.items():
        for r in rs:
            sev = r["sev"]
            msg = r["msg"]
            if r["n"] < 2 and sev == "fail" and kind not in ("fit", "crop"):
                sev = "warn"   # one sample (< ~0.4-0.8 s): a slide-in, a crossfade; report, don't fail
            if kind == "cut" and _moving(r["boxes"]):
                sev, msg = "warn", msg + " while moving through the edge"
            issues.append({"kind": kind, "severity": sev, "frames": [r["first"], r["last"]], "samples": r["n"],
                           "seconds": [round(r["first"] / fps, 1), round(r["last"] / fps, 1)],
                           "message": msg, "fix": FIX[kind]})
    issues.sort(key=lambda i: (i["severity"] != "fail", i["frames"][0]))
    return issues


def _moving(boxes: list) -> bool:
    """The text travels (median move per sample above MOVING px): an object passing through the frame,
    not a label parked at the edge or a slow push-in."""
    if len(boxes) < 2:
        return False
    steps = sorted(abs(b[0] - a[0]) + abs(b[1] - a[1]) for a, b in zip(boxes, boxes[1:]))
    return steps[len(steps) // 2] > MOVING


def lines(issues: list[dict], limit: int = 40) -> list[str]:
    """One QA/repair line per issue, e.g.
    [fail] layout: frames 960-1032 (32.0-34.4 s): text "NPM" (svg <text>) is cut off at the frame edge (right 73 px). Fix: ..."""
    out = []
    for i in issues[:limit]:
        a, b = i["frames"]
        when = f"frame {a} ({i['seconds'][0]} s)" if a == b else f"frames {a}-{b} ({i['seconds'][0]}-{i['seconds'][1]} s)"
        out.append(f"[{i['severity']}] layout: {when}: {i['message']}. Fix: {i['fix']}")
    if len(issues) > limit:
        out.append(f"[warn] layout: {len(issues) - limit} more layout issue(s) not listed")
    return out


def failing(issues: list[dict]) -> list[dict]:
    return [i for i in issues if i["severity"] == "fail"]


# ---------------------------------------------------------------- running the probe

def probe(root: Path, comp: str, out: Path, *, props: dict | None = None, every: int = EVERY,
          all_frames: bool = False, frames: str | None = None, timeout: int = 3600,
          run=subprocess.run) -> dict:
    """Run film/scripts/probe.mjs (CPU only) and return its report (also kept in `out`)."""
    out = Path(out).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["node", "scripts/probe.mjs", "--comp", comp, "--out", str(out), "--every", str(every)]
    if props is not None:
        pf = out.with_suffix(".props.json")
        pf.write_text(json.dumps(props))
        cmd += ["--props", str(pf)]
    if all_frames:
        cmd.append("--all")
    if frames:
        cmd += ["--frames", frames]
    print(f"  $ {' '.join(cmd)[:160]}", flush=True)
    res = run(cmd, cwd=str(root), capture_output=True, text=True, timeout=timeout)
    if res.returncode != 0:
        raise RuntimeError(f"layout probe failed ({res.returncode}): {(res.stderr or res.stdout)[-2000:]}")
    rep = json.loads(out.read_text())
    if res.stdout.strip():
        print(f"  {res.stdout.strip().splitlines()[-1]}", flush=True)
    return rep


def save(job: Path, report: dict, issues: list[dict]) -> Path:
    """job/layout.json: what QA reads (the issues of the code that was rendered)."""
    p = Path(job) / "layout.json"
    p.write_text(json.dumps({"comp": report.get("comp"), "frames": len(report.get("layout", {})),
                             "every": report.get("every"), "errors": report.get("errors", [])[:20],
                             "issues": issues}, indent=2, ensure_ascii=False))
    return p


QA_WARN_ONLY = {"safe", "covered", "small"}   # in QA these never fail a finished film on their own


def qa_lines(job: Path) -> list[tuple[str, str]]:
    """(severity, message) for QA's deterministic checks, from job/layout.json if the build probed it.
    Text cut off, text on text, text on a face, FitText overflow and cropped footage fail; a safe-area
    overhang, covered or small text are warnings in QA (the director still gets them before the render)."""
    p = Path(job) / "layout.json"
    if not p.exists():
        return []
    try:
        data = json.loads(p.read_text())
    except ValueError:
        return [("warn", "layout.json unreadable")]
    issues = [{**i, "severity": "warn" if i.get("kind") in QA_WARN_ONLY else i.get("severity", "warn")}
              for i in data.get("issues", [])]
    out = [("warn", f"layout probe: {data['errors'][0][:200]}")] if data.get("errors") else []
    if not issues:
        return out + [("ok", f"layout check: no text problems on {data.get('frames', 0)} sampled frames")]
    issues.sort(key=lambda i: (i["severity"] != "fail", i["frames"][0]))
    for i, ln in zip(issues, lines(issues, limit=25)):
        out.append(("fail" if i["severity"] == "fail" else "warn", ln.split("] ", 1)[1]))
    if len(issues) > 25:
        out.append(("warn", f"layout: {len(issues) - 25} more layout issue(s) in layout.json"))
    return out


# ---------------------------------------------------------------- CLI

def _cli(argv: list[str] | None = None, root: Path | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m yt_auto.layout",
                                 description="layout check of one composition (CPU only, no full render)")
    _args(ap)
    a = ap.parse_args(argv)
    return _run_cli(a, root)


def _args(ap) -> None:
    ap.add_argument("comp", help="composition id, e.g. FilmTanstack, ShortCut")
    ap.add_argument("--props", type=Path, help="input props JSON (ShortCut, Compilation)")
    ap.add_argument("--frames", help="frame range a-b (default: the whole composition)")
    ap.add_argument("--every", type=int, default=EVERY, help=f"sample every N frames (default {EVERY})")
    ap.add_argument("--json", action="store_true", help="print the issues as JSON")
    ap.add_argument("--root", type=Path, help="the Remotion project (default: film/ next to src/)")


def _run_cli(a, root: Path | None = None) -> int:
    root = (a.root or root or Path(__file__).resolve().parents[2] / "film").resolve()
    if not (root / "scripts/probe.mjs").exists() and (root / "film/scripts/probe.mjs").exists():
        root = root / "film"
    props = json.loads(a.props.read_text()) if a.props else None
    rep = probe(root, a.comp, root / "out" / f"probe-{a.comp}.json", props=props, every=a.every, frames=a.frames)
    issues = check(rep)
    if a.json:
        print(json.dumps(issues, indent=2, ensure_ascii=False))
    else:
        for e in rep.get("errors", [])[:5]:
            print(f"[warn] probe: {e}")
        for ln in lines(issues, limit=200):
            print(ln)
        if not issues:
            print(f"layout OK: {len(rep.get('layout', {}))} sampled frames, no text problems")
    return 1 if failing(issues) or rep.get("errors") else 0


def register(sub) -> None:
    p = sub.add_parser("layout", help="layout check of a composition (clipped/unsafe/colliding text, CPU only)")
    _args(p)
    p.set_defaults(func=lambda a, cfg: _run_cli(a, (cfg["_root"] / "film")))


if __name__ == "__main__":
    sys.exit(_cli())
