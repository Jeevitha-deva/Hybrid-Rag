import json
import sqlite3
from contextlib import contextmanager
from pathlib import Path

DB_PATH = Path(__file__).resolve().parents[2] / "data" / "app.db"


def add_user_column(conn, table):
    columns = [row[1] for row in conn.execute(f"PRAGMA table_info({table})")]
    if "user_id" not in columns:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN user_id TEXT")


@contextmanager
def connect():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        with conn:
            conn.execute(
                """CREATE TABLE IF NOT EXISTS documents (
                    id TEXT PRIMARY KEY,
                    filename TEXT NOT NULL,
                    chunks INTEGER NOT NULL,
                    uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP
                )"""
            )
            conn.execute(
                """CREATE TABLE IF NOT EXISTS conversation_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    conversation_id TEXT NOT NULL,
                    question TEXT NOT NULL,
                    answer TEXT NOT NULL,
                    abstained INTEGER NOT NULL,
                    citations TEXT NOT NULL,
                    created_at TEXT DEFAULT CURRENT_TIMESTAMP
                )"""
            )
            add_user_column(conn, "documents")
            add_user_column(conn, "conversation_messages")
            if "deleted_at" not in [r[1] for r in conn.execute("PRAGMA table_info(documents)")]:
                conn.execute("ALTER TABLE documents ADD COLUMN deleted_at TEXT")
            yield conn
    finally:
        conn.close()


def add_document(document_id, filename, chunks, user_id=None):
    with connect() as conn:
        conn.execute(
            "INSERT INTO documents (id, filename, chunks, user_id) VALUES (?, ?, ?, ?)",
            (document_id, filename, chunks, user_id),
        )


def list_documents(user_id=None, trashed=False):
    query = "SELECT id, filename, chunks, uploaded_at, deleted_at FROM documents WHERE deleted_at IS " + ("NOT NULL" if trashed else "NULL")
    values = ()
    if user_id is not None:
        query += " AND user_id = ?"
        values = (user_id,)
    with connect() as conn:
        rows = conn.execute(query + " ORDER BY uploaded_at DESC", values).fetchall()
        return [dict(row) for row in rows]


def delete_document(document_id):
    with connect() as conn:
        cursor = conn.execute("DELETE FROM documents WHERE id = ?", (document_id,))
        return cursor.rowcount > 0


def add_chat(conversation_id, question, result, user_id):
    with connect() as conn:
        conn.execute(
            "INSERT INTO conversation_messages "
            "(conversation_id, question, answer, abstained, citations, user_id) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (conversation_id, question, result["answer"],
             int(result["abstained"]), json.dumps(result["citations"]), user_id),
        )


def owned_by_other(conversation_id, user_id):
    with connect() as conn:
        row = conn.execute(
            "SELECT 1 FROM conversation_messages "
            "WHERE conversation_id = ? AND user_id IS NOT ?",
            (conversation_id, user_id),
        ).fetchone()
    return row is not None


def list_conversations(user_id):
    with connect() as conn:
        rows = conn.execute(
            "SELECT conversation_id, question FROM conversation_messages "
            "WHERE id IN (SELECT MIN(id) FROM conversation_messages "
            "WHERE user_id = ? GROUP BY conversation_id) ORDER BY id DESC",
            (user_id,),
        ).fetchall()
    return [{"id": r[0], "title": r[1]} for r in rows]


def get_messages(conversation_id, user_id):
    with connect() as conn:
        rows = conn.execute(
            "SELECT question, answer, abstained, citations, created_at "
            "FROM conversation_messages "
            "WHERE conversation_id = ? AND user_id = ? ORDER BY id",
            (conversation_id, user_id),
        ).fetchall()
    return [
        {"question": r[0], "answer": r[1], "abstained": bool(r[2]),
         "citations": json.loads(r[3]), "created_at": r[4]}
        for r in rows
    ]


def delete_conversation(conversation_id, user_id):
    with connect() as conn:
        cursor = conn.execute(
            "DELETE FROM conversation_messages "
            "WHERE conversation_id = ? AND user_id = ?",
            (conversation_id, user_id),
        )
        return cursor.rowcount > 0


def set_trashed(document_id, user_id, trashed):
    value = "CURRENT_TIMESTAMP" if trashed else "NULL"
    with connect() as conn:
        cursor = conn.execute(
            f"UPDATE documents SET deleted_at = {value} WHERE id = ? AND user_id = ?",
            (document_id, user_id),
        )
        return cursor.rowcount > 0


def rename_document(document_id, filename):
    with connect() as conn:
        conn.execute("UPDATE documents SET filename = ? WHERE id = ?", (filename, document_id))


def titles_table(conn):
    conn.execute(
        "CREATE TABLE IF NOT EXISTS conversation_titles "
        "(conversation_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL)"
    )


def get_titles(user_id):
    with connect() as conn:
        titles_table(conn)
        rows = conn.execute(
            "SELECT conversation_id, title FROM conversation_titles WHERE user_id = ?",
            (user_id,),
        ).fetchall()
    return {r[0]: r[1] for r in rows}


def set_title(conversation_id, user_id, title):
    with connect() as conn:
        titles_table(conn)
        conn.execute(
            "INSERT OR REPLACE INTO conversation_titles VALUES (?, ?, ?)",
            (conversation_id, user_id, title),
        )


def delete_last_message(conversation_id, user_id):
    with connect() as conn:
        conn.execute(
            "DELETE FROM conversation_messages WHERE id = (SELECT MAX(id) "
            "FROM conversation_messages WHERE conversation_id = ? AND user_id = ?)",
            (conversation_id, user_id),
        )
