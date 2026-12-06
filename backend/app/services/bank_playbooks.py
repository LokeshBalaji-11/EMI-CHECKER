import json
import re
from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, Field, ValidationError

ChannelType = Literal["phone", "app", "web", "sms", "email", "branch"]


class BankChannel(BaseModel):
    type: ChannelType
    product: str
    value: str
    source_url: str = Field(min_length=1)
    last_verified: str = Field(min_length=1)


class BankPlaybook(BaseModel):
    bank: str
    aliases: list[str] = Field(default_factory=list)
    official_domains: list[str] = Field(default_factory=list)
    source_url: str = Field(min_length=1)
    last_verified: str = Field(min_length=1)
    verification_status: Literal["unverified", "verified"] = "unverified"
    channels: list[BankChannel] = Field(default_factory=list)
    phishing_report_email: str | None = None
    dispute_form_url: str | None = None
    grievance_escalation: list[str] = Field(default_factory=list)
    conflicts: list[str] = Field(default_factory=list)
    covered_by_rbi_framework: bool


class FraudPlaybookResult(BaseModel):
    bank: str
    product: str | None = None
    found: bool
    verification_status: str = "unverified"
    official_domains: list[str] = Field(default_factory=list)
    channels: list[BankChannel] = Field(default_factory=list)
    phishing_report_email: str | None = None
    dispute_form_url: str | None = None
    grievance_escalation: list[str] = Field(default_factory=list)
    conflicts: list[str] = Field(default_factory=list)
    generic_steps: list[str] = Field(default_factory=list)
    official_fraud_page_url: str | None = None
    source_url: str | None = None
    last_verified: str | None = None
    message: str


DEFAULT_PATH = Path(__file__).parent.parent / "content" / "bank_playbooks.json"
GENERIC_STEPS = [
    "Contact your bank using the number on your card or the official app/website.",
    "Ask the bank to block the affected payment method and raise a fraud dispute.",
    "If money was sent, report promptly at https://cybercrime.gov.in or call 1930.",
    "Keep screenshots and transaction references; never share an OTP, PIN or password.",
]


def load_bank_playbooks(path: Path = DEFAULT_PATH) -> list[BankPlaybook]:
    try:
        raw: Any = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(raw, list):
            raise TypeError("Bank playbooks must be a JSON array")
        entries = [BankPlaybook.model_validate(item) for item in raw]
    except (OSError, json.JSONDecodeError, ValidationError) as exc:
        raise ValueError(f"Invalid bank playbook content: {exc}") from exc
    names: set[str] = set()
    for entry in entries:
        for name in [entry.bank, *entry.aliases]:
            key = _normalize(name)
            if key in names:
                raise ValueError(f"Duplicate bank alias: {name}")
            names.add(key)
    return entries


def _normalize(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", value.casefold()).strip()


def get_bank_playbook(bank: str, product: str | None = None) -> FraudPlaybookResult:
    key = _normalize(bank)
    match = next(
        (p for p in load_bank_playbooks() if key in {_normalize(n) for n in [p.bank, *p.aliases]}),
        None,
    )
    if match is None:
        directory = _directory_pointer(bank)
        return FraudPlaybookResult(
            bank=bank,
            product=product,
            found=False,
            generic_steps=GENERIC_STEPS,
            official_fraud_page_url=directory,
            source_url=directory,
            message="No curated playbook is available. Use the fraud contact shown inside your bank’s official app or website.",
        )
    channels = match.channels
    if product:
        channels = [c for c in channels if c.product.casefold() in {product.casefold(), "all"}]
    return FraudPlaybookResult(
        bank=match.bank,
        product=product,
        found=True,
        verification_status=match.verification_status,
        official_domains=match.official_domains,
        channels=channels,
        phishing_report_email=match.phishing_report_email,
        dispute_form_url=match.dispute_form_url,
        grievance_escalation=match.grievance_escalation,
        conflicts=match.conflicts,
        source_url=match.source_url,
        last_verified=match.last_verified,
        message="Check the source page before using a contact. This entry is unverified until confirmed.",
    )


def _directory_pointer(bank: str) -> str | None:
    path = Path(__file__).parent.parent / "content" / "destinations.json"
    try:
        lenders = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None
    key = _normalize(bank)
    for lender in lenders:
        if key in {_normalize(n) for n in [lender.get("lender", ""), *lender.get("aliases", [])]}:
            return lender.get("source_url")
    return None
