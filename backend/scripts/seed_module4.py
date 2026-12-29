"""Seed 12 sample businesses and 3 access requests. Run from backend/:
    py -3.15 scripts/seed_module4.py
"""
import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.database import get_supabase
from app.security import hash_password

FAIZAL = "faizal.rahman@example.com"
KOK_WAI = "kokwai.lim@example.com"
ISMAIL = "ismail.kader@example.com"
SIEW_LAN = "siewlan.wong@example.com"
CHEE_KEONG = "cheekeong.ooi@example.com"

# Created when they do not exist yet (password: Password123!). Faizal comes from seed_module1.py.
OWNERS = [
    ("Lim Kok Wai", KOK_WAI, "019-551 2080"),
    ("Mohamed Ismail bin Kader", ISMAIL, "012-000 2045"),
    ("Wong Siew Lan", SIEW_LAN, "012-000 2061"),
    ("Ooi Chee Keong", CHEE_KEONG, "012-000 2218"),
]

# Photos are in frontend/images/premises (credits are in frontend/js/data.js)
BUSINESSES = [
    dict(owner=FAIZAL, name="Kedai Kopi Jelutong", category="Coffee shop", area="jelutong", nearest_station="jelutong",
         address="112 Jalan Jelutong, 11600 Jelutong, Pulau Pinang", latitude=5.3912, longitude=100.3162,
         operating_status="LIMITED_ACCESS", opening_hours="Every day, 6:30 am to 3:00 pm", contact_number="04-000 2112",
         status_message="Open as usual. The front walkway is closed, so please use the side entrance.",
         access_route_info="Use the covered temporary walkway on the opposite side of Jalan Jelutong, cross at the zebra crossing beside the market and enter from the side lane.",
         parking_info="Street parking on Jalan Perak, about 2 minutes on foot.", photo_url="images/premises/b01.jpg"),
    dict(owner=FAIZAL, name="Faizal Hardware & Trading", category="Hardware shop", area="gelugor", nearest_station="gelugor",
         address="27 Jalan Sultan Azlan Shah, 11700 Gelugor, Pulau Pinang", latitude=5.3628, longitude=100.3095,
         operating_status="OPEN", opening_hours="Monday to Saturday, 9:00 am to 6:30 pm", contact_number="04-000 2027",
         status_message="Open as usual. Deliveries may be slower during piling hours.",
         access_route_info="Enter from Jalan Sultan Azlan Shah. The shop is two doors after the works site entrance.",
         parking_info="Own parking in front of the shop (4 bays).", photo_url="images/premises/b02.jpg"),
    dict(owner=ISMAIL, name="Restoran Nasi Kandar Magazine", category="Restaurant", area="georgetown", nearest_station="komtar",
         address="45 Jalan Magazine, 10300 George Town, Pulau Pinang", latitude=5.412, longitude=100.3305,
         operating_status="LIMITED_ACCESS", opening_hours="Every day, 7:00 am to 11:00 pm", contact_number="04-000 2045",
         status_message="Jalan Magazine is closed at night. Walk in from Jalan Penang after 10:00 pm.",
         access_route_info="From Komtar, use the covered walkway along Jalan Magazine. At night, walk in from Jalan Penang.",
         parking_info="Komtar car park, about 5 minutes on foot.", photo_url="images/premises/b03.jpg"),
    dict(owner=CHEE_KEONG, name="Komtar Optometry Centre", category="Optician", area="georgetown", nearest_station="komtar",
         address="Lot 2-18, Komtar, Jalan Penang, 10000 George Town, Pulau Pinang", latitude=5.4152, longitude=100.329,
         operating_status="OPEN", opening_hours="Monday to Saturday, 10:00 am to 8:00 pm", contact_number="04-000 2218",
         status_message="Open as usual.",
         access_route_info="Inside Komtar, level 2. Enter from Jalan Penang.",
         parking_info="Komtar car park.", photo_url="images/premises/b04.jpg"),
    dict(owner=ISMAIL, name="Gelugor Fresh Mart", category="Grocery", area="gelugor", nearest_station="gelugor",
         address="8 Lorong Sultan Azlan Shah, 11700 Gelugor, Pulau Pinang", latitude=5.3605, longitude=100.306,
         operating_status="TEMPORARILY_CLOSED", opening_hours="Closed until further notice", contact_number="04-000 2008",
         status_message="Temporarily closed while the shop front is rebuilt after drain works.",
         access_route_info="Not open to the public at the moment.",
         parking_info="Not available during the closure.", photo_url="images/premises/b05.jpg"),
    dict(owner=SIEW_LAN, name="Klinik Keluarga Sungai Nibong", category="Clinic", area="sgnibong", nearest_station="sgnibong",
         address="3 Jalan Sungai Nibong, 11900 Bayan Lepas, Pulau Pinang", latitude=5.346, longitude=100.3055,
         operating_status="OPEN", opening_hours="Every day, 8:00 am to 10:00 pm", contact_number="04-000 2003",
         status_message="Open as usual. Wheelchair access from the front.",
         access_route_info="Next to the Sungai Nibong bus terminal.",
         parking_info="Clinic parking at the back (6 bays).", photo_url="images/premises/b06.jpg"),
    dict(owner=SIEW_LAN, name="Bayan Baru Laundry Services", category="Laundry", area="bayanlepas", nearest_station="bayanlepas",
         address="61 Jalan Mahsuri, 11950 Bayan Lepas, Pulau Pinang", latitude=5.3292, longitude=100.288,
         operating_status="LIMITED_ACCESS", opening_hours="Every day, 8:00 am to 9:00 pm", contact_number="04-000 2061",
         status_message="Eastbound Jalan Mahsuri is closed at night. Collection is still available until 9:00 pm.",
         access_route_info="Come from the westbound side of Jalan Mahsuri after 9:00 pm.",
         parking_info="Shared parking in front of the shop row.", photo_url="images/premises/b07.jpg"),
    dict(owner=CHEE_KEONG, name="Mahsuri Printing Services", category="Printing", area="bayanlepas", nearest_station="bayanlepas",
         address="74 Jalan Mahsuri, 11950 Bayan Lepas, Pulau Pinang", latitude=5.3278, longitude=100.2925,
         operating_status="OPEN", opening_hours="Monday to Friday, 9:00 am to 6:00 pm", contact_number="04-000 2074",
         status_message="Open as usual.",
         access_route_info="On Jalan Mahsuri, opposite the bank.",
         parking_info="Shared parking in front of the shop row.", photo_url="images/premises/b08.jpg"),
    dict(owner=KOK_WAI, name="Lepas Auto Service", category="Car workshop", area="bayanlepas", nearest_station="airport",
         address="19 Jalan Lapangan Terbang, 11900 Bayan Lepas, Pulau Pinang", latitude=5.3005, longitude=100.2812,
         operating_status="OPEN", opening_hours="Monday to Saturday, 9:00 am to 6:00 pm", contact_number="04-000 2019",
         status_message="Open as usual. One lane of Jalan Lapangan Terbang will be closed from 18 January 2027, so please allow extra time.",
         access_route_info="On Jalan Lapangan Terbang, on the way to the airport.",
         parking_info="Own parking in front of the workshop (3 bays).", photo_url="images/premises/b09.jpg"),
    dict(owner=SIEW_LAN, name="Roti Jelutong Bakery", category="Bakery", area="jelutong", nearest_station="jelutong",
         address="201 Jalan Jelutong, 11600 Jelutong, Pulau Pinang", latitude=5.388, longitude=100.314,
         operating_status="OPEN", opening_hours="Every day, 6:00 am to 6:00 pm", contact_number="04-000 2201",
         status_message="Open as usual.",
         access_route_info="On Jalan Jelutong, south of the market.",
         parking_info="Street parking.", photo_url="images/premises/b10.jpg"),
    dict(owner=CHEE_KEONG, name="Batu Maung Seafood Corner", category="Restaurant", area="silicon", nearest_station="silicon",
         address="5 Jalan Batu Maung, 11960 Batu Maung, Pulau Pinang", latitude=5.285, longitude=100.295,
         operating_status="OPEN", opening_hours="Tuesday to Sunday, 11:00 am to 10:00 pm", contact_number="04-000 2005",
         status_message="Open as usual.",
         access_route_info="Along the Batu Maung coastal road, next to the jetty.",
         parking_info="Own parking (10 bays).", photo_url="images/premises/b11.jpg"),
    dict(owner=KOK_WAI, name="Lim Brothers Motor Workshop", category="Car workshop", area="sgnibong", nearest_station="sgnibong",
         address="15 Jalan Tun Dr Awang, 11900 Bayan Lepas, Pulau Pinang", latitude=5.3462, longitude=100.2998,
         operating_status="OPEN", opening_hours="Monday to Saturday, 9:00 am to 6:00 pm", contact_number="04-000 2033",
         status_message="Open as usual.",
         access_route_info="On Jalan Tun Dr Awang, near the Sungai Nibong roundabout.",
         parking_info="Own parking in front of the workshop (5 bays)."),
]

# (reference, business, type, details, days from today, time slot, status, remarks)
REQUESTS = [
    ("FP-AR-26-0051", "Kedai Kopi Jelutong", "TEMPORARY_SIGNAGE",
     "Please allow a sign on the hoarding showing customers that we are open and where the side entrance is.",
     7, "9:00 am to 12:00 pm", "PENDING", ""),
    ("FP-AR-26-0044", "Faizal Hardware & Trading", "DELIVERY_WINDOW",
     "Weekly cement delivery by 3-tonne lorry. Need the site entrance kept clear for 20 minutes.",
     3, "7:00 am to 8:00 am", "APPROVED", "Approved. Please call the site office 30 minutes before."),
    ("FP-AR-26-0049", "Restoran Nasi Kandar Magazine", "DELIVERY_WINDOW",
     "Night stock delivery while Jalan Magazine is closed. Need one van to enter.",
     5, "10:30 pm to 11:00 pm", "PENDING", ""),
]

sb = get_supabase()


def find_user(email):
    rows = sb.table("users").select("user_id").eq("email", email).limit(1).execute().data
    return rows[0]["user_id"] if rows else None


owners = {FAIZAL: find_user(FAIZAL)}
if not owners[FAIZAL]:
    sys.exit("Business owner not found. Run scripts/seed_module1.py first.")
for (name, email, phone) in OWNERS:
    owners[email] = find_user(email)
    if owners[email]:
        print(f"Skipped existing: {email}")
        continue
    owners[email] = sb.table("users").insert({
        "name": name, "email": email, "password": hash_password("Password123!"),
        "phone_number": phone, "role": "BUSINESS_OWNER", "account_status": "APPROVED",
    }).execute().data[0]["user_id"]
    print(f"Created: {email} (password: Password123!)")

business_ids = {}
for item in BUSINESSES:
    row = dict(item)
    row["owner_id"] = owners[row.pop("owner")]
    found = sb.table("businesses").select("business_id, address").eq("name", row["name"]).eq("owner_id", row["owner_id"]).limit(1).execute().data
    if not found:
        business_ids[row["name"]] = sb.table("businesses").insert(row).execute().data[0]["business_id"]
        print(f"Created: {row['name']}")
        continue
    business_ids[row["name"]] = found[0]["business_id"]
    if found[0]["address"]:
        print(f"Skipped existing: {row['name']}")
    else:  # created at registration with only a name, so fill in the rest
        sb.table("businesses").update(row).eq("business_id", found[0]["business_id"]).execute()
        print(f"Completed details: {row['name']}")

for (ref, business, kind, details, days, slot, status, remarks) in REQUESTS:
    if sb.table("access_requests").select("request_id").eq("reference_no", ref).limit(1).execute().data:
        print(f"Skipped existing: {ref}")
        continue
    sb.table("access_requests").insert({
        "reference_no": ref, "business_id": business_ids[business], "request_type": kind,
        "description": details, "preferred_date": (date.today() + timedelta(days=days)).isoformat(),
        "preferred_time_slot": slot, "status": status, "officer_remarks": remarks,
    }).execute()
    print(f"Created: {ref} ({kind} / {status})")

print("Done!")
