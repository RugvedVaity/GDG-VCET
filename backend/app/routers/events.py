from fastapi import APIRouter, Depends, status
from app.db.mongo import get_db
from app.dependencies import get_current_user
from app.schemas.event import EventCreate, EventOut, EventUpdate
from app.services.crud import (
    create_owned,
    delete_owned,
    get_owned,
    list_owned,
    update_owned,
)

router = APIRouter(prefix="/api/events", tags=["Events"])


@router.get("", response_model=list[EventOut])
async def list_events(current_user: dict = Depends(get_current_user)):
    return await list_owned(get_db().events, current_user["id"], sort_field="starts_at", sort_direction=1)


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
async def create_event(payload: EventCreate, current_user: dict = Depends(get_current_user)):
    return await create_owned(
        get_db().events,
        current_user["id"],
        payload.model_dump(),
        with_updated_at=False,
    )


@router.get("/{event_id}", response_model=EventOut)
async def get_event(event_id: str, current_user: dict = Depends(get_current_user)):
    return await get_owned(get_db().events, event_id, current_user["id"], "Event")


@router.patch("/{event_id}", response_model=EventOut)
async def update_event(
    event_id: str,
    payload: EventUpdate,
    current_user: dict = Depends(get_current_user),
):
    updates = payload.model_dump(exclude_unset=True)
    return await update_owned(
        get_db().events,
        event_id,
        current_user["id"],
        updates,
        "Event",
        with_updated_at=False,
    )


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(event_id: str, current_user: dict = Depends(get_current_user)):
    await delete_owned(get_db().events, event_id, current_user["id"], "Event")
