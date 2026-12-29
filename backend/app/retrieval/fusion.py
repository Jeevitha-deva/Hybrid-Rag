from app.retrieval import bm25, vector_store

RRF_K = 60


def reciprocal_rank_fusion(result_lists: list[list[dict]], k: int = RRF_K) -> list[dict]:
    scores = {}
    items = {}
    for results in result_lists:
        for rank, item in enumerate(results, start=1):
            scores[item["id"]] = scores.get(item["id"], 0) + 1 / (k + rank)
            items.setdefault(item["id"], item)

    ranked = sorted(scores, key=scores.get, reverse=True)
    return [{**items[chunk_id], "score": scores[chunk_id]} for chunk_id in ranked]


def hybrid_search(query: str, top_k: int = 20, document_ids: list[str] | None = None) -> list[dict]:
    dense = vector_store.search(query, top_k, document_ids)
    keyword = bm25.search(query, top_k, document_ids)
    return reciprocal_rank_fusion([dense, keyword])[:top_k]


