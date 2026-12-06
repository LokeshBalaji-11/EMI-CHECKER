import os
import re
from pathlib import Path
from typing import Any
import yaml

class NachCodeService:
    _data: dict[str, Any] = {}

    @classmethod
    def load_codes(cls) -> dict[str, Any]:
        if cls._data:
            return cls._data
        path = Path(__file__).parent.parent.parent / "content" / "nach_codes.yaml"
        if not path.exists():
            path = Path("backend/content/nach_codes.yaml")
        if not path.exists():
            path = Path("content/nach_codes.yaml")
        
        if path.exists():
            with open(path, "r", encoding="utf-8") as f:
                cls._data = yaml.safe_load(f) or {}
        return cls._data

    @classmethod
    def lookup(cls, code: str | None) -> dict[str, Any]:
        data = cls.load_codes()
        codes_dict = data.get("codes", {})
        
        normalized_code = str(code).strip().zfill(2) if code else "reason_unknown"
        if normalized_code in codes_dict:
            return codes_dict[normalized_code]
        
        # Check direct match if zero-padding wasn't intended (e.g. "reason_unknown" or non-numeric)
        if code and str(code).strip() in codes_dict:
            return codes_dict[str(code).strip()]

        # Missing or unknown code handling per Task 24D rules
        unknown_entry = codes_dict.get("reason_unknown", {
            "code": "reason_unknown",
            "cause_category": "unknown",
            "plain_language_meaning": "Return reason code is missing or not specified.",
            "effect_on_verdict": "Undetermined cause / needs review.",
            "recommended_claim": "Ask the lender to state the return reason code in writing."
        })
        return unknown_entry

    @classmethod
    def process_transaction_or_sms(cls, text: str, amount: float | None = None, is_reject: bool | None = None) -> dict[str, Any]:
        # Detect whether it's a reject vs return
        text_lower = text.lower()
        detected_is_reject = is_reject if is_reject is not None else ("reject" in text_lower)
        
        # Extract reason code (e.g., code 01, reason code 15, code: 57, NACH return 04, etc.)
        code_match = re.search(r"(?:code|reason\s*code|return\s*code|reject\s*code)[:\s#-]*(?:0)?([0-9]{2}|reason_unknown)", text, re.IGNORECASE)
        if not code_match:
            # Try matching standalone two-digit codes in context of return/reject
            code_match = re.search(r"\b(01|04|13|14|15|27|57|59|61|68)\b", text)
        
        raw_code = code_match.group(1) if code_match else None
        code_info = cls.lookup(raw_code)
        
        cause_category = code_info.get("cause_category", "unknown")
        recommended_claim = code_info.get("recommended_claim", "")
        
        # Rule: Lender-side or duplicate causes support a refund claim even when the balance was low
        supports_refund = cause_category in ("lender", "duplicate")
        
        # Rule: If code is missing (or unknown), add "ask the lender to state the return reason code in writing"
        if not raw_code or code_info.get("code") == "reason_unknown":
            if "ask the lender to state the return reason code in writing" not in recommended_claim.lower():
                recommended_claim = f"{recommended_claim}; Ask the lender to state the return reason code in writing."

        return {
            "reason_code": raw_code if raw_code else "reason_unknown",
            "reason_narration": text.strip(),
            "cause_category": cause_category,
            "plain_language_meaning": code_info.get("plain_language_meaning"),
            "effect_on_verdict": code_info.get("effect_on_verdict"),
            "recommended_claim": recommended_claim,
            "is_reject": detected_is_reject,
            "supports_refund": supports_refund
        }
