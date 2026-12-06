import json
import re
from pathlib import Path
from urllib.parse import urlsplit

from app.models.fraud import FraudCheckResult, MessageFraudRequest, PaymentProofRequest


class FraudDetectorService:
    _lender_directory: list[dict] | None = None

    @classmethod
    def _directory(cls) -> list[dict]:
        if cls._lender_directory is None:
            directory_path = Path(__file__).parent.parent / "content" / "lenders.json"
            try:
                cls._lender_directory = json.loads(directory_path.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                cls._lender_directory = []
        return cls._lender_directory

    @staticmethod
    def _host(url: str) -> tuple[str, str]:
        candidate = url.strip().strip("<>[]{}()\"'").rstrip(".,;!")
        if candidate.lower().startswith("www.") or "://" not in candidate:
            candidate = f"https://{candidate}"
        try:
            parsed = urlsplit(candidate)
            hostname = parsed.hostname or ""
            if not hostname:
                return "", ""
            hostname = hostname.encode("idna").decode("ascii").casefold().removeprefix("www.").rstrip(".")
            return hostname, parsed.scheme.casefold()
        except (UnicodeError, ValueError):
            return "", ""

    @staticmethod
    def _matches_domain(host: str, domains: list[str]) -> bool:
        return any(host == domain or host.endswith(f".{domain}") for domain in domains)

    @staticmethod
    def analyze_payment_proof(req: PaymentProofRequest) -> FraudCheckResult:
        score = 0
        reasons: list[str] = []

        if not req.proof_reference_number:
            score += 30
            reasons.append("Missing payment reference number in proof")

        if req.proof_amount is not None:
            matched = any(abs(tx.amount - req.proof_amount) < 0.01 for tx in req.statement.transactions)
            if not matched:
                score += 40
                reasons.append("Payment proof amount does not match any statement transaction")
        else:
            score += 20
            reasons.append("Payment proof amount missing")

        if "edit" in req.proof_text.lower() or "photoshop" in req.proof_text.lower():
            score += 50
            reasons.append("Suspected edited metadata or text indicators found")

        # If reference number is provided and amount matched, keep score low
        if req.proof_reference_number and req.proof_amount is not None:
            matched = any(abs(tx.amount - req.proof_amount) < 0.01 for tx in req.statement.transactions)
            if matched and not ("edit" in req.proof_text.lower() or "photoshop" in req.proof_text.lower()):
                score = 0
                reasons = []

        risk_level = "LOW"
        if score >= 75:
            risk_level = "CRITICAL"
        elif score >= 50:
            risk_level = "HIGH"
        elif score >= 25:
            risk_level = "MEDIUM"

        return FraudCheckResult(risk_score=min(score, 100), risk_level=risk_level, reasons=reasons)

    @staticmethod
    def analyze_message(req: MessageFraudRequest) -> FraudCheckResult:
        score = 0
        reasons: list[str] = []
        reason_codes: list[str] = []
        msg_lower = req.message.casefold()
        directory = FraudDetectorService._directory()

        def add(code: str, explanation: str, points: int) -> None:
            nonlocal score
            if code not in reason_codes:
                score += points
                reason_codes.append(code)
                reasons.append(explanation)

        claims: list[dict] = []
        for lender in directory:
            names = [lender.get("lender", ""), *lender.get("aliases", [])]
            if any(name and name.casefold() in msg_lower for name in names):
                claims.append(lender)

        urls = list(req.urls)
        urls.extend(re.findall(r"(?i)\b(?:https?://|www\.)[^\s<>\"']+", req.message))
        urls = list(dict.fromkeys(url.strip() for url in urls if url.strip()))
        official_domains = {
            str(domain).casefold().removeprefix("www.").strip(".")
            for lender in directory
            for domain in [*lender.get("domains", []), *lender.get("message_domains", [])]
            if domain
        }

        for url in urls:
            host, scheme = FraudDetectorService._host(url)
            if not host:
                add("malformed_link", "A link could not be read clearly. Open your lender’s app or type its official address yourself.", 35)
                continue
            lender_domain_match = next(
                (
                    lender for lender in claims
                    if FraudDetectorService._matches_domain(
                        host,
                        [str(domain).casefold().removeprefix("www.") for domain in [*lender.get("domains", []), *lender.get("message_domains", [])]],
                    )
                ),
                None,
            )
            known_domain = FraudDetectorService._matches_domain(host, list(official_domains))
            if "xn--" in host or any(shortener in host for shortener in ("bit.ly", "tinyurl.com", "t.co", "goo.gl", "cutt.ly")):
                add("obscured_link", "The link uses a shortened or encoded address, so its destination is hard to verify.", 60)
            elif claims and not lender_domain_match:
                claimed_lenders = ", ".join(lender["lender"] for lender in claims)
                add("lookalike_domain", f"The message names {claimed_lenders}, but the link domain {host} is outside its curated official domains.", 60)
            elif not claims and not known_domain:
                add("unknown_link", "The link is not listed in the curated lender directory. Confirm it with your lender before opening it.", 35)
            if scheme == "http":
                add("insecure_link", "The link does not use an encrypted HTTPS connection.", 30)

        urgent_terms = ("pay immediately", "pay now", "urgent payment", "immediate payment", "act now", "last chance", "within 10 minutes", "within 24 hours", "overdue")
        if any(term in msg_lower for term in urgent_terms):
            add("urgent_payment", "The message pressures you to pay quickly.", 25)
        if any(term in msg_lower for term in ("police case", "arrest warrant", "recovery agent will", "send recovery agents", "we will visit", "legal action today", "threat", "blackmail")):
            add("threatening_language", "The message uses threats or intimidation to force a payment.", 40)
        if any(term in msg_lower for term in ("account will be blocked", "blocked today", "account will be suspended", "kyc will be blocked")):
            add("account_threat", "The message threatens to block or suspend an account unless you act.", 25)
        if any(term in msg_lower for term in ("share otp", "send otp", "tell us your otp", "share your pin", "share your password", "enter your otp", "card cvv")):
            add("credential_request", "The message asks for a one-time code, PIN, password or card security detail. Do not share these.", 55)
        if any(term in msg_lower for term in ("screen sharing", "install anydesk", "install teamviewer", "remote access", "download this app to pay")):
            add("remote_access_request", "The message asks you to install an app or give someone remote access to your device.", 50)

        sender = req.sender.strip().casefold()
        if sender and claims:
            claimed_sender_ids = {str(sender_id).casefold() for lender in claims for sender_id in lender.get("sender_ids", []) if sender_id}
            if claimed_sender_ids:
                sender_parts = {part for part in re.split(r"[^a-z0-9]+", sender) if part}
                if not claimed_sender_ids.intersection(sender_parts) and sender not in claimed_sender_ids:
                    add("sender_id_mismatch", "The sender ID does not match a sender ID listed for the named lender.", 40)

        risk_level = "LOW"
        if score >= 75:
            risk_level = "CRITICAL"
        elif score >= 50:
            risk_level = "HIGH"
        elif score >= 25:
            risk_level = "MEDIUM"

        return FraudCheckResult(risk_score=min(score, 100), risk_level=risk_level, reasons=reasons, reason_codes=reason_codes)
