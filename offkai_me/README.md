# OffKai.me 🎉

**オンラインコミュニティのオフ会ページを5分で自動生成するツール**

コミュニティ名・テーマ・開催地を入力するだけで、Claude AIがキャッチコピー・コンセプト・タイムライン・アイスブレイク企画を生成し、シェアできるHTMLページを出力します。

---

## なぜ作ったか

AI時代、オンラインのコンテンツは誰でも量産できる。
だからこそ「実際に会った記憶」を持つコミュニティだけが本物の信頼を育てられる。

でも「オフ会やろう！」と言い出す人はいても、企画・告知・ページ作成が面倒で実現しない。
**言い出しっぺのコストを限りなくゼロにする**のがOffKai.meの目的。

---

## 機能

- コミュニティ情報を入力 → Claude AIがオフ会コンテンツを自動生成
- キャッチコピー・コンセプト・参加メリット・タイムライン・アイスブレイク3案
- スタンドアロンHTMLをダウンロード → Discordに貼ってシェア
- 参加申し込みフォームのURLを入れると「申し込みボタン」が追加される
- 作成履歴をSQLiteで管理・再ダウンロード可能

---

## セットアップ

```bash
cd offkai_me
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# .env を編集して ANTHROPIC_API_KEY を設定
```

---

## 起動

```bash
source venv/bin/activate
streamlit run app.py
```

→ `http://localhost:8501` をブラウザで開く

---

## シェア方法

生成されたHTMLファイルをDiscordに貼り付けると、参加者がそのままブラウザで開けます。
URLでシェアしたい場合は以下のいずれかを使用：

- **Netlify Drop**: netlify.com/drop にHTMLをドラッグ&ドロップ → 即URL発行（無料）
- **GitHub Pages**: リポジトリにpushして公開
- **Vercel**: `vercel deploy` で即公開

---

## 技術スタック

| 用途 | 技術 |
|---|---|
| UI | Streamlit |
| AI生成 | Claude API (claude-sonnet-4-6) |
| データ管理 | SQLite |
| 言語 | Python 3.9+ |

---

## ファイル構成

```
offkai_me/
├── app.py          # Streamlit UI
├── generator.py    # Claude API でコンテンツ生成 + HTML レンダリング
├── db.py           # SQLite 履歴管理
├── output/         # 生成HTMLの保存先
└── .env            # APIキー（gitignore推奨）
```
