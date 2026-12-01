from fastapi import APIRouter, Depends, status
from app.db.mongo import get_db
from app.dependencies import get_current_user
from app.schemas.category import CategoryCreate, CategoryOut, CategoryUpdate
from app.services.crud import (
    create_owned,
    delete_owned,
    list_owned,
    update_owned,
)

router = APIRouter(prefix="/api/categories", tags=["Categories"])


@router.get("", response_model=list[CategoryOut])
async def list_categories(current_user: dict = Depends(get_current_user)):
    return await list_owned(get_db().categories, current_user["id"], sort_field="name", sort_direction=1)


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
async def create_category(payload: CategoryCreate, current_user: dict = Depends(get_current_user)):
    return await create_owned(
        get_db().categories,
        current_user["id"],
        payload.model_dump(),
        with_updated_at=False,
    )


@router.patch("/{category_id}", response_model=CategoryOut)
async def update_category(
    category_id: str,
    payload: CategoryUpdate,
    current_user: dict = Depends(get_current_user),
):
    updates = payload.model_dump(exclude_unset=True)
    return await update_owned(
        get_db().categories,
        category_id,
        current_user["id"],
        updates,
        "Category",
        with_updated_at=False,
    )


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(category_id: str, current_user: dict = Depends(get_current_user)):
    await delete_owned(get_db().categories, category_id, current_user["id"], "Category")
