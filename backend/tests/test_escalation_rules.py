from pathlib import Path

import pytest

from app.services.escalation import get_escalation_rules, load_escalation_rules


@pytest.mark.parametrize("entity", ["scheduled_commercial_bank", "small_finance_bank", "payments_bank", "regional_rural_bank", "local_area_bank"])
def test_rbi_framework_covered_bank_types(entity: str) -> None:
    assert get_escalation_rules(entity)["applicable"] is True


@pytest.mark.parametrize("category", ["general", "unauthorised_electronic_transaction", "chargeback", "fraud"])
def test_escalation_category_windows(category: str) -> None:
    rules = get_escalation_rules("scheduled_commercial_bank", category)
    assert rules["wait_days"] == 30
    assert rules["filing_window_days"] == 90
    assert rules["longer_timeline_may_apply"] is (category != "general")


@pytest.mark.parametrize("entity", ["housing_finance_company", "small_nbfc", "unknown"])
def test_out_of_scheme_entity_types(entity: str) -> None:
    assert get_escalation_rules(entity)["applicable"] is False


def test_rules_return_source_and_channels() -> None:
    rules = get_escalation_rules("payments_bank", "fraud")
    assert rules["channels"]
    assert rules["source_url"]


def test_loader_rejects_missing_source_and_date(tmp_path: Path) -> None:
    path = tmp_path / "escalation.yaml"
    path.write_text("scheme: test\n", encoding="utf-8")
    with pytest.raises(ValueError):
        load_escalation_rules(path)
