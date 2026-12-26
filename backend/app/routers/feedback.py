"""Module 3: Concern reports, officer replies, internal remarks, and report photos/videos."""

from datetime import date, datetime, timezone
import secrets
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.config import settings
from app.database import get_supabase
from app.routers.auth import send_notification
from app.schemas.feedback import FeedbackIn, FeedbackStatusIn, RemarkIn, ResponseIn
from app.security import clean_text, get_current_user, require_role

router = APIRouter(prefix="/api/feedback", tags=["Module 3: Feedback"])

MAX_MEDIA_FILES = 3
MAX_MEDIA_BYTES = 25 * 1024 * 1024  # 25 MB
MEDIA_URL_SECONDS = 60 * 60  # links to photos/videos stop working after 1 hour
MEDIA_TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/quicktime": "mov",
}
VIDEO_EXTENSIONS = (".mp4", ".webm", ".mov")

# Reporters never receive internal remarks or officer names
REPORTER_COLUMNS = "*, feedback_responses(response_id, message, created_at)"
STAFF_COLUMNS = (
    "*, users(name), feedback_responses(response_id, message, created_at), "
    "internal_remarks(remark_id, content, created_at, project_officers(users(name)))"
)


# ---------- Simple helpers ----------
def _get_feedback(sb, feedback_id: UUID) -> dict:
    res = sb.table("feedback").select("*").eq("feedback_id", str(feedback_id)).limit(1).execute()
    if not res.data:
        raise HTTPException(404, "Report not found.")
    return res.data[0]


def _new_reference_no(sb) -> str:
    while True:
        ref = f"FP-CR-{date.today():%y}-{secrets.randbelow(900000) + 100000}"
        if not sb.table("feedback").select("feedback_id").eq("reference_no", ref).limit(1).execute().data:
            return ref


def _required_text(text: str, min_length: int, message: str) -> str:
    """Clean the text, then check it again because removing HTML tags can leave it empty."""
    cleaned = clean_text(text)
    if len(cleaned) < min_length:
        raise HTTPException(400, message)
    return cleaned


def _notify_officers(sb, feedback: dict) -> None:
    officers = (
        sb.table("users")
        .select("user_id")
        .eq("role", "PROJECT_OFFICER")
        .eq("account_status", "APPROVED")
        .execute()
        .data
        or []
    )
    category = feedback["category"].replace("_", " ").capitalize()
    rows = [
        {
            "user_id": o["user_id"],
            "noti_description": f"New concern report {feedback['reference_no']} ({category}).",
            "link": "#/concerns",
            "is_read": False,
        }
        for o in officers
    ]
    if rows:
        sb.table("notifications").insert(rows).execute()


def _attach_media_links(sb, reports: list[dict]) -> None:
    """Replace the stored file paths (`media_urls`) with temporary signed links (`media`)."""
    paths = [p for r in reports for p in r["media_urls"]]
    links = {}
    if paths:
        try:
            signed = sb.storage.from_(settings.FEEDBACK_BUCKET).create_signed_urls(paths, MEDIA_URL_SECONDS)
            links = {s["path"]: s["signedURL"] for s in signed if s.get("signedURL")}
        except Exception:
            pass  # still show the reports when Storage is unavailable
    for r in reports:
        r["media"] = [
            {"url": links[p], "is_video": p.endswith(VIDEO_EXTENSIONS)}
            for p in r.pop("media_urls")
            if p in links
        ]


# ---------- Reports ----------
@router.get("")
def list_feedback(
    area: str | None = None,
    category: str | None = None,
    status: str | None = None,
    user: dict = Depends(get_current_user),
):
    """Officers and admins get every report; everyone else gets only their own."""
    sb = get_supabase()
    is_staff = user["role"] in ("PROJECT_OFFICER", "AUTHORITY_ADMIN")

    query = sb.table("feedback").select(STAFF_COLUMNS if is_staff else REPORTER_COLUMNS)
    if not is_staff:
        query = query.eq("user_id", user["user_id"])
    if area:
        query = query.eq("area", area.lower())
    if category:
        query = query.eq("category", category.upper())
    if status:
        query = query.eq("status", status.upper())

    rows = query.order("submitted_at", desc=True).execute().data or []
    for r in rows:
        r["feedback_responses"].sort(key=lambda x: x["created_at"])
        if is_staff:
            r["reporter_name"] = r.pop("users")["name"]
            r["internal_remarks"].sort(key=lambda x: x["created_at"])
            for remark in r["internal_remarks"]:
                remark["officer_name"] = remark.pop("project_officers")["users"]["name"]
    _attach_media_links(sb, rows)
    return {"feedback": rows, "total": len(rows)}


@router.post("", status_code=201)
def submit_feedback(
    data: FeedbackIn,
    user: dict = Depends(require_role("COMMUNITY_USER", "BUSINESS_OWNER")),
):
    """Submit a report and notify the project officers. Photos are uploaded afterwards, one by one."""
    if data.incident_time > datetime.now(timezone.utc):
        raise HTTPException(400, "The date and time cannot be in the future.")
    if (data.latitude is None) != (data.longitude is None):
        raise HTTPException(400, "Provide both latitude and longitude, or neither.")
    description = _required_text(data.description, 10, "Describe the problem in at least 10 characters.")
    location = _required_text(data.location_description, 2, "Enter the location.")

    sb = get_supabase()
    row = sb.table("feedback").insert({
        "reference_no": _new_reference_no(sb),
        "user_id": user["user_id"],
        "category": data.category,
        "area": clean_text(data.area).lower(),
        "nearest_station": clean_text(data.nearest_station).lower(),
        "location_description": location,
        "latitude": data.latitude,
        "longitude": data.longitude,
        "description": description,
        "incident_time": data.incident_time.isoformat(),
    }).execute().data[0]
    _notify_officers(sb, row)
    return {"message": f"Report {row['reference_no']} sent.", "feedback": row}


@router.post("/{feedback_id}/media", status_code=201)
def upload_media(
    feedback_id: UUID,
    file: UploadFile = File(...),
    user: dict = Depends(require_role("COMMUNITY_USER", "BUSINESS_OWNER")),
):
    """Add one photo or video to the user's own report (up to 3 files, 25 MB each)."""
    sb = get_supabase()
    feedback = _get_feedback(sb, feedback_id)
    if feedback["user_id"] != user["user_id"]:
        raise HTTPException(404, "Report not found.")
    if len(feedback["media_urls"]) >= MAX_MEDIA_FILES:
        raise HTTPException(400, f"A report can have up to {MAX_MEDIA_FILES} files.")

    extension = MEDIA_TYPES.get(file.content_type or "")
    if not extension:
        raise HTTPException(400, "Only JPG, PNG, WebP, GIF, MP4, WebM and MOV files are allowed.")
    content = file.file.read(MAX_MEDIA_BYTES + 1)
    if len(content) == 0 or len(content) > MAX_MEDIA_BYTES:
        raise HTTPException(400, "File must be non-empty and 25 MB or smaller.")

    path = f"feedback/{feedback_id}/{secrets.token_urlsafe(16)}.{extension}"
    try:
        sb.storage.from_(settings.FEEDBACK_BUCKET).upload(
            path, content, file_options={"content-type": file.content_type}
        )
    except Exception as e:
        raise HTTPException(500, "Upload failed. Please try again.") from e

    sb.table("feedback").update({"media_urls": feedback["media_urls"] + [path]}).eq("feedback_id", str(feedback_id)).execute()
    return {"message": "File added."}


# ---------- Officer actions ----------
@router.patch("/{feedback_id}/status")
def update_status(
    feedback_id: UUID,
    data: FeedbackStatusIn,
    _officer: dict = Depends(require_role("PROJECT_OFFICER")),
):
    """Change the status and tell the reporter."""
    sb = get_supabase()
    feedback = _get_feedback(sb, feedback_id)
    if feedback["status"] != data.status:
        sb.table("feedback").update({"status": data.status}).eq("feedback_id", str(feedback_id)).execute()
        label = "Under review" if data.status == "UNDER_REVIEW" else "Closed"
        send_notification(feedback["user_id"], f"Your report {feedback['reference_no']} is now: {label}.", "#/tickets")
    return {"message": "Status updated.", "status": data.status}


@router.post("/{feedback_id}/responses", status_code=201)
def add_response(
    feedback_id: UUID,
    data: ResponseIn,
    officer: dict = Depends(require_role("PROJECT_OFFICER")),
):
    """Reply to the reporter. The first reply also moves a new report to UNDER_REVIEW."""
    message = _required_text(data.message, 1, "Type a reply before sending.")
    sb = get_supabase()
    feedback = _get_feedback(sb, feedback_id)
    row = sb.table("feedback_responses").insert({
        "feedback_id": str(feedback_id),
        "user_id": officer["user_id"],
        "message": message,
    }).execute().data[0]
    if feedback["status"] == "RECEIVED":
        sb.table("feedback").update({"status": "UNDER_REVIEW"}).eq("feedback_id", str(feedback_id)).execute()
    send_notification(feedback["user_id"], f"Your report {feedback['reference_no']} has a new reply.", "#/tickets")
    return {"message": "Reply sent.", "response": row}


@router.post("/{feedback_id}/remarks", status_code=201)
def add_remark(
    feedback_id: UUID,
    data: RemarkIn,
    officer: dict = Depends(require_role("PROJECT_OFFICER")),
):
    """Add a staff-only remark. The reporter is not told and cannot see it."""
    content = _required_text(data.content, 1, "Type a remark before adding it.")
    sb = get_supabase()
    _get_feedback(sb, feedback_id)
    row = sb.table("internal_remarks").insert({
        "feedback_id": str(feedback_id),
        "user_id": officer["user_id"],
        "content": content,
    }).execute().data[0]
    return {"message": "Internal remark added.", "remark": row}
