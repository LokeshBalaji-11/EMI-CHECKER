import json
import re
from pathlib import Path
from typing import Any, ClassVar, List, Optional
from urllib.parse import urlsplit
from app.models.apps import AppEntity, AppLadderItem
from app.core.errors import AppError

BLOCKED_AGGREGATOR_DOMAINS = {
    "gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "rediffmail.com",
    "zendesk.com", "freshdesk.com", "helpshift.com", "intercom.io"
}

class AppsService:
    _apps_cache: ClassVar[List[AppEntity]] = []

    @classmethod
    def load_apps(cls) -> List[AppEntity]:
        if cls._apps_cache:
            return cls._apps_cache

        base_dir = Path(__file__).parent.parent / "content"
        apps_path = base_dir / "apps.json"
        if not apps_path.exists():
            return []

        with open(apps_path, "r", encoding="utf-8") as f:
            raw_data = json.load(f)

        parsed_apps = []
        for item in raw_data:
            app_name = item.get("app", "Unknown")
            app_id = re.sub(r"[^a-z0-9]+", "_", app_name.casefold()).strip("_")
            
            role = item.get("role", "unknown")
            if role not in ("non_bank_ppi", "bank_issued", "tpap_only", "unknown"):
                role = "unknown"

            ombudsman_covered = item.get("ombudsman_covered", role != "unknown")

            ladders = []
            for l in item.get("ladder", []):
                val = l.get("value", "")
                needs_manual = l.get("needs_manual_copy", False)
                
                if "@" in val:
                    email_match = re.fullmatch(r"([^\s@]+)@([A-Za-z0-9.-]+)", val)
                    if not email_match:
                        needs_manual = True
                    else:
                        domain = email_match.group(2).casefold().strip(".")
                        if domain in BLOCKED_AGGREGATOR_DOMAINS:
                            raise AppError(
                                "INVALID_ENTITY_DOMAIN",
                                f"Rejected third-party aggregator domain '{domain}' for app {app_name}",
                                status_code=400
                            )
                        if "***" in val or "…" in val or "..." in val:
                            needs_manual = True

                ladders.append(AppLadderItem(
                    level=l.get("level", "L1"),
                    label=l.get("label", "Support"),
                    channel=l.get("channel", "Email"),
                    value=val,
                    source_url=l.get("source_url", ""),
                    last_verified=l.get("last_verified", "2026-12-06"),
                    needs_manual_copy=needs_manual
                ))

            parsed_apps.append(AppEntity(
                id=app_id,
                app=app_name,
                aliases=item.get("aliases", []),
                legal_entity=item.get("legal_entity", ""),
                role=role,
                issuing_bank=item.get("issuing_bank", ""),
                ombudsman_covered=ombudsman_covered,
                ladder=ladders,
                notes=item.get("notes")
            ))

        cls._apps_cache = parsed_apps
        return cls._apps_cache

    @classmethod
    def search_apps(cls, query: Optional[str] = None) -> List[AppEntity]:
        apps = cls.load_apps()
        if not query:
            return apps
        
        q = query.casefold().strip()
        results = []
        for a in apps:
            if (q in a.app.casefold() or 
                any(q in alias.casefold() for alias in a.aliases) or 
                q in a.legal_entity.casefold() or 
                q in a.id.casefold()):
                results.append(a)
        return results

    @classmethod
    def get_ladder(cls, app_id: str) -> AppEntity:
        apps = cls.load_apps()
        clean_id = re.sub(r"[^a-z0-9]+", "_", app_id.casefold()).strip("_")
        for a in apps:
            if a.id == clean_id or clean_id in [re.sub(r"[^a-z0-9]+", "_", alias.casefold()).strip("_") for alias in a.aliases]:
                return a
        
        return AppEntity(
            id=clean_id,
            app=app_id.replace("_", " ").title(),
            aliases=[],
            legal_entity="Unknown Legal Entity (Verify in App Terms)",
            role="unknown",
            issuing_bank="Find the issuer in the app's terms (Partner Bank PPI)",
            ombudsman_covered=False,
            ladder=[
                AppLadderItem(
                    level="L1",
                    label="Customer Support",
                    channel="In-app",
                    value="support@example.com",
                    source_url="https://www.rbi.org.in",
                    last_verified="2026-12-06",
                    needs_manual_copy=True
                )
            ],
            notes="Unknown app. Role unknown. Instruction: find the issuer in the app's terms."
        )
