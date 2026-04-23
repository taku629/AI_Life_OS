"""
Tane — Claude API でサークル編成・セッションプロンプト生成
"""

import os
import json
import anthropic
from dotenv import load_dotenv

load_dotenv()

CIRCLE_SIZE = 5   # 1サークルの人数

# カテゴリ定義
CATEGORIES = [
    "キャリア・仕事",
    "人間関係",
    "お金・生活",
    "創作・表現",
    "学び・成長",
    "恋愛・パートナー",
    "健康・メンタル",
    "将来・夢",
    "その他",
]


def _client() -> anthropic.Anthropic:
    api_key = os.getenv("ANTHROPIC_API_KEY")
    return anthropic.Anthropic(api_key=api_key)


def categorize_question(question: str) -> str:
    """質問をカテゴリに分類"""
    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        return "その他"
    try:
        client = _client()
        msg = client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=50,
            messages=[{
                "role": "user",
                "content": (
                    f"以下の質問・悩みを最も近いカテゴリ1つに分類してください。\n"
                    f"カテゴリ: {', '.join(CATEGORIES)}\n"
                    f"質問: {question}\n"
                    f"カテゴリ名のみ出力:"
                )
            }]
        )
        result = msg.content[0].text.strip()
        return result if result in CATEGORIES else "その他"
    except Exception:
        return "その他"


def match_circles(questions: list[dict]) -> list[dict]:
    """
    未マッチの質問リストをサークルに編成する。
    戻り値: [{"theme": str, "member_ids": [int], "reason": str}, ...]
    """
    api_key = os.getenv("ANTHROPIC_API_KEY")
    if len(questions) < 2:
        return []

    if not api_key:
        return _simple_match(questions)

    # Claude に渡す質問リスト
    q_list = "\n".join(
        f"[ID:{q['id']}] {q['question']} (カテゴリ:{q.get('category','不明')})"
        for q in questions
    )

    try:
        client = _client()
        msg = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1500,
            messages=[{
                "role": "user",
                "content": (
                    f"以下は匿名ユーザーの悩み・質問リストです。\n"
                    f"共鳴しそうな人同士をグループ（2〜{CIRCLE_SIZE}人）にまとめてください。\n\n"
                    f"{q_list}\n\n"
                    f"条件:\n"
                    f"- 表面的なカテゴリだけでなく、悩みの本質・感情の深さで判断する\n"
                    f"- 1グループ2〜{CIRCLE_SIZE}人\n"
                    f"- 全員をいずれかのグループに入れる\n"
                    f"- グループごとに「共通テーマ」（20文字以内）と「編成理由」（1文）を付ける\n\n"
                    f"JSON配列で出力（説明なし）:\n"
                    f'[{{"theme":"テーマ","member_ids":[id1,id2,...],"reason":"理由"}},...]'
                )
            }]
        )
        text = msg.content[0].text.strip()
        # JSONを抽出
        start = text.find("[")
        end = text.rfind("]") + 1
        if start >= 0 and end > start:
            return json.loads(text[start:end])
        return _simple_match(questions)
    except Exception:
        return _simple_match(questions)


def _simple_match(questions: list[dict]) -> list[dict]:
    """APIなし: カテゴリ順に5人ずつ機械的にまとめる"""
    from itertools import groupby
    sorted_q = sorted(questions, key=lambda q: q.get("category", "その他"))
    circles = []
    group: list[dict] = []
    for q in sorted_q:
        group.append(q)
        if len(group) >= CIRCLE_SIZE:
            circles.append({
                "theme": group[0].get("category", "その他") + "について",
                "member_ids": [g["id"] for g in group],
                "reason": "同カテゴリのユーザーを自動でグループ化しました",
            })
            group = []
    if len(group) >= 2:
        circles.append({
            "theme": group[0].get("category", "その他") + "について",
            "member_ids": [g["id"] for g in group],
            "reason": "同カテゴリのユーザーを自動でグループ化しました",
        })
    return circles


def generate_session_prompt(
    theme: str,
    session_number: int,
    questions: list[str],
) -> str:
    """
    サークルのセッション（1〜3回目）用の対話プロンプトを生成する。
    """
    session_labels = {
        1: "自己紹介・悩みのシェア",
        2: "深掘り・視点の交換",
        3: "気づきの言語化・次のアクション",
    }
    session_focus = session_labels.get(session_number, "振り返り")

    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        return _fallback_prompt(theme, session_number, session_focus)

    q_text = "\n".join(f"- {q}" for q in questions)
    try:
        client = _client()
        msg = client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=400,
            messages=[{
                "role": "user",
                "content": (
                    f"テーマ「{theme}」で集まった5人組の第{session_number}回目（{session_focus}）の\n"
                    f"オンライン対話セッション用の問いかけを3つ生成してください。\n\n"
                    f"メンバーの悩み（参考）:\n{q_text}\n\n"
                    f"条件:\n"
                    f"- 第{session_number}回の目的「{session_focus}」に合った深さ\n"
                    f"- 正解を求めず、自分の経験を話しやすい質問\n"
                    f"- 番号付きリスト形式で出力"
                )
            }]
        )
        return msg.content[0].text.strip()
    except Exception:
        return _fallback_prompt(theme, session_number, session_focus)


def _fallback_prompt(theme: str, session_number: int, session_focus: str) -> str:
    prompts = {
        1: (
            f"【第1回：{session_focus}】\n"
            "1. 今回「{theme}」について話したいと思ったきっかけを教えてください。\n"
            "2. この悩みを抱えてから、自分の中で何が一番変わりましたか？\n"
            "3. 今日、このサークルで得たいものは何ですか？"
        ).format(theme=theme),
        2: (
            f"【第2回：{session_focus}】\n"
            "1. 前回の話を聞いて、自分の悩みの見え方は変わりましたか？\n"
            "2. 同じ悩みを持つ人に、今の自分はどんな言葉をかけますか？\n"
            "3. この問題を「3年後の自分」はどう見ていると思いますか？"
        ),
        3: (
            f"【第3回：{session_focus}】\n"
            "1. この3週間で気づいた「自分だけの答え」を一言で表すと？\n"
            "2. これから1週間で、小さく試してみることは何ですか？\n"
            "3. このサークルの仲間に、最後に伝えたいことは？"
        ),
    }
    return prompts.get(session_number, f"【第{session_number}回：{session_focus}】\n自由にテーマについて話し合いましょう。")


def generate_circle_summary(
    theme: str,
    questions: list[str],
    session_prompts: list[str],
) -> str:
    """3週間終了時のインサイトサマリーを生成"""
    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        return f"テーマ「{theme}」のサークルが3週間の旅を終えました。\nお互いの声が、きっと誰かの「次の一歩」になっています。"

    q_text = "\n".join(f"- {q}" for q in questions)
    try:
        client = _client()
        msg = client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=300,
            messages=[{
                "role": "user",
                "content": (
                    f"テーマ「{theme}」で3週間対話した5人組のサークルが終わりました。\n"
                    f"メンバーが持ち寄った悩み:\n{q_text}\n\n"
                    f"このサークルへの「締めくくりの言葉」を150文字以内で書いてください。\n"
                    f"温かく、でも感傷的になりすぎない文体で。"
                )
            }]
        )
        return msg.content[0].text.strip()
    except Exception:
        return f"テーマ「{theme}」のサークルが3週間の旅を終えました。"
