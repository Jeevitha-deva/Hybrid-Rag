from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.api.routes.auth import current_user
from app.core.rag_settings import load_settings, save_settings

router = APIRouter(prefix="/settings", tags=["settings"], dependencies=[Depends(current_user)])


class RagSettings(BaseModel):
    size: int = Field(ge=50, le=350)
    overlap: int = Field(ge=0, le=100)


@router.get("")
def read():
    return load_settings()


@router.put("")
def update(body: RagSettings):
    if body.overlap >= body.size:
        raise HTTPException(422, "Overlap must be smaller than chunk size.")
    return save_settings(body.size, body.overlap)

