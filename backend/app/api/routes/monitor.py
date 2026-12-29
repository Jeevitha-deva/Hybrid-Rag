from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.api.routes.auth import current_user
from app.db.metrics import set_rating, summary

router = APIRouter(prefix="/metrics", tags=["metrics"])


class Feedback(BaseModel):
    rating: Literal[1, -1]


@router.get("")
def read(user: dict = Depends(current_user)):
    return summary(user["id"])


@router.put("/{log_id}")
def rate(log_id: int, body: Feedback, user: dict = Depends(current_user)):
    if not set_rating(log_id, body.rating, user["id"]):
        raise HTTPException(404, "Log not found.")
    return {"saved": True}



from app.db.usage import history


@router.get("/history")
def read_history(user: dict = Depends(current_user)):
    return history(user["id"])


from pydantic import Field

from app.generation.judge import check_faithfulness


class Check(BaseModel):
    answer: str = Field(min_length=1, max_length=6000)
    sources: list[str] = Field(min_length=1, max_length=10)


@router.post("/faithfulness")
def faithfulness(body: Check, user: dict = Depends(current_user)):
    try:
        verdict = check_faithfulness(body.answer, body.sources)
    except Exception as error:
        print("Faithfulness error:", repr(error))
        raise HTTPException(502, "Could not check. Please try again.")
    if verdict is None or verdict.total_claims < 1:
        raise HTTPException(502, "Could not check this answer.")
    supported = max(0, min(verdict.supported_claims, verdict.total_claims))
    return {
        "supported": supported,
        "total": verdict.total_claims,
        "unsupported": verdict.unsupported,
    }
