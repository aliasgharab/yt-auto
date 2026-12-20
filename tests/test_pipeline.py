import json
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

from yt_auto import pipeline
from yt_auto.pipeline import next_slot

TZ = ZoneInfo("America/Toronto")
SLOTS = ["12:00", "19:00"]


def at(*a):
    return datetime(*a, tzinfo=TZ)


# ---------------- slot scheduling

def test_next_slot_same_day():
    assert next_slot(at(2026, 11, 19, 9, 0), SLOTS, TZ, []) == at(2026, 11, 19, 12, 0)


def test_next_slot_needs_one_hour_lead():
    assert next_slot(at(2026, 11, 19, 11, 30), SLOTS, TZ, []) == at(2026, 11, 19, 19, 0)
    assert next_slot(at(2026, 11, 19, 18, 1), SLOTS, TZ, []) == at(2026, 11, 20, 12, 0)


def test_next_slot_skips_taken_any_tz():
    taken = [at(2026, 11, 19, 12, 0).astimezone(ZoneInfo("UTC")), at(2026, 11, 19, 19, 0)]
    assert next_slot(at(2026, 11, 19, 9, 0), SLOTS, TZ, taken) == at(2026, 11, 20, 12, 0)


def test_next_slot_dst_and_utc_now():
    # DST ends 2026-11-01 in Toronto; a UTC "now" must still produce local 12:00
    s = next_slot(datetime(2026, 11, 1, 2, 0, tzinfo=ZoneInfo("UTC")), SLOTS, "America/Toronto", [])
    assert s == at(2026, 11, 1, 12, 0) and s.utcoffset().total_seconds() == -5 * 3600


# ---------------- publish transitions

def make_job(cfg, name):
    job = cfg["_root"] / "out" / name
    job.mkdir(parents=True)
    (job / "video.mp4").write_bytes(b"x")
    return f"out/{name}"


@pytest.fixture
def youtube(fake_module):
    uploads = []

    schedules = []

    def upload(job, publish_at=None):
        uploads.append((job, publish_at))
        return f"vid{len(uploads)}"

    def schedule(video_id, publish_at, now=None):
        schedules.append((video_id, publish_at))
        return {"privacyStatus": "private" if publish_at else "public"}

    m = fake_module("youtube", is_configured=lambda: True, upload=upload, uploads=uploads,
                    schedule=schedule, schedules=schedules, keep_private=lambda vid: None)
    return m


def test_publish_schedules_rejects_and_goes_live(cfg, fake_notion, youtube):
    now = at(2026, 11, 19, 9, 0)
    nc = fake_notion([
        {"Title": "A", "Status": "Needs Approval", "Approve": True, "Job": make_job(cfg, "a"), "Format": "short"},
        {"Title": "B", "Status": "Needs Approval", "Approve": True, "Job": make_job(cfg, "b"), "Format": "short"},
        {"Title": "C", "Status": "Needs Approval", "Reject": True, "Feedback": "too slow"},
        {"Title": "D", "Status": "Needs Approval"},
        {"Title": "E", "Status": "Scheduled", "Publish At": at(2026, 11, 19, 8, 0)},
        {"Title": "F", "Status": "Scheduled", "Publish At": at(2026, 11, 19, 19, 0)},
    ])
    s = pipeline.publish(cfg, nc, now=now)
    by = {r["Title"]: r for r in nc.rows}
    assert s == {"rejected": 1, "scheduled": 2, "live": 1, "waiting": 0, "errors": 0}
    assert by["A"]["Status"] == "Scheduled" and by["A"]["Publish At"] == at(2026, 11, 19, 12, 0)
    # 19:00 today is taken by F -> B goes to tomorrow noon
    assert by["B"]["Publish At"] == at(2026, 11, 20, 12, 0)
    assert by["A"]["Video ID"] == "vid1" and by["A"]["YouTube URL"] == "https://youtube.com/shorts/vid1"
    assert youtube.uploads[0][0] == cfg["_root"] / "out/a"
    assert by["C"]["Status"] == "Rejected" and by["C"]["Feedback"] == "too slow"
    assert by["D"]["Status"] == "Needs Approval"
    assert by["E"]["Status"] == "Live" and by["F"]["Status"] == "Scheduled"


def test_publish_without_youtube_leaves_approved(cfg, fake_notion, fake_module):
    fake_module("youtube", is_configured=lambda: False)
    nc = fake_notion([{"Title": "A", "Status": "Needs Approval", "Approve": True, "Job": "out/a"}])
    s = pipeline.publish(cfg, nc, now=at(2026, 11, 19, 9, 0))
    assert s["waiting"] == 1 and nc.rows[0]["Status"] == "Needs Approval"
    assert not [x for x in nc.log if x[0] == "update"]


def test_publish_missing_module_is_graceful(cfg, fake_notion, monkeypatch):
    import sys
    monkeypatch.setitem(sys.modules, "yt_auto.youtube", None)  # forces ImportError
    nc = fake_notion([{"Title": "A", "Status": "Needs Approval", "Approve": True, "Job": "out/a"}])
    assert pipeline.publish(cfg, nc)["waiting"] == 1


def test_publish_upload_error_keeps_row(cfg, fake_notion, fake_module, no_push):
    def boom(job, at_):
        raise RuntimeError("quota")
    fake_module("youtube", is_configured=lambda: True, upload=boom)
    nc = fake_notion([{"Title": "A", "Status": "Needs Approval", "Approve": True, "Job": make_job(cfg, "a")}])
    s = pipeline.publish(cfg, nc, now=at(2026, 11, 19, 9, 0))
    assert s["errors"] == 1 and nc.rows[0]["Status"] == "Needs Approval" and not no_push
    assert "pub:1" in nc.rows[0]["Alerts"]   # counted on the row, not retried silently forever


def test_publish_not_found_hands_row_to_heal(cfg, fake_notion, fake_module):
    def boom(vid, at_):
        raise RuntimeError(f"video {vid} not found on the channel (deleted?)")
    fake_module("youtube", is_configured=lambda: True, schedule=boom)
    nc = fake_notion([{"Title": "A", "Status": "Needs Approval", "Approve": True, "Video ID": "vid9",
                       "Format": "toon", "Job": "out/a"}])
    s = pipeline.publish(cfg, nc, now=at(2026, 11, 19, 9, 0))
    assert s["errors"] == 1 and nc.rows[0]["Status"] == "Failed" and "err:publish" in nc.rows[0]["Alerts"]


def test_publish_restores_missing_video_from_release(cfg, fake_notion, youtube, monkeypatch):
    import subprocess
    from pathlib import Path as _P

    def fake_run(cmd, **kw):
        assert cmd[:3] == ["gh", "release", "download"] and cmd[3] == "toon-x"
        (_P(cmd[cmd.index("-D") + 1]) / "video.mp4").write_bytes(b"v")
        return subprocess.CompletedProcess(cmd, 0)
    monkeypatch.setattr(subprocess, "run", fake_run)   # the publish runner has no local render: release rescue
    job = cfg["_root"] / "out" / "20261119-x-toon"
    job.mkdir(parents=True)
    nc = fake_notion([{"Title": "A", "Status": "Needs Approval", "Approve": True, "Format": "toon",
                       "Job": "out/20261119-x-toon"}])
    s = pipeline.publish(cfg, nc, now=at(2026, 11, 19, 9, 0))
    assert s["errors"] == 0 and nc.rows[0]["Status"] == "Scheduled"
    assert youtube.uploads[0][0] == job


def test_preview_upload_failure_raises_on_ci(cfg, monkeypatch):
    job = cfg["_root"] / "out" / "j"
    job.mkdir(parents=True)
    (job / "video.mp4").write_bytes(b"x")

    class _YT:
        def upload(self, j):
            raise RuntimeError("503 backendError")
    monkeypatch.setattr(pipeline, "_youtube_ready", lambda: _YT())
    monkeypatch.setattr(pipeline, "ci_run_url", lambda: "https://github.com/x/yt-auto/actions/runs/1")
    with pytest.raises(RuntimeError, match="preview upload failed on CI"):
        pipeline.preview(cfg, job)


def test_last_kind_latest_tag_wins():
    assert pipeline._last_kind({"Alerts": "err:timeout, heal:2, qa:visual"}) == "visual"
    assert pipeline._last_kind({"Alerts": "qa:visual, err:timeout"}) == "timeout"


def test_healable_blank_format_uses_default():
    assert pipeline._healable({"default_format": "toon"}, {"Format": None})
    assert not pipeline._healable({"default_format": "toon"}, {"Format": "short"})


def test_sweep_orphans_fails_only_yesterdays(cfg, fake_notion):
    nc = fake_notion([
        {"Title": "old", "Status": "Scripted", "Job": "out/20261211-old-toon"},
        {"Title": "today", "Status": "Rendered", "Job": "out/20261212-today-toon"},
        {"Title": "nodate", "Status": "Scripted", "Job": "out/manual"},
    ])
    assert pipeline._sweep_orphans(cfg, nc, now=at(2026, 12, 12, 20, 0)) == 1
    by = {r["Title"]: r for r in nc.rows}
    assert by["old"]["Status"] == "Failed" and "err:timeout" in by["old"]["Alerts"]
    assert by["today"]["Status"] == "Rendered" and by["nodate"]["Status"] == "Scripted"


def test_sweep_orphans_same_day_but_stale(cfg, fake_notion):
    nc = fake_notion([
        {"Title": "stale", "Status": "Scripted", "Job": "out/20261212-stale-toon",
         "_created": "2026-12-12T15:00:00-05:00"},   # 5 h before the sweep's "now": same-day kill
        {"Title": "fresh", "Status": "Scripted", "Job": "out/20261212-fresh-toon",
         "_created": "2026-12-12T19:30:00-05:00"},   # 30 min old: a manual local build in progress
    ])
    assert pipeline._sweep_orphans(cfg, nc, now=at(2026, 12, 12, 20, 0)) == 1
    by = {r["Title"]: r for r in nc.rows}
    assert by["stale"]["Status"] == "Failed" and by["fresh"]["Status"] == "Scripted"


def test_close_legacy_failed(cfg, fake_notion):
    cfg = {**cfg, "default_format": "toon"}
    nc = fake_notion([
        {"Title": "duo", "Status": "Failed", "Format": "short"},
        {"Title": "oldfilm", "Status": "Failed", "Format": "film"},
        {"Title": "toonrow", "Status": "Failed", "Format": "toon"},
        {"Title": "cut", "Status": "Failed", "Format": "short", "Source": "film-cut"},
        {"Title": "blank", "Status": "Failed"},
    ])
    assert pipeline._close_legacy_failed(cfg, nc) == 3   # film-cut Shorts are legacy too (toon-only channel)
    by = {r["Title"]: r for r in nc.rows}
    assert by["duo"]["Status"] == "Rejected" and by["oldfilm"]["Status"] == "Rejected"
    assert by["toonrow"]["Status"] == "Failed" and by["cut"]["Status"] == "Rejected"
    assert by["blank"]["Status"] == "Failed"   # blank Format = the live default: healable, kept


# ---------------- nightly

def fake_build(cfg, topic, job, guidance="", feedback=None, on_script=None, past=None, **kw):
    fake_build.calls.append({"topic": topic, "guidance": guidance, "feedback": feedback})
    job = cfg["_root"] / "out" / f"job{len(fake_build.calls)}"
    job.mkdir(parents=True)
    on_script({"title": f"Title {len(fake_build.calls)}"}, job)
    (job / "video.mp4").write_bytes(b"x")
    (job / "metadata.json").write_text(json.dumps({"title": f"Title {len(fake_build.calls)}",
                                                   "duration_s": 28.4}))
    return job


def test_nightly_flow(cfg, fake_notion, fake_module, no_push):
    fake_build.calls = []
    verdicts = iter(["pass", "fail"])
    fake_module("agents", qa_review=lambda c, j: {"verdict": next(verdicts), "notes": "ok"})
    fake_module("youtube", is_configured=lambda: False)
    nc = fake_notion([{"Title": "Why watchdogs?", "Topic": "watchdog timers", "Status": "Idea"},
                      {"Title": "old", "Status": "Rejected", "Feedback": "too fast"}])
    nc.page = "# What Works\n- hooks"
    res = pipeline.nightly(cfg, nc, count=2, build=fake_build)
    assert [r["Status"] for r in res] == ["Needs Approval", "Failed"]
    assert fake_build.calls[0]["topic"] == "watchdog timers"
    assert fake_build.calls[1]["topic"] is None          # auto row: writer picks topic
    assert fake_build.calls[0]["guidance"].startswith("# What Works")
    assert fake_build.calls[0]["feedback"] == ["old: too fast"]
    a, b = nc.rows[0], nc.rows[2]
    assert b["Source"] == "auto" and b["Title"] == "Title 2"
    assert a["Job"] == "out/job1" and a["Duration (s)"] == 28.4 and a["QA"] == "pass"
    assert a["Approve"] is False
    statuses = [v.get("Status") for op, rid, v in nc.log if op == "update" and rid == a["_id"] and "Status" in v]
    assert statuses == ["Scripted", "Rendered", "Needs Approval"]
    assert no_push == []   # only the weekly report pushes
    assert "qa:" in nc.rows[2]["Alerts"]   # the failed one is tagged for the heal pass


def test_nightly_auto_approve_and_exception(cfg, fake_notion, fake_module, youtube):
    cfg["publish"]["auto_approve"] = True
    fake_build.calls = []
    fake_module("agents", qa_review=lambda c, j: {"verdict": "pass", "notes": ""})

    def flaky(cfg_, topic, job, **kw):
        if topic == "bad":
            raise RuntimeError("tts crashed")
        return fake_build(cfg_, topic, job, **kw)
    nc = fake_notion([{"Title": "good", "Status": "Idea"}, {"Title": "bad", "Status": "Idea"}])
    pipeline.nightly(cfg, nc, count=2, build=flaky)
    good, bad = nc.rows
    assert good["Status"] == "Scheduled" and good["Approve"] is True and good["Video ID"] == "vid1"
    assert bad["Status"] == "Failed" and "tts crashed" in bad["QA Notes"]


def test_nightly_builds_new_before_healing(cfg, fake_notion, fake_module):
    # Heal-first let one poison row's repair loop eat whole nights (2026-12-17..19): the new build goes
    # first now, the heal takes the leftover time.
    cfg["default_format"] = "toon"
    fake_build.calls = []
    fake_module("toon", build_toon=fake_build, repair_toon=lambda c, job, notes: job)
    fake_module("agents", qa_review=lambda c, j: {"verdict": "pass", "notes": ""})
    fake_module("youtube", is_configured=lambda: False)
    nc = fake_notion([{"Title": "heal me", "Topic": "heal topic", "Status": "Failed", "Format": "toon"},
                      {"Title": "fresh", "Topic": "new topic", "Status": "Idea", "Format": "toon"}])
    res = pipeline.nightly(cfg, nc, count=1)   # build=None: real builder lookup, heal included
    assert [c["topic"] for c in fake_build.calls] == ["new topic", "heal topic"]
    assert [r["Status"] for r in res] == ["Needs Approval", "Needs Approval"]


def test_research_dedupes(cfg, fake_notion, fake_module):
    fake_module("agents", research_ideas=lambda c, titles, n: [
        {"title": "Why Watchdogs?", "topic": "x", "notes": ""},       # dup of existing (case/punct)
        {"title": "What is DMA", "topic": "dma", "notes": "n"},
        {"title": "what is dma!", "topic": "dma", "notes": ""}])       # dup within batch
    nc = fake_notion([{"Title": "why watchdogs", "Status": "Live"}])
    assert pipeline.research(cfg, nc, 3) == 1
    assert nc.rows[-1]["Source"] == "researcher" and nc.rows[-1]["Status"] == "Idea"


def test_stats_and_analyze(cfg, fake_notion, fake_module):
    from datetime import timedelta, timezone

    from yt_auto import analytics
    fake_module("youtube", is_configured=lambda: True,
                fetch_live=lambda ids: {"v1": {"found": True, "views": 100, "likes": 5, "comments": 2,
                                               "privacy": "public", "upload_status": "processed"}},
                fetch_deep=lambda ids: {"v1": {"views": 100, "avg_view_pct": 80.5, "avg_view_s": 22.1,
                                               "engaged_views": 90, "shares": 1, "subs_gained": 0}})
    seen = {}

    def analyze(c, rows, cur, signals=""):
        seen.update(rows=rows, cur=cur, signals=signals)
        return "# What Works\n- short hooks"
    fake_module("agents", analyze=analyze)
    pub = datetime.now(timezone.utc) - timedelta(days=5)
    nc = fake_notion([{"Title": "A", "Status": "Live", "Video ID": "v1", "Publish At": pub},
                      {"Title": "B", "Status": "Needs Approval"}])
    res = pipeline.stats(cfg, nc)
    assert res["ran"] is True and res["checkpoints"] == 1 and res["deep"] == 1
    assert nc.rows[0]["Views"] == 100 and nc.rows[0]["Avg View %"] == 80.5 and nc.rows[0]["Stats Updated"]
    assert pipeline.analyze(cfg, nc) is True
    assert nc.page.startswith("# What Works") and seen["rows"][0]["Views"] == 100
    assert nc.page.rstrip().split("\n")[-1] != "" and analytics.BOARD_HEADING in nc.page
    assert nc.page.index("short hooks") < nc.page.index(analytics.BOARD_HEADING)
    assert analytics.BOARD_HEADING in seen["signals"]
    assert isinstance(seen["rows"][0]["Stats Updated"], str)


def test_lock_prevents_overlap(cfg):
    with pipeline.pipeline_lock(cfg):
        with pytest.raises(pipeline.Locked):
            with pipeline.pipeline_lock(cfg):
                pass


# ---------------- self-healing produce / nightly status / requeue

def _idea(fake_notion, **kw):
    nc = fake_notion([{"Title": "t", "Topic": "x", "Status": "Idea", **kw}])
    return nc, nc.rows[0]


def test_produce_transient_goes_back_to_idea(cfg, fake_notion, monkeypatch):
    monkeypatch.delenv("GITHUB_RUN_ID", raising=False)
    nc, row = _idea(fake_notion)
    calls = []

    def build(cfg_, topic, job, **kw):
        calls.append(1)
        raise TimeoutError("read timed out")
    res = pipeline.produce(cfg, nc, row, "", [], build=build, sleep=lambda s: None)
    assert res["_error"] == "transient" and len(calls) == 2    # default build_tries = 2
    assert nc.rows[0]["Status"] == "Idea" and "requeue:1" in nc.rows[0]["Alerts"]


def test_produce_transient_requeues_are_capped_and_never_call_the_doctor(cfg, fake_notion, monkeypatch):
    # past heal.max_requeues a transient row goes to the heal pass (Failed, err:timeout: resumable, bounded by
    # heal.max_nights) instead of looping Idea -> new script -> new voice forever (2026-12-13..16)
    monkeypatch.setenv("GITHUB_RUN_ID", "77")
    nc, row = _idea(fake_notion, Alerts="requeue:9")
    res = pipeline.produce(cfg, nc, row, "", [], build=lambda *a, **k: (_ for _ in ()).throw(TimeoutError("t")),
                           sleep=lambda s: None)
    assert res["_error"] == "timeout" and nc.rows[0]["Status"] == "Failed"
    assert "requeue:10" in nc.rows[0]["Alerts"] and "err:timeout" in nc.rows[0]["Alerts"]
    assert "run:77" not in nc.rows[0]["Alerts"]


def test_produce_transient_with_a_script_resumes_via_the_heal_pass(cfg, fake_notion, tmp_path):
    nc, row = _idea(fake_notion)
    job = tmp_path / "job"
    job.mkdir()

    def build(cfg_, topic, j, *, on_script=None, **kw):
        on_script({"title": "T", "lines": [{"text": "hi"}]}, job)
        raise TimeoutError("read timed out")
    res = pipeline.produce(cfg, nc, row, "", [], build=build, sleep=lambda s: None)
    assert res["_error"] == "timeout" and nc.rows[0]["Status"] == "Failed" and nc.rows[0]["Job"]


def test_produce_timeout_is_resumable_not_a_bug(cfg, fake_notion, monkeypatch):
    import subprocess
    monkeypatch.setenv("GITHUB_RUN_ID", "77")
    nc, row = _idea(fake_notion)
    res = pipeline.produce(cfg, nc, row, "", [], sleep=lambda s: None, build=lambda *a, **k: (_ for _ in ()).throw(
        subprocess.TimeoutExpired(["npx", "remotion", "render"], 14400)))
    assert res["_error"] == "timeout" and nc.rows[0]["Status"] == "Failed"
    assert "err:timeout" in nc.rows[0]["Alerts"] and "run:" not in nc.rows[0]["Alerts"]
    # nothing finished tonight: the run is red (no longer a silent green), but it is not tagged as a bug
    assert "nothing was built" in pipeline.nightly_status([res])


def test_produce_bug_goes_failed(cfg, fake_notion, monkeypatch):
    monkeypatch.delenv("GITHUB_RUN_ID", raising=False)
    nc, row = _idea(fake_notion)
    calls = []

    def build(cfg_, topic, job, **kw):
        calls.append(1)
        raise ValueError("bad script")
    res = pipeline.produce(cfg, nc, row, "", [], build=build, sleep=lambda s: None)
    assert res["_error"] == "bug" and len(calls) == 1
    assert nc.rows[0]["Status"] == "Failed" and "bad script" in nc.rows[0]["QA Notes"]


def test_nightly_status():
    bug = {"Title": "a", "Status": "Failed", "_error": "bug"}
    tr = {"Title": "b", "Status": "Idea", "_error": "transient"}
    ok = {"Title": "c", "Status": "Needs Approval"}
    assert pipeline.nightly_status([]) is None
    assert "failed with an error" in pipeline.nightly_status([ok, bug])
    # nothing finished at all: red, so a stuck pipeline is never a silent green run again (2026-12-16)
    assert "nothing was built" in pipeline.nightly_status([tr, dict(tr)])
    assert pipeline.nightly_status([ok, tr]) is None        # something was made: transient ones heal themselves


def test_heal_pass_gives_up_after_max_nights(cfg, fake_notion):
    nc = fake_notion([{"Title": "stuck", "Status": "Failed", "Format": "toon", "Alerts": "heal:4",
                       "QA Notes": "[fail] x"}])
    cfg.setdefault("heal", {})["max_nights"] = 4
    out = pipeline.heal_pass(cfg, nc, "", [])
    assert out == [] and nc.rows[-1]["Status"] == "Rejected" and "Gave up after 4" in nc.rows[-1]["QA Notes"]


def test_nightly_prefers_followups(cfg, fake_notion, fake_module):
    fake_build.calls = []
    fake_module("agents", qa_review=lambda c, j: {"verdict": "pass", "notes": ""})
    fake_module("youtube", is_configured=lambda: False)
    nc = fake_notion([{"Title": "plain", "Topic": "plain topic", "Status": "Idea", "Source": "researcher"},
                      {"Title": "fu", "Topic": "follow topic", "Status": "Idea", "Source": "follow-up"}])
    pipeline.nightly(cfg, nc, count=1, build=fake_build)
    assert [c["topic"] for c in fake_build.calls] == ["follow topic"]
    assert nc.rows[0]["Status"] == "Idea"


def test_requeue_only_tagged_rows(cfg, fake_notion):
    nc = fake_notion([{"Title": "a", "Status": "Failed", "Alerts": "run:123"},
                      {"Title": "b", "Status": "Failed", "Alerts": "run:999"},
                      {"Title": "c", "Status": "Failed"}])
    assert pipeline.requeue(cfg, nc, "123") == 1
    assert [r["Status"] for r in nc.rows] == ["Idea", "Failed", "Failed"]
    assert pipeline.requeue(cfg, nc) == 2
    assert all(r["Status"] == "Idea" for r in nc.rows)


# ---------------- similarity guard in the script writer

def _sc(title, text):
    return {"title": title, "lines": [{"speaker": "A", "text": text}]}


def test_write_unique_script_regenerates(cfg):
    from yt_auto import write_unique_script
    recent = [{"title": "Why watchdogs reset chips", "text": "a watchdog timer resets the chip when it hangs"}]
    seen_fb = []
    drafts = iter([_sc("Why watchdogs reset chips", "a watchdog timer resets the chip when it hangs"),
                   _sc("How rainbows form", "light bends inside raindrops and splits into colors")])

    def write(c, topic, past, guidance, fb):
        seen_fb.append(list(fb))
        return next(drafts)
    sc = write_unique_script(cfg, "t", [], recent=recent, write=write)
    assert sc["title"] == "How rainbows form" and sc["similarity_tries"] == 2
    assert not seen_fb[0] and "POLICY GUARD" in seen_fb[1][-1]


def test_write_unique_script_gives_up_after_three(cfg):
    from yt_auto import write_unique_script
    recent = [{"title": "Same", "text": "same words here again"}]
    calls = []

    def write(c, topic, past, guidance, fb):
        calls.append(1)
        return _sc("Same", "same words here again")
    with pytest.raises(RuntimeError, match="policy guard"):
        write_unique_script(cfg, "t", [], recent=recent, write=write)
    assert len(calls) == 3


def test_auto_approve_publishes_warn_but_not_fail(cfg, fake_notion, fake_module, youtube):
    cfg["publish"]["auto_approve"] = True
    fake_build.calls = []
    verdicts = iter(["warn", "fail"])
    fake_module("agents", qa_review=lambda c, j: {"verdict": next(verdicts), "notes": ""})
    nc = fake_notion([{"Title": "a", "Status": "Idea"}, {"Title": "b", "Status": "Idea"}])
    pipeline.nightly(cfg, nc, count=2, build=fake_build)
    warn, fail = nc.rows
    assert warn["Approve"] is True and warn["Status"] == "Scheduled"
    assert not fail.get("Approve") and fail["Status"] == "Failed"


# ---------------- self-healing: QA fail -> repair -> publish; heal pass; publish fixes

def _qa_seq(fake_module, *verdicts, notes="[fail] frame_03.jpg @ 4.0s: label clipped by the left edge"):
    it = iter(verdicts)
    seen = []

    def qa_review(c, j, force=False):
        seen.append(force)
        v = next(it)
        return {"verdict": v, "notes": notes if v == "fail" else "ok"}
    fake_module("agents", qa_review=qa_review)
    return seen


def test_finish_repairs_a_qa_fail_in_the_same_night(cfg, fake_notion, fake_module, monkeypatch):
    fake_build.calls = []
    seen = _qa_seq(fake_module, "fail", "pass")
    fake_module("youtube", is_configured=lambda: False)
    repaired = []
    monkeypatch.setattr(pipeline, "repairer_for", lambda fmt, src=None: lambda c, job, notes: repaired.append(notes) or job)
    nc, row = _idea(fake_notion, Format="film")
    res = pipeline.produce(cfg, nc, row, "", [], build=fake_build, sleep=lambda s: None)
    assert res["Status"] == "Needs Approval" and len(repaired) == 1 and "clipped" in repaired[0]
    assert seen == [False, True]   # the re-check after the repair ignores the cached qa.json


def test_finish_without_time_leaves_it_for_the_heal_pass(cfg, fake_notion, fake_module, monkeypatch):
    fake_build.calls = []
    _qa_seq(fake_module, "fail")
    monkeypatch.setattr(pipeline, "repairer_for", lambda fmt, src=None: lambda c, job, notes: job)
    nc, row = _idea(fake_notion, Format="film")
    res = pipeline.produce(cfg, nc, row, "", [], build=fake_build, sleep=lambda s: None, deadline=0)
    assert res["Status"] == "Failed" and "qa:visual" in nc.rows[0]["Alerts"]


def test_heal_pass_repairs_then_publishes_and_tags_healed(cfg, fake_notion, fake_module, monkeypatch):
    _qa_seq(fake_module, "pass")
    fake_module("youtube", is_configured=lambda: False)
    job = cfg["_root"] / "out" / "20261207-tanstack-film"
    job.mkdir(parents=True)
    (job / "script.json").write_text("{}")
    (job / "video.mp4").write_bytes(b"x")
    (job / "metadata.json").write_text(json.dumps({"title": "T", "duration_s": 150}))
    calls = []
    monkeypatch.setattr(pipeline, "repairer_for", lambda fmt, src=None: lambda c, j, notes: calls.append(j) or j)
    cfg["default_format"] = "film"
    nc = fake_notion([
        {"Title": "T", "Status": "Failed", "Format": "film", "Job": "out/20261207-tanstack-film",
         "QA Notes": "[fail] frame_02.jpg: two labels overlap", "Alerts": "qa:visual"},
        {"Title": "Baymax old", "Status": "Failed", "Format": "short", "Source": "researcher"},   # retired format
    ])
    res = pipeline.heal_pass(cfg, nc, "", [])
    assert len(res) == 1 and res[0]["Status"] == "Needs Approval" and calls == [job]
    assert "heal:1" in nc.rows[0]["Alerts"] and "healed" in nc.rows[0]["Alerts"]
    assert nc.rows[1]["Status"] == "Failed"


def test_heal_pass_rebuilds_fresh_after_repeated_repair_failures(cfg, fake_notion, fake_module, monkeypatch):
    fake_build.calls = []
    _qa_seq(fake_module, "pass")
    fake_module("youtube", is_configured=lambda: False)
    monkeypatch.setattr(pipeline, "builder_for", lambda fmt: fake_build)
    monkeypatch.setattr(pipeline, "repairer_for", lambda fmt, src=None: None)
    cfg["default_format"] = "film"
    nc = fake_notion([{"Title": "T", "Topic": "the moth", "Status": "Failed", "Format": "film",
                       "QA Notes": "[fail] script: wrong name", "Alerts": "qa:script, heal:2"}])
    res = pipeline.heal_pass(cfg, nc, "", ["old: too fast"])
    assert res[0]["Status"] == "Needs Approval" and "heal:3" in nc.rows[0]["Alerts"]
    assert fake_build.calls[0]["topic"] == "the moth"
    assert "wrong name" in fake_build.calls[0]["feedback"][-1] and fake_build.calls[0]["feedback"][0] == "old: too fast"


def test_heal_pass_respects_budget_and_max_nights(cfg, fake_notion):
    cfg["default_format"] = "film"
    nc = fake_notion([{"Title": "T", "Status": "Failed", "Format": "film", "Alerts": "heal:5"}])
    assert pipeline.heal_pass(cfg, nc, "", [], deadline=0) == []
    cfg["heal"] = {"max_nights": 5}
    assert pipeline.heal_pass(cfg, nc, "", []) == []


def test_nightly_passes_learning_picks_to_the_builder(cfg, fake_notion, fake_module):
    fake_build.calls = []
    seen = []

    def build(cfg_, topic, job, levers=None, **kw):
        seen.append(levers)
        return fake_build(cfg_, topic, job, **kw)
    fake_module("agents", qa_review=lambda c, j: {"verdict": "pass", "notes": ""})
    fake_module("youtube", is_configured=lambda: False)
    nc = fake_notion([{"Title": "a", "Status": "Idea", "Format": "film"}])
    pipeline.nightly(cfg, nc, count=1, build=build)
    assert set(seen[0]) == {"title_style", "hook_style", "length"}
    assert "THIS VIDEO'S EXPERIMENT" in fake_build.calls[0]["guidance"]
    assert json.loads(nc.rows[0]["Levers"])["picks"] == seen[0]


def test_short_of_a_rejected_film_publishes_standalone(cfg, fake_notion, youtube):
    now = at(2026, 11, 19, 9, 0)
    cfg["publish"]["slots"] = ["12:00"]
    nc = fake_notion([
        {"Title": "Film X", "Status": "Rejected", "Format": "film"},
        {"Title": "Short of X", "Status": "Needs Approval", "Approve": True, "Source": "film-cut", "Series": "Film X",
         "Format": "short", "Video ID": "s1"},
        {"Title": "Short of Y", "Status": "Needs Approval", "Approve": True, "Source": "film-cut", "Series": "Film Y",
         "Format": "short", "Video ID": "s2"},
        {"Title": "Film Y", "Status": "Failed", "Format": "film"},   # being healed: its Short waits
    ])
    pipeline.publish(cfg, nc, now=now)
    by = {r["Title"]: r for r in nc.rows}
    assert by["Short of X"]["Status"] == "Scheduled" and by["Short of Y"]["Status"] == "Needs Approval"


def test_failed_compilation_from_last_month_does_not_block_this_month(cfg, fake_notion):
    rows = [{"Title": f"F{i}", "Status": "Live", "Format": "film", "Job": f"out/2026110{i}-s{i}-film"} for i in range(8)]
    rows.append({"Title": "comp", "Status": "Failed", "Format": "compilation", "Topic": "comp:202611:s0,s1,s2,s3"})
    films = pipeline.compilation_due(cfg, fake_notion(rows), now=at(2026, 12, 2, 9, 0))
    assert [f["slug"] for f in films] == ["s4", "s5", "s6", "s7"]   # the failed one's films stay with it (healing)


def test_retired_duo_rows_are_closed_not_built(cfg, fake_notion, monkeypatch):
    monkeypatch.setattr(pipeline, "builder_for", lambda fmt: (_ for _ in ()).throw(AssertionError("built")))
    nc, row = _idea(fake_notion, Format="short", Source="researcher")
    res = pipeline.produce(cfg, nc, row, "", [])
    assert res["Status"] == "Rejected" and "_error" not in res and "retired" in nc.rows[0]["QA Notes"]
    cfg["duo"] = {"enabled": True}
    assert not pipeline.retired(cfg, "short") and not pipeline.retired({}, "film")


def test_build_short_refuses_while_retired(cfg):
    import pytest
    from yt_auto import DuoRetired, build_short
    with pytest.raises(DuoRetired):
        build_short(cfg, "x")


def test_nightly_retries_second_idea_past_budget_min(cfg, fake_notion, fake_module, monkeypatch):
    """A late QA fail (past heal.budget_min) still gets the next idea built while the CI job fits a director."""
    import time
    real, skew = time.time, [0.0]
    monkeypatch.setattr(time, "time", lambda: real() + skew[0])
    calls = []

    def build_toon(c, topic, job, on_script=None, **kw):
        calls.append(topic)
        job = c["_root"] / "out" / f"toon{len(calls)}"
        job.mkdir(parents=True)
        on_script({"title": f"Toon {len(calls)}"}, job)
        (job / "video.mp4").write_bytes(b"x")
        (job / "metadata.json").write_text(json.dumps({"title": f"Toon {len(calls)}", "duration_s": 90}))
        skew[0] = 2 * 3600   # the first build ate 2 h: past budget_min (60), inside the retry window (315-105)
        return job
    fake_module("toon", build_toon=build_toon)
    _qa_seq(fake_module, "fail", "pass")
    fake_module("youtube", is_configured=lambda: False)
    monkeypatch.setattr(pipeline, "repairer_for", lambda fmt, src=None: None)
    for f, v in {"_ensure_schema": None, "_sweep_orphans": None, "_close_legacy_failed": None, "_nightly_publish": None,
                 "build_day": True, "built_today": False, "_cadence": 1, "compilation_due": None}.items():
        monkeypatch.setattr(pipeline, f, lambda *a, _v=v, **k: _v)
    cfg.update({"default_format": "toon", "heal": {"budget_min": 60, "job_min": 315},
                "toon": {"director_reserve_min": 60, "director_min_start_min": 45}})
    nc = fake_notion([{"Title": "first", "Topic": "a", "Status": "Idea", "Format": "toon"},
                      {"Title": "second", "Topic": "b", "Status": "Idea", "Format": "toon"}])
    res = pipeline.nightly(cfg, nc)
    assert calls == ["a", "b"]   # build, retry; tonight's failed "a" is excluded from the same-night heal
    assert [r["Status"] for r in res] == ["Failed", "Needs Approval"]


# ---------------- approve a Failed row = publish the intact render from its release (owner 2026-12-20)

def test_publish_approved_failed_row_from_its_release(cfg, fake_notion, youtube, monkeypatch):
    import subprocess
    from pathlib import Path as _P
    pats = []

    def fake_run(cmd, **kw):
        pats.extend(cmd[i + 1] for i, a in enumerate(cmd) if a == "-p")
        d = _P(cmd[cmd.index("-D") + 1])
        (d / "video.mp4").write_bytes(b"v")
        (d / "metadata.json").write_text("{}")
        return subprocess.CompletedProcess(cmd, 0)
    monkeypatch.setattr(subprocess, "run", fake_run)
    nc = fake_notion([{"Title": "A", "Status": "Failed", "Approve": True, "Format": "toon", "Job": "out/20261219-x-toon"},
                      {"Title": "B", "Status": "Failed", "Format": "toon", "Job": "out/20261219-y-toon"}])
    s = pipeline.publish(cfg, nc, now=at(2026, 11, 19, 9, 0))
    assert s["errors"] == 0 and nc.rows[0]["Status"] == "Scheduled" and nc.rows[0]["Video ID"] == "vid1"
    assert "metadata.json" in pats
    assert nc.rows[1]["Status"] == "Failed" and len(youtube.uploads) == 1      # not approved: untouched


def test_hopeless_publish_unticks_approve(cfg, fake_notion, fake_module):
    def boom(vid, at_):
        raise RuntimeError(f"video {vid} not found on the channel (deleted?)")
    fake_module("youtube", is_configured=lambda: True, schedule=boom)
    nc = fake_notion([{"Title": "A", "Status": "Failed", "Approve": True, "Video ID": "vid9", "Format": "toon",
                       "Job": "out/a"}])
    pipeline.publish(cfg, nc, now=at(2026, 11, 19, 9, 0))
    assert nc.rows[0]["Status"] == "Failed" and nc.rows[0]["Approve"] is False   # no retry + alert every 30 min


def test_requeue_leaves_approved_failed_rows(cfg, fake_notion):
    nc = fake_notion([{"Title": "A", "Status": "Failed", "Approve": True}, {"Title": "B", "Status": "Failed"}])
    assert pipeline.requeue(cfg, nc) == 1
    assert [r["Status"] for r in nc.rows] == ["Failed", "Idea"]


def test_persist_uploads_metadata_to_the_release(tmp_path, monkeypatch):
    import subprocess
    from yt_auto import cuts
    job = tmp_path / "job"
    job.mkdir()
    for f in ("video.mp4", "metadata.json"):
        (job / f).write_text("x")
    calls = []
    monkeypatch.setattr(cuts, "_on_ci", lambda: True)
    monkeypatch.setattr(subprocess, "run", lambda cmd, **kw: calls.append(cmd) or subprocess.CompletedProcess(cmd, 0))
    cuts.persist({"_root": tmp_path}, job, [], "m", "toon-x", "t", "n")
    up = next(c for c in calls if c[:3] == ["gh", "release", "upload"])
    assert str(job / "metadata.json") in up and str(job / "video.mp4") in up
