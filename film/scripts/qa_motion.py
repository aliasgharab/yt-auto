"""Motion QA gate for toon Shorts (film/TOON.md, "QA GATE").

Measures a render frame by frame (dense optical flow, camera motion fitted as an affine and removed,
caption band masked) and checks it against the reference format's measured targets.

    python3 scripts/qa_motion.py out/review/proxy.mp4            # prints PASS/FAIL per target
    python3 scripts/qa_motion.py proxy.mp4 --json result.json    # also writes the numbers

Exit code 0 = PASS, 1 = at least one hard target failed. Works on a low-res proxy (--scale=0.25).
Needs numpy + opencv (`opencv-python-headless`) and ffmpeg.

Adapted from tools/study/motion.py + qa_motion.py of the "ricksclips-style" kit,
Copyright (c) 2026 @caesarscales, MIT License:
  Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
  associated documentation files (the "Software"), to deal in the Software without restriction,
  including without limitation the rights to use, copy, modify, merge, publish, distribute,
  sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is
  furnished to do so, subject to the following conditions: The above copyright notice and this
  permission notice shall be included in all copies or substantial portions of the Software.
  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.
"""
import json
import subprocess
import sys

import numpy as np

FPS = 30
W, H = 180, 320
CAPTION_BAND = (0.57, 0.77)          # burned-in captions sit here; their pops must not count as motion

# (name, op, target): what 75% of the 19 measured reference videos achieve
HARD = [("anything moving %", ">=", 95), ("local (non-camera) moving %", ">=", 91), ("dead frames %", "<=", 4.5),
        ("longest dead stretch s", "<=", 0.7), ("avg moving area %", ">=", 30),
        ("composition change every s", "<=", 2.2), ("hard cuts", "<=", 2),
        # Shake gate (2026-12-20): the Dec 17/18/20 renders measured 18-21% jitter energy in the 3-6 Hz
        # band and roll flips of 5.1-8.3 deg/frame at p99 (per-frame alternating impact kicks in the kit).
        # The kit defaults were calmed (motion.ts camFromKeys); these caps keep a render from drifting back.
        ("roll flip p99 deg/frame", "<=", 4.0), ("camera jitter 3-6Hz %", "<=", 12.0)]
ADVISORY = [("camera roll frames %", ">=", 25), ("pull-back frames %", ">=", 14),
            ("camera hard-stop landings", "<=", 2)]   # >=0.15 fw/s to <0.05 fw/s in one frame (the skill pack's HARD-STOP)


def measure(src: str) -> dict:
    """Per-frame arrays: camera magnitude, zoom scale, roll, share of (non-caption) pixels moving locally."""
    import cv2
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-vf", f"scale={W}:{H}:flags=area",
                          "-pix_fmt", "gray", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    ys, xs = np.mgrid[4:H - 4:6, 4:W - 4:6]
    pts = np.stack([xs.ravel(), ys.ravel()], 1).astype(np.float32)
    cap = np.zeros((H, W), bool)
    cap[int(CAPTION_BAND[0] * H):int(CAPTION_BAND[1] * H)] = True
    keep = ~cap[ys, xs].ravel()
    gxs, gys = np.arange(W)[None, :], np.arange(H)[:, None]
    glob, scale, rot, moving = [], [], [], []
    prev = None
    while True:
        b = p.stdout.read(W * H)
        if len(b) < W * H:
            break
        f = np.frombuffer(b, np.uint8).reshape(H, W)
        if prev is None:
            prev = f
            continue
        flow = cv2.calcOpticalFlowFarneback(prev, f, None, 0.5, 3, 15, 3, 5, 1.2, 0)
        fv = flow[ys, xs].reshape(-1, 2)
        A, _ = cv2.estimateAffinePartial2D(pts[keep], pts[keep] + fv[keep], method=cv2.RANSAC,
                                           ransacReprojThreshold=0.8)
        if A is None:
            A = np.array([[1, 0, 0], [0, 1, 0]], np.float32)
        gx = A[0, 0] * gxs + A[0, 1] * gys + A[0, 2] - gxs
        gy = A[1, 0] * gxs + A[1, 1] * gys + A[1, 2] - gys
        res = np.hypot(flow[..., 0] - gx, flow[..., 1] - gy)
        glob.append(float(np.mean(np.hypot(gx, gy))))
        scale.append(float(np.hypot(A[0, 0], A[1, 0])))
        rot.append(float(np.degrees(np.arctan2(A[1, 0], A[0, 0]))))
        moving.append(float(((res > 0.5) & ~cap).sum() / (~cap).sum()))
        prev = f
    p.wait()
    return {k: np.array(v, np.float32) for k, v in
            {"glob": glob, "scale": scale, "rot": rot, "moving": moving}.items()}


def composition_events(src: str) -> list[str]:
    """Composition changes from colour-histogram jumps over 8 frames: 'cut' (one-frame jump) or 'soft'
    (dissolve, whip, fast move)."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vf", "scale=36:64:flags=area", "-pix_fmt", "rgb24",
                          "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    V = np.frombuffer(raw, np.uint8).reshape(-1, 64, 36, 3).astype(np.float32)
    Hs = np.array([np.concatenate([np.histogram(f[..., c], 16, (0, 256))[0] for c in range(3)]) / f[..., 0].size
                   for f in V])
    d1 = np.abs(Hs[1:] - Hs[:-1]).sum(1)
    d8 = np.abs(Hs[8:] - Hs[:-8]).sum(1)
    ev, i = [], 0
    while i < len(d8):
        if d8[i] > 0.9:
            j = i
            while j < len(d8) and d8[j] > 0.9:
                j += 1
            seg = d1[i:j + 8]
            ev.append("cut" if seg.max() / max(seg.sum(), 1e-6) > 0.5 else "soft")
            i = j + 8
        else:
            i += 1
    return ev


def jitter_share(glob: np.ndarray) -> float:
    """% of camera-motion energy (first difference of the global-motion magnitude, 0.5-14 Hz) that sits
    in the 3-6 Hz band: handheld vibration lives there. High-motion spans (whips, cuts) are masked out
    and interpolated first — a train of 12-frame whips alone scores ~0% masked, while the old kit's
    always-on 3.4/6.5 Hz hand noise in the holds still scores 15-23% (the Dec 17/18/20 renders)."""
    if len(glob) < 32:
        return 0.0
    g = glob.astype(np.float64).copy()
    bad = g > max(1.5, 4 * np.median(g))
    dil = bad.copy()
    for s in (1, 2):
        dil[s:] |= bad[:-s]
        dil[:-s] |= bad[s:]
    if dil.any() and not dil.all():
        # interpolate only SHORT masked runs (whips/cuts, <=24f): a long high-motion run is sustained
        # shake in a hold and must stay in the spectrum, not be erased into calm
        idx = np.arange(len(g))
        i = 0
        while i < len(g):
            if not dil[i]:
                i += 1
                continue
            j = i
            while j < len(g) and dil[j]:
                j += 1
            if j - i <= 24:   # np.interp clamps at the edges, so runs touching frame 0/end are fine too
                g[i:j] = np.interp(idx[i:j], idx[~dil], g[~dil])
            i = j
    d = np.diff(g)
    d = d - d.mean()
    X = np.abs(np.fft.rfft(d * np.hanning(len(d)))) ** 2
    f = np.fft.rfftfreq(len(d), 1 / FPS)
    tot = X[(f > 0.5) & (f <= 14)].sum()
    return 100 * float(X[(f >= 3) & (f <= 6)].sum() / tot) if tot > 0 else 0.0


def evaluate(src: str) -> dict:
    m = measure(src)
    n = max(len(m["moving"]), 1)
    cam = np.maximum(m["glob"], np.abs(m["scale"] - 1) * 90)
    loc = m["moving"]
    dead = (cam <= 0.08) & (loc <= 0.01)
    longest = run = 0
    for x in dead:
        run = run + 1 if x else 0
        longest = max(longest, run)
    ev = composition_events(src)
    fw_s = cam * FPS / W   # mean px/frame at W wide -> frame-widths per second
    hard_stops = int(((fw_s[1:] < 0.05) & (fw_s[:-1] >= 0.15)).sum()) if len(fw_s) > 1 else 0
    values = {
        "anything moving %": 100 * float(np.mean((cam > 0.08) | (loc > 0.01))),
        "local (non-camera) moving %": 100 * float(np.mean(loc > 0.01)),
        "dead frames %": 100 * float(np.mean(dead)),
        "longest dead stretch s": longest / FPS,
        "avg moving area %": 100 * float(loc.mean()) if len(loc) else 0.0,
        "composition change every s": (n / FPS) / max(len(ev), 1),
        "hard cuts": float(ev.count("cut")),
        "camera roll frames %": 100 * float(np.mean(np.abs(m["rot"]) > 0.03)),
        "pull-back frames %": 100 * float(np.mean(m["scale"] < 0.9992)),
        "camera hard-stop landings": float(hard_stops),
        "roll flip p99 deg/frame": float(np.percentile(np.abs(np.diff(m["rot"])), 99)) if len(m["rot"]) > 1 else 0.0,
        "camera jitter 3-6Hz %": jitter_share(m["glob"]),
    }
    ok = lambda v, op, t: v >= t if op == ">=" else v <= t  # noqa: E731
    fails = [name for name, op, t in HARD if not ok(values[name], op, t)]
    low = [name for name, op, t in ADVISORY if not ok(values[name], op, t)]
    return {"values": values, "fails": fails, "advisory_low": low, "passed": not fails, "seconds": n / FPS}


def main(argv: list[str]) -> int:
    if not argv or argv[0] in ("-h", "--help"):
        print(__doc__)
        return 2
    r = evaluate(argv[0])
    v = r["values"]
    for name, op, t in HARD:
        print(f"{'FAIL' if name in r['fails'] else 'PASS'}  {name:30s} {v[name]:7.2f}   (target {op} {t})")
    for name, op, t in ADVISORY:
        print(f"{'LOW ' if name in r['advisory_low'] else 'ok  '}  {name:30s} {v[name]:7.2f}   (advisory {op} {t})")
    shake = {"roll flip p99 deg/frame", "camera jitter 3-6Hz %"}
    if r["passed"]:
        result = "PASS"
    else:
        parts = []
        if set(r["fails"]) & shake:
            parts.append("shake — calm the camera (kit roll/kick/hand defaults)")
        if set(r["fails"]) - shake:
            parts.append("add story actions, reactors, background life and parallax")
        result = f"{len(r['fails'])} FAIL(S): " + "; ".join(parts) + ", then re-check (never just more camera wiggle)"
    print("\nRESULT:", result)
    if "--json" in argv:
        with open(argv[argv.index("--json") + 1], "w") as fh:
            json.dump(r, fh, indent=1)
    return 0 if r["passed"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
