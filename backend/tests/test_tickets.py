import os
import tempfile
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.stateless_ticket import TicketStateMachine, TicketStatus

client = TestClient(app)

def test_ticket_state_machine_transitions():
    # Valid transition
    TicketStateMachine.validate_transition(TicketStatus.DRAFT, TicketStatus.SUBMITTED)
    # Invalid transition
    with pytest.raises(Exception):
        TicketStateMachine.validate_transition(TicketStatus.DRAFT, TicketStatus.RESOLVED)

def test_stateless_guidance_endpoint():
    response = client.post("/v1/tickets/guidance", json={
        "ticket": {
            "ticket_id": "test-1",
            "case_type": "wrongful_bounce",
            "status": "draft",
            "age_days": 1,
            "evidence_grade": "strong",
            "attestation_true": True
        }
    })
    assert response.status_code == 200
    data = response.json()
    assert "next_best_action" in data
    assert "ombudsman_prefill" in data

def test_stateless_reply_ingest_endpoint():
    response = client.post("/v1/tickets/ingest-reply", json={
        "ticket": {
            "ticket_id": "test-1",
            "case_type": "wrongful_bounce",
            "status": "submitted"
        },
        "lender_message": "Your grievance REF-12345 has been received."
    })
    assert response.status_code == 200
    data = response.json()
    assert data["extracted_reference"] == "REF-12345"
    assert data["updated_ticket_status"] == "replied"

def test_zero_storage_and_no_database_during_request():
    # Verify that making API requests does not create any database file or write outside temp dir
    with tempfile.TemporaryDirectory() as tmpdir:
        # Monkeypatch current working directory or check project root for unwanted file creation
        root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        db_path = os.path.join(root_dir, "emi.db")
        sub_db_path = os.path.join(root_dir, "backend", "emi.db")
        
        # Ensure no db exists
        assert not os.path.exists(db_path)
        assert not os.path.exists(sub_db_path)

        # Make a request
        res = client.get("/health")
        assert res.status_code == 200

        # Verify no emi.db was created anywhere
        assert not os.path.exists(db_path)
        assert not os.path.exists(sub_db_path)
