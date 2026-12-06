import pytest
from datetime import date
from app.services.output import OutputBuilderService, EvidencePackRequest
from app.models.domain import Statement, LoanDetails, SourceRef
from app.models.verification import VerifyResponse
from app.models.scoring import ScoreBreakdown

def test_customer_complaint_brief_pdf():
    stmt = Statement(
        account_number_masked="******1234",
        bank_name="Axis Bank",
        loans=[],
        transactions=[],
        source_ref=SourceRef(raw_snippet="stmt.csv")
    )
    ver = VerifyResponse(
        verdict="EXCESS_CHARGE",
        reasons=["Charged excess bounce fee."],
        refund_amount=590.0
    )
    score = ScoreBreakdown(
        total=85,
        grade="Strong",
        breakdown={},
        source_reliability=10,
        corroboration=10,
        completeness=10,
        integrity=10,
        allowed_next_action="SEND_ACCUSATION"
    )
    
    req = EvidencePackRequest(
        statement=stmt,
        verification=ver,
        score=score,
        scheduled_emi=5000.0,
        account_balance=12000.0,
        disputed_charge=590.0,
        institution_type="bank"
    )
    
    pdf_bytes = OutputBuilderService.generate_pdf_summary(req)
    content = pdf_bytes.decode("utf-8")
    
    assert "CUSTOMER COMPLAINT BRIEF" in content
    assert "Axis Bank" in content
    assert "******1234" in content
    assert "Scheduled EMI: Rs. 5,000.00" in content
    assert "Disputed Charge (incl. GST): Rs. 590.00" in content
    assert "Verified Date:" in content
    assert "Wait Window: 30 days" in content
    assert "DISCLAIMER: Prepared on customer's behalf. Not legal advice." in content
