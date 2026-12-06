from datetime import date, timedelta
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_closed_loan_audit_legitimate_bounce() -> None:
    payload = {
        "loan": {
            "lender": "HDFC Bank",
            "product": "Personal Loan",
            "start_date": "2020-01-01",
            "close_date": "2023-01-01",
            "agreed_charge_schedule": {"bounce": 500.0}
        },
        "statement_lines": [
            {
                "date": "2021-05-05",
                "description": "Bounce fee - Insufficient balance (Legitimate per schedule)",
                "amount": 500.0,
                "gst_amount": 0.0,
                "balance_before": 100.0,
                "due_amount": 5000.0,
                "due_date": "2021-05-05"
            }
        ]
    }
    response = client.post("/v1/audit/closed-loan", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["total_charges_audited"] == 1
    assert data["total_legitimate_amount"] == 500.0
    assert data["findings"][0]["is_legitimate"] is True

def test_closed_loan_audit_two_complaint_and_attribution() -> None:
    payload = {
        "loan": {
            "lender": "Axis Bank",
            "product": "Personal Loan",
            "start_date": "2020-01-01",
            "close_date": "2023-01-01"
        },
        "statement_lines": [
            {
                "date": "2021-05-05",
                "description": "Bank return fee & Lender bounce charge",
                "amount": 450.0,
                "balance_before": 10000.0,
                "due_amount": 5000.0,
                "due_date": "2021-05-05"
            }
        ]
    }
    response = client.post("/v1/audit/closed-loan", json=payload)
    assert response.status_code == 200
    data = response.json()
    finding = data["findings"][0]
    assert finding["charged_by"] in ("customer_bank", "lender")
    assert finding["complaint_target"] in ("customer_bank", "lender", "both")
    assert finding["requires_two_complaints"] is True
    assert len(data["two_complaint_cases"]) > 0
    assert len(finding["no_visit_alternatives"]) > 0
    assert finding["visit_required"] is False
    assert finding["printable_letter_available"] is True

def test_closed_loan_audit_repeat_presentation() -> None:
    payload = {
        "loan": {
            "lender": "Axis Bank",
            "product": "Personal Loan",
            "start_date": "2020-01-01",
            "close_date": "2023-01-01"
        },
        "statement_lines": [
            {
                "date": "2021-07-05",
                "description": "NACH Presentation 1",
                "amount": 5000.0,
                "due_date": "2021-07-05"
            },
            {
                "date": "2021-07-07",
                "description": "NACH Presentation 2 (Repeat)",
                "amount": 5000.0,
                "due_date": "2021-07-05"
            }
        ]
    }
    response = client.post("/v1/audit/closed-loan", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["total_charges_audited"] == 2
    assert any("Repeated presentation" in d for f in data["findings"] for d in f["findings_details"])

def test_closed_loan_audit_date_regime() -> None:
    payload = {
        "loan": {
            "lender": "SBI",
            "product": "Home Loan",
            "start_date": "2018-01-01",
            "close_date": "2023-01-01"
        },
        "statement_lines": [
            {
                "date": "2021-08-10",
                "description": "Late fee",
                "amount": 750.0
            }
        ],
        "date_regimes": [
            {
                "start_date": "2021-01-01",
                "end_date": "2021-12-31",
                "regime_name": "Post-Pandemic Guidelines 2021"
            }
        ]
    }
    response = client.post("/v1/audit/closed-loan", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["findings"][0]["regime"] == "Post-Pandemic Guidelines 2021"

def test_closed_loan_audit_time_barred_flag() -> None:
    old_date = (date.today() - timedelta(days=1200)).isoformat()
    payload = {
        "loan": {
            "lender": "Kotak Bank",
            "product": "Personal Loan",
            "start_date": "2015-01-01",
            "close_date": old_date
        },
        "statement_lines": [
            {
                "date": old_date,
                "description": "Old Bounce Charge",
                "amount": 500.0
            }
        ],
        "limitation_cutoff_days": 1095
    }
    response = client.post("/v1/audit/closed-loan", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["limitation_warning"] is not None
    assert any("time-barred" in (f.get("limitation_flag") or "") for f in data["findings"])
