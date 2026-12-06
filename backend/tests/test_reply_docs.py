import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_reply_classify_extracts_required_documents():
    response = client.post(
        "/v1/reply/classify",
        json={"bank_reply_text": "Please provide your bank statement and ID card within 7 days."}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["category"] == "NEEDS_MORE_INFO"
    assert len(data["required_documents"]) == 2
    
    doc_types = [d["type"] for d in data["required_documents"]]
    assert "bank_statement" in doc_types
    assert "id_card" in doc_types
    assert data["required_documents"][0]["deadline"] == "7 days"
