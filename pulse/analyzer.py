"""
Pulse — Claude API によるコミュニティ分析・コンテンツ生成
"""

import os
import anthropic
from dotenv import load_dotenv

load_dotenv()


def get_client() -> anthropic.Anthropic:
    return anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))


def generate_weekly_report(
    guild_name: str,
    stats: dict,
    top_members: list[dict],
    silent_members: list[dict],
) -> str:
    """
    週次コミュニティ体温レポートを生成する。
    管理者向けのMarkdown形式テキストを返す。
    """
    client = get_client()

    top_str = "\n".join(
        f"- {m['user_name']}: {m['msg_count']}件"
        for m in top_members
    ) or "データなし"

    silent_str = "\n".join(
        f"- {m['user_name']}: {m['last_active_at'][:10]}以降発言なし"
        for m in silent_members
    ) or "全員が活発に活動中！"

    channel_str = "\n".join(
        f"- #{c['channel_name']}: {c['cnt']}件"
        for c in stats.get("active_channels", [])
    ) or "データなし"

    prompt = f"""あなたはコミュニティマネージャーのAIアシスタントです。
以下の週次データをもとに、管理者向けのコミュニティ体温レポートを作成してください。

【コミュニティ名】
{guild_name}

【今週の統計（直近7日間）】
- 総メッセージ数: {stats.get('total_messages', 0)}件
- アクティブユーザー数: {stats.get('unique_users', 0)}人
- 活発なチャンネル:
{channel_str}

【今週の活躍メンバーTOP】
{top_str}

【最近静かなメンバー（14日以上発言なし）】
{silent_str}

以下の形式でレポートを作成してください:
1. 今週のコミュニティ全体の状態（2〜3文で率直に）
2. 良かった点（1〜2点）
3. 気になる点・改善提案（1〜2点）
4. 来週打つべき手（具体的なアクション1〜2個）

フレンドリーで実用的なトーンで。Markdown形式で書いてください。"""

    message = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=600,
        messages=[{"role": "user", "content": prompt}],
    )

    return message.content[0].text.strip()


def generate_weekly_highlight(
    guild_name: str,
    recent_messages_summary: str,
    top_members: list[dict],
) -> str:
    """
    今週のハイライト投稿（チャンネルに流す用）を生成する。
    """
    client = get_client()

    top_str = "\n".join(
        f"- {m['user_name']}さん（{m['msg_count']}件）"
        for m in top_members[:3]
    ) or "みなさん！"

    prompt = f"""あなたは「{guild_name}」というDiscordコミュニティの公式Botです。
今週のハイライトをメンバー向けに投稿してください。

【今週盛り上がったメンバー】
{top_str}

【要件】
- 温かく、コミュニティの一体感を生む文章
- 具体的なメンバー名を含めて感謝を表現
- 来週への期待感で締める
- 300文字以内
- 絵文字を適度に使う（3〜5個程度）
- Discordのメッセージとして自然な文体"""

    message = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=400,
        messages=[{"role": "user", "content": prompt}],
    )

    return message.content[0].text.strip()


def generate_welcome_message(
    guild_name: str,
    new_member_name: str,
    member_count: int,
) -> str:
    """
    新メンバー向けの個別歓迎メッセージを生成する。
    """
    client = get_client()

    prompt = f"""あなたは「{guild_name}」というDiscordコミュニティの歓迎Botです。
新しいメンバーへの歓迎メッセージを送ってください。

【新メンバー名】: {new_member_name}
【現在のメンバー数】: {member_count}人

要件:
- {new_member_name}さんの名前を冒頭に入れる
- コミュニティに馴染めるよう温かく迎える
- 最初に何をすればいいか（自己紹介など）を一言添える
- 150文字以内
- 絵文字2〜3個
- Discordで自然な文体"""

    message = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=250,
        messages=[{"role": "user", "content": prompt}],
    )

    return message.content[0].text.strip()


def generate_silent_member_nudge(
    guild_name: str,
    member_name: str,
    days_silent: int,
) -> str:
    """
    静かになったメンバーへの声かけメッセージを生成する（管理者向けDM案）。
    """
    client = get_client()

    prompt = f"""あなたはコミュニティ管理者のアシスタントです。
最近Discordで静かになったメンバーへの声かけメッセージ案を作ってください。

【コミュニティ名】: {guild_name}
【メンバー名】: {member_name}
【最終発言からの日数】: 約{days_silent}日

要件:
- 押しつけがましくなく、自然に声をかける
- 「最近どう？」くらいの軽い感じ
- コミュニティの近況を一言添える
- 100文字以内
- 管理者がそのまま使えるDMのテキスト"""

    message = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=200,
        messages=[{"role": "user", "content": prompt}],
    )

    return message.content[0].text.strip()
