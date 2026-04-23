# Synq 🤝

**「今週やること」を宣言すると、同じ温度感の人と自動でペアになるLINE Bot**

一人では続かない勉強・個人開発・副業を、アカウンタビリティ・パートナーと一緒に続ける仕組みを自動で作ります。

---

## なぜ作ったか

AIが「相談相手・勉強相手」を代替する時代、本当に希少になるのは「人間に見てもらっている」という感覚。
モチベーション管理アプリは無数にあるが、**人間が見ている**という緊張感だけが行動を変える。

Synqは毎週月曜に「やること」を宣言し、金曜に「報告する」ループを、人間のパートナーと自動で作る。

---

## 機能

| 機能 | 説明 |
|---|---|
| 目標登録 | 「目標」と送ると今週のやることを登録 |
| 自動マッチング | Claude AIが相性スコアで最適なペアを選定 |
| 金曜リマインド | 未報告者に自動でリマインドメッセージ |
| 報告転送 | 報告がパートナーに届く + AI励ましメッセージ生成 |
| バッジ | 3週連続報告で「バディ継続」バッジ獲得 |
| 連続記録確認 | 「バッジ」で実績を確認 |

---

## セットアップ

### 1. LINE Developersでチャンネルを作成

1. [LINE Developers](https://developers.line.biz/) にアクセス
2. 「Messaging API」チャンネルを新規作成
3. 「チャンネルアクセストークン（長期）」を発行
4. 「チャンネルシークレット」を取得

### 2. 環境構築

```bash
cd synq
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# .env を編集
```

`.env` の内容：
```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxx
LINE_CHANNEL_ACCESS_TOKEN=（取得したトークン）
LINE_CHANNEL_SECRET=（チャンネルシークレット）
```

### 3. Webhook URLの設定

ローカル開発には ngrok を使用します：

```bash
# ngrokをインストール後
ngrok http 5000
# 表示された https://xxxx.ngrok.io/callback を LINE DevelopersのWebhook URLに設定
```

本番環境は Railway / Render に deploy します。

### 4. 起動

```bash
source venv/bin/activate
python bot.py
```

---

## ユーザーフロー

```
月曜:
  ユーザー → Bot: 「目標」
  Bot: 「今週やることを送ってください」
  ユーザー → Bot: 「個人開発のLPを完成させる」
  Bot: マッチング処理 → パートナーに通知

金曜:
  Bot → ユーザー: 「今週の報告を送ってください」
  ユーザー → Bot: 「報告」→ 進捗を送信
  Bot → パートナー: 報告内容 + AI励ましメッセージ
```

---

## 技術スタック

| 用途 | 技術 |
|---|---|
| Bot基盤 | LINE Messaging API v3 (line-bot-sdk) |
| Webサーバー | Flask |
| AIマッチング | Claude API (claude-haiku-4-5) |
| データ管理 | SQLite |
| スケジューラー | APScheduler |
| 言語 | Python 3.9+ |

---

## ファイル構成

```
synq/
├── bot.py       # Flask + LINE Bot ハンドラー + スケジューラー
├── matcher.py   # Claude API によるマッチング・励ましメッセージ生成
├── db.py        # SQLite（ユーザー・目標・ペア・バッジ管理）
└── .env         # APIキー・LINEトークン
```

---

## デプロイ（Railway推奨）

```bash
# railway.toml を作成
[build]
builder = "nixpacks"

[deploy]
startCommand = "python bot.py"
```

Railway に push → 環境変数を設定 → Webhook URLを LINE Developers に登録
