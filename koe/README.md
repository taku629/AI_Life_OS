# Koe 🎙

**声だけ・5分・完全匿名のランダム音声マッチングアプリ**

ボタンを押すと見知らぬ誰かと5分間だけ繋がる。プロフィールなし・名前なし・会話は残らない。

---

## コンセプト

AIの音声が完璧になるほど、「本物の人間の声」の価値が上がる。  
テキストSNSで疲れた人が、匿名の声で本音を話せる場を作る。

5分で自動終了する設計が「安全さ」と「没入感」を同時に生む。

---

## 技術スタック

| 用途 | 技術 |
|---|---|
| シグナリングサーバー | FastAPI + WebSocket |
| リアルタイム音声 | WebRTC (P2P) |
| フロントエンド | Vanilla HTML/JS |
| AIトピック生成 | Claude API (claude-haiku) |
| データ管理 | SQLite |

---

## セットアップ

```bash
cd koe
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# ANTHROPIC_API_KEY を設定（任意：なくてもフォールバックトピックが使われる）
```

---

## 起動

```bash
source venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8080 --reload
```

→ `http://localhost:8080` をブラウザで開く

2つのタブ（または異なるブラウザ）で開いて両方「話し相手を探す」を押すと接続できます。

---

## 本番デプロイ

```bash
# Railway / Render の場合
uvicorn main:app --host 0.0.0.0 --port $PORT
```

**注意**: 異なるネットワーク間の接続にはTURNサーバーが必要です。  
Twilioの無料TURN（開発用）を使う場合は `ICE_SERVERS` に追加してください。

---

## ファイル構成

```
koe/
├── main.py        # FastAPI + WebSocket シグナリングサーバー
├── topic.py       # Claude API で今日のお題を生成
├── db.py          # SQLite セッション履歴管理
├── static/
│   └── index.html # WebRTC クライアント（フロントエンド）
└── .env           # APIキー
```
