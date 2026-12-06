from pydantic import BaseModel, Field

from app.models.domain import Statement


class PaymentProofRequest(BaseModel):
    statement: Statement
    proof_text: str
    proof_reference_number: str | None = None
    proof_amount: float | None = None
    proof_date: str | None = None
    proof_sender: str | None = None

class FraudCheckResult(BaseModel):
    risk_score: int = Field(..., description="0 to 100 risk score")
    risk_level: str = Field(..., description="LOW, MEDIUM, HIGH, CRITICAL")
    reasons: list[str] = Field(default_factory=list)
    reason_codes: list[str] = Field(default_factory=list)

class MessageFraudRequest(BaseModel):
    message: str = Field(default="", max_length=20_000)
    sender: str = Field(default="", max_length=200)
    urls: list[str] = Field(default_factory=list)
