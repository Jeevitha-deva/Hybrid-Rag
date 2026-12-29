from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.api.routes.auth import current_user

from app.db.database import add_document, delete_document, list_documents
from app.ingestion.chunker import chunk_sections
from app.core.rag_settings import load_settings
from app.ingestion.extractors import extract_text
from app.retrieval.vector_store import add_chunks, get_collection

router = APIRouter(prefix="/documents", tags=["documents"])

UPLOAD_DIR = Path(__file__).resolve().parents[3] / "data" / "uploads"
MAX_BYTES = 20 * 1024 * 1024


@router.post("/upload")
def upload_document(file: UploadFile = File(...), user: dict = Depends(current_user)):
    data = file.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "File is larger than 20 MB.")

    try:
        sections = extract_text(file.filename, data)
    except ValueError as error:
        raise HTTPException(400, str(error))
    except Exception:
        raise HTTPException(400, "Could not read this file. It may be damaged.")

    document_id = uuid4().hex
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    extension = Path(file.filename).suffix.lower()
    (UPLOAD_DIR / f"{document_id}{extension}").write_bytes(data)

    chunks = chunk_sections(sections, **load_settings())
    add_chunks(document_id, file.filename, chunks)
    add_document(document_id, file.filename, len(chunks), user["id"])

    return {
        "id": document_id,
        "filename": file.filename,
        "sections": len(sections),
        "chunks": len(chunks),
    }


@router.get("")
def get_documents(user: dict = Depends(current_user)):
    return list_documents(user["id"])


@router.delete("/{document_id}/permanent")
def remove_document(document_id: str, user: dict = Depends(current_user)):
    if not any(doc["id"] == document_id for doc in list_documents(user["id"], trashed=True)):
        raise HTTPException(404, "Document not found.")

    get_collection().delete(where={"document_id": document_id})
    for path in UPLOAD_DIR.glob(f"{document_id}.*"):
        path.unlink()
    delete_document(document_id)
    return {"deleted": document_id}



from fastapi.responses import FileResponse


@router.get("/{document_id}/file")
def get_file(document_id: str, download: bool = False, user: dict = Depends(current_user)):
    doc = next((d for d in list_documents(user["id"]) if d["id"] == document_id), None)
    path = next(UPLOAD_DIR.glob(f"{document_id}.*"), None) if doc else None
    if not path:
        raise HTTPException(404, "File not found.")
    types = {".pdf": "application/pdf", ".txt": "text/plain; charset=utf-8"}
    media_type = types.get(path.suffix.lower())
    disposition = "inline" if media_type and not download else "attachment"
    return FileResponse(
        path,
        media_type=media_type or "application/octet-stream",
        filename=doc["filename"],
        content_disposition_type=disposition,
    )


from app.db.database import set_trashed


@router.get("/trash")
def get_trash(user: dict = Depends(current_user)):
    return list_documents(user["id"], trashed=True)


@router.delete("/trash/empty")
def empty_trash(user: dict = Depends(current_user)):
    for doc in list_documents(user["id"], trashed=True):
        remove_document(doc["id"], user)
    return {"emptied": True}


@router.delete("/{document_id}")
def move_to_trash(document_id: str, user: dict = Depends(current_user)):
    if not set_trashed(document_id, user["id"], True):
        raise HTTPException(404, "Document not found.")
    return {"trashed": document_id}


@router.post("/{document_id}/restore")
def restore(document_id: str, user: dict = Depends(current_user)):
    if not set_trashed(document_id, user["id"], False):
        raise HTTPException(404, "Document not found.")
    return {"restored": document_id}


from pydantic import BaseModel, Field

from app.db.database import rename_document


class Rename(BaseModel):
    name: str = Field(min_length=1, max_length=150)


@router.patch("/{document_id}")
def rename(document_id: str, body: Rename, user: dict = Depends(current_user)):
    doc = next((d for d in list_documents(user["id"]) if d["id"] == document_id), None)
    if not doc:
        raise HTTPException(404, "Document not found.")
    name = body.name.strip()
    if not name or "/" in name or "\\" in name:
        raise HTTPException(400, "Enter a valid file name.")
    extension = Path(doc["filename"]).suffix
    if not name.lower().endswith(extension.lower()):
        name += extension

    collection = get_collection()
    found = collection.get(where={"document_id": document_id}, include=["metadatas"])
    if found["ids"]:
        collection.update(
            ids=found["ids"],
            metadatas=[{**meta, "filename": name} for meta in found["metadatas"]],
        )
    rename_document(document_id, name)
    return {"id": document_id, "filename": name}
