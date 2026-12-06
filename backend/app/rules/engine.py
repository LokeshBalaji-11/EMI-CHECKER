from app.models.verification import VerifyRequest, VerifyResponse
from app.services.verification import VerificationEngine

class RulesEngine:
    @staticmethod
    def verify(req: VerifyRequest) -> VerifyResponse:
        return VerificationEngine.verify(req)
