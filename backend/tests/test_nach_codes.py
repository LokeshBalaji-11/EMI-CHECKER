import pytest
from app.services.nach_codes import NachCodeService
from app.services.extraction import ExtractionService
from app.models.domain import Statement, SmsAlert

def test_nach_code_categories() -> None:
    # Customer cause (01)
    res_01 = NachCodeService.lookup("01")
    assert res_01["cause_category"] == "customer"
    assert "Insufficient" in res_01["plain_language_meaning"]

    # Lender cause (15)
    res_15 = NachCodeService.lookup("15")
    assert res_15["cause_category"] == "lender"
    assert "Mandate" in res_15["plain_language_meaning"]

    # Bank cause (59)
    res_59 = NachCodeService.lookup("59")
    assert res_59["cause_category"] == "bank"
    assert "Technical" in res_59["plain_language_meaning"]

    # Duplicate cause (57)
    res_57 = NachCodeService.lookup("57")
    assert res_57["cause_category"] == "duplicate"
    assert "Duplicate" in res_57["plain_language_meaning"]

    # Bank cause (04)
    res_04 = NachCodeService.lookup("04")
    assert res_04["cause_category"] == "bank"

    # Customer cause (13, 14, 27, 61, 68)
    for code in ["13", "14", "27", "61", "68"]:
        res = NachCodeService.lookup(code)
        assert res["cause_category"] in ("customer", "bank")


def test_missing_code_handling() -> None:
    res = NachCodeService.lookup(None)
    assert res["code"] == "reason_unknown"
    assert res["cause_category"] == "unknown"
    
    processed = NachCodeService.process_transaction_or_sms("NACH transaction failed without code")
    assert processed["reason_code"] == "reason_unknown"
    assert processed["cause_category"] == "unknown"
    assert "ask the lender to state the return reason code in writing" in processed["recommended_claim"].lower()


def test_reject_versus_return() -> None:
    # Return message
    ret_msg = "NACH Return Code 01 Insufficient Funds"
    ret_info = NachCodeService.process_transaction_or_sms(ret_msg, is_reject=False)
    assert ret_info["is_reject"] is False
    assert ret_info["reason_code"] == "01"

    # Reject message
    rej_msg = "NACH Reject Reason Code 15 Mandate Invalid"
    rej_info = NachCodeService.process_transaction_or_sms(rej_msg, is_reject=True)
    assert rej_info["is_reject"] is True
    assert rej_info["reason_code"] == "15"

    # Implicit reject detection from text
    implicit_rej = NachCodeService.process_transaction_or_sms("NACH mandate setup rejected with code 14")
    assert implicit_rej["is_reject"] is True
    assert implicit_rej["reason_code"] == "14"


def test_refund_rules_for_lender_and_duplicate() -> None:
    # Lender cause (15) supports refund even when balance was low
    info_15 = NachCodeService.process_transaction_or_sms("NACH Return Code 15")
    assert info_15["cause_category"] == "lender"
    assert info_15["supports_refund"] is True

    # Duplicate cause (57) supports refund even when balance was low
    info_57 = NachCodeService.process_transaction_or_sms("NACH Return Code 57 Duplicate")
    assert info_57["cause_category"] == "duplicate"
    assert info_57["supports_refund"] is True

    # Customer cause (01) does not inherently support lender refund (due to low balance)
    info_01 = NachCodeService.process_transaction_or_sms("NACH Return Code 01 Insufficient funds")
    assert info_01["cause_category"] == "customer"
    assert info_01["supports_refund"] is False


def test_sms_extraction_with_nach() -> None:
    sms = ExtractionService.parse_sms(
        sender="HDFC-BANK",
        message="NACH Return: Code 15, Mandate Cancelled. Rs. 5000 failed.",
        timestamp="2026-03-05T10:00:00Z"
    )
    assert sms.reason_code == "15"
    assert sms.cause_category == "lender"
    assert sms.supports_refund is True
