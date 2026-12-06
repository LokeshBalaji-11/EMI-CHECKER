from pydantic import BaseModel, Field

from app.models.domain import SmsAlert, Statement


class EvidenceScoreRequest(BaseModel):
    statement: Statement | None = None
    sms_alerts: list[SmsAlert] = Field(default_factory=list)
    has_payment_proof: bool = False
    has_lender_acknowledgment: bool = False
    has_agreement: bool = False
    has_kfs: bool = False
    has_schedule_of_charges: bool = False

class ImprovementSuggestion(BaseModel):
    action: str
    point_gain: int

class ScoreBreakdown(BaseModel):
    source_reliability: int = Field(..., description="Max 40")
    corroboration: int = Field(..., description="Max 25")
    completeness: int = Field(..., description="Max 20")
    integrity: int = Field(..., description="Max 15")
    total: int
    grade: str = Field(..., description="Strong, Moderate, Weak, Insufficient")
    allowed_next_action: str
    improvements: list[ImprovementSuggestion] = Field(default_factory=list)
