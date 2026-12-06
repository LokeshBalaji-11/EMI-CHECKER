import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.models.verification import StatementLine
from app.services.field_check import FieldCheckRequest, FieldItem

client = TestClient(app)

def test_field_check_telugu_english_and_voice_rule() -> None:
    statement_lines = [
        StatementLine(date="2026-11-05", description="EMI payment", amount=500.0)
    ]
    
    fields = [
        FieldItem(field_name="amount", value="aidhu vanda rupees (₹500)", source="voice", confidence=0.9),
        FieldItem(field_name="date", value="November 5th", source="ocr", confidence=0.95),
        FieldItem(field_name="utr", value="UTR123456", source="voice", confidence=0.99) # Voice UTR violation
    ]

    req = FieldCheckRequest(fields=fields, statement_lines=statement_lines)
    response = client.post("/v1/fields/check", json=req.model_dump(mode="json"))
    
    assert response.status_code == 200
    data = response.json()
    assert data["requires_confirmation"] is True
    # UTR from voice should be in mismatch
    assert any(m["field_name"].lower() == "utr" for m in data["mismatch"])

def test_field_check_blurry_ocr_and_conflicting_dates() -> None:
    statement_lines = [
        StatementLine(date="2026-11-05", description="EMI payment", amount=500.0)
    ]

    fields = [
        FieldItem(field_name="amount", value="500", source="ocr", confidence=0.5), # Low confidence (<0.7)
        FieldItem(field_name="date", value="5/12", source="ocr", confidence=0.9) # Conflicting date
    ]

    req = FieldCheckRequest(fields=fields, statement_lines=statement_lines)
    response = client.post("/v1/fields/check", json=req.model_dump(mode="json"))
    
    assert response.status_code == 200
    data = response.json()
    assert data["requires_confirmation"] is True
    assert len(data["low_confidence"]) > 0
    assert len(data["mismatch"]) > 0
