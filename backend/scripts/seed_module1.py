"""Seed 4 demo accounts (password: Password123!). Run from backend/:
    .\.venv\Scripts\python.exe scripts\seed_module1.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.database import get_supabase
from app.security import hash_password

DEMO_USERS = [
    ("Tan Mei Ling", "meiling.tan@example.com", "012-345 6789", "COMMUNITY_USER"),
    ("Ahmad Faizal bin Rahman", "faizal.rahman@example.com", "016-412 3307", "BUSINESS_OWNER"),
    ("Nurul Huda binti Ismail", "nurul.huda@futurepenang.example", "04-000 1412", "PROJECT_OFFICER"),
    ("Rajesh Kumar a/l Subramaniam", "rajesh.kumar@futurepenang.example", "04-000 1001", "AUTHORITY_ADMIN"),
]

sb = get_supabase()
pw_hash = hash_password("Password123!")

for name, email, phone, role in DEMO_USERS:
    if sb.table("users").select("user_id").eq("email", email).limit(1).execute().data:
        print(f"Skipped existing: {email}")
        continue
    uid = sb.table("users").insert({
        "name": name, "email": email, "password": pw_hash,
        "phone_number": phone, "role": role, "account_status": "APPROVED",
    }).execute().data[0]["user_id"]
    if role == "PROJECT_OFFICER":
        sb.table("project_officers").insert({"user_id": uid, "officer_id": "PO-0412"}).execute()
    elif role == "BUSINESS_OWNER":
        sb.table("businesses").insert({"owner_id": uid, "name": "Kedai Kopi Jelutong", "contact_number": phone}).execute()
    print(f"Created: {email} ({role})")

print("Done! Password for all 4 accounts: Password123!")
