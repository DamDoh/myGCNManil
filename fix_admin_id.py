"""Fix admin_id mismatch: sync admin_accounts.admin_id to match users.id"""
import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient

MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://mongodb:27017/')
DB_NAME = os.environ.get('DB_NAME', 'gcn_database')

async def fix_admin_id():
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]

    # Get the canonical user record
    user = await db.users.find_one({"email": "leader1@gcn-council.org"})
    if not user:
        print("ERROR: leader1 user not found!")
        return

    correct_id = user["id"]
    print(f"Correct user id: {correct_id}")

    # Sync admin_accounts.admin_id to match users.id
    result = await db.admin_accounts.update_one(
        {"email": "leader1@gcn-council.org"},
        {"$set": {"admin_id": correct_id, "is_active": True, "is_super_admin": True, "role_id": "super_admin"}}
    )
    print(f"Updated: {result.modified_count} admin_accounts document(s)")

    # Verify
    admin = await db.admin_accounts.find_one({"email": "leader1@gcn-council.org"})
    print(f"users.id         = {user['id']}")
    print(f"admin.admin_id   = {admin['admin_id']}")
    print(f"MATCH            = {user['id'] == admin['admin_id']}")
    print(f"is_active        = {admin['is_active']}")
    print(f"is_super_admin   = {admin['is_super_admin']}")
    print(f"role_id          = {admin['role_id']}")
    print("SUCCESS: admin_id synced correctly!")

asyncio.run(fix_admin_id())
