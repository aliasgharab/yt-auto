import json
import random
from datetime import datetime, timedelta, timezone

from yt_auto import heal, learn, report
from yt_auto import analytics as an

NOW = datetime(2026, 12, 7, 12, 0, tzinfo=timezone.utc)


def pub(i, views, ret=None, fmt="film", picks=None, days=10, **kw):
    r = {"_id": f"r{i}", "Title": f"V{i}", "Status": "Live", "Format": fmt, "Video ID": f"v{i}",
         "Publish At": NOW - timedelta(days=days), "Views 72h": views, "Views": views, **kw}
    if ret is not None:
        r["Avg View %"] = ret
    if picks:
        r["Levers"] = json.dumps({"picks": picks})
    return r


def test_ask_title_without_claude_binary_returns_empty(monkeypatch):
    # publish-task runners install no claude/opencode: retitle starts must skip quietly, not
    # raise FileNotFoundError into a per-row warning on every 30-min sweep.
    from yt_auto import freellm, helper
    monkeypatch.setattr(helper, "call_json", lambda *a, **k: None)
    monkeypatch.setattr(learn.shutil, "which", lambda name: None)
    monkeypatch.setattr(freellm, "call_json", lambda *a, **k: None)   # no pool either: truly nothing left
    assert learn._ask_title({}, {"Title": "T"}, "T", "STYLE") == ""


def test_rewards_are_per_format_and_need_enough_videos():
    rows = [pub(1, 10), pub(2, 20), pub(3, 30), pub(4, 1000, fmt="short")]
    rw = learn.rewards({}, rows)
    assert "r4" not in rw                       # only one short: no comparison yet
    assert rw["r1"] < rw["r2"] < rw["r3"]


def test_rewards_blend_retention_when_known():
    rows = [pub(1, 10, 80), pub(2, 20, 10), pub(3, 30, 40)]
    rw = learn.rewards({}, rows)
    assert rw["r1"] > learn.rewards({"learning": {"retention_weight": 0}}, rows)["r1"]


def test_choose_explores_untried_arms_then_exploits():
    cfg = {"learning": {"levers": {"title_style": {"a": "A", "b": "B"}}}}
    rows = [pub(i, 100 if i % 2 else 1, picks={"title_style": "a" if i % 2 else "b"}) for i in range(1, 9)]
    assert learn.choose(cfg, [], "film", random.Random(1)) in ({"title_style": "a"}, {"title_style": "b"})
    picks = [learn.choose(cfg, rows, "film", random.Random(s))["title_style"] for s in range(40)]
    assert picks.count("a") > picks.count("b")      # "a" earned the views
    assert learn.choose({"learning": {"enabled": False}}, rows, "film") == {}


def test_instructions_are_format_specific_and_overridable():
    cfg = {"learning": {"formats": {"blender": {"levers": {"shot": {"hero": "SHOT: one hero object."}}}}}}
    assert "SHOT: one hero object." in learn.instructions(cfg, "blender", {"shot": "hero"})
    assert "TITLE STYLE" in learn.instructions({}, "film", {"title_style": "curiosity"})
    assert learn.instructions({}, "film", {"title_style": "nope"}) == ""


class FakeYT:
    def __init__(self):
        self.updates = []

    def update_snippet(self, vid, title=None, **kw):
        self.updates.append((vid, title))


def test_retitle_starts_on_weak_videos_then_reverts_when_it_hurts(fake_notion):
    nc = fake_notion([pub(1, 5, picks={"title_style": "explained"}, days=6), pub(2, 50), pub(3, 80)])
    yt = FakeYT()
    out = learn.tick({}, nc, yt, now=NOW, ask=lambda c, r, cur, style: "A Better Title", rng=random.Random(0))
    assert out["started"] == 1 and yt.updates == [("v1", "A Better Title")]
    rt = json.loads(nc.rows[0]["Levers"])["retitle"]
    assert rt["from"] == "V1" and rt["style"] != "explained"
    nc.rows[0]["Views"] = 5   # no new views at all after the change
    out = learn.tick({}, nc, yt, now=NOW + timedelta(days=6), ask=lambda *a: "x")
    assert out["evaluated"] == 1 and out["reverted"] == 1 and yt.updates[-1] == ("v1", "V1")
    assert json.loads(nc.rows[0]["Levers"])["retitle"]["kept"] is False


def test_diagnose_kinds():
    import subprocess
    assert heal.diagnose(subprocess.TimeoutExpired(["x"], 5)) == "timeout"
    assert heal.diagnose(ValueError("bad")) == "bug"
    assert heal.diagnose(ConnectionResetError("connection reset")) == "transient"
    assert heal.diagnose(qa_notes="[fail] frame_04.jpg @ 12s: value runs off the right edge") == "visual"
    assert heal.diagnose(qa_notes="[fail] audio peak 0.5 dBFS (clipping risk)") == "audio"
    assert heal.diagnose(qa_notes="[warn] x\n[fail] script: wrong name") == "script"
    assert heal.fail_lines("[warn] a\n[fail] frame_1: b\n[fail] audio peak", "visual") == "[fail] frame_1: b"


def test_followup_keeps_the_winners_format():
    film = {"Title": "F", "Format": "film", "Verdict": "winner"}
    assert an.followup_row(film, [])["Format"] == "film"
    cut = {"Title": "S", "Format": "short", "Source": "film-cut", "Series": "F"}
    assert an.followup_row(cut, [], default_format="film")["Format"] == "film"


def test_scoreboard_median_per_format():
    rows = [pub(1, 10), pub(2, 30), pub(3, 500, fmt="short", Source="film-cut")]
    board = an.scoreboard(rows)
    assert "film (last 2): 20" in board and "short (cut from films) (last 1): 500" in board


def test_weekly_report(fake_notion):
    rows = [pub(1, 62, 58, days=3), pub(2, 10, days=20), {"Title": "x", "Status": "Failed"},
            {"Title": "y", "Status": "Idea"}]

    class YT:
        def channel_report(self, start, end):
            return {"subs": 12, "subs_net": 3, "total_views": 500, "views": 120, "watch_min": 54, "avg_view_pct": 41.2}
    title, body = report.build({"default_format": "film"}, fake_notion(rows), YT(), now=NOW)
    assert title == "Weekly: 120 views, +3 subs, 1 published"
    assert "YouTube: 1 published, 120 views, 54 min watched, 41% viewed, 12 subs (+3)" in body
    assert "Best (28 d): V1 - 62 views, 58% viewed" in body
    assert "1 still being fixed, 1 ideas queued" in body
    title, body = report.build({}, fake_notion(rows), None, now=NOW)   # no YouTube: Notion numbers
    assert "YouTube: 1 published, 62 views" in body


def test_send_weekly_is_the_push(fake_notion, no_push):
    report.send_weekly({}, fake_notion([]), None)
    assert len(no_push) == 1 and no_push[0][0][0].startswith("Weekly:")


def test_weekly_report_shows_format_trial_progress(fake_notion):
    rows = [pub(i, 10 * i, days=i + 1) for i in range(1, 4)]
    _, body = report.build({"default_format": "film"}, fake_notion(rows), None, now=NOW)
    assert "Format trial: 3/25 film videos published (judge it at 25)" in body
    _, body = report.build({"default_format": "film", "report": {"trial_videos": 3}}, fake_notion(rows), None, now=NOW)
    assert "Format film: 3 published, last 3: median 72 h views 20" in body


def test_rewards_mix_the_platforms_by_weight():
    cfg = {"learning": {"platform_weights": {"youtube": 0.5, "tiktok": 0.5, "instagram": 0}}}

    def tt(v):
        return {"Crosspost": json.dumps({"p": {"tiktok": {"status": "published", "v72": v}}})}
    rows = [pub(1, 10, **tt(900)), pub(2, 20, **tt(100)), pub(3, 30, **tt(500))]
    assert learn.rewards(cfg, rows) == {"r1": 0.5, "r2": 0.333, "r3": 0.667}
    assert learn.rewards({}, rows) == {"r1": 0.167, "r2": 0.5, "r3": 0.833}    # default: YouTube only
    tiktok_only = {**pub(4, 0, **tt(300)), "Views 72h": None, "Views": None}
    assert "r4" in learn.rewards(cfg, rows + [tiktok_only])                     # scored on what it has
