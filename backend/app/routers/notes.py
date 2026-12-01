import re
from fastapi import APIRouter, Depends, Query, status
from app.db.mongo import get_db
from app.dependencies import get_current_user
from app.models.common import serialize_doc
from app.schemas.note import NoteCreate, NoteOut, NoteUpdate
from app.services.crud import (
    create_owned,
    delete_owned,
    get_owned,
    update_owned,
)

router = APIRouter(prefix="/api/notes", tags=["Notes"])


@router.get("", response_model=list[NoteOut])
async def list_notes(
    q: str | None = Query(default=None, description="Optional search query"),
    current_user: dict = Depends(get_current_user),
):
    query: dict = {"owner_id": current_user["id"]}
    if q and q.strip():
        pattern = re.escape(q.strip())
        regex = {"$regex": pattern, "$options": "i"}
        query["$or"] = [{"title": regex}, {"content": regex}, {"tags": regex}]

    cursor = get_db().notes.find(query).sort("updated_at", -1)
    docs = await cursor.to_list(length=200)
    return [serialize_doc(doc) for doc in docs]


@router.post("", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
async def create_note(payload: NoteCreate, current_user: dict = Depends(get_current_user)):
    return await create_owned(get_db().notes, current_user["id"], payload.model_dump())


@router.get("/{note_id}", response_model=NoteOut)
async def get_note(note_id: str, current_user: dict = Depends(get_current_user)):
    return await get_owned(get_db().notes, note_id, current_user["id"], "Note")


@router.patch("/{note_id}", response_model=NoteOut)
async def update_note(
    note_id: str,
    payload: NoteUpdate,
    current_user: dict = Depends(get_current_user),
):
    updates = payload.model_dump(exclude_unset=True)
    return await update_owned(get_db().notes, note_id, current_user["id"], updates, "Note")


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_note(note_id: str, current_user: dict = Depends(get_current_user)):
    await delete_owned(get_db().notes, note_id, current_user["id"], "Note")
