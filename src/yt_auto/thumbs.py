"""Topic thumbnails: made from the video's own frames, so every thumbnail shows THIS video's subject.

    make(cfg, sc, job, comp, fmt)  ->  job/thumbnail.jpg (A), thumbnail_b.jpg (B), thumbnail_c.jpg (C)

1. contact sheet: ~24 numbered frames of the finished video (job/video.mp4)
2. design: Claude (vision, Read only) picks a frame per angle (object / face / stakes), the crop, a 1-3 word
   headline with one red accent word, and an optional red ring / arrow   (prompts/thumb_designer.md)
3. render: the picked frame re-rendered clean at full resolution (`remotion still <comp>`, props hide
   captions), then composed by the ThumbCompose composition (film/src/thumbs/ThumbCompose.tsx)
4. review: Claude checks all three at phone size and fixes what doesn't read (prompts/thumb_review.md)

The three files feed upload (A is set on upload) and thumbtest.py's A/B/C rotation. Any failure raises;
callers fall back to the template thumbnails.
"""
from __future__ import annotations

import json
import subprocess
import tempfile
from pathlib import Path

FPS = 30
NAMES = ("thumbnail", "thumbnail_b", "thumbnail_c")
ANGLES = ("object", "face", "stakes")
PLACES = ("top", "bottom", "left", "right")
FORMATS = {
    "film": {"size": (1280, 720), "style": "film", "cols": 6, "cell": 320,
             "where": "16:9 long-form video; YouTube puts the duration badge in the bottom-right corner",
             "place_rule": "Never put text in the bottom-right corner (the duration badge)."},
    "toon": {"size": (1080, 1920), "style": "toon", "cols": 8, "cell": 180,
             "where": "9:16 Short; shown tall in the Shorts shelf, search and the channel page",
             "place_rule": "Use the top or the middle-bottom; keep clear of the bottom fifth (the Shorts title overlay)."},
}
MAX_JPEG = 2 * 1024 * 1024 - 64 * 1024     # thumbnails.set limit is 2 MB


def candidates(duration: float, n: int = 24, fps: int = FPS) -> list[dict]:
    """n evenly spaced moments (skipping the very first and last 0.4 s), numbered from 1."""
    a, b = 0.4, max(0.5, duration - 0.4)
    step = (b - a) / max(1, n - 1)
    return [{"n": i + 1, "t": round(a + i * step, 2), "frame": int(round((a + i * step) * fps))} for i in range(n)]


def _duration(video: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(video)],
                         capture_output=True, text=True, check=True).stdout.strip()
    return float(out)


def contact_sheet(video: Path, cands: list[dict], out: Path, cols: int, cell: int) -> Path:
    """Numbered frames tiled into one image the designer can read in one go."""
    from PIL import Image, ImageDraw, ImageFont
    tiles = []
    with tempfile.TemporaryDirectory() as d:
        for c in cands:
            p = Path(d) / f"{c['n']:02d}.png"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(c["t"]), "-i", str(video), "-frames:v", "1",
                            "-vf", f"scale={cell}:-2", str(p)], check=True)
            tiles.append(Image.open(p).convert("RGB"))
    w, h = tiles[0].size
    rows = -(-len(tiles) // cols)
    sheet = Image.new("RGB", (cols * w, rows * h), "black")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=max(16, cell // 7))
    for i, (t, c) in enumerate(zip(tiles, cands)):
        x, y = (i % cols) * w, (i // cols) * h
        sheet.paste(t, (x, y))
        draw.rectangle([x, y, x + cell // 4, y + cell // 7 + 8], fill="black")
        draw.text((x + 5, y + 2), str(c["n"]), fill="yellow", font=font)
    sheet.save(out)
    return out


# ---------------------------------------------------------------- specs
_POINT = {"type": ["object", "null"], "properties": {"x": {"type": "number"}, "y": {"type": "number"}}, "required": ["x", "y"]}
_SPEC_PROPS = {
    "angle": {"type": "string", "enum": list(ANGLES)},
    "pick": {"type": "integer", "description": "frame number from the contact sheet"},
    "crop": {"type": "object", "properties": {"cx": {"type": "number"}, "cy": {"type": "number"}, "zoom": {"type": "number"}},
             "required": ["cx", "cy", "zoom"]},
    "headline": {"type": "string", "description": "1-3 words"},
    "accent": {"type": "string", "description": "the one headline word shown in red"},
    "sub": {"type": "string", "description": "max 4 words, or empty"},
    "place": {"type": "string", "enum": list(PLACES)},
    "mark": {"type": ["object", "null"], "properties": {"x": {"type": "number"}, "y": {"type": "number"}, "r": {"type": "number"}},
             "required": ["x", "y", "r"]},
    "arrow": _POINT,
    "why": {"type": "string"},
}
DESIGN_SCHEMA = {"type": "object", "required": ["variants"], "properties": {"variants": {
    "type": "array", "minItems": 3, "maxItems": 3,
    "items": {"type": "object", "required": ["angle", "pick", "crop", "headline", "accent", "place"], "properties": _SPEC_PROPS}}}}
REVIEW_SCHEMA = {"type": "object", "required": ["reviews"], "properties": {"reviews": {
    "type": "array", "minItems": 3, "maxItems": 3,
    "items": {"type": "object", "required": ["ok"], "properties": {"ok": {"type": "boolean"}, "problem": {"type": "string"},
                                                                    **{k: v for k, v in _SPEC_PROPS.items() if k != "why"}}}}}}


def _clamp(x, lo, hi, default):
    try:
        return max(lo, min(hi, float(x)))
    except (TypeError, ValueError):
        return default


def clean(spec: dict, n: int) -> dict:
    """Validate a designer spec: frame in range, crop/zoom clamped, 1-3 word headline, accent one of its words."""
    words = " ".join(str(spec.get("headline", "")).replace("\n", " ").split()).upper().split(" ")
    words = [w for w in words if w][:3]
    if not words:
        raise ValueError("thumbnail spec without a headline")
    acc = str(spec.get("accent") or "").strip().upper()
    norm = lambda s: "".join(ch for ch in s if ch.isalnum() or ch in "$%")  # noqa: E731
    if norm(acc) not in [norm(w) for w in words]:
        acc = max(words, key=lambda w: len(norm(w)))
    crop = spec.get("crop") or {}
    out = {
        "angle": spec.get("angle") if spec.get("angle") in ANGLES else "object",
        "pick": int(_clamp(spec.get("pick"), 1, n, 1)),
        "crop": {"cx": _clamp(crop.get("cx"), 0, 1, 0.5), "cy": _clamp(crop.get("cy"), 0, 1, 0.5), "zoom": _clamp(crop.get("zoom"), 1, 3, 1.3)},
        "headline": " ".join(words), "accent": acc,
        "sub": " ".join(str(spec.get("sub") or "").split()[:4]).upper(),
        "place": spec.get("place") if spec.get("place") in PLACES else "top",
        "mark": None, "arrow": None,
    }
    m = spec.get("mark")
    if isinstance(m, dict) and {"x", "y", "r"} <= m.keys():
        out["mark"] = {"x": _clamp(m["x"], 0, 1, 0.5), "y": _clamp(m["y"], 0, 1, 0.5), "r": _clamp(m["r"], 0.02, 0.3, 0.08)}
    a = spec.get("arrow")
    if isinstance(a, dict) and {"x", "y"} <= a.keys():
        out["arrow"] = {"x": _clamp(a["x"], 0, 1, 0.5), "y": _clamp(a["y"], 0, 1, 0.5)}
    return out


def merge_fix(spec: dict, review: dict, n: int) -> dict:
    """Apply a reviewer's fix on top of the current spec (fields it left out stay as they were)."""
    if review.get("ok", True):
        return spec
    fixed = {**spec, **{k: v for k, v in review.items() if k in _SPEC_PROPS and v not in (None, "")}}
    for k in ("mark", "arrow"):   # an explicit null from the reviewer removes the ring / arrow
        if k in review and review[k] is None:
            fixed[k] = None
    return clean(fixed, n)


# ---------------------------------------------------------------- stages
def design(cfg: dict, sc: dict, fmt: str, sheet: Path, cands: list[dict], guidance: str = "") -> list[dict]:
    from .agents import _claude, load_prompt
    F = FORMATS[fmt]
    listing = ", ".join(f"{c['n']} = {int(c['t'] // 60)}:{c['t'] % 60:04.1f}" for c in cands)
    prompt = load_prompt("thumb_designer", format=fmt, size="x".join(map(str, F["size"])), where=F["where"],
                         subject=sc.get("subject", ""), title=sc.get("title", ""), hook=(sc.get("lines") or [{}])[0].get("text", ""),
                         summary=sc.get("summary", ""), sheet=sheet.name, candidates=listing, place_rule=F["place_rule"],
                         guidance=f"\nWHAT WORKS ON THIS CHANNEL:\n{guidance}\n" if guidance else "")
    res = _claude(prompt, cfg, DESIGN_SCHEMA, tools="Read", add_dirs=[sheet.parent], cwd=sheet.parent, timeout=900)
    return [clean(v, len(cands)) for v in res["variants"]]


def gridded(src: Path, width: int = 640):
    """The source frame with a labelled 0.1 grid, so ring / crop positions can be read off exactly."""
    from PIL import Image, ImageDraw, ImageFont
    im = Image.open(src).convert("RGB")
    im = im.resize((width, round(width * im.height / im.width)))
    dr = ImageDraw.Draw(im, "RGBA")
    font = ImageFont.load_default(size=14)
    for k in range(1, 10):
        x, y = im.width * k / 10, im.height * k / 10
        dr.line([(x, 0), (x, im.height)], fill=(0, 255, 255, 120), width=1)
        dr.line([(0, y), (im.width, y)], fill=(0, 255, 255, 120), width=1)
        dr.text((x + 2, 2), f".{k}", fill=(0, 255, 255, 255), font=font)
        dr.text((2, y + 2), f".{k}", fill=(0, 255, 255, 255), font=font)
    return im


def review(cfg: dict, sc: dict, fmt: str, files: list[Path], specs: list[dict], n: int, sources: list[Path]) -> list[dict]:
    """One review pass: source frame with a grid | the thumbnail | a phone-size copy. Returns fixed specs."""
    from PIL import Image
    from .agents import _claude, load_prompt
    d = files[0].parent
    small = []
    for f, src in zip(files, sources):
        im = Image.open(f).convert("RGB")
        grid = gridded(src, 560 if fmt == "film" else 380)
        big = im.resize((640, round(640 * im.height / im.width)))
        tiny = im.resize((160, round(160 * im.height / im.width)))
        canvas = Image.new("RGB", (grid.width + big.width + tiny.width + 40, max(grid.height, big.height)), "white")
        canvas.paste(grid, (0, 0))
        canvas.paste(big, (grid.width + 20, 0))
        canvas.paste(tiny, (grid.width + big.width + 40, 0))
        p = d / f"review_{f.stem}.png"
        canvas.save(p)
        small.append(p)
    prompt = load_prompt("thumb_review", title=sc.get("title", ""), subject=sc.get("subject", ""), format=fmt,
                         files=", ".join(f"`{p.name}` ({a})" for p, a in zip(small, ANGLES)),
                         specs=json.dumps(specs, indent=1))
    res = _claude(prompt, cfg, REVIEW_SCHEMA, tools="Read", add_dirs=[d], cwd=d, timeout=600)
    for p in small:
        p.unlink(missing_ok=True)
    return [merge_fix(s, r, n) for s, r in zip(specs, res["reviews"])]


def _remotion(args: list[str], root: Path, what: str, gl: str | None):
    from .film import _run
    _run(["npx", "remotion", "still", *args, *([f"--gl={gl}"] if gl else []), "--log=error"], root, timeout=600, what=what)


def render(cfg: dict, comp: str, fmt: str, specs: list[dict], cands: list[dict], job: Path, *, slug: str,
           frame_props: dict | None = None, gl: str | None = None) -> tuple[list[Path], list[Path]]:
    """Returns (thumbnail jpgs, the clean source frames they were made from)."""
    from PIL import Image
    from .film import film_root
    F, root, job = FORMATS[fmt], film_root(cfg), Path(job).resolve()
    pub = root / "public" / "thumbs"
    pub.mkdir(parents=True, exist_ok=True)
    out: list[Path] = []
    sources: list[Path] = []
    for name, sp in zip(NAMES, specs):
        frame = cands[sp["pick"] - 1]["frame"]
        src = pub / f"{slug}_{frame}.png"
        if not src.exists():
            props = job / f"{name}.frame.json"
            props.write_text(json.dumps(frame_props or {}))
            _remotion([comp, str(src), f"--frame={frame}", f"--props={props}"], root, f"thumbnail frame {frame}", gl)
            props.unlink(missing_ok=True)
        sources.append(src)
        sw, sh = Image.open(src).size
        spec = {"src": f"thumbs/{src.name}", "srcW": sw, "srcH": sh, "w": F["size"][0], "h": F["size"][1], "style": F["style"],
                **{k: sp[k] for k in ("crop", "headline", "accent", "sub", "place", "mark", "arrow")}}
        props = job / f"{name}.props.json"
        props.write_text(json.dumps(spec))
        png = job / f"{name}.png"
        _remotion(["ThumbCompose", str(png), "--frame=0", f"--props={props}"], root, f"thumbnail {name}", None)
        props.unlink(missing_ok=True)
        jpg = job / f"{name}.jpg"
        im = Image.open(png).convert("RGB")
        for q in (92, 85, 78, 70):
            im.save(jpg, quality=q, optimize=True)
            if jpg.stat().st_size <= MAX_JPEG:
                break
        png.unlink()
        out.append(jpg)
    return out, sources


def make(cfg: dict, sc: dict, job: Path, comp: str, fmt: str, *, video: Path | None = None, frame_props: dict | None = None,
         gl: str | None = None, guidance: str = "", review_pass: bool = True, n: int = 24) -> list[Path]:
    """Design, render and review the three topic thumbnails. Writes job/thumbs.json (the final specs)."""
    job = Path(job)
    video = Path(video or job / "video.mp4")
    F = FORMATS[fmt]
    cands = candidates(_duration(video), n)
    sheet = contact_sheet(video, cands, job / "thumb_sheet.png", F["cols"], F["cell"])
    specs = design(cfg, sc, fmt, sheet, cands, guidance)
    slug = sc.get("slug") or job.name
    files, sources = render(cfg, comp, fmt, specs, cands, job, slug=slug, frame_props=frame_props, gl=gl)
    if review_pass:
        try:
            fixed = review(cfg, sc, fmt, files, specs, len(cands), sources)
            if fixed != specs:
                specs = fixed
                files, _ = render(cfg, comp, fmt, specs, cands, job, slug=slug, frame_props=frame_props, gl=gl)
        except Exception as e:  # noqa: BLE001 - the first design is still good to use
            print(f"  thumbnail review skipped: {e}", flush=True)
    (job / "thumbs.json").write_text(json.dumps({"composition": comp, "format": fmt, "candidates": cands, "specs": specs}, indent=1))
    sheet.unlink(missing_ok=True)
    return files
