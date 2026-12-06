from datetime import date
from decimal import Decimal
from fastapi.testclient import TestClient
from app.main import app
from app.models.verification import VerifyRequest
from app.models.domain import LoanDetails, SourceRef, Statement, Transaction

client = TestClient(app)

def test_verify_response_trace_and_explicit_gst() -> None:
    req = VerifyRequest(
        institution_type="nbfc",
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
                    gst_amount=45.0, # explicit statement GST amount, not assumed 18%
                    description="Excess fee charge",
                    balance=10000.0,
                    type="DEBIT",
                    source_ref=SourceRef(page=1, line=2, raw_snippet="fee")
                )
            ],
            source_ref=SourceRef(raw_snippet="stmt.pdf")
        )
    )
    response = client.post("/v1/verify", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    
    assert "trace" in data
    trace = data["trace"]
    assert "masked_field_counts" in trace
    assert "rule_ids_matched" in trace
    assert "llm_steps_used" in trace
    assert trace["llm_steps_used"] == []
    assert trace["arithmetic_used_llm"] is False

    # Excess fee = 800 - 500 = 300. Explicit GST = 45. Total refund = 300 + 45 = 345.0 (No assumed 18% multiplier)
    assert data["refund_amount"] == 345.0
