from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # API Keys
    GEMINI_API_KEY: str = ""
    NVIDIA_API_KEY: str = ""
    SECRET_KEY: str = ""
    
    # Database Settings
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost/founderos"
    
    # App Settings
    APP_NAME: str = "FounderOS"
    APP_VERSION: str = "0.1.0"
    
    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
