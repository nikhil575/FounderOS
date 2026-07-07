from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # API Keys
    GEMINI_API_KEY: str = ""
    NVIDIA_API_KEY: str = ""

    # Model used by the Execution Engine (Phase 6). Prompt templates may
    # override per execution type via model_preference; this is the default.
    # Override per environment (env var / .env.local) without code changes.
    GEMINI_EXECUTION_MODEL: str = "gemini-2.5-pro"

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
        # .env.local (gitignored + gcloudignored) layers local-dev overrides on
        # top of .env; later files win. Real environment variables — how Cloud
        # Run is configured — always take precedence over both, so production
        # behavior cannot be affected by either file.
        env_file = (".env", ".env.local")
        case_sensitive = True

settings = Settings()