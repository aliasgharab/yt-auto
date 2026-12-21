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
    assert toon.tcfg({})["modal"] == {"voice": True, "render": True, "month_cap_usd": 20}
    t = toon.tcfg({"toon": {"modal": {"render": False}}})
    assert t["modal"]["render"] is False and t["modal"]["voice"] is True


def test_spend_limit_refusal_disables_modal_for_the_run(tmp_path, monkeypatch):
    assert toon_modal.refused("Error: Workspace ac-x has exceeded its spend limit") == "spend limit"
    assert toon_modal.refused("CUDA out of memory") is None
    monkeypatch.setitem(toon_modal._REFUSED, "why", "Workspace has exceeded its spend limit")
    ok, why = toon_modal.available(20, {"MODAL": "modal", "MODAL_TOKEN_ID": "a", "MODAL_TOKEN_SECRET": "b"}, tmp_path)
    assert not ok and "spend limit" in why
