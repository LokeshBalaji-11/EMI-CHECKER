from fastapi.testclient import TestClient

from app.main import app
from app.models.domain import SourceRef, Statement
from app.models.llm import ComplaintDraftRequest, ExplainRequest, ReplyClassifyRequest

client = TestClient(app)

def test_explain_statement() -> None:
    req = ExplainRequest(
        statement=Statement(
            account_number_masked="******1234",
            bank_name="TestBank",
            source_ref=SourceRef(raw_snippet="stmt")
        ),
        language="en"
    )
    response = client.post("/v1/explain", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert "summary" in data
    assert data["language"] == "en"

def test_draft_complaint() -> None:
    req = ComplaintDraftRequest(
        verdict="WRONGFUL",
        bank_name="TestBank",
        account_masked="******1234",
        disputed_amount=5000.0,
        reasons=["Duplicate debit"]
    )
    response = client.post("/v1/complaint/draft", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert "subject" in data
    assert "body" in data

def test_classify_reply() -> None:
    req = ReplyClassifyRequest(bank_reply_text="Your refund of 5000 has been processed successfully.")
    response = client.post("/v1/reply/classify", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert data["category"] == "ACCEPTED"
