from yt_auto import toon, toon_modal
from yt_auto.toon_kaggle import KaggleError


def test_budget_ok_under_cap():
    ok, why = toon_modal.budget_verdict({"metered_cost": "3.21", "billed_cost": "0E-8"}, 20)
    assert ok and "$3.21" in why


def test_budget_refuses_any_billed_amount():
    ok, why = toon_modal.budget_verdict({"metered_cost": "1", "billed_cost": "0.01"}, 20)
    assert not ok and "billed" in why


def test_budget_refuses_at_cap():
    assert not toon_modal.budget_verdict({"metered_cost": "20.00", "billed_cost": "0"}, 20)[0]


def test_budget_fails_closed_on_missing_keys():
    assert not toon_modal.budget_verdict({}, 20)[0]
    assert not toon_modal.budget_verdict({"metered_cost": "0"}, 20)[0]


def test_budget_refuses_unreadable():
    assert not toon_modal.budget_verdict({"metered_cost": "n/a"}, 20)[0]


def test_has_token(tmp_path):
    assert toon_modal.has_token({"MODAL_TOKEN_ID": "a", "MODAL_TOKEN_SECRET": "b"}, tmp_path)
    assert not toon_modal.has_token({}, tmp_path)
    (tmp_path / ".modal.toml").write_text("[p]\n")
    assert toon_modal.has_token({}, tmp_path)


def test_available_without_cli(tmp_path, monkeypatch):
    monkeypatch.setattr(toon_modal.shutil, "which", lambda _: None)
    ok, why = toon_modal.available(20, {}, tmp_path)
    assert not ok and "CLI" in why


def test_unreadable_bill_means_no_modal(tmp_path, monkeypatch):
    def boom():
        raise RuntimeError("network")
    monkeypatch.setattr(toon_modal, "month_summary", boom)
    ok, why = toon_modal.available(20, {"MODAL": "modal", "MODAL_TOKEN_ID": "a", "MODAL_TOKEN_SECRET": "b"}, tmp_path)
    assert not ok and "bill" in why


def test_modal_error_falls_into_kaggle_handlers():
    assert issubclass(toon_modal.ModalError, KaggleError)


def test_tcfg_modal_defaults_and_override():
    assert toon.tcfg({})["modal"] == {"voice": False, "render": False, "month_cap_usd": 9.5}   # owner, 2026-12-29: off
    t = toon.tcfg({"toon": {"modal": {"render": True}}})
    assert t["modal"]["render"] is True and t["modal"]["voice"] is False


def test_modal_is_off_in_the_shipped_config():
    from yt_auto.config import load_config
    modal = toon.tcfg(load_config())["modal"]
    assert modal["voice"] is False and modal["render"] is False


def test_spend_limit_refusal_disables_modal_for_the_run(tmp_path, monkeypatch):
    assert toon_modal.refused("Error: Workspace ac-x has exceeded its spend limit") == "spend limit"
    assert toon_modal.refused("CUDA out of memory") is None
    monkeypatch.setitem(toon_modal._REFUSED, "why", "Workspace has exceeded its spend limit")
    ok, why = toon_modal.available(20, {"MODAL": "modal", "MODAL_TOKEN_ID": "a", "MODAL_TOKEN_SECRET": "b"}, tmp_path)
    assert not ok and "spend limit" in why


# ---------------------------------------------------------------- usage meter

import calendar as _cal
import json as _json
import time as _time

DEC10 = _cal.timegm((2026, 12, 10, 12, 0, 0))


def test_app_id_from_modal_run_output():
    out = "✓ Initialized. View run at https://modal.com/apps/kernelkids6/main/ap-qXJo76fGPMbEzL3hMonC3n\n✓ App completed."
    assert toon_modal.app_id(out) == "ap-qXJo76fGPMbEzL3hMonC3n"
    assert toon_modal.app_id("no id here") is None


def test_reconcile_sums_rows_per_app():
    entries = [{"app_id": "ap-aaaaaaaaaaaa", "cost": None}, {"app_id": "ap-bbbbbbbbbbbb", "cost": None}, {"app_id": None}]
    rows = [{"object_id": "ap-aaaaaaaaaaaa", "cost": "0.05"}, {"object_id": "ap-aaaaaaaaaaaa", "cost": "0.03"},
            {"object_id": "ap-zzzzzzzzzzzz", "cost": "9"}]
    assert toon_modal.reconcile(entries, rows) == 1
    assert entries[0]["cost"] == 0.08 and entries[1]["cost"] is None


def test_status_line_and_no_alert_within_estimate():
    e = [{"ts": DEC10, "slug": "a", "cost": 0.18}, {"ts": DEC10, "slug": "b", "cost": 0.2}, {"ts": DEC10, "slug": "b", "cost": None}]
    line, alerts = toon_modal.status(e, 0.4, DEC10, 9.5)
    assert "2 video(s)" in line and "avg $0.19/video" in line and "est $0.15-0.25" in line and "$0.00 billed" in line
    assert alerts == []


def test_status_alerts_over_estimate_and_pace():
    e = [{"ts": DEC10, "slug": s, "cost": 0.5} for s in "abc"]
    _, alerts = toon_modal.status(e, 4.0, DEC10, 9.5)    # $4 by day 10 -> pace $12.40 > 9.5
    assert {k for k, _ in alerts} == {"over_estimate", "pace"}


def test_status_ignores_last_month():
    e = [{"ts": DEC10 - 40 * 86400, "slug": "old", "cost": 5.0}]
    line, alerts = toon_modal.status(e, 0.0, DEC10, 9.5)
    assert "0 video(s)" in line and alerts == []


def test_update_meter_reconciles_and_alerts_once(tmp_path, monkeypatch):
    from yt_auto import notify
    sent = []
    monkeypatch.setattr(notify, "alert", lambda t, m: sent.append(m))
    toon_modal.record("voice", "a", "ap-aaaaaaaaaaaa", root=tmp_path, now=_time.time())
    toon_modal.record("voice", "b", "ap-bbbbbbbbbbbb", root=tmp_path, now=_time.time())

    class P:
        returncode = 0

        def __init__(self, cmd):
            rows = [{"object_id": "ap-aaaaaaaaaaaa", "cost": "0.9"}, {"object_id": "ap-bbbbbbbbbbbb", "cost": "0.7"}]
            self.stdout = _json.dumps(rows if "this month" in cmd else [])
    monkeypatch.setattr(toon_modal.subprocess, "run", lambda cmd, **k: P(cmd))
    monkeypatch.setattr(toon_modal, "month_summary", lambda: {"metered_cost": "1.6", "billed_cost": "0"})
    monkeypatch.delenv("GITHUB_ACTIONS", raising=False)
    line = toon_modal.update_meter(9.5, root=tmp_path)
    assert "avg $0.80/video" in line
    m = toon_modal.load_meter(tmp_path / "budget/modal.json")
    assert m["status"] == line and any(k.endswith(":over_estimate") for k in m["alerted"])
    n = len(sent)
    toon_modal.update_meter(9.5, root=tmp_path)          # same month: no repeat alert
    assert len(sent) == n >= 1
