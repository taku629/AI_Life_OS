# Haijikan ⏱

**SNSに使っている時間を「他のスキル習得時間」に換算する**

TikTok・Instagram・X・YouTube・LINE の1日の利用時間を入力すると、  
その時間を英語・プログラミング・資格・読書・筋トレに費やした場合に  
どれだけのスキルが身につくかをリアルタイムで可視化します。

---

## 機能

| 機能 | 説明 |
|------|------|
| SNS 時間入力 | 5つの SNS ごとに1日の利用時間をスライダーで設定 |
| スキル換算 | 語学・プログラミング・資格・読書・体力の5カテゴリに換算 |
| カテゴリフィルター | 関心のあるスキル領域に絞って表示 |
| 達成目安バー | 各スキルの目標達成までの進捗を視覚化 |
| シェア機能 | 結果テキストをコピーして SNS でシェア |

---

## セットアップ

```bash
cd haijikan
npm install
```

---

## 起動

```bash
npm run dev
```

→ `http://localhost:3005` をブラウザで開く

ルートから起動する場合:

```bash
npm run haijikan:dev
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
haijikan/
├── src/app/page.tsx    # メイン UI + スキル換算ロジック
└── src/app/layout.tsx  # レイアウト
```

---

## 環境変数

なし（API キー不要、すべてブラウザ内で計算）
