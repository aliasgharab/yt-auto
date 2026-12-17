"""Segment re-render: after a repair, re-render only the frames that changed and splice them into the
previous render, instead of re-rendering the whole 2-3 minute film (30-60 min on CPU).

How it knows what changed: before every render, film/scripts/probe.mjs fingerprints every frame (a hash
of the frame's visible DOM plus the content of the images it shows; see LayoutProbe.tsx). The
fingerprints of the render are kept in job/render.json. After a repair the probe runs again; frames whose fingerprint differs are re-rendered.
Because it compares what each frame actually draws, a change in a shared component, the theme or a prop
shows up exactly in the frames it affects, nothing else needs to be guessed from file names.

How it splices (frame-exact, no re-encode of unchanged frames): the changed frames are widened to the
previous video's keyframes (x264 keyframes are IDR frames, closed GOPs; scene cuts usually are one), the
widened ranges are rendered by Remotion with the same flags as the full render (same encoder settings),
the old video is split at those keyframes (stream copy) and the pieces are concatenated in order. The
soundtrack is always rendered fresh by Remotion's audio-only render (no frames are drawn for it): the
browser's audio decoding is not bit-stable between runs, so it can't be fingerprinted reliably, and a
fresh mix is correct by construction (sound cues may have moved with the repair).

Full render instead (rerender returns None) whenever this can't be trusted: no previous state or video,
another composition, size/fps/length/range changed, another Remotion version, frames that draw into a
<canvas> (toon / three.js, <Video>: their pixels are not in the DOM) or too much changed (> MAX_SHARE).
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import time
from pathlib import Path

STATE = "render.json"          # fingerprints of the render in job/video.mp4 (or job/prev.mp4)
RENDER_FLAGS = ["--gl=swangle", "--log=error"]   # CPU only (software GL), same for full and segment renders
MAX_SHARE = 0.5                # re-render more than this share of the film -> just render it all
MERGE_GAP = 90                 # ranges closer than this (frames) are rendered as one (one bundle + browser)


def _engine(root: Path) -> str:
    try:
        return json.loads((Path(root) / "node_modules/remotion/package.json").read_text())["version"]
    except (OSError, ValueError, KeyError):
        return "?"


def props_key(props: dict | None) -> str:
    return hashlib.sha1(json.dumps(props or {}, sort_keys=True).encode()).hexdigest()[:16]


def state_from_probe(root: Path, report: dict, props: dict | None = None) -> dict | None:
    """The fingerprints of what is about to be rendered (from a probe run with all_frames)."""
    hashes = report.get("hashes")
    if not hashes:
        return None
    a, b = report.get("range") or [0, report["durationInFrames"] - 1]
    return {"comp": report["comp"], "width": report["width"], "height": report["height"], "fps": report["fps"],
            "duration": report["durationInFrames"], "range": [a, b], "engine": _engine(root),
            "props": props_key(props), "frames": [hashes.get(str(f)) for f in range(a, b + 1)]}


# ---------------------------------------------------------------- planning (pure)

def changed_frames(old: list, new: list) -> list[int]:
    """Indices (relative to the range) whose fingerprint differs or can't be trusted (None)."""
    return [i for i, (o, n) in enumerate(zip(old, new)) if n is None or o is None or o != n]


def plan(changed: list[int], keys: list[int], n: int, max_share: float = MAX_SHARE,
         merge_gap: int = MERGE_GAP) -> list[tuple[int, int]] | None:
    """Half-open ranges [s, e) to re-render: each run of changed frames widened to the keyframes around
    it (s = the keyframe at or before it, e = the next keyframe after it, or the end), merged when they
    touch or are closer than merge_gap. None = re-render everything (too much changed)."""
    if not changed:
        return []
    keys = sorted(set(k for k in keys if 0 <= k < n) | {0})
    runs, a = [], changed[0]
    for p, c in zip(changed, changed[1:] + [None]):
        if c is None or c != p + 1:
            runs.append((a, p))
            a = c
    out: list[list[int]] = []
    for a, b in runs:
        s = max(k for k in keys if k <= a)
        e = next((k for k in keys if k > b), n)
        if out and s - out[-1][1] <= merge_gap:
            # merging must still end on a keyframe: e is one (or n), and s..prev end is old frames re-rendered
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    if sum(e - s for s, e in out) > max_share * n:
        return None
    return [(s, e) for s, e in out]


# ---------------------------------------------------------------- ffmpeg helpers

def _ff(cmd: list, timeout: int = 1800) -> str:
    res = subprocess.run([str(c) for c in cmd], capture_output=True, text=True, timeout=timeout)
    if res.returncode != 0:
        raise RuntimeError(f"{cmd[0]} failed: {(res.stderr or res.stdout)[-1500:]}")
    return res.stdout


def video_info(video: Path) -> dict:
    """Frame count, keyframe indices and codec parameters of the first video stream."""
    out = _ff(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts,flags",
               "-of", "csv=p=0", video])
    pk = []
    for ln in out.splitlines():
        parts = ln.split(",")
        if len(parts) >= 2 and parts[0] not in ("", "N/A"):
            pk.append((int(parts[0]), "K" in parts[1]))
    pk.sort()
    st = json.loads(_ff(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_data_hash", "sha256",
                         "-show_entries", "stream=codec_name,profile,level,pix_fmt,width,height,"
                         "r_frame_rate,extradata_hash", "-of", "json", video]))["streams"][0]
    return {"frames": len(pk), "keys": [i for i, (_, k) in enumerate(pk) if k], "stream": st}


def _same_codec(a: dict, b: dict) -> bool:
    """Same encoder parameters (incl. SPS/PPS), so packets of both can be concatenated as they are."""
    return all(a.get(k) == b.get(k) for k in ("codec_name", "profile", "level", "pix_fmt", "width", "height",
                                              "r_frame_rate", "extradata_hash"))


def split_at(video: Path, cuts: list[int], out_dir: Path) -> list[Path]:
    """Stream-copy split of the video at the given keyframe indices: part 0 = [0, cuts[0]), ..."""
    out_dir.mkdir(parents=True, exist_ok=True)
    pattern = out_dir / "part%03d.mp4"
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", video, "-map", "0:v:0", "-c", "copy", "-f", "segment",
           "-reset_timestamps", "1", "-segment_format", "mp4"]
    if cuts:
        cmd += ["-segment_frames", ",".join(str(c) for c in cuts)]
    else:
        cmd += ["-segment_time", "100000"]
    _ff(cmd + [pattern])
    return sorted(out_dir.glob("part*.mp4"))


def concat(parts: list[Path], out: Path) -> None:
    lst = out.with_suffix(".txt")
    lst.write_text("".join(f"file '{Path(p).resolve()}'\n" for p in parts))
    _ff(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-map", "0:v:0", "-c", "copy",
         "-an", out])
    lst.unlink(missing_ok=True)


def mux(video: Path, audio: Path, out: Path) -> None:
    """Spliced video (stream copy) + the fresh soundtrack, AAC like Remotion's own mp4 renders."""
    _ff(["ffmpeg", "-v", "error", "-y", "-i", video, "-i", audio, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
         "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", out])


def _duration(p: Path, stream: str) -> float:
    out = _ff(["ffprobe", "-v", "error", "-select_streams", stream, "-show_entries", "stream=duration",
               "-of", "csv=p=0", p]).strip().splitlines()
    return float(out[0]) if out and out[0] not in ("", "N/A") else 0.0


# ---------------------------------------------------------------- state on disk

def load_state(job: Path) -> dict | None:
    try:
        return json.loads((Path(job) / STATE).read_text())
    except (OSError, ValueError):
        return None


def save_state(job: Path, state: dict | None) -> None:
    """After a render: remember its fingerprints (or forget stale ones when there are none)."""
    p = Path(job) / STATE
    if state is None:
        p.unlink(missing_ok=True)
    else:
        p.write_text(json.dumps(state))


def prev_video(job: Path) -> Path | None:
    for name in ("video.mp4", "prev.mp4"):
        if (Path(job) / name).exists():
            return Path(job) / name
    return None


def why_not(old: dict | None, new: dict | None, video: Path | None) -> str | None:
    """Reason a segment re-render can't be trusted (None: it can)."""
    if new is None:
        return "no fingerprints for the new code (probe failed)"
    if old is None:
        return "no fingerprints of the previous render"
    if video is None:
        return "no previous video"
    for k in ("comp", "width", "height", "fps", "duration", "range", "engine", "props"):
        if old.get(k) != new.get(k):
            return f"{k} changed ({old.get(k)} -> {new.get(k)})"
    if len(old.get("frames", [])) != len(new.get("frames", [])):
        return "frame count changed"
    return None


# ---------------------------------------------------------------- the re-render

def rerender(root: Path, comp: str, job: Path, new: dict | None, *, props_file: Path | None = None,
             max_share: float = MAX_SHARE, run=None) -> tuple[Path, dict] | None:
    """Re-render only what changed since the render in job/ (video.mp4 or prev.mp4) into job/raw.mp4.
    Returns (raw path, stats) or None when a full render is needed (the reason is printed)."""
    job = Path(job).resolve()
    old = load_state(job)
    video = prev_video(job)
    reason = why_not(old, new, video)
    if reason:
        print(f"  segments: full render ({reason})", flush=True)
        return None
    t0 = time.monotonic()
    a0 = new["range"][0]
    n = len(new["frames"])
    info = video_info(video)
    if info["frames"] != n:
        print(f"  segments: full render (previous video has {info['frames']} frames, expected {n})", flush=True)
        return None
    changed = changed_frames(old["frames"], new["frames"])
    ranges = plan(changed, info["keys"], n, max_share)
    if ranges is None:
        print(f"  segments: full render ({len(changed)} of {n} frames changed)", flush=True)
        return None
    work = job / "segments"
    shutil.rmtree(work, ignore_errors=True)
    work.mkdir()
    run = run or _render
    extra = [f"--props={props_file}"] if props_file else []

    # 1. the changed ranges, rendered fresh (same flags as a full render -> same encoder settings)
    segs = []
    for i, (s, e) in enumerate(ranges):
        out = work / f"seg{i:02d}.mp4"
        run(root, ["npx", "remotion", "render", comp, str(out), f"--frames={a0 + s}-{a0 + e - 1}", "--muted",
                   *RENDER_FLAGS, *extra])
        si = video_info(out)
        if si["frames"] != e - s:
            raise RuntimeError(f"segment {s}-{e} rendered {si['frames']} frames, expected {e - s}")
        if not _same_codec(si["stream"], info["stream"]):
            print("  segments: full render (segment encoder settings differ from the previous render's)", flush=True)
            shutil.rmtree(work, ignore_errors=True)
            return None
        segs.append(out)

    # 2. old video split at the range edges (all keyframes), changed pieces swapped for the new ones
    cuts = sorted({x for s, e in ranges for x in (s, e) if 0 < x < n})
    pieces = split_at(video, cuts, work / "old") if cuts else [video]
    bounds = [0, *cuts, n]
    if len(pieces) != len(bounds) - 1:
        raise RuntimeError(f"split gave {len(pieces)} pieces, expected {len(bounds) - 1}")
    seq = []
    for (s, e), piece in zip(zip(bounds, bounds[1:]), pieces):
        hit = next((k for k, r in enumerate(ranges) if r == (s, e)), None)
        if hit is None:
            got = video_info(piece)["frames"]
            if got != e - s:
                raise RuntimeError(f"old piece {s}-{e} has {got} frames, expected {e - s}")
        seq.append(segs[hit] if hit is not None else piece)
    vid = work / "video_only.mp4"
    concat(seq, vid)
    vi = video_info(vid)
    if vi["frames"] != n:
        raise RuntimeError(f"spliced video has {vi['frames']} frames, expected {n}")

    # 3. the soundtrack, rendered alone by Remotion (fast: no frame is drawn)
    audio = work / "audio.wav"
    frames = f"--frames={a0}-{a0 + n - 1}" if (a0, a0 + n) != (0, new["duration"]) else None
    run(root, ["npx", "remotion", "render", comp, str(audio), "--codec=wav", "--scale=0.25",   # no pixels kept
               *([frames] if frames else []), *RENDER_FLAGS, *extra])
    raw = job / "raw.mp4"
    mux(vid, audio, raw)
    vd, ad = _duration(raw, "v:0"), _duration(raw, "a:0")
    if abs(vd - n / new["fps"]) > 0.05 or (ad and abs(ad - vd) > 0.15):
        raise RuntimeError(f"spliced render has video {vd:.3f}s / audio {ad:.3f}s, expected {n / new['fps']:.3f}s")
    stats = {"frames": n, "changed": len(changed), "rerendered": sum(e - s for s, e in ranges),
             "ranges": ranges, "seconds": round(time.monotonic() - t0, 1)}
    print(f"  segments: re-rendered {stats['rerendered']} of {n} frames in {len(ranges)} range(s) "
          f"({len(changed)} changed) + the soundtrack, {stats['seconds']} s", flush=True)
    shutil.rmtree(work, ignore_errors=True)
    return raw, stats


def _render(root: Path, cmd: list[str]) -> None:
    print(f"  $ {' '.join(cmd)[:160]}", flush=True)
    res = subprocess.run(cmd, cwd=str(root), capture_output=True, text=True, timeout=4 * 3600, env={**os.environ})
    if res.returncode != 0:
        raise RuntimeError(f"remotion render failed ({res.returncode}): {(res.stderr or res.stdout)[-2000:]}")
