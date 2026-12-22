import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace

import pytest

from yt_auto import social

NOW = datetime(2026, 12, 9, 18, 0, tzinfo=timezone.utc)


@pytest.fixture
def key(monkeypatch):
    monkeypatch.setenv("ZERNIO_API_KEY", "sk_test")


@pytest.fixture
def ccfg(cfg):
    cfg["channel"] = {"name": "Errata", "handle": "ErrataStories"}
    cfg["crosspost"] = {"platforms": {"tiktok": {"enabled": True}, "instagram": {"enabled": True}}}
    return cfg


class FakeGh:
    def __init__(self, fail=()):
        self.calls, self.fail = [], set(fail)

    def __call__(self, args, cwd, timeout=900):
        self.calls.append(list(args))
        if args[0] == "release" and args[1] == "download":
            d = Path(args[args.index("-D") + 1])
            (d / args[args.index("-p") + 1]).write_bytes(b"mp4")
        rc = 1 if args[1] in self.fail else 0
        return SimpleNamespace(returncode=rc, stdout="", stderr="boom" if rc else "")


class FakeZernio:
    def __init__(self, results=None, accounts=("tiktok", "instagram")):
        self.results = results or {}   # platform -> list of (code, platform entry) per post call
        self.acc = {p: {"_id": f"acc-{p}", "platform": p, "username": "erratastories"} for p in accounts}
        self.posts, self.uploads, self.gets, self.retries, self.store = [], [], [], [], {}

    def accounts(self):
        return dict(self.acc)

    def upload(self, video):
        self.uploads.append(Path(video).name)
        return "https://media.zernio/x.mp4"

    def post(self, body, key):
        plat = body["platforms"][0]["platform"]
        self.posts.append((plat, key, body))
        code, ent = (self.results.get(plat) or [(201, {"status": "published", "platformPostUrl": f"https://{plat}/1"})]).pop(0)
        pid = f"post-{plat}-{len(self.posts)}"
        post = {"_id": pid, "status": ent["status"], "platforms": [{"platform": plat, **ent}]}
        self.store[pid] = post
        return code, {"post": post}

    def get(self, pid):
        self.gets.append(pid)
        return self.store[pid]

    def retry(self, pid):
        self.retries.append(pid)
        plat = self.store[pid]["platforms"][0]["platform"]
        post = {"_id": pid, "status": "published",
                "platforms": [{"platform": plat, "status": "published", "platformPostUrl": f"https://{plat}/r"}]}
        self.store[pid] = post
        return post


def _job(tmp_path, name="20261209-enigma-film", short=True):
    job = tmp_path / "out" / name / ("short" if short else "")
    job.mkdir(parents=True, exist_ok=True)
    (job / "video.mp4").write_bytes(b"mp4")
    (job / "metadata.json").write_text(json.dumps({
        "title": "They broke a code nobody could break",
        "description": "How Bletchley Park cracked Enigma with a machine and a mistake.\n\n"
                       "Full story: https://youtu.be/abc\n\n#enigma #ww2 #codebreaking #shorts"}))
    return job


def _live_row(st, at=NOW - timedelta(hours=3), status="Live"):
    return {"Title": "They broke a code", "Status": status, "Publish At": at, social.COLUMN: json.dumps(st)}


def test_stash_queues_vertical_render(tmp_path, ccfg, key):
    job = _job(tmp_path)
    gh = FakeGh(fail={"view"})
    st = json.loads(social.stash(ccfg, job, probe_fn=lambda v: (1080, 1920, 45.0), gh=gh))
    assert st["asset"] == "20261209-enigma-film-short.mp4"
    assert st["title"] == "They broke a code nobody could break"
    assert st["summary"].startswith("How Bletchley Park")
    assert st["tags"] == ["#enigma", "#ww2", "#codebreaking"]
    assert [c[1] for c in gh.calls] == ["view", "create", "upload"]
    assert gh.calls[2][3].endswith("/20261209-enigma-film-short.mp4")   # uploaded under the asset name


@pytest.mark.parametrize("size", [(1920, 1080, 150.0), (1080, 1920, 400.0)])
def test_stash_skips_landscape_and_long(tmp_path, ccfg, key, size):
    assert social.stash(ccfg, _job(tmp_path), probe_fn=lambda v: size, gh=FakeGh()) is None


def test_stash_needs_the_key(tmp_path, ccfg, monkeypatch):
    monkeypatch.delenv("ZERNIO_API_KEY", raising=False)
    gh = FakeGh()
    assert social.stash(ccfg, _job(tmp_path), probe_fn=lambda v: (1080, 1920, 40.0), gh=gh) is None
    assert gh.calls == []


def test_stash_upload_failure_keeps_local_copy(tmp_path, ccfg, key):
    st = json.loads(social.stash(ccfg, _job(tmp_path), probe_fn=lambda v: (1080, 1920, 40.0), gh=FakeGh(fail={"upload"})))
    assert st["local_only"] is True


def test_captions(ccfg):
    st = {"title": "They broke a code", "summary": "How Enigma fell.", "tags": ["#enigma", "#ww2", "#codebreaking", "#x"]}
    ig = social.caption(ccfg, st, "instagram")
    assert ig.startswith("They broke a code\n\nHow Enigma fell.\n\nFull story on YouTube: @ErrataStories")
    assert ig.split("\n\n")[-1] == "#enigma #ww2 #codebreaking #x #techhistory"   # 5 max


def test_stash_takes_the_toon_caption_and_hashtags(tmp_path, ccfg, key):
    job = tmp_path / "out" / "20261210-rolldown-toon"
    job.mkdir(parents=True)
    (job / "video.mp4").write_bytes(b"mp4")
    (job / "metadata.json").write_text(json.dumps({
        "title": "The College Kids Who Made the Lottery Pay Them", "format": "toon",
        "description": "how mit students beat the lottery: a roll-down made every ticket worth more than it cost.\n\n#lottery #truestory",
        "social": {"caption": "Students found a week when lottery tickets paid more than they cost. Would you have spotted it?",
                   "hashtags": ["lottery", "truestory", "cashwinfall", "lotteryloophole", "mathhack", "heist", "extra"]}}))
    st = json.loads(social.stash(ccfg, job, probe_fn=lambda v: (1080, 1920, 55.0), gh=FakeGh()))
    assert st["caption"].endswith("Would you have spotted it?")
    assert st["tags"] == ["#lottery", "#truestory", "#cashwinfall", "#lotteryloophole", "#mathhack", "#heist"]


def test_toon_caption_is_caption_plus_hashtags(ccfg):
    st = {"title": "The College Kids Who Made the Lottery Pay Them", "summary": "ignored for toons",
          "caption": "Students found a week when lottery tickets paid more than they cost. Would you have spotted it?",
          "tags": ["#lottery", "#truestory", "#cashwinfall", "#lotteryloophole", "#mathhack", "#heist"]}
    for plat in ("tiktok", "instagram"):
        cap = social.caption(ccfg, st, plat)
        body, tags = cap.split("\n\n")
        assert body == st["caption"] and "Full story" not in cap and "ignored" not in cap
        assert tags == "#lottery #truestory #cashwinfall #lotteryloophole #mathhack"   # Instagram's 5 in total


def test_older_rows_keep_the_film_caption(ccfg):
    st = {"title": "They broke a code", "summary": "How Enigma fell.", "tags": ["#enigma"]}
    assert "Full story on YouTube: @ErrataStories" in social.caption(ccfg, st, "tiktok")


def test_bodies_carry_consent_and_ai_label(ccfg):
    st = {"title": "t", "tags": []}
    tt = social.body_for(ccfg, st, "tiktok", "acc", "https://m/x.mp4")
    s = tt["tiktokSettings"]
    assert s["privacy_level"] == "PUBLIC_TO_EVERYONE" and s["content_preview_confirmed"] and s["express_consent_given"]
    assert s["video_made_with_ai"] is True and tt["publishNow"] is True
    ig = social.body_for(ccfg, st, "instagram", "acc", "https://m/x.mp4")
    assert ig["platforms"][0]["platformSpecificData"]["isAiGenerated"] is True


def test_due_respects_delay_age_and_status(ccfg):
    st = {"asset": "a.mp4", "p": {}}
    rows = [_live_row(st), _live_row(st, at=NOW - timedelta(minutes=20)), _live_row(st, at=NOW - timedelta(days=9)),
            _live_row(st, status="Scheduled"), {"Status": "Live", "Publish At": NOW - timedelta(hours=3)}]
    got = social.due(ccfg, rows, NOW)
    assert len(got) == 1 and got[0][2] == ["tiktok", "instagram"]
    assert social.due(ccfg, rows, NOW, connected={"tiktok"})[0][2] == ["tiktok"]


def test_todo_waits_between_retries_and_stops_at_max(ccfg):
    st = {"asset": "a", "p": {"tiktok": {"status": "failed", "tries": 1, "at": (NOW - timedelta(hours=1)).isoformat()},
                              "instagram": {"status": "failed", "tries": 8, "at": (NOW - timedelta(days=1)).isoformat()}}}
    assert social.todo(ccfg, st, NOW) == []
    assert social.todo(ccfg, st, NOW + timedelta(hours=3)) == ["tiktok"]


def test_only_tiktok_and_instagram(ccfg):
    ccfg["crosspost"]["platforms"]["snapchat"] = {"enabled": True}   # an old config line is ignored
    assert social.platforms(ccfg) == ["tiktok", "instagram"]
    assert social.todo(ccfg, {"s": 45.0, "p": {}}, NOW) == ["tiktok", "instagram"]


def test_run_posts_everywhere_then_tidies(ccfg, fake_notion):
    nc = fake_notion([_live_row({"asset": "a.mp4", "title": "They broke a code", "tags": ["#enigma"], "p": {}})])
    z, gh = FakeZernio(), FakeGh()
    out = social.run(ccfg, nc, now=NOW, client=z, gh=gh)
    assert out["posted"] == 2 and out["tidied"] == 1
    assert z.uploads == ["a.mp4"]                                    # one upload for both platforms
    assert [p[1] for p in z.posts] == [f"yt-auto-{nc.rows[0]['_id']}-tiktok-0", f"yt-auto-{nc.rows[0]['_id']}-instagram-0"]
    st = social.parse(nc.rows[0])
    assert st["p"]["tiktok"]["status"] == "published" and st["p"]["instagram"]["url"] == "https://instagram/1"
    assert st["gone"] is True and ["release", "delete-asset", "crosspost", "a.mp4", "-y"] in gh.calls
    assert social.run(ccfg, nc, now=NOW + timedelta(hours=1), client=z, gh=gh)["rows"] == 0   # nothing left


def test_failed_platform_is_retried_later(ccfg, fake_notion, no_push):
    nc = fake_notion([_live_row({"asset": "a.mp4", "title": "t", "p": {}})])
    z = FakeZernio({"instagram": [(207, {"status": "failed", "errorMessage": "video too short"})]})
    out = social.run(ccfg, nc, now=NOW, client=z, gh=FakeGh())
    assert out == {**out, "posted": 1, "failed": 1}
    ig = social.parse(nc.rows[0])["p"]["instagram"]
    assert ig["status"] == "failed" and ig["tries"] == 1 and ig["error"] == "video too short"
    assert not social.parse(nc.rows[0]).get("gone")                  # asset kept for the retry
    assert social.run(ccfg, nc, now=NOW + timedelta(hours=1), client=z, gh=FakeGh())["rows"] == 0
    social.run(ccfg, nc, now=NOW + timedelta(hours=4), client=z, gh=FakeGh())
    assert z.retries == [ig["id"]]                                   # Zernio's retry, not a duplicate post
    assert social.parse(nc.rows[0])["p"]["instagram"]["status"] == "published"


def test_pending_post_is_checked_not_reposted(ccfg, fake_notion):
    nc = fake_notion([_live_row({"asset": "a.mp4", "title": "t", "p": {}})])
    z = FakeZernio({"tiktok": [(201, {"status": "publishing"})]})
    social.run(ccfg, nc, now=NOW, client=z, gh=FakeGh())
    tt = social.parse(nc.rows[0])["p"]["tiktok"]
    assert tt["status"] == "pending"
    z.store[tt["id"]]["platforms"][0].update(status="published", platformPostUrl="https://tiktok/9")
    social.run(ccfg, nc, now=NOW + timedelta(minutes=30), client=z, gh=FakeGh())
    assert social.parse(nc.rows[0])["p"]["tiktok"]["url"] == "https://tiktok/9"
    assert len([p for p in z.posts if p[0] == "tiktok"]) == 1


def test_duplicate_409_reads_the_existing_post(ccfg, fake_notion):
    nc = fake_notion([_live_row({"asset": "a.mp4", "title": "t", "p": {}})])
    z = FakeZernio(accounts=("tiktok",))
    z.store["old"] = {"_id": "old", "status": "published",
                      "platforms": [{"platform": "tiktok", "status": "published", "platformPostUrl": "https://tiktok/old"}]}
    z.post = lambda body, key: (409, {"details": {"existingPostId": "old"}})
    social.run(ccfg, nc, now=NOW, client=z, gh=FakeGh())
    assert social.parse(nc.rows[0])["p"]["tiktok"] == {**social.parse(nc.rows[0])["p"]["tiktok"],
                                                       "status": "published", "url": "https://tiktok/old"}


def test_exception_on_one_platform_never_stops_the_other(ccfg, fake_notion):
    nc = fake_notion([_live_row({"asset": "a.mp4", "title": "t", "p": {}})])
    z = FakeZernio()
    real = z.post

    def flaky(body, key):
        if body["platforms"][0]["platform"] == "tiktok":
            raise social.ZernioError(500, {"error": "server"})
        return real(body, key)
    z.post = flaky
    out = social.run(ccfg, nc, now=NOW, client=z, gh=FakeGh())
    assert out["posted"] == 1 and out["failed"] == 1
    assert social.parse(nc.rows[0])["p"]["tiktok"]["error"].startswith("ZernioError: HTTP 500")


def test_no_key_is_a_quiet_no_op(ccfg, fake_notion, monkeypatch):
    monkeypatch.delenv("ZERNIO_API_KEY", raising=False)
    assert social.run(ccfg, fake_notion([]), now=NOW)["rows"] == 0


def test_rejected_rows_lose_their_asset(ccfg, fake_notion):
    nc = fake_notion([_live_row({"asset": "a.mp4", "p": {}}, status="Rejected")])
    gh = FakeGh()
    social.run(ccfg, nc, now=NOW, client=FakeZernio(), gh=gh)
    assert ["release", "delete-asset", "crosspost", "a.mp4", "-y"] in gh.calls


def test_dump_stays_under_notion_limit():
    st = {"asset": "a", "summary": "s" * 300, "p": {p: {"status": "failed", "error": "e" * 300} for p in social.PLATFORMS}}
    st["title"] = "t" * 900
    assert len(social.dump(st)) < 2000


def test_week_lines(ccfg, monkeypatch):
    monkeypatch.delenv("ZERNIO_API_KEY", raising=False)
    rows = [{social.COLUMN: json.dumps({"p": {"tiktok": {"status": "published", "at": (NOW - timedelta(days=1)).isoformat()},
                                              "instagram": {"status": "failed", "at": (NOW - timedelta(days=2)).isoformat()}}})},
            {social.COLUMN: json.dumps({"p": {"tiktok": {"status": "published", "at": (NOW - timedelta(days=9)).isoformat()}}})}]
    assert social.week_lines(ccfg, rows, NOW) == ["TikTok: 1 post", "Instagram: 0 posts, 1 failing"]
    assert social.week_lines(ccfg, [], NOW) == []


def test_pipeline_stash_adds_the_column(cfg, fake_notion, monkeypatch):
    from yt_auto import pipeline
    monkeypatch.setattr(social, "stash", lambda c, j: '{"asset":"a.mp4","p":{}}')
    assert pipeline._stash(cfg, fake_notion([]), Path("x")) == {social.COLUMN: '{"asset":"a.mp4","p":{}}'}
    monkeypatch.setattr(social, "stash", lambda c, j: (_ for _ in ()).throw(RuntimeError("x")))
    assert pipeline._stash(cfg, fake_notion([]), Path("x")) == {}


def test_sync_stats_keeps_latest_views_and_a_fair_72h_snapshot(ccfg, fake_notion):
    def st(**p):
        return json.dumps({"p": p})
    first = lambda h: (NOW - timedelta(hours=h)).isoformat()   # noqa: E731
    rows = [{"_id": "a", "Title": "A", "Status": "Live",
             social.COLUMN: st(tiktok={"status": "published", "id": "t1", "first": first(80)},
                               instagram={"status": "published", "id": "i1", "first": first(10)})},
            {"_id": "b", "Title": "B", "Status": "Live", social.COLUMN: st(tiktok={"status": "published", "id": "t2", "first": first(200)})},
            {"_id": "c", "Title": "C", "Status": "Live", social.COLUMN: st(tiktok={"status": "failed", "id": "t3"})}]

    class Z:
        def analytics(self, platform, since, until):
            return {"tiktok": [{"_id": "t1", "analytics": {"views": 900}}, {"_id": "t2", "analytics": {"views": 5000}},
                               {"_id": "t3", "analytics": {"views": 7}}],
                    "instagram": [{"_id": "i1", "analytics": {"views": 40}}]}[platform]
    nc = fake_notion(rows)
    assert social.sync_stats(ccfg, nc, NOW, client=Z(), rows=nc.rows) == 2
    a, b = social.parse(nc.rows[0])["p"], social.parse(nc.rows[1])["p"]
    assert a["tiktok"]["v"] == 900 and a["tiktok"]["v72"] == 900      # 80 h old: inside the 72-96 h window
    assert a["instagram"]["v"] == 40 and "v72" not in a["instagram"]  # 10 h old: too young for a score
    assert b["tiktok"]["v"] == 5000 and "v72" not in b["tiktok"]      # 200 h old: too late for a fair snapshot
    assert "v" not in social.parse(nc.rows[2])["p"]["tiktok"]          # a failed post has no views to track
    assert social.views72(nc.rows[0]) == {"tiktok": 900.0} and social.views72({}) == {}


def test_week_lines_add_followers_from_zernio(ccfg):
    rows = [{social.COLUMN: json.dumps({"p": {"tiktok": {"status": "published", "id": "t1", "v": 1234,
                                                         "first": (NOW - timedelta(days=1)).isoformat()}}})}]

    class Z:
        def accounts(self):
            return {"tiktok": {"_id": "acc-t"}, "instagram": {"_id": "acc-i"}}

        def account_insights(self, p, acc, since, until):
            return {"tiktok": {"follower_count": 300, "followers_gained": 55},
                    "instagram": {"follower_count": 80, "followers_gained": 0}}[p]
    assert social.week_lines(ccfg, rows, NOW, client=Z()) == [
        "TikTok: 1 post, 1,234 views, 300 followers (+55)", "Instagram: 0 posts, 80 followers"]


def test_sync_stats_matches_zernio_list_shape_latepostid_and_url(ccfg, fake_notion):
    """The real list: `_id` is the analytics record, `latePostId` is our post id (2026-12-21 views were never filled)."""
    first = (NOW - timedelta(hours=30)).isoformat()
    rows = [{"_id": "a", "Title": "A", "Status": "Live", social.COLUMN: json.dumps({"p": {
        "tiktok": {"status": "published", "id": "ourpost1", "first": first},
        "instagram": {"status": "published", "id": "ourpost1", "url": "https://www.instagram.com/reel/XYZ/", "first": first}}})}]

    class Z:
        def analytics(self, platform, since, until):
            return {"tiktok": [{"_id": "rec9", "latePostId": "ourpost1",
                                "analytics": {"views": 3100, "likes": 210, "comments": 4, "shares": 9}}],
                    "instagram": [{"_id": "rec8", "latePostId": None, "platformPostUrl": "https://www.instagram.com/reel/XYZ/",
                                   "analytics": {"views": 55, "likes": 6}}]}[platform]
    nc = fake_notion(rows)
    assert social.sync_stats(ccfg, nc, NOW, client=Z(), rows=nc.rows) == 1
    p = social.parse(nc.rows[0])["p"]
    assert p["tiktok"]["v"] == 3100 and p["tiktok"]["l"] == 210 and p["tiktok"]["s"] == 9
    assert p["instagram"]["v"] == 55 and p["instagram"]["l"] == 6
    lines = social.week_lines(ccfg, nc.rows, NOW, client=None)
    assert "TikTok: 1 post, 3,100 views, 210 likes" in lines


def test_zernio_analytics_pages_and_stops_on_202():
    import io
    calls = []

    class R(io.BytesIO):
        def __init__(self, status, body):
            super().__init__(json.dumps(body).encode())
            self.status = status

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

    def opener(req, timeout=0):
        page = int(dict(x.split("=") for x in req.full_url.split("?")[1].split("&"))["page"])
        calls.append(page)
        if page == 3:
            return R(202, {"syncStatus": "pending"})
        return R(200, {"posts": [{"_id": f"r{page}", "analytics": {"views": page}}], "pagination": {"page": page, "pages": 5}})
    z = social.Zernio("k", opener=opener)
    got = z.analytics("tiktok", NOW - timedelta(days=2), NOW)
    assert [g["_id"] for g in got] == ["r1", "r2"] and calls == [1, 2, 3]


def test_sync_stats_matches_the_platform_id_and_reads_nested_numbers(ccfg, fake_notion, capsys):
    """No latePostId, another URL form, and the numbers only inside `platforms`: still our post."""
    first = (NOW - timedelta(hours=30)).isoformat()
    rows = [{"_id": "a", "Title": "A", "Status": "Live", social.COLUMN: json.dumps({"p": {
        "tiktok": {"status": "published", "id": "o1", "url": "https://www.tiktok.com/@x/video/772", "first": first},
        "instagram": {"status": "published", "id": "o2", "url": "https://www.instagram.com/reel/XYZ/", "first": first}}})}]

    class Z:
        def analytics(self, platform, since, until):
            return {"tiktok": [{"_id": "r1", "platformPostId": "772", "analytics": {"views": None},
                                "platforms": [{"analytics": {"views": 12, "likes": 2}}]}],
                    "instagram": [{"_id": "r2", "platformPostUrl": "https://www.instagram.com/p/XYZ/?hl=en",
                                   "analytics": {"views": 0}},
                                  {"_id": "r3", "platformPostUrl": None, "analytics": {"views": 99}}]}[platform]
    nc = fake_notion(rows)
    assert social.sync_stats(ccfg, nc, NOW, client=Z(), rows=nc.rows) == 1
    p = social.parse(nc.rows[0])["p"]
    assert (p["tiktok"]["v"], p["tiktok"]["l"], p["instagram"]["v"]) == (12, 2, 0)
    assert "2 of 2 published posts matched" in capsys.readouterr().out


def test_a_post_without_ids_never_matches(ccfg, fake_notion):
    rows = [{"_id": "a", "Title": "A", "Status": "Live", social.COLUMN: json.dumps({"p": {
        "tiktok": {"status": "published"}, "instagram": {"status": "published", "url": "https://www.tiktok.com/@x"}}})}]

    class Z:
        def analytics(self, platform, since, until):
            return [{"platformPostUrl": "", "analytics": {"views": 99}},
                    {"platformPostUrl": "https://www.tiktok.com/@x", "analytics": {"views": 99}}]
    nc = fake_notion(rows)
    assert social.sync_stats(ccfg, nc, NOW, client=Z(), rows=nc.rows) == 0


def test_sync_stats_saves_through_the_real_notion_mapping_and_keeps_followers(ccfg, fake_notion, monkeypatch):
    """The stats step is its own process: nothing else has registered the Crosspost column (2026-12-22: KeyError)."""
    from yt_auto import notion
    monkeypatch.setattr(notion, "PROPS", {k: v for k, v in notion.PROPS.items() if k != social.COLUMN})
    rows = [{"Title": t, "Status": "Live", social.COLUMN: json.dumps({"p": {"tiktok": {
        "status": "published", "id": t, "first": (NOW - timedelta(hours=h)).isoformat()}}})} for t, h in (("old", 90), ("new", 20), ("unlisted", 1))]

    class Z:
        def analytics(self, platform, since, until):
            return [{"latePostId": t, "analytics": {"views": 3}} for t in ("old", "new")]

        def accounts(self):
            return {"tiktok": {"_id": "a", "followersCount": 12}, "instagram": {"_id": "b"}}
    nc = fake_notion(rows)
    save = nc.update_row
    nc.update_row = lambda rid, vals: (notion.to_props(vals), save(rid, vals))[1]
    assert social.sync_stats(ccfg, nc, NOW, client=Z()) == 2
    old, new = (social.parse(r)["p"]["tiktok"] for r in nc.rows[:2])
    assert old["v"] == new["v"] == 3 and new["f"] == 12 and "f" not in old
