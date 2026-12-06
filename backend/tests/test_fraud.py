from datetime import date

from fastapi.testclient import TestClient

from app.main import app
from app.models.domain import SourceRef, Statement, Transaction
from app.models.fraud import MessageFraudRequest, PaymentProofRequest

client = TestClient(app)

def test_fraud_payment_proof_genuine() -> None:
    stmt = Statement(
        account_number_masked="******1234",
        bank_name="Bank",
        transactions=[
            Transaction(
                date=date(2023, 1, 1),
                amount=-5000.0,
                description="EMI",
                type="DEBIT",
                source_ref=SourceRef(raw_snippet="tx")
            )
        ],
        source_ref=SourceRef(raw_snippet="stmt")
    )
    req = PaymentProofRequest(
        statement=stmt,
        proof_text="Paid successfully",
        proof_reference_number="REF123",
        proof_amount=-5000.0,
        proof_date="2023-01-01"
    )
    response = client.post("/v1/fraud/payment-proof", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "LOW"

def test_fraud_payment_proof_fake() -> None:
    stmt = Statement(
        account_number_masked="******1234",
        bank_name="Bank",
        transactions=[],
        source_ref=SourceRef(raw_snippet="stmt")
    )
    req = PaymentProofRequest(
        statement=stmt,
        proof_text="Edited receipt with photoshop",
        proof_reference_number=None,
        proof_amount=9999.0,
        proof_date="2023-01-01"
    )
    response = client.post("/v1/fraud/payment-proof", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] in ["HIGH", "CRITICAL"]

def test_fraud_message_phishing() -> None:
    req = MessageFraudRequest(
        message="Your EMI is overdue! Pay immediate via http://bit.ly/fake-upi",
        sender="UNKNOWN",
        urls=["http://bit.ly/fake-upi"]
    )
    response = client.post("/v1/fraud/message", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert data["risk_score"] > 50
