from datetime import date

from fastapi.testclient import TestClient

from app.main import app
from app.models.domain import LoanDetails, SourceRef, Statement, Transaction
from app.models.llm import ComplaintDraftRequest
from app.models.scoring import EvidenceScoreRequest
from app.models.verification import VerifyRequest
from app.services.output import EmailComposeRequest, EvidencePackRequest

client = TestClient(app)

def test_end_to_end_flow() -> None:
    # 1. Extract / Statement setup
    stmt = Statement(
        account_number_masked="******1234",
        bank_name="Test Bank",
        loans=[LoanDetails(emi_amount=5000.0, due_day=5, fee_cap=500.0, mandate_status="ACTIVE", source_ref=SourceRef(raw_snippet="loan"))],
        transactions=[
            Transaction(date=date(2023, 1, 5), amount=-5000.0, description="EMI Paid", balance=10000.0, type="DEBIT", source_ref=SourceRef(raw_snippet="tx1")),
            Transaction(date=date(2023, 1, 6), amount=-1000.0, description="Excess Fee", balance=9000.0, type="DEBIT", source_ref=SourceRef(raw_snippet="tx2"))
        ],
        source_ref=SourceRef(raw_snippet="stmt.csv")
    )

    # 2. Verify
    verify_req = VerifyRequest(statement=stmt)
    v_res = client.post("/v1/verify", json=verify_req.model_dump(mode="json"))
    assert v_res.status_code == 200
    verification_data = v_res.json()

    # 3. Score
    score_req = EvidenceScoreRequest(statement=stmt, has_payment_proof=True)
    s_res = client.post("/v1/evidence/score", json=score_req.model_dump(mode="json"))
    assert s_res.status_code == 200
    score_data = s_res.json()

    # 4. Draft Complaint
    draft_req = ComplaintDraftRequest(
        verdict=verification_data["verdict"],
        bank_name=stmt.bank_name,
        account_masked=stmt.account_number_masked,
        disputed_amount=500.0,
        reasons=verification_data["reasons"]
    )
    d_res = client.post("/v1/complaint/draft", json=draft_req.model_dump(mode="json"))
    assert d_res.status_code == 200

    # 5. Evidence Pack PDF
    pack_req = EvidencePackRequest(
        statement=stmt,
        verification=verification_data,
        score=score_data
    )
    p_res = client.post("/v1/evidence/pack", json=pack_req.model_dump(mode="json"))
    assert p_res.status_code == 200
    assert p_res.headers["content-type"] == "application/pdf"

    # 6. Email Compose
    email_req = EmailComposeRequest(
        to_email="grievance@testbank.com",
        recipient_name="Grievance Officer",
        subject="Dispute Notice",
        body="Please review attached.",
        attestation_true=True,
        contact_source_checked=True,
        manual_contact=True,
        contact_source_url="https://testbank.com"
    )
    e_res = client.post("/v1/email/compose", json=email_req.model_dump(mode="json"))
    assert e_res.status_code == 200
    assert "raw_mime_base64url" in e_res.json()
