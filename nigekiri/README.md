# nigekiri 💸

**年齢・年収・支出・貯蓄を入力すると「仕事を辞められるまでの年数」を計算するFIREシミュレーター**

「あと何年働けば逃げ切れるか？」を資産運用シミュレーション付きで計算する。

---

## コンセプト

FIRE（Financial Independence, Retire Early）を日本語で「逃げ切り」と表現し、  
副業・節約・運用利回りを変えると何年早く逃げ切れるかを体感させる。

---

## 機能

- 年齢・年収・支出・現在の貯蓄・副業収入を入力
- 運用利回り（デフォルト4%）でFIRE到達年数を計算
- 副業・節約シナリオとの比較チャート表示
- 「逃げ切りまでの年数」と「その時の資産額」を表示

---

## 技術スタック

| 用途 | 技術 |
|---|---|
| フロントエンド | Next.js 15 / TypeScript |
| スタイリング | Tailwind CSS |
| アニメーション | Framer Motion |
| グラフ | src/components/Chart.tsx |
| ロジック | src/lib/calculate.ts（APIなし・完全フロントエンド） |

---

## セットアップ

```bash
cd nigekiri
npm install
npm run dev
```

→ `http://localhost:3000` をブラウザで開く

---

## ファイル構成

```
nigekiri/
├── src/
│   ├── app/
│   │   ├── page.tsx        # メインUI・シミュレーター
│   │   └── layout.tsx
│   ├── components/
│   │   └── Chart.tsx       # 資産推移グラフ
│   └── lib/
│       └── calculate.ts    # FIRE計算・シナリオ比較ロジック
└── package.json
```
