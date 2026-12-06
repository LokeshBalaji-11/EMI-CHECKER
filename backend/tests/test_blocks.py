import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

@pytest.mark.parametrize("case_type", [
    "ACCOUNT_BLOCKED",
    "ACCOUNT_CLOSED",
    "KYC_FAILURE",
    "DEVICE_BLOCKED",
    "STUCK_BALANCE",
    "FAILED_TXN"
])
def test_block_plan_case_types(case_type):
    response = client.post("/v1/blocks/plan", json={
        "app_id": "freecharge",
        "case_type": case_type,
        "age_group": "adult"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["case_type"] == case_type
    assert data["app_id"] == "freecharge"
    assert data["role"] == "non_bank_ppi"
    assert len(data["steps"]) >= 1
    assert "en" in data["email_templates"]
    assert "te" in data["email_templates"]
    assert "hi" in data["email_templates"]

def test_block_plan_roles_and_minor():
    # Test bank_issued (Paytm) + minor path
    response = client.post("/v1/blocks/plan", json={
        "app_id": "paytm",
        "case_type": "ACCOUNT_BLOCKED",
        "age_group": "minor"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["role"] == "bank_issued"
    assert data["is_minor"] is True
    assert data["ombudsman_covered"] is False
    assert "MINOR" in data["minors_policy"]

    # Test unknown app (FamPay)
    response_fampay = client.post("/v1/blocks/plan", json={
        "app_id": "fampay",
        "case_type": "STUCK_BALANCE",
        "age_group": "adult"
    })
    assert response_fampay.status_code == 200
    data_fp = response_fampay.json()
    assert data_fp["role"] == "unknown"
    assert data_fp["ombudsman_covered"] is False

    # Test tpap_only (PhonePe)
    response_phonepe = client.post("/v1/blocks/plan", json={
        "app_id": "phonepe",
        "case_type": "FAILED_TXN",
        "age_group": "adult"
    })
    assert response_phonepe.status_code == 200
    data_pp = response_phonepe.json()
    assert data_pp["role"] == "tpap_only"
    assert data_pp["ombudsman_covered"] is True
