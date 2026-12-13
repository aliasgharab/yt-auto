"""Free helper LLM: JSON extraction, schema check, and falling back (None) on any problem."""
import stat

from yt_auto import helper

SCHEMA = {"type": "object", "required": ["ideas"], "properties": {"ideas": {"type": "array", "items": {
    "type": "object", "required": ["title"], "properties": {"title": {"type": "string", "maxLength": 20}}}}}}
CFG = {"llm": {"helper": {"tasks": ["research"]}}}


def test_extract_json_tolerates_chatter_and_fences():
    assert helper.extract_json('Sure!\n```json\n{"a": {"b": 1}}\n```\nDone') == {"a": {"b": 1}}
    assert helper.extract_json("no json here") is None


def test_valid_schema_subset():
    assert helper.valid({"ideas": [{"title": "x"}]}, SCHEMA)
    assert not helper.valid({"ideas": [{}]}, SCHEMA)                      # missing required
    assert not helper.valid({"ideas": [{"title": "x" * 30}]}, SCHEMA)     # too long
    assert not helper.valid({"ideas": "x"}, SCHEMA)                       # wrong type
    assert helper.valid({"v": None}, {"properties": {"v": {"type": ["integer", "null"]}}})


def _fake_opencode(tmp_path, monkeypatch, output, rc=0):
    exe = tmp_path / "opencode"
    exe.write_text(f"#!/bin/sh\ncat <<'X'\n{output}\nX\nexit {rc}\n")
    exe.chmod(exe.stat().st_mode | stat.S_IEXEC)
    monkeypatch.setenv("OPENCODE_BIN", str(exe))
    monkeypatch.setenv("YT_HELPER", "1")


def test_call_json_success(tmp_path, monkeypatch):
    _fake_opencode(tmp_path, monkeypatch, '> build · model\n{"ideas": [{"title": "DMA"}]}')
    assert helper.call_json("p", SCHEMA, CFG, "research") == {"ideas": [{"title": "DMA"}]}


def test_call_json_falls_back(tmp_path, monkeypatch):
    _fake_opencode(tmp_path, monkeypatch, '{"ideas": [{"nope": 1}]}')
    assert helper.call_json("p", SCHEMA, CFG, "research") is None           # schema mismatch
    _fake_opencode(tmp_path, monkeypatch, 'rate limited', rc=1)
    assert helper.call_json("p", SCHEMA, CFG, "research") is None           # failure
    assert helper.call_json("p", SCHEMA, CFG, "analyze") is None            # task not enabled
    monkeypatch.setenv("YT_HELPER", "0")
    _fake_opencode(tmp_path, monkeypatch, '{"ideas": []}')
    monkeypatch.setenv("YT_HELPER", "0")
    assert helper.call_json("p", SCHEMA, CFG, "research") is None           # switched off


def test_forced_fallback_bypasses_task_gate(tmp_path, monkeypatch):
    """The usage-limit fallback: any task, no task-list membership needed (YT_HELPER=1)."""
    _fake_opencode(tmp_path, monkeypatch, '{"ideas": [{"title": "DMA"}]}')
    assert helper.call_json("p", SCHEMA, CFG, "writer") is None                      # not a helper task
    assert helper.call_json("p", SCHEMA, CFG, "writer", force=True) == {"ideas": [{"title": "DMA"}]}


def test_forced_fallback_tries_next_model(tmp_path, monkeypatch):
    exe = tmp_path / "opencode"
    exe.write_text("#!/bin/sh\ncase \"$*\" in *bad-model*) echo limited; exit 1;; esac\n"
                   "echo '{\"ideas\": [{\"title\": \"DMA\"}]}'\n")
    exe.chmod(exe.stat().st_mode | stat.S_IEXEC)
    monkeypatch.setenv("OPENCODE_BIN", str(exe))
    monkeypatch.setenv("YT_HELPER", "1")
    cfg = {"llm": {"helper": {"model": "opencode/bad-model", "tasks": []},
                   "fallback": {"models": ["opencode/deepseek-v4.1-flash-free"]}}}
    assert helper.call_json("p", SCHEMA, cfg, "writer", force=True) == {"ideas": [{"title": "DMA"}]}


def test_claude_sites_fall_back_to_opencode(monkeypatch):
    """agents._claude, film._claude_json, script._call_claude: Claude 429 -> forced helper."""
    import subprocess as _sp
    from yt_auto import agents, film, script

    def boom(*a, **k):
        return _sp.CompletedProcess([], 1, stdout="", stderr="429 usage_limit_reached")
    cfg = {"llm": {"backend": "claude-cli", "model": "sonnet", "helper": {"tasks": []}}}
    schema = {"type": "object", "required": ["x"], "properties": {"x": {"type": "string"}}}
    monkeypatch.setattr(agents.subprocess, "run", boom)
    monkeypatch.setattr(film.subprocess, "run", boom)
    monkeypatch.setattr(script.subprocess, "run", boom)
    monkeypatch.setattr(helper, "call_json", lambda *a, **k: {"x": "pool"})
    assert agents._claude("p", cfg, schema) == {"x": "pool"}
    assert film._claude_json("p", cfg, schema) == {"x": "pool"}
    assert script._call_claude("p", cfg, schema) == {"x": "pool"}
    import pytest
    with pytest.raises(RuntimeError, match="claude CLI failed"):   # tool calls never fall back
        agents._claude("p", cfg, schema, tools="Read")
