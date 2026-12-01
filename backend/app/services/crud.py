from datetime import datetime, timezone
from fastapi import HTTPException
from pymongo import ReturnDocument
from pymongo.asynchronous.collection import AsyncCollection
from app.models.common import parse_object_id, serialize_doc


async def list_owned(
    collection: AsyncCollection,
    owner_id: str,
    sort_field: str = "created_at",
    sort_direction: int = -1,
    limit: int = 200,
) -> list[dict]:
    """Return owner-scoped documents sorted by `sort_field`."""
    cursor = collection.find({"owner_id": owner_id}).sort(sort_field, sort_direction)
    docs = await cursor.to_list(length=limit)
    return [serialize_doc(doc) for doc in docs]


async def create_owned(
    collection: AsyncCollection,
    owner_id: str,
    data: dict,
    with_updated_at: bool = True,
) -> dict:
    """Insert a new owner-scoped document with UTC timestamps."""
    now = datetime.now(timezone.utc)
    doc = {
        **data,
        "owner_id": owner_id,
        "created_at": now,
    }
    if with_updated_at:
        doc["updated_at"] = now

    result = await collection.insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_doc(doc)


async def get_owned(
    collection: AsyncCollection,
    resource_id: str,
    owner_id: str,
    label: str,
) -> dict:
    """Fetch a single owner-scoped document or raise 400/404."""
    oid = parse_object_id(resource_id)
    doc = await collection.find_one({"_id": oid, "owner_id": owner_id})
    if not doc:
        raise HTTPException(status_code=404, detail=f"{label} not found.")
    return serialize_doc(doc)


async def update_owned(
    collection: AsyncCollection,
    resource_id: str,
    owner_id: str,
    updates: dict,
    label: str,
    with_updated_at: bool = True,
) -> dict:
    """Partially update an owner-scoped document or raise 400/404."""
    oid = parse_object_id(resource_id)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided for update.")

    patch = dict(updates)
    if with_updated_at:
        patch["updated_at"] = datetime.now(timezone.utc)

    doc = await collection.find_one_and_update(
        {"_id": oid, "owner_id": owner_id},
        {"$set": patch},
        return_document=ReturnDocument.AFTER,
    )
    if not doc:
        raise HTTPException(status_code=404, detail=f"{label} not found.")
    return serialize_doc(doc)


async def delete_owned(
    collection: AsyncCollection,
    resource_id: str,
    owner_id: str,
    label: str,
) -> None:
    """Delete an owner-scoped document or raise 400/404."""
    oid = parse_object_id(resource_id)
    result = await collection.delete_one({"_id": oid, "owner_id": owner_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail=f"{label} not found.")
