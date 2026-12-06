from datetime import date
from decimal import Decimal
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_detect_debits_known_and_unknown():
    response = client.post("/v1/debits/detect", json={
        "lines": [
            {
                "date": "2026-01-05",
                "narration": "NACH/BAJAJ FINANCE LTD/123456",
                "amount": "5000.00",
                "mandate_reference": "UMRN123"
            },
            {
                "date": "2026-02-05",
                "narration": "NACH/BAJAJ FINANCE LTD/123456",
                "amount": "5500.00", # amount changed flag test
                "mandate_reference": "UMRN123"
            },
            {
                "date": "2026-01-10",
                "narration": "NACH/IDFC FIRST BANK/987654",
                "amount": "12500.50"
            },
            {
                "date": "2026-01-15",
                "narration": "UNKNOWN VENDOR DEBIT",
                "amount": "1000.00"
            },
            {
                "date": "2026-01-20",
                "narration": "NACH/BAJAJ FINANCE LTD/123456",
                "amount": "5500.00",
                "is_closed_loan": True # debited after loan closure test
            }
        ]
    })
    assert response.status_code == 200
    data = response.json()
    
    # Verify groups found
    entities = {item["entity_id"]: item for item in data}
    
    assert "bajaj_finance" in entities
    bajaj = entities["bajaj_finance"]
    assert bajaj["entity_type"] == "nbfc"
    assert bajaj["rail"] == "nach"
    assert Decimal(str(bajaj["amount_pattern"][0])) == Decimal("5000.00")
    assert Decimal(str(bajaj["amount_pattern"][1])) == Decimal("5500.00")
    assert bajaj["flags"]["amount_changed"] is True
    assert bajaj["flags"]["debited_after_loan_closure"] is True
    assert bajaj["masked_mandate_reference"] == "UMRN123"

    assert "idfc_first_bank" in entities
    idfc = entities["idfc_first_bank"]
    assert idfc["entity_type"] == "bank_lender"
    assert idfc["flags"]["unrecognised"] is False

    assert "unknown" in entities
    unk = entities["unknown"]
    assert unk["flags"]["unrecognised"] is True
