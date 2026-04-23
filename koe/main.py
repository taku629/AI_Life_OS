"""
Koe — FastAPI WebRTC シグナリングサーバー

プロトコル（WebSocket JSON）:
  Client→Server:
    {"type":"ready"}                    待機列に入る
    {"type":"offer",  "sdp":"..."}      WebRTC offer 転送依頼
    {"type":"answer", "sdp":"..."}      WebRTC answer 転送依頼
    {"type":"ice",    "candidate":{}}   ICE candidate 転送依頼
    {"type":"want_again"}               また話したい
    {"type":"leave"}                    退出

  Server→Client:
    {"type":"waiting"}                  待機中
    {"type":"matched","role":"initiator"|"receiver","topic":"..."}
    {"type":"offer",  "sdp":"..."}      転送された offer
    {"type":"answer", "sdp":"..."}      転送された answer
    {"type":"ice",    "candidate":{}}   転送された ICE
    {"type":"timeout"}                  5分経過
    {"type":"partner_left"}             相手が退出
    {"type":"reconnected"}              双方 want_again → 再接続

起動:
  uvicorn main:app --reload --host 0.0.0.0 --port 8080
"""

import asyncio
import json
import uuid
import logging
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv

import db
import topic as topic_module

load_dotenv()
db.init_db()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("koe")

app = FastAPI(title="Koe")

CALL_DURATION_SEC = 300   # 5分
STATIC_DIR = Path(__file__).parent / "static"

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


# ===== 接続管理 =====

class Connection:
    def __init__(self, ws: WebSocket, conn_id: str):
        self.ws       = ws
        self.id       = conn_id
        self.partner: Optional["Connection"] = None
        self.session_id: Optional[str]       = None
        self.want_again: bool                = False
        self.start_time: Optional[float]     = None

    async def send(self, data: dict):
        try:
            await self.ws.send_text(json.dumps(data, ensure_ascii=False))
        except Exception:
            pass


class ConnectionManager:
    def __init__(self):
        self._waiting: list[Connection] = []
        self._active:  dict[str, Connection] = {}  # conn_id → Connection

    def add(self, conn: Connection):
        self._active[conn.id] = conn

    def remove(self, conn: Connection):
        self._active.pop(conn.id, None)
        if conn in self._waiting:
            self._waiting.remove(conn)

    def enqueue(self, conn: Connection):
        if conn not in self._waiting:
            self._waiting.append(conn)

    def dequeue(self) -> Optional[Connection]:
        while self._waiting:
            c = self._waiting.pop(0)
            if c.id in self._active:   # まだ接続中か確認
                return c
        return None

    def pair(self, a: Connection, b: Connection):
        session_id = str(uuid.uuid4())[:8]
        a.partner = b
        b.partner = a
        a.session_id = b.session_id = session_id
        import time
        a.start_time = b.start_time = time.time()


manager = ConnectionManager()


# ===== ルート =====

@app.get("/")
async def index():
    html = (STATIC_DIR / "index.html").read_text(encoding="utf-8")
    return HTMLResponse(html)


@app.get("/api/topic")
async def get_topic():
    return {"topic": topic_module.get_daily_topic()}


@app.get("/api/stats")
async def get_stats():
    return db.get_stats()


# ===== WebSocket シグナリング =====

@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()
    conn_id = str(uuid.uuid4())[:8]
    conn    = Connection(ws, conn_id)
    manager.add(conn)
    logger.info(f"[{conn_id}] connected")

    try:
        async for raw in ws.iter_text():
            msg = json.loads(raw)
            mtype = msg.get("type")

            # 待機列に入る
            if mtype == "ready":
                partner = manager.dequeue()
                if partner:
                    manager.pair(conn, partner)
                    topic = topic_module.get_daily_topic()
                    await conn.send({
                        "type": "matched",
                        "role": "initiator",
                        "topic": topic,
                        "session_id": conn.session_id,
                    })
                    await partner.send({
                        "type": "matched",
                        "role": "receiver",
                        "topic": topic,
                        "session_id": conn.session_id,
                    })
                    logger.info(
                        f"[{conn_id}] ⟺ [{partner.id}] matched "
                        f"(session={conn.session_id})"
                    )
                    # 5分タイマー起動
                    asyncio.create_task(
                        _timeout_task(conn, partner, CALL_DURATION_SEC)
                    )
                else:
                    manager.enqueue(conn)
                    await conn.send({"type": "waiting"})
                    logger.info(f"[{conn_id}] waiting")

            # WebRTC シグナリング転送
            elif mtype in ("offer", "answer", "ice") and conn.partner:
                await conn.partner.send(msg)

            # また話したいボタン
            elif mtype == "want_again":
                conn.want_again = True
                if conn.partner and conn.partner.want_again:
                    # 双方が押した → 再接続
                    await conn.send({"type": "reconnected"})
                    await conn.partner.send({"type": "reconnected"})

            # 退出
            elif mtype == "leave":
                await _disconnect(conn)
                break

    except WebSocketDisconnect:
        logger.info(f"[{conn_id}] disconnected")
    finally:
        await _disconnect(conn)
        manager.remove(conn)


async def _disconnect(conn: Connection):
    """セッションを終了してパートナーに通知"""
    if conn.partner:
        partner = conn.partner
        partner.partner = None
        conn.partner    = None

        # 通話時間を記録
        import time
        if conn.start_time:
            duration = int(time.time() - conn.start_time)
            both_again = conn.want_again and partner.want_again
            try:
                db.save_session(
                    session_id=conn.session_id or "",
                    duration_sec=duration,
                    topic=topic_module.get_daily_topic(),
                    both_want_again=both_again,
                )
            except Exception:
                pass

        await partner.send({"type": "partner_left"})


async def _timeout_task(a: Connection, b: Connection, seconds: int):
    """5分後に両者に timeout を送信"""
    await asyncio.sleep(seconds)
    if a.partner is b:   # まだ繋がっていれば
        await a.send({"type": "timeout"})
        await b.send({"type": "timeout"})
        logger.info(f"[{a.id}⟺{b.id}] timeout after {seconds}s")
