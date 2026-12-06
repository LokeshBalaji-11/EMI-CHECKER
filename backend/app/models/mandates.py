from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class MandateGuidanceRequest(BaseModel):
    app_id: str = Field(..., description="Entity / App ID e.g. bajaj_finance, paytm, etc.")
    rail: str = Field(..., description="nach, ecs, upi_autopay, card_si, standing_instruction, unknown")
    loan_status: str = Field(..., description="active, closed, unknown")
    language: str = Field("en", description="en, te, hi")
    borrower_name: str
    borrower_phone_masked: str = Field(..., description="******1234")
    borrower_email_masked: str = Field(..., description="a***@domain.com")
    lender_name: str
    loan_account_number_masked: str = Field(..., description="******5678")

class MandateGuidanceResponse(BaseModel):
    rail: str
    loan_status: str
    warning_message: str
    recommended_next_steps: List[str] = Field(default_factory=list)
    cancellation_instructions: str
    mandate_cancellation_letter: Dict[str, str] = Field(default_factory=dict) # title, content
    bank_return_complaint_letter: Dict[str, str] = Field(default_factory=dict) # title, content
    printable_available: bool = True
    share_option_available: bool = True
