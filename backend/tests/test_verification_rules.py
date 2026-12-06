import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_verify_gst_on_penal_charge():
    response = client.post(
        "/v1/verify",
        json={
            "institution_type": "nbfc",
            "statement": [
                {
                    "date": "2025-02-01",
                    "description": "Penal late fee",
                    "amount": 500.0,
                    "is_penal": True,
                    "gst_amount": 90.0
                }
            ],
            "agreement_has_penal_terms": False
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["total_refund_due"] == 590.0
    assert data["missing_agreement_data"] is False
    
    findings = data["findings"]
    codes = [f["code"] for f in findings]
    assert "PENAL_CHARGE_LEVIED" in codes
    assert "GST_ON_PENAL_CHARGE" in codes
    
    trace = data["trace"]
    assert trace["arithmetic_used_llm"] is False
    assert len(trace["rule_ids_matched"]) > 0

def test_verify_missing_agreement_data():
    response = client.post(
        "/v1/verify",
        json={
            "institution_type": "bank",
            "statement": []
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["missing_agreement_data"] is True
    assert data["trace"]["arithmetic_used_llm"] is False
