from functools import lru_cache
from pathlib import Path

import chromadb
from sentence_transformers import SentenceTransformer

MODEL_NAME = "BAAI/bge-small-en-v1.5"
QUERY_PREFIX = "Represent this sentence for searching relevant passages: "
CHROMA_DIR = Path(__file__).resolve().parents[2] / "data" / "chroma"


@lru_cache
def get_model():
    return SentenceTransformer(MODEL_NAME)


@lru_cache
def get_collection():
    client = chromadb.PersistentClient(path=str(CHROMA_DIR))
    return client.get_or_create_collection("chunks", metadata={"hnsw:space": "cosine"})


def add_chunks(document_id: str, filename: str, chunks: list[dict]) -> None:
    texts = [chunk["text"] for chunk in chunks]
    embeddings = get_model().encode(texts, normalize_embeddings=True).tolist()
    get_collection().upsert(
        ids=[f"{document_id}:{chunk['index']}" for chunk in chunks],
        documents=texts,
        embeddings=embeddings,
        metadatas=[
            {
                "document_id": document_id,
                "filename": filename,
                "page": chunk["page"] or 0,  # 0 means no page number
                "location": chunk["location"],
            }
            for chunk in chunks
        ],
    )


def search(query: str, top_k: int = 20, document_ids: list[str] | None = None) -> list[dict]:
    collection = get_collection()
    if collection.count() == 0:
        return []

    embedding = get_model().encode([QUERY_PREFIX + query], normalize_embeddings=True).tolist()
    where = {"document_id": {"$in": document_ids}} if document_ids else None
    found = collection.query(query_embeddings=embedding, n_results=min(top_k, collection.count()), where=where)
    return [
        {"id": chunk_id, "text": text, "score": 1 - distance, **metadata}
        for chunk_id, text, metadata, distance in zip(
            found["ids"][0], found["documents"][0], found["metadatas"][0], found["distances"][0]
        )
    ]

