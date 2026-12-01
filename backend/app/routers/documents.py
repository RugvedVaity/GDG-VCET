from pathlib import Path
import re
from uuid import uuid4
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from app.core.config import settings
from app.db.mongo import get_db
from app.dependencies import get_current_user
from app.schemas.document import DocumentOut
from app.services.crud import create_owned, delete_owned, get_owned, list_owned

router = APIRouter(prefix="/api/documents", tags=["Documents"])

ALLOWED_EXTENSIONS = {".pdf", ".txt", ".md"}
ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "text/plain",
    "text/markdown",
    "text/x-markdown",
}
MAX_FILE_BYTES = 5 * 1024 * 1024  # 5 MB


def sanitize_filename(raw_name: str) -> str:
    """Strip directory paths and unsafe characters from an uploaded filename."""
    base = Path(raw_name).name.strip()
    return re.sub(r"[^A-Za-z0-9._-]", "_", base)[:100] or "document"


@router.get("", response_model=list[DocumentOut])
async def list_documents(current_user: dict = Depends(get_current_user)):
    return await list_owned(
        get_db().documents,
        current_user["id"],
        sort_field="created_at",
        sort_direction=-1,
    )


@router.post("/upload", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    if not file.filename or not file.filename.strip():
        raise HTTPException(status_code=400, detail="A non-empty filename is required.")

    safe_name = sanitize_filename(file.filename)
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS or file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Allowed: PDF, TXT, and Markdown (.md).",
        )

    content = await file.read()
    size_bytes = len(content)
    if size_bytes == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if size_bytes > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=413,
            detail="File exceeds 5 MB size limit.",
        )

    user_dir = Path(settings.UPLOAD_DIR) / current_user["id"]
    user_dir.mkdir(parents=True, exist_ok=True)
    storage_path = user_dir / f"{uuid4().hex}_{safe_name}"
    storage_path.write_bytes(content)

    return await create_owned(
        get_db().documents,
        current_user["id"],
        {
            "filename": safe_name,
            "content_type": file.content_type or "application/octet-stream",
            "size_bytes": size_bytes,
            "storage_provider": "local_disk",
            "storage_key": str(storage_path),
            "status": "uploaded",
        },
        with_updated_at=False,
    )


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: str,
    current_user: dict = Depends(get_current_user),
):
    doc = await get_owned(get_db().documents, document_id, current_user["id"], "Document")
    storage_key = doc.get("storage_key") or doc.get("storage_path")
    if isinstance(storage_key, str):
        Path(storage_key).unlink(missing_ok=True)
    await delete_owned(get_db().documents, document_id, current_user["id"], "Document")
