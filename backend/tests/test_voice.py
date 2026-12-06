import io
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.voice import VoiceGatewayService

client = TestClient(app)

def test_voice_transcribe_telugu() -> None:
    file = io.BytesIO(b"telugu speech aidhu vanda audio bytes")
    response = client.post(
        "/v1/voice/transcribe",
        files={"file": ("telugu_500.wav", file, "audio/wav")}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["detected_language"] == "te-IN"
    assert "amount" in data["parsed_numbers"]
    assert data["parsed_numbers"]["amount"] == 500.0
    assert data["number_confidence"] > 0.0

def test_voice_transcribe_hindi() -> None:
    file = io.BytesIO(b"hindi speech audio bytes")
    response = client.post(
        "/v1/voice/transcribe",
        files={"file": ("hindi.wav", file, "audio/wav")}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["detected_language"] == "hi-IN"

def test_voice_transcribe_provider_failure() -> None:
    file = io.BytesIO(b"error trigger audio bytes")
    response = client.post(
        "/v1/voice/transcribe",
        files={"file": ("error.wav", file, "audio/wav")}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["fallback_suggestion"] is not None
    assert "type instead" in data["fallback_suggestion"].lower() or "type" in data["fallback_suggestion"].lower()

def test_voice_speak() -> None:
    response = client.post(
        "/v1/voice/speak",
        json={"text": "नमस्ते", "language_code": "hi-IN"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "audio_base64" in data
    assert data["content_type"] == "audio/wav"
