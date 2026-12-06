from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class GeneratorRequest(BaseModel):
    borrower_name: str
    borrower_phone_masked: str = Field(..., description="Masked phone number e.g. ******1234")
    borrower_email_masked: str = Field(..., description="Masked email e.g. a***@domain.com")
    representative_name: Optional[str] = None
    representative_relation: Optional[str] = None # e.g. "spouse", "son", "daughter"
    lender_name: str
    loan_account_number_masked: str = Field(..., description="Masked loan account number")
    language: str = Field("en", description="Language code: en, te, hi")
    additional_notes: Optional[str] = None

class AuthorisationLetterResponse(BaseModel):
    language: str
    title: str
    content: str
    id_copy_checklist: List[str]

class DocumentRequestEmailResponse(BaseModel):
    language: str
    recipient: str
    subject: str
    body: str
    requested_items: List[str]

class ClosureItem(BaseModel):
    item: str
    verified: bool
    status_note: str

class ClosureChecklistResponse(BaseModel):
    language: str
    lender_name: str
    loan_account_number_masked: str
    checklist: List[ClosureItem]
    reminder_note: str
