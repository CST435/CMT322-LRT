"""Basic security helpers: bcrypt hashing, input sanitization, HttpOnly sessions, CSRF check, and RBAC."""

import re
import secrets
import time

import bcrypt
from fastapi import Depends, HTTPException, Request, Response
from pydantic import AfterValidator

from app.config import settings
from app.database import get_supabase

COOKIE_NAME = "fp_session"
SESSIONS: dict[str, dict] = {}      # {session_id: {"user_id": str, "last_active": float, "csrf": str}}
RESET_TOKENS: dict[str, dict] = {}  # {token: {"user_id": str, "expires": float}}


# 1. Password hashing (bcrypt with automatic random salt)
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())


# 2. Input sanitization (XSS defense). Schemas use it like this:
#    name: Annotated[str, safe_text(min_length=2, max_length=120, message="Enter your name.")]
SCRIPT = re.compile(r"<script.*?</script>", re.I | re.S)  # script and everything inside
HTML_TAG = re.compile(r"<+/?[a-z!][^>]*>?", re.I)  # any HTML tag, even if the last ">" is missing


def clean_text(text: str) -> str:
    """Remove scripts and HTML tags."""
    text = SCRIPT.sub("", text)
    text = HTML_TAG.sub("", text)
    return text.strip()


def safe_text(min_length: int = 0, max_length: int = 250, message: str = "Fill in this field."):
    """Make a checker that cleans the text, then checks its length."""
    def check(text: str) -> str:
        text = clean_text(text)
        if len(text) < min_length:
            raise HTTPException(400, message)
        if len(text) > max_length:
            raise HTTPException(400, f"Text is too long. The limit is {max_length} characters.")
        return text

    return AfterValidator(check)


# 3. Server-side session cookies (HttpOnly + Secure in production)
def _cookie_opts() -> dict:
    """ 
    (Browsers only delete a cookie if `delete_cookie` uses the same `path`, `secure`, and `samesite` as `set_cookie`.)

    Returns:
        dict: a small dictionary of cookie settings (`secure`, `samesite`, `path`); 
        so both `create_session()` and `delete_session()` use the **exact same cookie attributes**.
    """
    return {
        "secure": settings.IS_PRODUCTION,
        "samesite": "none" if settings.IS_PRODUCTION else "lax",
        "path": "/",
    }


def create_session(user_id: str, response: Response) -> str:
    """Start a session, set its cookie, and return its CSRF token for the JSON reply."""
    sid = secrets.token_urlsafe(32) # Generate a secure random session ID
    csrf = secrets.token_urlsafe(32)
    SESSIONS[sid] = {"user_id": user_id, "last_active": time.time(), "csrf": csrf}
    response.set_cookie(COOKIE_NAME, sid, httponly=True, **_cookie_opts())
    return csrf


def delete_session(request: Request, response: Response) -> None:
    """This function is for logout. Removes `sid` from `SESSIONS` and deletes the `fp_session` cookie from the browser.

    Args:
        request (Request): FastAPI request object containing cookies and headers.
        response (Response): response object to set the cookie deletion.
    """
    sid = request.cookies.get(COOKIE_NAME)
    if sid:
        SESSIONS.pop(sid, None) # Remove the session from the server-side store
    response.delete_cookie(COOKIE_NAME, **_cookie_opts())


def revoke_user_sessions(user_id: str) -> None:
    """Admin deactivate users account. Remove all active sessions for that user so they are logged out immediately.

    Args:
        user_id (str): The user_id of the user whose sessions are to be revoked.
    """
    for sid in [k for k, v in SESSIONS.items() if v["user_id"] == user_id]:
        SESSIONS.pop(sid, None)


# 4. CSRF protection (runs before every route, see main.py)
# Login and register have no token yet. Logout must work even from an old tab.
CSRF_TOKEN_EXEMPT = {"/api/auth/login", "/api/auth/register", "/api/auth/logout"}


def check_csrf(request: Request) -> None:
    """Stop other websites from using a logged-in user's cookie to change data."""
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return  # these only read data

    # Browsers always send Origin on requests from another website
    origin = request.headers.get("origin")
    if origin and origin not in settings.FRONTEND_ORIGINS:
        raise HTTPException(403, "Requests from this website are not allowed.")

    if request.url.path in CSRF_TOKEN_EXEMPT:
        return
    session = SESSIONS.get(request.cookies.get(COOKIE_NAME, ""))
    if not session:
        return  # no login to misuse; routes that need a login will return 401
    token = request.headers.get("x-csrf-token", "")
    if not secrets.compare_digest(token.encode(), session["csrf"].encode()):
        raise HTTPException(403, "Security check failed. Please refresh the page and try again.")


# 5. Authentication & RBAC dependencies
def get_current_user(request: Request) -> dict:
    """Get the current user based on the session.

    Args:
        request (Request): FastAPI request object containing cookies and headers.

    Raises:
        HTTPException: not authenticated
        HTTPException: session timed out
        HTTPException: account not found in Supabase
        HTTPException: account not active due to status (DEACTIVATED, REJECTED, or PENDING for PROJECT_OFFICER)

    Returns:
        dict: User dictionary containing user details from Supabase.
    """
    sid = request.cookies.get(COOKIE_NAME)
    session = SESSIONS.get(sid) if sid else None
    if not session:
        raise HTTPException(401, "Not authenticated. Please log in.")

    if time.time() - session["last_active"] > settings.SESSION_IDLE_MINUTES * 60:
        SESSIONS.pop(sid, None)
        raise HTTPException(401, "Session timed out due to inactivity. Please log in again.")

    res = get_supabase().table("users").select("*").eq("user_id", session["user_id"]).limit(1).execute()
    if not res.data:
        SESSIONS.pop(sid, None)
        raise HTTPException(401, "Account not found.")

    user = res.data[0]
    if user["account_status"] in ("DEACTIVATED", "REJECTED") or (
        user["role"] == "PROJECT_OFFICER" and user["account_status"] == "PENDING"
    ):
        SESSIONS.pop(sid, None)
        raise HTTPException(403, "Your account is not active.")

    session["last_active"] = time.time()
    return user


def get_optional_user(request: Request) -> dict | None:
    """This function returns None for guests & returns the user dict if they are logged in.
    This is needed for **public pages** (like Announcements or the Business Directory) 
    where guests can view public data, while logged-in Project Officers might also see drafts or extra details.

    Args:
        request (Request): FastAPI request object containing cookies and headers.

    Returns:
        dict | None: The user dictionary if the user is logged in, otherwise None.
    """
    try:
        return get_current_user(request)
    except HTTPException:
        return None


def require_role(*roles: str):
    def check(user: dict = Depends(get_current_user)) -> dict:
        if user["role"] not in roles or user["account_status"] != "APPROVED":
            raise HTTPException(403, "You do not have permission to access this resource.")
        return user

    return check
