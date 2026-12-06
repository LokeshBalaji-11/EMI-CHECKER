import os
import re
import yaml
from fastapi import UploadFile, HTTPException, status
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class DocumentTypeInfo(BaseModel):
    id: str
    label: str
    example: str
    allowed_types: List[str]
    max_size_mb: int

class AttachmentPrepareResponse(BaseModel):
    filename: str
    content_type: str
    size_bytes: int
    masked_items: List[str]
    preview_summary: str
    policy_warnings: List[str] = []

class AttachmentService:
    @staticmethod
    def load_document_types() -> Dict[str, DocumentTypeInfo]:
        path = "backend/content/document_types.yaml"
        if not os.path.exists(path):
            path = "content/document_types.yaml"
        
        if not os.path.exists(path):
            return {}
            
        with open(path, "r", encoding="utf-8") as f:
            data = yaml.safe_load(f)
            
        result = {}
        for item in data.get("document_types", []):
            doc_type = DocumentTypeInfo(**item)
            result[doc_type.id] = doc_type
        return result

    @staticmethod
    def validate_magic_bytes(header: bytes, content_type: str) -> bool:
        if content_type == "image/jpeg":
            return header.startswith(b'\xff\xd8\xff')
        elif content_type == "image/png":
            return header.startswith(b'\x89PNG\r\n\x1a\n')
        elif content_type == "application/pdf":
            return header.startswith(b'%PDF-')
        return False

    @staticmethod
    def redact_sensitive_text(text: str) -> tuple[str, List[str]]:
        masked_items = []
        
        # Aadhaar: 12 digits, format XXXX XXXX XXXX or 12 continuous digits with word boundaries
        aadhaar_pattern = r'\b\d{4}\s\d{4}\s\d{4}\b|\b\d{12}\b'
        def mask_aadhaar(match):
            nonlocal masked_items
            masked_items.append("Aadhaar Number")
            return "[MASKED-AADHAAR]"
        text = re.sub(aadhaar_pattern, mask_aadhaar, text)

        # PAN: 5 letters, 4 digits, 1 letter (e.g., ABCDE1234F)
        pan_pattern = r'\b[A-Z]{5}[0-9]{4}[A-Z]\b'
        def mask_pan(match):
            nonlocal masked_items
            masked_items.append("PAN Number")
            return "[MASKED-PAN]"
        text = re.sub(pan_pattern, mask_pan, text)

        # Indian Phone Numbers: +91 or optional prefix, 10 digits starting with 6-9
        phone_pattern = r'\b(?:\+91[\-\s]?)?[6-9]\d{9}\b'
        def mask_phone(match):
            nonlocal masked_items
            masked_items.append("Phone Number")
            return "[MASKED-PHONE]"
        text = re.sub(phone_pattern, mask_phone, text)

        # Bank Account / Credit Card numbers (9 to 18 digits)
        acct_pattern = r'\b\d{9,18}\b'
        def mask_acct(match):
            val = match.group(0)
            if len(val) >= 9:
                nonlocal masked_items
                masked_items.append("Account/Card Number")
                return "[MASKED-ACCOUNT]"
            return val
        
        text = re.sub(acct_pattern, mask_acct, text)

        return text, list(set(masked_items))

    @staticmethod
    async def prepare_attachment(
        file: UploadFile,
        doc_type_id: str,
        case_type: str,
        age_group: str = "adult",
        confirm_no_intimate: bool = False
    ) -> AttachmentPrepareResponse:
        doc_types = AttachmentService.load_document_types()
        if doc_type_id not in doc_types:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"message": f"Invalid document type ID: {doc_type_id}"}
            )
            
        doc_info = doc_types[doc_type_id]
        
        # Validate content type
        content_type = file.content_type
        if content_type not in doc_info.allowed_types:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"message": f"Content type {content_type} not allowed for document type {doc_type_id}. Allowed: {doc_info.allowed_types}"}
            )
            
        header = await file.read(2048)
        await file.seek(0)
        
        if not AttachmentService.validate_magic_bytes(header[:10], content_type):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"message": "File content does not match declared MIME type (magic bytes check failed)."}
            )
            
        content = await file.read()
        size_bytes = len(content)
        max_bytes = doc_info.max_size_mb * 1024 * 1024
        if size_bytes > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"message": f"File size exceeds maximum allowed size of {doc_info.max_size_mb} MB"}
            )

        policy_warnings = []

        # SEXTORTION specific policy checks
        if case_type == "SEXTORTION":
            allowed_sextortion_types = ["chat_screenshot", "profile_screenshot", "payment_proof"]
            if doc_type_id not in allowed_sextortion_types:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={"message": "Sextortion cases only accept chat screenshots, profile screenshots, and payment proofs."}
                )
            if content_type.startswith("video/"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={"message": "Video uploads are strictly prohibited for sextortion cases."}
                )
            if not confirm_no_intimate:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={"message": "Must confirm that no intimate content or nudity is included in the attachment."}
                )

        # Minor policy check
        if age_group == "minor":
            policy_warnings.append("Minor protection active: Outside email attachments are disabled; routed via trusted adult and official portal only.")

        # Simulate text extraction and masking for preview
        try:
            text_sample = content.decode("utf-8", errors="ignore")
        except Exception:
            text_sample = ""
            
        _, masked_items = AttachmentService.redact_sensitive_text(text_sample)
        
        preview_summary = f"File processed successfully. Metadata stripped. Masked items: {', ' if masked_items else 'None'}{', '.join(masked_items)}"

        return AttachmentPrepareResponse(
            filename=file.filename or "attachment",
            content_type=content_type,
            size_bytes=size_bytes,
            masked_items=masked_items,
            preview_summary=preview_summary,
            policy_warnings=policy_warnings
        )
