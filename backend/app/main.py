"""FuturePenang FastAPI entry point."""

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import is_supabase_configured
from app.routers import auth as auth_router
from app.routers import announcements as announcements_router
from app.routers import feedback as feedback_router
from app.routers import business as business_router
from app.security import check_csrf

app = FastAPI(
    title="FuturePenang API",
    description="Backend REST API for FuturePenang (Penang LRT Mutiara Line Community Portal).",
    version="0.1.0",
    dependencies=[Depends(check_csrf)],  # CSRF check on every route
)

# 1. CORS: allow only our known frontend origins so HttpOnly cookies work safely
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "X-CSRF-Token"],
)


# 2. Security headers middleware 
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if settings.IS_PRODUCTION:
        response.headers["Strict-Transport-Security"] = (
            "max-age=31536000; includeSubDomains"
        )
    return response


# 3. Module routers registered one by one:
app.include_router(auth_router.router)  # Module 1: User Management, Sessions & Notifications
app.include_router(announcements_router.router)  # Module 2: Construction Info & Announcements
app.include_router(feedback_router.router)  # Module 3: Concern & Feedback Management
app.include_router(business_router.router)  # Module 4: Business Support & Access Requests


@app.get("/", tags=["System"])
def root():
    """Simple root endpoint confirming the API is running."""
    return {
        "app": "FuturePenang API",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/api/health", tags=["System"])
def health_check():
    """Health check endpoint used locally and by cloud hosting (Render)."""
    return {
        "status": "ok",
        "environment": settings.APP_ENV,
        "supabase_configured": is_supabase_configured(),
    }
