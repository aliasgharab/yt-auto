"""Kaggle's free T4 for toon Shorts: the voice (Chatterbox on CUDA) and the final render (Chrome drawing on the T4).

    voice(cfg, slug, narration, ref, dest)        -> film/public/voice/<slug>.{wav,json,words.json}
    render(cfg, slug, comp, bundle, out)          -> raw.mp4, drawn by the Tesla T4 (asserted from GL_RENDERER)

Each job is a private dataset <user>/yt-auto-toon-<job>-in (the inputs plus job.json carrying a fresh nonce) and a
private GPU kernel <user>/yt-auto-toon-<job> running tools/kaggle/toon_job.py with the same nonce baked in, so a
stale dataset version or the previous run's output can never pass for this one (the dataset/kernel/output pattern
of tools/rvc/kaggle_run.sh, the T4 recipe of tools/kaggle/toon_bench.py; numbers in docs/toon-format.md section 3).

Needs the `kaggle` CLI (`uv tool install kaggle`) and a token: ~/.kaggle/kaggle.json, or KAGGLE_USERNAME + KAGGLE_KEY
in the environment (CI secrets). Any failure raises KaggleError; build_toon then falls back to the CPU.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import time
import uuid
from pathlib import Path

JOBS = ("voice", "render")
SCRIPT = Path(__file__).resolve().parents[2] / "tools" / "kaggle" / "toon_job.py"
T4_MARKS = ("Tesla T4", "NVIDIA")
CPU_MARKS = ("llvmpipe", "SwiftShader", "softpipe")


class KaggleError(RuntimeError):
    pass


# ---------------------------------------------------------------- pure helpers (tested)

def cli(env: dict | None = None, home: Path | None = None) -> str | None:
    env = os.environ if env is None else env
    if env.get("KAGGLE"):
        return env["KAGGLE"]
    found = shutil.which("kaggle")
    if found:
        return found
    local = (home or Path.home()) / ".local/bin/kaggle"
    return str(local) if local.exists() else None


def user(env: dict | None = None, home: Path | None = None) -> str | None:
    """$KAGGLE_USER, else $KAGGLE_USERNAME (CI), else ~/.kaggle/kaggle.json's username."""
    env = os.environ if env is None else env
    for k in ("KAGGLE_USER", "KAGGLE_USERNAME"):
        if env.get(k):
            return env[k]
    try:
        return json.loads(((home or Path.home()) / ".kaggle" / "kaggle.json").read_text()).get("username") or None
    except (OSError, ValueError):
        return None


def has_token(env: dict | None = None, home: Path | None = None) -> bool:
    env = os.environ if env is None else env
    k = (home or Path.home()) / ".kaggle"
    return bool(env.get("KAGGLE_KEY") or env.get("KAGGLE_API_TOKEN")
                or (k / "kaggle.json").exists() or (k / "access_token").exists())


_NO_T4 = {"since": 0.0}   # set when a kernel sat queued with no T4 free: the rest of this run skips Kaggle
NO_T4_HOLD_S = 4 * 3600   # (each further try cost another queue_timeout of the night, 2026-12-14/16)


def no_t4_reset() -> None:
    _NO_T4["since"] = 0.0


def available(env: dict | None = None, home: Path | None = None) -> tuple[bool, str]:
    if _NO_T4["since"] and time.time() - _NO_T4["since"] < NO_T4_HOLD_S:
        return False, "no T4 was free earlier in this run"
    if not cli(env, home):
        return False, "no kaggle CLI (uv tool install kaggle)"
    if not has_token(env, home):
        return False, "no Kaggle token (~/.kaggle/kaggle.json or KAGGLE_USERNAME/KAGGLE_KEY)"
    if not user(env, home):
        return False, "no Kaggle username (KAGGLE_USER, KAGGLE_USERNAME or ~/.kaggle/kaggle.json)"
    return True, "ok"


# ---------------------------------------------------------------- queue-miss streak (early warning)
# Kaggle exposes no GPU-quota endpoint, so the usable signal is our own history: every kernel attempt is
# recorded in budget/kaggle.json (committed from CI like the Claude meter) and 3 queued-with-no-T4 attempts
# in a row phone-alerts — demand, exhausted weekly GPU hours and a stale-key problem all look the same from
# the runner, and the owner should hear about it before a week of CPU-fallback nights, not after (2026-12-17..19).

def _kaggle_file(root: Path | None = None) -> Path:
    return Path(root or Path(__file__).resolve().parents[2]) / "budget" / "kaggle.json"


def queue_streak(entries: list[dict]) -> int:
    """Attempts since the last T4 actually landed (trailing ok=False count)."""
    n = 0
    for e in reversed(entries):
        if e.get("ok"):
            break
        n += 1
    return n


def record_queue_result(ok: bool, root: Path | None = None, now: float | None = None) -> int:
    """Append one attempt outcome to budget/kaggle.json (10-day window), commit it on CI, phone-alert at a
    3-miss streak. Returns the current streak. Advisory only: never raises into the build."""
    from . import notify
    now = time.time() if now is None else now
    if root is None and os.environ.get("PYTEST_CURRENT_TEST"):
        return 0   # tests exercise run_job with fakes; never write the real meter file from a test run
    f = _kaggle_file(root)
    try:
        entries = [e for e in json.loads(f.read_text()).get("entries", []) if isinstance(e, dict) and isinstance(e.get("ts"), (int, float))]
    except (OSError, ValueError):
        entries = []
    entries = [e for e in entries if now - float(e["ts"]) <= 10 * 86400]
    entries.append({"ts": now, "ok": bool(ok)})
    streak = queue_streak(entries)
    try:
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(json.dumps({"entries": entries}, indent=1))
        if os.environ.get("GITHUB_ACTIONS") == "true" and root is None:
            _commit_kaggle(f)
    except Exception as e:  # noqa: BLE001 - the meter is advisory; a CPU fallback must never die over it
        print(f"  kaggle meter failed (advisory only): {e}", flush=True)
        return streak
    if streak == 3:
        notify.alert("yt-auto: no Kaggle T4 for 3 attempts in a row",
                     "Kernels keep timing out queued (no T4 free): voice/render are on CPU. "
                     "Check Kaggle GPU hours, or consider the local/paid GPU options.")
    return streak


def _commit_kaggle(f: Path, msg: str = "budget: kaggle queue meter [skip ci]") -> None:
    """Same pattern as claudebudget._commit: commit+push the meter file so the next runner sees it."""
    import subprocess
    root = f.parents[1]
    ident = ["-c", "user.name=yt-auto", "-c", "user.email=yt-auto@users.noreply.github.com"]
    try:
        subprocess.run(["git", "add", "-f", "--", f"budget/{f.name}"], cwd=root, check=True, capture_output=True)
        if subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=root).returncode != 0:
            subprocess.run(["git", *ident, "commit", "-q", "-m", msg],
                           cwd=root, check=True, capture_output=True)
            for _ in range(3):
                if subprocess.run(["git", *ident, "pull", "--rebase", "--autostash", "-q", "origin", "main"], cwd=root).returncode == 0 \
                        and subprocess.run(["git", *ident, "push", "-q", "origin", "HEAD:main"], cwd=root).returncode == 0:
                    break
                time.sleep(10)
    except Exception as e:  # noqa: BLE001
        print(f"  kaggle meter commit failed (advisory only): {e}", flush=True)


def dataset_id(u: str, job: str) -> str:
    return f"{u}/yt-auto-toon-{job}-in"


def kernel_id(u: str, job: str) -> str:
    return f"{u}/yt-auto-toon-{job}"


def dataset_meta(u: str, job: str) -> dict:
    return {"title": f"yt-auto-toon-{job}-in", "id": dataset_id(u, job), "licenses": [{"name": "CC0-1.0"}]}


def kernel_meta(u: str, job: str) -> dict:
    """Private, GPU (T4), internet on (pip/npm/NVIDIA's driver download), reading this job's dataset."""
    if job not in JOBS:
        raise ValueError(job)
    return {"id": kernel_id(u, job), "title": f"yt-auto-toon-{job}", "code_file": "job.py", "language": "python",
            "kernel_type": "script", "is_private": True, "enable_gpu": True, "enable_tpu": False, "enable_internet": True,
            "dataset_sources": [dataset_id(u, job)], "kernel_sources": [], "competition_sources": [], "model_sources": [],
            "machine_shape": "NvidiaTeslaT4"}


def job_script(job: str, nonce: str, template: str | None = None) -> str:
    src = template if template is not None else SCRIPT.read_text()
    if '"__JOB__"' not in src or '"__NONCE__"' not in src:
        raise KaggleError("toon_job.py has no __JOB__/__NONCE__ placeholders")
    return src.replace('"__JOB__"', json.dumps(job), 1).replace('"__NONCE__"', json.dumps(nonce), 1)


def parse_status(text: str) -> str:
    """`kaggle kernels status` -> complete | error | cancelled | running | queued | unknown."""
    t = (text or "").lower()
    for word, st in (("complete", "complete"), ("error", "error"), ("cancel", "cancelled"), ("running", "running"),
                     ("queued", "queued")):
        if word in t:
            return st
    return "unknown"


def renderers(log: str) -> list[str]:
    """Every distinct GL_RENDERER=... the toon kit logged (once per Chrome tab)."""
    return sorted({m.strip()[:160] for m in re.findall(r"GL_RENDERER=([^\n\"\\]+)", log or "")})


def on_t4(rends: list[str]) -> bool:
    """True when every tab drew on the T4 (and at least one tab reported)."""
    return bool(rends) and all(any(m in r for m in T4_MARKS) and not any(c in r for c in CPU_MARKS) for r in rends)


def check_results(res: dict | None, nonce: str) -> str | None:
    """None when results.json is this run's and says ok, else why not."""
    if not res:
        return "no results.json in the kernel output"
    if res.get("nonce") != nonce:
        return f"results.json is from another run (nonce {res.get('nonce')!r})"
    if not res.get("ok"):
        return str(res.get("error") or "the job did not finish")
    return None


def inputs_key(files: dict[str, Path], spec: dict) -> str:
    """A fingerprint of a job's inputs: the same narration (or bundle) and spec give the same key."""
    import hashlib
    h = hashlib.sha1(json.dumps(spec, sort_keys=True).encode())
    for name in sorted(files):
        src = Path(files[name])
        for f in sorted(src.rglob("*")) if src.is_dir() else [src]:
            if f.is_file():
                h.update(str(f.relative_to(src) if src.is_dir() else name).encode())
                h.update(f.read_bytes())
    return h.hexdigest()[:16]


# ---------------------------------------------------------------- the CLI

def _k(args: list[str], timeout: int = 1800, check: bool = True) -> str:
    exe = cli()
    if not exe:
        raise KaggleError("no kaggle CLI")
    try:
        res = subprocess.run([exe, *args], capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired as e:
        raise KaggleError(f"kaggle {args[0]} {args[1]} timed out after {timeout}s") from e
    out = (res.stdout or "") + (res.stderr or "")
    if check and res.returncode != 0:
        raise KaggleError(f"kaggle {' '.join(args[:2])} failed ({res.returncode}): {out[-1500:]}")
    return out


def _cancel_kernel(kid: str) -> None:
    """Delete a queued kernel (`kernels delete -y`: headless, no [yes/no] prompt)."""
    out = _k(["kernels", "delete", kid, "-y"], timeout=120, check=False)
    if "deleted" not in out.lower():
        raise KaggleError(f"kaggle kernels delete {kid}: {out[-400:]}")


def push_dataset(u: str, job: str, folder: Path, note: str) -> None:
    (folder / "dataset-metadata.json").write_text(json.dumps(dataset_meta(u, job)))
    did = dataset_id(u, job)
    exists = "ready" in _k(["datasets", "status", did], timeout=120, check=False).lower()
    if exists:
        _k(["datasets", "version", "-p", str(folder), "-m", note, "--dir-mode", "zip", "-q"], timeout=3600)
    else:
        _k(["datasets", "create", "-p", str(folder), "--dir-mode", "zip", "-q"], timeout=3600)   # private by default
    for _ in range(90):
        time.sleep(10)
        if _k(["datasets", "status", did], timeout=120, check=False).strip().lower().endswith("ready"):
            time.sleep(20)       # let the new version settle before a kernel mounts it
            return
    raise KaggleError(f"dataset {did} never became ready")


def run_job(job: str, files: dict[str, Path], spec: dict, out_dir: Path, timeout_min: float, poll_s: int = 30,
            queue_timeout_min: float | None = None) -> dict:
    """Upload `files` (+ job.json = spec + nonce) as the job's dataset, run the T4 kernel, wait, download its
    output into out_dir and return its results.json. Raises KaggleError on any failure, and also when the kernel
    is still QUEUED (no T4 free) after queue_timeout_min, so the caller falls back to the CPU at once instead of
    waiting out the whole timeout (2026-12-10: the account got no T4 all day). On queue-timeout the queued kernel
    is CANCELLED and the pending note dropped (a zombie squats one of only 2 batch GPU sessions); the pending
    note stays only when a kernel is still RUNNING at the overall timeout, for a same-night resume."""
    ok, why = available()
    if not ok:
        raise KaggleError(why)
    u = user()
    kid = kernel_id(u, job)
    work = out_dir / f"kaggle-{job}"
    pend = out_dir / f"kaggle-{job}.pending.json"      # a push still queued/running when an earlier build stopped
    key = inputs_key(files, spec)
    old = json.loads(pend.read_text()) if pend.exists() else {}
    t0 = time.time()
    shutil.rmtree(work, ignore_errors=True)
    ds, kd, got = work / "ds", work / "kernel", work / "out"
    for d in (ds, kd, got):
        d.mkdir(parents=True)
    if old.get("key") == key and old.get("nonce"):
        nonce = old["nonce"]
        print(f"  kaggle {job}: same inputs as the run pushed at {old.get('at', '?')}: waiting for it instead of a new push",
              flush=True)
    else:
        nonce = uuid.uuid4().hex[:12]
        for name, src in files.items():
            dst = ds / name
            if Path(src).is_dir():
                shutil.copytree(src, dst)
            else:
                shutil.copy(src, dst)
        (ds / "job.json").write_text(json.dumps({**spec, "nonce": nonce}))
        print(f"  kaggle {job}: uploading inputs to {dataset_id(u, job)} (private)", flush=True)
        push_dataset(u, job, ds, f"{spec.get('slug', job)} {nonce}")
        (kd / "job.py").write_text(job_script(job, nonce))
        (kd / "kernel-metadata.json").write_text(json.dumps(kernel_meta(u, job)))
        out = _k(["kernels", "push", "-p", str(kd)], timeout=600)
        shutil.rmtree(ds, ignore_errors=True)          # the upload copy (a bundle is tens of MB)
        if re.search(r"error|quota|limit", out, re.I) and "successfully" not in out.lower():
            raise KaggleError(f"kernel push refused: {out[-800:]}")
        pend.write_text(json.dumps({"key": key, "nonce": nonce, "kernel": kid, "at": time.strftime("%Y-%m-%d %H:%M")}))
        print(f"  kaggle {job}: T4 kernel {kid} started ({out.strip().splitlines()[-1][:120] if out.strip() else 'pushed'})",
              flush=True)
    deadline = t0 + timeout_min * 60
    res, last, said = None, "", time.time()
    time.sleep(min(60, poll_s * 2))
    while time.time() < deadline:
        st = parse_status(_k(["kernels", "status", kid], timeout=120, check=False))
        if st != last or time.time() - said > 300:     # a T4 can sit in Kaggle's queue for a while: say so
            print(f"  kaggle {job}: {st} ({(time.time() - t0) / 60:.1f} min)", flush=True)
            last, said = st, time.time()
        if st == "queued" and queue_timeout_min and time.time() - t0 > queue_timeout_min * 60:
            # Cancel the queued kernel: left alone it squats one of the account's 2 batch GPU
            # sessions (2026-12-13: two zombies -> every later push refused) long after this
            # runner fell back to CPU. The next attempt pushes fresh (pending note dropped).
            pend.unlink(missing_ok=True)
            try:
                _cancel_kernel(kid)
                print(f"  kaggle {job}: cancelled queued kernel {kid} (frees a batch GPU session)", flush=True)
            except Exception as e:  # noqa: BLE001 - best effort; the CPU fallback proceeds either way
                print(f"  kaggle {job}: could not cancel queued kernel {kid}: {e}", flush=True)
            _NO_T4["since"] = time.time()
            record_queue_result(False)
            raise KaggleError(f"kernel {kid} still queued after {queue_timeout_min:.0f} min: no T4 free")
        if st in ("complete", "error", "cancelled"):
            shutil.rmtree(got, ignore_errors=True)
            got.mkdir()
            # results.json first: right after a push the status can still be the previous run's
            _k(["kernels", "output", kid, "-p", str(got), "-o", "-q", "--file-pattern", r"results\.json$"], timeout=600, check=False)
            rp = next(iter(got.rglob("results.json")), None)
            res = json.loads(rp.read_text()) if rp else None
            if res and res.get("nonce") == nonce:
                _k(["kernels", "output", kid, "-p", str(got), "-o", "-q"], timeout=3600, check=False)
                break
            if time.time() - t0 > 600:    # 10 min and still another run's output: ours never ran (or was replaced)
                pend.unlink(missing_ok=True)
                raise KaggleError(f"kernel {kid} is {st} but its output is not this run's")
        time.sleep(poll_s)
    else:   # still queued or running: keep the pending note, so a resumed build waits for this run
        raise KaggleError(f"kernel {kid} did not finish within {timeout_min:.0f} min (last status {last})")
    pend.unlink(missing_ok=True)
    why = check_results(res, nonce)
    if why:
        raise KaggleError(f"kaggle {job}: {why}")
    record_queue_result(True)
    res["_dir"] = str(got)
    res["_minutes"] = round((time.time() - t0) / 60, 1)
    return res


# ---------------------------------------------------------------- the two jobs

def voice(slug: str, narration: Path, ref: Path, film_dir: Path, dest: Path, work: Path, *, takes: int = 3,
          retake_rounds: int = 2, timeout_min: float = 60, queue_timeout_min: float | None = None, runner=None) -> dict:
    """Voice the narration on the T4 (runner: run_job = Kaggle, toon_modal.run_job = Modal); copies <slug>.wav/.json/.words.json into dest (film/public/voice)."""
    repo = film_dir.parent
    files = {"toon_voice.py": film_dir / "scripts/toon_voice.py", "clone_tts.py": repo / "tools/clone/clone_tts.py",
             "captions.py": repo / "src/yt_auto/captions.py", "narration.json": narration, "storyteller.wav": ref}
    spec = {"slug": slug, "ref": str(ref.resolve().relative_to(repo.resolve())), "takes": takes, "retake_rounds": retake_rounds}
    res = (runner or run_job)("voice", files, spec, work, timeout_min, queue_timeout_min=queue_timeout_min)
    src = Path(res["_dir"])
    dest.mkdir(parents=True, exist_ok=True)
    for ext in ("wav", "json", "words.json"):
        f = next(iter(src.rglob(f"voice/{slug}.{ext}")), None)
        if f is None:
            raise KaggleError(f"kaggle voice: {slug}.{ext} missing from the output")
        shutil.copy(f, dest / f.name)
    bad = [ln for ln in (res.get("report") or {}).get("lines", []) if not ln.get("ok")]
    print(f"  {res.get('_backend', 'kaggle')} voice: done in {res['_minutes']} min" + (f"; lines not fully heard: {[b['line'] for b in bad]}" if bad else ""),
          flush=True)
    return res


def render(slug: str, comp: str, bundle: Path, out: Path, work: Path, *, remotion: str = "4.0.545", react: str = "19.3.1",
           frames: str | None = None, timeout_min: float = 90, queue_timeout_min: float | None = None,
           runner=None) -> dict:
    """Render `comp` from a Remotion bundle on the T4 (--gl=angle-egl after NVIDIA's GL library fix) into `out`.
    Asserts from the render log that every Chrome tab drew on the Tesla T4."""
    spec = {"slug": slug, "comp": comp, "remotion": remotion, "react": react,
            "timeout_s": int(max(600, timeout_min * 60 - 900)), **({"frames": frames} if frames else {})}
    res = (runner or run_job)("render", {"bundle": bundle}, spec, work, timeout_min, queue_timeout_min=queue_timeout_min)
    src = Path(res["_dir"])
    log = "\n".join(p.read_text(errors="replace") for p in src.rglob("*.log"))
    rends = renderers(log)
    if not on_t4(rends):
        raise KaggleError(f"kaggle render: the log does not show the T4 drawing every frame: {rends}")
    raw = next(iter(src.rglob("raw.mp4")), None)
    if raw is None:
        raise KaggleError("kaggle render: raw.mp4 missing from the output")
    out.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(raw), out)
    res["renderer"] = rends
    print(f"  kaggle render: {rends[0]} in {res['_minutes']} min (render {res.get('render', {}).get('seconds')} s)", flush=True)
    return res
