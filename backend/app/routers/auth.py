from fastapi import APIRouter, Depends, Response, status
from app.dependencies import get_current_user
from app.schemas.auth import LoginRequest, RegisterRequest, UserOut
from app.services.auth_service import (
    authenticate_user,
    register_user,
    set_auth_cookie,
)

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest, response: Response):
    user = await register_user(payload)
    set_auth_cookie(response, user_id=user["id"], email=user["email"])
    return user


@router.post("/login", response_model=UserOut)
async def login(payload: LoginRequest, response: Response):
    user = await authenticate_user(payload)
    set_auth_cookie(response, user_id=user["id"], email=user["email"])
    return user


@router.post("/logout", status_code=status.HTTP_200_OK)
async def logout(response: Response):
    response.delete_cookie(key="access_token", path="/")
    return {"status": "ok"}


@router.get("/me", response_model=UserOut)
async def me(current_user: dict = Depends(get_current_user)):
    return current_user
