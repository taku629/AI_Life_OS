"""
SQLite による作成履歴管理
"""

import sqlite3
import json
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data.db")


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                community_name TEXT NOT NULL,
                theme TEXT NOT NULL,
                location TEXT NOT NULL,
                participant_count TEXT NOT NULL,
                generated_json TEXT NOT NULL,
                html_path TEXT,
                created_at TEXT NOT NULL
            )
        """)


def save_event(community_name: str, theme: str, location: str,
               participant_count: str, generated: dict, html_path: str):
    with get_conn() as conn:
        conn.execute(
            """INSERT INTO events
               (community_name, theme, location, participant_count,
                generated_json, html_path, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (community_name, theme, location, participant_count,
             json.dumps(generated, ensure_ascii=False),
             html_path, datetime.now().isoformat())
        )


def list_events() -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM events ORDER BY created_at DESC"
        ).fetchall()
    return [dict(r) for r in rows]


def delete_event(event_id: int):
    with get_conn() as conn:
        conn.execute("DELETE FROM events WHERE id = ?", (event_id,))
