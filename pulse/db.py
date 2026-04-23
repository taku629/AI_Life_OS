"""
Pulse — SQLite によるDiscordコミュニティ活動記録
"""

import sqlite3
import os
from datetime import datetime, timedelta

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "pulse.db")


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        # サーバー設定
        conn.execute("""
            CREATE TABLE IF NOT EXISTS servers (
                guild_id TEXT PRIMARY KEY,
                guild_name TEXT,
                admin_channel_id TEXT,
                highlight_channel_id TEXT,
                welcome_channel_id TEXT,
                joined_at TEXT NOT NULL
            )
        """)
        # メッセージ活動記録
        conn.execute("""
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                guild_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                user_name TEXT NOT NULL,
                channel_id TEXT NOT NULL,
                channel_name TEXT NOT NULL,
                content_len INTEGER NOT NULL,
                has_reaction INTEGER DEFAULT 0,
                reaction_count INTEGER DEFAULT 0,
                created_at TEXT NOT NULL
            )
        """)
        # メンバー記録
        conn.execute("""
            CREATE TABLE IF NOT EXISTS members (
                guild_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                user_name TEXT NOT NULL,
                joined_at TEXT,
                last_active_at TEXT,
                total_messages INTEGER DEFAULT 0,
                PRIMARY KEY (guild_id, user_id)
            )
        """)
        # ハイライト記録（重複送信防止）
        conn.execute("""
            CREATE TABLE IF NOT EXISTS highlights (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                guild_id TEXT NOT NULL,
                week_label TEXT NOT NULL,
                content TEXT NOT NULL,
                sent_at TEXT NOT NULL
            )
        """)


def current_week_label() -> str:
    now = datetime.now()
    return f"{now.year}-W{now.isocalendar()[1]:02d}"


# ===== Servers =====

def upsert_server(guild_id: str, guild_name: str):
    with get_conn() as conn:
        existing = conn.execute(
            "SELECT guild_id FROM servers WHERE guild_id = ?", (guild_id,)
        ).fetchone()
        if not existing:
            conn.execute(
                "INSERT INTO servers (guild_id, guild_name, joined_at) VALUES (?, ?, ?)",
                (guild_id, guild_name, datetime.now().isoformat())
            )
        else:
            conn.execute(
                "UPDATE servers SET guild_name = ? WHERE guild_id = ?",
                (guild_name, guild_id)
            )


def update_server_config(guild_id: str, **kwargs):
    allowed = {"admin_channel_id", "highlight_channel_id", "welcome_channel_id"}
    updates = {k: v for k, v in kwargs.items() if k in allowed}
    if not updates:
        return
    set_clause = ", ".join(f"{k} = ?" for k in updates)
    values = list(updates.values()) + [guild_id]
    with get_conn() as conn:
        conn.execute(f"UPDATE servers SET {set_clause} WHERE guild_id = ?", values)


def get_server(guild_id: str) -> dict | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM servers WHERE guild_id = ?", (guild_id,)
        ).fetchone()
    return dict(row) if row else None


def get_all_servers() -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM servers").fetchall()
    return [dict(r) for r in rows]


# ===== Members =====

def upsert_member(guild_id: str, user_id: str, user_name: str, joined_at: str = None):
    with get_conn() as conn:
        existing = conn.execute(
            "SELECT user_id FROM members WHERE guild_id = ? AND user_id = ?",
            (guild_id, user_id)
        ).fetchone()
        if not existing:
            conn.execute(
                """INSERT INTO members
                   (guild_id, user_id, user_name, joined_at, last_active_at, total_messages)
                   VALUES (?, ?, ?, ?, ?, 0)""",
                (guild_id, user_id, user_name, joined_at or datetime.now().isoformat(),
                 datetime.now().isoformat())
            )
        else:
            conn.execute(
                "UPDATE members SET user_name = ? WHERE guild_id = ? AND user_id = ?",
                (user_name, guild_id, user_id)
            )


def update_member_activity(guild_id: str, user_id: str):
    with get_conn() as conn:
        conn.execute(
            """UPDATE members
               SET last_active_at = ?, total_messages = total_messages + 1
               WHERE guild_id = ? AND user_id = ?""",
            (datetime.now().isoformat(), guild_id, user_id)
        )


def get_silent_members(guild_id: str, days: int = 14) -> list[dict]:
    """最終発言がdays日以上前のメンバーを返す"""
    threshold = (datetime.now() - timedelta(days=days)).isoformat()
    with get_conn() as conn:
        rows = conn.execute(
            """SELECT * FROM members
               WHERE guild_id = ? AND last_active_at < ? AND total_messages > 0
               ORDER BY last_active_at ASC
               LIMIT 10""",
            (guild_id, threshold)
        ).fetchall()
    return [dict(r) for r in rows]


def get_top_active_members(guild_id: str, days: int = 7, limit: int = 5) -> list[dict]:
    """直近days日間で最も活発なメンバーを返す"""
    since = (datetime.now() - timedelta(days=days)).isoformat()
    with get_conn() as conn:
        rows = conn.execute(
            """SELECT user_id, user_name, COUNT(*) as msg_count
               FROM messages
               WHERE guild_id = ? AND created_at >= ?
               GROUP BY user_id
               ORDER BY msg_count DESC
               LIMIT ?""",
            (guild_id, since, limit)
        ).fetchall()
    return [dict(r) for r in rows]


# ===== Messages =====

def record_message(guild_id: str, user_id: str, user_name: str,
                   channel_id: str, channel_name: str, content_len: int):
    with get_conn() as conn:
        conn.execute(
            """INSERT INTO messages
               (guild_id, user_id, user_name, channel_id, channel_name,
                content_len, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (guild_id, user_id, user_name, channel_id, channel_name,
             content_len, datetime.now().isoformat())
        )
    update_member_activity(guild_id, user_id)


def get_weekly_stats(guild_id: str, days: int = 7) -> dict:
    """直近days日間の統計を返す"""
    since = (datetime.now() - timedelta(days=days)).isoformat()
    with get_conn() as conn:
        total = conn.execute(
            "SELECT COUNT(*) as cnt FROM messages WHERE guild_id = ? AND created_at >= ?",
            (guild_id, since)
        ).fetchone()["cnt"]

        unique_users = conn.execute(
            "SELECT COUNT(DISTINCT user_id) as cnt FROM messages WHERE guild_id = ? AND created_at >= ?",
            (guild_id, since)
        ).fetchone()["cnt"]

        active_channels = conn.execute(
            """SELECT channel_name, COUNT(*) as cnt
               FROM messages WHERE guild_id = ? AND created_at >= ?
               GROUP BY channel_id ORDER BY cnt DESC LIMIT 3""",
            (guild_id, since)
        ).fetchall()

    return {
        "total_messages": total,
        "unique_users": unique_users,
        "active_channels": [dict(r) for r in active_channels],
    }


# ===== Highlights =====

def already_highlighted(guild_id: str, week_label: str) -> bool:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id FROM highlights WHERE guild_id = ? AND week_label = ?",
            (guild_id, week_label)
        ).fetchone()
    return row is not None


def save_highlight(guild_id: str, week_label: str, content: str):
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO highlights (guild_id, week_label, content, sent_at) VALUES (?, ?, ?, ?)",
            (guild_id, week_label, content, datetime.now().isoformat())
        )
