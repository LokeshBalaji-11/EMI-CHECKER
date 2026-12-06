from app.models.mandates import MandateGuidanceRequest, MandateGuidanceResponse
from typing import Dict

class MandateGuidanceService:
    @staticmethod
    def get_guidance(req: MandateGuidanceRequest) -> MandateGuidanceResponse:
        status = req.loan_status.lower()
        rail = req.rail.lower()
        lang = req.language.lower()

        if status == "active":
            warning = (
                "WARNING: Stopping or revoking your auto-debit mandate does NOT clear overdue EMIs, "
                "dues, or outstanding loan amounts. Doing so without arranging an alternative payment method "
                "can result in late fees, bounce charges, and negative credit bureau (CIBIL/Experian) reporting."
            )
            steps = [
                "1. Arrange and confirm an alternate payment method (UPI, Netbanking, or debit card) with the lender.",
                "2. Clear any active overdue balance before revoking the auto-debit instruction.",
                f"3. Cancel the mandate via your bank's netbanking portal or UPI app under 'Mandates / Autopay' for rail: {rail.upper()}."
            ]
        elif status == "closed":
            warning = (
                "NOTE: Your loan is closed, but automated mandates (NACH/ECS/UPI Autopay/SI) can sometimes continue "
                "attempting debits. Ensure you obtain the official closure certificate (No Dues Certificate) first."
            )
            steps = [
                "1. Obtain the official Loan Closure / No Dues Certificate (NDC) from the lender.",
                "2. Submit a mandate cancellation request through your bank's netbanking portal, mobile app, or branch.",
                "3. Keep written proof or cancellation reference number and verify on your next bank statement that no further debits occur."
            ]
        else: # unknown / unrecognized debit
            warning = (
                "ALERT: Unrecognised or unexpected debit detected. If you do not recognise this transaction or merchant, "
                "treat this immediately as potential unauthorized debit / payment fraud."
            )
            steps = [
                "1. Check if this corresponds to a family member's loan, subscription, or linked wallet.",
                "2. If completely unrecognised, file an unauthorized transaction dispute with your bank immediately.",
                "3. Route to the fraud protection plan (dial 1930 or visit cybercrime.gov.in) if fraudulent."
            ]

        rail_instructions = {
            "nach": "NACH mandates must be cancelled via your bank account holding branch or netbanking portal under 'E-Mandates / NACH Mandate Management' using UMRN if available.",
            "ecs": "ECS mandates require submitting a physical or digital mandate cancellation form to your debiting bank branch.",
            "upi_autopay": "UPI Autopay mandates can be cancelled instantly inside your UPI app (Google Pay, PhonePe, Paytm, BHIM) under Profile -> Autopay / Mandates.",
            "card_si": "Card Standing Instructions (SI) can be cancelled via your credit/debit card issuer mobile app under 'Card Settings -> E-Mandate / Recurring Instructions'.",
            "standing_instruction": "Standing Instructions (SI) set up on your bank account can be revoked via netbanking under 'Requests -> Standing Instructions -> View/Cancel'."
        }.get(rail, "Cancel through your bank's mandate or standing instruction management section.")

        cancellation_letter = MandateGuidanceService._build_cancellation_letter(req, lang)
        complaint_letter = MandateGuidanceService._build_complaint_letter(req, lang)

        return MandateGuidanceResponse(
            rail=rail,
            loan_status=status,
            warning_message=warning,
            recommended_next_steps=steps,
            cancellation_instructions=rail_instructions,
            mandate_cancellation_letter=cancellation_letter,
            bank_return_complaint_letter=complaint_letter,
            printable_available=True,
            share_option_available=True
        )

    @staticmethod
    def _build_cancellation_letter(req: MandateGuidanceRequest, lang: str) -> Dict[str, str]:
        if lang == "te":
            title = f"ఆటో-డెబిట్ / మ్యాండేట్ రద్దు అభ్యర్థన - {req.lender_name}"
            content = (
                f"తేదీ: ఈరోజు\\n\\n"
                f"గౌరవనీయులైన శాఖాధికారి / గ్రీవెన్స్ ఆఫీసర్,\\nనా బ్యాంకు / {req.lender_name},\\n\\n"
                f"విషయం: ఆటో-డెబిట్ / NACH / UPI Autopay మ్యాండేట్ రద్దు చేయడం గురించి.\\n"
                f"లోన్ ఖాతా సంఖ్య / మ్యాండేట్ ఐడి: {req.loan_account_number_masked}\\n\\n"
                f"సన్మానీయుల సర్,\\n\\n"
                f"నేను, {req.borrower_name} (ఫోన్: {req.borrower_phone_masked}), నా బ్యాంకు ఖాతా నుండి {req.lender_name} కొరకు ఏర్పాటు చేయబడిన "
                f"ఆటో-డెబిట్ / {req.rail.upper()} మ్యాండేట్‌ను తక్షణమే రద్దు చేయవలసిందిగా కోరుతున్నాను.\\n\\n"
                f"దయచేసి ఈ రద్దును ప్రాసెస్ చేసి, ధృవీకరణ పత్రాన్ని లేదా సూచన నంబర్‌ను పంపగలరు.\\n\\n"
                f"భవదీయులు,\\n{req.borrower_name}"
            )
        elif lang == "hi":
            title = f"ऑटो-डेबिट / मैंडेट रद्दीकरण अनुरोध - {req.lender_name}"
            content = (
                f"दिनांक: आज\\n\\n"
                f"सेवा में,\\nशाखा प्रबंधक / शिकायत अधिकारी,\\n{req.lender_name},\\n\\n"
                f"विषय: ऑटो-डेबिट / NACH / UPI Autopay मैंडेट को तत्काल रद्द करने के संबंध में।\\n"
                f"ऋण खाता संख्या / मैंडेट आईडी: {req.loan_account_number_masked}\\n\\n"
                f"महोदय,\\n\\n"
                f"मैं, {req.borrower_name} (फ़ोन: {req.borrower_phone_masked}), अपने बैंक खाते से {req.lender_name} हेतु सक्रिय "
                f"{req.rail.upper()} ऑटो-डेबिट मैंडेट को रद्द करने का अनुरोध करता/करती हूँ।\\n\\n"
                f"कृपया इस मैंडेट को बंद करें और संदर्भ संख्या (Reference Number) प्रदान करें।\\n\\n"
                f"भवदीय,\\n{req.borrower_name}"
            )
        else:
            title = f"Mandate / Auto-Debit Cancellation Request - {req.lender_name}"
            content = (
                f"Date: Today\\n\\n"
                f"To,\\nThe Branch Manager / Grievance Redressal Officer,\\nBank / {req.lender_name},\\n\\n"
                f"Subject: Immediate cancellation of auto-debit / {req.rail.upper()} mandate.\\n"
                f"Loan Account Number / Mandate Reference: {req.loan_account_number_masked}\\n\\n"
                f"Dear Sir/Madam,\\n\\n"
                f"I, {req.borrower_name} (Registered Phone: {req.borrower_phone_masked}, Email: {req.borrower_email_masked}), "
                f"hereby request the immediate revocation and cancellation of the auto-debit mandate ({req.rail.upper()}) "
                f"linked from my bank account in favor of {req.lender_name}.\\n\\n"
                f"Please confirm cancellation in writing with a reference/ticket number.\\n\\n"
                f"Sincerely,\\n{req.borrower_name}"
            )
        return {"title": title, "content": content}

    @staticmethod
    def _build_complaint_letter(req: MandateGuidanceRequest, lang: str) -> Dict[str, str]:
        if lang == "te":
            title = f"బ్యాంకు రిటర్న్ ఛార్జ్ మరియు తప్పుగా డెబిట్ అయిన మొత్తాలపై ఫిర్యాదు - {req.lender_name}"
            content = (
                f"తేదీ: ఈరోజు\\n\\n"
                f"గౌరవనీయులైన గ్రీవెన్స్ ఆఫీసర్,\\n{req.lender_name} / నా బ్యాంకు,\\n\\n"
                f"విషయం: తప్పుగా విధించిన బౌన్స్ / రిటర్న్ ఛార్జీల వాపసు మరియు రిటర్న్ కారణ కోడ్ (Return Reason Code) గురించి.\\n"
                f"ఖాతా సంఖ్య: {req.loan_account_number_masked}\\n\\n"
                f"సన్మానీయుల సర్,\\n\\n"
                f"నా బ్యాంకు ఖాతాలో సరిపడా బ్యాలెన్స్ ఉన్నప్పటికీ లేదా సరైన ముందస్తు సమాచారం లేకుండా విధించిన బౌన్స్ / రిటర్న్ ఛార్జీలను "
                f"తక్షణమే వెనక్కి ఇవ్వవలసిందిగా మరియు NACH రిటర్న్ కారణ కోడ్‌ను తెలపవలసిందిగా కోరుతున్నాను.\\n\\n"
                f"భవదీయులు,\\n{req.borrower_name}"
            )
        elif lang == "hi":
            title = f"बैंक रिटर्न शुल्क और बाउंस चार्ज शिकायत - {req.lender_name}"
            content = (
                f"दिनांक: आज\\n\\n"
                f"सेवा में,\\nशिकायत अधिकारी,\\n{req.lender_name},\\n\\n"
                f"विषय: गलत तरीके से लगाए गए बाउंस / रिटर्न शुल्क की वापसी और रिटर्न कारण कोड (Return Reason Code) हेतु।\\n"
                f"खाता संख्या: {req.loan_account_number_masked}\\n\\n"
                f"महोदय,\\n\\n"
                f"पर्याप्त शेष राशि होने के बावजूद या बिना उचित सूचना के काटे गए बाउंस / रिटर्न शुल्क को वापस करने "
                f"एवं NACH रिटर्न कारण कोड प्रदान करने का अनुरोध है।\\n\\n"
                f"भवदीय,\\n{req.borrower_name}"
            )
        else:
            title = f"Bank Return Charge & Wrongful Debit Complaint - {req.lender_name}"
            content = (
                f"Date: Today\\n\\n"
                f"To,\\nThe Grievance Redressal Officer,\\n{req.lender_name} / Bank Support,\\n\\n"
                f"Subject: Complaint regarding wrongful return/bounce charges and request for NACH Return Reason Code.\\n"
                f"Loan Account / Reference Number: {req.loan_account_number_masked}\\n\\n"
                f"Dear Sir/Madam,\\n\\n"
                f"I, {req.borrower_name} (Phone: {req.borrower_phone_masked}), am writing to dispute return and bounce charges "
                f"levied despite sufficient balance or improper presentation. Please refund the charges and provide the official "
                f"Return Reason Code.\\n\\n"
                f"Sincerely,\\n{req.borrower_name}"
            )
        return {"title": title, "content": content}
