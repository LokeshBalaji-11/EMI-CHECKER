import pytest
from fastapi.testclient import TestClient
from datetime import date
from app.main import app
from app.models.verification import VerifyRequest, StatementLine
from app.models.scoring import EvidenceScoreRequest
from app.models.domain import Statement, SourceRef, LoanDetails
from app.services.grievance import GrievanceService

client = TestClient(app)

def test_tier_1_verification_flags() -> None:
    req = VerifyRequest(
        institution_type="nbfc",
        statement_lines=[
            StatementLine(date="2026-01-01", description="Penal charge levied", amount=500.0, is_penal=True),
            StatementLine(date="2026-01-02", description="GST on penal charge", amount=90.0, is_penal=False, gst_amount=90.0),
            StatementLine(date="2026-01-03", description="Penal interest compounding applied", amount=200.0, is_penal=True),
            StatementLine(date="2026-01-04", description="Bounce fee charged against balance", amount=590.0, is_penal=False),
            StatementLine(date="2026-01-05", description="Unknown misc fee item", amount=150.0, is_penal=False),
        ],
        has_agreement=False,
        has_kfs=False,
        has_schedule_of_charges=False
    )
    res = client.post("/v1/verify", json=req.model_dump(mode="json"))
    assert res.status_code == 200
    data = res.json()
    assert data["evidence_tier"] == 1
    
    finding_codes = [f["code"] for f in data["findings"]]
    assert "PENAL_CHARGE_LEVIED" in finding_codes
    assert "GST_ON_PENAL_CHARGE" in finding_codes
    assert "PENAL_INTEREST_COMPOUNDING" in finding_codes
    assert "BOUNCE_FEE_AGAINST_BALANCE" in finding_codes
    assert "POSSIBLE_UNDISCLOSED_FEE" in finding_codes

    # Check "possible" wording rule
    possible_finding = next(f for f in data["findings"] if f["code"] == "POSSIBLE_UNDISCLOSED_FEE")
    assert "possible" in possible_finding["message"].lower()
    assert possible_finding["confidence"] == "Possible"


def test_tier_2_unlocks_and_scoring() -> None:
    # Verify request with Tier 2 documents (Agreement, KFS, Schedule of charges)
    req = VerifyRequest(
        institution_type="nbfc",
        statement_lines=[
            StatementLine(date="2026-01-01", description="Late penalty fee", amount=1000.0, is_penal=True)
        ],
        has_agreement=True,
        has_kfs=True,
        has_schedule_of_charges=True
    )
    res = client.post("/v1/verify", json=req.model_dump(mode="json"))
    assert res.status_code == 200
    data = res.json()
    assert data["evidence_tier"] == 2
    
    finding_codes = [f["code"] for f in data["findings"]]
    assert "UNDISCLOSED_FEE_OR_KFS_MISMATCH" in finding_codes

    # Test scoring with Tier 2 documents and statement
    stmt = Statement(
        account_number_masked="******1234",
        bank_name="Test Bank",
        loans=[LoanDetails(emi_amount=5000.0, due_day=5, fee_cap=500.0, mandate_status="ACTIVE", source_ref=SourceRef(raw_snippet="loan"))],
        source_ref=SourceRef(raw_snippet="stmt.csv")
    )
    score_req = EvidenceScoreRequest(
        statement=stmt,
        has_agreement=True,
        has_kfs=True,
        has_schedule_of_charges=True,
        has_payment_proof=True
    )
    score_res = client.post("/v1/evidence/score", json=score_req.model_dump(mode="json"))
    assert score_res.status_code == 200
    score_data = score_res.json()
    # Tier 2 bonuses should result in higher completeness and stronger grade
    assert score_data["completeness"] >= 25
    assert score_data["grade"] in ("Moderate", "Strong")


def test_lender_directory_schedule_of_charges_url() -> None:
    contact = GrievanceService.resolve_contact("HDFC Bank")
    assert contact.schedule_of_charges_url is not None
    assert "hdfcbank.com" in contact.schedule_of_charges_url
