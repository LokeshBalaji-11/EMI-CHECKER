from typing import List, Optional, Dict, Any
from app.models.sourceref import BoundingBox, SourceRef

class ParserEnhancement:
    @staticmethod
    def for_csv(row_idx: int) -> SourceRef:
        return SourceRef(raw_snippet=f"CSV Row {row_idx}", row_index=row_idx)
    
    @staticmethod
    def for_pdf(page: int, bbox: BoundingBox, text: str) -> SourceRef:
        return SourceRef(raw_snippet=text, page=page, bbox=bbox)
        
    @staticmethod
    def for_image(bbox: BoundingBox, confidence: float, text: str) -> SourceRef:
        return SourceRef(raw_snippet=text, bbox=bbox, ocr_confidence=confidence)
