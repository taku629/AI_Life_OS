"""
Tane — 週次サークル編成スケジューラー
毎週月曜 9:00 に未マッチの質問をサークルに編成する。
"""

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
import logging

logger = logging.getLogger("tane.scheduler")


def run_weekly_matching():
    """未マッチ質問をサークルに編成する（週次バッチ）"""
    import db
    import circle_manager

    questions = db.get_unmatched_questions()
    logger.info(f"[weekly_matching] 未マッチ質問数: {len(questions)}")
    if len(questions) < 2:
        logger.info("[weekly_matching] 質問数が足りないためスキップ")
        return

    # カテゴリが未設定の質問を分類
    for q in questions:
        if not q.get("category"):
            cat = circle_manager.categorize_question(q["question"])
            with db.get_conn() as conn:
                conn.execute(
                    "UPDATE questions SET category = ? WHERE id = ?",
                    (cat, q["id"])
                )
            q["category"] = cat

    circles = circle_manager.match_circles(questions)
    week_label = db.current_week_label()

    for circle_data in circles:
        theme = circle_data["theme"]
        member_ids = circle_data["member_ids"]

        # DBに保存
        circle_id = db.create_circle(theme, week_label, member_ids)

        # 第1回セッションプロンプト生成
        member_qs = [q["question"] for q in questions if q["id"] in member_ids]
        prompt = circle_manager.generate_session_prompt(theme, 1, member_qs)
        db.save_session_prompt(circle_id, 1, prompt)

        logger.info(f"[weekly_matching] サークル作成: id={circle_id} theme={theme} members={member_ids}")


def run_session_advance():
    """毎週 第2・3回セッションプロンプトを生成（2・3週目）"""
    import db
    import circle_manager

    active = db.get_active_circles()
    for c in active:
        session_count = c["session_count"]
        if session_count >= 3:
            # 3回終了 → クローズ
            members = db.get_circle_members(c["id"])
            qs = [m["question"] for m in members]
            summary = circle_manager.generate_circle_summary(c["theme"], qs, [])
            db.close_circle(c["id"], summary)
            logger.info(f"[session_advance] サークル終了: id={c['id']}")
            continue

        next_session = session_count + 1
        members = db.get_circle_members(c["id"])
        qs = [m["question"] for m in members]
        prompt = circle_manager.generate_session_prompt(c["theme"], next_session, qs)
        db.save_session_prompt(c["id"], next_session, prompt)
        logger.info(f"[session_advance] 第{next_session}回プロンプト生成: circle_id={c['id']}")


def start_scheduler():
    scheduler = BackgroundScheduler(timezone="Asia/Tokyo")
    # 毎週月曜 9:00 → 新サークル編成
    scheduler.add_job(
        run_weekly_matching,
        CronTrigger(day_of_week="mon", hour=9, minute=0),
        id="weekly_matching",
        replace_existing=True,
    )
    # 毎週月曜 9:05 → 既存サークルのセッション進行
    scheduler.add_job(
        run_session_advance,
        CronTrigger(day_of_week="mon", hour=9, minute=5),
        id="session_advance",
        replace_existing=True,
    )
    scheduler.start()
    logger.info("[scheduler] 起動完了")
    return scheduler
