"""Supabase database client helper."""

from functools import lru_cache
from supabase import Client, create_client

from app.config import settings


def is_supabase_configured() -> bool:
    """Return True when real Supabase credentials have been set in .env."""
    url = settings.SUPABASE_URL
    key = settings.SUPABASE_SERVICE_ROLE_KEY
    return bool(
        url
        and key
        and "your-project-ref" not in url
        and "your-service-role-key" not in key
    )


def new_supabase_client() -> Client:
    """Create a fresh client for auth calls so verify_otp() never alters get_supabase()."""
    if not is_supabase_configured():
        raise RuntimeError(
            "Supabase is not configured yet. Copy backend/.env.example to backend/.env "
            "and fill in SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
        )
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)


@lru_cache(maxsize=1)
def get_supabase() -> Client:
    """Create and reuse a single Supabase client across requests."""
    return new_supabase_client()
