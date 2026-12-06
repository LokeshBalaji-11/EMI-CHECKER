import io
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.attachment import AttachmentService

client = TestClient(app)

def test_redact_sensitive_text():
    sample = "My Aadhaar is 1234 5678 9012, PAN is ABCDE1234F, phone is 9876543210 and account 1234567890123456."
    redacted, masked = AttachmentService.redact_sensitive_text(sample)
    
    assert "[MASKED-AADHAAR]" in redacted
    assert "[MASKED-PAN]" in redacted
    assert "[MASKED-PHONE]" in redacted
    assert "[MASKED-ACCOUNT]" in redacted
    assert "Aadhaar Number" in masked
    assert "PAN Number" in masked
    assert "Phone Number" in masked
    assert "Account/Card Number" in masked

def test_prepare_attachment_success():
    # Valid PNG magic bytes
    png_bytes = b'\x89PNG\r\n\x1a\n' + b'\x00' * 100
    file = io.BytesIO(png_bytes)
    
    response = client.post(
        "/v1/attachments/prepare",
        files={"file": ("test.png", file, "image/png")},
        data={"doc_type_id": "chat_screenshot", "case_type": "EMI_BOUNCE"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["filename"] == "test.png"
    assert data["content_type"] == "image/png"

def test_prepare_attachment_rejected_type():
    # Invalid magic bytes or type mismatch
    pdf_bytes = b'%PDF-1.4' + b'\x00' * 100
    file = io.BytesIO(pdf_bytes)
    
    response = client.post(
        "/v1/attachments/prepare",
        files={"file": ("test.png", file, "image/png")},
        data={"doc_type_id": "chat_screenshot", "case_type": "EMI_BOUNCE"}
    )
    assert response.status_code == 400

def test_sextortion_policy_checks():
    # Sextortion requires specific doc type and confirmation
    png_bytes = b'\x89PNG\r\n\x1a\n' + b'\x00' * 100
    
    # 1. Reject video for sextortion
    file_vid = io.BytesIO(b'\x00\x00\x00 ftyp' + b'\x00' * 100)
    response = client.post(
        "/v1/attachments/prepare",
        files={"file": ("test.mp4", file_vid, "video/mp4")},
        data={"doc_type_id": "chat_screenshot", "case_type": "SEXTORTION", "confirm_no_intimate": "true"}
    )
    assert response.status_code == 400

    # 2. Reject missing confirmation
    file_img = io.BytesIO(png_bytes)
    response = client.post(
        "/v1/attachments/prepare",
        files={"file": ("test.png", file_img, "image/png")},
        data={"doc_type_id": "chat_screenshot", "case_type": "SEXTORTION", "confirm_no_intimate": "false"}
    )
    assert response.status_code == 400

    # 3. Success with correct type and confirmation
    file_img2 = io.BytesIO(png_bytes)
    response = client.post(
        "/v1/attachments/prepare",
        files={"file": ("test.png", file_img2, "image/png")},
        data={"doc_type_id": "chat_screenshot", "case_type": "SEXTORTION", "confirm_no_intimate": "true"}
    )
    assert response.status_code == 200

def test_minor_policy_warning():
    png_bytes = b'\x89PNG\r\n\x1a\n' + b'\x00' * 100
    file = io.BytesIO(png_bytes)
    response = client.post(
        "/v1/attachments/prepare",
        files={"file": ("test.png", file, "image/png")},
        data={"doc_type_id": "chat_screenshot", "case_type": "OTHER", "age_group": "minor"}
    )
    assert response.status_code == 200
    data = response.json()
    assert len(data["policy_warnings"]) > 0
    assert "Minor protection active" in data["policy_warnings"][0]
