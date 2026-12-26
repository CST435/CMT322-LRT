"""Seed 4 sample concern reports. Run from backend/:
    py -3.15 scripts/seed_module3.py
"""
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.database import get_supabase

sb = get_supabase()
reporter = sb.table("users").select("user_id").eq("email", "meiling.tan@example.com").limit(1).execute().data
if not reporter:
    sys.exit("Community user not found. Run scripts/seed_module1.py first.")
reporter_id = reporter[0]["user_id"]

# (reference, category, area, station, location, description, days ago, status)
SAMPLE = [
    ("FP-CR-26-0301", "NOISE", "jelutong", "jelutong", "Lebuhraya Tun Dr Lim Chong Eu near Jelutong exit",
     "Loud drilling after 11 pm on weeknights. We cannot sleep.", 16, "UNDER_REVIEW"),
    ("FP-CR-26-0308", "NOISE", "jelutong", "jelutong", "Jalan Jelutong, near the market",
     "Generator running all night beside the walkway.", 9, "RECEIVED"),
    ("FP-CR-26-0315", "NOISE", "jelutong", "jelutong", "Taman Jelutong flats",
     "Banging noise from the site at 5 am on Sunday.", 3, "RECEIVED"),
    ("FP-CR-26-0311", "DUST", "gelugor", "gelugor", "Lorong Sultan Azlan Shah",
     "Lorries leaving the site are dropping mud and dust on the road.", 5, "CLOSED"),
]

now = datetime.now(timezone.utc)
for (ref, category, area, station, location, description, days, status) in SAMPLE:
    if sb.table("feedback").select("feedback_id").eq("reference_no", ref).limit(1).execute().data:
        print(f"Skipped existing: {ref}")
        continue
    sb.table("feedback").insert({
        "reference_no": ref, "user_id": reporter_id, "category": category,
        "area": area, "nearest_station": station, "location_description": location,
        "description": description, "status": status,
        "incident_time": (now - timedelta(days=days, hours=5)).isoformat(),
        "submitted_at": (now - timedelta(days=days)).isoformat(),
    }).execute()
    print(f"Created: {ref} ({category} / {status})")

print("Done!")
