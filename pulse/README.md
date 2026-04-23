# Pulse 📡

**Discordコミュニティの「温度」を維持するAI副管理人Bot**

Discordサーバーに招待するだけで、新メンバーへの歓迎・週次レポート・ハイライト投稿・静かなメンバーへの気配りを自動化します。

---

## なぜ作ったか

AI時代、コミュニティの質が人脈の質を決める。
しかしほとんどのコミュニティは「盛り上がったけど半年で過疎った」で終わる。

コミュニティが死ぬ原因の9割は「温度の低下に気づくのが遅い」こと。
Pulseはコミュニティの温度をリアルタイムで監視し、管理者が打つべき手を常に示す。

---

## 機能

| 機能 | タイミング |
|---|---|
| 新メンバー個別歓迎メッセージ | 参加時（即時） |
| 週次コミュニティ体温レポート | 毎週月曜 9:00（管理者DM） |
| 週次ハイライト投稿 | 毎週金曜 18:00（指定チャンネル） |
| 静かなメンバー検知・通知 | 毎日 10:00（21日以上発言なし） |
| `/pulse` コマンド | 即時レポート確認（管理者のみ） |
| `/pulse-setup` コマンド | チャンネル設定（管理者のみ） |
| `/pulse-silent` コマンド | 声かけ文案を即時生成（管理者のみ） |

---

## セットアップ

### 1. Discord Botを作成

1. [Discord Developer Portal](https://discord.com/developers/applications) にアクセス
2. 「New Application」で新規作成
3. 「Bot」タブ → 「Add Bot」
4. 「TOKEN」をコピー
5. 「Privileged Gateway Intents」で以下を有効化：
   - **SERVER MEMBERS INTENT**
   - **MESSAGE CONTENT INTENT**

### 2. Botをサーバーに招待

OAuth2 → URL GeneratorでBotの権限を設定：
- `bot` スコープ
- 権限: `Send Messages`, `Read Message History`, `View Channels`

生成されたURLでBotをサーバーに招待。

### 3. 環境構築

```bash
cd pulse
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# .env を編集
```

`.env` の内容：
```
DISCORD_BOT_TOKEN=（取得したトークン）
ANTHROPIC_API_KEY=sk-ant-xxxxxxxx
ADMIN_USER_ID=（あなたのDiscord User ID）
```

> Discord User IDの確認: Discordの設定 → 詳細設定 → 開発者モードをON → 自分のアイコンを右クリック → 「IDをコピー」

### 4. 起動

```bash
source venv/bin/activate
python bot.py
```

### 5. チャンネル設定（初回のみ）

Discordのサーバーで以下のスラッシュコマンドを実行：

```
/pulse-setup welcome_channel:#歓迎チャンネル highlight_channel:#お知らせ
```

---

## スラッシュコマンド一覧

| コマンド | 説明 | 権限 |
|---|---|---|
| `/pulse` | 今週の体温レポートを即時確認 | 管理者 |
| `/pulse-setup` | 歓迎・ハイライトチャンネルを設定 | 管理者 |
| `/pulse-silent` | 静かなメンバーの一覧と声かけ案 | 管理者 |

---

## 技術スタック

| 用途 | 技術 |
|---|---|
| Bot基盤 | discord.py 2.x |
| AI生成 | Claude API (claude-haiku-4-5) |
| データ管理 | SQLite |
| スケジューラー | discord.ext.tasks |
| 言語 | Python 3.9+ |

---

## ファイル構成

```
pulse/
├── bot.py        # Discord Bot メイン（イベント・コマンド・定期タスク）
├── analyzer.py   # Claude API によるレポート・ハイライト・歓迎文生成
├── db.py         # SQLite（サーバー・メンバー・メッセージ・ハイライト管理）
└── .env          # APIキー・Botトークン
```

---

## デプロイ（Railway推奨）

Discord BotはWebhookではなくWebSocket接続のため、24時間稼働できるサーバーが必要です。

```bash
# Procfile を作成
echo "worker: python bot.py" > Procfile
```

Railway の「New Project → Deploy from GitHub」で push → 環境変数を設定して完了。
月額約$5（500時間/月の無料枠あり）。

---

## マネタイズ展開

| フェーズ | 内容 | 価格 |
|---|---|---|
| MVP | 個人サーバー向け（1サーバー無料） | 無料 |
| 有料プラン | 複数サーバー・詳細分析 | 2,000〜5,000円/月 |
| 法人向け | 社内Discord・Slack活性化支援 | 要相談 |
