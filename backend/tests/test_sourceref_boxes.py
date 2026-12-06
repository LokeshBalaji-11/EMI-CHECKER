import pytest
from app.models.sourceref import SourceRef, BoundingBox, EvidenceItem
from app.services.parser_enhancement import ParserEnhancement

def test_source_ref_bounding_box():
    bbox = BoundingBox(x0=0.1, y0=0.2, x1=0.5, y1=0.3, normalized=True)
    ref = ParserEnhancement.for_pdf(page=1, bbox=bbox, text="Penal Fee Charged")
    
    assert ref.page == 1
    assert ref.bbox.x0 == 0.1
    assert ref.raw_snippet == "Penal Fee Charged"

def test_graceful_degradation_without_boxes():
    ref = SourceRef(raw_snippet="Fallback text without box")
    assert ref.bbox is None
    assert ref.page is None
    assert ref.row_index is None

def test_evidence_item_roles():
    item_supports = EvidenceItem(rule_name="RBI_PENAL", description="Levied fee", role="supports")
    item_contradicts = EvidenceItem(rule_name="RBI_PENAL", description="Waived fee", role="contradicts")
    
    assert item_supports.role == "supports"
    assert item_contradicts.role == "contradicts"
