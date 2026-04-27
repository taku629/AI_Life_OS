# Kanata ✉️

**10年後の自分から手紙が届く — AIが書く「未来の自分」との対話**

今の年齢・仕事・悩み・夢・言い訳を入力すると、Claude AIが10年後のあなたの視点で  
心に刺さる手紙を生成します。希望的・厳しめ・優しいの3トーンから選択可能。

---

## コンセプト

> *kanata（彼方）— far away, yonder*

「10年後なんてわからない」と言いながら、本当は誰もが「10年後の自分」を想像している。  
その声を、AIが代わりに言語化する。

今の悩みや言い訳に直接言及しながら、未来の自分が語りかける手紙は、  
自己啓発本でもコーチングでもない、不思議な説得力を持つ。

---

## 機能

| 機能 | 説明 |
|------|------|
| 手紙生成 | 年齢・仕事・悩み・夢・言い訳から Claude AI が手紙を生成 |
| トーン選択 | 🌅 希望的 / ⚡ 厳しめ / 🍃 優しい の3種 |
| 履歴保存 | SQLite で生成した手紙を自動保存・再閲覧 |
| テキスト DL | 生成された手紙を `.txt` でダウンロード |

---

## セットアップ

```bash
cd kanata
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# .env を編集: ANTHROPIC_API_KEY を設定
```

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
| AI 生成 | Claude API (claude-sonnet-4-6) |
| データ管理 | SQLite |
| 言語 | Python 3.9+ |

---

## ファイル構成

```
kanata/
├── app.py          # Streamlit UI（生成・履歴タブ）
├── generator.py    # Claude API で手紙を生成
├── db.py           # SQLite 履歴管理
├── requirements.txt
└── .env            # APIキー（.gitignore 推奨）
```

---

## 環境変数

`.env.example` をコピーして `.env` を作成し、APIキーを設定してください。

| 変数 | 説明 |
|------|------|
| `ANTHROPIC_API_KEY` | Anthropic APIキー（必須） |
