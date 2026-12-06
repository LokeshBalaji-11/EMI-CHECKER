from app.models.scoring import (
    EvidenceScoreRequest,
    ImprovementSuggestion,
    ScoreBreakdown,
)


class EvidenceScoringService:
    @staticmethod
    def score_evidence(req: EvidenceScoreRequest) -> ScoreBreakdown:
        source_reliability = 0
        corroboration = 0
        completeness = 0
        integrity = 15  # Default assumed intact unless tampering detected

        improvements: list[ImprovementSuggestion] = []

        # Source reliability (Max 40)
        if req.statement and req.statement.source_ref:
            source_reliability += 40
        else:
            improvements.append(ImprovementSuggestion(action="Upload official bank statement PDF", point_gain=40))

        # Corroboration (Max 25)
        corroborating_sources = 0
        if req.sms_alerts:
            corroborating_sources += 1
            corroboration += 15
        if req.has_payment_proof:
            corroborating_sources += 1
            corroboration += 10

        if not req.sms_alerts:
            improvements.append(ImprovementSuggestion(action="Provide bank SMS alerts", point_gain=15))
        if not req.has_payment_proof:
            improvements.append(ImprovementSuggestion(action="Upload payment receipt / screenshot", point_gain=10))

        # Completeness (Max 20 + Tier 2 bonuses)
        completeness_base = 0
        if req.statement and req.statement.loans:
            completeness_base += 20
        else:
            completeness_base += 10
            improvements.append(ImprovementSuggestion(action="Provide complete loan agreement details (EMI amount, due date)", point_gain=10))

        # Tier 2 document bonuses (Agreement, KFS, Schedule of Charges)
        tier2_bonus = 0
        if req.has_agreement:
            tier2_bonus += 5
        if req.has_kfs:
            tier2_bonus += 5
        if req.has_schedule_of_charges:
            tier2_bonus += 5

        completeness = min(20, completeness_base) + tier2_bonus

        total = source_reliability + corroboration + completeness + integrity

        if total >= 80:
            grade = "Strong"
            allowed_next_action = "Proceed with formal dispute or chargeback filing"
        elif total >= 60:
            grade = "Moderate"
            allowed_next_action = "Submit preliminary grievance with available corroboration"
        elif total >= 35:
            grade = "Weak"
            allowed_next_action = "Gather additional evidence before filing dispute"
        else:
            grade = "Insufficient"
            allowed_next_action = "Upload mandatory bank statements and transaction proof"

        return ScoreBreakdown(
            source_reliability=source_reliability,
            corroboration=corroboration,
            completeness=completeness,
            integrity=integrity,
            total=total,
            grade=grade,
            allowed_next_action=allowed_next_action,
            improvements=improvements
        )
