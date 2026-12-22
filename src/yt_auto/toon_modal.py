"""Modal's T4 for toon Shorts, tried before Kaggle (whose free T4 queue was empty every night 2026-12-17..21).

    voice(...) / render(...)   the same jobs, outputs and checks as toon_kaggle.voice/render, on a Modal T4

The job script is tools/kaggle/toon_job.py itself, run by tools/modal/toon_app.py in a Modal container
(`modal run`: an ephemeral app, nothing stays deployed, billing stops when the call returns).

Owner rule (2026-12-21): Modal must never cost money out of pocket. Two guards, checked before every call:
  * `modal billing summary --json`: billed_cost must be 0 and this month's metered_cost below toon.modal.month_cap_usd
    (default 9.5, under the Starter plan's $30 monthly credits, leaving room for billing lag);
  * the function's own timeout (100 min) caps one call at ~$1.
Plus the workspace spend limit the owner set on modal.com/settings/usage.

Needs the `modal` CLI (`uv tool install modal`) and a token: MODAL_TOKEN_ID + MODAL_TOKEN_SECRET (CI secrets) or
~/.modal.toml (`modal token set`). Any failure raises ModalError (a KaggleError), so build_toon moves on to Kaggle/CPU.
"""
from __future__ import annotations

import calendar
import json
import os
import re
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
DEFAULT_CAP_USD = 9.5
EST_PER_VIDEO = (0.15, 0.25)     # the owner was told this on 2026-12-21 (1-take test measured $0.078)
ALERT_PER_VIDEO = 0.30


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
        return False, f"Modal usage this month ${metered:.2f} reached the ${cap_usd:.2f} cap (free credits are $30)"
    return True, f"ok (${metered:.2f} of ${cap_usd:.2f} this month)"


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


# ---------------------------------------------------------------- usage meter (owner, 2026-12-21: "keep in mind throughout
# this month how much is being used compared to your estimate"). budget/modal.json, committed from CI like the Kaggle meter:
#   entries: one per Modal job {ts, job, slug, app_id, cost}; cost filled later from `modal billing report` (billing lags)
#   status:  one line for the weekly report; alerted: {"<YYYY-MM>:<kind>": ts} so each alert fires once a month

def _meter_file(root: Path | None = None) -> Path:
    return Path(root or Path(__file__).resolve().parents[2]) / "budget" / "modal.json"


def load_meter(f: Path) -> dict:
    try:
        d = json.loads(f.read_text())
    except (OSError, ValueError):
        d = {}
    return {"entries": [e for e in d.get("entries", []) if isinstance(e, dict)], "alerted": dict(d.get("alerted") or {}),
            "status": str(d.get("status") or "")}


def app_id(text: str) -> str | None:
    m = re.search(r"\b(ap-[A-Za-z0-9]{10,})\b", text or "")
    return m.group(1) if m else None


def reconcile(entries: list[dict], rows: list[dict]) -> int:
    """Fill each entry's cost from billing-report rows (summed per app object_id). Returns how many got a cost."""
    cost: dict[str, Decimal] = {}
    for r in rows:
        try:
            cost[r["object_id"]] = cost.get(r["object_id"], Decimal(0)) + Decimal(str(r["cost"]))
        except (KeyError, InvalidOperation, TypeError):
            continue
    n = 0
    for e in entries:
        if e.get("app_id") in cost:
            new = round(float(cost[e["app_id"]]), 4)
            n += new != e.get("cost")
            e["cost"] = new
    return n


def month_key(ts: float) -> str:
    return time.strftime("%Y-%m", time.gmtime(ts))


def status(entries: list[dict], month_cost: float, now: float, cap: float,
           est: tuple[float, float] = EST_PER_VIDEO, alert_per_video: float = ALERT_PER_VIDEO, billed: float = 0.0) -> tuple[str, list[tuple[str, str]]]:
    """(weekly-report line, [(alert kind, message)]) for this month. Per video = all costed Modal jobs of one slug."""
    mk = month_key(now)
    per: dict[str, float] = {}
    for e in entries:
        if month_key(float(e.get("ts", 0))) == mk and e.get("cost") is not None and e.get("slug"):
            per[e["slug"]] = per.get(e["slug"], 0.0) + float(e["cost"])
    t = time.gmtime(now)
    days = calendar.monthrange(t.tm_year, t.tm_mon)[1]
    pace = month_cost / max(t.tm_mday, 1) * days
    avg = sum(per.values()) / len(per) if per else None
    line = (f"Modal ({mk}): ${month_cost:.2f} used of ${cap:.2f} cap, {len(per)} video(s)"
            + (f", avg ${avg:.2f}/video (est ${est[0]:.2f}-{est[1]:.2f})" if avg is not None else "")
            + f", on pace for ${pace:.2f}; ${billed:.2f} billed")
    alerts = []
    if avg is not None and len(per) >= 2 and avg > alert_per_video:
        alerts.append(("over_estimate", f"Modal voice averages ${avg:.2f}/video over {len(per)} videos, above the "
                                        f"${est[0]:.2f}-{est[1]:.2f} estimate. Still credits only ($0 billed)."))
    if t.tm_mday >= 5 and pace > cap:
        alerts.append(("pace", f"Modal is on pace for ${pace:.2f} this month, over the ${cap:.2f} cap: voice will fall "
                               f"back to Kaggle/CPU late in the month unless the usage limit is raised. Still $0 billed."))
    return line, alerts


def record(job: str, slug: str, aid: str | None, root: Path | None = None, now: float | None = None) -> None:
    if root is None and os.environ.get("PYTEST_CURRENT_TEST"):
        return
    f = _meter_file(root)
    m = load_meter(f)
    m["entries"].append({"ts": time.time() if now is None else now, "job": job, "slug": slug, "app_id": aid, "cost": None})
    m["entries"] = m["entries"][-400:]
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(m, indent=1))


def update_meter(cap: float = DEFAULT_CAP_USD, root: Path | None = None) -> str:
    """Reconcile costs, refresh the status line, alert once a month per kind, commit on CI. Advisory: never raises."""
    from . import notify
    if root is None and os.environ.get("PYTEST_CURRENT_TEST"):
        return ""
    try:
        f = _meter_file(root)
        m = load_meter(f)
        rows = []
        # last month too in its first days: a job on the 31st is often costed only after the month turned
        for span in ("this month",) + (("last month",) if time.gmtime().tm_mday <= 5 else ()):
            rep = subprocess.run([cli() or "modal", "billing", "report", "--for", span, "--json"],
                                 capture_output=True, text=True, timeout=120)
            if rep.returncode == 0 and rep.stdout.strip().startswith("["):
                rows += json.loads(rep.stdout)
        reconcile(m["entries"], rows)
        now = time.time()
        month = month_summary()
        line, alerts = status(m["entries"], float(Decimal(str(month["metered_cost"]))), now, cap,
                              billed=float(Decimal(str(month["billed_cost"]))))
        m["status"] = line
        for kind, msg in alerts:
            key = f"{month_key(now)}:{kind}"
            if key not in m["alerted"]:
                notify.alert("yt-auto: Modal usage vs estimate", msg)
                m["alerted"][key] = now
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(json.dumps(m, indent=1))
        print(f"  {line}", flush=True)
        if os.environ.get("GITHUB_ACTIONS") == "true" and root is None:
            toon_kaggle._commit_kaggle(f, "budget: modal usage meter [skip ci]")
        return line
    except Exception as e:  # noqa: BLE001 - the meter must never break a build
        print(f"  modal meter failed (advisory only): {e}", flush=True)
        return ""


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
        try:
            record(job, str(spec.get("slug") or ""), app_id((p.stdout or "") + (p.stderr or "")))
            update_meter(cap_usd)
        except Exception as e:  # noqa: BLE001 - advisory
            print(f"  modal meter failed (advisory only): {e}", flush=True)
    except subprocess.TimeoutExpired as e:
        try:   # the costliest runs: meter them too
            out = "".join(x.decode(errors="replace") if isinstance(x, bytes) else (x or "") for x in (e.stdout, e.stderr))
            record(job, str(spec.get("slug") or ""), app_id(out))
            update_meter(cap_usd)
        except Exception as me:  # noqa: BLE001 - advisory
            print(f"  modal meter failed (advisory only): {me}", flush=True)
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
