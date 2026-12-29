# Hybrid RAG Pipeline with Reranking LLM

Upload PDF, DOCX or TXT files and ask questions. Answers come with citations.

## Pipeline
Chunking -> Vector search (bge-small + ChromaDB) and BM25 -> Reciprocal Rank Fusion
-> Cross-encoder reranking -> Gemini answer with citations (abstains if evidence is weak).

## Features
Login, forgot password, profile, per-user data, document preview/download/rename/trash,
chat history, follow-up questions, copy/regenerate/stop/export, voice input and output,
emoji picker, light/dark theme, retrieval inspector, evaluation, monitoring.

## Setup (Windows PowerShell)
Backend:

    cd backend
    python -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt

Create backend\.env with GEMINI_API_KEY and GEMINI_MODEL. Never commit this file.

    .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload

Frontend (second terminal):

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173

## Evaluation (7 questions)
| Method | Recall@5 | nDCG@5 |
|---|---|---|
| Vector only | 86% | 0.804 |
| BM25 only | 86% | 0.804 |
| Hybrid (RRF) | 100% | 0.866 |
| Hybrid + Reranker | 100% | 0.876 |

## Limitations
- Built to run locally over http.
- Password reset link is printed in the backend terminal (no email server).
- Scanned PDFs are not supported (no OCR). DOCX has no preview.
- Faithfulness is judged by an AI, so it is an estimate. Answer correctness is not measured.
- Stop discards the answer, but the Gemini request still runs.
- The evaluation set is small.
