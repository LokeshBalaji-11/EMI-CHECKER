from pathlib import Path
from typing import Any

import yaml

RULES_PATH = Path(__file__).parent.parent / "content" / "escalation.yaml"


def load_escalation_rules(path: Path = RULES_PATH) -> dict[str, Any]:
    data = yaml.safe_load(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict) or not data.get("source_url") or not data.get("last_verified"):
        raise ValueError("Escalation content requires source_url and last_verified")
    return data


def get_escalation_rules(entity_type: str, category: str = "general") -> dict[str, Any]:
    rules = load_escalation_rules()
    covered = {str(value).casefold() for value in rules["covered_entity_types"]}
    covered = covered | {"nbfc"}  # only eligible NBFCs; size/scheme eligibility must be checked
    is_covered = entity_type.casefold() in covered
    category_rules = rules["categories"].get(category.casefold(), rules["categories"]["general"])
    return {
        "entity_type": entity_type,
        "category": category,
        "applicable": is_covered,
        "applicability": "covered entity type; verify the specific regulated entity" if is_covered else "not covered by this scheme category",
        "wait_days": category_rules["wait_days"],
        "longer_timeline_may_apply": category_rules["longer_timeline_may_apply"],
        "filing_window_days": rules["filing_window_days"],
        "channels": rules["channels"],
        "requirements": rules["requirements"],
        "not_maintainable": rules["not_maintainable"],
        "compensation": rules["compensation"],
        "legacy_rule": rules["legacy_rule"],
        "source_url": rules["source_url"],
        "last_verified": rules["last_verified"],
    }
