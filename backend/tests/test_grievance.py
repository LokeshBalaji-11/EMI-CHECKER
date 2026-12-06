from fastapi.testclient import TestClient

from app.main import app
from app.services.grievance import GrievanceService

client = TestClient(app)

def test_resolve_contact_known() -> None:
    response = client.post("/v1/contact/resolve", json={"lender_name": "HDFC Bank"})
    assert response.status_code == 200
    data = response.json()
    assert data["verified"] is False
    assert data["status"] == "unverified"
    assert data["grievance_email"] is None

def test_resolve_contact_unknown() -> None:
    response = client.post("/v1/contact/resolve", json={"lender_name": "Unknown Fake Bank"})
    assert response.status_code == 200
    data = response.json()
    assert data["verified"] is False
    assert data["grievance_email"] is None

def test_resolve_contact_missing_lender_fallback() -> None:
    response = client.post("/v1/contact/resolve", json={"lender_name": "BrandNewLender123"})
    assert response.status_code == 200
    data = response.json()
    assert data["manual_entry_required"] is True
    assert data["fallback_source_url"] == "https://cms.rbi.org.in"

def test_escalation_compose() -> None:
    response = client.post("/v1/escalation/compose", json={
        "lender_name": "HDFC Bank",
        "ticket_id": "8492",
        "disputed_amount": 590.0,
        "issue_description": "Wrongful EMI bounce charge"
    })
    assert response.status_code == 200
    data = response.json()
    assert "8492" in data["prefilled_subject"]
    assert "crpc@rbi.org.in" == data["ombudsman_email"]
    assert "https://cms.rbi.org.in" == data["ombudsman_portal_url"]
    assert data["last_verified"] is not None

def test_safety_content_loading() -> None:
    from app.services.safety import SafetyService
    resources = SafetyService._load_resources()
    assert "general" in resources
    assert "minor" in resources
    assert "adult" in resources
    # Check key safety resources and last_verified
    found_1930 = any(r.get("contact") == "1930" and "last_verified" in r for r in resources.get("general", []))
    assert found_1930

