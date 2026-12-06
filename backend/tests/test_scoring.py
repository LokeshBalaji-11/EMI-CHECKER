from fastapi.testclient import TestClient

from app.main import app
from app.models.domain import LoanDetails, SmsAlert, SourceRef, Statement
from app.models.scoring import EvidenceScoreRequest

client = TestClient(app)

def test_score_strong_evidence() -> None:
    req = EvidenceScoreRequest(
        statement=Statement(
            account_number_masked="******1234",
            bank_name="Test Bank",
            loans=[LoanDetails(emi_amount=5000.0, due_day=5, fee_cap=500.0, mandate_status="ACTIVE", source_ref=SourceRef(raw_snippet="loan"))],
            source_ref=SourceRef(raw_snippet="stmt.pdf")
        ),
        sms_alerts=[SmsAlert(sender="HDFC", timestamp="2023-01-01", message="debited", source_ref=SourceRef(raw_snippet="sms"))],
        has_payment_proof=True
    )
    response = client.post("/v1/evidence/score", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert data["grade"] == "Strong"
    assert data["total"] >= 80

def test_score_insufficient_evidence() -> None:
    req = EvidenceScoreRequest(
        statement=None,
        sms_alerts=[],
        has_payment_proof=False
    )
    response = client.post("/v1/evidence/score", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert data["grade"] == "Insufficient"
    assert data["total"] < 35
    assert len(data["improvements"]) > 0
