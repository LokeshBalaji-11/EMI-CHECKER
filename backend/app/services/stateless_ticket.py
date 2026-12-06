from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any, List
from fastapi import APIRouter
from pydantic import BaseModel, Field
from app.core.errors import AppError

class TicketStatus:
    DRAFT = "draft"
    SUBMITTED = "submitted"
    ACKNOWLEDGED = "acknowledged"
    UNDER_REVIEW = "under_review"
    ESCALATED = "escalated"
    RESOLVED = "resolved"
    REJECTED = "rejected"

ALLOWED_TRANSITIONS = {
    TicketStatus.DRAFT: {TicketStatus.SUBMITTED},
    TicketStatus.SUBMITTED: {TicketStatus.ACKNOWLEDGED, TicketStatus.REJECTED, TicketStatus.ESCALATED},
    TicketStatus.ACKNOWLEDGED: {TicketStatus.UNDER_REVIEW, TicketStatus.RESOLVED, TicketStatus.REJECTED, TicketStatus.ESCALATED},
    TicketStatus.UNDER_REVIEW: {TicketStatus.RESOLVED, TicketStatus.REJECTED, TicketStatus.ESCALATED},
    TicketStatus.ESCALATED: {TicketStatus.RESOLVED, TicketStatus.REJECTED},
    TicketStatus.RESOLVED: set(),
    TicketStatus.REJECTED: set(),
}

class TicketStateMachine:
    @staticmethod
    def validate_transition(current_status: str, target_status: str) -> None:
        try:
            curr = current_status.lower()
            target = target_status.lower()
        except ValueError:
            raise AppError("INVALID_STATUS", f"Invalid status value: {current_status} or {target_status}", status_code=400)

        allowed = ALLOWED_TRANSITIONS.get(curr, set())
        if target not in allowed:
            raise AppError(
                "INVALID_STATE_TRANSITION",
                f"Transition from {curr} to {target} is not allowed.",
                status_code=400
            )

class TicketSnapshot(BaseModel):
    ticket_id: str = "stateless-ticket"
    case_type: str = "default"
    status: str = "draft"
    age_days: int = 0
    evidence_grade: str = "moderate"
    attestation_true: bool = False
    last_event_type: Optional[str] = None
    masked_data: Dict[str, Any] = Field(default_factory=dict)

class StatelessGuidanceRequest(BaseModel):
    ticket: TicketSnapshot

class StatelessGuidanceResponse(BaseModel):
    next_best_action: str
    rationale: str
    ombudsman_prefill: Dict[str, Any]

class StatelessReplyIngestRequest(BaseModel):
    ticket: TicketSnapshot
    lender_message: str

class StatelessReplyIngestResponse(BaseModel):
    event_type: str = "LENDER_RESPONSE"
    extracted_reference: Optional[str] = None
    extracted_refund_amount: Optional[float] = None
    suggested_response: str
    updated_ticket_status: str

router = APIRouter(prefix="/v1/tickets", tags=["stateless-tickets"])

@router.post("/guidance", response_model=StatelessGuidanceResponse)
def get_stateless_guidance(payload: StatelessGuidanceRequest):
    t = payload.ticket
    state = t.status.strip().casefold().replace("_", " ")
    grade = t.evidence_grade.strip().casefold()
    
    if state == "draft" and not t.attestation_true:
        action = "Review the ticket details and source, then confirm the information is accurate before deciding whether to send"
    elif state == "draft" and grade == "weak":
        action = "Review the evidence with a trusted person and decide whether the draft is ready to send"
    elif state == "draft":
        action = "Review the ticket details and contact source before sending"
    elif state in ("sent", "awaiting reply") and t.age_days >= 30:
        action = "Review the lender’s response history and escalation options"
    elif state in ("sent", "awaiting reply"):
        action = "Keep the sent confirmation and watch for a written lender reply"
    elif state == "replied":
        action = "Review the reply and confirm any promised refund on a later statement"
    elif state in ("escalate", "escalated"):
        action = "Review the escalation prefill and official complaint route before proceeding"
    elif state == "resolved":
        action = "Check the next statement for the promised credit and keep the result with your timeline"
    else:
        action = "Review the ticket status and the next step shown in your timeline"

    return StatelessGuidanceResponse(
        next_best_action=action,
        rationale=f"Based on ticket status '{t.status}', age '{t.age_days}' days, and evidence grade '{t.evidence_grade}'. Review official lender information before acting.",
        ombudsman_prefill={
            "ticket_id": t.ticket_id,
            "case_type": t.case_type,
            "recommended_remedy": "Use the resolution requested in the ticket and verify any credited amount against a later statement"
        }
    )

@router.post("/ingest-reply", response_model=StatelessReplyIngestResponse)
def ingest_stateless_reply(payload: StatelessReplyIngestRequest):
    msg = payload.lender_message
    ref = None
    if "REF" in msg or "ref" in msg:
        import re
        match = re.search(r'(?:REF|ref)[-\s]?([A-Z0-9-]+)', msg)
        if match:
            # Reconstruct ref with prefix if matched group didn't include REF
            val = match.group(1)
            ref = val if "REF" in val.upper() else f"REF-{val}"

    return StatelessReplyIngestResponse(
        event_type="LENDER_RESPONSE",
        extracted_reference=ref,
        extracted_refund_amount=None,
        suggested_response="Thank you for your response. We request resolution within 7 business days.",
        updated_ticket_status="replied"
    )
