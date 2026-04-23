"""
Synq — Claude API によるアカウンタビリティパートナーのマッチングロジック
"""

import json
import os

import anthropic
from dotenv import load_dotenv

load_dotenv()


def get_client() -> anthropic.Anthropic:
    return anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))


def score_pair(goal_a: str, goal_b: str) -> tuple[int, str]:
    """
    2人の目標を比較して相性スコア（0〜100）と理由を返す。

    Returns:
        (score: int, reason: str)
    """
    client = get_client()

    prompt = f"""以下の2人の今週の目標を比較して、アカウンタビリティパートナーとしての相性を評価してください。

【Aさんの目標】
{goal_a}

【Bさんの目標】
{goal_b}

相性の基準:
- テーマが近い（例: どちらも「個人開発」「英語学習」）→ 高スコア
- 同じ「頑張りたい」という姿勢がある → 高スコア
- 全くジャンルが違っても応援し合えそう → 中スコア
- 一方が非常に具体的で一方が漠然としている → 低スコア

以下のJSON形式だけで返してください:
{{"score": 75, "reason": "どちらもプログラミングスキル向上が目標で、お互いの進捗を報告し合いやすい"}}"""

    message = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=200,
        messages=[{"role": "user", "content": prompt}],
    )

    raw = message.content[0].text.strip()
    if "```" in raw:
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]

    data = json.loads(raw)
    return int(data.get("score", 50)), data.get("reason", "")


def find_best_pairs(goals: list[dict]) -> list[tuple[dict, dict, int, str]]:
    """
    ゴールのリストから最適なペアを見つける。
    greedyアルゴリズム: スコアが高いペアから順に確定。

    Args:
        goals: [{"user_id": ..., "goal_text": ...}, ...]

    Returns:
        [(goal_a, goal_b, score, reason), ...]
    """
    if len(goals) < 2:
        return []

    # 全ペアの相性スコアを計算
    candidates = []
    for i in range(len(goals)):
        for j in range(i + 1, len(goals)):
            score, reason = score_pair(goals[i]["goal_text"], goals[j]["goal_text"])
            candidates.append((goals[i], goals[j], score, reason))

    # スコア降順でソート
    candidates.sort(key=lambda x: x[2], reverse=True)

    # greedyでペアを確定（一度マッチした人は除外）
    matched_users = set()
    result = []
    for goal_a, goal_b, score, reason in candidates:
        if goal_a["user_id"] not in matched_users and goal_b["user_id"] not in matched_users:
            result.append((goal_a, goal_b, score, reason))
            matched_users.add(goal_a["user_id"])
            matched_users.add(goal_b["user_id"])

    return result


def generate_encouragement(goal: str, report: str, partner_goal: str) -> str:
    """
    パートナーの報告を受けたときの励ましメッセージを生成する。
    """
    client = get_client()

    prompt = f"""あなたはアカウンタビリティパートナーです。
相手が今週の報告を送ってきました。温かく・短く・具体的に返信してください。

【相手の今週の目標】
{partner_goal}

【相手の報告内容】
{report}

【あなた自身の今週の目標（参考）】
{goal}

返信は2〜3文で、フレンドリーに。絵文字を1〜2個使ってOK。"""

    message = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=200,
        messages=[{"role": "user", "content": prompt}],
    )

    return message.content[0].text.strip()


def categorize_goal(goal_text: str) -> str:
    """
    目標のカテゴリを自動分類する。
    """
    client = get_client()

    prompt = f"""以下の目標を最も近いカテゴリ1つに分類してください。

目標: {goal_text}

カテゴリ一覧:
- 個人開発・プログラミング
- 英語・語学学習
- 勉強・資格
- 副業・収入UP
- 健康・運動・ダイエット
- 読書・インプット
- クリエイティブ（デザイン・動画・音楽）
- 人間関係・コミュニケーション
- その他

カテゴリ名だけを返してください（説明不要）。"""

    message = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=50,
        messages=[{"role": "user", "content": prompt}],
    )

    return message.content[0].text.strip()
