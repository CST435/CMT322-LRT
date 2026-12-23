"""Module 2: Construction announcements, auto-outdated status, and file attachments."""

from datetime import date, datetime, timezone
from pathlib import Path
import secrets

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.config import settings
from app.database import get_supabase
from app.routers.auth import send_notification
from app.schemas.announcements import AnnouncementIn
from app.security import clean_text, get_optional_user, require_role

router = APIRouter(prefix="/api/announcements", tags=["Module 2: Announcements"])

MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB


# ---------- Simple helpers ----------
def _sync_outdated(sb) -> None:
    sb.table("announcements").update({"status": "OUTDATED"}).eq("status", "PUBLISHED").lt(
        "end_date", date.today().isoformat()
    ).execute()


def _clean_data(data: AnnouncementIn) -> dict:
    if data.end_date < data.start_date:
        raise HTTPException(400, "End date must be on or after start date.")
    return {
        "title": clean_text(data.title),
        "type": data.type,
        "area": clean_text(data.area).lower(),
        "nearest_station": clean_text(data.nearest_station).lower(),
        "location": clean_text(data.location),
        "latitude": data.latitude,
        "longitude": data.longitude,
        "start_date": data.start_date.isoformat(),
        "end_date": data.end_date.isoformat(),
        "working_hours": clean_text(data.working_hours),
        "summary": clean_text(data.summary),
        "description": clean_text(data.description),
        "alternative_route": clean_text(data.alternative_route),
        "status": data.status,
    }


def _notify_public(sb, announcement: dict) -> None:
    users = (
        sb.table("users")
        .select("user_id")
        .in_("role", ["COMMUNITY_USER", "BUSINESS_OWNER"])
        .eq("account_status", "APPROVED")
        .execute()
        .data
        or []
    )
    rows = [
        {
            "user_id": u["user_id"],
            "announcement_id": announcement["announcement_id"],
            "noti_description": f"New notice: {announcement['title']}",
            "link": f"#/notice/{announcement['announcement_id']}",
            "is_read": False,
        }
        for u in users
    ]
    if rows:
        sb.table("notifications").insert(rows).execute()


def _format_size(size_bytes: int) -> str:
    if size_bytes >= 1_000_000:
        return f"{size_bytes / 1_000_000:.1f} MB"
    return f"{max(1, round(size_bytes / 1000))} KB"


def _storage_path_from_url(file_url: str) -> str | None:
    marker = f"/object/public/{settings.STORAGE_BUCKET}/"
    if marker not in file_url:
        return None
    return file_url.split(marker, 1)[1].split("?", 1)[0]


def _is_officer(user: dict | None) -> bool:
    return bool(user and user["role"] == "PROJECT_OFFICER" and user["account_status"] == "APPROVED")


# ---------- Announcements ----------
@router.get("")
def list_announcements(
    area: str | None = None,
    type: str | None = None,
    status: str | None = None,
    user: dict | None = Depends(get_optional_user),
):
    """public list with optional filters; auto-marks eexpired notices as OUTDATED; 
       hides DRAFT rows from everyone except approved PROJECT_OFFICER

    Returns:
        dict: list of announcements and total count
    """
    sb = get_supabase()
    _sync_outdated(sb)

    query = sb.table("announcements").select("*")
    if not _is_officer(user):
        query = query.neq("status", "DRAFT")
    if area:
        query = query.eq("area", area.lower())
    if type:
        query = query.eq("type", type.upper())
    if status:
        query = query.eq("status", status.upper())

    rows = query.order("updated_at", desc=True).execute().data or []
    return {"announcements": rows, "total": len(rows)}


@router.get("/{announcement_id}")
def get_announcement(
    announcement_id: str,
    user: dict | None = Depends(get_optional_user),
):
    """Retreive the public announcemnet details and its attachments

    Raises:
        HTTPException: not found if the announcement does not exist
        HTTPException: not found if the announcement is DRAFT and the user is not an approved PROJECT_OFFICER

    Returns:
        dict: announcement details and its attachments
    """
    sb = get_supabase()
    _sync_outdated(sb)

    res = sb.table("announcements").select("*").eq("announcement_id", announcement_id).limit(1).execute()
    if not res.data:
        raise HTTPException(404, "Announcement not found.")
    ann = res.data[0]
    if ann["status"] == "DRAFT" and not _is_officer(user):
        raise HTTPException(404, "Announcement not found.")

    atts = sb.table("attachments").select("*").eq("announcement_id", announcement_id).execute().data or []
    return {"announcement": ann, "attachments": atts}


@router.post("", status_code=201)
def create_announcement(
    data: AnnouncementIn,
    officer: dict = Depends(require_role("PROJECT_OFFICER")),
):
    """Create as `PUBLISHED` or `DRAFT`; auto-generates `notice_no`; notifies approved community users & business owners when published.

    Args:
        data (AnnouncementIn): The announcement data to be created.
        officer (dict, optional): The officer creating the announcement. Defaults to Depends(require_role("PROJECT_OFFICER")).

    Returns:
        dict: The created announcement and a success message.
    """
    sb = get_supabase()
    row_data = _clean_data(data)
    row_data["notice_no"] = f"FP/AN/{date.today().year}/{secrets.randbelow(9000) + 1000}"
    row_data["created_by"] = officer["user_id"]
    if row_data["status"] == "PUBLISHED" and data.end_date < date.today():
        row_data["status"] = "OUTDATED"

    row = sb.table("announcements").insert(row_data).execute().data[0]
    if row["status"] == "PUBLISHED":
        _notify_public(sb, row)
    return {"message": f"Announcement {row['notice_no']} saved as {row['status']}.", "announcement": row}


@router.put("/{announcement_id}")
def update_announcement(
    announcement_id: str,
    data: AnnouncementIn,
    _officer: dict = Depends(require_role("PROJECT_OFFICER")),
):
    """Update/edited an existing announcement.

    Args:
        announcement_id (str): The unique identifier of the announcement to update.
        data (AnnouncementIn): The updated announcement data.
        _officer (dict, optional): The officer updating the announcement. Defaults to Depends(require_role("PROJECT_OFFICER")).
        
    Raises:
        HTTPException: not found if the announcement does not exist

    Returns:
        dict: The updated announcement and a success message.
    """
    sb = get_supabase()
    existing = sb.table("announcements").select("status").eq("announcement_id", announcement_id).limit(1).execute()
    if not existing.data:
        raise HTTPException(404, "Announcement not found.")

    updates = _clean_data(data)
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    updated = sb.table("announcements").update(updates).eq("announcement_id", announcement_id).execute().data[0]

    if existing.data[0]["status"] == "DRAFT" and updated["status"] == "PUBLISHED":
        _notify_public(sb, updated)
    return {"message": "Announcement updated.", "announcement": updated}


@router.delete("/{announcement_id}")
def delete_announcement(
    announcement_id: str,
    _admin: dict = Depends(require_role("AUTHORITY_ADMIN")),
):
    """Deletes announcement (and cascades `attachments` + cleans up Storage files best-effort) and notifies the creator.

    Raises:
        HTTPException: not found if the announcement does not exist

    Returns:
        dict: The deleted announcement and a success message.
    """
    sb = get_supabase()
    res = sb.table("announcements").select("*").eq("announcement_id", announcement_id).limit(1).execute()
    if not res.data:
        raise HTTPException(404, "Announcement not found.")
    ann = res.data[0]

    atts = sb.table("attachments").select("file_url").eq("announcement_id", announcement_id).execute().data or []
    paths = [p for a in atts if (p := _storage_path_from_url(a.get("file_url", "")))]
    if paths:
        try:
            sb.storage.from_(settings.STORAGE_BUCKET).remove(paths)
        except Exception:
            pass

    sb.table("announcements").delete().eq("announcement_id", announcement_id).execute()
    send_notification(ann["created_by"], f"Announcement {ann['notice_no']} was removed by an admin.", "#/manage")
    return {"message": f"Announcement {ann['notice_no']} deleted."}



# ---------- Attachments (Supabase Storage) for PROJECT_OFFICER ----------
@router.post("/{announcement_id}/attachments", status_code=201)
def upload_attachment(
    announcement_id: str,
    file: UploadFile = File(...),
    _officer: dict = Depends(require_role("PROJECT_OFFICER")),
):
    """Uploads a PDF or image (≤ 10 MB) to Supabase Storage and records it in `attachments`.

    Raises:
        HTTPException: not found if the announcement does not exist
        HTTPException: bad request if the file is not a PDF or image
        HTTPException: bad request if the file is too large
        HTTPException: internal server error if the upload fails

    Returns:
        dict: The uploaded attachment and a success message.
    """
    sb = get_supabase()
    if not sb.table("announcements").select("announcement_id").eq("announcement_id", announcement_id).limit(1).execute().data:
        raise HTTPException(404, "Announcement not found.")

    content_type = file.content_type or ""
    if content_type != "application/pdf" and not content_type.startswith("image/"):
        raise HTTPException(400, "Only PDF and image files are allowed.")

    content = file.file.read()
    if len(content) == 0 or len(content) > MAX_FILE_BYTES:
        raise HTTPException(400, "File must be non-empty and 10 MB or smaller.")

    file_name = clean_text(Path(file.filename or "attachment").name) or "attachment"
    storage_path = f"announcements/{announcement_id}/{secrets.token_hex(6)}_{file_name.replace(' ', '_')}"

    try:
        sb.storage.from_(settings.STORAGE_BUCKET).upload(
            storage_path, content, file_options={"content-type": content_type}
        )
        file_url = sb.storage.from_(settings.STORAGE_BUCKET).get_public_url(storage_path)
    except Exception as e:
        raise HTTPException(
            500,
            f"Upload failed. Make sure the public '{settings.STORAGE_BUCKET}' bucket exists in Supabase Storage. ({e})",
        )

    row = sb.table("attachments").insert({
        "announcement_id": announcement_id,
        "file_name": file_name,
        "file_type": content_type,
        "file_size": _format_size(len(content)),
        "file_url": file_url,
    }).execute().data[0]
    return {"attachment": row}



@router.delete("/{announcement_id}/attachments/{file_id}")
def delete_attachment(
    announcement_id: str,
    file_id: str,
    _officer: dict = Depends(require_role("PROJECT_OFFICER")),
):
    """Deletes an attachment from Supabase Storage and removes its record from `attachments`."""
    sb = get_supabase()
    res = (
        sb.table("attachments")
        .select("*")
        .eq("file_id", file_id)
        .eq("announcement_id", announcement_id)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(404, "Attachment not found.")

    path = _storage_path_from_url(res.data[0].get("file_url", ""))
    if path:
        try:
            sb.storage.from_(settings.STORAGE_BUCKET).remove([path])
        except Exception:
            pass

    sb.table("attachments").delete().eq("file_id", file_id).eq("announcement_id", announcement_id).execute()
    return {"message": "Attachment deleted."}
