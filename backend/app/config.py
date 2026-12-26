"""Central configuration loaded from backend/.env."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    APP_ENV: str = os.getenv("APP_ENV", "development").lower()
    IS_PRODUCTION: bool = APP_ENV == "production"

    FRONTEND_ORIGINS: list[str] = [
        o.strip()
        for o in os.getenv(
            "FRONTEND_ORIGINS",
            "http://localhost:5500,http://127.0.0.1:5500,https://cmt322futurepenang.vercel.app",
        ).split(",")
        if o.strip()
    ]

    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "").strip()
    SUPABASE_SERVICE_ROLE_KEY: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    STORAGE_BUCKET: str = os.getenv("STORAGE_BUCKET", "uploads").strip()
    # Report photos can use a separate private bucket; defaults to the main one
    FEEDBACK_BUCKET: str = os.getenv("FEEDBACK_BUCKET", "").strip() or STORAGE_BUCKET
    SESSION_IDLE_MINUTES: int = int(os.getenv("SESSION_IDLE_MINUTES", "30"))
    VALID_STAFF_IDS: set[str] = {
        s.strip().upper()
        for s in os.getenv("VALID_STAFF_IDS", "PO-0412,PO-0417,PO-0398,PO-0420").split(",")
        if s.strip()
    }


settings = Settings()
