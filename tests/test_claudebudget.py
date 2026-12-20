import json
import time

import pytest

from yt_auto import claudebudget, pipeline

CFG = {"_root": None, "llm": {"budget": {"enabled": True, "weekly_tokens": 12_000_000},
                              "helper": {"tasks": []}},
       "publish": {"timezone": "America/Toronto", "slots": ["17:00"], "min_lead_hours": 1,
                   "auto_approve": True, "videos_per_night": 1},
       "heal": {"budget_min": 240}}


@pytest.fixture(autouse=True)
def _cfg(tmp_path):
    CFG["_root"] = tmp_path
    claudebudget.reset()
    (tmp_path / "budget").mkdir(exist_ok=True)
    yield
    claudebudget.reset()


def _seed(tokens, age_s=3600):
    p = CFG["_root"] / "budget" / "usage.json"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps({"entries": [{"ts": time.time() - age_s, "tokens": tokens}]}))


def test_meter_and_rolling_window():
    claudebudget.add({"usage": {"input_tokens": 100, "output_tokens": 50, "cache_creation_input_tokens": 10,
                                "cache_read_input_tokens": 99999}})   # cache_read not counted
    claudebudget.add(None)
    claudebudget.add({"usage": {"input_tokens": "x"}})                 # malformed: ignored, never raises
    assert claudebudget.session_tokens() == 160
    _seed(1000, age_s=3 * 86400)
    _seed(500, age_s=9 * 86400)                                        # outside the 7d window (overwrites file: reseeded below)
    entries = [{"ts": time.time() - 3 * 86400, "tokens": 1000}, {"ts": time.time() - 9 * 86400, "tokens": 500}]
    assert claudebudget.rolling_tokens(entries) == 1000


def test_state_thresholds():
    assert claudebudget.state(CFG)[0] == "ok"
    _seed(9_000_000)                                                   # 75% of cap
    assert claudebudget.state(CFG)[0] == "throttle"
    _seed(12_500_000)
    assert claudebudget.state(CFG)[0] == "exhausted"
    CFG_off = {**CFG, "llm": {"budget": {"enabled": False, "weekly_tokens": 1}}}
    assert claudebudget.state(CFG_off)[0] == "off"


def test_flush_persists_and_resets():
    claudebudget.add({"usage": {"input_tokens": 7000, "output_tokens": 3000}})
    assert claudebudget.flush(CFG) == 10000
    entries = claudebudget.load_entries(CFG)
    assert entries and entries[-1]["tokens"] == 10000
    assert claudebudget.session_tokens() == 0                          # reset by flush
    assert claudebudget.flush(CFG) == 0                                # nothing new: no-op


def test_nightly_gate_exhausted_skips_builds(cfg, fake_notion, monkeypatch):
    from yt_auto import claudebudget as cb
    cfg = {**cfg, "default_format": "toon",
           "llm": {"budget": {"enabled": True, "weekly_tokens": 1000}, "helper": {"tasks": []}}}
    seed_root = cfg["_root"]
    (seed_root / "budget").mkdir(parents=True, exist_ok=True)
    (seed_root / "budget" / "usage.json").write_text(
        json.dumps({"entries": [{"ts": time.time(), "tokens": 5000}]}))
    nc = fake_notion([{"Title": "Idea1", "Status": "Idea", "Format": "toon"}])
    published = []
    monkeypatch.setattr(pipeline, "publish", lambda c, n: published.append(1) or {})
    assert pipeline.nightly(cfg, nc) == []
    assert published == [1]                                            # publish still runs; builds/heal skipped
    assert nc.rows[0]["Status"] == "Idea"


def test_nightly_throttle_alerts_at_85_percent(cfg, fake_notion, monkeypatch, no_push):
    # Early warning (owner, 2026-12-20): at >=85% of the weekly cap the nightly phone-alerts instead of
    # only discovering exhaustion when builds stop.
    cfg = {**cfg, "default_format": "toon", "publish": {**cfg["publish"], "build_days": []},
           "llm": {"budget": {"enabled": True, "weekly_tokens": 1000}, "helper": {"tasks": []}}}
    (cfg["_root"] / "budget").mkdir(parents=True, exist_ok=True)
    (cfg["_root"] / "budget" / "usage.json").write_text(
        json.dumps({"entries": [{"ts": time.time(), "tokens": 900}]}))
    nc = fake_notion([{"Title": "Idea1", "Status": "Idea", "Format": "toon"}])
    monkeypatch.setattr(pipeline, "publish", lambda c, n: {})
    pipeline.nightly(cfg, nc)   # not a build day: budget gate runs, then heal+publish only
    assert any("Claude budget" in a[0] for a, _k in no_push)
