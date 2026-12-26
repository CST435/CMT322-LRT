"""Module 4: Business directory, premises updates, and access requests."""

from datetime import date, datetime, time, timedelta, timezone
import secrets
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.config import settings
from app.database import get_supabase
from app.routers.announcements import _storage_path_from_url
from app.routers.auth import notify_officers, send_notification
from app.schemas.business import AccessRequestIn, BusinessIn, ReviewIn
from app.security import clean_text, get_optional_user, require_role, required_text

router = APIRouter(prefix="/api", tags=["Module 4: Businesses & Access Requests"])

PENANG_TIME = timezone(timedelta(hours=8))
MAX_PHOTO_BYTES = 10 * 1024 * 1024  # 10 MB
PHOTO_TYPES = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif"}

REQUEST_COLUMNS = "*, businesses!inner(name, address, area, owner_id, users(name))"


# ---------- Simple helpers ----------
def _get_own_business(sb, business_id: UUID, user: dict) -> dict:
    res = (
        sb.table("businesses")
        .select("*")
        .eq("business_id", str(business_id))
        .eq("owner_id", user["user_id"])
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(404, "Premises not found.")
    return res.data[0]


def _public_business(row: dict, user: dict | None) -> dict:
    """Hide who owns the business. `is_mine` tells the page whether to show the edit buttons."""
    item = {k: v for k, v in row.items() if k not in ("owner_id", "users")}
    item["is_mine"] = bool(user and row["owner_id"] == user["user_id"])
    return item


def _clean_business(data: BusinessIn) -> dict:
    return {
        "name": required_text(data.name, 2, "Enter the business name."),
        "category": required_text(data.category, 2, "Enter the type of business."),
        "address": required_text(data.address, 5, "Enter the full address."),
        "area": clean_text(data.area).lower(),
        "nearest_station": clean_text(data.nearest_station).lower(),
        "latitude": data.latitude,
        "longitude": data.longitude,
        "operating_status": data.operating_status,
        "status_message": required_text(data.status_message, 1, "Enter a short message for customers."),
        "access_route_info": clean_text(data.access_route_info),
        "parking_info": clean_text(data.parking_info),
        "contact_number": clean_text(data.contact_number),
        "opening_hours": clean_text(data.opening_hours),
    }


def _format_time(t: time) -> str:
    return f"{t.hour % 12 or 12}:{t.minute:02d} {'am' if t.hour < 12 else 'pm'}"


def _new_reference_no(sb) -> str:
    while True:
        ref = f"FP-AR-{date.today():%y}-{secrets.randbelow(900000) + 100000}"
        if not sb.table("access_requests").select("request_id").eq("reference_no", ref).limit(1).execute().data:
            return ref


# ---------- Businesses ----------
@router.get("/businesses")
def list_businesses(
    area: str | None = None,
    status: str | None = None,
    user: dict | None = Depends(get_optional_user),
):
    """Public directory. Lists premises of approved owners once the address is filled in.
    Owners also get their own premises that are not listed yet."""
    sb = get_supabase()

    def fetch(query) -> list[dict]:
        if area:
            query = query.eq("area", area.lower())
        if status:
            query = query.eq("operating_status", status.upper())
        return query.order("name").execute().data or []

    rows = fetch(
        sb.table("businesses")
        .select("*, users!inner(account_status)")
        .eq("users.account_status", "APPROVED")
        .neq("address", "")
    )
    if user and user["role"] == "BUSINESS_OWNER":
        listed = {r["business_id"] for r in rows}
        own = fetch(sb.table("businesses").select("*").eq("owner_id", user["user_id"]))
        rows += [r for r in own if r["business_id"] not in listed]

    return {"businesses": [_public_business(r, user) for r in rows], "total": len(rows)}


@router.post("/businesses", status_code=201)
def create_business(data: BusinessIn, owner: dict = Depends(require_role("BUSINESS_OWNER"))):
    """Add another premises for the logged-in business owner."""
    row_data = _clean_business(data) | {"owner_id": owner["user_id"]}
    row = get_supabase().table("businesses").insert(row_data).execute().data[0]
    return {"message": f"{row['name']} added.", "business": _public_business(row, owner)}


@router.put("/businesses/{business_id}")
def update_business(
    business_id: UUID,
    data: BusinessIn,
    owner: dict = Depends(require_role("BUSINESS_OWNER")),
):
    """Update the owner's own premises: details, status, access route and parking."""
    updates = _clean_business(data) | {"updated_at": datetime.now(timezone.utc).isoformat()}
    sb = get_supabase()
    _get_own_business(sb, business_id, owner)
    row = sb.table("businesses").update(updates).eq("business_id", str(business_id)).execute().data[0]
    return {"message": f"{row['name']} updated.", "business": _public_business(row, owner)}


@router.post("/businesses/{business_id}/photo", status_code=201)
def upload_photo(
    business_id: UUID,
    file: UploadFile = File(...),
    owner: dict = Depends(require_role("BUSINESS_OWNER")),
):
    """Set or replace the shop photo. It is public, like the rest of the directory page."""
    sb = get_supabase()
    business = _get_own_business(sb, business_id, owner)

    extension = PHOTO_TYPES.get(file.content_type or "")
    if not extension:
        raise HTTPException(400, "Only JPG, PNG, WebP and GIF photos are allowed.")
    content = file.file.read(MAX_PHOTO_BYTES + 1)
    if len(content) == 0 or len(content) > MAX_PHOTO_BYTES:
        raise HTTPException(400, "Photo must be non-empty and 10 MB or smaller.")

    bucket = sb.storage.from_(settings.STORAGE_BUCKET)
    path = f"businesses/{business_id}/{secrets.token_hex(8)}.{extension}"
    try:
        bucket.upload(path, content, file_options={"content-type": file.content_type})
        photo_url = bucket.get_public_url(path)
    except Exception as e:
        raise HTTPException(500, "Upload failed. Please try again.") from e
    sb.table("businesses").update({"photo_url": photo_url}).eq("business_id", str(business_id)).execute()

    old_path = _storage_path_from_url(business["photo_url"])
    if old_path:
        try:
            bucket.remove([old_path])
        except Exception:
            pass  # the new photo is already saved; a leftover file does no harm
    return {"message": "Photo saved.", "photo_url": photo_url}


# ---------- Access requests ----------
@router.get("/access-requests")
def list_access_requests(
    status: str | None = None,
    user: dict = Depends(require_role("BUSINESS_OWNER", "PROJECT_OFFICER", "AUTHORITY_ADMIN")),
):
    """Officers and admins get every request; business owners get only their own."""
    query = get_supabase().table("access_requests").select(REQUEST_COLUMNS)
    if user["role"] == "BUSINESS_OWNER":
        query = query.eq("businesses.owner_id", user["user_id"])
    if status:
        query = query.eq("status", status.upper())

    rows = query.order("submitted_at", desc=True).execute().data or []
    for r in rows:
        business = r.pop("businesses")
        r["business_name"] = business["name"]
        r["business_address"] = business["address"]
        r["business_area"] = business["area"]
        r["owner_name"] = business["users"]["name"]
    return {"access_requests": rows, "total": len(rows)}


@router.post("/access-requests", status_code=201)
def create_access_request(
    data: AccessRequestIn,
    owner: dict = Depends(require_role("BUSINESS_OWNER")),
):
    """Ask for a delivery window, signage or a safe walkway, and notify the project officers."""
    if data.preferred_date < datetime.now(PENANG_TIME).date():
        raise HTTPException(400, "The date must be today or later.")
    if data.end_time <= data.start_time:
        raise HTTPException(400, "The end time must be after the start time.")
    description = required_text(data.description, 1, "Tell us the details of your request.")

    sb = get_supabase()
    business = _get_own_business(sb, data.business_id, owner)
    row = sb.table("access_requests").insert({
        "business_id": business["business_id"],
        "request_type": data.request_type,
        "description": description,
        "preferred_date": data.preferred_date.isoformat(),
        "preferred_time_slot": f"{_format_time(data.start_time)} to {_format_time(data.end_time)}",
        "reference_no": _new_reference_no(sb),
    }).execute().data[0]
    notify_officers(
        f"New access request {row['reference_no']} from {business['name']}.",
        f"#/access/{row['request_id']}",
    )
    return {"message": f"Request {row['reference_no']} sent.", "access_request": row}


@router.patch("/access-requests/{request_id}/review")
def review_access_request(
    request_id: UUID,
    data: ReviewIn,
    officer: dict = Depends(require_role("PROJECT_OFFICER")),
):
    """Approve or reject a pending request and tell the business owner."""
    remarks = clean_text(data.officer_remarks)
    if data.status == "REJECTED" and not remarks:
        raise HTTPException(400, "Enter remarks to reject. The business owner needs to know why.")

    sb = get_supabase()
    res = sb.table("access_requests").select("reference_no, businesses(owner_id)").eq("request_id", str(request_id)).limit(1).execute()
    if not res.data:
        raise HTTPException(404, "Request not found.")

    # Update only while still PENDING, so two officers cannot both decide the same request
    updated = sb.table("access_requests").update({
        "status": data.status,
        "officer_remarks": remarks,
        "reviewed_by": officer["user_id"],
        "reviewed_at": datetime.now(timezone.utc).isoformat(),
    }).eq("request_id", str(request_id)).eq("status", "PENDING").execute().data
    if not updated:
        raise HTTPException(409, "This request has already been reviewed.")

    ref = res.data[0]["reference_no"]
    send_notification(res.data[0]["businesses"]["owner_id"], f"Access request {ref} was {data.status.lower()}.", "#/access")
    return {"message": f"Request {ref} {data.status.lower()}.", "access_request": updated[0]}
