"""
Synq — LINE Bot メインサーバー

フロー:
  月曜: 「今週やること」を送信 → 目標登録 → 自動マッチング
  火曜: マッチング結果をペアに通知
  金曜: 「報告してください」リマインド
  報告受信: パートナーに転送 + 励ましメッセージ生成
  3週連続報告: 「バディ継続」バッジ付与

起動:
  python bot.py

Webhook URL（ngrok使用時）:
  ngrok http 5000 → LINE Developersに登録
"""

import os
import logging
from datetime import datetime

from flask import Flask, request, abort
from dotenv import load_dotenv

from linebot.v3 import WebhookHandler
from linebot.v3.exceptions import InvalidSignatureError
from linebot.v3.messaging import (
    ApiClient,
    Configuration,
    MessagingApi,
    ReplyMessageRequest,
    PushMessageRequest,
    TextMessage,
    FlexMessage,
)
from linebot.v3.webhooks import (
    MessageEvent,
    FollowEvent,
    TextMessageContent,
)

import db
import matcher

load_dotenv()
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)

LINE_TOKEN  = os.getenv("LINE_CHANNEL_ACCESS_TOKEN")
LINE_SECRET = os.getenv("LINE_CHANNEL_SECRET")

configuration = Configuration(access_token=LINE_TOKEN)
handler       = WebhookHandler(LINE_SECRET)


# ===== ユーティリティ =====

def send_push(user_id: str, text: str):
    with ApiClient(configuration) as api_client:
        api = MessagingApi(api_client)
        api.push_message(PushMessageRequest(
            to=user_id,
            messages=[TextMessage(type="text", text=text)]
        ))


def reply(reply_token: str, text: str):
    with ApiClient(configuration) as api_client:
        api = MessagingApi(api_client)
        api.reply_message(ReplyMessageRequest(
            reply_token=reply_token,
            messages=[TextMessage(type="text", text=text)]
        ))


# ===== Webhook エンドポイント =====

@app.route("/callback", methods=["POST"])
def callback():
    signature = request.headers.get("X-Line-Signature", "")
    body = request.get_data(as_text=True)
    try:
        handler.handle(body, signature)
    except InvalidSignatureError:
        logger.warning("Invalid signature")
        abort(400)
    return "OK"


# ===== フォロー（友達追加）=====

@handler.add(FollowEvent)
def handle_follow(event):
    user_id = event.source.user_id
    db.upsert_user(user_id)
    reply(event.reply_token, WELCOME_MESSAGE)


# ===== テキストメッセージ受信 =====

@handler.add(MessageEvent, message=TextMessageContent)
def handle_message(event):
    user_id = event.source.user_id
    text    = event.message.text.strip()

    db.upsert_user(user_id)
    state = db.get_user_state(user_id)

    # --- コマンド処理 ---
    if text in ["目標", "今週の目標", "宣言", "スタート"]:
        db.set_user_state(user_id, "waiting_goal")
        reply(event.reply_token,
              "📝 今週やることを1〜3個送ってください。\n\n"
              "例:\n"
              "・個人開発のLPを完成させる\n"
              "・英語の単語を毎日30個覚える\n"
              "・腕立て伏せを毎日30回やる")
        return

    if text in ["報告", "今週の報告", "進捗"]:
        goal = db.get_week_goal(user_id)
        if not goal:
            reply(event.reply_token,
                  "今週はまだ目標を登録していません。\n「目標」と送ると登録できます！")
            return
        db.set_user_state(user_id, "waiting_report")
        reply(event.reply_token,
              f"📊 今週の目標: {goal['goal_text']}\n\n"
              "今週の進捗・結果を教えてください！\n"
              "うまくいったこと・反省点、何でもOKです。")
        return

    if text in ["パートナー", "バディ", "相手"]:
        pair = db.get_pair_for_user(user_id)
        if not pair:
            reply(event.reply_token,
                  "今週はまだパートナーが決まっていません。\n"
                  "「目標」と送って今週の目標を登録すると、自動でマッチングされます！")
        else:
            partner_id = db.get_partner_id(user_id)
            partner_goal = db.get_week_goal(partner_id)
            goal_text = partner_goal["goal_text"] if partner_goal else "（目標未登録）"
            reply(event.reply_token,
                  f"👥 今週のパートナーの目標:\n\n{goal_text}\n\n"
                  "お互い頑張りましょう！")
        return

    if text in ["バッジ", "実績", "streak"]:
        consecutive = db.get_consecutive_weeks(user_id)
        buddy_count  = db.count_badges(user_id, "buddy_3weeks")
        reply(event.reply_token,
              f"🏅 あなたの実績\n\n"
              f"連続報告: {consecutive}週\n"
              f"バディ継続バッジ: {buddy_count}個\n\n"
              f"{'🔥 すごい！続けてますね！' if consecutive >= 3 else '引き続き頑張りましょう！'}")
        return

    if text in ["ヘルプ", "help", "使い方"]:
        reply(event.reply_token, HELP_MESSAGE)
        return

    # --- 状態に応じた処理 ---

    if state == "waiting_goal":
        # 目標を登録
        category = matcher.categorize_goal(text)
        db.save_goal(user_id, text, category)
        db.set_user_state(user_id, "idle")

        # マッチングを試みる
        unmatched = db.get_unmatched_goals()
        if len(unmatched) >= 2:
            pairs = matcher.find_best_pairs(unmatched)
            week = db.current_week_label()
            for goal_a, goal_b, score, reason in pairs:
                db.create_pair(goal_a["user_id"], goal_b["user_id"], score)
                # 双方に通知
                _notify_matched(goal_a["user_id"], goal_b["goal_text"])
                _notify_matched(goal_b["user_id"], goal_a["goal_text"])

            reply(event.reply_token,
                  f"✅ 目標を登録しました！\n\n"
                  f"カテゴリ: {category}\n"
                  f"目標: {text}\n\n"
                  f"🎯 パートナーが見つかりました！通知をご確認ください。\n\n"
                  f"金曜日に報告を送ってください。「報告」と送ると進捗を送れます。")
        else:
            reply(event.reply_token,
                  f"✅ 目標を登録しました！\n\n"
                  f"カテゴリ: {category}\n"
                  f"目標: {text}\n\n"
                  f"⏳ パートナーを探しています。もう少し待ってください。\n"
                  f"マッチングが完了したら通知します！")
        return

    if state == "waiting_report":
        # 報告を受け付けて、パートナーに転送
        db.submit_report(user_id, text)
        db.set_user_state(user_id, "idle")

        partner_id = db.get_partner_id(user_id)
        my_goal = db.get_week_goal(user_id)

        consecutive = db.get_consecutive_weeks(user_id)
        badge_msg = ""
        if consecutive % 3 == 0 and consecutive > 0:
            db.award_badge(user_id, "buddy_3weeks")
            badge_msg = "\n\n🏅 バディ継続バッジ獲得！3週連続で報告しました！"

        reply(event.reply_token,
              f"📤 報告を送りました！{badge_msg}\n\n"
              f"お疲れ様でした。来週も一緒に頑張りましょう！")

        if partner_id:
            partner_goal = db.get_week_goal(partner_id)
            partner_goal_text = partner_goal["goal_text"] if partner_goal else ""
            my_goal_text = my_goal["goal_text"] if my_goal else ""

            # 励ましメッセージを生成してパートナーに送信
            try:
                encouragement = matcher.generate_encouragement(
                    goal=partner_goal_text,
                    report=text,
                    partner_goal=my_goal_text,
                )
            except Exception:
                encouragement = "お疲れ様でした！来週も一緒に頑張りましょう！"

            send_push(partner_id,
                      f"📬 パートナーから今週の報告が届きました！\n\n"
                      f"【報告内容】\n{text}\n\n"
                      f"【AIからの一言】\n{encouragement}")
        return

    # デフォルト: 使い方を案内
    reply(event.reply_token,
          "「目標」と送ると今週の目標を登録できます。\n"
          "「ヘルプ」と送ると使い方を確認できます。")


def _notify_matched(user_id: str, partner_goal_text: str):
    """マッチング成功時にユーザーへ通知"""
    send_push(user_id,
              f"🎉 パートナーが見つかりました！\n\n"
              f"【パートナーの今週の目標】\n{partner_goal_text}\n\n"
              f"金曜日に「報告」と送って、今週の成果を教えてください。\n"
              f"お互いの報告が届いたら励ましのメッセージが送られます！")


# ===== 定期実行タスク =====

def weekly_goal_reminder():
    """毎週月曜9:00: 全ユーザーに目標入力を促す"""
    users = db.get_all_users()
    for u in users:
        try:
            send_push(u["user_id"],
                      "🌅 新しい週が始まりました！\n\n"
                      "今週やることを宣言しましょう。\n「目標」と送って今週の目標を登録してください。")
        except Exception as e:
            logger.error(f"Failed to send to {u['user_id']}: {e}")


def friday_report_reminder():
    """毎週金曜18:00: 未報告ユーザーにリマインド"""
    pending = db.get_goals_pending_report()
    for goal in pending:
        try:
            send_push(goal["user_id"],
                      f"📊 今週の報告を忘れずに！\n\n"
                      f"今週の目標: {goal['goal_text']}\n\n"
                      f"「報告」と送って今週の進捗を教えてください。\n"
                      f"パートナーも待っています！")
        except Exception as e:
            logger.error(f"Failed to remind {goal['user_id']}: {e}")


# ===== 定数 =====

WELCOME_MESSAGE = """🤝 Synq へようこそ！

Synqは「アカウンタビリティ・パートナー自動マッチングサービス」です。

【使い方】
1. 「目標」と送ると今週の目標を登録
2. 同じ温度感の人と自動でペアになる
3. 金曜に「報告」と送って進捗を共有
4. パートナーに報告が届いて励まし合える

一人では続かないことも、誰かに見てもらえると変わる。

まずは「目標」と送って今週の目標を宣言してみてください！ 🚀"""

HELP_MESSAGE = """📖 Synq の使い方

【コマンド一覧】
・「目標」→ 今週の目標を登録
・「報告」→ 今週の進捗を報告
・「パートナー」→ 今週のパートナーの目標を確認
・「バッジ」→ これまでの実績を確認
・「ヘルプ」→ この一覧を表示

【サイクル】
月曜: 目標を宣言 → 自動マッチング
金曜: 報告を送信 → パートナーに届く
3週連続報告: 🏅 バディ継続バッジ獲得！

何かあればこのBotにメッセージをどうぞ！"""


# ===== スケジューラー設定 =====

def setup_scheduler():
    from apscheduler.schedulers.background import BackgroundScheduler
    import pytz

    JST = pytz.timezone("Asia/Tokyo")
    scheduler = BackgroundScheduler(timezone=JST)

    # 毎週月曜 9:00
    scheduler.add_job(weekly_goal_reminder, "cron",
                      day_of_week="mon", hour=9, minute=0)
    # 毎週金曜 18:00
    scheduler.add_job(friday_report_reminder, "cron",
                      day_of_week="fri", hour=18, minute=0)

    scheduler.start()
    logger.info("Scheduler started")
    return scheduler


# ===== エントリーポイント =====

if __name__ == "__main__":
    db.init_db()
    scheduler = setup_scheduler()
    logger.info("Synq bot starting on port 5000")
    app.run(host="0.0.0.0", port=5000, debug=False)
