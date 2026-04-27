# haijikan 🧟

**SNS使用時間を入力すると「廃人化スコア」と失われたスキルが可視化される診断アプリ**

「1日1.5時間TikTokを見ていたら、年間で何時間無駄にしたか？その時間で何が身についたか？」を数値で突きつける。

---

## コンセプト

SNSに使っている時間を「投資していたら得られたもの」に換算する。  
スコアが高いほど廃人に近く、スキルメーターが低い。シェアして友人と見せ合う設計。

---

## 機能

- TikTok / Instagram / X / YouTube の使用時間を入力
- 廃人化スコア（0〜100）と廃人レベルの判定
- 失われたスキル（英語・プログラミング・読書等）の習得可能時間を表示
- Xシェア機能

---

## 技術スタック

| 用途 | 技術 |
|---|---|
| フロントエンド | Next.js 15 / TypeScript |
| スタイリング | Tailwind CSS |
| アニメーション | Framer Motion |
| ロジック | src/lib/calculate.ts（APIなし・完全フロントエンド） |

---

## セットアップ

```bash
cd haijikan
npm install
npm run dev
```

→ `http://localhost:3000` をブラウザで開く

---

## デプロイ

```bash
npm run build
# Vercel / Netlify にそのままデプロイ可能（APIキー不要）
```

---

## ファイル構成

```
haijikan/
├── src/
│   ├── app/
│   │   ├── page.tsx        # メインUI
│   │   └── layout.tsx
│   ├── components/
│   │   └── SkillMeter.tsx  # スキル残量バー
│   └── lib/
│       └── calculate.ts    # 廃人スコア計算ロジック
└── package.json
```
