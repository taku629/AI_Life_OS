"""
SQLiteを使った履歴・プロファイル管理
- sender_profiles: 自社情報のプリセット保存
- documents: 生成した請求書・見積書の履歴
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
            CREATE TABLE IF NOT EXISTS sender_profiles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                profile_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS documents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                doc_type TEXT NOT NULL,
                doc_number TEXT NOT NULL,
                client_name TEXT NOT NULL,
                total INTEGER NOT NULL,
                issue_date TEXT NOT NULL,
                data_json TEXT NOT NULL,
                pdf_path TEXT,
                created_at TEXT NOT NULL
            )
        """)


# --- Sender Profiles ---

def save_sender_profile(name: str, profile: dict):
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO sender_profiles (name, profile_json, created_at) VALUES (?, ?, ?)",
            (name, json.dumps(profile, ensure_ascii=False), datetime.now().isoformat())
        )


def list_sender_profiles() -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM sender_profiles ORDER BY created_at DESC").fetchall()
    return [dict(r) for r in rows]


def get_sender_profile(profile_id: int) -> dict | None:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM sender_profiles WHERE id = ?", (profile_id,)).fetchone()
    if row:
        return json.loads(row["profile_json"])
    return None


def delete_sender_profile(profile_id: int):
    with get_conn() as conn:
        conn.execute("DELETE FROM sender_profiles WHERE id = ?", (profile_id,))


# --- Documents ---

def save_document(doc_type: str, data: dict, pdf_path: str, total: int):
    client = data.get("client", {})
    client_name = client.get("company") or client.get("name", "")
    with get_conn() as conn:
        conn.execute(
            """INSERT INTO documents
               (doc_type, doc_number, client_name, total, issue_date, data_json, pdf_path, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                doc_type,
                data.get("doc_number", ""),
                client_name,
                total,
                data.get("issue_date", ""),
                json.dumps(data, ensure_ascii=False),
                pdf_path,
                datetime.now().isoformat(),
            )
        )


def list_documents(doc_type: str | None = None) -> list[dict]:
    with get_conn() as conn:
        if doc_type:
            rows = conn.execute(
                "SELECT * FROM documents WHERE doc_type = ? ORDER BY created_at DESC",
                (doc_type,)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM documents ORDER BY created_at DESC"
            ).fetchall()
    return [dict(r) for r in rows]


def get_document(doc_id: int) -> dict | None:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM documents WHERE id = ?", (doc_id,)).fetchone()
    if row:
        d = dict(row)
        d["data"] = json.loads(d["data_json"])
        return d
    return None


def delete_document(doc_id: int):
    with get_conn() as conn:
        conn.execute("DELETE FROM documents WHERE id = ?", (doc_id,))
