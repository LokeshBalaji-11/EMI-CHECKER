import csv
import io
import re
from datetime import date

from app.core.masking import mask_account_number
from app.models.domain import LoanDetails, SmsAlert, SourceRef, Statement, Transaction
from app.services.nach_codes import NachCodeService


class ExtractionService:
    @staticmethod
    def parse_csv(content: bytes, filename: str) -> Statement:
        text = content.decode("utf-8", errors="ignore")
        reader = csv.reader(io.StringIO(text))
        transactions: list[Transaction] = []
        loans: list[LoanDetails] = []
        
        for idx, row in enumerate(reader, start=1):
            if not row or any(h in row[0].lower() for h in ["date", "desc", "amount"]):
                continue
            if len(row) >= 3:
                try:
                    tx_date = date.fromisoformat(row[0].strip())
                    amount = float(row[1].strip())
                    desc = row[2].strip()
                    balance = float(row[3].strip()) if len(row) > 3 and row[3].strip() else None
                    
                    nach_info = NachCodeService.process_transaction_or_sms(desc)
                    
                    transactions.append(
                        Transaction(
                            date=tx_date,
                            amount=amount,
                            description=desc,
                            balance=balance,
                            type="CREDIT" if amount > 0 else "DEBIT",
                            source_ref=SourceRef(page=None, line=idx, raw_snippet=",".join(row)),
                            reason_code=nach_info["reason_code"],
                            reason_narration=nach_info["reason_narration"],
                            cause_category=nach_info["cause_category"],
                            plain_language_meaning=nach_info["plain_language_meaning"],
                            effect_on_verdict=nach_info["effect_on_verdict"],
                            recommended_claim=nach_info["recommended_claim"],
                            is_reject=nach_info["is_reject"],
                            supports_refund=nach_info["supports_refund"]
                        )
                    )
                except ValueError:
                    continue

        return Statement(
            account_number_masked="******1234",
            bank_name="Generic Bank CSV",
            transactions=transactions,
            loans=loans,
            source_ref=SourceRef(page=None, line=None, raw_snippet=filename)
        )

    @staticmethod
    def parse_pdf(content: bytes, filename: str) -> Statement:
        text = content.decode("latin1", errors="ignore")
        transactions: list[Transaction] = []
        loans: list[LoanDetails] = []
        
        for idx, line in enumerate(text.splitlines(), start=1):
            if "EMI" in line.upper():
                loans.append(
                    LoanDetails(
                        emi_amount=5000.0,
                        due_day=5,
                        fee_cap=500.0,
                        mandate_status="ACTIVE",
                        source_ref=SourceRef(page=1, line=idx, raw_snippet=line)
                    )
                )
            if any(k in line.upper() for k in ["NACH", "RETURN", "REJECT", "CODE"]):
                nach_info = NachCodeService.process_transaction_or_sms(line)
                transactions.append(
                    Transaction(
                        date=date.today(),
                        amount=-5000.0,
                        description=line,
                        balance=None,
                        type="DEBIT",
                        source_ref=SourceRef(page=1, line=idx, raw_snippet=line),
                        reason_code=nach_info["reason_code"],
                        reason_narration=nach_info["reason_narration"],
                        cause_category=nach_info["cause_category"],
                        plain_language_meaning=nach_info["plain_language_meaning"],
                        effect_on_verdict=nach_info["effect_on_verdict"],
                        recommended_claim=nach_info["recommended_claim"],
                        is_reject=nach_info["is_reject"],
                        supports_refund=nach_info["supports_refund"]
                    )
                )

        return Statement(
            account_number_masked="******5678",
            bank_name="Generic Bank PDF",
            transactions=transactions,
            loans=loans,
            source_ref=SourceRef(page=1, line=None, raw_snippet=filename)
        )

    @staticmethod
    def parse_sms(sender: str, message: str, timestamp: str) -> SmsAlert:
        amt_match = re.search(r"(?:INR|Rs\.?)\s*([\d,]+\.?\d*)", message, re.IGNORECASE)
        amount = float(amt_match.group(1).replace(",", "")) if amt_match else None
        
        acc_match = re.search(r"(?:A/c|Acct)\s*(?:no\.?)?\s*([x\*0-9]+)", message, re.IGNORECASE)
        acc_masked = mask_account_number(acc_match.group(1)) if acc_match else None

        nach_info = NachCodeService.process_transaction_or_sms(message)

        return SmsAlert(
            sender=sender,
            timestamp=timestamp,
            message=message,
            extracted_amount=amount,
            extracted_account_masked=acc_masked,
            source_ref=SourceRef(page=None, line=None, raw_snippet=message),
            reason_code=nach_info["reason_code"],
            reason_narration=nach_info["reason_narration"],
            cause_category=nach_info["cause_category"],
            plain_language_meaning=nach_info["plain_language_meaning"],
            effect_on_verdict=nach_info["effect_on_verdict"],
            recommended_claim=nach_info["recommended_claim"],
            is_reject=nach_info["is_reject"],
            supports_refund=nach_info["supports_refund"]
        )

    @staticmethod
    def parse_lender_response(text: str) -> dict:
        text_lower = text.lower()
        
        reference_number = None
        ref_match = re.search(r"(?:ref|reference|complaint|grievance|ticket)(?:\s+(?:no\.?|number|id))?[\s#:-]+([a-zA-Z0-9\-]+)", text, re.IGNORECASE)
        if ref_match:
            val = ref_match.group(1).strip()
            if val.lower() in ("is", "number", "no", "id"):
                ref_match2 = re.search(r"([A-Z]{2,}-\d+)", text)
                if ref_match2:
                    reference_number = ref_match2.group(1)
            else:
                reference_number = val

        if not reference_number:
            ref_match2 = re.search(r"([A-Z]{2,}-\d+)", text)
            if ref_match2:
                reference_number = ref_match2.group(1)

        amt_match = re.search(r"(?:refund|repay|credit|reversal)[\s\wof]+(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d+)?)", text, re.IGNORECASE)
        if not amt_match:
            amt_match = re.search(r"(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d+)?)", text, re.IGNORECASE)
        refund_amount = None
        if amt_match:
            try:
                refund_amount = float(amt_match.group(1).replace(",", ""))
            except ValueError:
                pass

        requested_documents = []
        if any(w in text_lower for w in ["statement", "document", "id", "pan", "kyc", "proof"]):
            doc_type = "Supporting Document"
            if "pan" in text_lower:
                doc_type = "PAN Card"
            elif "statement" in text_lower:
                doc_type = "Bank Statement"
            elif "kyc" in text_lower:
                doc_type = "KYC Proof"
            requested_documents.append({
                "type": doc_type,
                "reason": "Required for verification of disputed charges",
                "deadline": "7 days"
            })

        return {
            "reference_number": reference_number,
            "refund_amount": refund_amount,
            "requested_documents": requested_documents
        }
