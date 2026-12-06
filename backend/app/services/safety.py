import json
from pathlib import Path
from typing import Any, ClassVar

from pydantic import BaseModel, Field


class ShieldAnalyzeRequest(BaseModel):
    text: str
    age_group: str = Field("unknown", description="minor, adult, unknown")
    has_paid: bool = Field(False)

class SafetyResource(BaseModel):
    name: str
    contact: str
    last_verified: str

class ShieldAnalyzeResponse(BaseModel):
    risk_level: str = Field(..., description="LOW, MEDIUM, HIGH, CRITICAL")
    coercion_signals: list[str] = Field(default_factory=list)
    action_plan: list[str] = Field(default_factory=list)
    resources: list[SafetyResource] = Field(default_factory=list)
    support_priority: bool = Field(False, description="True if self-harm or hopelessness detected")

class SafetyService:
    _resources_data: ClassVar[dict[str, Any]] = {}

    @classmethod
    def _load_resources(cls) -> dict[str, Any]:
        if cls._resources_data:
            return cls._resources_data
        path = Path(__file__).parent.parent / "content" / "safety_resources.json"
        if path.exists():
            with open(path, "r", encoding="utf-8") as f:
                cls._resources_data = json.load(f)
        return cls._resources_data

    @staticmethod
    def load_safety_playbook() -> dict[str, Any]:
        import yaml
        path = Path(__file__).parent.parent / "content" / "safety.yaml"
        data = yaml.safe_load(path.read_text(encoding="utf-8"))
        if not isinstance(data, dict) or not data.get("source_url") or not data.get("last_verified"):
            raise ValueError("Safety content requires source_url and last_verified")
        return data

    @staticmethod
    def analyze(req: ShieldAnalyzeRequest) -> ShieldAnalyzeResponse:
        text_lower = req.text.lower()
        signals: list[str] = []

        coercion_patterns = {
            "deadline": ["urgent", "today", "within 1 hour", "last warning", "deadline"],
            "payment_demand": ["pay immediately", "transfer now", "clear dues", "upi collect"],
            "threat": ["contact family", "call your friends", "defamation", "police", "legal action", "morpha", "share photos"],
            "pressure": ["switch apps", "whatsapp only", "delete app"]
        }

        for cat, kws in coercion_patterns.items():
            if any(kw in text_lower for kw in kws):
                signals.append(cat)

        distress_keywords = ["suicide", "end my life", "hopeless", "can't go on", "die", "kill myself"]
        is_distressed = any(dk in text_lower for dk in distress_keywords)

        risk_level = "LOW"
        if is_distressed or len(signals) >= 3:
            risk_level = "CRITICAL"
        elif len(signals) == 2:
            risk_level = "HIGH"
        elif len(signals) == 1:
            risk_level = "MEDIUM"

        action_plan = [
            "Do not pay further amounts to unverified threats or QR codes.",
            "Keep all evidence (screenshots, chat logs, call recordings).",
            "Block harassing numbers and report them.",
            "Report immediately at cybercrime.gov.in or call helpline 1930."
        ]

        if req.has_paid:
            action_plan.append("Export and secure your money-trail evidence pack for banking dispute.")

        resources_dict = SafetyService._load_resources()
        resources: list[SafetyResource] = []

        if is_distressed:
            for r in resources_dict.get("general", []):
                if "Mental Health" in r["name"] or r["contact"] == "14416":
                    resources.insert(0, SafetyResource(**r))

        for r in resources_dict.get("general", []):
            if not any(res.contact == r["contact"] for res in resources):
                resources.append(SafetyResource(**r))

        if req.age_group == "minor":
            for r in resources_dict.get("minor", []):
                resources.append(SafetyResource(**r))
            action_plan.append("Contact Childline at 1098 and report non-consensual imagery to Take It Down (NCMEC).")
        elif req.age_group == "adult":
            for r in resources_dict.get("adult", []):
                resources.append(SafetyResource(**r))
            action_plan.append("Report intimate image abuse to StopNCII.org.")

        return ShieldAnalyzeResponse(
            risk_level=risk_level,
            coercion_signals=signals,
            action_plan=action_plan,
            resources=resources,
            support_priority=is_distressed
        )
