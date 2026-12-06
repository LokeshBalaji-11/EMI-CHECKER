from datetime import date
from decimal import Decimal

from fastapi.testclient import TestClient

from app.main import app
from app.models.domain import LoanDetails, SourceRef, Statement, Transaction
from app.models.verification import VerifyRequest

client = TestClient(app)

def test_verify_legitimate() -> None:
    req = VerifyRequest(
        statement=Statement(
            account_number_masked="******1234",
            bank_name="Test Bank",
            loans=[
                LoanDetails(
                    emi_amount=5000.0,
                    due_day=5,
                    fee_cap=500.0,
                    mandate_status="ACTIVE",
                    source_ref=SourceRef(page=1, line=1, raw_snippet="Loan EMI 5000")
                )
            ],
            transactions=[
                Transaction(
                    date=date(2023, 1, 5),
                    amount=-5000.0,
                    description="EMI Payment",
                    balance=10000.0,
                    type="DEBIT",
                    source_ref=SourceRef(page=1, line=2, raw_snippet="2023-01-05,-5000,EMI Payment")
                )
            ],
            source_ref=SourceRef(raw_snippet="stmt.pdf")
        )
    )
    response = client.post("/v1/verify", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert data["verdict"] == "LEGITIMATE"

def test_verify_duplicate_debit() -> None:
    req = VerifyRequest(
        statement=Statement(
            account_number_masked="******1234",
            bank_name="Test Bank",
            loans=[
                LoanDetails(
                    emi_amount=5000.0,
                    due_day=5,
                    fee_cap=500.0,
                    mandate_status="ACTIVE",
                    source_ref=SourceRef(page=1, line=1, raw_snippet="Loan EMI 5000")
                )
            ],
            transactions=[
                Transaction(
                    date=date(2023, 1, 5),
                    amount=-5000.0,
                    description="EMI Payment",
                    balance=10000.0,
                    type="DEBIT",
                    source_ref=SourceRef(page=1, line=2, raw_snippet="tx1")
                ),
                Transaction(
                    date=date(2023, 1, 5),
                    amount=-5000.0,
                    description="EMI Payment Dup",
                    balance=5000.0,
                    type="DEBIT",
                    source_ref=SourceRef(page=1, line=3, raw_snippet="tx2")
                )
            ],
            source_ref=SourceRef(raw_snippet="stmt.pdf")
        )
    )
    response = client.post("/v1/verify", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert data["verdict"] == "WRONGFUL"
    assert data["refund_amount"] == 5000.0

def test_verify_excess_charge() -> None:
    req = VerifyRequest(
        statement=Statement(
            account_number_masked="******1234",
            bank_name="Test Bank",
            loans=[
                LoanDetails(
                    emi_amount=5000.0,
                    due_day=5,
                    fee_cap=500.0,
                    mandate_status="ACTIVE",
                    source_ref=SourceRef(page=1, line=1, raw_snippet="Loan")
                )
            ],
            transactions=[
                Transaction(
                    date=date(2023, 1, 5),
                    amount=-800.0,
                    description="Excess fee charge",
                    balance=10000.0,
                    type="DEBIT",
                    source_ref=SourceRef(page=1, line=2, raw_snippet="fee")
                )
            ],
            source_ref=SourceRef(raw_snippet="stmt.pdf")
        ),
        gst_rate=Decimal("0.18")
    )
    response = client.post("/v1/verify", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert data["verdict"] == "EXCESS_CHARGE"
    # Excess fee = 800 - 500 = 300. GST = 300 * 0.18 = 54. Total refund = 354.0
    assert data["refund_amount"] == 354.0

def test_verify_missing_data() -> None:
    req = VerifyRequest(
        statement=Statement(
            account_number_masked="******1234",
            bank_name="Test Bank",
            loans=[],
            transactions=[],
            source_ref=SourceRef(raw_snippet="stmt.pdf")
        )
    )
    response = client.post("/v1/verify", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert data["verdict"] == "NEEDS_REVIEW"
    assert "loan_details" in data["missing_data"]
