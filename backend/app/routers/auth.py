"""Module 1: User management, login/logout sessions, notifications, and admin actions."""

from fastapi import APIRouter, Depends, HTTPException, Request, Response

from app.config import settings
from app.database import get_supabase, new_supabase_client
from app.schemas.auth import (
    ForgotPasswordIn,
    LoginIn,
    ProfileIn,
    ReasonIn,
    RegisterIn,
    ResetPasswordIn,
)
from app.security import (
    COOKIE_NAME,
    SESSIONS,
    create_session,
    delete_session,
    get_current_user,
    hash_password,
    require_role,
    revoke_user_sessions,
    verify_password,
)

router = APIRouter(prefix="/api", tags=["Module 1: Users & Sessions"])


# Shared helpers (reused by Modules 2-4)
def public_user(user: dict) -> dict:
    return {k: v for k, v in user.items() if k != "password"}


def send_notification(
    user_id: str,
    description: str,
    link: str = "#/",
    announcement_id: str | None = None,
) -> None:
    get_supabase().table("notifications").insert({
        "user_id": user_id,
        "announcement_id": announcement_id,
        "noti_description": description,
        "link": link,
        "is_read": False,
    }).execute()


def notify_officers(description: str, link: str) -> None:
    """Send the same notification to every approved project officer."""
    sb = get_supabase()
    officers = sb.table("users").select("user_id").eq("role", "PROJECT_OFFICER").eq("account_status", "APPROVED").execute().data or []
    rows = [
        {"user_id": o["user_id"], "noti_description": description, "link": link, "is_read": False}
        for o in officers
    ]
    if rows:
        sb.table("notifications").insert(rows).execute()


# ---------- Auth & Session Management ----------
@router.post("/auth/register", status_code=201)
def register(data: RegisterIn, response: Response):
    sb = get_supabase()
    email = data.email.lower()
    name = data.name
    phone = data.phone_number
    premises = data.premises_name
    officer_id = (data.officer_id or "").upper()

    if data.role == "BUSINESS_OWNER" and not premises:
        raise HTTPException(400, "Business owners must provide a premises name.")
    if data.role == "PROJECT_OFFICER" and not officer_id:
        raise HTTPException(400, "Project officers must provide an Officer ID.")
    if sb.table("users").select("user_id").eq("email", email).limit(1).execute().data:
        raise HTTPException(409, "Email address is already registered.")
    if data.role == "PROJECT_OFFICER" and sb.table("project_officers").select("officer_id").eq("officer_id", officer_id).limit(1).execute().data:
        raise HTTPException(409, "Officer ID is already registered.")

    auth_sb = new_supabase_client()
    try:
        auth_user = auth_sb.auth.admin.create_user({
            "email": email,
            "password": data.password,
            "email_confirm": True,
        }).user
    except Exception as e:
        raise HTTPException(400, f"Could not register account in Supabase Auth: {e}")

    status = "APPROVED" if data.role == "COMMUNITY_USER" else "PENDING"
    try:
        user = sb.table("users").insert({
            "user_id": auth_user.id,
            "name": name,
            "email": email,
            "password": hash_password(data.password),
            "phone_number": phone,
            "role": data.role,
            "account_status": status,
        }).execute().data[0]
    except Exception:
        auth_sb.auth.admin.delete_user(auth_user.id)
        raise

    if data.role == "PROJECT_OFFICER":
        sb.table("project_officers").insert({"user_id": user["user_id"], "officer_id": officer_id}).execute()
    elif data.role == "BUSINESS_OWNER":
        sb.table("businesses").insert({"owner_id": user["user_id"], "name": premises, "contact_number": phone}).execute()
        send_notification(user["user_id"], "Registration received. Waiting for admin approval.", "#/account-status")

    result = {"message": "Registration successful." if status == "APPROVED" else "Submitted for admin approval.", "user": public_user(user)}
    if data.role in ("COMMUNITY_USER", "BUSINESS_OWNER"):
        result["csrf_token"] = create_session(user["user_id"], response)
    return result


@router.post("/auth/login")
def login(data: LoginIn, response: Response):
    res = get_supabase().table("users").select("*").eq("email", data.email.lower()).limit(1).execute()
    if not res.data or not verify_password(data.password, res.data[0]["password"]):
        raise HTTPException(401, "Invalid email or password.")

    user = res.data[0]
    if user["account_status"] in ("DEACTIVATED", "REJECTED"):
        raise HTTPException(403, f"Your account is {user['account_status'].lower()}.")
    if user["role"] == "PROJECT_OFFICER" and user["account_status"] == "PENDING":
        raise HTTPException(403, "Your Project Officer account is waiting for approval.")

    csrf_token = create_session(user["user_id"], response)
    return {"message": "Logged in.", "user": public_user(user), "csrf_token": csrf_token}


@router.post("/auth/logout")
def logout(request: Request, response: Response):
    delete_session(request, response)
    return {"message": "You have logged out."}


@router.get("/auth/me")
def get_me(request: Request, user: dict = Depends(get_current_user)):
    """Return the user and the CSRF token, which the page loses when it is refreshed."""
    session = SESSIONS.get(request.cookies.get(COOKIE_NAME, ""), {})
    return {"user": public_user(user), "csrf_token": session.get("csrf", "")}


@router.post("/auth/forgot-password")
def forgot_password(data: ForgotPasswordIn):
    email = data.email.lower()
    res = get_supabase().table("users").select("user_id").eq("email", email).limit(1).execute()
    if res.data:
        try:
            new_supabase_client().auth.reset_password_for_email(email)
        except Exception as e:
            raise HTTPException(502, f"Could not send reset email: {e}")
    return {"message": f"If an account exists for {email}, an 8-digit reset code has been sent to your email."}


@router.post("/auth/reset-password")
def reset_password(data: ResetPasswordIn):
    email = data.email.lower()
    auth_sb = new_supabase_client()
    try:
        verify_res = auth_sb.auth.verify_otp({
            "email": email,
            "token": data.token.strip(),
            "type": "recovery",
        })
    except Exception:
        raise HTTPException(400, "Invalid or expired reset code.")

    auth_sb.auth.admin.update_user_by_id(verify_res.user.id, {"password": data.new_password})
    res = get_supabase().table("users").update({"password": hash_password(data.new_password)}).eq("email", email).execute()
    if res.data:
        revoke_user_sessions(res.data[0]["user_id"])
    return {"message": "Password reset. Please log in again."}


# ---------- Profile & Notifications ----------
@router.put("/users/me")
def update_profile(data: ProfileIn, user: dict = Depends(get_current_user)):
    sb = get_supabase()
    updates = {}
    if data.name is not None:
        updates["name"] = data.name
    if data.phone_number is not None:
        updates["phone_number"] = data.phone_number
    if data.email is not None and data.email.lower() != user["email"]:
        email = data.email.lower()
        if sb.table("users").select("user_id").eq("email", email).neq("user_id", user["user_id"]).limit(1).execute().data:
            raise HTTPException(409, "That email address is already in use.")
        updates["email"] = email

    if updates:
        user = sb.table("users").update(updates).eq("user_id", user["user_id"]).execute().data[0]
        if "email" in updates:
            try:
                new_supabase_client().auth.admin.update_user_by_id(
                    user["user_id"], {"email": updates["email"], "email_confirm": True}
                )
            except Exception:
                pass
    return {"message": "Profile updated.", "user": public_user(user)}


@router.get("/notifications")
def list_notifications(user: dict = Depends(get_current_user)):
    items = get_supabase().table("notifications").select("*").eq("user_id", user["user_id"]).order("created_at", desc=True).limit(50).execute().data or []
    return {"notifications": items, "unread_count": sum(1 for n in items if not n["is_read"])}


@router.patch("/notifications/{noti_id}/read")
def mark_read(noti_id: str, user: dict = Depends(get_current_user)):
    res = get_supabase().table("notifications").update({"is_read": True}).eq("noti_id", noti_id).eq("user_id", user["user_id"]).execute()
    if not res.data:
        raise HTTPException(404, "Notification not found.")
    return {"notification": res.data[0]}


@router.post("/notifications/read-all")
def mark_all_read(user: dict = Depends(get_current_user)):
    get_supabase().table("notifications").update({"is_read": True}).eq("user_id", user["user_id"]).eq("is_read", False).execute()
    return {"message": "All notifications marked as read."}


# ---------- Authority Admin ----------
@router.get("/admin/pending-accounts")
def list_pending_accounts(_admin: dict = Depends(require_role("AUTHORITY_ADMIN"))):
    sb = get_supabase()
    users = sb.table("users").select("*").eq("account_status", "PENDING").in_("role", ["BUSINESS_OWNER", "PROJECT_OFFICER"]).execute().data or []
    officers = {r["user_id"]: r["officer_id"] for r in (sb.table("project_officers").select("user_id, officer_id").execute().data or [])}
    businesses = {r["owner_id"]: r["name"] for r in (sb.table("businesses").select("owner_id, name").execute().data or [])}

    accounts = []
    for u in users:
        item = public_user(u)
        if u["role"] == "PROJECT_OFFICER":
            oid = officers.get(u["user_id"], "")
            item["officer_id"] = oid
            item["officer_id_verified"] = oid.upper() in settings.VALID_STAFF_IDS
        else:
            item["premises_name"] = businesses.get(u["user_id"])
        accounts.append(item)
    return {"accounts": accounts}


@router.post("/admin/pending-accounts/{user_id}/approve")
def approve_account(user_id: str, _admin: dict = Depends(require_role("AUTHORITY_ADMIN"))):
    sb = get_supabase()
    res = sb.table("users").update({"account_status": "APPROVED"}).eq("user_id", user_id).eq("account_status", "PENDING").execute()
    if not res.data:
        raise HTTPException(404, "Pending account not found.")
    user = res.data[0]
    send_notification(user_id, "Your account has been approved.", "#/premises" if user["role"] == "BUSINESS_OWNER" else "#/dashboard")
    return {"message": f"{user['name']} approved.", "user": public_user(user)}


@router.post("/admin/pending-accounts/{user_id}/reject")
def reject_account(user_id: str, data: ReasonIn, _admin: dict = Depends(require_role("AUTHORITY_ADMIN"))):
    res = get_supabase().table("users").update({"account_status": "REJECTED"}).eq("user_id", user_id).eq("account_status", "PENDING").execute()
    if not res.data:
        raise HTTPException(404, "Pending account not found.")
    send_notification(user_id, f"Account rejected: {data.reason}", "#/account-status")
    revoke_user_sessions(user_id)
    return {"message": f"{res.data[0]['name']} rejected.", "user": public_user(res.data[0])}


@router.get("/admin/users")
def list_users(role: str | None = None, status: str | None = None, _admin: dict = Depends(require_role("AUTHORITY_ADMIN"))):
    query = get_supabase().table("users").select("*").in_("account_status", ["APPROVED", "DEACTIVATED"])
    if role:
        query = query.eq("role", role)
    if status:
        query = query.eq("account_status", status)
    users = [public_user(u) for u in (query.execute().data or [])]
    return {"users": users, "total": len(users)}


@router.patch("/admin/users/{user_id}/deactivate")
def deactivate_user(user_id: str, data: ReasonIn, admin: dict = Depends(require_role("AUTHORITY_ADMIN"))):
    if user_id == admin["user_id"]:
        raise HTTPException(400, "You cannot deactivate your own account.")
    res = get_supabase().table("users").update({"account_status": "DEACTIVATED"}).eq("user_id", user_id).execute()
    if not res.data:
        raise HTTPException(404, "User not found.")
    send_notification(user_id, f"Account deactivated: {data.reason}", "#/")
    revoke_user_sessions(user_id)
    return {"message": f"{res.data[0]['name']} deactivated.", "user": public_user(res.data[0])}


@router.patch("/admin/users/{user_id}/reactivate")
def reactivate_user(user_id: str, _admin: dict = Depends(require_role("AUTHORITY_ADMIN"))):
    res = get_supabase().table("users").update({"account_status": "APPROVED"}).eq("user_id", user_id).execute()
    if not res.data:
        raise HTTPException(404, "User not found.")
    return {"message": f"{res.data[0]['name']} reactivated.", "user": public_user(res.data[0])}
