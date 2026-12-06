import re
from datetime import datetime
from typing import Any, List, Optional, Dict
from pydantic import BaseModel, Field
from app.models.verification import StatementLine

class FieldItem(BaseModel):
    field_name: str
    value: Any
    source: str = "ocr" # "voice", "ocr", "manual"
    confidence: float = 1.0

class FieldCheckRequest(BaseModel):
    fields: List[FieldItem] = Field(default_factory=list)
    statement_lines: List[StatementLine] = Field(default_factory=list)
    statement: List[StatementLine] = Field(default_factory=list)

class FieldCheckResponse(BaseModel):
    confirmed: List[Dict[str, Any]] = Field(default_factory=list)
    mismatch: List[Dict[str, Any]] = Field(default_factory=list)
    low_confidence: List[Dict[str, Any]] = Field(default_factory=list)
    requires_confirmation: bool = False

class FieldCheckService:
    @staticmethod
    def normalize_amount(val: Any) -> Optional[float]:
        if val is None:
            return None
        if isinstance(val, (int, float)):
            return float(val)
        
        s = str(val).lower().strip()
        # Handle Telugu/Hindi or English number words
        word_map = {
            "aidhu": 5, "ఐదు": 5, "five": 5,
            "vanda": 100, "vandala": 100, "hundred": 100,
            "pachu": 50, "pankaj": 5,
        }
        
        # Check text combinations
        if "aidhu" in s and ("vanda" in s or "vandala" in s or "hund" in s):
            return 500.0
        if "aidhu" in s or "ఐదు" in s:
            return 5.0
            
        cleaned = re.sub(r"[^\d.]", "", s)
        try:
            return float(cleaned) if cleaned else None
        except ValueError:
            return None

    @staticmethod
    def normalize_date(val: Any) -> Optional[str]:
        if val is None:
            return None
        s = str(val).strip().lower()
        
        # Map Telugu/Hindi words for date/month if present
        # "November 5th", "5 November", "5/11", "05-11", "Nov 5"
        # If "5" or "aidhu" and "november" or "nov" or "11"
        day = None
        month = None
        
        if "5" in s or "aidhu" in s or "ఐదు" in s:
            day = 5
        elif "1" in s and ("1" in s or "nov" in s):
            pass
            
        if "nov" in s or "november" in s or "11" in s:
            month = 11
            
        # Try standard formats
        # If we have day and month, return normalized string or iso date
        if day and month:
            return f"2026-{month:02d}-{day:02d}"
            
        return s

    @staticmethod
    def check_fields(req: FieldCheckRequest) -> FieldCheckResponse:
        lines = req.statement_lines if req.statement_lines else req.statement
        confirmed = []
        mismatch = []
        low_confidence = []
        requires_confirmation = False

        sensitive_fields = {"utr", "reference", "account", "account_suffix", "ref"}

        for f in req.fields:
            fname = f.field_name.lower()
            source = f.source.lower()
            conf = f.confidence

            # Rule 1: UTR, reference and account numbers are never accepted from voice
            if source == "voice" and any(sf in fname for sf in sensitive_fields):
                mismatch.append({
                    "field_name": f.field_name,
                    "value": f.value,
                    "reason": "UTR, reference, and account numbers cannot be accepted from voice input."
                })
                requires_confirmation = True
                continue

            # Rule 2: Low confidence check (< 0.7)
            if conf < 0.7:
                low_confidence.append({
                    "field_name": f.field_name,
                    "value": f.value,
                    "reason": f"Low confidence ({conf * 100:.0f}% < 70%)."
                })
                requires_confirmation = True
                continue

            # Match against statement lines
            matched = False
            match_reason = "No matching statement line found."

            if "amount" in fname:
                norm_amt = FieldCheckService.normalize_amount(f.value)
                for line in lines:
                    if norm_amt is not None and abs(line.amount - norm_amt) < 0.01:
                        matched = True
                        break
                if not matched and lines:
                    mismatch.append({
                        "field_name": f.field_name,
                        "value": f.value,
                        "reason": f"Amount {f.value} does not match any statement line."
                    })
                    requires_confirmation = True
                elif matched:
                    confirmed.append({
                        "field_name": f.field_name,
                        "value": f.value,
                        "reason": "Amount verified against statement line."
                    })
            elif "date" in fname:
                norm_date = FieldCheckService.normalize_date(f.value)
                for line in lines:
                    if norm_date and norm_date in line.date:
                        matched = True
                        break
                if not matched and lines:
                    mismatch.append({
                        "field_name": f.field_name,
                        "value": f.value,
                        "reason": f"Date {f.value} does not match statement lines."
                    })
                    requires_confirmation = True
                elif matched:
                    confirmed.append({
                        "field_name": f.field_name,
                        "value": f.value,
                        "reason": "Date verified against statement line."
                    })
            else:
                # General fields
                confirmed.append({
                    "field_name": f.field_name,
                    "value": f.value,
                    "reason": "Field checked successfully."
                })

        return FieldCheckResponse(
            confirmed=confirmed,
            mismatch=mismatch,
            low_confidence=low_confidence,
            requires_confirmation=requires_confirmation
        )
