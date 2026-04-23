"""
Tane — SQLite データ管理
"""

import sqlite3
import os
from datetime import datetime, date

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tane.db")


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS questions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                contact TEXT NOT NULL,
                question TEXT NOT NULL,
                category TEXT,
                circle_id INTEGER,
                submitted_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS circles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                theme TEXT NOT NULL,
                week_label TEXT NOT NULL,
                session_count INTEGER DEFAULT 0,
                status TEXT DEFAULT 'active',
                summary TEXT,
                created_at TEXT NOT NULL,
                ends_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS circle_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                circle_id INTEGER NOT NULL,
                session_number INTEGER NOT NULL,
                prompt TEXT NOT NULL,
                held_at TEXT
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS insights (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                circle_id INTEGER NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)


def save_question(name: str, contact: str, question: str, category: str = "") -> int:
    with get_conn() as conn:
        cur = conn.execute(
            """INSERT INTO questions (name, contact, question, category, submitted_at)
               VALUES (?, ?, ?, ?, ?)""",
            (name, contact, question, category, datetime.now().isoformat())
        )
        return cur.lastrowid


def get_unmatched_questions() -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM questions WHERE circle_id IS NULL ORDER BY submitted_at"
        ).fetchall()
    return [dict(r) for r in rows]


def get_all_questions(limit: int = 50) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM questions ORDER BY submitted_at DESC LIMIT ?", (limit,)
        ).fetchall()
    return [dict(r) for r in rows]


def create_circle(theme: str, week_label: str, member_ids: list[int]) -> int:
    from datetime import timedelta
    ends_at = (date.today() + timedelta(weeks=3)).isoformat()
    with get_conn() as conn:
        cur = conn.execute(
            """INSERT INTO circles (theme, week_label, created_at, ends_at)
               VALUES (?, ?, ?, ?)""",
            (theme, week_label, datetime.now().isoformat(), ends_at)
        )
        circle_id = cur.lastrowid
        conn.executemany(
            "UPDATE questions SET circle_id = ? WHERE id = ?",
            [(circle_id, mid) for mid in member_ids]
        )
    return circle_id


def save_session_prompt(circle_id: int, session_number: int, prompt: str):
    with get_conn() as conn:
        conn.execute(
            """INSERT OR REPLACE INTO circle_sessions
               (circle_id, session_number, prompt, held_at)
               VALUES (?, ?, ?, ?)""",
            (circle_id, session_number, prompt, datetime.now().isoformat())
        )
        conn.execute(
            "UPDATE circles SET session_count = ? WHERE id = ?",
            (session_number, circle_id)
        )


def get_active_circles() -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM circles WHERE status = 'active' ORDER BY created_at DESC"
        ).fetchall()
    return [dict(r) for r in rows]


def get_circle_members(circle_id: int) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM questions WHERE circle_id = ?", (circle_id,)
        ).fetchall()
    return [dict(r) for r in rows]


def get_circle_sessions(circle_id: int) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM circle_sessions WHERE circle_id = ? ORDER BY session_number",
            (circle_id,)
        ).fetchall()
    return [dict(r) for r in rows]


def close_circle(circle_id: int, summary: str):
    with get_conn() as conn:
        conn.execute(
            "UPDATE circles SET status = 'closed', summary = ? WHERE id = ?",
            (summary, circle_id)
        )
        conn.execute(
            "INSERT INTO insights (circle_id, content, created_at) VALUES (?, ?, ?)",
            (circle_id, summary, datetime.now().isoformat())
        )


def get_stats() -> dict:
    with get_conn() as conn:
        total_q = conn.execute("SELECT COUNT(*) as c FROM questions").fetchone()["c"]
        total_c = conn.execute("SELECT COUNT(*) as c FROM circles").fetchone()["c"]
        active_c = conn.execute(
            "SELECT COUNT(*) as c FROM circles WHERE status='active'"
        ).fetchone()["c"]
        waiting = conn.execute(
            "SELECT COUNT(*) as c FROM questions WHERE circle_id IS NULL"
        ).fetchone()["c"]
    return {
        "total_questions": total_q,
        "total_circles": total_c,
        "active_circles": active_c,
        "waiting_questions": waiting,
    }


def current_week_label() -> str:
    today = date.today()
    return today.strftime("%Y-W%W")
