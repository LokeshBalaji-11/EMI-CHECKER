import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.voice_dialogue import VoiceTurnRequest

client = TestClient(app)

def test_voice_dialogue_golden_flow() -> None:
    # Step 1: Case Type
    res = client.post("/v1/voice/turn", json={"user_utterance": "EMI bounce", "language": "en", "current_slots": {}})
    assert res.status_code == 200
    data = res.json()
    assert data["slots"]["case_type"] == "EMI bounce"
    assert "lender" in data["next_prompt_text"].lower() or "bank" in data["next_prompt_text"].lower()

    # Step 2: Lender
    slots = data["slots"]
    res = client.post("/v1/voice/turn", json={"user_utterance": "HDFC Bank", "language": "en", "current_slots": slots})
    data = res.json()
    assert data["slots"]["lender"] == "HDFC Bank"

    # Step 3: Amount
    slots = data["slots"]
    res = client.post("/v1/voice/turn", json={"user_utterance": "5000", "language": "en", "current_slots": slots})
    data = res.json()
    assert data["slots"]["amount"] == "5000"

    # Step 4: Date
    slots = data["slots"]
    res = client.post("/v1/voice/turn", json={"user_utterance": "November 5th", "language": "en", "current_slots": slots})
    data = res.json()
    assert data["slots"]["date"] == "November 5th"

    # Step 5: Evidence
    slots = data["slots"]
    res = client.post("/v1/voice/turn", json={"user_utterance": "Yes I have screenshots", "language": "en", "current_slots": slots})
    data = res.json()
    assert "evidence_available" in data["slots"]

    # Step 6: Consent -> triggers read-back & awaiting_confirmation
    slots = data["slots"]
    res = client.post("/v1/voice/turn", json={"user_utterance": "I consent", "language": "en", "current_slots": slots})
    data = res.json()
    assert data["awaiting_confirmation"] is True
    assert "read back" in data["next_prompt_text"].lower()

    # Step 7: Spoken yes WITHOUT UI confirmation event -> must NOT complete
    res = client.post("/v1/voice/turn", json={
        "user_utterance": "yes",
        "language": "en",
        "current_slots": data["slots"],
        "awaiting_confirmation": True,
        "ui_confirmed": False
    })
    data = res.json()
    assert data["ui_action"] == "AWAITING_UI_CONFIRMATION"

    # Step 8: Spoken yes WITH explicit UI confirmation event -> completes
    res = client.post("/v1/voice/turn", json={
        "user_utterance": "yes",
        "language": "en",
        "current_slots": data["slots"],
        "awaiting_confirmation": True,
        "ui_confirmed": True
    })
    data = res.json()
    assert data["ui_action"] == "SUBMIT_COMPLETE"

def test_voice_dialogue_silence_and_otp_warning() -> None:
    # Test silence
    res = client.post("/v1/voice/turn", json={"user_utterance": "", "language": "en", "current_slots": {}})
    data = res.json()
    assert "didn't catch that" in data["next_prompt_text"].lower() or "repeat" in data["next_prompt_text"].lower()

    # Test OTP mention triggers warning
    res = client.post("/v1/voice/turn", json={"user_utterance": "my otp is 123456", "language": "en", "current_slots": {}})
    data = res.json()
    assert data["warning"] is not None
    assert "otp" in data["warning"].lower() or "never share" in data["warning"].lower()
