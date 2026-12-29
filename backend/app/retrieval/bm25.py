import re

from rank_bm25 import BM25Plus
from app.retrieval.vector_store import get_collection


def tokenize(text: str) -> list[str]:
    return re.findall(r"\w+", text.lower())


def search(query: str, top_k: int = 20, document_ids: list[str] | None = None) -> list[dict]:
    where = {"document_id": {"$in": document_ids}} if document_ids else None
    data = get_collection().get(where=where, include=["documents", "metadatas"])
    if not data["ids"]:
        return []

    corpus = [tokenize(text) for text in data["documents"]]
    query_words = tokenize(query)
    scores = BM25Plus(corpus).get_scores(query_words)
    ranked = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)

    return [
        {"id": data["ids"][i], "text": data["documents"][i], "score": float(scores[i]), **data["metadatas"][i]}
        for i in ranked
        if set(query_words) & set(corpus[i])  # keep only chunks sharing a word
    ][:top_k]


