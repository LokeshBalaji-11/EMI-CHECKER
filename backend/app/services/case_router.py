from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

VALID_CASE_TYPES = [
    "EMI_BOUNCE",
    "EXCESS_CHARGE",
    "PAYMENT_FRAUD",
    "PHISHING_MESSAGE",
    "SAFETY_REDIRECT",
    "ACCOUNT_BLOCKED",
    "ACCOUNT_CLOSED",
    "KYC_FAILURE",
    "DEVICE_BLOCKED",
    "STUCK_BALANCE",
    "FAILED_TXN",
    "SEXTORTION",
    "LOAN_APP_HARASSMENT",
    "OTHER"
]

class ClassifyRequest(BaseModel):
    description: str

class ClassifyResponse(BaseModel):
    case_type: str
    confidence: float
    follow_up_questions: List[str] = Field(default_factory=list)

class RouteStep(BaseModel):
    title: str
    destination: Dict[str, str]
    what_to_send: str
    what_is_required: str
    source: str = "RBI Master Direction & Ombudsman Framework 2026"
    verified_date: str = "2026-12-06"
    compose_template: Optional[str] = None
    copy_ready_fields: Optional[Dict[str, str]] = None
    instructions: Optional[str] = None
    no_visit_alternatives: List[Dict[str, str]] = Field(default_factory=list)
    visit_required: bool = False
    printable_letter_available: bool = True
    share_option_available: bool = True

class RoutePlanResponse(BaseModel):
    case_type: str
    lender: str
    app: Optional[str] = None
    paid: bool = False
    steps: List[RouteStep] = Field(default_factory=list)

class CaseRouterService:
    @staticmethod
    def classify(description: str) -> ClassifyResponse:
        desc = description.lower()
        
        if "blackmail" in desc or "intimate" in desc or "sextortion" in desc:
            ct = "SEXTORTION"
            conf = 0.95
            questions = ["Are you facing immediate threats to safety or privacy?", "Have you preserved screenshots of harassment?"]
        elif "harass" in desc or "recovery agent" in desc:
            ct = "LOAN_APP_HARASSMENT"
            conf = 0.93
            questions = ["Did agents contact your contacts or use abusive language?", "Do you have call recordings or chat logs?"]
        elif "safety" in desc:
            ct = "SAFETY_REDIRECT"
            conf = 0.90
            questions = ["Are you facing immediate threats to safety or privacy?", "Have you preserved screenshots of harassment?"]
        elif "bounce" in desc or "bounce charge" in desc or "emi debit" in desc:
            ct = "EMI_BOUNCE"
            conf = 0.95
            questions = ["On what date did the debit fail?", "Was sufficient balance maintained on the due date?"]
        elif "excess" in desc or "fee" in desc or "charge" in desc or "penalty" in desc or "penal" in desc:
            ct = "EXCESS_CHARGE"
            conf = 0.92
            questions = ["What is the agreed fee cap in your loan agreement?", "Did you receive prior notice of the charge?"]
        elif "fraud" in desc or "unauthorized" in desc or "scam" in desc or "money deducted" in desc:
            ct = "PAYMENT_FRAUD"
            conf = 0.95
            questions = ["When did you notice the unauthorized transaction?", "Have you reported it to the cybercrime portal (1930)?"]
        elif "phishing" in desc or "sms" in desc or "link" in desc or "message" in desc:
            ct = "PHISHING_MESSAGE"
            conf = 0.94
            questions = ["Did you click any link or share credentials?", "What was the sender ID of the message?"]
        elif "blocked" in desc and ("account" in desc or "wallet" in desc):
            ct = "ACCOUNT_BLOCKED"
            conf = 0.93
            questions = ["What reason did support provide for the block?", "Is there a police or cyber cell freeze reference?"]
        elif "closed" in desc and ("account" in desc or "loan" in desc):
            ct = "ACCOUNT_CLOSED"
            conf = 0.93
            questions = ["Do you have the Loan Closure / No Dues Certificate?", "Is there any remaining stuck balance?"]
        elif "kyc" in desc or "verification" in desc:
            ct = "KYC_FAILURE"
            conf = 0.92
            questions = ["What specific rejection reason was displayed?", "Have you attempted video KYC?"]
        elif "device" in desc or "app" in desc or "login" in desc:
            ct = "DEVICE_BLOCKED"
            conf = 0.91
            questions = ["Are you seeing root/jailbreak detection or device lock?", "Have you changed your registered SIM?"]
        elif "stuck" in desc or "balance" in desc or "wallet balance" in desc:
            ct = "STUCK_BALANCE"
            conf = 0.93
            questions = ["What is the exact stuck balance amount?", "What error occurs on withdrawal?"]
        elif "failed" in desc or "debited not credited" in desc or "transaction failed" in desc:
            ct = "FAILED_TXN"
            conf = 0.93
            questions = ["What is the UTR / transaction reference number?", "Has the beneficiary confirmed non-receipt?"]
        else:
            ct = "OTHER"
            conf = 0.70
            questions = ["Can you provide more details about your grievance?", "Which institution or app is involved?"]

        return ClassifyResponse(
            case_type=ct,
            confidence=conf,
            follow_up_questions=questions
        )

    @staticmethod
    def get_route_plan(case_type: str, lender: Optional[str] = None, app: Optional[str] = None, paid: Optional[bool] = None) -> RoutePlanResponse:
        ct = case_type.upper()
        if ct not in VALID_CASE_TYPES:
            ct = "OTHER"

        lender_name = lender or "Regulated Entity / Bank"
        app_name = app or lender_name

        steps = [
            RouteStep(
                title=f"Primary Grievance Redressal - {lender_name}",
                destination={"channel": "email", "value": f"grievance@{lender_name.lower().replace(' ', '')}.com"},
                what_to_send="Formal Dispute Notice & Statement Extract",
                what_is_required="Registered phone number, loan/account ID, and transaction proofs",
                source="RBI Integrated Ombudsman Scheme 2026",
                verified_date="2026-12-06",
                compose_template=f"Dear Grievance Officer,\n\nI am writing regarding a grievance under case type {ct} concerning my account with {lender_name}.\n\nKindly investigate and resolve within the statutory timeline.\n\nRegards,\nCustomer",
                instructions="Send via official email or grievance portal. Retain ticket reference."
            ),
            RouteStep(
                title="Escalation to Nodal Officer / Principal Nodal Officer",
                destination={"channel": "portal", "value": f"https://www.google.com/search?q={lender_name}+nodal+officer"},
                what_to_send="Escalation Notice with Prior Ticket Reference",
                what_is_required="Prior ticket number and unresolved grievance details",
                source="RBI Fair Practices Code",
                verified_date="2026-12-06",
                copy_ready_fields={"ticket_reference": "[Enter Ticket Ref]", "escalation_reason": "No satisfactory response within 30 days or initial rejection."},
                instructions="If unresolved after 30 days or unsatisfactory reply received, escalate to the Principal Nodal Officer."
            ),
            RouteStep(
                title="RBI Ombudsman / CRPC Filing (If Unresolved)",
                destination={"channel": "portal", "value": "https://cms.rbi.org.in"},
                what_to_send="Online Ombudsman Complaint Form",
                what_is_required="Bank/Lender response or 30-day expiry proof, statement extracts",
                source="Reserve Bank - Integrated Ombudsman Scheme, 2026",
                verified_date="2026-12-06",
                copy_ready_fields={"crpc_email": "crpc@rbi.org.in", "helpline": "14448"},
                instructions="File complaint on CMS portal if lender fails to resolve within 30 days."
            )
        ]

        return RoutePlanResponse(
            case_type=ct,
            lender=lender_name,
            app=app_name,
            paid=bool(paid),
            steps=steps
        )
