import os, yaml
from pydantic import BaseModel
from typing import List
from app.models.verification import VerifyRequest, VerifyResponse, Finding, VerificationTrace
class VerificationRule(BaseModel):
    id: str; plain_language: str; source_title: str; reference_number: str; date: str; url: str; last_verified: str; applies_to: List[str]; status: str
class RuleLibrary:
    _rules = []
    @classmethod
    def load_rules(cls):
        if cls._rules: return cls._rules
        path = 'backend/content/rules.yaml' if os.path.exists('backend/content/rules.yaml') else 'content/rules.yaml'
        if not os.path.exists(path): return []
        with open(path, 'r', encoding='utf-8') as fc: data = yaml.safe_load(fc)
        cls._rules = [VerificationRule(**i) for i in data.get('rules', [])]
        return cls._rules
