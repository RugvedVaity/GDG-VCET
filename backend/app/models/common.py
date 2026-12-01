from bson import ObjectId
from fastapi import HTTPException


def parse_object_id(raw_id: str) -> ObjectId:
    """Validate and parse a MongoDB ObjectId string, raising 400 on invalid input."""
    if not ObjectId.is_valid(raw_id):
        raise HTTPException(status_code=400, detail="Invalid resource ID format.")
    return ObjectId(raw_id)


def serialize_doc(doc: dict) -> dict:
    """Convert a MongoDB document's `_id` ObjectId into string `id`."""
    serialized = dict(doc)
    serialized["id"] = str(serialized.pop("_id"))
    return serialized
