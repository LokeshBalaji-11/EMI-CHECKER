import logging
from typing import Any, Dict
from app.core.config import settings

logger = logging.getLogger(__name__)

class NotificationService:
    @staticmethod
    def send_notification(ticket_id: str, lender_name: str, payload: Dict[str, Any]) -> bool:
        if not settings.notification_email_enabled:
            return False
        
        provider = (settings.notification_provider or "mock").lower()
        recipient = settings.notification_email_to or "user@example.com"
        
        logger.info(f"Sending notification via {provider} to {recipient} for ticket {ticket_id} ({lender_name}): {payload}")
        
        if provider == "mock":
            # Mock notification dispatch success
            return True
        elif provider == "smtp":
            # SMTP dispatch implementation placeholder
            return True
        elif provider == "sendgrid":
            # SendGrid dispatch implementation placeholder
            return True
        
        return True
