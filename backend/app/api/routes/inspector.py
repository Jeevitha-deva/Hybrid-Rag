from time import perf_counter

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.api.routes.auth import current_user
from app.db.database import list_documents
from app.generation.generator import ABSTAIN_THRESHOLD
from app.retrieval import bm25, vector_store
from app.retrieval.fusion import reciprocal_rank_fusion
from app.retrieval.reranker import rerank

router = APIRouter(prefix="/inspect", tags=["inspect"])
NAMES = ["1. Vector search", "2. BM25 keyword search", "3. RRF fusion",
         "4. Cross-encoder reranking"]


class Query(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    document_ids: list[str] | None = None


def timed(function, *args):
    start = perf_counter()
    result = function(*args)
    return result, round((perf_counter() - start) * 1000)


@router.post("")
def inspect(body: Query, user: dict = Depends(current_user)):
    allowed = [doc["id"] for doc in list_documents(user["id"])]
    if body.document_ids:
        allowed = [i for i in body.document_ids if i in allowed]
    if not allowed:
        return {
            "threshold": ABSTAIN_THRESHOLD,
            "stages": [{"name": n, "ms": 0, "results": []} for n in NAMES],
        }

    dense, dense_ms = timed(vector_store.search, body.question, 20, allowed)
    keyword, keyword_ms = timed(bm25.search, body.question, 20, allowed)
    fused, fused_ms = timed(reciprocal_rank_fusion, [dense, keyword])
    fused = fused[:20]
    reranked, rerank_ms = timed(rerank, body.question, fused, 5)
    fused_ids = [item["id"] for item in fused]
    reranked = [{**item, "fused_rank": fused_ids.index(item["id"]) + 1} for item in reranked]
    results = [dense[:5], keyword[:5], fused[:5], reranked]
    times = [dense_ms, keyword_ms, fused_ms, rerank_ms]
    return {
        "threshold": ABSTAIN_THRESHOLD,
        "stages": [
            {"name": n, "ms": ms, "results": r}
            for n, ms, r in zip(NAMES, times, results)
        ],
    }
