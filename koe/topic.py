"""
Koe — Claude API で今日のお題を生成
"""

import os
import anthropic
from dotenv import load_dotenv
import db

load_dotenv()

TOPICS_FALLBACK = [
    "最近、誰かに言えなかったモヤモヤはありますか？",
    "今週、一番テンションが上がったことは何ですか？",
    "もし明日が最後だとしたら、今日何をしますか？",
    "最近「これでいいのかな」と思ったことはありますか？",
    "あなたにとって「頑張る」ってどういう意味ですか？",
    "最近、誰かに感謝したけど言えなかったことはありますか？",
    "今の自分に一言言えるとしたら何と言いますか？",
    "最近、ちょっとだけ勇気を出したことはありますか？",
]

_topic_cache: str | None = None


def get_daily_topic() -> str:
    global _topic_cache

    # キャッシュがあれば返す
    if _topic_cache:
        return _topic_cache

    # DBから今日のトピックを取得
    saved = db.get_today_topic()
    if saved:
        _topic_cache = saved
        return saved

    # Claude APIで生成
    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        import random
        _topic_cache = random.choice(TOPICS_FALLBACK)
        return _topic_cache

    try:
        client = anthropic.Anthropic(api_key=api_key)
        msg = client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=100,
            messages=[{
                "role": "user",
                "content": (
                    "5分間の匿名音声会話のお題を1つだけ生成してください。\n"
                    "条件:\n"
                    "- 初対面の人と話しやすい「本音を引き出す」質問\n"
                    "- 重すぎず軽すぎない温度感\n"
                    "- 20〜30代の若者向け\n"
                    "- 1文・40文字以内\n"
                    "- 質問文のみ出力（説明不要）"
                )
            }]
        )
        topic = msg.content[0].text.strip().strip("「」")
        db.save_today_topic(topic)
        _topic_cache = topic
        return topic
    except Exception:
        import random
        fallback = random.choice(TOPICS_FALLBACK)
        _topic_cache = fallback
        return fallback
