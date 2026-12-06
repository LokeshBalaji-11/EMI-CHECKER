from decimal import Decimal
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any, Union
from app.models.domain import Statement

class StatementLine(BaseModel):
    date: str
    description: str
    amount: float
    is_penal: bool = False
    gst_amount: float = 0.0
    statement_source: Optional[str] = "lender_statement" # customer_bank_statement, lender_statement

class VerifyRequest(BaseModel):
    institution_type: str = 'nbfc'
    statement_lines: List[StatementLine] = Field(default_factory=list)
    statement: Optional[Any] = None
    agreement_has_penal_terms: Optional[bool] = None
    gst_rate: Optional[Decimal] = Decimal('0.0')
    has_agreement: bool = False
    has_kfs: bool = False
    has_schedule_of_charges: bool = False

class Finding(BaseModel):
    code: str
    message: str
    rule_id: str
    amount_involved: float = 0.0
    confidence: str = Field("High", description="Confidence level: High, Medium, Possible")
    tier_required: int = Field(1, description="1 for statement-only, 2 for agreement/KFS/schedule")
    charged_by: str = "lender" # customer_bank, lender, unknown
    evidence_source: str = "lender_statement"
    complaint_target: str = "lender" # customer_bank, lender, both
    requires_two_complaints: bool = False
    no_visit_alternatives: List[Dict[str, str]] = Field(default_factory=list)
    visit_required: bool = False
    printable_letter_available: bool = True

class VerificationTrace(BaseModel):
    masked_field_counts: Dict[str, int] = Field(default_factory=dict)
    rule_ids_matched: List[str] = Field(default_factory=list)
    llm_steps_used: List[str] = Field(default_factory=list)
    arithmetic_used_llm: bool = False

class VerifyResponse(BaseModel):
    verdict: str = Field('EXCESS_CHARGE', description='Verdict')
    reasons: List[str] = Field(default_factory=list)
    findings: List[Finding] = Field(default_factory=list)
    total_refund_due: float = 0.0
    refund_amount: Optional[float] = None
    missing_agreement_data: bool = False
    missing_data: Optional[List[str]] = None
    evidence_tier: int = Field(1, description="1 = Statement only, 2 = Statement + Agreement/KFS/Schedule")
    trace: VerificationTrace = Field(default_factory=VerificationTrace)
    two_complaint_cases: List[Dict[str, Any]] = Field(default_factory=list)
