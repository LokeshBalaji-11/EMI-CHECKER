from datetime import date
from typing import List, Dict, Any, Optional
from app.models.audit import ClosedLoanAuditRequest, ClosedLoanAuditResponse, ChargeFinding
from app.services.nach_codes import NachCodeService

class ClosedLoanAuditService:
    @staticmethod
    def audit_closed_loan(req: ClosedLoanAuditRequest) -> ClosedLoanAuditResponse:
        findings: List[ChargeFinding] = []
        two_complaint_cases: List[Dict[str, Any]] = []
        total_disp_min = 0.0
        total_disp_max = 0.0
        total_legit = 0.0
        limitation_warning = None

        agreed = req.loan.agreed_charge_schedule or {}
        default_bounce_cap = agreed.get("bounce", 500.0)
        
        presentation_counts: Dict[str, int] = {}

        for idx, line in enumerate(req.statement_lines):
            line_date_str = line.get("date")
            if isinstance(line_date_str, str):
                try:
                    c_date = date.fromisoformat(line_date_str)
                except ValueError:
                    c_date = req.loan.close_date
            elif isinstance(line_date_str, date):
                c_date = line_date_str
            else:
                c_date = req.loan.close_date

            desc = line.get("description", "").lower()
            amount = float(line.get("amount", 0.0))
            gst_amount = float(line.get("gst_amount", 0.0))
            is_penal = bool(line.get("is_penal", False))
            balance_before = line.get("balance_before")
            due_amount = line.get("due_amount", 0.0)
            reason_code = line.get("reason_code")
            due_date_str = line.get("due_date", c_date.isoformat())
            evidence_source = line.get("evidence_source", "lender_statement")

            charged_by = "lender"
            complaint_target = "lender"
            if "bank return" in desc or "bank charge" in desc or ("return" in desc and "bank" in desc):
                charged_by = "customer_bank"
                complaint_target = "customer_bank"
            elif "bounce" in desc or "penal" in desc or "penalty" in desc or "gst" in desc:
                charged_by = "lender"
                complaint_target = "lender"

            details = []
            is_legit = True
            disp_min = 0.0
            disp_max = 0.0
            confidence = "High"
            evidence_tier = 2 if req.loan.agreed_charge_schedule else 1
            cbic_cited = None
            regime_name = "Standard"

            if req.date_regimes:
                for reg in req.date_regimes:
                    if reg.get("start_date") <= c_date.isoformat() <= reg.get("end_date"):
                        regime_name = reg.get("regime_name", regime_name)
                        break

            nach_info = NachCodeService.process_transaction_or_sms(desc, amount)
            reason_cat = nach_info.get("cause_category", "unknown")
            if not reason_code and nach_info.get("reason_code") != "reason_unknown":
                reason_code = nach_info.get("reason_code")

            requires_two_complaints = False
            if balance_before is not None and due_amount > 0:
                if float(balance_before) >= float(due_amount):
                    is_legit = False
                    details.append("Balance was sufficient on due date; charge/bounce fee levied wrongfully and returned despite sufficient balance.")
                    disp_min = abs(amount)
                    disp_max = abs(amount) + gst_amount
                    requires_two_complaints = True
                    complaint_target = "both"
                    two_complaint_cases.append({
                        "charge_id": f"CHG-{idx+1:03d}",
                        "date": c_date.isoformat(),
                        "complaints": [
                            {"target": "customer_bank", "issue": "Wrongful return fee / NACH return despite sufficient balance", "action": "Ask for return reason code."},
                            {"target": "lender", "issue": "Wrongful presentation / bounce charge despite sufficient balance", "action": "Ask for return reason code and charge reversal."}
                        ]
                    })

            if "bounce" in desc or "return" in desc or "breeze" in desc:
                if abs(amount) > default_bounce_cap:
                    is_legit = False
                    excess = abs(amount) - default_bounce_cap
                    details.append(f"Bounce fee {abs(amount)} exceeds agreed cap {default_bounce_cap}.")
                    disp_min = max(disp_min, excess)
                    disp_max = max(disp_max, excess + gst_amount)

            if is_penal or "penal" in desc or "penalty" in desc:
                cbic_cited = "CBIC Circular No. 245/19/2024-GST"
                if gst_amount > 0:
                    is_legit = False
                    details.append("GST charged on penal charge/interest. Exempt per CBIC clarification.")
                    disp_min = max(disp_min, gst_amount)
                    disp_max = max(disp_max, gst_amount)

            if "compound" in desc or ("interest" in desc and is_penal):
                is_legit = False
                details.append("Penal interest compounding detected contrary to RBI guidelines.")
                disp_min = max(disp_min, abs(amount))
                disp_max = max(disp_max, abs(amount))

            pres_key = f"{due_date_str}-{amount}"
            presentation_counts[pres_key] = presentation_counts.get(pres_key, 0) + 1
            rep_count = presentation_counts[pres_key]
            if rep_count > 1:
                is_legit = False
                details.append(f"Repeated presentation #{rep_count} of one EMI/charge counted separately.")
                disp_min = max(disp_min, abs(amount))
                disp_max = max(disp_max, abs(amount))

            lim_flag = None
            days_since = (date.today() - c_date).days
            if days_since > req.limitation_cutoff_days:
                lim_flag = f"Transaction is {days_since} days old (> {req.limitation_cutoff_days} days limitation period); time-barred under Limitation Act, 1963."
                details.append(lim_flag)
                confidence = "Possible"
                limitation_warning = "Limitation warning: one or more charges exceed limitation cutoff."

            if is_legit:
                total_legit += abs(amount) + gst_amount
                if not details:
                    details.append("Legitimate charge verified against schedule and terms.")
            else:
                total_disp_min += disp_min
                total_disp_max += disp_max

            no_visit_alternatives = [
                {"channel": "phone", "value": "14448 (RBI Ombudsman Helpline)"},
                {"channel": "app_ticket", "value": "In-app support grievance ticket"},
                {"channel": "email", "value": "grievance@lenderbank.com"},
                {"channel": "helper_mode", "value": "Assisted digital filing via ClearEMI"}
            ]

            findings.append(ChargeFinding(
                charge_id=f"CHG-{idx+1:03d}",
                date=c_date,
                description=line.get("description", "Bank Charge"),
                amount_charged=abs(amount) + gst_amount,
                disputable_amount_min=round(disp_min, 2),
                disputable_amount_max=round(disp_max, 2),
                confidence=confidence,
                evidence_tier=evidence_tier,
                reason_code_category=reason_cat,
                reason_code=reason_code,
                is_legitimate=is_legit,
                findings_details=details,
                cbic_circular_cited=cbic_cited,
                regime=regime_name,
                limitation_flag=lim_flag,
                charged_by=charged_by,
                evidence_source=evidence_source,
                complaint_target=complaint_target,
                requires_two_complaints=requires_two_complaints,
                repeated_presentation_count=rep_count,
                no_visit_alternatives=no_visit_alternatives,
                visit_required=False,
                printable_letter_available=True
            ))

        return ClosedLoanAuditResponse(
            lender=req.loan.lender,
            product=req.loan.product,
            total_charges_audited=len(req.statement_lines),
            total_disputable_min=round(total_disp_min, 2),
            total_disputable_max=round(total_disp_max, 2),
            total_legitimate_amount=round(total_legit, 2),
            findings=findings,
            limitation_warning=limitation_warning,
            arithmetic_used_llm=False,
            two_complaint_cases=two_complaint_cases
        )
