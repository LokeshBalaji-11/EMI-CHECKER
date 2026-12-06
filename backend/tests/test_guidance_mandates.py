import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

@pytest.mark.parametrize("status", ["active", "closed", "unknown"])
@pytest.mark.parametrize("rail", ["nach", "ecs", "upi_autopay", "card_si", "standing_instruction"])
@pytest.mark.parametrize("lang", ["en", "te", "hi"])
def test_mandate_guidance_matrix(status, rail, lang):
    response = client.post("/v1/mandates/guidance", json={
        "app_id": "bajaj_finance",
        "rail": rail,
        "loan_status": status,
        "language": lang,
        "borrower_name": "Ramesh Kumar",
        "borrower_phone_masked": "******1234",
        "borrower_email_masked": "r***@domain.com",
        "lender_name": "Bajaj Finance",
        "loan_account_number_masked": "******5678"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["rail"] == rail
    assert data["loan_status"] == status
    assert len(data["warning_message"]) > 0
    assert len(data["recommended_next_steps"]) > 0
    assert "title" in data["mandate_cancellation_letter"]
    assert "content" in data["mandate_cancellation_letter"]
    assert "title" in data["bank_return_complaint_letter"]
    assert "content" in data["bank_return_complaint_letter"]
    assert data["printable_available"] is True
    assert data["share_option_available"] is True
