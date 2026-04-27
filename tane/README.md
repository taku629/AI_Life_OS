# Tane 🌱

**同じ問いを持つ人が3週間だけ深く話す — AIが作るサークル形成アプリ**

悩みや問いを投稿すると、Claude AI が共鳴しそうな人同士を自動でグループ化。  
3週間、週1回のセッションプロンプトで対話を深めます。

---

## コンセプト

> *tane（種）— seed*

「同じ問いを持つ人と話したい」という気持ちはあっても、場所がない。  
Tane は問いを「種」として、小さなサークルを自動で育てるツールです。

---

## 機能

| 機能 | 説明 |
|------|------|
| 問い投稿 | ニックネーム・連絡先・問いのテキストを投稿 |
| AI カテゴリ分類 | Claude AI が9カテゴリ（仕事・人間関係・生き方など）に自動分類 |
| サークル編成 | Claude AI が共鳴する悩みでグループ化（2〜5人） |
| セッションプロンプト生成 | 3週分の対話プロンプトを自動生成 |
| 週次スケジューラー | APScheduler で毎週月曜に自動マッチング実行 |
| 管理画面 | サークルの状況確認・手動マッチングトリガー |

---

## セットアップ

```bash
cd tane
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
```

ANTHROPIC_API_KEY を設定する場合（AI マッチングを有効化）:

```bash
echo "ANTHROPIC_API_KEY=sk-ant-xxxxxxxx" > .env
```

APIキーがない場合はルールベースのフォールバックで動作します。

---

## 起動

```bash
source venv/bin/activate
streamlit run app.py
```

→ `http://localhost:8501` をブラウザで開く

---

## 技術スタック

| 用途 | 技術 |
|------|------|
| UI | Streamlit |
| AI マッチング | Claude API (claude-sonnet-4-6) — オプション |
| データ管理 | SQLite |
| スケジューラー | APScheduler |
| 言語 | Python 3.9+ |

---

## ファイル構成

```
tane/
├── app.py              # Streamlit UI（問い投稿・サークル閲覧・管理）
├── circle_manager.py   # Claude API でカテゴリ分類・サークル編成・プロンプト生成
├── db.py               # SQLite（問い・サークル・セッション管理）
├── scheduler.py        # APScheduler 週次自動マッチング
└── requirements.txt
```

---

## 環境変数

| 変数 | 説明 | 必須 |
|------|------|------|
| `ANTHROPIC_API_KEY` | Anthropic API キー | オプション（未設定時はフォールバック動作） |
