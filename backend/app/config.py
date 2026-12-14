"""Central configuration loaded from backend/.env."""

import os
from pathlib import Path
from dotenv import load_dotenv

# Load backend/.env if present
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

# hold all variables in the .env file in a Settings class for easy access and type safety
class Settings:
    APP_ENV: str = os.getenv("APP_ENV", "development").lower()
    IS_PRODUCTION: bool = APP_ENV == "production"

    # Explicit frontend origins required so browsers allow HttpOnly session cookies
    FRONTEND_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "FRONTEND_ORIGINS",
            "http://localhost:5500,http://127.0.0.1:5500,https://cmt322futurepenang.vercel.app",
        ).split(",")
        if origin.strip()
    ]

    # Supabase project settings
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "").strip()
    SUPABASE_SERVICE_ROLE_KEY: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()

    # Session timeout settings (used in Module 1)
    SESSION_IDLE_MINUTES: int = int(os.getenv("SESSION_IDLE_MINUTES", "30"))
    SESSION_MAX_HOURS: int = int(os.getenv("SESSION_MAX_HOURS", "12"))


settings = Settings()
