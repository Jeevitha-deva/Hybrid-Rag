from time import perf_counter
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.api.routes.auth import current_user
from app.db.database import (
    add_chat,
    delete_last_message,
    get_titles,
    set_title,
    delete_conversation,
    get_messages,
    list_conversations,
    list_documents,
    owned_by_other,
)
from app.db.metrics import log_query
from app.db.usage import reset_tokens, save_error, save_query, total_tokens
from app.generation.followup import standalone_question
from app.generation.general import general_answer
from app.generation.generator import answer_question

router = APIRouter(prefix="/chat", tags=["chat"])
CANCELLED = set()


class Question(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    conversation_id: str | None = None
    general: bool = False
    regenerate: bool = False
    request_id: str | None = Field(default=None, max_length=64)
    document_ids: list[str] | None = None


@router.post("/ask")
def ask(body: Question, user: dict = Depends(current_user)):
    start = perf_counter()
    reset_tokens()
    conversation_id = body.conversation_id or uuid4().hex
    if owned_by_other(conversation_id, user["id"]):
        raise HTTPException(404, "Conversation not found.")

    allowed = [doc["id"] for doc in list_documents(user["id"])]
    if body.document_ids:
        allowed = [i for i in body.document_ids if i in allowed]

    try:
        history = get_messages(conversation_id, user["id"])
        if body.regenerate:
            history = history[:-1]
        question = standalone_question(body.question, history)
        print("Searched as:", ascii(question))
        if allowed:
            result = answer_question(question, allowed)
        else:
            result = {
                "answer": "No documents to search. Please upload a document first.",
                "abstained": True,
                "citations": [],
            }
        if result["abstained"] and body.general:
            text = general_answer(question)
            result = {
                "answer": "General answer (not from your documents):\n\n" + text,
                "abstained": False,
                "citations": [],
            }
    except Exception as error:
        print("Chat error:", repr(error))
        save_error(user["id"], body.question, f"{type(error).__name__}: {str(error)[:200]}")
        raise HTTPException(502, "Could not generate an answer. Please try again.")

    key = (user["id"], body.request_id)
    if key in CANCELLED:
        CANCELLED.discard(key)
        return {"cancelled": True}
    if body.regenerate:
        delete_last_message(conversation_id, user["id"])
    add_chat(conversation_id, body.question, result, user["id"])
    latency_ms = round((perf_counter() - start) * 1000)
    log_id = log_query(latency_ms, result["abstained"], user["id"])
    save_query(user["id"], body.question, latency_ms, result["abstained"], total_tokens())
    return {**result, "conversation_id": conversation_id, "latency_ms": latency_ms, "log_id": log_id}


@router.get("/conversations")
def conversations(user: dict = Depends(current_user)):
    titles = get_titles(user["id"])
    return [
        {**chat, "title": titles.get(chat["id"], chat["title"])}
        for chat in list_conversations(user["id"])
    ]


@router.get("/conversations/{conversation_id}")
def conversation(conversation_id: str, user: dict = Depends(current_user)):
    return get_messages(conversation_id, user["id"])


@router.delete("/conversations/{conversation_id}")
def remove(conversation_id: str, user: dict = Depends(current_user)):
    if not delete_conversation(conversation_id, user["id"]):
        raise HTTPException(404, "Conversation not found.")
    return {"deleted": True}


class Title(BaseModel):
    title: str = Field(min_length=1, max_length=100)


@router.post("/stop/{request_id}")
def stop_question(request_id: str, user: dict = Depends(current_user)):
    CANCELLED.add((user["id"], request_id))
    return {"stopped": True}


@router.patch("/conversations/{conversation_id}")
def rename_chat(conversation_id: str, body: Title, user: dict = Depends(current_user)):
    if not get_messages(conversation_id, user["id"]):
        raise HTTPException(404, "Conversation not found.")
    set_title(conversation_id, user["id"], body.title.strip())
    return {"renamed": True}


