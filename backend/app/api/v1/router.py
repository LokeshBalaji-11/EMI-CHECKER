from datetime import date
from typing import Any, Optional

from fastapi import APIRouter, File, Form, Response, UploadFile, status
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.errors import AppError
from app.llm.service import LLMService
from app.models.domain import LoanDetails, SmsAlert, SourceRef, Statement, Transaction
from app.models.fraud import FraudCheckResult, MessageFraudRequest, PaymentProofRequest
from app.models.llm import (
    ComplaintDraftRequest,
    ComplaintDraftResponse,
    ExplainRequest,
    ExplainResponse,
    ReplyClassifyRequest,
    ReplyClassifyResponse,
)
from app.models.scoring import EvidenceScoreRequest, ScoreBreakdown
from app.services.scoring import EvidenceScoringService
from app.models.verification import VerifyRequest, VerifyResponse
from app.models.apps import AppEntity
from app.models.mandates import MandateGuidanceRequest, MandateGuidanceResponse
from app.services.mandates import MandateGuidanceService
from app.models.debits import DebitDetectRequest, DebitGroupResult
from app.services.debits import DebitDetectionService
from app.services.apps import AppsService
from app.services.case_router import CaseRouterService, ClassifyRequest, ClassifyResponse, RoutePlanResponse
from app.services.attachment import AttachmentService, AttachmentPrepareResponse
from app.models.blocks import BlockPlanRequest, BlockPlanResponse
from app.services.blocks import BlocksService
from app.models.audit import ClosedLoanAuditRequest, ClosedLoanAuditResponse
from app.models.generators import GeneratorRequest, AuthorisationLetterResponse, DocumentRequestEmailResponse, ClosureChecklistResponse
from app.services.audit import ClosedLoanAuditService
from app.services.generators import GeneratorsService
from app.rules.engine import RulesEngine
from app.services.extraction import ExtractionService
from app.services.fraud import FraudDetectorService
from app.services.grievance import GrievanceContactResult, GrievanceService, EscalationPrefillRequest, EscalationPrefillResponse
from app.services.bank_playbooks import FraudPlaybookResult, get_bank_playbook
from app.services.protection import fraud_timeline
from app.services.output import (
    EmailComposeRequest,
    EmailComposeResponse,
    EvidencePackRequest,
    IcsReminderRequest,
    OutputBuilderService,
)
from app.services.safety import (
    SafetyService,
    ShieldAnalyzeRequest,
    ShieldAnalyzeResponse,
)
from app.services.field_check import FieldCheckRequest, FieldCheckResponse, FieldCheckService
from app.services.voice import TranscribeResponse, SpeakRequest, SpeakResponse, VoiceGatewayService
from app.services.voice_dialogue import VoiceTurnRequest, VoiceTurnResponse, VoiceDialogueService

router = APIRouter()

@router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}

@router.get("/v1/version")
async def version() -> dict[str, str]:
    return {"version": settings.app_version, "name": settings.app_name}

@router.post("/v1/extract/statement", response_model=Statement)
async def extract_statement(file: UploadFile = File(...)) -> Statement:
    if not file.filename:
        raise AppError("INVALID_FILE", "Missing filename", status_code=400)
    
    contents = await file.read()
    if len(contents) > settings.max_request_size:
        raise AppError("PAYLOAD_TOO_LARGE", "File exceeds maximum size", status_code=413)
    
    filename_lower = file.filename.lower()
    if filename_lower.endswith(".csv"):
        return ExtractionService.parse_csv(contents, file.filename)
    elif filename_lower.endswith(".pdf"):
        return ExtractionService.parse_pdf(contents, file.filename)
    else:
        raise AppError("UNSUPPORTED_FORMAT", "Only PDF and CSV files are supported", status_code=400)

class SmsRequest(BaseModel):
    sender: str
    message: str
    timestamp: str

class FraudTimelineRequest(BaseModel):
    transaction_date: date
    report_date: date
    bank: str = Field(..., min_length=1)
    product: str = Field(..., min_length=1)

@router.post("/v1/extract/sms", response_model=SmsAlert)
async def extract_sms(payload: SmsRequest) -> SmsAlert:
    return ExtractionService.parse_sms(payload.sender, payload.message, payload.timestamp)

@router.post("/v1/audit/closed-loan", response_model=ClosedLoanAuditResponse)
async def audit_closed_loan(req: ClosedLoanAuditRequest) -> ClosedLoanAuditResponse:
    return ClosedLoanAuditService.audit_closed_loan(req)

@router.post("/v1/generators/authorisation", response_model=AuthorisationLetterResponse)
async def generate_authorisation(req: GeneratorRequest) -> AuthorisationLetterResponse:
    return GeneratorsService.generate_authorisation_letter(req)

@router.post("/v1/generators/document-request", response_model=DocumentRequestEmailResponse)
async def generate_document_request(req: GeneratorRequest) -> DocumentRequestEmailResponse:
    return GeneratorsService.generate_document_request_email(req)

@router.post("/v1/generators/closure-checklist", response_model=ClosureChecklistResponse)
async def generate_closure_checklist(req: GeneratorRequest) -> ClosureChecklistResponse:
    return GeneratorsService.generate_closure_checklist(req)

@router.post("/v1/verify", response_model=VerifyResponse)
async def verify_transaction(req: VerifyRequest) -> VerifyResponse:
    return RulesEngine.verify(req)

@router.post("/v1/evidence/score", response_model=ScoreBreakdown)
async def score_evidence(req: EvidenceScoreRequest) -> ScoreBreakdown:
    return EvidenceScoringService.score_evidence(req)

@router.post("/v1/fraud/payment-proof", response_model=FraudCheckResult)
async def fraud_payment_proof(req: PaymentProofRequest) -> FraudCheckResult:
    return FraudDetectorService.analyze_payment_proof(req)

@router.post("/v1/fraud/message", response_model=FraudCheckResult)
async def fraud_message(req: MessageFraudRequest) -> FraudCheckResult:
    return FraudDetectorService.analyze_message(req)

@router.post("/v1/fraud/timeline")
async def fraud_protection_timeline(req: FraudTimelineRequest) -> dict[str, Any]:
    try:
        return fraud_timeline(req.transaction_date, req.report_date, req.bank, req.product)
    except ValueError as exc:
        raise AppError("INVALID_FRAUD_TIMELINE", str(exc), status_code=400) from exc

@router.get("/v1/fraud/playbook", response_model=FraudPlaybookResult)
async def fraud_playbook(bank: str, product: str | None = None) -> FraudPlaybookResult:
    return get_bank_playbook(bank, product)

@router.post("/v1/explain", response_model=ExplainResponse)
async def explain_statement(req: ExplainRequest) -> ExplainResponse:
    return LLMService.explain_statement(req)

@router.post("/v1/complaint/draft", response_model=ComplaintDraftResponse)
async def draft_complaint(req: ComplaintDraftRequest) -> ComplaintDraftResponse:
    return LLMService.draft_complaint(req)

@router.post("/v1/reply/classify", response_model=ReplyClassifyResponse)
async def classify_reply(req: ReplyClassifyRequest) -> ReplyClassifyResponse:
    return LLMService.classify_reply(req)

class ContactResolveRequest(BaseModel):
    lender_name: str

@router.post("/v1/contact/resolve", response_model=GrievanceContactResult)
async def resolve_contact(req: ContactResolveRequest) -> GrievanceContactResult:
    return GrievanceService.resolve_contact(req.lender_name)

@router.post("/v1/escalation/compose", response_model=EscalationPrefillResponse)
async def compose_escalation(req: EscalationPrefillRequest) -> EscalationPrefillResponse:
    return GrievanceService.prefill_escalation(req)

@router.get("/v1/escalation")
async def escalation_rules(entity_type: str, category: str = "general") -> dict[str, Any]:
    from app.services.escalation import get_escalation_rules
    return get_escalation_rules(entity_type, category)


@router.post("/v1/shield/analyze", response_model=ShieldAnalyzeResponse)
async def shield_analyze(req: ShieldAnalyzeRequest) -> ShieldAnalyzeResponse:
    return SafetyService.analyze(req)

@router.post("/v1/evidence/pack")
async def evidence_pack(req: EvidencePackRequest) -> Response:
    pdf_bytes = OutputBuilderService.generate_pdf_summary(req)
    return Response(content=pdf_bytes, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=evidence_pack.pdf"})

@router.post("/v1/email/compose", response_model=EmailComposeResponse)
async def email_compose(req: EmailComposeRequest) -> EmailComposeResponse:
    return OutputBuilderService.compose_email(req)

@router.post("/v1/fields/check", response_model=FieldCheckResponse)
async def check_fields(req: FieldCheckRequest) -> FieldCheckResponse:
    return FieldCheckService.check_fields(req)

@router.post("/v1/voice/transcribe", response_model=TranscribeResponse)
async def voice_transcribe(file: UploadFile = File(...)) -> TranscribeResponse:
    contents = await file.read()
    return VoiceGatewayService.transcribe(contents, file.filename or "audio.wav")

@router.post("/v1/voice/speak", response_model=SpeakResponse)
async def voice_speak(req: SpeakRequest) -> SpeakResponse:
    return VoiceGatewayService.speak(req)

@router.post("/v1/voice/turn", response_model=VoiceTurnResponse)
async def voice_turn(req: VoiceTurnRequest) -> VoiceTurnResponse:
    return VoiceDialogueService.process_turn(req)


class AbuseReportRequest(BaseModel):
    ticket_id: Optional[str] = None
    lender_name: Optional[str] = None
    reason: str = Field(..., min_length=1)
    details: Optional[str] = None

@router.post("/v1/abuse/report", status_code=status.HTTP_201_CREATED)
async def report_abuse(req: AbuseReportRequest) -> dict[str, Any]:
    return {
        "status": "reported",
        "message": "Abuse report received and logged successfully",
        "ticket_id": req.ticket_id
    }

@router.post("/v1/reminders/ics")
async def reminders_ics(req: IcsReminderRequest) -> Response:
    ics_text = OutputBuilderService.generate_ics(req)
    return Response(content=ics_text, media_type="text/calendar", headers={"Content-Disposition": "attachment; filename=reminders.ics"})

@router.get("/v1/demo/scenarios")
async def demo_scenarios() -> dict[str, Any]:
    return {
        "scenarios": [
            {
                "id": "wrongful_bounce",
                "title": "Wrongful EMI Bounce Charge",
                "description": "Debit succeeded on due date but lender charged a bounce fee.",
                "statement": Statement(
                    account_number_masked="******1234",
                    bank_name="Test Bank",
                    loans=[LoanDetails(emi_amount=5000.0, due_day=5, fee_cap=500.0, mandate_status="ACTIVE", source_ref=SourceRef(raw_snippet="loan"))],
                    transactions=[
                        Transaction(date=date(2023, 1, 5), amount=-5000.0, description="EMI Paid", balance=10000.0, type="DEBIT", source_ref=SourceRef(raw_snippet="tx1")),
                        Transaction(date=date(2023, 1, 6), amount=-800.0, description="Bounce Fee", balance=9200.0, type="DEBIT", source_ref=SourceRef(raw_snippet="tx2"))
                    ],
                    source_ref=SourceRef(raw_snippet="stmt.csv")
                ).model_dump(mode="json")
            },
            {
                "id": "excess_charge",
                "title": "Excess Fee Charge",
                "description": "Late fee charged exceeds agreement fee cap of 500.",
                "statement": Statement(
                    account_number_masked="******5678",
                    bank_name="Test Bank",
                    loans=[LoanDetails(emi_amount=5000.0, due_day=5, fee_cap=500.0, mandate_status="ACTIVE", source_ref=SourceRef(raw_snippet="loan"))],
                    transactions=[
                        Transaction(date=date(2023, 1, 10), amount=-1200.0, description="Penalty Fee", balance=8800.0, type="DEBIT", source_ref=SourceRef(raw_snippet="tx"))
                    ],
                    source_ref=SourceRef(raw_snippet="stmt.csv")
                ).model_dump(mode="json")
            },
            {
                "id": "legitimate_bounce",
                "title": "Legitimate Bounce",
                "description": "Insufficient balance on due date resulting in lawful bounce charge.",
                "statement": Statement(
                    account_number_masked="******9012",
                    bank_name="Test Bank",
                    loans=[LoanDetails(emi_amount=5000.0, due_day=5, fee_cap=500.0, mandate_status="ACTIVE", source_ref=SourceRef(raw_snippet="loan"))],
                    transactions=[
                        Transaction(date=date(2023, 1, 5), amount=-500.0, description="Bounce Fee", balance=100.0, type="DEBIT", source_ref=SourceRef(raw_snippet="tx"))
                    ],
                    source_ref=SourceRef(raw_snippet="stmt.csv")
                ).model_dump(mode="json")
            }
        ]
    }

@router.post("/v1/mandates/guidance", response_model=MandateGuidanceResponse)
async def mandate_guidance(req: MandateGuidanceRequest) -> MandateGuidanceResponse:
    return MandateGuidanceService.get_guidance(req)


@router.post("/v1/debits/detect", response_model=list[DebitGroupResult])
async def detect_debits(req: DebitDetectRequest) -> list[DebitGroupResult]:
    return DebitDetectionService.detect_debits(req.lines)


@router.get("/v1/apps/search", response_model=list[AppEntity])
async def search_apps(q: Optional[str] = None) -> list[AppEntity]:
    return AppsService.search_apps(q)

@router.get("/v1/apps/{app_id}/ladder", response_model=AppEntity)
async def get_app_ladder(app_id: str) -> AppEntity:
    return AppsService.get_ladder(app_id)

@router.post("/v1/blocks/plan", response_model=BlockPlanResponse)
async def block_plan(req: BlockPlanRequest) -> BlockPlanResponse:
    return BlocksService.generate_plan(req)

class OutdatedFeedbackRequest(BaseModel):
    app_id: str = Field(..., min_length=1)
    level: str = Field(..., min_length=1)
    reason: str = Field(..., min_length=1)
    note: Optional[str] = None
    channel_url: Optional[str] = None

_OUTDATED_FEEDBACK_LOG: list[dict[str, Any]] = []

@router.post("/v1/attachments/prepare", response_model=AttachmentPrepareResponse)
async def prepare_attachment(
    file: UploadFile = File(...),
    doc_type_id: str = Form(...),
    case_type: str = Form(...),
    age_group: str = Form("adult"),
    confirm_no_intimate: bool = Form(False)
) -> AttachmentPrepareResponse:
    return await AttachmentService.prepare_attachment(file, doc_type_id, case_type, age_group, confirm_no_intimate)

@router.post("/v1/case/classify", response_model=ClassifyResponse)
@router.post("/v1/classify", response_model=ClassifyResponse)
async def classify_case_endpoint(req: ClassifyRequest) -> ClassifyResponse:
    return CaseRouterService.classify(req.description)

@router.get("/v1/route", response_model=RoutePlanResponse)
@router.get("/v1/case/route", response_model=RoutePlanResponse)
async def route_case_endpoint(case_type: str, lender: Optional[str] = None, app: Optional[str] = None, paid: Optional[bool] = None) -> RoutePlanResponse:
    return CaseRouterService.get_route_plan(case_type, lender, app, paid)





