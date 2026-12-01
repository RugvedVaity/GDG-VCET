from datetime import datetime, timezone
from fastapi import HTTPException, Response, status
from pymongo.errors import DuplicateKeyError
from app.core.config import settings
from app.core.security import create_access_token, hash_password, verify_password
from app.db.mongo import get_db
from app.models.common import serialize_doc
from app.schemas.auth import LoginRequest, RegisterRequest


def set_auth_cookie(response: Response, user_id: str, email: str) -> None:
    """Attach the signed JWT as an HttpOnly session cookie."""
    token = create_access_token(user_id=user_id, email=email)
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.COOKIE_SECURE,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )


async def register_user(payload: RegisterRequest) -> dict:
    """Create a new user account with a bcrypt-hashed password."""
    db = get_db()
    email = payload.email.lower().strip()
    now = datetime.now(timezone.utc)
    doc = {
        "full_name": payload.full_name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "created_at": now,
    }
    try:
        result = await db.users.insert_one(doc)
    except DuplicateKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        ) from exc

    doc["_id"] = result.inserted_id
    doc.pop("password_hash", None)
    return serialize_doc(doc)


async def authenticate_user(payload: LoginRequest) -> dict:
    """Validate email and password and return the user profile."""
    db = get_db()
    email = payload.email.lower().strip()
    doc = await db.users.find_one({"email": email})
    if not doc or not verify_password(payload.password, doc["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    doc.pop("password_hash", None)
    return serialize_doc(doc)
