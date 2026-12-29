import hashlib
import secrets
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from pydantic import BaseModel, Field

router = APIRouter(prefix="/auth", tags=["auth"])
DB = Path(__file__).resolve().parents[3] / "data" / "app.db"
COOKIE = "session"
SESSION_SECONDS = 7 * 24 * 60 * 60
hasher = PasswordHasher()


@contextmanager
def connect():
    DB.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    try:
        with conn:
            conn.execute(
                """CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    created_at TEXT DEFAULT CURRENT_TIMESTAMP
                )"""
            )
            conn.execute(
                """CREATE TABLE IF NOT EXISTS sessions (
                    token_hash TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    expires_at INTEGER NOT NULL
                )"""
            )
            yield conn
    finally:
        conn.close()


class Login(BaseModel):
    email: str = Field(max_length=200, pattern=r"^\s*[^@\s]+@[^@\s]+\.[^@\s]+\s*$")
    password: str = Field(min_length=8, max_length=128)


class Register(Login):
    name: str = Field(min_length=1, max_length=60)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def start_session(response: Response, user_id: str) -> None:
    token = secrets.token_urlsafe(32)
    with connect() as conn:
        conn.execute("DELETE FROM sessions WHERE expires_at < ?", (int(time.time()),))
        conn.execute(
            "INSERT INTO sessions VALUES (?, ?, ?)",
            (token_hash(token), user_id, int(time.time()) + SESSION_SECONDS),
        )
    response.set_cookie(
        COOKIE, token, max_age=SESSION_SECONDS, httponly=True, samesite="lax"
    )


def current_user(session: str | None = Cookie(default=None)) -> dict:
    if session:
        with connect() as conn:
            row = conn.execute(
                "SELECT users.id, users.name, users.email FROM sessions "
                "JOIN users ON users.id = sessions.user_id "
                "WHERE sessions.token_hash = ? AND sessions.expires_at > ?",
                (token_hash(session), int(time.time())),
            ).fetchone()
        if row:
            return dict(row)
    raise HTTPException(401, "Please log in.")


@router.post("/register")
def register(body: Register, response: Response):
    user_id = uuid4().hex
    email = body.email.strip().lower()
    try:
        with connect() as conn:
            conn.execute(
                "INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)",
                (user_id, body.name.strip(), email, hasher.hash(body.password)),
            )
    except sqlite3.IntegrityError:
        raise HTTPException(409, "This email is already registered.")
    start_session(response, user_id)
    return {"id": user_id, "name": body.name.strip(), "email": email}


@router.post("/login")
def login(body: Login, response: Response):
    with connect() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ?", (body.email.strip().lower(),)
        ).fetchone()
    try:
        if not row:
            raise VerificationError()
        hasher.verify(row["password_hash"], body.password)
    except VerificationError:
        raise HTTPException(401, "Wrong email or password.")
    start_session(response, row["id"])
    return {"id": row["id"], "name": row["name"], "email": row["email"]}


@router.post("/logout")
def logout(response: Response, session: str | None = Cookie(default=None)):
    if session:
        with connect() as conn:
            conn.execute("DELETE FROM sessions WHERE token_hash = ?", (token_hash(session),))
    response.delete_cookie(COOKIE)
    return {"logged_out": True}


@router.get("/me")
def me(user: dict = Depends(current_user)):
    return user


class Forgot(BaseModel):
    email: str = Field(max_length=200)


class Reset(BaseModel):
    token: str = Field(min_length=10, max_length=100)
    password: str = Field(min_length=8, max_length=128)


def reset_table(conn):
    conn.execute(
        "CREATE TABLE IF NOT EXISTS password_resets "
        "(token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL)"
    )


@router.post("/forgot")
def forgot(body: Forgot):
    with connect() as conn:
        reset_table(conn)
        row = conn.execute(
            "SELECT id FROM users WHERE email = ?", (body.email.strip().lower(),)
        ).fetchone()
        if row:
            token = secrets.token_urlsafe(32)
            conn.execute("DELETE FROM password_resets WHERE user_id = ?", (row["id"],))
            conn.execute(
                "INSERT INTO password_resets VALUES (?, ?, ?)",
                (token_hash(token), row["id"], int(time.time()) + 15 * 60),
            )
            print(f"\nPassword reset link (15 minutes): http://localhost:5173/?reset={token}\n")
    return {"message": "If the email is registered, a reset link was created."}


@router.post("/reset")
def reset(body: Reset):
    with connect() as conn:
        reset_table(conn)
        row = conn.execute(
            "SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > ?",
            (token_hash(body.token), int(time.time())),
        ).fetchone()
        if not row:
            raise HTTPException(400, "This reset link is invalid or expired.")
        conn.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (hasher.hash(body.password), row["user_id"]),
        )
        conn.execute("DELETE FROM password_resets WHERE user_id = ?", (row["user_id"],))
        conn.execute("DELETE FROM sessions WHERE user_id = ?", (row["user_id"],))
    return {"message": "Password changed. Please log in."}


class Profile(BaseModel):
    name: str = Field(min_length=1, max_length=60)


class NewPassword(BaseModel):
    current: str = Field(min_length=8, max_length=128)
    new: str = Field(min_length=8, max_length=128)


@router.post("/profile")
def update_profile(body: Profile, user: dict = Depends(current_user)):
    name = body.name.strip()
    if not name:
        raise HTTPException(400, "Enter your name.")
    with connect() as conn:
        conn.execute("UPDATE users SET name = ? WHERE id = ?", (name, user["id"]))
    return {"message": "Name updated."}


@router.post("/password")
def change_password(body: NewPassword, user: dict = Depends(current_user),
                    session: str | None = Cookie(default=None)):
    with connect() as conn:
        row = conn.execute("SELECT password_hash FROM users WHERE id = ?", (user["id"],)).fetchone()
        try:
            hasher.verify(row["password_hash"], body.current)
        except VerificationError:
            raise HTTPException(400, "Current password is wrong.")
        conn.execute("UPDATE users SET password_hash = ? WHERE id = ?",
                     (hasher.hash(body.new), user["id"]))
        conn.execute("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?",
                     (user["id"], token_hash(session)))
    return {"message": "Password changed."}
