import json
from pathlib import Path

import pytest

from app.services.bank_playbooks import get_bank_playbook, load_bank_playbooks


def test_loader_rejects_missing_source_or_date(tmp_path: Path) -> None:
    item = {"bank": "Example", "covered_by_rbi_framework": True}
    path = tmp_path / "playbooks.json"
    path.write_text(json.dumps([item]), encoding="utf-8")
    with pytest.raises(ValueError):
        load_bank_playbooks(path)


def test_conflicts_are_kept_and_exposed() -> None:
    result = get_bank_playbook("SBI")
    assert result.conflicts
    assert result.verification_status == "unverified"
    assert all(channel.source_url and channel.last_verified for channel in result.channels)


def test_unknown_bank_falls_back_to_generic_steps() -> None:
    result = get_bank_playbook("Unlisted Bank")
    assert result.found is False
    assert result.generic_steps
    assert result.phishing_report_email is None


def test_known_bank_without_playbook_has_official_directory_pointer() -> None:
    result = get_bank_playbook("Axis Bank")
    assert result.found is False
    assert result.official_fraud_page_url

