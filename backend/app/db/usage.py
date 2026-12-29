from contextlib import contextmanager
from contextvars import ContextVar

from app.db.database import connect

TOKENS = ContextVar("tokens", default=0)


def reset_tokens():
    TOKENS.set(0)


def track(response):
    usage = getattr(response, "usage_metadata", None)
    if usage:
        TOKENS.set(TOKENS.get() + (usage.total_token_count or 0))


def total_tokens():
    return TOKENS.get()


@contextmanager
def logs():
    with connect() as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS query_history (id INTEGER PRIMARY KEY AUTOINCREMENT, "
            "user_id TEXT, question TEXT, latency_ms INTEGER, abstained INTEGER, tokens INTEGER, "
            "created_at TEXT DEFAULT CURRENT_TIMESTAMP)"
        )
        conn.execute(
            "CREATE TABLE IF NOT EXISTS error_log (id INTEGER PRIMARY KEY AUTOINCREMENT, "
            "user_id TEXT, question TEXT, message TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"
        )
        yield conn


def save_query(user_id, question, latency_ms, abstained, tokens):
    with logs() as conn:
        conn.execute(
            "INSERT INTO query_history (user_id, question, latency_ms, abstained, tokens) "
            "VALUES (?, ?, ?, ?, ?)",
            (user_id, question, latency_ms, int(abstained), tokens),
        )


def save_error(user_id, question, message):
    with logs() as conn:
        conn.execute(
            "INSERT INTO error_log (user_id, question, message) VALUES (?, ?, ?)",
            (user_id, question, message),
        )


def history(user_id):
    with logs() as conn:
        queries = conn.execute(
            "SELECT * FROM query_history WHERE user_id = ? ORDER BY id DESC LIMIT 20", (user_id,)
        ).fetchall()
        errors = conn.execute(
            "SELECT * FROM error_log WHERE user_id = ? ORDER BY id DESC LIMIT 10", (user_id,)
        ).fetchall()
        total = conn.execute(
            "SELECT COALESCE(SUM(tokens), 0) FROM query_history WHERE user_id = ?", (user_id,)
        ).fetchone()[0]
    return {
        "queries": [dict(r) for r in queries],
        "errors": [dict(r) for r in errors],
        "total_tokens": total,
    }
