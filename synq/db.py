"""
Synq — SQLite によるユーザー・目標・ペア管理
"""

import sqlite3
import json
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "synq.db")


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        # ユーザーテーブル
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                user_id TEXT PRIMARY KEY,
                display_name TEXT,
                state TEXT DEFAULT 'idle',
                registered_at TEXT NOT NULL
            )
        """)
        # 週次目標テーブル
        conn.execute("""
            CREATE TABLE IF NOT EXISTS goals (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                week_label TEXT NOT NULL,
                goal_text TEXT NOT NULL,
                category TEXT,
                reported INTEGER DEFAULT 0,
                report_text TEXT,
                created_at TEXT NOT NULL
            )
        """)
        # ペアリングテーブル
        conn.execute("""
            CREATE TABLE IF NOT EXISTS pairs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_a TEXT NOT NULL,
                user_b TEXT NOT NULL,
                week_label TEXT NOT NULL,
                score INTEGER DEFAULT 0,
                created_at TEXT NOT NULL
            )
        """)
        # バッジテーブル
        conn.execute("""
            CREATE TABLE IF NOT EXISTS badges (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                badge_type TEXT NOT NULL,
                earned_at TEXT NOT NULL
            )
        """)


def current_week_label() -> str:
    """例: '2026-W15'"""
    now = datetime.now()
    return f"{now.year}-W{now.isocalendar()[1]:02d}"


# ===== Users =====

def upsert_user(user_id: str, display_name: str = ""):
    with get_conn() as conn:
        existing = conn.execute(
            "SELECT user_id FROM users WHERE user_id = ?", (user_id,)
        ).fetchone()
        if existing:
            if display_name:
                conn.execute(
                    "UPDATE users SET display_name = ? WHERE user_id = ?",
                    (display_name, user_id)
                )
        else:
            conn.execute(
                "INSERT INTO users (user_id, display_name, state, registered_at) VALUES (?, ?, ?, ?)",
                (user_id, display_name, "idle", datetime.now().isoformat())
            )


def set_user_state(user_id: str, state: str):
    with get_conn() as conn:
        conn.execute("UPDATE users SET state = ? WHERE user_id = ?", (state, user_id))


def get_user_state(user_id: str) -> str:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT state FROM users WHERE user_id = ?", (user_id,)
        ).fetchone()
    return row["state"] if row else "idle"


def get_all_users() -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM users").fetchall()
    return [dict(r) for r in rows]


# ===== Goals =====

def save_goal(user_id: str, goal_text: str, category: str = "") -> int:
    week = current_week_label()
    with get_conn() as conn:
        cursor = conn.execute(
            """INSERT INTO goals (user_id, week_label, goal_text, category, created_at)
               VALUES (?, ?, ?, ?, ?)""",
            (user_id, week, goal_text, category, datetime.now().isoformat())
        )
        return cursor.lastrowid


def get_week_goal(user_id: str, week_label: str = None) -> dict | None:
    week = week_label or current_week_label()
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM goals WHERE user_id = ? AND week_label = ? ORDER BY id DESC LIMIT 1",
            (user_id, week)
        ).fetchone()
    return dict(row) if row else None


def submit_report(user_id: str, report_text: str, week_label: str = None):
    week = week_label or current_week_label()
    with get_conn() as conn:
        conn.execute(
            """UPDATE goals SET reported = 1, report_text = ?
               WHERE user_id = ? AND week_label = ?""",
            (report_text, user_id, week)
        )


def get_unmatched_goals(week_label: str = None) -> list[dict]:
    """ペアが未作成のゴールを持つユーザーを返す"""
    week = week_label or current_week_label()
    with get_conn() as conn:
        paired_users_a = conn.execute(
            "SELECT user_a FROM pairs WHERE week_label = ?", (week,)
        ).fetchall()
        paired_users_b = conn.execute(
            "SELECT user_b FROM pairs WHERE week_label = ?", (week,)
        ).fetchall()

        paired_ids = set()
        for r in paired_users_a:
            paired_ids.add(r["user_a"])
        for r in paired_users_b:
            paired_ids.add(r["user_b"])

        rows = conn.execute(
            "SELECT * FROM goals WHERE week_label = ?", (week,)
        ).fetchall()

    return [dict(r) for r in rows if r["user_id"] not in paired_ids]


def get_goals_pending_report(week_label: str = None) -> list[dict]:
    """報告未提出のゴールを返す"""
    week = week_label or current_week_label()
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM goals WHERE week_label = ? AND reported = 0",
            (week,)
        ).fetchall()
    return [dict(r) for r in rows]


# ===== Pairs =====

def create_pair(user_a: str, user_b: str, score: int = 0, week_label: str = None) -> int:
    week = week_label or current_week_label()
    with get_conn() as conn:
        cursor = conn.execute(
            "INSERT INTO pairs (user_a, user_b, week_label, score, created_at) VALUES (?, ?, ?, ?, ?)",
            (user_a, user_b, week, score, datetime.now().isoformat())
        )
        return cursor.lastrowid


def get_pair_for_user(user_id: str, week_label: str = None) -> dict | None:
    week = week_label or current_week_label()
    with get_conn() as conn:
        row = conn.execute(
            """SELECT * FROM pairs
               WHERE week_label = ? AND (user_a = ? OR user_b = ?)
               LIMIT 1""",
            (week, user_id, user_id)
        ).fetchone()
    return dict(row) if row else None


def get_partner_id(user_id: str, week_label: str = None) -> str | None:
    pair = get_pair_for_user(user_id, week_label)
    if not pair:
        return None
    return pair["user_b"] if pair["user_a"] == user_id else pair["user_a"]


def get_all_pairs(week_label: str = None) -> list[dict]:
    week = week_label or current_week_label()
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM pairs WHERE week_label = ?", (week,)
        ).fetchall()
    return [dict(r) for r in rows]


# ===== Badges =====

def award_badge(user_id: str, badge_type: str):
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO badges (user_id, badge_type, earned_at) VALUES (?, ?, ?)",
            (user_id, badge_type, datetime.now().isoformat())
        )


def count_badges(user_id: str, badge_type: str) -> int:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT COUNT(*) as cnt FROM badges WHERE user_id = ? AND badge_type = ?",
            (user_id, badge_type)
        ).fetchone()
    return row["cnt"] if row else 0


def get_consecutive_weeks(user_id: str) -> int:
    """連続して報告を提出した週数を返す"""
    with get_conn() as conn:
        rows = conn.execute(
            """SELECT week_label FROM goals
               WHERE user_id = ? AND reported = 1
               ORDER BY week_label DESC""",
            (user_id,)
        ).fetchall()
    return len(rows)
