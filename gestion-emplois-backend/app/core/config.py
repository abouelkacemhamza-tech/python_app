from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # PostgreSQL URL of the MAIN database (users + PDF metadata).
    # Each user gets their own database (emploi_u<id>) holding the timetablegen schema.
    DATABASE_URL: str
    SECRET_KEY: str
    DEBUG: bool = True
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 2880

    MAIL_USERNAME: Optional[str] = None
    MAIL_PASSWORD: Optional[str] = None
    MAIL_FROM: Optional[str] = None
    MAIL_PORT: int = 587
    MAIL_SERVER: str = "smtp.gmail.com"
    MAIL_STARTTLS: bool = True
    MAIL_SSL_TLS: bool = False

    class Config:
        env_file = ".env"
        extra = "ignore"

        @classmethod
        def parse_env_var(cls, name, value):
            if name in {"MAIL_STARTTLS", "MAIL_SSL_TLS"}:
                return value.lower() in {"1", "true", "yes"}
            return value


settings = Settings()