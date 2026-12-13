"""FreeLLMAPI fallback: when the Claude subscription hits its usage limit (429
usage_limit_reached, 2026-12-13), yt-auto keeps working on the owner's local FreeLLMAPI
pool (OpenAI-compatible router over free providers; ~/freellmapi, :3001) instead of
re-queueing every build until the reset.

Chain: helper (opencode free) -> Claude -> here (see agents._claude). The director
stages (toon._claude_code / film) retry once through FreeLLMAPI's Anthropic surface
(/v1/messages) via ANTHROPIC_BASE_URL when the subscription call fails fast.

Not configured = silent no-op everywhere (local dev without the service, CI without
the secrets): every entry point returns None / a skipped preflight, never raises
into the primary path. Config (config.yaml llm.freellmapi):
  enabled: true                      # env YT_FREELLM=0 kills it outright
  url: ""                            # default env FREELLMAPI_URL, else http://127.0.0.1:3001/v1
  models: [auto, fusion]             # tried in order until one answers with valid JSON
  director_model: claude-sonnet-4-5  # Anthropic-surface alias (routes to a free model)
  timeout_s: 420
Key: env FREELLMAPI_KEY, else ~/.config/freellmapi/unified-key (local installs).
In CI both come from GitHub secrets; the URL must be reachable from the runner
(Tailscale Funnel on the home machine as of 2026-12-13).
"""
import json
import os
import urllib.error
import urllib.request
from pathlib import Path

from .helper import extract_json, valid

DEFAULT_URL = "http://127.0.0.1:3001/v1"
LOCAL_KEY_FILE = Path.home() / ".config/freellmapi/unified-key"
DEFAULT_MODELS = ["auto", "fusion"]


def fcfg(cfg: dict) -> dict:
    return ((cfg.get("llm") or {}).get("freellmapi") or {})


def enabled(cfg: dict) -> bool:
    return bool(fcfg(cfg).get("enabled", True)) and os.environ.get("YT_FREELLM", "1") != "0"


def base_url(cfg: dict) -> str:
    return (os.environ.get("FREELLMAPI_URL") or fcfg(cfg).get("url") or DEFAULT_URL).rstrip("/")


def api_key() -> str | None:
    if os.environ.get("FREELLMAPI_KEY"):
        return os.environ["FREELLMAPI_KEY"]
    try:
        return LOCAL_KEY_FILE.read_text().strip() or None
    except OSError:
        return None


def configured(cfg: dict) -> bool:
    return enabled(cfg) and bool(api_key())


def models(cfg: dict) -> list[str]:
    return [str(m) for m in (fcfg(cfg).get("models") or DEFAULT_MODELS)]


def _timeout(cfg: dict) -> int:
    return int(fcfg(cfg).get("timeout_s") or 420)


def _post(cfg: dict, model: str, prompt: str, schema: dict, opener=None, json_mode: bool = True) -> dict | None:
    """One chat-completions attempt. Returns the validated dict, or None (any problem:
    HTTP error, error payload, no JSON, schema mismatch) so callers try the next model."""
    payload = {"model": model,
               "messages": [{"role": "system", "content": "Reply with ONLY one JSON object matching the "
                                                           "schema in the user message. No prose, no code fences."},
                            {"role": "user", "content": prompt + "\n\nJSON schema:\n" + json.dumps(schema)}],
               "temperature": 0.2, "max_tokens": 16384}
    if json_mode:
        payload["response_format"] = {"type": "json_object"}
    req = urllib.request.Request(base_url(cfg) + "/chat/completions",
                                 data=json.dumps(payload).encode(), method="POST",
                                 headers={"Authorization": f"Bearer {api_key()}", "Content-Type": "application/json"})
    try:
        with (opener or urllib.request.urlopen)(req, timeout=_timeout(cfg)) as r:
            data = json.loads(r.read())
    except urllib.error.HTTPError as e:
        if e.code == 400 and json_mode:   # provider behind `auto` rejects response_format: retry plain
            return _post(cfg, model, prompt, schema, opener=opener, json_mode=False)
        print(f"[freellm] {model}: HTTP {e.code} -> next", flush=True)
        return None
    except Exception as e:  # noqa: BLE001 - unreachable service is a normal state (machine off, CI secret unset)
        print(f"[freellm] {model}: {type(e).__name__} -> next", flush=True)
        return None
    if data.get("error"):
        print(f"[freellm] {model}: {str(data['error'])[:200]} -> next", flush=True)
        return None
    try:
        text = data["choices"][0]["message"]["content"] or ""
    except (KeyError, IndexError, TypeError):
        return None
    obj = extract_json(text)
    return obj if obj is not None and valid(obj, schema) else None


def call_json(prompt: str, schema: dict, cfg: dict, task: str = "claude", opener=None) -> dict | None:
    """FreeLLMAPI answer matching `schema`, or None when unconfigured / every model fails.
    Never raises: the caller falls through to its original Claude error."""
    if not configured(cfg):
        return None
    for model in models(cfg):
        obj = _post(cfg, model, prompt, schema, opener=opener)
        if obj is not None:
            print(f"[freellm] {task}: done by {model} via {base_url(cfg)} (Claude unavailable/limited)", flush=True)
            return obj
    print(f"[freellm] {task}: all models failed (auto, fusion...) -> giving up", flush=True)
    return None


def director_env(cfg: dict, base_env: dict) -> dict | None:
    """Env for a Claude Code retry against FreeLLMAPI's Anthropic surface, or None when
    unconfigured. ANTHROPIC_API_KEY takes precedence over the subscription login, so the
    subscription token is dropped; the caller's secret scrub (GH_TOKEN etc.) is kept."""
    if not configured(cfg):
        return None
    env = {k: v for k, v in base_env.items() if k != "CLAUDE_CODE_OAUTH_TOKEN"}
    env["ANTHROPIC_BASE_URL"] = re_base_url(cfg)
    env["ANTHROPIC_API_KEY"] = api_key()
    env["ANTHROPIC_MODEL"] = str(fcfg(cfg).get("director_model") or "claude-sonnet-4-5")
    return env


def re_base_url(cfg: dict) -> str:
    """Anthropic base (SDK appends /v1/messages): the OpenAI base minus its /v1 suffix."""
    u = base_url(cfg)
    return u[:-3] if u.endswith("/v1") else u


def ping(cfg: dict, opener=None) -> str:
    """Preflight probe: GET /models with the unified key. Raises RuntimeError when configured
    but unreachable/broken (the caller decides whether that deserves an alert)."""
    if not configured(cfg):
        return "skipped (no FREELLMAPI_KEY / unified-key file: fallback off)"
    req = urllib.request.Request(base_url(cfg) + "/models",
                                 headers={"Authorization": f"Bearer {api_key()}"})
    try:
        with (opener or urllib.request.urlopen)(req, timeout=30) as r:
            data = json.loads(r.read())
    except Exception as e:  # noqa: BLE001
        raise RuntimeError(f"FreeLLMAPI unreachable at {base_url(cfg)}: {type(e).__name__}: {e}") from e
    n = len(data.get("data") or [])
    if not n:
        raise RuntimeError(f"FreeLLMAPI at {base_url(cfg)} lists no models")
    return f"ok ({n} models via {base_url(cfg)})"
