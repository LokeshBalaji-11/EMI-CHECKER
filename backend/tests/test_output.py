from datetime import date

from fastapi.testclient import TestClient

from app.main import app
from app.models.domain import SourceRef, Statement
from app.models.scoring import ScoreBreakdown
from app.models.verification import VerifyResponse
from app.services.output import (
    EmailComposeRequest,
    EvidencePackRequest,
    IcsReminderRequest,
)

client = TestClient(app)

def test_evidence_pack_pdf() -> None:
    req = EvidencePackRequest(
        statement=Statement(account_number_masked="******1234", bank_name="Bank", source_ref=SourceRef(raw_snippet="s")),
        verification=VerifyResponse(verdict="LEGITIMATE", refund_amount=0.0),
        score=ScoreBreakdown(source_reliability=40, corroboration=25, completeness=20, integrity=15, total=100, grade="Strong", allowed_next_action="None")
    )
    response = client.post("/v1/evidence/pack", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    assert "application/pdf" in response.headers["content-type"]
    assert b"CUSTOMER COMPLAINT BRIEF" in response.content

def test_email_compose_comprehensive() -> None:
    # Test weak evidence blocking
    req_weak = EmailComposeRequest(
        to_email="grievance@bank.com",
        recipient_name="Officer",
        subject="Dispute Notice",
        body="Please refund loan 1234 due on 2026-01-05 EMI 5000 balance 12000 attempt failed fee 590 refund claim 590 purpose wrongful charge. Request complaint reference number and reply within 30 days.",
        evidence_grade="Weak",
        attestation_true=True
    )
    res = client.post("/v1/email/compose", json=req_weak.model_dump(mode="json"))
    assert res.status_code == 400
    assert "WEAK_EVIDENCE" in res.text

    # Test missing attestation blocking
    req_no_attest = EmailComposeRequest(
        to_email="grievance@bank.com",
        recipient_name="Officer",
        subject="Dispute Notice",
        body="Please refund.",
        evidence_grade="Moderate",
        attestation_true=False
    )
    res = client.post("/v1/email/compose", json=req_no_attest.model_dump(mode="json"))
    assert res.status_code == 400
    assert "ATTESTATION_REQUIRED" in res.text

    # Test success with ticket_id, attachment, and threading headers
    import base64
    pdf_b64 = base64.b64encode(b"PDF DATA").decode("ascii")
    req_success = EmailComposeRequest(
        to_email="grievance@bank.com",
        recipient_name="Officer",
        subject="Dispute Notice",
        body="Please refund loan 1234 due on 2026-01-05 EMI 5000 balance 12000 attempt failed fee 590 refund claim 590 purpose wrongful charge. Request complaint reference number and reply within 30 days.",
        pdf_attachment_bytes=pdf_b64,
        evidence_grade="Strong",
        attestation_true=True,
        contact_source_checked=True,
        manual_contact=True,
        contact_source_url="https://bank.com",
        ticket_id="8492",
        in_reply_to="<orig@bank.com>",
        references="<orig@bank.com>"
    )
    res = client.post("/v1/email/compose", json=req_success.model_dump(mode="json"))
    assert res.status_code == 200
    data = res.json()
    assert "[ClearEMI-Ref 8492]" in data["subject"]
    assert "gmail_compose_url" in data
    assert "mailto_link" in data
    assert "raw_mime_base64url" in data
    assert "mail.google.com" in data["gmail_compose_url"]
    assert data["mailto_link"].startswith("mailto:")

def test_reminders_ics() -> None:
    req = IcsReminderRequest(next_emi_date=date(2026, 1, 10), escalation_days=30)
    response = client.post("/v1/reminders/ics", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    assert "text/calendar" in response.headers["content-type"]
    assert b"BEGIN:VCALENDAR" in response.content
    assert b"EMI Due Date Reminder" in response.content
