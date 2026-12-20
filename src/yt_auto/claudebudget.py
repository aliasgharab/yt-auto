"""Weekly Claude budget governor (owner target, 2026-12-13: pipeline <= ~50% of weekly usage,
heavy work inside the 02:00-10:00 Toronto window so the owner's own daytime 5h windows stay clean).

Every `claude -p` JSON result carries usage{input,output,cache_*_input}_tokens; add() meters them
into a process-local accumulator. The nightly persists the day's total to budget/usage.json
(committed to main from CI -- runners are ephemeral, the repo is the only shared disk) and reads
it back at start: rolling-7-day pipeline tokens vs llm.budget.weekly_tokens:
  state "ok"       < 70% of cap   normal operation
  state "throttle" 70-100%        director timeouts halved for the night (in-memory cfg tweak)
  state "exhausted" >= cap        no new builds and no heal builds tonight (publish/sweeps still run)
Tune weekly_tokens from the metered totals in budget/usage.json + the nightly log line: the meter
counts pipeline calls only, not the owner's interactive Claude Code use on the same subscription,
so the cap is a pipeline-share budget, not a guarantee about the account total.
Local runs flush to the file only (gitignored when untracked); CI commits it.
"""
import json
import os
import subprocess
import time
from pathlib import Path

_state = {"tokens": 0, "calls": 0}
_DAY = 86400


def add(out: dict | None) -> None:
    """Meter one claude -p result dict (its `usage` block). Safe on any/missing shape."""
    try:
        u = (out or {}).get("usage") or {}
        n = int(u.get("input_tokens") or 0) + int(u.get("output_tokens") or 0) + int(u.get("cache_creation_input_tokens") or 0)
    except (TypeError, ValueError, AttributeError):
        return
    if n > 0:
        _state["tokens"] += n
        _state["calls"] += 1


def session_tokens() -> int:
    return _state["tokens"]


def reset() -> None:
    _state.update({"tokens": 0, "calls": 0})


def bcfg(cfg: dict) -> dict:
    b = (cfg.get("llm") or {}).get("budget") or {}
    return {"enabled": bool(b.get("enabled", True)), "weekly_tokens": int(b.get("weekly_tokens") or 12_000_000)}


def budget_file(cfg: dict) -> Path:
    root = cfg.get("_root") or Path(__file__).resolve().parents[2]
    return Path(root) / "budget" / "usage.json"


def load_entries(cfg: dict) -> list[dict]:
    try:
        data = json.loads(budget_file(cfg).read_text())
        return [e for e in data.get("entries", []) if isinstance(e, dict) and isinstance(e.get("ts"), (int, float))]
    except (OSError, ValueError, AttributeError):
        return []


def rolling_tokens(entries: list[dict], now: float | None = None, days: int = 7) -> int:
    now = time.time() if now is None else now
    return sum(int(e.get("tokens") or 0) for e in entries if now - float(e["ts"]) <= days * _DAY)


def state(cfg: dict, now: float | None = None) -> tuple[str, int, int]:
    """(state, rolling_7d_tokens_including_this_process, cap). "off" when disabled/cap<=0."""
    b = bcfg(cfg)
    if not b["enabled"] or b["weekly_tokens"] <= 0:
        return "off", 0, 0
    used = rolling_tokens(load_entries(cfg), now) + _state["tokens"]
    cap = b["weekly_tokens"]
    if used >= cap:
        return "exhausted", used, cap
    if used >= 0.7 * cap:
        return "throttle", used, cap
    return "ok", used, cap


def flush(cfg: dict, now: float | None = None) -> int:
    """Persist this process's metered tokens (one entry per flush) and, on CI, commit+push
    budget/usage.json to main so the next runner sees it. Returns tokens written (0 if none)."""
    n = _state["tokens"]
    reset()
    if n <= 0:
        return 0
    now = time.time() if now is None else now
    f = budget_file(cfg)
    entries = [e for e in load_entries(cfg) if now - float(e["ts"]) <= 10 * _DAY]
    entries.append({"ts": now, "tokens": n})
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps({"entries": entries}, indent=1))
    print(f"[budget] metered {n} claude tokens this run; rolling7d={rolling_tokens(entries, now)}", flush=True)
    if os.environ.get("GITHUB_ACTIONS") == "true":
        _commit(cfg)
    return n


def _commit(cfg: dict) -> None:
    root = budget_file(cfg).parents[1]
    ident = ["-c", "user.name=yt-auto", "-c", "user.email=yt-auto@users.noreply.github.com"]
    try:
        subprocess.run(["git", "add", "-f", "--", "budget/usage.json"], cwd=root, check=True, capture_output=True)   # -f: gitignored for local runs
        if subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=root).returncode != 0:
            subprocess.run(["git", *ident, "commit", "-q", "-m", "budget: claude usage meter [skip ci]"],
                           cwd=root, check=True, capture_output=True)
            for _ in range(3):
                if subprocess.run(["git", *ident, "pull", "--rebase", "--autostash", "-q", "origin", "main"], cwd=root).returncode == 0 \
                        and subprocess.run(["git", "push", "-q", "origin", "HEAD:main"], cwd=root).returncode == 0:
                    break
                time.sleep(10)
    except Exception as e:  # noqa: BLE001 - the meter is advisory; never fail a nightly over it
        print(f"[budget] commit failed (advisory only): {e}", flush=True)
