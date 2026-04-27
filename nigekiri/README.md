# Nigekiri 🏝

**収入・支出・貯蓄からFIREまでの残り年数を計算する**

4%ルールをベースに、現在の資産・収入・生活費から何歳でFIREできるかをリアルタイムで計算。  
シナリオ比較や Coast FIRE まで、財務的自由への道筋を可視化します。

---

## 機能

| 機能 | 説明 |
|------|------|
| FIRE 年齢計算 | 4%ルールで安全引き出し額を逆算し、FIRE 可能年齢を算出 |
| Coast FIRE | 投資をやめても複利で FIRE 資産に達する年齢を計算 |
| 資産推移グラフ | 現在〜FIRE 達成までの資産曲線を可視化 |
| 3シナリオ比較 | 現状維持 / 頑張りモード / 本気モード を並べて比較 |
| What-if 計算 | 収入アップ・支出削減それぞれの FIRE 年齢への影響を試算 |
| キャッシュフロー | 月次収支と貯蓄率のモニタリング |

---

## セットアップ

```bash
cd nigekiri
npm install
```

---

## 起動

```bash
npm run dev
```

→ `http://localhost:3002` をブラウザで開く

ルートから起動する場合:

```bash
npm run nigekiri:dev
```

---

## 技術スタック

| 用途 | 技術 |
|------|------|
| フレームワーク | Next.js (App Router) |
| UI | React + Tailwind CSS |
| アニメーション | Framer Motion |
| アイコン | Lucide React |
| 言語 | TypeScript |

---

## ファイル構成

```
nigekiri/
├── src/app/page.tsx    # メイン UI + 計算ロジック
└── src/app/layout.tsx  # レイアウト
```

---

## 環境変数

なし（API キー不要、すべてブラウザ内で計算）
