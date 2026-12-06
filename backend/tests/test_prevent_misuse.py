import pytest
from fastapi.testclient import TestClient
from app.services.output import EmailCapTracker
from app.main import app

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_tracker():
    EmailCapTracker._ticket_counts.clear()
    EmailCapTracker._daily_counts.clear()
    yield

def test_prevent_misuse_weak_evidence_blocked():
    res = client.post("/v1/email/compose", json={
        "to_email": "bank@example.com",
        "recipient_name": "Grievance Officer",
        "subject": "Dispute Notice",
        "body": "Please refund my fees.",
        "evidence_grade": "Weak",
        "attestation_true": True
    })
    assert res.status_code == 400
    err = res.json()["error"]
    assert err["code"] == "WEAK_EVIDENCE"

def test_prevent_misuse_missing_attestation():
    res = client.post("/v1/email/compose", json={
        "to_email": "bank@example.com",
        "recipient_name": "Grievance Officer",
        "subject": "Dispute Notice",
        "body": "Please refund my fees.",
        "evidence_grade": "Moderate",
        "attestation_true": False
    })
    assert res.status_code == 400
    err = res.json()["error"]
    assert err["code"] == "ATTESTATION_REQUIRED"

def test_prevent_misuse_email_cap_per_ticket():
    ticket_id = "ticket-cap-123"
    for i in range(5):
        res = client.post("/v1/email/compose", json={
            "to_email": "bank@example.com",
            "recipient_name": "Grievance Officer",
            "subject": f"Notice {i+1}",
            "body": "Refund fees.",
            "evidence_grade": "Strong",
            "attestation_true": True,
            "contact_source_checked": True,
            "manual_contact": True,
            "contact_source_url": "https://example.com",
            "ticket_id": ticket_id
        })
        assert res.status_code == 200

    res_over = client.post("/v1/email/compose", json={
        "to_email": "bank@example.com",
        "recipient_name": "Grievance Officer",
        "subject": "Notice 6",
        "body": "Refund fees.",
        "evidence_grade": "Strong",
        "attestation_true": True,
        "contact_source_checked": True,
        "manual_contact": True,
        "contact_source_url": "https://example.com",
        "ticket_id": ticket_id
    })
    assert res_over.status_code == 429
    assert res_over.json()["error"]["code"] == "EMAIL_CAP_EXCEEDED"

def test_report_abuse():
    res_abuse = client.post("/v1/abuse/report", json={
        "ticket_id": "t-123",
        "lender_name": "Axis Bank",
        "reason": "Spam dispute"
    })
    assert res_abuse.status_code == 201
    assert res_abuse.json()["status"] == "reported"
