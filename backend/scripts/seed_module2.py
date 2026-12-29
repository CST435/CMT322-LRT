"""Seed 9 sample announcements. Run from backend/:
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
     "Piling for the station foundations. Expect noise and lorries during working hours.",
     "Bored piling will take place inside the hoarded site. No piling on Sundays or public holidays. Noise and dust levels are checked every day. Lorries will enter and leave the site from Jalan Sultan Azlan Shah with a flagman on duty.",
     "No change to traffic. Expect slow lorries at the site entrance.", "PUBLISHED"),
    ("FP/AN/2026/0139", "Jalan Jelutong walkway moved to the opposite side", "WALKWAY_CHANGE", "jelutong", "jelutong",
     "Jalan Jelutong, in front of the Jelutong market", 5.3905, 100.315,
     "2026-12-20", "2027-02-28", "24 hours",
     "The walkway on the market side is closed. Use the covered walkway on the other side.",
     "Utility pipes are being moved under the market-side walkway. A covered temporary walkway with handrails is open on the opposite side of Jalan Jelutong. A marshal will help people cross at the zebra crossing from 7:00 am to 7:00 pm.",
     "Cross at the zebra crossing beside the market and use the covered walkway on the other side.", "PUBLISHED"),
    ("FP/AN/2026/0140", "Jalan Mahsuri traffic diverted at night", "DETOUR", "bayanlepas", "bayanlepas",
     "Jalan Mahsuri, Bayan Baru, near the Bayan Lepas station site", 5.3285, 100.2905,
     "2026-12-28", "2027-03-15", "9:00 pm to 6:00 am, every night",
     "One direction of Jalan Mahsuri is closed at night. Traffic uses a signed diversion.",
     "Underground cables are being moved across Jalan Mahsuri. Eastbound traffic is diverted through the nearby side roads at night. Westbound traffic is not affected.",
     "Eastbound: follow the diversion signs through Jalan Tengah and rejoin Jalan Mahsuri after the works.", "PUBLISHED"),
    ("FP/AN/2026/0137", "Marine works for the Silicon Island link", "WORK_SCHEDULE", "silicon", "silicon",
     "Coastal works area off Batu Maung, towards Silicon Island", 5.286, 100.311,
     "2026-12-15", "2027-03-31", "Every day, 7:00 am to 7:00 pm",
     "Barges and cranes working offshore. Fishing boats must keep out of the marked area.",
     "Marine piling for the link to Silicon Island. A marked safety zone is in place around the barges. Local fishing jetties are not affected.",
     "Boats should keep outside the yellow buoys around the works area.", "PUBLISHED"),
    ("FP/AN/2026/0143", "Sungai Nibong slip road from Jalan Sultan Azlan Shah closed", "ROAD_CLOSURE", "sgnibong", "sgnibong",
     "Slip road from Jalan Sultan Azlan Shah to the Sungai Nibong bus terminal", 5.344, 100.303,
     "2027-01-11", "2027-02-28", "11:00 pm to 5:00 am, every night",
     "The slip road will be closed at night to resurface the road near the station.",
     "The slip road will be resurfaced after the drainage works. The bus terminal stays open. Buses will use the main entrance on Jalan Sultan Azlan Shah.",
     "Continue on Jalan Sultan Azlan Shah and turn in at the next junction to reach the terminal.", "PUBLISHED"),
    ("FP/AN/2026/0144", "Jalan Lapangan Terbang lane closure near Penang Airport", "ROAD_CLOSURE", "bayanlepas", "airport",
     "Jalan Lapangan Terbang, approach to Penang International Airport", 5.2995, 100.283,
     "2027-01-18", "2027-02-28", "24 hours",
     "One lane will be closed in each direction while the viaduct crosses the road.",
     "One lane in each direction will be closed for the viaduct crossing near the airport. Travellers should allow an extra 15 minutes to reach the airport.",
     "Allow extra time. Airport buses keep their usual stops.", "PUBLISHED"),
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
