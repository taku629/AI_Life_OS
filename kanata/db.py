"""
SQLite による手紙履歴管理
"""

import os
import sqlite3
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "kanata.db")


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS letters (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                age INTEGER NOT NULL,
                job TEXT NOT NULL,
                worries TEXT NOT NULL,
                dreams TEXT NOT NULL,
                excuses TEXT NOT NULL,
                tone TEXT NOT NULL,
                letter_text TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)


def save_letter(
    age: int,
    job: str,
    worries: str,
    dreams: str,
    excuses: str,
    tone: str,
    letter_text: str,
) -> int:
    with get_conn() as conn:
        cursor = conn.execute(
            """INSERT INTO letters
               (age, job, worries, dreams, excuses, tone, letter_text, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (age, job, worries, dreams, excuses, tone, letter_text, datetime.now().isoformat()),
        )
        return cursor.lastrowid


def list_letters(limit: int = 20) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM letters ORDER BY created_at DESC LIMIT ?", (limit,)
        ).fetchall()
    return [dict(r) for r in rows]


def delete_letter(letter_id: int):
    with get_conn() as conn:
        conn.execute("DELETE FROM letters WHERE id = ?", (letter_id,))
