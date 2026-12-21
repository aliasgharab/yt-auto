"""Modal's T4 for toon Shorts, tried before Kaggle (whose free T4 queue was empty every night 2026-12-17..21).

    voice(...) / render(...)   the same jobs, outputs and checks as toon_kaggle.voice/render, on a Modal T4

The job script is tools/kaggle/toon_job.py itself, run by tools/modal/toon_app.py in a Modal container
(`modal run`: an ephemeral app, nothing stays deployed, billing stops when the call returns).

Owner rule (2026-12-21): Modal must never cost money out of pocket. Two guards, checked before every call:
  * `modal billing summary --json`: billed_cost must be 0 and this month's metered_cost below toon.modal.month_cap_usd
    (default 20, under the Starter plan's $30 monthly credits, leaving room for billing lag);
  * the function's own timeout (100 min) caps one call at ~$1.
Plus the workspace spend limit the owner set on modal.com/settings/usage.

Needs the `modal` CLI (`uv tool install modal`) and a token: MODAL_TOKEN_ID + MODAL_TOKEN_SECRET (CI secrets) or
~/.modal.toml (`modal token set`). Any failure raises ModalError (a KaggleError), so build_toon moves on to Kaggle/CPU.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import tarfile
import time
import uuid
from decimal import Decimal, InvalidOperation
from pathlib import Path

from . import toon_kaggle
from .toon_kaggle import KaggleError

APP = Path(__file__).resolve().parents[2] / "tools" / "modal" / "toon_app.py"
DEFAULT_CAP_USD = 20.0


class ModalError(KaggleError):
    pass


# ---------------------------------------------------------------- pure helpers (tested)

def cli(env: dict | None = None, home: Path | None = None) -> str | None:
    env = os.environ if env is None else env
    if env.get("MODAL"):
        return env["MODAL"]
    found = shutil.which("modal")
    if found:
        return found
    local = (home or Path.home()) / ".local/bin/modal"
    return str(local) if local.exists() else None


def has_token(env: dict | None = None, home: Path | None = None) -> bool:
    env = os.environ if env is None else env
    if env.get("MODAL_TOKEN_ID") and env.get("MODAL_TOKEN_SECRET"):
        return True
    return ((home or Path.home()) / ".modal.toml").exists()


def budget_verdict(summary: dict, cap_usd: float) -> tuple[bool, str]:
    """From `modal billing summary --json`: ok only if nothing has been billed and this month's usage is under the cap."""
    try:
        metered = Decimal(str(summary["metered_cost"]))     # a missing key fails closed: no bill seen, no spend
        billed = Decimal(str(summary["billed_cost"]))
    except (InvalidOperation, TypeError, KeyError):
        return False, f"unreadable Modal billing summary: {summary!r:.200}"
    if billed > 0:
        return False, f"Modal has billed ${billed:.2f} this month (owner rule: never out of pocket)"
    if metered >= Decimal(str(cap_usd)):
        return False, f"Modal usage this month ${metered:.2f} reached the ${cap_usd:.0f} cap (free credits are $30)"
    return True, f"ok (${metered:.2f} of ${cap_usd:.0f} this month)"


def month_summary() -> dict:
    out = subprocess.run([cli() or "modal", "billing", "summary", "--json"], capture_output=True, text=True, timeout=120)
    if out.returncode != 0:
        raise ModalError(f"modal billing summary failed: {(out.stderr or out.stdout)[-300:]}")
    return json.loads(out.stdout)


_REFUSED = {"why": ""}   # Modal refused a run on account grounds (spend limit, billing): no more tries this run


def refused(text: str) -> str | None:
    """An account-level refusal in `modal run` output (retrying the same night cannot help), else None."""
    low = text.lower()
    for mark in ("spend limit", "payment method", "billing", "insufficient credit", "quota"):
        if mark in low:
            return mark
    return None


def available(cap_usd: float = DEFAULT_CAP_USD, env: dict | None = None, home: Path | None = None) -> tuple[bool, str]:
    if _REFUSED["why"]:
        return False, f"Modal refused an earlier run: {_REFUSED['why']}"
    if not cli(env, home):
        return False, "no modal CLI (uv tool install modal)"
    if not has_token(env, home):
        return False, "no Modal token (MODAL_TOKEN_ID/MODAL_TOKEN_SECRET or ~/.modal.toml)"
    try:
        return budget_verdict(month_summary(), cap_usd)
    except Exception as e:  # noqa: BLE001 - can't see the bill -> don't spend
        return False, f"could not read the Modal bill, not using Modal: {e}"


# ---------------------------------------------------------------- the runner (same signature as toon_kaggle.run_job)

def run_job(job: str, files: dict[str, Path], spec: dict, out_dir: Path, timeout_min: float, poll_s: int = 30,
            queue_timeout_min: float | None = None, cap_usd: float = DEFAULT_CAP_USD) -> dict:
    ok, why = available(cap_usd)
    if not ok:
        raise ModalError(why)
    work = Path(out_dir) / f"modal-{job}"
    shutil.rmtree(work, ignore_errors=True)
    inp, got = work / "in", work / "out"
    inp.mkdir(parents=True)
    got.mkdir()
    nonce = uuid.uuid4().hex[:12]
    for name, src in files.items():
        (shutil.copytree if Path(src).is_dir() else shutil.copy)(src, inp / name)
    (inp / "job.json").write_text(json.dumps({**spec, "nonce": nonce}))
    tin, tout, script = work / "in.tar", work / "out.tar", work / "job.py"
    with tarfile.open(tin, "w") as t:
        t.add(inp, arcname=".")
    shutil.rmtree(inp, ignore_errors=True)
    script.write_text(toon_kaggle.job_script(job, nonce))
    t0 = time.time()
    print(f"  modal {job}: running on a Modal T4 ({tin.stat().st_size / 1e6:.0f} MB in; {why})", flush=True)
    try:
        p = subprocess.run([cli() or "modal", "run", str(APP), "--script", str(script), "--inp", str(tin), "--out", str(tout)],
                           capture_output=True, text=True, timeout=int((timeout_min + 15) * 60))
    except subprocess.TimeoutExpired:
        _REFUSED["why"] = f"{job} timed out after {timeout_min:.0f} min"   # don't pay the wait again in the next stage
        raise ModalError(f"modal {job}: no result within {timeout_min:.0f} min") from None
    finally:
        tin.unlink(missing_ok=True)
    if p.returncode != 0 or not tout.exists():
        tail = (p.stderr or p.stdout)[-800:]
        if refused(tail):
            _REFUSED["why"] = tail.strip().splitlines()[-1][:200] if tail.strip() else "account refusal"
        raise ModalError(f"modal run failed (rc {p.returncode}): {tail}")
    with tarfile.open(tout) as t:
        t.extractall(got, filter="data")
    tout.unlink(missing_ok=True)
    rp = next(iter(got.rglob("results.json")), None)
    res = json.loads(rp.read_text()) if rp else None
    why = toon_kaggle.check_results(res, nonce)
    if why:
        raise ModalError(f"modal {job}: {why}")
    res["_dir"] = str(got)
    res["_minutes"] = round((time.time() - t0) / 60, 1)
    res["_backend"] = "modal-t4"
    return res


def voice(*args, cap_usd: float = DEFAULT_CAP_USD, **kw) -> dict:
    return toon_kaggle.voice(*args, runner=lambda *a, **k: run_job(*a, cap_usd=cap_usd, **k), **kw)


def render(*args, cap_usd: float = DEFAULT_CAP_USD, **kw) -> dict:
    return toon_kaggle.render(*args, runner=lambda *a, **k: run_job(*a, cap_usd=cap_usd, **k), **kw)
