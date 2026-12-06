import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_case_classify_endpoints():
    res = client.post("/v1/case/classify", json={"description": "Someone is blackmailing me with my intimate photos and video."})
    assert res.status_code == 200
    data = res.json()
    assert data["case_type"] == "SEXTORTION"
    assert len(data["follow_up_questions"]) > 0

    res2 = client.post("/v1/classify", json={"description": "Someone is blackmailing me with my intimate photos and video."})
    assert res2.status_code == 200
    assert res2.json()["case_type"] == "SEXTORTION"

def test_route_plans_all_case_types():
    case_types = [
        "EMI_BOUNCE",
        "EXCESS_CHARGE",
        "PAYMENT_FRAUD",
        "PHISHING_MESSAGE",
        "LOAN_APP_HARASSMENT",
        "SEXTORTION",
        "OTHER"
    ]

    for ct in case_types:
        res = client.get(f"/v1/route?case_type={ct}&lender=HDFC+Bank")
        assert res.status_code == 200
        plan = res.json()
        assert plan["case_type"] == ct
        assert len(plan["steps"]) > 0

    res_paid = client.get("/v1/route?case_type=SEXTORTION&paid=true")
    assert res_paid.status_code == 200
    assert res_paid.json()["paid"] is True

    res_unpaid = client.get("/v1/route?case_type=SEXTORTION&paid=false")
    assert res_unpaid.status_code == 200
    assert res_unpaid.json()["paid"] is False
