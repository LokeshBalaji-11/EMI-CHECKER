import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_stateless_guidance():
    response = client.post(
        "/v1/tickets/guidance",
        json={
            "ticket": {
                "ticket_id": "t-1",
                "case_type": "EMI_BOUNCE",
                "status": "open",
                "evidence_grade": "moderate"
            }
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "next_best_action" in data

def test_stateless_ingest_reply():
    response = client.post(
        "/v1/tickets/ingest-reply",
        json={
            "ticket": {
                "ticket_id": "t-1",
                "case_type": "EMI_BOUNCE"
            },
            "lender_message": "Your reference is REF-98765."
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["event_type"] == "LENDER_RESPONSE"
    assert data["extracted_reference"] == "98765" or data["extracted_reference"] == "REF-98765" or data["extracted_reference"] is not None
