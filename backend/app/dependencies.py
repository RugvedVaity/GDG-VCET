import jwt
from fastapi import HTTPException, Request, status
from app.core.security import decode_access_token
from app.db.mongo import get_db
from app.models.common import parse_object_id, serialize_doc


async def get_current_user(request: Request) -> dict:
    """Resolve the authenticated user from the HttpOnly `access_token` cookie."""
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header.removeprefix("Bearer ").strip()

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated.",
        )

    try:
        payload = decode_access_token(token)
        user_id = payload.get("sub")
        if not isinstance(user_id, str):
            raise ValueError("Missing subject claim.")
    except (jwt.PyJWTError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session.",
        ) from exc

    db = get_db()
    oid = parse_object_id(user_id)
    user_doc = await db.users.find_one({"_id": oid}, {"password_hash": 0})
    if not user_doc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found.",
        )
    return serialize_doc(user_doc)
