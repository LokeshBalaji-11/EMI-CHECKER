import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.case_router import VALID_CASE_TYPES

client = TestClient(app)

@pytest.mark.parametrize("case_type", VALID_CASE_TYPES)
def test_route_plan_for_every_case_type(case_type):
    response = client.get(f"/v1/route?case_type={case_type}&lender=Test+Bank&app=TestApp&paid=false")
    assert response.status_code == 200
    data = response.json()
    assert data["case_type"] == case_type
    assert data["lender"] == "Test Bank"
    assert data["app"] == "TestApp"
    assert data["paid"] is False
    assert len(data["steps"]) > 0
    for step in data["steps"]:
        assert "destination" in step
        assert "what_to_send" in step
        assert "what_is_required" in step
        assert "source" in step
        assert "verified_date" in step

def test_classify_case_types():
    descriptions = [
        ("My EMI bounce charge was levied wrongfully despite funds.", "EMI_BOUNCE"),
        ("Excess fee charged above agreed cap.", "EXCESS_CHARGE"),
        ("Unauthorized money deducted from my account via fraud.", "PAYMENT_FRAUD"),
        ("Received a phishing message with a suspicious link.", "PHISHING_MESSAGE"),
        ("Immediate danger to safety and security.", "SAFETY_REDIRECT"),
        ("My account has been blocked by the app.", "ACCOUNT_BLOCKED"),
        ("My loan account is closed but stuck.", "ACCOUNT_CLOSED"),
        ("KYC verification failed repeatedly.", "KYC_FAILURE"),
        ("Device access is blocked for security reasons.", "DEVICE_BLOCKED"),
        ("My wallet balance is stuck and cannot be withdrawn.", "STUCK_BALANCE"),
        ("Transaction failed, amount debited but not credited.", "FAILED_TXN"),
        ("General question about loan grievance.", "OTHER")
    ]

    for desc, expected_type in descriptions:
        res = client.post("/v1/case/classify", json={"description": desc})
        assert res.status_code == 200
        data = res.json()
        assert data["case_type"] == expected_type
        assert data["confidence"] > 0.5
        assert len(data["follow_up_questions"]) > 0
