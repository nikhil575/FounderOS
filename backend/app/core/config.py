from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # API Keys
    GEMINI_API_KEY: str = ""
    NVIDIA_API_KEY: str = ""

    # Security-sensitive values: no hardcoded fallback. Missing any of these
    # fails application startup immediately (pydantic-settings validation error).
    SECRET_KEY: str

    # Single service account used by the frontend MVP (no per-user login yet).
    # Credentials live only here (backend env) - never sent to the browser.
    SERVICE_ACCOUNT_EMAIL: str
    SERVICE_ACCOUNT_PASSWORD: str

    # Database Settings
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost/founderos"

    # App Settings
    APP_NAME: str = "FounderOS"
    APP_VERSION: str = "0.1.0"

    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()