# AI Life OS 🧠

**人生最適化アプリ14本のモノレポ**

AIと向き合う時代に「自分の時間・お金・メンタル・人間らしさ」をデータで可視化するツール群。  
すべて日本語UI。

---

## アプリ一覧

### Next.js アプリ（7本）

| アプリ | ポート | 概要 | 起動コマンド |
|--------|--------|------|-------------|
| [tensei](./tensei/) ✨ | 3001 | 異世界転生 AI ステータス生成 | `npm run tensei:dev` |
| [nigekiri](./nigekiri/) 🏝 | 3002 | FIRE までの残り年数計算 | `npm run nigekiri:dev` |
| [shachiku](./shachiku/) 💼 | 3003 | 社畜レベル診断（HP ゲージ） | `npm run shachiku:dev` |
| [kyomu](./kyomu/) ⌛ | 3004 | 人生の残り自由時間を可視化 | `npm run kyomu:dev` |
| [haijikan](./haijikan/) ⏱ | 3005 | SNS 時間をスキル習得時間に換算 | `npm run haijikan:dev` |
| [tenshoku](./tenshoku/) 📈 | 3006 | 転職ためらいの機会損失計算 | `npm run tenshoku:dev` |
| [ningen](./ningen/) 🧠 | 3007 | AI 時代の人間らしさクイズ | `npm run ningen:dev` |

### Python アプリ（7本）

| アプリ | タイプ | 概要 | 起動コマンド |
|--------|--------|------|-------------|
| [invoice_tool](./invoice_tool/) 🧾 | Streamlit | インボイス対応請求書 PDF 生成 | `streamlit run app.py` |
| [offkai_me](./offkai_me/) 🎉 | Streamlit | オフ会 LP 自動生成（Claude API） | `streamlit run app.py` |
| [tane](./tane/) 🌱 | Streamlit | 同じ問いを持つ人のサークル形成 | `streamlit run app.py` |
| [kanata](./kanata/) ✉️ | Streamlit | 10年後の自分からの手紙（Claude API） | `streamlit run app.py` |
| [koe](./koe/) 🎙 | FastAPI | 匿名音声マッチング（WebRTC） | `uvicorn main:app --port 8080` |
| [pulse](./pulse/) 📡 | Discord Bot | コミュニティ温度管理 AI 副管理人 | `python bot.py` |
| [synq](./synq/) 🤝 | LINE Bot | 週次目標宣言×アカウンタビリティ | `python bot.py` |

---

## クイックスタート

### Next.js アプリ

```bash
# 1. 各アプリの依存をインストール
cd tensei && npm install

# 2. ルートから起動（例: tensei）
cd ..
npm run tensei:dev
```

### Python アプリ

```bash
# 1. 仮想環境を作成・有効化
cd offkai_me
python3 -m venv venv && source venv/bin/activate

# 2. 依存をインストール
pip install -r requirements.txt

# 3. 環境変数を設定（API キーが必要なアプリのみ）
cp .env.example .env
# .env を編集して API キーを入力

# 4. 起動
streamlit run app.py
```

---

## 技術スタック

| カテゴリ | 技術 |
|----------|------|
| フロントエンド | Next.js / React / TypeScript / Tailwind CSS / Framer Motion |
| バックエンド | Streamlit / FastAPI / Python 3.9+ |
| AI | Claude API (claude-sonnet-4-6) / OpenAI 互換 API |
| データ | SQLite |
| Bot | discord.py / LINE Messaging API v3 |

---

## ディレクトリ構成

```
AI_Life_OS/
├── haijikan/       # Next.js — SNS 時間換算
├── kyomu/          # Next.js — 残り自由時間
├── nigekiri/       # Next.js — FIRE 計算
├── ningen/         # Next.js — 人間らしさクイズ
├── shachiku/       # Next.js — 社畜診断
├── tensei/         # Next.js — 異世界転生 AI
├── tenshoku/       # Next.js — 転職損失計算
├── invoice_tool/   # Python — 請求書生成
├── kanata/         # Python — 未来の自分からの手紙
├── koe/            # Python — 音声マッチング
├── offkai_me/      # Python — オフ会 LP 生成
├── pulse/          # Python — Discord Bot
├── synq/           # Python — LINE Bot
└── tane/           # Python — サークル形成
```
