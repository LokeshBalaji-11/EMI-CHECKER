from typing import List, Optional
from pydantic import BaseModel, Field

class AppLadderItem(BaseModel):
    level: str
    label: str
    channel: str
    value: str
    source_url: str
    last_verified: str
    needs_manual_copy: bool = False

class AppEntity(BaseModel):
    id: str
    app: str
    aliases: List[str] = Field(default_factory=list)
    legal_entity: str
    role: str # non_bank_ppi, bank_issued, tpap_only, unknown
    issuing_bank: str
    ombudsman_covered: bool
    ladder: List[AppLadderItem] = Field(default_factory=list)
    notes: Optional[str] = None
