from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class BoundingBox(BaseModel):
    x0: float = 0.0
    y0: float = 0.0
    x1: float = 0.0
    y1: float = 0.0
    normalized: bool = True

class SourceRef(BaseModel):
    raw_snippet: str
    page: Optional[int] = None
    row_index: Optional[int] = None
    bbox: Optional[BoundingBox] = None
    ocr_confidence: Optional[float] = None
    row_order_valid: Optional[bool] = True
    row_above: Optional[str] = None
    row_below: Optional[str] = None

class EvidenceItem(BaseModel):
    rule_name: str
    description: str
    role: str = Field("supports", description="supports or contradicts")
    source_ref: Optional[SourceRef] = None

class EvidenceEvidenceFinding(BaseModel):
    code: str
    message: str
    rule_id: str
    amount_involved: float = 0.0
    evidence: List[EvidenceItem] = Field(default_factory=list)
