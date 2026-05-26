"""Final verification of admin account state"""
import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient

MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://mongodb:27017/')
DB_NAME = os.environ.get('DB_NAME', 'gcn_database')

async def verify():
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]

    user = await db.users.find_one({"email": "leader1@gcn-council.org"})
    admin = await db.admin_accounts.find_one({"email": "leader1@gcn-council.org"})

    uid = user["id"]
    is_admin = user["is_admin"]
    account_status = user["account_status"]
    email_verified = user["email_verified"]

    aid = admin["admin_id"]
    is_super = admin["is_super_admin"]
    is_active = admin["is_active"]
    role = admin["role_id"]

    print("=== FINAL VERIFICATION ===")
    print(f"users.id              = {uid}")
    print(f"users.is_admin        = {is_admin}")
    print(f"users.account_status  = {account_status}")
    print(f"users.email_verified  = {email_verified}")
    print()
    print(f"admin.admin_id        = {aid}")
    print(f"admin.is_super_admin  = {is_super}")
    print(f"admin.is_active       = {is_active}")
    print(f"admin.role_id         = {role}")
    print()
    match = uid == aid
    print(f"IDs MATCH             = {match}")
    print()

    # Verify default roles exist
    super_admin_role = await db.admin_roles.find_one({"role_id": "super_admin"})
    role_exists = super_admin_role is not None
    print(f"super_admin role exists = {role_exists}")
    if super_admin_role:
        perm_count = len(super_admin_role.get("permissions", []))
        print(f"  permissions count   = {perm_count}")

    print()
    if match and is_admin and account_status == "approved" and email_verified and is_active and is_super:
        print("STATUS: ALL CHECKS PASSED - Admin login should work correctly!")
    else:
        print("STATUS: ISSUES DETECTED - See above for details")

asyncio.run(verify())
