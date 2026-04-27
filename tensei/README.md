# tensei ✨

**今の職業・年齢・性格を入力するとAIが「あなたの転生先」を生成する診断アプリ**

「もし異世界に転生したら、どんなチート能力を持つ何者になるか？」をAIが返す。

---

## コンセプト

なろう系小説の「転生もの」フォーマットを診断UIに落とし込む。  
レアリティ（SSR/SR/R）・チート能力・弱点・パーティメンバーまでAIが生成する。

---

## 機能

- 職業・年齢・性格を入力
- AI（Claude）が転生先・チートスキル・弱点・仲間・最初のクエストを生成
- レアリティ（SSR/SR/R）による演出の変化
- Xシェア機能

---

## 技術スタック

| 用途 | 技術 |
|---|---|
| フロントエンド | Next.js 15 / TypeScript |
| スタイリング | Tailwind CSS |
| アニメーション | Framer Motion |
| AI生成 | Claude API（`/api/tensei` route handler） |

---

## セットアップ

```bash
cd tensei
npm install
cp .env.local.example .env.local  # または .env.local を作成
# ANTHROPIC_API_KEY=sk-ant-... を設定
npm run dev
```

→ `http://localhost:3000` をブラウザで開く

---

## 環境変数

| 変数 | 必須 | 説明 |
|---|---|---|
| `ANTHROPIC_API_KEY` | 必須 | Claude APIキー |

---

## ファイル構成

```
tensei/
├── src/
│   ├── app/
│   │   ├── page.tsx            # メインUI（入力→ローディング→結果）
│   │   ├── layout.tsx
│   │   └── api/tensei/
│   │       └── route.ts        # Claude API呼び出し
└── package.json
```
