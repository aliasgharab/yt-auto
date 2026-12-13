import io
import json
import subprocess

import pytest

from yt_auto import agents, freellm, heal

CFG = {"llm": {"backend": "claude-cli", "model": "sonnet"}}
SCHEMA = {"type": "object", "required": ["title"], "properties": {"title": {"type": "string"}}}


@pytest.fixture
def fl_env(monkeypatch, tmp_path):
    monkeypatch.setenv("FREELLMAPI_URL", "http://fl.test/v1")
    monkeypatch.setenv("FREELLMAPI_KEY", "test-key")
    monkeypatch.setattr(freellm, "LOCAL_KEY_FILE", tmp_path / "nope")
    return monkeypatch


def _resp(payload: dict) -> io.BytesIO:
    return io.BytesIO(json.dumps(payload).encode())


def _completion(text: str) -> dict:
    return {"choices": [{"message": {"content": text}}]}


def test_call_json_success(fl_env):
    seen = {}

    def opener(req, timeout=None):
        seen.update(json.loads(req.data))
        return _resp(_completion('{"title": "Hello"}'))
    out = freellm.call_json("prompt", SCHEMA, CFG, "script", opener=opener)
    assert out == {"title": "Hello"}
    assert seen["model"] == "auto" and seen["response_format"] == {"type": "json_object"}
    assert seen["messages"][1]["content"].startswith("prompt")


def test_call_json_tries_next_model_on_error(fl_env):
    tried = []

    def opener(req, timeout=None):
        model = json.loads(req.data)["model"]
        tried.append(model)
        if model == "auto":
            return _resp({"error": {"message": "all providers down"}})
        return _resp(_completion('{"title": "Second"}'))
    out = freellm.call_json("p", SCHEMA, CFG, "script", opener=opener)
    assert out == {"title": "Second"} and tried == ["auto", "fusion"]


def test_call_json_schema_mismatch_then_none(fl_env):
    def opener(req, timeout=None):
        return _resp(_completion('{"nope": 1}'))   # missing required "title" on every model
    assert freellm.call_json("p", SCHEMA, CFG, "script", opener=opener) is None


def test_unconfigured_is_silent_none(monkeypatch, tmp_path):
    monkeypatch.delenv("FREELLMAPI_KEY", raising=False)
    monkeypatch.setattr(freellm, "LOCAL_KEY_FILE", tmp_path / "missing")
    assert not freellm.configured(CFG)
    assert freellm.call_json("p", SCHEMA, CFG, opener=lambda *a, **k: (_ for _ in ()).throw(AssertionError())) is None
    assert freellm.director_env(CFG, {}) is None
    assert freellm.ping(CFG).startswith("skipped")


def test_local_key_file_resolution(monkeypatch, tmp_path):
    monkeypatch.delenv("FREELLMAPI_KEY", raising=False)
    kf = tmp_path / "unified-key"
    kf.write_text("  local-key\n")
    monkeypatch.setattr(freellm, "LOCAL_KEY_FILE", kf)
    assert freellm.api_key() == "local-key" and freellm.configured(CFG)


def test_ping_ok_and_unreachable(fl_env):
    assert freellm.ping(CFG, opener=lambda req, timeout=None: _resp({"data": [{"id": "auto"}]})) .startswith("ok (1 models")
    with pytest.raises(RuntimeError, match="unreachable"):
        freellm.ping(CFG, opener=lambda req, timeout=None: (_ for _ in ()).throw(OSError("refused")))


def test_director_env(fl_env):
    env = freellm.director_env(CFG, {"PATH": "/bin", "CLAUDE_CODE_OAUTH_TOKEN": "tok", "GH_TOKEN": "x"})
    assert env["ANTHROPIC_BASE_URL"] == "http://fl.test"          # /v1 stripped: SDK appends /v1/messages
    assert env["ANTHROPIC_API_KEY"] == "test-key"
    assert env["ANTHROPIC_MODEL"] == "claude-sonnet-4-5"
    assert "CLAUDE_CODE_OAUTH_TOKEN" not in env and env["PATH"] == "/bin"
    assert freellm.re_base_url(CFG) == "http://fl.test"


def test_claude_fallback_to_freellm(monkeypatch):
    def boom(*a, **k):
        return subprocess.CompletedProcess([], 1, stdout="", stderr="429 usage_limit_reached")
    monkeypatch.setattr(agents.subprocess, "run", boom)
    monkeypatch.setattr(freellm, "call_json", lambda *a, **k: {"title": "from the pool"})
    assert agents._claude("p", CFG, SCHEMA) == {"title": "from the pool"}
    with pytest.raises(RuntimeError, match="claude CLI failed"):   # tool calls (vision) never fall back
        agents._claude("p", CFG, SCHEMA, tools="Read")


def test_film_and_script_claude_fallbacks(monkeypatch):
    """film._claude_json and script._call_claude are separate CLI sites (toon/film/duo scripts):
    both must fall back too, not just agents._claude (missed on 2026-12-13, first CI proof)."""
    from yt_auto import film, script

    def boom(*a, **k):
        return subprocess.CompletedProcess([], 1, stdout="", stderr="429 usage_limit_reached")
    monkeypatch.setattr(film.subprocess, "run", boom)
    monkeypatch.setattr(script.subprocess, "run", boom)
    monkeypatch.setattr(freellm, "call_json", lambda *a, **k: {"title": "pool"})
    assert film._claude_json("p", CFG, SCHEMA) == {"title": "pool"}
    assert script._call_claude("p", CFG, SCHEMA) == {"title": "pool"}


def test_preflight_freellmapi_skipped_when_unconfigured(monkeypatch, tmp_path):
    monkeypatch.delenv("FREELLMAPI_KEY", raising=False)
    monkeypatch.setattr(freellm, "LOCAL_KEY_FILE", tmp_path / "missing")
    res = heal.preflight(CFG, {"freellmapi": heal._check_freellmapi}, sleep=lambda s: None)
    assert res["freellmapi"][0] is True and res["freellmapi"][1].startswith("skipped")
