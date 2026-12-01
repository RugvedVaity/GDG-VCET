from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from pymongo import ReturnDocument
from app.db.mongo import get_db
from app.dependencies import get_current_user
from app.schemas.preferences import PreferencesOut, PreferencesUpdate

router = APIRouter(prefix="/api/preferences", tags=["Preferences"])


@router.get("", response_model=PreferencesOut)
async def get_preferences(current_user: dict = Depends(get_current_user)):
    db = get_db()
    now = datetime.now(timezone.utc)
    defaults = PreferencesOut().model_dump()
    doc = await db.preferences.find_one_and_update(
        {"owner_id": current_user["id"]},
        {
            "$setOnInsert": {
                **defaults,
                "owner_id": current_user["id"],
                "created_at": now,
                "updated_at": now,
            }
        },
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return PreferencesOut(
        theme=doc.get("theme", "system"),
        compact_mode=doc.get("compact_mode", False),
        default_task_priority=doc.get("default_task_priority", "medium"),
        daily_digest_enabled=doc.get("daily_digest_enabled", False),
    )


@router.patch("", response_model=PreferencesOut)
async def update_preferences(
    payload: PreferencesUpdate,
    current_user: dict = Depends(get_current_user),
):
    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No preference fields provided.")

    db = get_db()
    now = datetime.now(timezone.utc)
    defaults = PreferencesOut().model_dump()
    set_on_insert = {
        key: value
        for key, value in defaults.items()
        if key not in updates
    }

    doc = await db.preferences.find_one_and_update(
        {"owner_id": current_user["id"]},
        {
            "$set": {**updates, "updated_at": now},
            "$setOnInsert": {
                **set_on_insert,
                "owner_id": current_user["id"],
                "created_at": now,
            },
        },
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return PreferencesOut(
        theme=doc["theme"],
        compact_mode=doc["compact_mode"],
        default_task_priority=doc["default_task_priority"],
        daily_digest_enabled=doc["daily_digest_enabled"],
    )
