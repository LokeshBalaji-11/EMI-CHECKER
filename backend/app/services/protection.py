from datetime import date, timedelta
from pathlib import Path
from typing import Any

import yaml

from app.services.bank_playbooks import _normalize

RULES_PATH = Path(__file__).parent.parent / "content" / "protection_rules.yaml"
DIRECTORY_PATH = Path(__file__).parent.parent / "content" / "destinations.json"


def load_protection_rules(path: Path | None = None) -> dict[str, Any]:
    path = path or RULES_PATH
    rules = yaml.safe_load(path.read_text(encoding="utf-8"))
    if not isinstance(rules, dict) or not rules.get("last_verified"):
        raise ValueError("Protection rules require last_verified")
    for regime in ("before_2027", "on_or_after_2027"):
        if regime not in rules.get("regimes", {}) or not rules["regimes"][regime].get("source_references"):
            raise ValueError(f"Protection regime {regime} requires source references")
    return rules


def _bank_coverage(bank: str) -> tuple[bool, str | None]:
    import json

    directory = json.loads(DIRECTORY_PATH.read_text(encoding="utf-8"))
    key = _normalize(bank)
    for item in directory:
        names = [item.get("lender", ""), *item.get("aliases", [])]
        if key in {_normalize(name) for name in names}:
            entity_type = item.get("entity_type")
            covered_types = {
                "scheduled_commercial_bank", "small_finance_bank", "payments_bank",
                "regional_rural_bank", "local_area_bank",
            }
            return entity_type in covered_types, entity_type
    return False, None


def _working_days_elapsed(start: date, end: date, holidays: set[date]) -> int:
    days = 0
    current = start + timedelta(days=1)
    while current <= end:
        if current.weekday() < 5 and current not in holidays:
            days += 1
        current += timedelta(days=1)
    return days


def _add_working_days(start: date, count: int, holidays: set[date]) -> date:
    current = start
    remaining = count
    while remaining:
        current += timedelta(days=1)
        if current.weekday() < 5 and current not in holidays:
            remaining -= 1
    return current


def fraud_timeline(transaction_date: date, report_date: date, bank: str, product: str) -> dict[str, Any]:
    if report_date < transaction_date:
        raise ValueError("report_date cannot be before transaction_date")
    rules = load_protection_rules()
    holidays = {date.fromisoformat(value) for value in rules.get("holidays", [])}
    covered, entity_type = _bank_coverage(bank)
    if transaction_date < date(2027, 1, 1):
        regime_name = "before_2027"
        regime = rules["regimes"][regime_name]
        elapsed = _working_days_elapsed(transaction_date, report_date, holidays)
        if elapsed <= regime["reporting_windows"]["zero_liability_working_days"]:
            status = "within_window"
            window = "zero_liability"
            next_action = "Report the transaction to the bank immediately and keep the acknowledgement."
        elif elapsed <= regime["reporting_windows"]["limited_liability_through_working_day"]:
            status = "limited_liability_window"
            window = "limited_liability"
            next_action = "Report immediately. Ask the bank to apply the limited-liability cap for your account type."
        else:
            status = "beyond_window"
            window = "board_policy"
            next_action = "Report immediately and request the bank's board-approved customer protection policy and written decision."
        zero_deadline = _add_working_days(transaction_date, 3, holidays)
        limited_deadline = _add_working_days(transaction_date, 7, holidays)
        limited_start = _add_working_days(transaction_date, 3, holidays) + timedelta(days=1)
        while limited_start.weekday() >= 5 or limited_start in holidays:
            limited_start += timedelta(days=1)
        temp_deadline = _add_working_days(report_date, regime["temporary_credit_working_days"], holidays)
        countdown_deadline = zero_deadline if status == "within_window" else limited_deadline if status == "limited_liability_window" else None
        countdown = _working_days_elapsed(report_date, countdown_deadline, holidays) if countdown_deadline else 0
        countdown_unit = "working days"
    else:
        regime_name = "on_or_after_2027"
        regime = rules["regimes"][regime_name]
        elapsed = (report_date - transaction_date).days
        within = elapsed <= regime["third_party_breach_zero_liability_calendar_days"]
        status = "within_window" if within else "beyond_window"
        window = "third_party_breach_zero_liability" if within else "bank_policy_may_apply"
        next_action = (
            "Report to the bank and the cybercrime portal or 1930 now; ask the bank to assess the breach type and issue written acknowledgement."
            if within else
            "Report to the bank and cybercrime portal or 1930 immediately; ask the bank to assess liability and provide its written decision."
        )
        zero_deadline = transaction_date + timedelta(days=5)
        limited_deadline = None
        limited_start = None
        temp_deadline = report_date + timedelta(days=5) if product.casefold() in regime["temporary_credit_products"] else None
        countdown_deadline = zero_deadline if within else None
        countdown = max(0, (countdown_deadline - report_date).days) if countdown_deadline else 0
        countdown_unit = "calendar days"
    resolution_deadline = report_date + timedelta(days=regime["resolution_calendar_days"])
    return {
        "bank": bank,
        "product": product,
        "entity_type": entity_type,
        "covered_by_framework": covered,
        "regime": regime_name,
        "regime_effective_from": regime.get("effective_from", "before 2027-01-01"),
        "status": status if covered else "bank_outside_framework",
        "reporting_window": window if covered else "not_covered",
        "elapsed_calendar_days": (report_date - transaction_date).days,
        "elapsed_working_days": _working_days_elapsed(transaction_date, report_date, holidays),
        "deadlines": {
            "zero_liability_report_by": zero_deadline.isoformat(),
            "limited_liability_report_by": limited_deadline.isoformat() if limited_deadline else None,
            "limited_liability_from": limited_start.isoformat() if limited_start else None,
            "temporary_credit_by": temp_deadline.isoformat() if temp_deadline else None,
            "resolution_by": resolution_deadline.isoformat(),
        },
        "reporting_countdown": {
            "value": countdown if covered else 0,
            "unit": countdown_unit,
            "deadline": countdown_deadline.isoformat() if countdown_deadline else None,
            "window": window if covered else "not_covered",
        },
        "next_action": next_action if covered else "This institution is not identified as covered in the configured bank framework. Contact it through its official channel and ask for its applicable customer-protection policy.",
        "compensation": regime.get("compensation") if regime_name == "on_or_after_2027" else None,
        "liability_rules": {
            "bank_negligence_zero_liability": regime.get("bank_negligence_zero_liability", False),
            "third_party_breach_zero_liability_within_window": regime_name == "on_or_after_2027",
        },
        "source_references": regime["source_references"],
        "last_verified": rules["last_verified"],
        "status_note": "Timing is calculated from the dates provided; the bank must determine the cause and applicable customer liability.",
        "holidays_configured": len(holidays),
    }
