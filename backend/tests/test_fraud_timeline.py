from datetime import date
from pathlib import Path

import yaml

from app.services import protection
from app.services.protection import fraud_timeline


def test_transaction_on_december_31_uses_old_regime() -> None:
    result = fraud_timeline(date(2026, 12, 31), date(2027, 1, 1), "SBI", "debit_card")
    assert result["regime"] == "before_2027"
    assert result["status"] == "within_window"
    assert result["deadlines"]["temporary_credit_by"]


def test_transaction_on_january_1_uses_new_regime() -> None:
    result = fraud_timeline(date(2027, 1, 1), date(2027, 1, 6), "HDFC Bank", "credit_card")
    assert result["regime"] == "on_or_after_2027"
    assert result["status"] == "within_window"
    assert result["deadlines"]["temporary_credit_by"] == "2027-01-11"
    assert result["compensation"]["rate_percent"] == 85


def test_late_new_regime_report_is_beyond_window() -> None:
    result = fraud_timeline(date(2027, 1, 1), date(2027, 1, 8), "ICICI", "credit_card")
    assert result["status"] == "beyond_window"
    assert result["deadlines"]["temporary_credit_by"] == "2027-01-13"


def test_uncovered_institution_is_identified() -> None:
    result = fraud_timeline(date(2027, 1, 1), date(2027, 1, 2), "Unknown Bank", "savings")
    assert result["covered_by_framework"] is False
    assert result["status"] == "bank_outside_framework"
    assert "not identified as covered" in result["next_action"]


def test_working_day_holiday_list_is_configurable(tmp_path: Path, monkeypatch: object) -> None:
    rules = protection.load_protection_rules()
    rules["holidays"] = ["2027-01-04"]
    rules_path = tmp_path / "rules.yaml"
    rules_path.write_text(yaml.safe_dump(rules), encoding="utf-8")
    monkeypatch.setattr(protection, "RULES_PATH", rules_path)
    result = fraud_timeline(date(2026, 12, 31), date(2027, 1, 5), "SBI", "debit_card")
    assert result["elapsed_working_days"] == 2
    assert result["status"] == "within_window"


def test_late_old_regime_report_moves_to_board_policy() -> None:
    result = fraud_timeline(date(2026, 12, 1), date(2026, 12, 15), "SBI", "debit_card")
    assert result["regime"] == "before_2027"
    assert result["status"] == "beyond_window"
    assert result["reporting_window"] == "board_policy"
