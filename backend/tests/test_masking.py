from app.core.masking import (
    mask_aadhaar,
    mask_account_number,
    mask_email,
    mask_pan,
    mask_phone,
    mask_upi,
)


def test_mask_account_number() -> None:
    assert mask_account_number("1234567890") == "******7890"
    assert mask_account_number("1234") == "****"
    assert mask_account_number("12") == "**"

def test_mask_phone() -> None:
    assert mask_phone("+91-9876543210") == "********3210"
    assert mask_phone("1234") == "****"
    assert mask_phone("12") == "**"

def test_mask_email() -> None:
    assert mask_email("john.doe@example.com") == "j*******@example.com"
    assert mask_email("a@example.com") == "*@example.com"
    assert mask_email("no-at-sign") == "**********"

def test_mask_pan() -> None:
    assert mask_pan("ABCDE1234F") == "******234F"
    assert mask_pan("AB12") == "****"

def test_mask_aadhaar() -> None:
    assert mask_aadhaar("1234 5678 9012") == "********9012"
    assert mask_aadhaar("1234") == "****"

def test_mask_upi() -> None:
    assert mask_upi("john.doe@okhdfcbank") == "jo******@okhdfcbank"
    assert mask_upi("ab@upi") == "**@upi"
    assert mask_upi("no-at-sign") == "**********"
