from app.api.routes.auth import connect as auth_db
from app.db import database, metrics

with auth_db() as conn:
    user = conn.execute(
        "SELECT id, email FROM users WHERE email != 'test@example.com' "
        "ORDER BY created_at LIMIT 1"
    ).fetchone()

if not user:
    raise SystemExit("Create your own account in the app first, then run this again.")

for db, tables in ((database, ["documents", "conversation_messages"]), (metrics, ["query_logs"])):
    with db.connect() as conn:
        for table in tables:
            cursor = conn.execute(
                f"UPDATE {table} SET user_id = ? WHERE user_id IS NULL", (user["id"],)
            )
            print(table, "moved:", cursor.rowcount)
print("Old data now belongs to", user["email"])
