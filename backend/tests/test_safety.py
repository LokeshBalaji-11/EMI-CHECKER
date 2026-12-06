from fastapi.testclient import TestClient

from app.main import app
from app.services.safety import ShieldAnalyzeRequest

client = TestClient(app)

def test_shield_normal_reminder() -> None:
    req = ShieldAnalyzeRequest(text="Dear Customer, your EMI of Rs 5000 is due on 5th Jan.", age_group="adult", has_paid=False)
    response = client.post("/v1/shield/analyze", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "LOW"
    assert len(data["coercion_signals"]) == 0

def test_shield_coercion_minor() -> None:
    req = ShieldAnalyzeRequest(text="Pay immediately today or we will contact family and share photos! Urgent deadline.", age_group="minor", has_paid=True)
    response = client.post("/v1/shield/analyze", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] in ["HIGH", "CRITICAL"]
    assert any("1098" in r["contact"] for r in data["resources"])

def test_shield_distress() -> None:
    req = ShieldAnalyzeRequest(text="I am feeling so hopeless and want to end my life because of harassment.", age_group="adult", has_paid=False)
    response = client.post("/v1/shield/analyze", json=req.model_dump(mode="json"))
    assert response.status_code == 200
    data = response.json()
    assert data["support_priority"] is True
    assert data["risk_level"] == "CRITICAL"
