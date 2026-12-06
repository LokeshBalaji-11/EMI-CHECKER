from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

def test_extract_csv() -> None:
    csv_content = b"date,amount,description,balance\n2023-01-01,-100.0,Grocery,1000.0\n2023-01-02,500.0,Salary,1500.0"
    response = client.post(
        "/v1/extract/statement",
        files={"file": ("statement.csv", csv_content, "text/csv")}
    )
    assert response.status_code == 200
    data = response.json()
    assert len(data["transactions"]) == 2
    assert data["transactions"][0]["amount"] == -100.0

def test_extract_pdf() -> None:
    pdf_content = b"%PDF-1.4 Loan EMI amount 5000 due_day 5 fee_cap 500"
    response = client.post(
        "/v1/extract/statement",
        files={"file": ("statement.pdf", pdf_content, "application/pdf")}
    )
    assert response.status_code == 200
    data = response.json()
    assert len(data["loans"]) == 1
    assert data["loans"][0]["emi_amount"] == 5000.0

def test_extract_sms() -> None:
    payload = {
        "sender": "HDFC-BANK",
        "message": "Rs. 5,000.00 debited from A/c XX1234 on 01-Jan-23",
        "timestamp": "2023-01-01T10:00:00Z"
    }
    response = client.post("/v1/extract/sms", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["extracted_amount"] == 5000.0
    assert data["extracted_account_masked"] == "**1234"

def test_extract_unsupported_format() -> None:
    response = client.post(
        "/v1/extract/statement",
        files={"file": ("statement.txt", b"some text", "text/plain")}
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "UNSUPPORTED_FORMAT"
