from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_generators_multilingual() -> None:
    for lang in ["en", "te", "hi"]:
        payload = {
            "borrower_name": "Ramesh Kumar",
            "borrower_phone_masked": "******5678",
            "borrower_email_masked": "r***@gmail.com",
            "representative_name": "Sita Kumar",
            "representative_relation": "spouse",
            "lender_name": "HDFC Bank",
            "loan_account_number_masked": "******1234",
            "language": lang
        }

        # 1. Authorisation Letter
        resp_auth = client.post("/v1/generators/authorisation", json=payload)
        assert resp_auth.status_code == 200
        data_auth = resp_auth.json()
        assert data_auth["language"] == lang
        assert data_auth["title"]
        assert data_auth["content"]
        assert len(data_auth["id_copy_checklist"]) > 0

        # 2. Document Request Email
        resp_doc = client.post("/v1/generators/document-request", json=payload)
        assert resp_doc.status_code == 200
        data_doc = resp_doc.json()
        assert data_doc["language"] == lang
        assert data_doc["subject"]
        assert data_doc["body"]
        assert len(data_doc["requested_items"]) >= 6

        # 3. Closure Checklist
        resp_close = client.post("/v1/generators/closure-checklist", json=payload)
        assert resp_close.status_code == 200
        data_close = resp_close.json()
        assert data_close["language"] == lang
        assert len(data_close["checklist"]) >= 4
        assert data_close["reminder_note"]
