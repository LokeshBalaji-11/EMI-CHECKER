import re
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field
from app.services.field_check import FieldCheckRequest, FieldItem, FieldCheckService
from app.models.verification import StatementLine

class VoiceTurnRequest(BaseModel):
    session_id: str = "default_session"
    user_utterance: str = ""
    language: str = Field("en", description="en, te, hi")
    current_slots: Dict[str, Any] = Field(default_factory=dict)
    awaiting_confirmation: bool = False
    ui_confirmed: bool = Field(False, description="True only if explicit UI button click confirmation was received")

class VoiceTurnResponse(BaseModel):
    next_prompt_text: str
    slots: Dict[str, Any]
    awaiting_confirmation: bool
    ui_action: Optional[str] = None
    warning: Optional[str] = None

class VoiceDialogueService:
    SLOTS_ORDER = ["case_type", "lender", "amount", "date", "evidence_available", "consent"]

    PROMPTS = {
        "en": {
            "case_type": "What kind of issue are you facing? For example, EMI bounce, excess fee, or harassment.",
            "lender": "Which bank or lender is this regarding?",
            "amount": "What is the amount involved in rupees?",
            "date": "What was the date of the transaction or incident?",
            "evidence_available": "Do you have screenshots, SMS alerts, or statement proofs available?",
            "consent": "Do you consent to prepare this grievance and evidence pack on your behalf?",
            "read_back": "Let me read back your details: Case Type: {case_type}, Lender: {lender}, Amount: {amount}, Date: {date}, Evidence: {evidence_available}. Do you confirm this is correct? (Note: Final submission requires clicking the confirm button in the app).",
            "confirmed_waiting_ui": "Details confirmed! However, for security, please click the Submit button in the app to complete the action. A spoken confirmation alone cannot submit.",
            "otp_warning": "Warning: Please never share OTPs, PINs, or passwords with anyone, including us or your bank.",
            "help": "I can help you dispute unfair charges or harassment. Tell me your bank name, amount, and details.",
            "repeat": "Let me repeat that for you.",
            "silence": "I didn't catch that. Could you please repeat or answer the question?"
        },
        "te": {
            "case_type": "మీరు ఏ సమస్యను ఎదుర్కొంటున్నారు? ఉదాహరణకు, ఈఎంఐ బౌన్స్ లేదా అదనపు రుసుము.",
            "lender": "ఇది ఏ బ్యాంకు లేదా రుణ సంస్థకు సంబంధించినది?",
            "amount": "దీనిలో ఎంత మొత్తం (రూపాయలలో) ఉంది?",
            "date": "లావాదేవీ లేదా సంఘటన ఏ తేదీన జరిగింది?",
            "evidence_available": "మీ దగ్గర స్క్రీన్‌షాట్లు, ఎస్ఎంఎస్ లేదా స్టేట్‌మెంట్ సాక్ష్యాలు ఉన్నాయా?",
            "consent": "మీ తరపున ఈ ఫిర్యాదు మరియు సాక్ష్యాల ప్యాక్‌ను సిద్ధం చేయడానికి మీ సమ్మతి ఉందా?",
            "read_back": "నేను మీ వివరాలను చదువుతాను: కేస్ రకం: {case_type}, బ్యాంకు: {lender}, మొత్తం: {amount}, తేదీ: {date}. ఇది సరైనదేనా?",
            "confirmed_waiting_ui": "వివరాలు నిర్ధారించబడ్డాయి! కానీ భద్రత కోసం, దయచేసి యాప్‌లోని సబ్మిట్ బటన్‌ను క్లిక్ చేయండి.",
            "otp_warning": "హెచ్చరిక: దయచేసి ఎవరితోనూ OTP, పిన్ లేదా పాస్‌వర్డ్‌లను పంచుకోవద్దు.",
            "help": "నేను మీకు సహాయం చేయగలను. మీ బ్యాంకు పేరు మరియు వివరాలు చెప్పండి.",
            "repeat": "నేను దానిని మళ్లీ చెబుతాను.",
            "silence": "నాకు వినిపించలేదు. దయచేసి మళ్లీ చెప్పండి."
        },
        "hi": {
            "case_type": "आप किस प्रकार की समस्या का सामना कर रहे हैं? जैसे ईएमआई बाउंस या अतिरिक्त शुल्क।",
            "lender": "यह किस बैंक या ऋणदाता से संबंधित है?",
            "amount": "इसमें कितनी राशि (रुपये में) शामिल है?",
            "date": "लेनदेन या घटना की तारीख क्या थी?",
            "evidence_available": "क्या आपके पास सबूत के तौर पर स्क्रीनशॉट या एसएमएस हैं?",
            "consent": "क्या आप अपनी ओर से यह शिकायत तैयार करने की सहमति देते हैं?",
            "read_back": "मैं आपके विवरण दोहराता हूँ: केस प्रकार: {case_type}, बैंक: {lender}, राशि: {amount}, दिनांक: {date}. क्या यह सही है?",
            "confirmed_waiting_ui": "विवरण की पुष्टि हो गई! हालांकि, सुरक्षा के लिए कृपया ऐप में सबमिट बटन पर क्लिक करें।",
            "otp_warning": "चेतावनी: कृपया किसी के साथ भी ओटीपी, पिन या पासवर्ड साझा न करें।",
            "help": "मैं आपकी सहायता कर सकता हूँ। कृपया बैंक का नाम और राशि बताएं।",
            "repeat": "मैं इसे दोहराता हूँ।",
            "silence": "मुझे सुनाई नहीं दिया। कृपया दोहराएं।"
        }
    }

    @staticmethod
    def process_turn(req: VoiceTurnRequest) -> VoiceTurnResponse:
        lang = req.language if req.language in ["en", "te", "hi"] else "en"
        utterance = req.user_utterance.strip().lower()
        slots = dict(req.current_slots)
        warning = None

        # Check for sensitive info (OTP, PIN, password)
        sensitive_keywords = ["otp", "pin", "password", "cvv", "atm pin"]
        if any(kw in utterance for kw in sensitive_keywords) or re.search(r"\b\d{4,6}\b", utterance):
            warning = VoiceDialogueService.PROMPTS[lang]["otp_warning"]

        # Rule-based intent parsing (yes, no, repeat, change, help, silence)
        if not utterance:
            # Silence handling
            prompt = VoiceDialogueService.PROMPTS[lang]["silence"]
            return VoiceTurnResponse(
                next_prompt_text=prompt,
                slots=slots,
                awaiting_confirmation=req.awaiting_confirmation,
                warning=warning
            )

        if any(w in utterance for w in ["help", "సహాయం", "मदद"]):
            return VoiceTurnResponse(
                next_prompt_text=VoiceDialogueService.PROMPTS[lang]["help"],
                slots=slots,
                awaiting_confirmation=req.awaiting_confirmation,
                warning=warning
            )

        if any(w in utterance for w in ["repeat", "పునరావృతం", "दोहराओ"]):
            # Find current missing slot or read-back
            next_slot = VoiceDialogueService._get_next_missing_slot(slots)
            prompt = VoiceDialogueService.PROMPTS[lang].get(next_slot, VoiceDialogueService.PROMPTS[lang]["case_type"])
            return VoiceTurnResponse(
                next_prompt_text=prompt,
                slots=slots,
                awaiting_confirmation=req.awaiting_confirmation,
                warning=warning
            )

        # If awaiting confirmation
        if req.awaiting_confirmation:
            if any(w in utterance for w in ["yes", "correct", "ok", "సరే", "హా", "हाँ", "सही"]):
                if req.ui_confirmed:
                    # Final action complete
                    return VoiceTurnResponse(
                        next_prompt_text="Action completed successfully via voice and UI confirmation.",
                        slots=slots,
                        awaiting_confirmation=False,
                        ui_action="SUBMIT_COMPLETE",
                        warning=warning
                    )
                else:
                    # Spoken yes alone never completes without UI confirmation event
                    return VoiceTurnResponse(
                        next_prompt_text=VoiceDialogueService.PROMPTS[lang]["confirmed_waiting_ui"],
                        slots=slots,
                        awaiting_confirmation=True,
                        ui_action="AWAITING_UI_CONFIRMATION",
                        warning=warning
                    )
            elif any(w in utterance for w in ["no", "change", "wrong", "మార్చు", "నహి", "गलत"]):
                # Reset confirmation and ask what to change
                slots["consent"] = None
                return VoiceTurnResponse(
                    next_prompt_text="Let's update the details. What would you like to change?",
                    slots=slots,
                    awaiting_confirmation=False,
                    warning=warning
                )

        # Fill next missing slot
        next_slot = VoiceDialogueService._get_next_missing_slot(slots)
        if next_slot:
            if next_slot == "amount" or next_slot == "date":
                # Pass through /v1/fields/check validation
                chk_req = FieldCheckRequest(
                    fields=[FieldItem(field_name=next_slot, value=req.user_utterance, source="voice", confidence=0.85)]
                )
                chk_res = FieldCheckService.check_fields(chk_req)
                if chk_res.requires_confirmation:
                    warning = f"Value for {next_slot} requires verification."
            
            slots[next_slot] = req.user_utterance

        # Check if all slots are filled
        next_slot = VoiceDialogueService._get_next_missing_slot(slots)
        if not next_slot and not req.awaiting_confirmation:
            # All slots filled, trigger read-back
            read_back_template = VoiceDialogueService.PROMPTS[lang]["read_back"]
            prompt = read_back_template.format(
                case_type=slots.get("case_type", ""),
                lender=slots.get("lender", ""),
                amount=slots.get("amount", ""),
                date=slots.get("date", ""),
                evidence_available=slots.get("evidence_available", "")
            )
            return VoiceTurnResponse(
                next_prompt_text=prompt,
                slots=slots,
                awaiting_confirmation=True,
                warning=warning
            )

        prompt = VoiceDialogueService.PROMPTS[lang].get(next_slot, VoiceDialogueService.PROMPTS[lang]["case_type"])
        return VoiceTurnResponse(
            next_prompt_text=prompt,
            slots=slots,
            awaiting_confirmation=False,
            warning=warning
        )

    @staticmethod
    def _get_next_missing_slot(slots: Dict[str, Any]) -> Optional[str]:
        for s in VoiceDialogueService.SLOTS_ORDER:
            if not slots.get(s):
                return s
        return None
