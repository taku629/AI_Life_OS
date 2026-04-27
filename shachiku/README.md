# shachiku 🐮

**残業・有休消化率・休日連絡などを入力すると「社畜HPゲージ」が削られる診断アプリ**

「あなたの社畜HPは今いくつですか？」を数値で可視化する。

---

## コンセプト

RPGのHP表示をモチーフに、会社に消耗させられている度合いを可視化。  
ブラック度が高いほどHPがゼロに近づき「廃人寸前」判定になる。

---

## 機能

- 月残業時間・有休消化率・休日の業務連絡・終電帰り・予定キャンセルを入力
- 社畜HP（0〜100）とダメージ内訳を表示
- HPゲージのビジュアル表示
- 「逃げ時スコア」と転職推奨度

---

## 技術スタック

| 用途 | 技術 |
|---|---|
| フロントエンド | Next.js 15 / TypeScript |
| スタイリング | Tailwind CSS |
| アニメーション | Framer Motion |
| グラフ | src/components/HpChart.tsx |
| ロジック | src/lib/calculate.ts（APIなし・完全フロントエンド） |

---

## セットアップ

```bash
cd shachiku
npm install
npm run dev
```

→ `http://localhost:3000` をブラウザで開く

---

## ファイル構成

```
shachiku/
├── src/
│   ├── app/
│   │   ├── page.tsx        # メインUI
│   │   └── layout.tsx
│   ├── components/
│   │   └── HpChart.tsx     # HPゲージビジュアル
│   └── lib/
│       └── calculate.ts    # 社畜HP・ダメージ計算ロジック
└── package.json
```
