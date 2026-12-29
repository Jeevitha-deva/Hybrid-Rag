from math import log2
from time import perf_counter

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.api.routes.auth import current_user
from app.db.database import list_documents
from app.retrieval import bm25, vector_store
from app.retrieval.fusion import reciprocal_rank_fusion
from app.retrieval.reranker import rerank

router = APIRouter(prefix="/evaluate", tags=["evaluate"])
METHODS = ["Vector only", "BM25 only", "Hybrid (RRF)", "Hybrid + Reranker"]


class Case(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    document_id: str
    page: int = Field(ge=1)


class Cases(BaseModel):
    cases: list[Case] = Field(min_length=1, max_length=50)


def timed(function, *args):
    start = perf_counter()
    result = function(*args)
    return result, (perf_counter() - start) * 1000


def find_rank(results, case):
    for rank, item in enumerate(results[:5], start=1):
        if item["document_id"] == case.document_id and item["page"] == case.page:
            return rank
    return None


@router.post("")
def evaluate(body: Cases, user: dict = Depends(current_user)):
    allowed = [doc["id"] for doc in list_documents(user["id"])]
    if not allowed:
        raise HTTPException(400, "Upload a document first.")
    # Load the models first so that loading time is not counted
    rerank("warm up", vector_store.search("warm up", 1, allowed), 1)

    ranks = [[] for _ in METHODS]
    times = [[] for _ in METHODS]
    for case in body.cases:
        dense, dense_ms = timed(vector_store.search, case.question, 20, allowed)
        keyword, keyword_ms = timed(bm25.search, case.question, 20, allowed)
        fused, fused_ms = timed(reciprocal_rank_fusion, [dense, keyword])
        reranked, rerank_ms = timed(rerank, case.question, fused[:20], 5)
        hybrid_ms = dense_ms + keyword_ms + fused_ms
        outputs = [dense, keyword, fused, reranked]
        durations = [dense_ms, keyword_ms, hybrid_ms, hybrid_ms + rerank_ms]
        for i, (results, ms) in enumerate(zip(outputs, durations)):
            ranks[i].append(find_rank(results, case))
            times[i].append(ms)

    total = len(body.cases)
    return {
        "methods": [
            {
                "name": name,
                "hit_rate": sum(r is not None for r in ranks[i]) / total,
                "mrr": sum(1 / r for r in ranks[i] if r) / total,
                "recall1": sum(r == 1 for r in ranks[i]) / total,
                "recall3": sum(r is not None and r <= 3 for r in ranks[i]) / total,
                "ndcg": sum(1 / log2(r + 1) for r in ranks[i] if r) / total,
                "avg_ms": round(sum(times[i]) / total),
            }
            for i, name in enumerate(METHODS)
        ],
        "questions": [
            {"question": case.question, "ranks": [ranks[i][n] for i in range(len(METHODS))]}
            for n, case in enumerate(body.cases)
        ],
    }


