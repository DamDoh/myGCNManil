"""
Migration: 007_backfill_account_status
Backfills account_status for all pre-existing users so the new manual approval
workflow does not accidentally lock out production accounts created before
the feature was introduced.

Run with:
  cd backend
  python migrations/007_backfill_account_status.py
"""

import asyncio
from datetime import datetime, timezone
from core.database import db
import logging

logger = logging.getLogger(__name__)


async def run():
    """Backfill account_status for legacy users."""

    # Check if migration already applied
    migration_collection = db.migrations
    existing = await migration_collection.find_one({"name": "007_backfill_account_status"})
    if existing:
        print("Migration 007_backfill_account_status already applied")
        return

    print("Applying migration 007_backfill_account_status...")

    # Find users that are missing account_status or have legacy/empty value
    # We only touch users that do not explicitly have a modern status
    filter_query = {
        "$or": [
            {"account_status": {"$exists": False}},
            {"account_status": None},
            {"account_status": ""},
            {"account_status": "pending"}  # safety: if any old pending slipped in before admin review
        ]
    }

    # Set to "approved" – these users existed before the approval workflow
    # and were implicitly trusted / manually onboarded
    result = await db.users.update_many(
        filter_query,
        {
            "$set": {
                "account_status": "approved",
                "account_status_backfilled_at": datetime.now(timezone.utc).isoformat(),
                "account_status_backfilled_by": "migration_007"
            }
        }
    )

    print(f"Backfilled account_status to 'approved' for {result.modified_count} legacy users")

    # Optional: create a compound index for admin queries on status + created_at
    try:
        await db.users.create_index(
            [("account_status", 1), ("created_at", -1)],
            name="account_status_created_at"
        )
        print("Created/verified index: account_status_created_at")
    except Exception as e:
        print(f"Index note (non-fatal): {e}")

    # Record migration as applied
    await migration_collection.insert_one({
        "name": "007_backfill_account_status",
        "applied_at": datetime.now(timezone.utc).isoformat(),
        "description": "Backfill account_status='approved' for all pre-approval-workflow users",
        "users_updated": result.modified_count
    })

    logger.info(
        "migration_applied",
        extra={
            "migration": "007_backfill_account_status",
            "users_updated": result.modified_count
        }
    )

    print("Migration 007_backfill_account_status completed successfully")
    print("All legacy accounts now have explicit 'approved' status and can log in as before.")


if __name__ == "__main__":
    asyncio.run(run())
