import json
import re
from decimal import Decimal
from pathlib import Path
from typing import Any, ClassVar, Optional
from urllib.parse import urlsplit
from pydantic import BaseModel, Field
from app.core.config import settings
from app.core.errors import AppError

class GrievanceContactResult(BaseModel):
    lender: str
    grievance_email: Optional[str] = None
    form_url: Optional[str] = None
    source_url: Optional[str] = None
    verified: bool = Field(default=False)
    status: str = Field(default="unverified")
    last_verified: Optional[str] = None
    snippet: Optional[str] = None
    manual_entry_required: bool = Field(default=False)
    fallback_source_url: Optional[str] = None
    allowed_domains: list[str] = Field(default_factory=list)
    entity_type: Optional[str] = None
    known_sender_ids: list[str] = Field(default_factory=list)
    official_domains: list[str] = Field(default_factory=list)
    schedule_of_charges_url: Optional[str] = None

class EscalationPrefillRequest(BaseModel):
    lender_name: str
    ticket_id: Optional[str] = None
    disputed_amount: Decimal = Decimal("0")
    issue_description: str = ""

class ContactSafetyService:
    @staticmethod
    def validate_recipient(lender_name: str, email: str, source_url: str | None, source_checked: bool, manual_contact: bool) -> None:
        if not source_checked:
            raise AppError("SOURCE_CHECK_REQUIRED", "Confirm that you checked the contact source before sending", status_code=400)

        email_match = re.fullmatch(r"[^\s@]+@([A-Za-z0-9.-]+)", email)
        if not email_match:
            raise AppError("INVALID_RECIPIENT", "Enter a valid grievance email address", status_code=400)
        email_domain = email_match.group(1).casefold().strip(".")
        contact = GrievanceService.resolve_contact(lender_name)
        allowed_domains = set(contact.allowed_domains)
        source_host = ""
        if source_url:
            parsed = urlsplit(source_url)
            try:
                valid_port = parsed.port in (None, 443)
            except ValueError:
                valid_port = False
            if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password or not valid_port:
                raise AppError("INVALID_CONTACT_SOURCE", "Use an HTTPS source page", status_code=400)
            source_host = parsed.hostname.casefold().removeprefix("www.").strip(".")

        if contact.allowed_domains:
            allowed_domains |= {domain.removeprefix("www.") for domain in contact.allowed_domains}
            if not source_host:
                raise AppError("CONTACT_SOURCE_REQUIRED", "Provide the directory source or an official contact page", status_code=400)
            if source_host not in allowed_domains:
                raise AppError("INVALID_CONTACT_SOURCE", "The source page is outside the lender's curated domains", status_code=400)
            if email_domain not in allowed_domains:
                raise AppError("LOOKALIKE_DOMAIN_BLOCKED", "This email domain does not match the lender's curated domains", details={"allowed_domains": sorted(allowed_domains)}, status_code=400)
            if not manual_contact and contact.grievance_email and email.casefold() != contact.grievance_email.casefold():
                raise AppError("MANUAL_CONFIRMATION_REQUIRED", "Use the curated address or switch to manual entry and verify the source", status_code=400)
        else:
            if not manual_contact or not source_host:
                raise AppError("CONTACT_SOURCE_REQUIRED", "Manual contacts need an HTTPS source page and manual verification", status_code=400)
            if email_domain != source_host:
                raise AppError("LOOKALIKE_DOMAIN_BLOCKED", "The email domain must exactly match the domain of the source page", details={"source_domain": source_host}, status_code=400)

class EscalationPrefillResponse(BaseModel):
    ombudsman_portal_url: str = "https://cms.rbi.org.in"
    ombudsman_email: str = "crpc@rbi.org.in"
    prefilled_subject: str
    prefilled_body: str
    wait_period_days: int = 30
    filing_window_days: int = 90
    note: str = "File with the RBI Ombudsman within 90 days of the applicable deadline or the entity's last communication, whichever is later."
    source_url: str = "https://www.rbi.org.in/Scripts/FAQDisplay.aspx?Id=153"
    last_verified: str = "2026-12-05"

class GrievanceService:
    _cache: ClassVar[dict[str, GrievanceContactResult]] = {}
    _lenders_data: ClassVar[list[dict[str, Any]]] = []

    @classmethod
    def _load_lenders(cls) -> list[dict[str, Any]]:
        if cls._lenders_data:
            return cls._lenders_data
        base_dir = Path(__file__).parent.parent / "content"
        dest_path = base_dir / "destinations.json"
        lenders_path = base_dir / "lenders.json"
        
        path = dest_path if dest_path.exists() else lenders_path
        if path.exists():
            with open(path, "r", encoding="utf-8") as f:
                cls._lenders_data = json.load(f)
            for entry in cls._lenders_data:
                if not entry.get("source_url") or not entry.get("last_verified"):
                    raise ValueError("Directory entries require source_url and last_verified")
        return cls._lenders_data

    @classmethod
    def resolve_contact(cls, lender_name: str) -> GrievanceContactResult:
        key = re.sub(r"[^a-z0-9]+", " ", lender_name.casefold()).strip()
        if key in cls._cache:
            return cls._cache[key]

        lenders = cls._load_lenders()
        for l in lenders:
            directory_names = [l["lender"], *l.get("aliases", [])]
            normalized_names = [re.sub(r"[^a-z0-9]+", " ", name.casefold()).strip() for name in directory_names]
            if key in normalized_names:
                email = l.get("grievance_email")
                email_match = re.fullmatch(r"[^\s@]+@((?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,})", email or "")
                allowed_domains = [d.casefold().strip(".") for d in l.get("domains", []) if d]
                if email_match:
                    email_domain = email_match.group(1).casefold().strip(".")
                    if email_domain not in allowed_domains:
                        allowed_domains.append(email_domain)
                status_val = l.get("status", "unverified")
                
                result = GrievanceContactResult(
                    lender=l["lender"],
                    grievance_email=email,
                    form_url=l.get("form_url"),
                    source_url=l.get("source_url"),
                    verified=False, # Marked unverified until checked against official page
                    status=status_val,
                    last_verified=l.get("last_verified"),
                    snippet=f"Directory entry for {l['lender']}. Status: {status_val}.",
                    manual_entry_required=not bool(email_match),
                    allowed_domains=allowed_domains,
                    entity_type=l.get("entity_type"),
                    known_sender_ids=l.get("known_sender_ids", []),
                    official_domains=l.get("official_domains", l.get("domains", [])),
                    schedule_of_charges_url=l.get("schedule_of_charges_url"),
                )
                cls._cache[key] = result
                return result

        # Missing lender fallback
        fallback_url = "https://cms.rbi.org.in" if not settings.enable_live_search else f"https://www.google.com/search?q={lender_name}+grievance+redressal"
        result = GrievanceContactResult(
            lender=lender_name,
            verified=False,
            status="unverified",
            manual_entry_required=True,
            fallback_source_url=fallback_url,
            allowed_domains=[],
            snippet="Lender not found in official directory. Manual entry required with official source link."
        )
        cls._cache[key] = result
        return result

    @classmethod
    def prefill_escalation(cls, req: EscalationPrefillRequest) -> EscalationPrefillResponse:
        ticket_tag = f"[ClearEMI-Ref {req.ticket_id}]" if req.ticket_id else "[ClearEMI-Ref]"
        subject = f"RBI Ombudsman Complaint: {req.lender_name} {ticket_tag}"
        body = (
            f"To,\nThe Centralised Receipt and Processing Centre (CRPC),\nReserve Bank of India.\n\n"
            f"Subject: Complaint against {req.lender_name} {ticket_tag}\n\n"
            f"Details of Grievance:\n"
            f"Lender: {req.lender_name}\n"
            f"Disputed Amount: Rs. {req.disputed_amount:,.2f}\n"
            f"Description: {req.issue_description}\n\n"
            f"First complain to the regulated entity. Allow 30 days or the longer timeline prescribed for this issue, unless the reply is already unsatisfactory.\n"
            f"An RBI Ombudsman complaint may then be filed within 90 days from the applicable timeline's expiry or the entity's last communication, whichever is later.\n"
            f"Requesting intervention and redressal under the Reserve Bank - Integrated Ombudsman Scheme, 2026.\n\n"
            f"File through CMS: https://cms.rbi.org.in or email crpc@rbi.org.in."
        )
        return EscalationPrefillResponse(
            prefilled_subject=subject,
            prefilled_body=body
        )
