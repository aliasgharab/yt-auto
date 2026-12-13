import socket
import urllib.error

import pytest

from yt_auto import heal


def test_is_transient_true():
    assert heal.is_transient(TimeoutError("x"))
    assert heal.is_transient(urllib.error.URLError("unreachable"))
    assert heal.is_transient(RuntimeError("503 Service Unavailable"))
    assert heal.is_transient(RuntimeError(
        "HTTPSConnectionPool(host='cdn-lfs.huggingface.co'): Max retries exceeded with url /x"))
    assert heal.is_transient(socket.timeout("slow"))
    try:
        try:
            raise ConnectionResetError("peer reset")
        except OSError as inner:
            raise RuntimeError("build blew up") from inner
    except RuntimeError as chained:
        assert heal.is_transient(chained)


def test_is_transient_false():
    assert not heal.is_transient(ValueError("bad value"))
    assert not heal.is_transient(RuntimeError("invalid_grant: Token has been expired"))
    assert not heal.is_transient(RuntimeError("403 Forbidden"))


def test_retry_succeeds_after_transient_failures():
    n = {"c": 0}
    sleeps = []

    def fn():
        n["c"] += 1
        if n["c"] < 3:
            raise TimeoutError("timed out")
        return "done"
    assert heal.retry(fn, tries=3, base=1, sleep=sleeps.append) == "done"
    assert n["c"] == 3 and len(sleeps) == 2 and sleeps[1] > sleeps[0] * 0.9


def test_diagnose_length_giveup_is_timeout_not_bug():
    e = RuntimeError("toon narration is 102.5 s even after a rewrite to length (want 82-95 s)")
    assert heal.diagnose(e) == "timeout"   # resumes next night with a fresh measured target; no doctor PR


def test_retry_does_not_retry_permanent():
    n = {"c": 0}

    def fn():
        n["c"] += 1
        raise ValueError("nope")
    with pytest.raises(ValueError):
        heal.retry(fn, tries=3, sleep=lambda s: None)
    assert n["c"] == 1


def test_retry_gives_up_after_tries():
    n = {"c": 0}

    def fn():
        n["c"] += 1
        raise TimeoutError("timed out")
    with pytest.raises(TimeoutError):
        heal.retry(fn, tries=3, sleep=lambda s: None)
    assert n["c"] == 3


def test_retry_stops_at_deadline():
    import time
    n = {"c": 0}

    def fn():
        n["c"] += 1
        raise TimeoutError("timed out")
    with pytest.raises(TimeoutError):   # deadline already past: a transient build retry must not start attempt 2
        heal.retry(fn, tries=3, sleep=lambda s: None, deadline=time.time() - 1)
    assert n["c"] == 1


def test_preflight_all_ok(cfg, no_push):
    res = heal.preflight(cfg, {"a": lambda c: "fine", "b": lambda c: "ok"}, sleep=lambda s: None)
    assert res == {"a": (True, "fine"), "b": (True, "ok")}
    assert no_push == []


def test_preflight_failure_pushes_one_alert_at_once(cfg, no_push):   # a broken login can't wait for the weekly
    def bad(c):
        raise ValueError("login revoked")
    res = heal.preflight(cfg, {"a": lambda c: "fine", "youtube": bad, "c": bad}, sleep=lambda s: None)
    assert res["a"][0] is True and res["youtube"][0] is False and "login revoked" in res["youtube"][1]
    assert len(no_push) == 1
    (title, body), kw = no_push[0]
    assert title == "yt-auto: youtube, c login broken" and kw["priority"] == 5
    assert "YOUTUBE_TOKEN" in body and "Fix: see the run log" in body


def test_zernio_check(cfg, monkeypatch):
    cfg = {**cfg, "crosspost": {"enabled": True}}
    monkeypatch.delenv("ZERNIO_API_KEY", raising=False)
    assert heal._check_zernio(cfg).startswith("skipped")
    monkeypatch.setenv("ZERNIO_API_KEY", "k")

    class Z:
        def __init__(self, key):
            pass

        def accounts(self):
            return {"tiktok": {"username": "errata55"}}
    monkeypatch.setattr("yt_auto.social.Zernio", Z)
    with pytest.raises(RuntimeError, match="instagram"):
        heal._check_zernio(cfg)


def test_kaggle_check(cfg, monkeypatch, tmp_path):
    import urllib.error
    cfg = {**cfg, "default_format": "toon"}
    monkeypatch.setenv("KAGGLE_USERNAME", "kernelkids")
    monkeypatch.setenv("KAGGLE_KEY", "k")

    class R:
        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

        def read(self):
            return b"[]"

    def refuse(req, timeout=0):
        raise urllib.error.HTTPError(req.full_url, 401, "Unauthorized", {}, None)

    def down(req, timeout=0):
        raise urllib.error.HTTPError(req.full_url, 503, "Unavailable", {}, None)
    assert heal._check_kaggle(cfg, opener=lambda req, timeout=0: R()) == "kernelkids"
    with pytest.raises(RuntimeError, match="rejected the key"):
        heal._check_kaggle(cfg, opener=refuse)
    assert heal._check_kaggle(cfg, opener=down).startswith("unverified")   # Kaggle down is not a broken login
    assert heal._check_kaggle({**cfg, "default_format": "film"}).startswith("skipped")
