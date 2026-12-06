from typing import List, Optional
from pydantic import BaseModel, Field

class BlockPlanRequest(BaseModel):
    app_id: str
    case_type: str # ACCOUNT_BLOCKED, ACCOUNT_CLOSED, KYC_FAILURE, DEVICE_BLOCKED, STUCK_BALANCE, FAILED_TXN
    age_group: str = "adult" # adult, minor

class BlockPlanStep(BaseModel):
    step_number: int
    title: str
    channel: str
    target_value: str
    source_url: str
    escalation_days: int
    notes: Optional[str] = None

class BlockPlanResponse(BaseModel):
    app_id: str
    app_name: str
    case_type: str
    role: str
    ombudsman_covered: bool
    is_minor: bool
    details_to_collect: List[str] = Field(default_factory=list)
    questions_to_ask: List[str] = Field(default_factory=list)
    police_freeze_note: Optional[str] = None
    minors_policy: Optional[str] = None
    steps: List[BlockPlanStep] = Field(default_factory=list)
    email_templates: dict = Field(default_factory=dict)
