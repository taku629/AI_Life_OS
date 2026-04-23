"""
Koe — セッション履歴・トピック管理
"""

import sqlite3
import os
from datetime import datetime, date

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "koe.db")


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                duration_sec INTEGER DEFAULT 0,
                topic TEXT,
                both_want_again INTEGER DEFAULT 0,
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS daily_topics (
                date_str TEXT PRIMARY KEY,
                topic TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)


def save_session(session_id: str, duration_sec: int, topic: str, both_want_again: bool):
    with get_conn() as conn:
        conn.execute(
            """INSERT INTO sessions
               (session_id, duration_sec, topic, both_want_again, created_at)
               VALUES (?, ?, ?, ?, ?)""",
            (session_id, duration_sec, topic, int(both_want_again),
             datetime.now().isoformat())
        )


def get_today_topic() -> str | None:
    today = date.today().isoformat()
    with get_conn() as conn:
        row = conn.execute(
            "SELECT topic FROM daily_topics WHERE date_str = ?", (today,)
        ).fetchone()
    return row["topic"] if row else None


def save_today_topic(topic: str):
    today = date.today().isoformat()
    with get_conn() as conn:
        conn.execute(
            "INSERT OR REPLACE INTO daily_topics (date_str, topic, created_at) VALUES (?, ?, ?)",
            (today, topic, datetime.now().isoformat())
        )


def get_stats() -> dict:
    with get_conn() as conn:
        total = conn.execute("SELECT COUNT(*) as c FROM sessions").fetchone()["c"]
        want_again = conn.execute(
            "SELECT COUNT(*) as c FROM sessions WHERE both_want_again = 1"
        ).fetchone()["c"]
        avg_dur = conn.execute(
            "SELECT AVG(duration_sec) as a FROM sessions"
        ).fetchone()["a"] or 0
    return {
        "total_sessions": total,
        "want_again_count": want_again,
        "avg_duration_sec": int(avg_dur),
    }
