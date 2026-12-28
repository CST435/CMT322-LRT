"""Seed 4 sample announcements. Run from backend/:
    .\.venv\Scripts\python.exe scripts\seed_module2.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.database import get_supabase

sb = get_supabase()
officer = sb.table("users").select("user_id").eq("email", "nurul.huda@futurepenang.example").limit(1).execute().data
if not officer:
    sys.exit("Project Officer not found. Run scripts\\seed_module1.py first.")
officer_id = officer[0]["user_id"]

SAMPLE = [
    ("FP/AN/2026/0141", "Jalan Magazine closed at night near Komtar", "ROAD_CLOSURE", "georgetown", "komtar",
     "Jalan Magazine, between Jalan Penang and Jalan Dr Lim Chwee Leong", 5.4128, 100.3318,
     "2026-12-15", "2027-02-28", "10:00 pm to 6:00 am, every night",
     "Full road closure at night for lifting of station beams.", "Both directions closed at night; open by day.",
     "Use Jalan Penang and Jalan Dr Lim Chwee Leong.", "PUBLISHED"),
    ("FP/AN/2026/0138", "Lebuhraya Tun Dr Lim Chong Eu lane diverted at Jelutong", "DETOUR", "jelutong", "jelutong",
     "Lebuhraya Tun Dr Lim Chong Eu, northbound near Jelutong exit", 5.3972, 100.3262,
     "2026-12-10", "2027-03-15", "24 hours",
     "Two northbound lanes shifted onto a temporary road.", "Speed limit through diversion is 50 km/h.",
     "Follow yellow diversion signs.", "PUBLISHED"),
    ("FP/AN/2026/0131", "Jalan Tun Dr Awang walkway closed near Sungai Nibong", "WALKWAY_CHANGE", "sgnibong", "sgnibong",
     "Jalan Tun Dr Awang, near Sungai Nibong roundabout", 5.3470, 100.2990,
     "2026-10-01", "2026-10-31", "24 hours",
     "Walkway was closed for drain works.", "Drain works completed and walkway reopened.",
     "Temporary path provided behind barriers.", "PUBLISHED"),
    ("FP/AN/2026/0145", "Piling works at Gelugor station site", "WORK_SCHEDULE", "gelugor", "gelugor",
     "Jalan Sultan Azlan Shah, near Gelugor flyover", 5.3618, 100.3072,
     "2027-01-10", "2027-03-31", "Monday to Saturday, 8:00 am to 7:00 pm",
     "Draft notice for bored piling works.", "Waiting for contractor confirmation.",
     "No change to traffic.", "DRAFT"),
]

for (no, title, typ, area, station, loc, lat, lng, start, end, hrs, summary, desc, alt, st) in SAMPLE:
    if sb.table("announcements").select("announcement_id").eq("notice_no", no).limit(1).execute().data:
        print(f"Skipped existing: {no}")
        continue
    sb.table("announcements").insert({
        "notice_no": no, "created_by": officer_id, "title": title, "type": typ,
        "area": area, "nearest_station": station, "location": loc,
        "latitude": lat, "longitude": lng, "start_date": start, "end_date": end,
        "working_hours": hrs, "summary": summary, "description": desc,
        "alternative_route": alt, "status": st,
    }).execute()
    print(f"Created: {no} ({typ} / {st})")

print("Done!")
