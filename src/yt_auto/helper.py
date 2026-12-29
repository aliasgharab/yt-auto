"""Free opencode LLM: helper-first for cheap tasks, and the fallback when Claude is exhausted.

call_json(prompt, schema, cfg, task) runs opencode's free model (no account, no key) and returns a
dict that matches `schema`, or None on ANY problem (opencode missing, timeout, rate limit, bad JSON,
schema mismatch, task not enabled), so callers do:   helper.call_json(...) or claude(...)

force=True (the usage-limit fallback in agents._claude / film._claude_json / script._call_claude):
bypasses the task list and tries every fallback model in order (helper.model, then
llm.fallback.models). This is the laptop-off safety net: opencode is installed on the CI runner
and its free models are cloud-hosted -- no local server, tunnel or extra keys involved. Quality
is lower than Claude; it's a bridge to the subscription reset, not the default path.

config.yaml:
  llm:
    helper:
      model: opencode/deepseek-v4.1-flash-free
      tasks: [editor, research, analyze]     # [] = Claude only (fallback still applies)
    fallback:
      models: [opencode/deepseek-v4.1-flash-free]   # extra free models for the forced path
"""
import json
import os
import re
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

DEFAULT_MODEL = "opencode/deepseek-v4.1-flash-free"
ASK = ("Follow the instructions in the attached file exactly. Reply with ONLY the JSON object it asks "
       "for: no prose, no explanation, no code fences.")


def _bin() -> str | None:
    for c in (os.environ.get("OPENCODE_BIN"), str(Path.home() / ".opencode/bin/opencode"), shutil.which("opencode")):
        if c and Path(c).is_file() and os.access(c, os.X_OK):
            return c
    return None


def _clean(out: str) -> str:
    out = re.sub(r"\x1b\[[0-9;?]*[A-Za-z]", "", out)
    return re.sub(r"<think>.*?</think>\s*", "", out, flags=re.S)


def extract_json(text: str) -> dict | None:
    """The first complete top-level JSON object in text (tolerates fences and chatter around it)."""
    dec = json.JSONDecoder()
    for m in re.finditer(r"\{", text):
        try:
            obj, _ = dec.raw_decode(text[m.start():])
        except ValueError:
            continue
        if isinstance(obj, dict):
            return obj
    return None


_TYPES = {"object": dict, "array": list, "string": str, "number": (int, float), "integer": int, "boolean": bool}


def valid(obj, schema: dict) -> bool:
    """Small JSON-schema subset: type, required, properties, items, enum, maxLength, pattern, minItems, maxItems."""
    t = schema.get("type")
    types = t if isinstance(t, list) else [t] if t else []
    if types and not any(obj is None if x == "null" else isinstance(obj, _TYPES[x]) and not
                         (x in ("number", "integer") and isinstance(obj, bool)) for x in types):
        return False
    if "enum" in schema and obj not in schema["enum"]:
        return False
    if isinstance(obj, str) and (len(obj) > schema.get("maxLength", 10**9) or not re.search(schema.get("pattern", ""), obj)):
        return False
    if isinstance(obj, list) and not schema.get("minItems", 0) <= len(obj) <= schema.get("maxItems", 10**9):
        return False
    if isinstance(obj, dict):
        if any(k not in obj for k in schema.get("required", [])):
            return False
        return all(valid(obj[k], s) for k, s in schema.get("properties", {}).items() if k in obj)
    if isinstance(obj, list) and "items" in schema:
        return all(valid(x, schema["items"]) for x in obj)
    return True


def enabled(cfg: dict, task: str) -> bool:
    h = (cfg.get("llm") or {}).get("helper") or {}
    return task in (h.get("tasks") or []) and os.environ.get("YT_HELPER", "1") != "0"


def fallback_models(cfg: dict) -> list[str]:
    """Models for the forced fallback path: the helper model first, then llm.fallback.models."""
    llm = cfg.get("llm") or {}
    first = ((llm.get("helper") or {}).get("model") or DEFAULT_MODEL)
    rest = [str(m) for m in ((llm.get("fallback") or {}).get("models") or [])]
    return list(dict.fromkeys([first, *rest]))


def _call_one(oc: str, model: str, prompt: str, schema: dict, task: str, timeout: int) -> dict | None:
    schema_note = "\n\nThe reply must be ONE JSON object matching this JSON schema:\n" + json.dumps(schema)
    t0 = time.time()
    with tempfile.TemporaryDirectory() as td:
        pf = Path(td) / "task.md"
        pf.write_text(prompt + schema_note)
        try:
            res = subprocess.run([oc, "run", "-m", model, "-f", str(pf), "--", ASK], cwd=td, stdin=subprocess.DEVNULL,
                                 capture_output=True, text=True, timeout=timeout)
        except (subprocess.TimeoutExpired, OSError) as e:
            print(f"[helper] {task} ({model}): {type(e).__name__} -> next", flush=True)
            return None
    obj = extract_json(_clean(res.stdout)) if res.returncode == 0 else None
    if obj is None or not valid(obj, schema):
        why = f"exit {res.returncode}" if res.returncode else ("no JSON" if obj is None else "schema mismatch")
        print(f"[helper] {task} ({model}): {why} after {time.time() - t0:.0f}s -> next", flush=True)
        return None
    print(f"[helper] {task}: done by {model} in {time.time() - t0:.0f}s (Claude saved/unavailable)", flush=True)
    return obj


_LIMIT_RE = re.compile(r"usage.?limit|hit your [^.·\n]{0,40}limit|rate.?limit|\b429\b|limit reached|out of (extra )?usage", re.I)
_LIMIT_ALERTED: set[str] = set()   # once per process (= once per CI run) per outcome


DEAD_S = 1800            # after every fallback model failed once, fail fast this long: 4 models x 7 min PER CALL ate nights
_DEAD_AT: dict[str, float] = {}   # per task: one task too hard for the free models must not switch the others off


def _kind(schema: dict) -> str:
    return json.dumps(schema, sort_keys=True)   # every forced call is named 'claude-fallback': the schema tells the tasks apart


def _limit_alert(reason: str, ok: bool) -> None:
    """Claude's real subscription limit (shared with the owner's interactive use, so the pipeline-only
    meter in claudebudget can't see it coming -- Dec 13-17) is a phone push, once per run (owner, 2026-12-19)."""
    if not _LIMIT_RE.search(reason or ""):
        return
    key = "ok" if ok else "dead"
    if key in _LIMIT_ALERTED:
        return
    _LIMIT_ALERTED.add(key)
    from . import notify
    if ok:
        notify.alert("yt-auto: Claude usage limit hit",
                     "Running on free opencode models until it resets (lower quality; vision QA can't fall back).",
                     tags=["battery_low"])
    else:
        notify.alert("yt-auto: Claude limit hit, no fallback worked",
                     "A step could not run on the free models either; builds fail until Claude resets. " + " ".join(reason.split())[:200],
                     tags=["battery_low"])


def call_json(prompt: str, schema: dict, cfg: dict, task: str, timeout: int = 420, force: bool = False,
              reason: str = "") -> dict | None:
    """Helper-first call, or with force=True the usage-limit fallback: every fallback model in
    order, regardless of the task list (YT_HELPER=0 still kills it). None on any failure chain.
    reason = the Claude error that forced the fallback; a usage limit there phone-alerts once per run."""
    if force and reason:
        obj = _call_json(prompt, schema, cfg, task, timeout, force)
        _limit_alert(reason, obj is not None)
        return obj
    return _call_json(prompt, schema, cfg, task, timeout, force)


def _call_json(prompt: str, schema: dict, cfg: dict, task: str, timeout: int, force: bool) -> dict | None:
    if os.environ.get("YT_HELPER", "1") == "0":
        return None
    if not force and not enabled(cfg, task):
        return None
    oc = _bin()
    if not oc:
        print(f"[helper] {task}: opencode not installed -> {'nothing left' if force else 'Claude'}", flush=True)
        return None
    if force and time.time() - _DEAD_AT.get(_kind(schema), 0) < DEAD_S:
        print(f"[helper] {task}: every free model just failed, not trying them all again", flush=True)
        return None
    models = fallback_models(cfg) if force else [((cfg.get("llm") or {}).get("helper") or {}).get("model") or DEFAULT_MODEL]
    for model in models:
        obj = _call_one(oc, model, prompt, schema, task, timeout)
        if obj is not None:
            return obj
    if force:
        _DEAD_AT[_kind(schema)] = time.time()
    return None
