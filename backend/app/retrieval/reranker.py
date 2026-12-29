from functools import lru_cache

from sentence_transformers import CrossEncoder

from app.retrieval.fusion import hybrid_search

MODEL_NAME = "cross-encoder/ms-marco-MiniLM-L6-v2"


@lru_cache
def get_reranker():
    return CrossEncoder(MODEL_NAME)


def rerank(query: str, results: list[dict], top_n: int = 5) -> list[dict]:
    if not results:
        return []

    scores = get_reranker().predict([(query, result["text"]) for result in results])
    scored = [{**result, "score": float(score)} for result, score in zip(results, scores)]
    return sorted(scored, key=lambda result: result["score"], reverse=True)[:top_n]


def retrieve(query: str, top_n: int = 5, document_ids: list[str] | None = None) -> list[dict]:
    return rerank(query, hybrid_search(query, 20, document_ids), top_n)

