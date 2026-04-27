# Tensei ✨

**職業・得意・弱点を入力するとAIが異世界転生ステータスを生成する**

「なろう系」の世界観でリアルの自分を異世界転生させ、チートスキル・デバフ・パーティー・初クエストを  
Claude 互換 AI がストリーミングで生成します。

---

## 機能

| 機能 | 説明 |
|------|------|
| 転生ステータス生成 | 職業・得意なこと・弱点から異世界設定を AI 生成 |
| レアリティ判定 | SSR / SR / R のバッジを自動付与 |
| ストリーミング応答 | 生成結果をリアルタイムで表示 |
| シェア機能 | 結果テキストをコピーしてシェア |
| リセット | 何度でも別の転生が試せる |

---

## セットアップ

```bash
cd tensei
npm install
cp .env.example .env
# .env を編集: AI_API_KEY などを設定
```

---

## 起動

```bash
npm run dev
```

→ `http://localhost:3001` をブラウザで開く

ルートから起動する場合:

```bash
npm run tensei:dev
```

---

## 技術スタック

| 用途 | 技術 |
|------|------|
| フレームワーク | Next.js (App Router) |
| UI | React + Tailwind CSS |
| アニメーション | Framer Motion |
| アイコン | Lucide React |
| AI 生成 | OpenAI 互換 API（ストリーミング） |
| 言語 | TypeScript |

---

## ファイル構成

```
tensei/
├── src/app/page.tsx           # メイン UI
├── src/app/layout.tsx         # レイアウト
└── src/app/api/tensei/route.ts # AI 生成 API ルート
```

---

## 環境変数

`.env.example` をコピーして `.env` を作成してください。

| 変数 | 説明 | デフォルト |
|------|------|-----------|
| `AI_BASE_URL` | OpenAI 互換 API のベース URL | `https://api.openai.com/v1` |
| `AI_API_KEY` | API キー（必須） | — |
| `AI_MODEL` | 使用モデル | `gpt-4o-mini` |
