from datetime import date
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class LoanMetadata(BaseModel):
    lender: str
    product: str
    start_date: date
    close_date: date
    agreed_charge_schedule: Optional[Dict[str, float]] = None

class ClosedLoanAuditRequest(BaseModel):
    loan: LoanMetadata
    statement_lines: List[Dict[str, Any]] = Field(default_factory=list)
    bank_statement_lines: List[Dict[str, Any]] = Field(default_factory=list)
    limitation_cutoff_days: int = Field(default=1095)
    date_regimes: Optional[List[Dict[str, Any]]] = None

class ChargeFinding(BaseModel):
    charge_id: str
    date: date
    description: str
    amount_charged: float
    disputable_amount_min: float
    disputable_amount_max: float
    confidence: str
    evidence_tier: int
    reason_code_category: str
    reason_code: Optional[str] = None
    is_legitimate: bool
    findings_details: List[str] = Field(default_factory=list)
    cbic_circular_cited: Optional[str] = None
    regime: Optional[str] = None
    limitation_flag: Optional[str] = None
    charged_by: str = "lender" # customer_bank, lender, unknown
    evidence_source: str = "lender_statement" # customer_bank_statement, lender_statement
    complaint_target: str = "lender" # customer_bank, lender, both
    requires_two_complaints: bool = False
    repeated_presentation_count: int = 1
    no_visit_alternatives: List[Dict[str, str]] = Field(default_factory=list)
    visit_required: bool = False
    printable_letter_available: bool = True

class ClosedLoanAuditResponse(BaseModel):
    lender: str
    product: str
    total_charges_audited: int
    total_disputable_min: float
    total_disputable_max: float
    total_legitimate_amount: float
    findings: List[ChargeFinding] = Field(default_factory=list)
    limitation_warning: Optional[str] = None
    arithmetic_used_llm: bool = False
    two_complaint_cases: List[Dict[str, Any]] = Field(default_factory=list)
