import sqlite3
from contextlib import contextmanager
from pathlib import Path

DB = Path(__file__).resolve().parents[2] / "data" / "app.db"


@contextmanager
def connect():
    DB.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB)
    try:
        with conn:
            conn.execute(
                """CREATE TABLE IF NOT EXISTS query_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    latency_ms INTEGER NOT NULL,
                    abstained INTEGER NOT NULL,
                    rating INTEGER,
                    created_at TEXT DEFAULT CURRENT_TIMESTAMP
                )"""
            )
            columns = [r[1] for r in conn.execute("PRAGMA table_info(query_logs)")]
            if "user_id" not in columns:
                conn.execute("ALTER TABLE query_logs ADD COLUMN user_id TEXT")
            yield conn
    finally:
        conn.close()


def log_query(latency_ms: int, abstained: bool, user_id: str | None = None) -> int:
    with connect() as conn:
        cursor = conn.execute(
            "INSERT INTO query_logs (latency_ms, abstained, user_id) VALUES (?, ?, ?)",
            (latency_ms, int(abstained), user_id),
        )
        return cursor.lastrowid


def set_rating(log_id: int, rating: int, user_id: str) -> bool:
    with connect() as conn:
        cursor = conn.execute("UPDATE query_logs SET rating = ? WHERE id = ? AND user_id = ?", (rating, log_id, user_id))
        return cursor.rowcount > 0


def summary(user_id: str) -> dict:
    with connect() as conn:
        row = conn.execute(
            "SELECT COUNT(*), AVG(latency_ms), SUM(abstained), "
            "SUM(rating = 1), SUM(rating = -1) FROM query_logs WHERE user_id = ?", (user_id,)
        ).fetchone()
    return {
        "questions": row[0],
        "avg_ms": round(row[1] or 0),
        "abstained": row[2] or 0,
        "helpful": row[3] or 0,
        "not_helpful": row[4] or 0,
    }


