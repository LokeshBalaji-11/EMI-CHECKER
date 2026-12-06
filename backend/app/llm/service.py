from app.models.llm import (
    ComplaintDraftRequest,
    ComplaintDraftResponse,
    ExplainRequest,
    ExplainResponse,
    ReplyClassifyRequest,
    ReplyClassifyResponse,
    RequestedDocument,
)


class LLMService:
    @staticmethod
    def explain_statement(req: ExplainRequest) -> ExplainResponse:
        lang = req.language.lower()
        bank = req.statement.bank_name
        tx_count = len(req.statement.transactions)
        
        if lang == "hi":
            summary = f"बैंक {bank} का विवरण"
            explanation = f"आपके विवरण में कुल {tx_count} लेन-देन मिले हैं।"
        elif lang == "te":
            summary = f"బ్యాంక్ {bank} స్టేట్‌మెంట్"
            explanation = f"మీ స్టేట్‌మెంట్‌లో మొత్తం {tx_count} లావాదేవీలు ఉన్నాయి."
        else:
            summary = f"Statement summary for {bank}"
            explanation = f"Your statement contains {tx_count} transactions and {len(req.statement.loans)} loan accounts."

        return ExplainResponse(summary=summary, explanation=explanation, language=lang)

    @staticmethod
    def draft_complaint(req: ComplaintDraftRequest) -> ComplaintDraftResponse:
        subject = f"Dispute regarding {req.verdict} charges on account {req.account_masked}"
        body = (
            f"To,\nThe Grievance Officer,\n{req.bank_name}\n\n"
            f"Subject: {subject}\n\n"
            f"Dear Sir/Madam,\n"
            f"I am writing to formally dispute an amount of {req.disputed_amount} charged to my account {req.account_masked}.\n"
            f"Verdict: {req.verdict}\n"
            f"Reasons:\n" + "\n".join(f"- {r}" for r in req.reasons) + "\n\n"
            "Kindly reverse this amount at the earliest.\n\nRegards,\nCustomer"
        )
        return ComplaintDraftResponse(subject=subject, body=body, recipient=f"grievance@{req.bank_name.lower().replace(' ', '')}.com")

    @staticmethod
    def classify_reply(req: ReplyClassifyRequest) -> ReplyClassifyResponse:
        text_lower = req.bank_reply_text.lower()
        completion_phrases = [
            "refund has been credited", "refund credited", "amount has been credited",
            "credited to your account", "refund has been processed", "refund processed",
            "fully refunded", "issue resolved", "case resolved", "case closed", "complaint closed",
        ]
        if any(phrase in text_lower for phrase in completion_phrases) or any(w in text_lower for w in ["accepted", "refunded", "reversed", "processed", "credited"]):
            category = "ACCEPTED"
            confidence = 0.95
        elif any(w in text_lower for w in ["rejected", "declined", "cannot"]):
            category = "REJECTED"
            confidence = 0.95
        elif any(w in text_lower for w in ["escalated", "higher authority"]):
            category = "ESCALATED"
            confidence = 0.90
        else:
            category = "NEEDS_MORE_INFO"
            confidence = 0.80

        required_docs = []
        if "statement" in text_lower or "bank statement" in text_lower or "passbook" in text_lower:
            required_docs.append(RequestedDocument(type="bank_statement", reason="Verify debit transaction from bank statement", deadline="7 days"))
        if "id" in text_lower or "aadhar" in text_lower or "pan" in text_lower or "identity" in text_lower:
            required_docs.append(RequestedDocument(type="id_card", reason="Identity verification required", deadline="7 days"))
        if "agreement" in text_lower or "kfs" in text_lower or "loan terms" in text_lower:
            required_docs.append(RequestedDocument(type="loan_agreement", reason="Review loan agreement terms", deadline="7 days"))
        if "screenshot" in text_lower or "chat" in text_lower:
            required_docs.append(RequestedDocument(type="chat_screenshot", reason="Provide conversation proof", deadline="7 days"))
        if "receipt" in text_lower or "payment proof" in text_lower or "transaction receipt" in text_lower:
            required_docs.append(RequestedDocument(type="payment_proof", reason="Verify payment receipt", deadline="7 days"))

        return ReplyClassifyResponse(
            category=category,
            confidence=confidence,
            reasoning=f"Classified based on keyword matching in reply text: '{req.bank_reply_text[:50]}...'",
            required_documents=required_docs
        )
