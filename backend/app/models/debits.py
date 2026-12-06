from datetime import date
from decimal import Decimal
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class StatementLine(BaseModel):
    date: date
    narration: str
    amount: Decimal
    mandate_reference: Optional[str] = None
    is_closed_loan: Optional[bool] = False

class DebitDetectRequest(BaseModel):
    lines: List[StatementLine]

class DebitGroupResult(BaseModel):
    entity_id: str
    entity_name: str
    entity_type: str # customer_bank, bank_lender, nbfc, hfc, ppi, merchant, insurer, mutual_fund, unknown
    rail: str # nach, ecs, upi_autopay, card_si, standing_instruction, unknown
    amount_pattern: List[Decimal] = Field(default_factory=list)
    frequency: str = "monthly" # monthly, weekly, adhoc
    last_debit_date: date
    masked_mandate_reference: Optional[str] = None
    flags: Dict[str, bool] = Field(default_factory=dict) # unrecognised, amount_changed, debited_after_loan_closure
    lender_profile_linked: bool = False
    profile_details: Optional[Dict[str, Any]] = None
