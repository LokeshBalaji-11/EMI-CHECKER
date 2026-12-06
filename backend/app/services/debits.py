import re
import yaml
from pathlib import Path
from datetime import date
from decimal import Decimal
from typing import List, Dict, Any, Optional
from app.models.debits import StatementLine, DebitGroupResult
from app.services.bank_playbooks import _normalize

ALIASES_PATH = Path(__file__).parent.parent / "content" / "debit_aliases.yaml"
DIRECTORY_PATH = Path(__file__).parent.parent / "content" / "destinations.json"

class DebitDetectionService:
    _aliases_cache: Optional[Dict[str, Any]] = None

    @classmethod
    def load_aliases(cls) -> Dict[str, Any]:
        path = ALIASES_PATH
        if not path.exists():
            path = Path("backend/app/content/debit_aliases.yaml")
        if not path.exists():
            path = Path("content/debit_aliases.yaml")
        
        if path.exists():
            return yaml.safe_load(path.read_text(encoding="utf-8")) or {"entities": []}
        return {"entities": []}

    @classmethod
    def load_lender_directory(cls) -> List[Dict[str, Any]]:
        import json
        path = DIRECTORY_PATH
        if not path.exists():
            path = Path("backend/app/content/destinations.json")
        if not path.exists():
            path = Path("content/destinations.json")
        if path.exists():
            return json.loads(path.read_text(encoding="utf-8"))
        return []

    @classmethod
    def match_entity(cls, narration: str) -> Dict[str, Any]:
        data = cls.load_aliases()
        upper_narration = narration.upper()
        
        for entity in data.get("entities", []):
            for pat in entity.get("patterns", []):
                regex = pat.get("regex")
                if regex and re.search(regex, upper_narration):
                    return entity
                for kw in pat.get("keywords", []):
                    if kw.upper() in upper_narration:
                        return entity

        return {
            "entity_id": "unknown",
            "entity_name": narration[:30],
            "entity_type": "unknown",
            "rail": "unknown"
        }

    @classmethod
    def find_lender_profile(cls, entity_name: str) -> Optional[Dict[str, Any]]:
        directory = cls.load_lender_directory()
        norm_name = _normalize(entity_name)
        for item in directory:
            names = [item.get("lender", ""), *item.get("aliases", [])]
            if any(norm_name in _normalize(n) or _normalize(n) in norm_name for n in names if n):
                return item
        return None

    @classmethod
    def detect_debits(cls, lines: List[StatementLine]) -> List[DebitGroupResult]:
        grouped: Dict[str, List[StatementLine]] = {}
        entity_meta: Dict[str, Dict[str, Any]] = {}

        for line in lines:
            entity = cls.match_entity(line.narration)
            eid = entity.get("entity_id", "unknown")
            if eid not in grouped:
                grouped[eid] = []
                entity_meta[eid] = entity
            grouped[eid].append(line)

        results = []
        for eid, item_lines in grouped.items():
            meta = entity_meta[eid]
            amounts = [item.amount for item in item_lines]
            unique_amounts = sorted(list(set(amounts)))
            
            sorted_lines = sorted(item_lines, key=lambda x: x.date)
            last_date = sorted_lines[-1].date
            
            unrecognised = eid == "unknown"
            amount_changed = len(unique_amounts) > 1
            debited_after_closure = any(item.is_closed_loan for item in item_lines)

            profile = cls.find_lender_profile(meta.get("entity_name", ""))
            
            results.append(DebitGroupResult(
                entity_id=eid,
                entity_name=meta.get("entity_name", "Unknown Entity"),
                entity_type=meta.get("entity_type", "unknown"),
                rail=meta.get("rail", "unknown"),
                amount_pattern=unique_amounts,
                frequency="monthly" if len(item_lines) > 1 else "adhoc",
                last_debit_date=last_date,
                masked_mandate_reference=next((i.mandate_reference for i in item_lines if i.mandate_reference), None),
                flags={
                    "unrecognised": unrecognised,
                    "amount_changed": amount_changed,
                    "debited_after_loan_closure": debited_after_closure
                },
                lender_profile_linked=profile is not None,
                profile_details=profile
            ))

        return results
