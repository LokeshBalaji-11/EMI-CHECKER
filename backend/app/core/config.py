from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "backend"
    app_version: str = "0.1.0"
    debug: bool = False
    max_request_size: int = 10 * 1024 * 1024  # 10 MB
    cors_origins: str = "*"
    rate_limit: str = "100/minute"
    ombudsman_deadline_days: int = 30
    acknowledgment_deadline_days: int = 3
    resolution_deadline_days: int = 21
    enable_live_search: bool = False
    sarvam_api_key: Optional[str] = None
    fallback_voice_provider: str = "mock"

    # Notification email settings
    notification_provider: Optional[str] = None
    notification_email_enabled: bool = False
    notification_email_to: Optional[str] = None

settings = Settings()
