"""Storyteller narration for toon Shorts (film/TOON.md SOUND): Chatterbox, never time-stretched.

    uv run python film/scripts/toon_voice.py phreak                     # from the repo root
    uv run python film/scripts/toon_voice.py phreak --redo 3,7           # re-take only lines 3 and 7
    uv run python film/scripts/toon_voice.py phreak --retake-rounds 2    # lines no take passed get up to 2 more rounds

Reads film/narration/<slug>.json ({"voice": {...}, "captions": {"merge": {...}}, "lines": [{"text", "pause"}]})
and writes film/public/voice/<slug>.wav (48 kHz, -16 LUFS), <slug>.json (line start/end in s and frames)
and <slug>.words.json (word timings for ToonCaptions).

Recipe: the original storyteller reference (Kokoro am_eric, +2 semitones; built once with --make-ref),
Chatterbox (non-turbo, tools/clone/.venv) with exaggeration ~0.72 and cfg_weight ~0.32, a few takes per line
checked by faster-whisper (all words heard, then the fastest clean take), silence-only trimming
(below -58 dB with 90 ms guards; inner pauses capped at 0.3 s), ~3:1 compression, -16 LUFS.
Synthesis runs on the CPU (CUDA_VISIBLE_DEVICES emptied). Only inside a Kaggle job (tools/kaggle/toon_job.py) does
TOON_VOICE_DEVICE=cuda put it on the T4; anywhere else that is refused, so the laptop GPU is never used.
TOON_VOICE_PYTHON overrides the Chatterbox python (default: tools/clone/.venv). Writes out/voice/<slug>/report.json
(the chosen take and Whisper coverage per line).
"""
import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

FILM = Path(__file__).resolve().parents[1]
REPO = FILM.parent
FPS = 30
SR_OUT = 48000
NUM = set("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen "
          "seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand".split())


def main_root() -> Path:
    """The main checkout (worktrees share it): venvs and models live there."""
    try:
        common = subprocess.run(["git", "rev-parse", "--git-common-dir"], cwd=REPO, capture_output=True, text=True).stdout.strip()
    except OSError:              # no git (a Kaggle job)
        common = ""
    return (REPO / common).resolve().parent if common else REPO


def find(rel: str) -> Path:
    for root in (REPO, main_root()):
        if (root / rel).exists():
            return root / rel
    raise SystemExit(f"missing {rel} (looked in {REPO} and {main_root()})")


def make_ref(out: Path):
    """The storyteller reference: an original synthetic voice (Kokoro am_eric, Apache-2.0), pitched +2 semitones."""
    from kokoro_onnx import Kokoro
    k = Kokoro(str(find("models/kokoro-v1.0.onnx")), str(find("models/voices-v1.0.bin")))
    text = ("Okay, so picture this. A kid walks into a candy shop with one single coin, and walks out owning the "
            "whole place. Sounds impossible, right? Well, here's the trick, and honestly, it's kind of genius.")
    wav, sr = k.create(text, voice="am_eric", speed=1.08, lang="en-us")
    with tempfile.TemporaryDirectory() as d:
        a = os.path.join(d, "a.wav")
        sf.write(a, wav, sr)
        out.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", a, "-af", f"rubberband=pitch={2 ** (2 / 12):.5f}",
                        "-ar", "24000", "-ac", "1", str(out)], check=True)
    print("wrote", out)


def synth_device() -> str:
    """cpu, or cuda inside a Kaggle job or a Modal container only (never the laptop's GPU)."""
    dev = os.environ.get("TOON_VOICE_DEVICE", "cpu")
    in_modal = os.environ.get("TOON_JOB_HOST") == "modal" or bool(os.environ.get("MODAL_TASK_ID"))   # set by tools/modal/toon_app.py
    if dev != "cpu" and not (Path("/kaggle/working").is_dir() or in_modal):
        raise SystemExit(f"TOON_VOICE_DEVICE={dev} is only allowed inside a Kaggle job or a Modal container")
    return dev


def synth(jobs: list[dict]):
    """Run Chatterbox on a batch of {text, ref, out, exaggeration, cfg_weight, seed} jobs."""
    if not jobs:
        return
    py = Path(os.environ["TOON_VOICE_PYTHON"]) if os.environ.get("TOON_VOICE_PYTHON") else find("tools/clone/.venv/bin/python")
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(jobs, f)
    dev = synth_device()
    env = {**os.environ, "CLONE_DEVICE": dev}
    if dev == "cpu":
        env["CUDA_VISIBLE_DEVICES"] = ""
    subprocess.run([str(py), str(REPO / "tools/clone/clone_tts.py"), f.name], check=True, env=env)
    os.unlink(f.name)


_asr = None


def heard(wav: np.ndarray, sr: int) -> list[str]:
    global _asr
    if _asr is None:
        from faster_whisper import WhisperModel
        _asr = WhisperModel("small.en", device="cpu", compute_type="int8")
    y = np.interp(np.linspace(0, len(wav) - 1, int(len(wav) * 16000 / sr)), np.arange(len(wav)), wav).astype(np.float32)
    segs, _ = _asr.transcribe(y, language="en", beam_size=5)
    return norm(" ".join(s.text for s in segs).replace("$", " dollars "))


def norm(x: str) -> list[str]:
    return re.sub(r"[^a-z0-9 ]", "", x.lower().replace("-", " ")).split()


def coverage(text: str, got: list[str]) -> float:
    """Share of the line's words Whisper heard (number words and "a" skip: Whisper writes "a hundred" as "100";
    joined words count: "pay phone" may come back as "payphone")."""
    want = [w for w in norm(text) if w not in NUM and w != "a"]
    return sum(w in got or any(len(w) > 2 and w in g for g in got) for w in want) / max(1, len(want))


def db_frames(wav: np.ndarray, sr: int, win=0.01) -> np.ndarray:
    n = int(win * sr)
    m = len(wav) // n
    rms = np.sqrt(np.mean(wav[: m * n].reshape(m, n) ** 2, axis=1) + 1e-12)
    return 20 * np.log10(rms)


def trim(wav: np.ndarray, sr: int, floor=-58.0, guard=0.09, max_gap=0.3) -> np.ndarray:
    """Silence-only edits: cut the ends below `floor` dB (keeping `guard` s), cap inner pauses at `max_gap` s."""
    win = 0.01
    db = db_frames(wav, sr, win)
    loud = np.where(db > floor)[0]
    if len(loud) == 0:
        return wav
    n = int(win * sr)
    a = max(0, loud[0] * n - int(guard * sr))
    b = min(len(wav), (loud[-1] + 1) * n + int(guard * sr))
    wav, db = wav[a:b], db_frames(wav[a:b], sr, win)
    # inner pauses: runs quieter than -45 dB longer than max_gap shrink to max_gap (cut from the middle)
    quiet = db < -45
    out, i, last = [], 0, 0
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]:
                j += 1
            if (j - i) * win > max_gap and i > 0 and j < len(quiet):
                keep = int(max_gap / 2 / win)
                out.append(wav[last * n:(i + keep) * n])
                last = j - keep
            i = j
        else:
            i += 1
    out.append(wav[last * n:])
    return np.concatenate(out)


def ffmpeg_af(wav: np.ndarray, sr: int, af: str, sr_out: int) -> np.ndarray:
    with tempfile.TemporaryDirectory() as d:
        a, b = os.path.join(d, "a.wav"), os.path.join(d, "b.wav")
        sf.write(a, wav, sr)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", a, "-af", af, "-ar", str(sr_out), "-ac", "1", b], check=True)
        y, _ = sf.read(b, dtype="float32")
    return y


def loudnorm(wav: np.ndarray, sr: int, target=-16.0) -> np.ndarray:
    """Two-pass linear loudnorm (no pumping)."""
    with tempfile.TemporaryDirectory() as d:
        a = os.path.join(d, "a.wav")
        sf.write(a, wav, sr)
        r = subprocess.run(["ffmpeg", "-hide_banner", "-i", a, "-af", f"loudnorm=I={target}:TP=-1.5:LRA=7:print_format=json",
                            "-f", "null", "-"], capture_output=True, text=True)
        m = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
    af = (f"loudnorm=I={target}:TP=-1.5:LRA=7:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    return ffmpeg_af(wav, sr, af, sr)


def merge_words(words: list[dict], merges: dict[str, str]) -> list[dict]:
    """Show numbers as numbers: "twenty-six hundred" -> one caption word "2600" spanning both spoken words."""
    rules = [(k.lower().split(), v) for k, v in merges.items()]
    key = lambda w: re.sub(r"[^a-z0-9'-]", "", w.lower())  # noqa: E731
    out, i = [], 0
    while i < len(words):
        for toks, rep in rules:
            seg = words[i:i + len(toks)]
            if len(seg) == len(toks) and all(key(w["w"]) == key(t) for w, t in zip(seg, toks)):
                tail = re.sub(r"^.*?([.,!?\"]*)$", r"\1", seg[-1]["w"])
                rep_w = rep if re.search(r"[.,!?]$", rep) else rep + tail
                out.append({**seg[0], "w": rep_w, "e": seg[-1]["e"]})
                i += len(toks)
                break
        else:
            out.append(words[i])
            i += 1
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--redo", default="", help="comma-separated 1-based line numbers to re-take")
    ap.add_argument("--takes", type=int, default=3)
    ap.add_argument("--retake-rounds", type=int, default=0,
                    help="extra rounds of --takes new takes for lines whose best take Whisper didn't fully hear")
    ap.add_argument("--make-ref", action="store_true")
    a = ap.parse_args()
    spec = json.loads((FILM / "narration" / f"{a.slug}.json").read_text())
    voice = spec.get("voice", {})
    ref = FILM / voice.get("ref", "tools/voice/refs/storyteller.wav")
    if a.make_ref or not ref.exists():
        make_ref(ref)
    work = REPO / "out" / "voice" / a.slug
    work.mkdir(parents=True, exist_ok=True)
    lines = spec["lines"]
    redo = {int(x) - 1 for x in a.redo.split(",") if x.strip()}
    take = lambda i, t: work / f"line{i:02d}_t{t}.wav"  # noqa: E731
    ntakes = lambda ln: int(ln.get("takes", a.takes))  # noqa: E731

    def ensure(pairs):
        """Synthesise the (line, take) pairs that don't exist yet (or were made from different text)."""
        jobs = []
        for i, t in pairs:
            ln = lines[i]
            p = take(i, t)
            meta = p.with_suffix(".txt")                     # the text a cached take was made from
            if p.exists() and (i in redo or (meta.exists() and meta.read_text() != ln["text"])):
                p.unlink()
            meta.write_text(ln["text"])
            if not p.exists():
                jobs.append({"text": ln["text"], "ref": str(ref), "out": str(p), "seed": 7000 + i * 31 + t * 7 + 997 * ("seed" in ln) * ln.get("seed", 0),
                             "exaggeration": voice.get("exaggeration", 0.72), "cfg_weight": voice.get("cfg_weight", 0.32)})
        synth(jobs)

    def judge(i, t):
        ln = lines[i]
        wav, sr = sf.read(take(i, t), dtype="float32")
        wav = trim(wav, sr)
        got = heard(wav, sr)
        cov = coverage(ln["text"], got)
        wps = len(ln["text"].split()) / (len(wav) / sr)
        if cov < 0.95:
            print(f"    missed: {[w for w in norm(ln['text']) if w not in NUM and w != 'a' and w not in got]}  heard: {' '.join(got)}")
        print(f"line {i + 1:2d} take {t}: {len(wav) / sr:4.1f}s {wps:4.2f} w/s heard {cov:4.0%}")
        return (cov >= 0.95, cov, wps if wps < 4.6 else 0), wav, sr, t

    best = {}
    first = [(i, t) for i, ln in enumerate(lines) for t in range(ntakes(ln))]
    ensure(first)
    for i, t in first:
        c = judge(i, t)
        if i not in best or c[0] > best[i][0]:
            best[i] = c
    for r in range(1, a.retake_rounds + 1):
        bad = [i for i in range(len(lines)) if not best[i][0][0]]
        if not bad:
            break
        print(f"retake round {r}: lines {[i + 1 for i in bad]}")
        more = [(i, t) for i in bad for t in range(ntakes(lines[i]) * r, ntakes(lines[i]) * (r + 1))]
        ensure(more)
        for i, t in more:
            c = judge(i, t)
            if c[0] > best[i][0]:
                best[i] = c

    pieces, timing, t_now, report = [], [], 0.0, []
    for i, ln in enumerate(lines):
        (ok, cov, wps), wav, sr, t = best[i]
        report.append({"line": i + 1, "take": t, "heard": round(cov, 3), "ok": bool(ok)})
        if not ok:
            print(f"WARNING line {i + 1}: best take {t} only {cov:.0%} heard: {ln['text']}")
        wav = ffmpeg_af(wav, sr, "anull", SR_OUT)
        start = t_now
        t_now += len(wav) / SR_OUT
        timing.append({"text": ln["text"], "start": round(start, 3), "end": round(t_now, 3),
                       "startFrame": round(start * FPS), "endFrame": round(t_now * FPS), "take": t})
        pause = float(ln.get("pause", 0.12))
        pieces += [wav, np.zeros(int(pause * SR_OUT), dtype=np.float32)]
        t_now += pause
    audio = np.concatenate(pieces)
    audio = ffmpeg_af(audio, SR_OUT, "acompressor=threshold=-26dB:ratio=3:attack=4:release=90:makeup=2", SR_OUT)
    audio = loudnorm(audio, SR_OUT, -16.0)
    out = FILM / "public" / "voice" / f"{a.slug}.wav"
    out.parent.mkdir(parents=True, exist_ok=True)
    sf.write(out, audio, SR_OUT)

    sys.path.insert(0, str(REPO / "src"))
    from yt_auto import captions
    words = captions.line_word_timings(out, [{"text": x["text"], "start": x["start"], "end": x["end"]} for x in timing])
    ww = [{"w": w, "s": round(s, 3), "e": round(e, 3), "f": round(s * FPS)} for s, e, w in words]
    ww = merge_words(ww, spec.get("captions", {}).get("merge", {}))
    dur = len(audio) / SR_OUT
    (FILM / "public" / "voice" / f"{a.slug}.json").write_text(json.dumps({"duration": round(dur, 3), "lines": timing}, indent=1))
    (FILM / "public" / "voice" / f"{a.slug}.words.json").write_text(json.dumps(ww, indent=0))
    nwords = sum(len(x["text"].split()) for x in lines)
    speech = timing[-1]["end"]
    gaps = [b["start"] - x["end"] for x, b in zip(timing, timing[1:])]
    print(f"{nwords} words in {speech:.2f} s = {nwords / speech:.2f} words/s; pauses over 0.3 s: {sum(g > 0.3 for g in gaps)}")
    (work / "report.json").write_text(json.dumps({"lines": report, "words": nwords, "speech_s": round(speech, 2),
                                                  "duration_s": round(dur, 2)}, indent=1))
    print("wrote", out, f"({dur:.2f} s)")


if __name__ == "__main__":
    main()
