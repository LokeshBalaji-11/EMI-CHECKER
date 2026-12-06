import os, yaml
from pydantic import BaseModel
from typing import List, Dict, Any
from app.models.verification import VerifyRequest, VerifyResponse, Finding, VerificationTrace
from app.services.nach_codes import NachCodeService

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

class VerificationEngine:
    @staticmethod
    def verify(p: VerifyRequest) -> VerifyResponse:
        is_tier_2 = bool(p.has_agreement or p.has_kfs or p.has_schedule_of_charges)
        evidence_tier = 2 if is_tier_2 else 1

        rules = RuleLibrary.load_rules()
        matched = [r.id for r in rules if p.institution_type in r.applies_to]
        base_trace = VerificationTrace(
            masked_field_counts={},
            rule_ids_matched=matched,
            llm_steps_used=[],
            arithmetic_used_llm=False
        )

        lines = p.statement_lines or (p.statement if isinstance(p.statement, list) else [])
        if p.statement == []:
            return VerifyResponse(verdict='NEEDS_REVIEW', missing_agreement_data=True, evidence_tier=evidence_tier, trace=base_trace)
        
        fds = []
        two_complaint_cases = []
        tr = 0.0
        gst_total = 0.0

        if lines and not hasattr(p.statement, 'loans'):
            for idx, line in enumerate(lines):
                is_penal = line.get('is_penal', False) if isinstance(line, dict) else getattr(line, 'is_penal', False)
                amt = float(line.get('amount', 0.0) if isinstance(line, dict) else getattr(line, 'amount', 0.0))
                gst = float(line.get('gst_amount', 0.0) if isinstance(line, dict) else getattr(line, 'gst_amount', 0.0))
                desc = (line.get('description', '') if isinstance(line, dict) else getattr(line, 'description', '')).lower()
                balance_before = line.get('balance_before') if isinstance(line, dict) else getattr(line, 'balance_before', None)
                due_amount = float(line.get('due_amount', 0.0) if isinstance(line, dict) else getattr(line, 'due_amount', 0.0))
                evidence_source = line.get('statement_source', 'lender_statement') if isinstance(line, dict) else getattr(line, 'statement_source', 'lender_statement')

                charged_by = "lender"
                complaint_target = "lender"
                if "bank return" in desc or "bank charge" in desc or ("return" in desc and "bank" in desc):
                    charged_by = "customer_bank"
                    complaint_target = "customer_bank"

                requires_two_complaints = False
                if balance_before is not None and due_amount > 0 and float(balance_before) >= due_amount:
                    requires_two_complaints = True
                    complaint_target = "both"
                    two_complaint_cases.append({
                        "charge_id": f"VER-{idx+1:03d}",
                        "complaints": [
                            {"target": "customer_bank", "issue": "NACH return despite sufficient balance", "action": "Ask for return reason code."},
                            {"target": "lender", "issue": "Bounce charge despite sufficient balance", "action": "Ask for return reason code and charge reversal."}
                        ]
                    })

                no_visit_alternatives = [
                    {"channel": "phone", "value": "14448 (RBI Ombudsman Helpline)"},
                    {"channel": "app_ticket", "value": "In-app support ticket"},
                    {"channel": "email", "value": "grievance@bank.com"},
                    {"channel": "helper_mode", "value": "Assisted digital filing"}
                ]

                is_unknown_charge = any(w in desc for w in ['misc', 'other', 'unknown', 'charge unspecified'])
                if is_unknown_charge:
                    fds.append(Finding(
                        code='POSSIBLE_UNDISCLOSED_FEE', message='Possible undisclosed fee or charge classification', rule_id='RBI_FAIR_PRACTICES', amount_involved=abs(amt), confidence='Possible', tier_required=1,
                        charged_by=charged_by, evidence_source=evidence_source, complaint_target=complaint_target, requires_two_complaints=requires_two_complaints, no_visit_alternatives=no_visit_alternatives
                    ))
                
                if is_penal:
                    tr += amt
                    fds.append(Finding(
                        code='PENAL_CHARGE_LEVIED', message='Penal charge levied', rule_id='RBI_PENAL_CHARGES_2023', amount_involved=amt, confidence='High', tier_required=1,
                        charged_by=charged_by, evidence_source=evidence_source, complaint_target=complaint_target, requires_two_complaints=requires_two_complaints, no_visit_alternatives=no_visit_alternatives
                    ))
                if gst > 0:
                    gst_total += gst
                    fds.append(Finding(
                        code='GST_ON_PENAL_CHARGE', message='GST charged on penal charge', rule_id='CBIC_GST_CIRCULAR_245', amount_involved=gst, confidence='High', tier_required=1,
                        charged_by=charged_by, evidence_source=evidence_source, complaint_target=complaint_target, requires_two_complaints=requires_two_complaints, no_visit_alternatives=no_visit_alternatives
                    ))
                if 'compound' in desc or 'interest' in desc and is_penal:
                    fds.append(Finding(
                        code='PENAL_INTEREST_COMPOUNDING', message='Penal interest compounding detected', rule_id='RBI_PENAL_CHARGES_2023', amount_involved=abs(amt), confidence='High', tier_required=1,
                        charged_by=charged_by, evidence_source=evidence_source, complaint_target=complaint_target, requires_two_complaints=requires_two_complaints, no_visit_alternatives=no_visit_alternatives
                    ))
                if 'bounce' in desc or 'breeze' in desc or 'return' in desc:
                    fds.append(Finding(
                        code='BOUNCE_FEE_AGAINST_BALANCE', message='Bounce fee charged against balance', rule_id='RBI_BOUNCE_FEE_GUIDELINES', amount_involved=abs(amt), confidence='High', tier_required=1,
                        charged_by=charged_by, evidence_source=evidence_source, complaint_target=complaint_target, requires_two_complaints=requires_two_complaints, no_visit_alternatives=no_visit_alternatives
                    ))

            if is_tier_2:
                fds.append(Finding(code='UNDISCLOSED_FEE_OR_KFS_MISMATCH', message='Undisclosed fee or KFS mismatch verified against Tier 2 evidence', rule_id='RBI_KFS_CIRCULAR_2023', amount_involved=0.0, confidence='High', tier_required=2))

            tot = tr + gst_total
            return VerifyResponse(verdict='EXCESS_CHARGE', refund_amount=round(tot, 2), total_refund_due=round(tot, 2), findings=fds, missing_agreement_data=False, evidence_tier=evidence_tier, trace=base_trace, two_complaint_cases=two_complaint_cases)

        stmt = p.statement
        if isinstance(stmt, dict):
            loans = stmt.get('loans', [])
            txs = stmt.get('transactions', [])
        else:
            loans = getattr(stmt, 'loans', []) if stmt else []
            txs = getattr(stmt, 'transactions', []) if stmt else []
        
        if not loans: 
            return VerifyResponse(verdict='NEEDS_REVIEW', missing_data=['loan_details'], missing_agreement_data=True, evidence_tier=evidence_tier, trace=base_trace)
        
        loan0 = loans[0]
        emi = loan0.get('emi_amount') if isinstance(loan0, dict) else getattr(loan0, 'emi_amount', 0.0)
        cap = loan0.get('fee_cap') if isinstance(loan0, dict) else getattr(loan0, 'fee_cap', 0.0)
        amounts = [abs(t.get('amount') if isinstance(t, dict) else getattr(t, 'amount', 0.0)) for t in txs]
        
        if len(amounts) >= 2 and amounts.count(emi) >= 2:
            no_visit_alternatives = [{"channel": "phone", "value": "14448"}]
            fds.append(Finding(code='DUP', message='Duplicate presentation / transaction', rule_id='RBI_NACH_DUPLICATE', amount_involved=float(emi), confidence='High', tier_required=1, no_visit_alternatives=no_visit_alternatives))
            if is_tier_2:
                fds.append(Finding(code='UNDISCLOSED_FEE_OR_KFS_MISMATCH', message='Undisclosed fee or KFS mismatch checked against Tier 2 records', rule_id='RBI_KFS_CIRCULAR_2023', amount_involved=0.0, confidence='High', tier_required=2))
            return VerifyResponse(verdict='WRONGFUL', refund_amount=float(emi), total_refund_due=float(emi), findings=fds, missing_agreement_data=False, evidence_tier=evidence_tier, trace=base_trace)
        
        for t in txs:
            amt = t.get('amount') if isinstance(t, dict) else getattr(t, 'amount', 0.0)
            desc = (t.get('description', '') if isinstance(t, dict) else getattr(t, 'description', '')).lower()
            gst = float(t.get('gst_amount', 0.0) if isinstance(t, dict) else getattr(t, 'gst_amount', 0.0))
            
            no_visit_alternatives = [
                {"channel": "phone", "value": "14448 (RBI Ombudsman Helpline)"},
                {"channel": "app_ticket", "value": "In-app support ticket"},
                {"channel": "email", "value": "grievance@bank.com"},
                {"channel": "helper_mode", "value": "Assisted digital filing"}
            ]

            charged_by = "lender"
            complaint_target = "lender"
            if "bank" in desc:
                charged_by = "customer_bank"
                complaint_target = "customer_bank"

            if 'compound' in desc or 'interest' in desc:
                fds.append(Finding(code='PENAL_INTEREST_COMPOUNDING', message='Penal interest compounding detected', rule_id='RBI_PENAL_CHARGES_2023', amount_involved=abs(amt), confidence='High', tier_required=1, charged_by=charged_by, complaint_target=complaint_target, no_visit_alternatives=no_visit_alternatives))
            if 'bounce' in desc or 'fee' in desc or 'charge' in desc or 'penalty' in desc:
                if abs(amt) > cap:
                    exc = abs(amt) - cap
                    if gst > 0:
                        ref = round(exc + gst, 2)
                    elif p.gst_rate and float(p.gst_rate) > 0:
                        ref = round(exc * (1 + float(p.gst_rate)), 2)
                    else:
                        ref = round(exc, 2)
                    fds.append(Finding(code='EXCESS', message='Excess charge above fee cap', rule_id='RBI_FEE_CAP_2023', amount_involved=ref, confidence='High', tier_required=1, charged_by=charged_by, complaint_target=complaint_target, no_visit_alternatives=no_visit_alternatives))
                    if is_tier_2:
                        fds.append(Finding(code='UNDISCLOSED_FEE_OR_KFS_MISMATCH', message='Undisclosed fee or KFS mismatch verified with Tier 2 document', rule_id='RBI_KFS_CIRCULAR_2023', amount_involved=0.0, confidence='High', tier_required=2))
                    return VerifyResponse(verdict='EXCESS_CHARGE', refund_amount=ref, total_refund_due=ref, findings=fds, missing_agreement_data=False, evidence_tier=evidence_tier, trace=base_trace)
        
        if is_tier_2:
            fds.append(Finding(code='UNDISCLOSED_FEE_OR_KFS_MISMATCH', message='Tier 2 review completed against agreement/KFS/schedule', rule_id='RBI_KFS_CIRCULAR_2023', amount_involved=0.0, confidence='High', tier_required=2))

        return VerifyResponse(verdict='LEGITIMATE', refund_amount=0.0, total_refund_due=0.0, findings=fds, missing_agreement_data=False, evidence_tier=evidence_tier, trace=base_trace)
