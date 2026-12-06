from datetime import date

from pydantic import BaseModel, Field


class SourceRef(BaseModel):
    page: int | None = Field(None, description="Page number for PDFs")
    line: int | None = Field(None, description="Line number or row index")
    raw_snippet: str | None = Field(None, description="Original raw text snippet")

class Transaction(BaseModel):
    date: date
    amount: float
    description: str
    balance: float | None = None
    type: str = Field("DEBIT", description="DEBIT or CREDIT")
    source_ref: SourceRef
    reason_code: str | None = None
    reason_narration: str | None = None
    cause_category: str | None = None
    plain_language_meaning: str | None = None
    effect_on_verdict: str | None = None
    recommended_claim: str | None = None
    is_reject: bool = False
    supports_refund: bool = False
    gst_amount: float = 0.0

class LoanDetails(BaseModel):
    emi_amount: float
    due_day: int = Field(..., ge=1, le=31)
    fee_cap: float
    mandate_status: str = Field("ACTIVE", description="ACTIVE, INACTIVE, FAILED")
    source_ref: SourceRef

class Statement(BaseModel):
    account_number_masked: str
    bank_name: str
    statement_period_start: date | None = None
    statement_period_end: date | None = None
    transactions: list[Transaction] = Field(default_factory=list)
    loans: list[LoanDetails] = Field(default_factory=list)
    source_ref: SourceRef

class SmsAlert(BaseModel):
    sender: str
    timestamp: str
    message: str
    extracted_amount: float | None = None
    extracted_account_masked: str | None = None
    source_ref: SourceRef
    reason_code: str | None = None
    reason_narration: str | None = None
    cause_category: str | None = None
    plain_language_meaning: str | None = None
    effect_on_verdict: str | None = None
    recommended_claim: str | None = None
    is_reject: bool = False
    supports_refund: bool = False
