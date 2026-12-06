from app.models.generators import (
    GeneratorRequest,
    AuthorisationLetterResponse,
    DocumentRequestEmailResponse,
    ClosureChecklistResponse,
    ClosureItem,
)

class GeneratorsService:
    @staticmethod
    def generate_authorisation_letter(req: GeneratorRequest) -> AuthorisationLetterResponse:
        rep = req.representative_name or "[Family Member Name]"
        rel = req.representative_relation or "[Relation]"
        lang = req.language.lower()

        if lang == "te":
            title = f"అధికార పత్రం (Authorisation Letter) - {req.lender_name}"
            content = (
                f"తేదీ: ఈరోజు\n\n"
                f"గౌరవనీయులైన శాఖాధికారి,\n{req.lender_name},\n"
                f"ఖాతా సంఖ్య: {req.loan_account_number_masked}\n\n"
                f"నేను, {req.borrower_name} (ఫోన్: {req.borrower_phone_masked}), నా తరపున నా {rel} అయిన "
                f"{rep} గారికి నా లోన్ ఖాతా వివరాలు, స్టేట్‌మెంట్ మరియు సంబంధిత పత్రాలను సేకరించడానికి మరియు "
                f"సంప్రదింపులు జరపడానికి పూర్తి అధికారమిస్తున్నాను.\n\n"
                f"సమ్మతి మరియు ధృవీకరణ:\n"
                f"ఈ అధికార పత్రం ద్వారా మా మధ్య సమ్మతిని తెలియజేస్తున్నాము. దయచేసి ప్రతిస్పందనను అధికారిక రసీదు సంఖ్యతో (Complaint/Ticket Number) పంపగలరు.\n\n"
                f"భవదీయులు,\n{req.borrower_name}"
            )
            checklist = [
                "అధికారిక గుర్తింపు కార్డు (Aadhaar / PAN - Masked copy)",
                "కుటుంబ సభ్యుని గుర్తింపు కార్డు కాపీ",
                "సంతకం చేసిన సమ్మతి పత్రం"
            ]
        elif lang == "hi":
            title = f"प्राधिकार पत्र (Authorisation Letter) - {req.lender_name}"
            content = (
                f"दिनांक: आज\n\n"
                f"सेवा में,\nशाखा प्रबंधक,\n{req.lender_name},\n"
                f"ऋण खाता संख्या: {req.loan_account_number_masked}\n\n"
                f"मैं, {req.borrower_name} (फ़ोन: {req.borrower_phone_masked}), अपने {rel} "
                f"{rep} को मेरे ऋण खाते से संबंधित विवरण, स्टेटमेंट और अन्य दस्तावेजों को प्राप्त करने और "
                f"बातचीत करने के लिए अधिकृत करता/करती हूँ।\n\n"
                f"सहमति और घोषणा:\n"
                f"यह पत्र हमारी सहमति से दिया जा रहा है। कृपया सभी पत्राचार में शिकायत/टिकट नंबर का उल्लेख करें।\n\n"
                f"भवदीय,\n{req.borrower_name}"
            )
            checklist = [
                "ऋणदाता का वैध पहचान पत्र (Aadhaar / PAN - Masked copy)",
                "प्रतिनिधि का पहचान पत्र",
                "हस्ताक्षरयुक्त सहमति पत्र"
            ]
        else:
            title = f"Authorisation Letter - {req.lender_name}"
            content = (
                f"Date: Today\n\n"
                f"To,\nThe Branch Manager / Grievance Officer,\n{req.lender_name},\n"
                f"Loan Account Number: {req.loan_account_number_masked}\n\n"
                f"I, {req.borrower_name} (Registered Phone: {req.borrower_phone_masked}, Email: {req.borrower_email_masked}), "
                f"hereby authorise my {rel}, {rep}, to collect statements, KFS, ledger, and associated documents "
                f"and represent me in discussions regarding my loan account.\n\n"
                f"Consent & Declaration:\n"
                f"This authorisation is issued with my explicit consent. Please reply with an official complaint or ticket number acknowledging this request.\n\n"
                f"Sincerely,\n{req.borrower_name}"
            )
            checklist = [
                "Borrower Government ID (Aadhaar / PAN - Masked copy)",
                "Family Member Representative ID copy",
                "Signed Consent Declaration"
            ]

        return AuthorisationLetterResponse(
            language=lang,
            title=title,
            content=content,
            id_copy_checklist=checklist
        )

    @staticmethod
    def generate_document_request_email(req: GeneratorRequest) -> DocumentRequestEmailResponse:
        lang = req.language.lower()
        items = [
            "Complete Loan Statement / Account Ledger",
            "Sanction Letter & Key Fact Statement (KFS)",
            "Charge Ledger (bounce fees, penal interest, and other charges breakdown)",
            "NACH / ECS presentation history with return reason codes",
            "GST invoices levied on charges/fees",
            "No Dues Certificate (NDC) / Closure Certificate (if loan closed)"
        ]

        if lang == "te":
            subject = f"లోన్ పత్రాలు మరియు ఛార్జ్ వివరాల కోసం అభ్యర్థన - ఖాతా {req.loan_account_number_masked}"
            body = (
                f"గౌరవనీయులైన {req.lender_name} కస్టమర్ కేర్ / గ్రీవెన్స్ అధికారులకు,\n\n"
                f"నా లోన్ ఖాతా (సంఖ్య: {req.loan_account_number_masked}) కి సంబంధించి క్రింది పత్రాలను అందించవలసిందిగా కోరుతున్నాను:\n"
                f"1. లోన్ స్టేట్‌మెంట్ మరియు లెడ్జర్\n"
                f"2. సాంక్షన్ లెటర్ మరియు కీ ఫ్యాక్ట్ స్టేట్‌మెంట్ (KFS)\n"
                f"3. ఛార్జ్ లెడ్జర్ (బౌన్స్ ఫీజులు, పెనాల్టీలు)\n"
                f"4. NACH ప్రెజెంటేషన్ మరియు రిటర్న్ కారణ కోడ్ వివరాలు\n"
                f"5. ఛార్జీలపై GST ఇన్వాయిస్‌లు\n"
                f"6. నో డ్యూస్ సర్టిఫికెట్ (NDC)\n\n"
                f"దయచేసి ఈ ఇమెయిల్‌ను స్వీకరించి, వెంటనే అధికారిక ఫిర్యాదు/టికెట్ నంబర్‌ను (Complaint/Ticket Number) కేటాయించగలరు.\n\n"
                f"ధన్యవాదాలు,\n{req.borrower_name}\nఫోన్: {req.borrower_phone_masked}"
            )
        elif lang == "hi":
            subject = f"ऋण दस्तावेज और विवरण हेतु अनुरोध - खाता {req.loan_account_number_masked}"
            body = (
                f"प्रिय {req.lender_name} ग्राहक सेवा / शिकायत अधिकारी,\n\n"
                f"मेरे ऋण खाते (संख्या: {req.loan_account_number_masked}) के संबंध में निम्नलिखित दस्तावेजों की प्रति प्रदान करने का कष्ट करें:\n"
                f"1. ऋण विवरण / खाता लेज़र\n"
                f"2. सेंक्शन लेटर और की फैक्ट स्टेटमेंट (KFS)\n"
                f"3. चार्ज लेज़र (बाउंस शुल्क और पेनाल्टी विवरण)\n"
                f"4. NACH प्रस्तुति और रिटर्न कारण कोड इतिहास\n"
                f"5. शुल्कों पर GST चालान\n"
                f"6. नो ड्यूज सर्टिफिकेट (NDC)\n\n"
                f"कृपया इस अनुरोध को स्वीकार करें और तुरंत एक आधिकारिक शिकायत/टिकट नंबर (Complaint Number) प्रदान करें।\n\n"
                f"धन्यवाद,\n{req.borrower_name}\nफोन: {req.borrower_phone_masked}"
            )
        else:
            subject = f"Request for Loan Statement, KFS, Ledger & NACH Return Codes - Account {req.loan_account_number_masked}"
            body = (
                f"To,\nGrievance Redressal Officer / Customer Care,\n{req.lender_name},\n\n"
                f"Subject: Request for Complete Loan Records and Complaint Number - Account {req.loan_account_number_masked}\n\n"
                f"Dear Sir/Madam,\n\n"
                f"I am writing regarding my loan account {req.loan_account_number_masked} (Registered Phone: {req.borrower_phone_masked}). "
                f"Please provide the following documents at the earliest:\n"
                f"1. Complete loan statement and transaction ledger.\n"
                f"2. Sanction Letter and Key Fact Statement (KFS).\n"
                f"3. Charge ledger itemizing all bounce fees, penal charges, and fees.\n"
                f"4. NACH presentation history and return reason codes for all dishonoured items.\n"
                f"5. GST invoices levied on any charges/fees.\n"
                f"6. No Dues Certificate (NDC) / Closure Certificate.\n\n"
                f"Please acknowledge receipt of this email and provide an official complaint/ticket number in your reply.\n\n"
                f"Sincerely,\n{req.borrower_name}\nContact: {req.borrower_phone_masked}"
            )

        return DocumentRequestEmailResponse(
            language=lang,
            recipient=req.lender_name,
            subject=subject,
            body=body,
            requested_items=items
        )

    @staticmethod
    def generate_closure_checklist(req: GeneratorRequest) -> ClosureChecklistResponse:
        lang = req.language.lower()
        if lang == "te":
            checklist = [
                ClosureItem(item="నో డ్యూస్ సర్టిఫికెట్ (No Dues / NDC)", verified=False, status_note="రుణం పూర్తిగా తీర్చిన తర్వాత రుణదాత జారీ చేయాలి."),
                ClosureItem(item="NACH / ఆటో-డెబిట్ రద్దు", verified=False, status_note="బ్యాంకు వద్ద మరియు నేషనల్ ఆటోమేటెడ్ క్లియరింగ్ హౌస్ (NACH) లో మ్యాండేట్ రద్దు చేయబడాలి."),
                ClosureItem(item="క్రెడిట్ బ్యూరో అప్‌డేట్ (CIBIL / Experian)", verified=False, status_note="రుణం 'Closed' లేదా 'Settled' గా 30 రోజులలోపు అప్‌డేట్ కావాలి."),
                ClosureItem(item="ఆస్తి / కొల్లేటరల్ పత్రాల విడుదల", verified=False, status_note="ఆర్బీఐ నిబంధనల ప్రకారం రుణం తీర్చిన 30 రోజులలోపు ఒరిజినల్ పత్రాలు తిరిగి ఇవ్వాలి.")
            ]
            reminder = "రుణం ముగిసిన 30 రోజులలోపు పత్రాలు మరియు క్రెడిట్ రిపోర్ట్ క్లియరెన్స్‌ని త검 చేయండి."
        elif lang == "hi":
            checklist = [
                ClosureItem(item="नो ड्यूज सर्टिफिकेट (NDC)", verified=False, status_note="ऋण चुकाने के बाद ऋणदाता द्वारा जारी किया जाना चाहिए।"),
                ClosureItem(item="NACH / ऑटो-डेबिट मैंडेट रद्दीकरण", verified=False, status_note="बैंक और NACH पोर्टल पर मैंडेट रद्द होना चाहिए।"),
                ClosureItem(item="क्रेडिट ब्यूरो अपडेट (CIBIL)", verified=False, status_note="क्रेडिट रिपोर्ट में स्थिति 'Closed' अपडेट होनी चाहिए।"),
                ClosureItem(item="संपत्ति / दस्तावेजों की वापसी", verified=False, status_note="RBI के नियमों के अनुसार 30 दिनों के भीतर मूल दस्तावेज लौटाए जाने चाहिए।")
            ]
            reminder = "ऋण बंद होने के 30 दिनों के भीतर सभी दस्तावेजों और क्रेडिट रिपोर्ट अपडेट की जाँच करें।"
        else:
            checklist = [
                ClosureItem(item="No Dues Certificate (NDC) / Closure Letter", verified=False, status_note="Must be issued by lender confirming zero balance."),
                ClosureItem(item="NACH / Auto-Debit Mandate Cancellation", verified=False, status_note="Mandate must be cancelled with the lender and clearing house."),
                ClosureItem(item="Credit Bureau Update (CIBIL / Experian)", verified=False, status_note="Status must reflect as 'Closed' within 30 days."),
                ClosureItem(item="Property / Collateral Documents Release", verified=False, status_note="Original documents must be returned within 30 days of loan closure per RBI guidelines.")
            ]
            reminder = "Ensure all closure steps are completed within 30 days of final loan settlement."

        return ClosureChecklistResponse(
            language=lang,
            lender_name=req.lender_name,
            loan_account_number_masked=req.loan_account_number_masked,
            checklist=checklist,
            reminder_note=reminder
        )
