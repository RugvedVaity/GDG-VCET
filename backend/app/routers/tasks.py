from fastapi import APIRouter, Depends, status
from app.db.mongo import get_db
from app.dependencies import get_current_user
from app.schemas.task import TaskCreate, TaskOut, TaskUpdate
from app.services.crud import (
    create_owned,
    delete_owned,
    get_owned,
    list_owned,
    update_owned,
)

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])


@router.get("", response_model=list[TaskOut])
async def list_tasks(current_user: dict = Depends(get_current_user)):
    return await list_owned(get_db().tasks, current_user["id"], sort_field="created_at", sort_direction=-1)


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(payload: TaskCreate, current_user: dict = Depends(get_current_user)):
    return await create_owned(get_db().tasks, current_user["id"], payload.model_dump())


@router.get("/{task_id}", response_model=TaskOut)
async def get_task(task_id: str, current_user: dict = Depends(get_current_user)):
    return await get_owned(get_db().tasks, task_id, current_user["id"], "Task")


@router.patch("/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: str,
    payload: TaskUpdate,
    current_user: dict = Depends(get_current_user),
):
    updates = payload.model_dump(exclude_unset=True)
    return await update_owned(get_db().tasks, task_id, current_user["id"], updates, "Task")


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(task_id: str, current_user: dict = Depends(get_current_user)):
    await delete_owned(get_db().tasks, task_id, current_user["id"], "Task")
