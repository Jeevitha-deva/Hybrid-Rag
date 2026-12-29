
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.routes import health, documents, chats
app = FastAPI(
    title=settings.APP_NAME,
    debug=settings.DEBUG
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(documents.router)
app.include_router(chats.router)


@app.get("/")
async def root():
    return {
        "message": "Welcome to Hybrid RAG Pipeline API"
    }

from app.api.routes import inspector
app.include_router(inspector.router)

from app.api.routes import evaluator
app.include_router(evaluator.router)

from app.api.routes import rag_config
app.include_router(rag_config.router)

from app.api.routes import monitor
app.include_router(monitor.router)

from app.api.routes import auth
app.include_router(auth.router)
