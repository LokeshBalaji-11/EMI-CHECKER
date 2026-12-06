import yaml
from pathlib import Path
from typing import Any, ClassVar, Dict
from app.models.blocks import BlockPlanRequest, BlockPlanResponse, BlockPlanStep
from app.services.apps import AppsService
from app.core.errors import AppError

class BlocksService:
    _playbooks_cache: ClassVar[Dict[str, Any]] = {}

    @classmethod
    def load_playbooks(cls) -> Dict[str, Any]:
        if cls._playbooks_cache:
            return cls._playbooks_cache

        base_dir = Path(__file__).parent.parent / "content"
        path = base_dir / "block_playbooks.yaml"
        if not path.exists():
            return {}

        with open(path, "r", encoding="utf-8") as f:
            cls._playbooks_cache = yaml.safe_load(f) or {}
        return cls._playbooks_cache

    @classmethod
    def generate_plan(cls, req: BlockPlanRequest) -> BlockPlanResponse:
        playbooks_data = cls.load_playbooks()
        case_types = playbooks_data.get("case_types", {})
        
        if req.case_type not in case_types:
            raise AppError("INVALID_CASE_TYPE", f"Unknown case type: {req.case_type}", status_code=400)

        playbook = case_types[req.case_type]
        app_entity = AppsService.get_ladder(req.app_id)

        is_minor = req.age_group.casefold() == "minor"
        
        details = playbook.get("details_to_collect", [])
        questions = playbook.get("questions_to_ask", [])
        police_note = playbook.get("police_freeze_note")
        minors_pol = playbook.get("minors_policy")

        if is_minor:
            details = [d for d in details if "pan" not in d.casefold() and "aadhaar" not in d.casefold()]
            minors_pol = f"[MINOR PROTECTIONS ACTIVE]: {minors_pol}"

        steps = []
        ladder = app_entity.ladder
        escalation_days = playbook.get("escalation_wait_days", 30)

        if ladder:
            for idx, item in enumerate(ladder, start=1):
                steps.append(BlockPlanStep(
                    step_number=idx,
                    title=f"Level {idx}: {item.label}",
                    channel=item.channel,
                    target_value=item.value,
                    source_url=item.source_url,
                    escalation_days=escalation_days,
                    notes=f"Needs manual copy verification: {item.needs_manual_copy}"
                ))
        else:
            steps.append(BlockPlanStep(
                step_number=1,
                title="Customer Support",
                channel="App / Email",
                target_value="support@example.com",
                source_url="https://www.rbi.org.in",
                escalation_days=escalation_days,
                notes="Fallback support contact."
            ))

        return BlockPlanResponse(
            app_id=app_entity.id,
            app_name=app_entity.app,
            case_type=req.case_type,
            role=app_entity.role,
            ombudsman_covered=app_entity.ombudsman_covered and not is_minor,
            is_minor=is_minor,
            details_to_collect=details,
            questions_to_ask=questions,
            police_freeze_note=police_note,
            minors_policy=minors_pol,
            steps=steps,
            email_templates=playbook.get("email_templates", {})
        )
