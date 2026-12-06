from typing import Optional
from pydantic import BaseModel, Field
from app.models.domain import Statement

class ExplainRequest(BaseModel):
    statement: Statement
    language: str = Field("en", description="en, te, hi")

class ExplainResponse(BaseModel):
    summary: str
    explanation: str
    language: str

class ComplaintDraftRequest(BaseModel):
    verdict: str
    bank_name: str
    account_masked: str
    disputed_amount: float
    reasons: list[str]

class ComplaintDraftResponse(BaseModel):
    subject: str
    body: str
    recipient: str

class RequestedDocument(BaseModel):
    type: str
    reason: str
    deadline: Optional[str] = None

class ReplyClassifyRequest(BaseModel):
    bank_reply_text: str

class ReplyClassifyResponse(BaseModel):
    category: str = Field(..., description="ACCEPTED, REJECTED, NEEDS_MORE_INFO, ESCALATED")
    confidence: float
    reasoning: str
    required_documents: list[RequestedDocument] = Field(default_factory=list)

class LenderResponsePayload(BaseModel):
    response_type: str
    classification: str
    reference_number: Optional[str] = None
    refund_amount: Optional[float] = None
    requested_documents: list[RequestedDocument] = Field(default_factory=list)
    free_text: Optional[str] = None
    raw_text: Optional[str] = None
