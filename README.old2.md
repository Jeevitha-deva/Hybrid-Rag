# Hybrid RAG Pipeline with Reranking LLM

A web app that answers questions from uploaded PDF, DOCX and TXT files and shows the sources.

## How it works
1. Upload: extract text and split it into chunks (default 200 words, 40 overlap).
2. Index: store BAAI/bge-small-en-v1.5 embeddings in ChromaDB.
3. Search: vector search and BM25 keyword search.
4. Fusion: Reciprocal Rank Fusion (k = 60).
5. Reranking: cross-encoder/ms-marco-MiniLM-L6-v2 picks the best 5 chunks.
6. Answer: Gemini answers from those chunks with citations, or says there is not enough evidence.

## Features
- Document upload, list and delete
- Chat with clickable citations and chat history
- Choose which documents to search
- Optional general answers (clearly labeled, no citations)
- Retrieval Inspector
- Evaluation (Hit Rate@5, MRR@5) and performance monitoring
- Chunk settings, dark/light theme, mobile layout

## Tech stack
React, Vite, Tailwind CSS, FastAPI, PyMuPDF, python-docx, Sentence Transformers, ChromaDB, rank-bm25, SQLite, Gemini API

## Setup (Windows)
Backend:

    cd backend
    python -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt

Create backend/.env (never share or commit it):

    GEMINI_API_KEY=your_key_here
    GEMINI_MODEL=gemini-3.5-flash-lite

Run the backend:

    .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload

Run the frontend in a second terminal:

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173

## Evaluation (8 questions, 2 PDFs)
| Method | Hit Rate@5 | MRR@5 | Avg time |
|---|---|---|---|
| Vector only | 88% | 0.750 | 32 ms |
| BM25 only | 100% | 0.754 | 25 ms |
| Hybrid (RRF) | 100% | 0.875 | 56 ms |
| Hybrid + Reranker | 100% | 0.854 | 2.3 s |

The test set is small, so these numbers are only an early indication.

## Limitations
- Follow-up questions do not use earlier chat messages.
- Scanned (image only) PDFs are not supported, because there is no OCR.
- The abstain threshold has not been tuned.
- Evaluation measures retrieval only, not answer accuracy.
