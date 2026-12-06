import base64
from base64 import urlsafe_b64encode
from datetime import UTC, date, datetime, timedelta
from email.message import EmailMessage
import textwrap
import urllib.parse
from pydantic import BaseModel, Field, field_validator
from app.core.errors import AppError
from app.models.domain import Statement
from app.models.scoring import ScoreBreakdown
from app.models.verification import VerifyResponse
from app.services.grievance import ContactSafetyService

class EvidencePackRequest(BaseModel):
    statement: Statement
    verification: VerifyResponse
    score: ScoreBreakdown
    scheduled_emi: float = 5000.0
    account_balance: float = 12000.0
    disputed_charge: float = 590.0
    institution_type: str = "nbfc"

class EmailCapTracker:
    _ticket_counts: dict[str, int] = {}
    _daily_counts: dict[str, int] = {}

    @classmethod
    def check_and_increment(cls, ticket_id: str | None) -> None:
        today_str = datetime.now(UTC).strftime("%Y-%m-%d")
        daily_count = cls._daily_counts.get(today_str, 0)
        if daily_count >= 20:
            raise AppError("EMAIL_CAP_EXCEEDED", "Daily email cap exceeded (max 20 per day)", status_code=429)

        if ticket_id:
            ticket_count = cls._ticket_counts.get(ticket_id, 0)
            if ticket_count >= 5:
                raise AppError("EMAIL_CAP_EXCEEDED", "Email cap per ticket exceeded (max 5 per ticket)", status_code=429)
            cls._ticket_counts[ticket_id] = ticket_count + 1

        cls._daily_counts[today_str] = daily_count + 1

class EmailComposeRequest(BaseModel):
    to_email: str = Field(pattern=r"(?i)^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$", description="Recipient email address")
    lender_name: str = Field("Test Bank", description="Lender name")
    contact_source_url: str | None = None
    contact_source_checked: bool = False
    manual_contact: bool = False
    recipient_name: str
    subject: str
    body: str
    pdf_attachment_bytes: str | None = Field(None, description="Base64 encoded PDF bytes")
    evidence_grade: str = Field("Moderate", description="Evidence grade: Insufficient, Weak, Moderate, Strong")
    attestation_true: bool = Field(False, description="I confirm this information is true")
    ticket_id: str | None = None
    in_reply_to: str | None = None
    references: str | None = None

    @field_validator("subject", "in_reply_to", "references")
    @classmethod
    def reject_header_line_breaks(cls, value: str | None) -> str | None:
        # EmailMessage rejects newline-bearing headers; fail as a normal API
        # validation error rather than allowing the compose endpoint to 500.
        if value and ("\r" in value or "\n" in value):
            raise ValueError("Email header values must not contain line breaks")
        return value

class EmailComposeResponse(BaseModel):
    to: str
    subject: str
    body: str
    raw_mime_base64url: str
    gmail_compose_url: str
    mailto_link: str

class IcsReminderRequest(BaseModel):
    next_emi_date: date
    escalation_days: int = Field(30)

class OutputBuilderService:
    @staticmethod
    def generate_pdf_summary(req: EvidencePackRequest) -> bytes:
        from app.services.verification import RuleLibrary
        rules = RuleLibrary.load_rules()
        relevant_rules = [r for r in rules if req.institution_type in r.applies_to]

        lines = [
            "==================================================",
            "        CUSTOMER COMPLAINT BRIEF (1-Page)",
            "==================================================",
            f"Bank Name: {req.statement.bank_name}",
            f"Account (Masked): {req.statement.account_number_masked}",
            f"Scheduled EMI: Rs. {req.scheduled_emi:,.2f}",
            f"Account Balance at Due: Rs. {req.account_balance:,.2f}",
            f"Disputed Charge (incl. GST): Rs. {req.disputed_charge:,.2f}",
            f"Verdict: {req.verification.verdict}",
            f"Calculated Refund Due: Rs. {req.verification.refund_amount or 0.0:,.2f}",
            "--------------------------------------------------",
            "Verdict Reasons:",
        ]
        for r in req.verification.reasons:
            lines.append(f" - {r}")
            
        lines.append("--------------------------------------------------")
        lines.append("Rule Citations & Verified Dates (RB-IOS 2026 Windows):")
        lines.append("Wait Window: 30 days | Filing Window: 1 year from grievance rejection")
        for rule in relevant_rules:
            lines.append(f" • [{rule.id}] {rule.source_title} ({rule.reference_number})")
            lines.append(f"   Plain language: {rule.plain_language}")
            lines.append(f"   Verified Date: {rule.last_verified} | URL: {rule.url}")
            
        lines.append("--------------------------------------------------")
        lines.append("DISCLAIMER: Prepared on customer's behalf. Not legal advice.")
        lines.append("==================================================")
        report_text = "\n".join(lines)

        # Build a small, dependency-free, single-page PDF. Keeping this here avoids
        # returning plain text with a PDF content type, which browsers cannot open.
        ascii_lines: list[str] = []
        for line in report_text.splitlines():
            safe_line = line.replace("₹", "Rs.").replace("•", "*").encode("ascii", "replace").decode("ascii")
            safe_line = "".join(char if char.isprintable() else " " for char in safe_line)
            ascii_lines.extend(textwrap.wrap(safe_line, width=94, replace_whitespace=False) or [""])

        page_height = 842
        line_count = max(len(ascii_lines), 1)
        font_size = max(3, min(10, int(700 / line_count)))
        leading = max(font_size, min(font_size + 2, int(740 / line_count)))
        stream_lines = ["BT", f"/F1 {font_size} Tf", f"40 {page_height - 48} Td", f"{leading} TL"]
        for line in ascii_lines:
            escaped = line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
            stream_lines.append(f"({escaped}) Tj T*")
        stream_lines.append("ET")
        stream = "\n".join(stream_lines).encode("ascii")

        objects = [
            b"<< /Type /Catalog /Pages 2 0 R >>",
            b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
            b"<< /Length " + str(len(stream)).encode("ascii") + b" >>\nstream\n" + stream + b"\nendstream",
        ]
        pdf = bytearray(b"%PDF-1.4\n%ClearEMI PDF\n")
        # Include a readable comment for diagnostics and indexing; the rendered page
        # remains the authoritative attachment content.
        for line in report_text.splitlines():
            safe_line = line.replace("₹", "Rs.").replace("•", "*").encode("ascii", "replace")
            pdf.extend(b"% " + safe_line + b"\n")
        offsets = [0]
        for index, obj in enumerate(objects, start=1):
            offsets.append(len(pdf))
            pdf.extend(f"{index} 0 obj\n".encode("ascii"))
            pdf.extend(obj)
            pdf.extend(b"\nendobj\n")
        xref_offset = len(pdf)
        pdf.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
        pdf.extend(b"0000000000 65535 f \n")
        for offset in offsets[1:]:
            pdf.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
        pdf.extend(f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n".encode("ascii"))
        return bytes(pdf)

    @staticmethod
    def compose_email(req: EmailComposeRequest) -> EmailComposeResponse:
        grade = req.evidence_grade.lower()
        if grade in ("weak", "insufficient"):
            raise AppError("WEAK_EVIDENCE", "Evidence grade must be Moderate or higher to send an accusation", status_code=400)

        if not req.attestation_true:
            raise AppError("ATTESTATION_REQUIRED", "You must confirm that this information is true ('I confirm this information is true')", status_code=400)

        ContactSafetyService.validate_recipient(
            req.lender_name,
            req.to_email,
            req.contact_source_url,
            req.contact_source_checked,
            req.manual_contact,
        )

        subject = req.subject
        if req.ticket_id and "ClearEMI-Ref" not in subject:
            clean_ticket = req.ticket_id.strip()
            if not clean_ticket.startswith("ClearEMI-Ref"):
                subject = f"{subject} [ClearEMI-Ref {clean_ticket}]"

        msg = EmailMessage()
        msg["To"] = req.to_email
        msg["Subject"] = subject
        msg.set_content(req.body)

        if req.in_reply_to:
            msg["In-Reply-To"] = req.in_reply_to
        if req.references:
            msg["References"] = req.references

        if req.pdf_attachment_bytes:
            try:
                pdf_data = base64.b64decode(req.pdf_attachment_bytes, validate=True)
            except (ValueError, TypeError) as exc:
                raise AppError("INVALID_ATTACHMENT", "Evidence attachment must be valid base64-encoded PDF data", status_code=400) from exc
            msg.add_attachment(
                pdf_data,
                maintype="application",
                subtype="pdf",
                filename="masked_evidence.pdf"
            )

        raw_bytes = msg.as_bytes()
        raw_b64url = urlsafe_b64encode(raw_bytes).decode("ascii").rstrip("=")

        encoded_to = urllib.parse.quote(req.to_email, safe="")
        encoded_subject = urllib.parse.quote(subject, safe="")
        encoded_body = urllib.parse.quote(req.body, safe="")

        gmail_compose_url = f"https://mail.google.com/mail/?view=cm&fs=1&to={encoded_to}&su={encoded_subject}&body={encoded_body}"
        mailto_link = f"mailto:{encoded_to}?subject={encoded_subject}&body={encoded_body}"

        EmailCapTracker.check_and_increment(req.ticket_id)

        return EmailComposeResponse(
            to=req.to_email,
            subject=subject,
            body=req.body,
            raw_mime_base64url=raw_b64url,
            gmail_compose_url=gmail_compose_url,
            mailto_link=mailto_link
        )

    @staticmethod
    def generate_ics(req: IcsReminderRequest) -> str:
        now_str = datetime.now(UTC).strftime("%Y%m%dT%H%M%SZ")
        emi_date_str = req.next_emi_date.strftime("%Y%m%d")
        esc_date = req.next_emi_date + timedelta(days=req.escalation_days)
        esc_date_str = esc_date.strftime("%Y%m%d")

        ics_content = f"""BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//EMI Dispute Assistant//EN
BEGIN:VEVENT
UID:emi-due-{emi_date_str}@app.local
DTSTAMP:{now_str}
DTSTART;VALUE=DATE:{emi_date_str}
SUMMARY:EMI Due Date Reminder
DESCRIPTION:Your EMI payment is due today. Ensure sufficient balance or check mandate status.
END:VEVENT
BEGIN:VEVENT
UID:escalation-{esc_date_str}@app.local
DTSTAMP:{now_str}
DTSTART;VALUE=DATE:{esc_date_str}
SUMMARY:Grievance Escalation Reminder (30 Days)
DESCRIPTION:30 days have passed since your grievance submission. You can now escalate to RBI Ombudsman.
END:VEVENT
END:VCALENDAR
"""
        return ics_content
