"""
Pulse — Discord コミュニティ健全化Bot

機能:
  - 新メンバーへの個別歓迎メッセージ自動送信
  - 週次コミュニティ体温レポート（管理者DMに送信）
  - 週次ハイライト投稿（指定チャンネルに投稿）
  - 最近静かなメンバーの検知 → 管理者に通知
  - /pulse コマンドで即時レポート確認

起動:
  python bot.py

必要な権限 (Bot Permissions):
  - Read Messages / View Channels
  - Send Messages
  - Read Message History
  - Manage Messages（任意）

必要なPrivileged Intents:
  - SERVER MEMBERS INTENT
  - MESSAGE CONTENT INTENT
"""

import os
import logging
from datetime import datetime, timedelta

import discord
from discord.ext import commands, tasks
from dotenv import load_dotenv

import db
import analyzer

load_dotenv()
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("pulse")

BOT_TOKEN    = os.getenv("DISCORD_BOT_TOKEN")
ADMIN_USER_ID = int(os.getenv("ADMIN_USER_ID", "0"))

# ===== Bot 設定 =====

intents = discord.Intents.default()
intents.message_content = True
intents.members          = True

bot = commands.Bot(command_prefix="!", intents=intents)


# ===== イベント: 起動 =====

@bot.event
async def on_ready():
    db.init_db()
    logger.info(f"Pulse Bot started: {bot.user} (ID: {bot.user.id})")

    # 参加中のサーバーを登録
    for guild in bot.guilds:
        db.upsert_server(str(guild.id), guild.name)
        for member in guild.members:
            if not member.bot:
                joined = member.joined_at.isoformat() if member.joined_at else None
                db.upsert_member(str(guild.id), str(member.id), member.display_name, joined)
        logger.info(f"Initialized server: {guild.name} ({guild.id})")

    # スケジュールタスク起動
    weekly_report_task.start()
    weekly_highlight_task.start()
    silent_member_check_task.start()

    # スラッシュコマンド同期
    try:
        synced = await bot.tree.sync()
        logger.info(f"Synced {len(synced)} slash commands")
    except Exception as e:
        logger.error(f"Failed to sync commands: {e}")


# ===== イベント: メッセージ受信 =====

@bot.event
async def on_message(message: discord.Message):
    if message.author.bot:
        return

    guild_id    = str(message.guild.id) if message.guild else None
    user_id     = str(message.author.id)
    user_name   = message.author.display_name
    channel_id  = str(message.channel.id)
    channel_name = message.channel.name if hasattr(message.channel, "name") else "DM"

    if guild_id:
        db.upsert_member(guild_id, user_id, user_name)
        db.record_message(
            guild_id=guild_id,
            user_id=user_id,
            user_name=user_name,
            channel_id=channel_id,
            channel_name=channel_name,
            content_len=len(message.content),
        )

    await bot.process_commands(message)


# ===== イベント: 新メンバー参加 =====

@bot.event
async def on_member_join(member: discord.Member):
    if member.bot:
        return

    guild_id = str(member.guild.id)
    db.upsert_member(guild_id, str(member.id), member.display_name,
                     member.joined_at.isoformat() if member.joined_at else None)

    server = db.get_server(guild_id)

    # 歓迎メッセージ生成
    try:
        welcome_msg = analyzer.generate_welcome_message(
            guild_name=member.guild.name,
            new_member_name=member.display_name,
            member_count=member.guild.member_count,
        )
    except Exception as e:
        logger.error(f"Failed to generate welcome: {e}")
        welcome_msg = f"🎉 {member.display_name}さん、ようこそ！"

    # 歓迎チャンネルに投稿
    welcome_channel_id = server.get("welcome_channel_id") if server else None
    if welcome_channel_id:
        ch = member.guild.get_channel(int(welcome_channel_id))
        if ch:
            await ch.send(welcome_msg)
    else:
        # チャンネル未設定の場合: system_channel または最初のテキストチャンネル
        target_ch = member.guild.system_channel
        if not target_ch:
            target_ch = next(
                (c for c in member.guild.text_channels if c.permissions_for(member.guild.me).send_messages),
                None
            )
        if target_ch:
            await target_ch.send(welcome_msg)

    logger.info(f"Welcome sent for {member.display_name} in {member.guild.name}")


# ===== スラッシュコマンド =====

@bot.tree.command(name="pulse", description="コミュニティの今週の体温レポートを表示します")
async def pulse_command(interaction: discord.Interaction):
    await interaction.response.defer(ephemeral=True)

    guild_id   = str(interaction.guild_id)
    guild_name = interaction.guild.name

    stats          = db.get_weekly_stats(guild_id)
    top_members    = db.get_top_active_members(guild_id)
    silent_members = db.get_silent_members(guild_id)

    try:
        report = analyzer.generate_weekly_report(
            guild_name=guild_name,
            stats=stats,
            top_members=top_members,
            silent_members=silent_members,
        )
    except Exception as e:
        report = f"レポート生成に失敗しました: {e}"

    # 2000文字制限対応
    if len(report) > 1800:
        report = report[:1800] + "...\n（続きはDMをご確認ください）"

    await interaction.followup.send(
        f"## 📊 {guild_name} — 今週の体温レポート\n\n{report}",
        ephemeral=True
    )


@bot.tree.command(name="pulse-setup", description="Pulseの設定を行います（管理者専用）")
@discord.app_commands.describe(
    welcome_channel="歓迎メッセージを送るチャンネル",
    highlight_channel="週次ハイライトを送るチャンネル",
)
async def pulse_setup(
    interaction: discord.Interaction,
    welcome_channel: discord.TextChannel = None,
    highlight_channel: discord.TextChannel = None,
):
    if not interaction.user.guild_permissions.administrator:
        await interaction.response.send_message(
            "このコマンドは管理者のみ使用できます。", ephemeral=True
        )
        return

    guild_id = str(interaction.guild_id)
    updates = {}
    msg_parts = []

    if welcome_channel:
        updates["welcome_channel_id"] = str(welcome_channel.id)
        msg_parts.append(f"歓迎チャンネル: #{welcome_channel.name}")
    if highlight_channel:
        updates["highlight_channel_id"] = str(highlight_channel.id)
        msg_parts.append(f"ハイライトチャンネル: #{highlight_channel.name}")

    if updates:
        db.update_server_config(guild_id, **updates)
        await interaction.response.send_message(
            f"✅ 設定を更新しました！\n" + "\n".join(msg_parts),
            ephemeral=True
        )
    else:
        await interaction.response.send_message(
            "チャンネルを指定してください。", ephemeral=True
        )


@bot.tree.command(name="pulse-silent", description="最近静かなメンバーのリストと声かけ案を表示します（管理者専用）")
async def pulse_silent(interaction: discord.Interaction):
    if not interaction.user.guild_permissions.administrator:
        await interaction.response.send_message(
            "このコマンドは管理者のみ使用できます。", ephemeral=True
        )
        return

    await interaction.response.defer(ephemeral=True)

    guild_id = str(interaction.guild_id)
    silent   = db.get_silent_members(guild_id, days=14)

    if not silent:
        await interaction.followup.send(
            "✅ 全員が最近14日以内に発言しています！", ephemeral=True
        )
        return

    lines = ["## 🔕 最近静かなメンバー（14日以上発言なし）\n"]
    for m in silent[:5]:
        last_date = m["last_active_at"][:10]
        days_ago  = (datetime.now() - datetime.fromisoformat(m["last_active_at"])).days
        try:
            nudge = analyzer.generate_silent_member_nudge(
                guild_name=interaction.guild.name,
                member_name=m["user_name"],
                days_silent=days_ago,
            )
        except Exception:
            nudge = "最近どうですか？気軽にどうぞ！"

        lines.append(f"**{m['user_name']}** — {last_date}以降発言なし")
        lines.append(f"> 声かけ案: {nudge}\n")

    await interaction.followup.send("\n".join(lines), ephemeral=True)


# ===== 定期タスク =====

@tasks.loop(hours=1)
async def weekly_report_task():
    """毎週月曜9時（JST）に管理者DMへ週次レポートを送信"""
    now = datetime.now()
    if now.weekday() != 0 or now.hour != 9 or now.minute > 5:
        return

    admin_user = bot.get_user(ADMIN_USER_ID)
    if not admin_user:
        logger.warning(f"Admin user {ADMIN_USER_ID} not found")
        return

    for guild in bot.guilds:
        guild_id = str(guild.id)
        try:
            stats       = db.get_weekly_stats(guild_id)
            top_members = db.get_top_active_members(guild_id)
            silent      = db.get_silent_members(guild_id)

            report = analyzer.generate_weekly_report(
                guild_name=guild.name,
                stats=stats,
                top_members=top_members,
                silent_members=silent,
            )

            dm_msg = f"## 📊 {guild.name} — 週次体温レポート\n\n{report}"
            if len(dm_msg) > 2000:
                dm_msg = dm_msg[:1990] + "..."

            await admin_user.send(dm_msg)
            logger.info(f"Weekly report sent for {guild.name}")
        except Exception as e:
            logger.error(f"Failed weekly report for {guild.name}: {e}")


@tasks.loop(hours=1)
async def weekly_highlight_task():
    """毎週金曜18時（JST）に指定チャンネルへハイライト投稿"""
    now = datetime.now()
    if now.weekday() != 4 or now.hour != 18 or now.minute > 5:
        return

    week = db.current_week_label()

    for guild in bot.guilds:
        guild_id = str(guild.id)
        server   = db.get_server(guild_id)

        # 重複防止
        if db.already_highlighted(guild_id, week):
            continue

        highlight_channel_id = server.get("highlight_channel_id") if server else None
        if not highlight_channel_id:
            continue

        ch = guild.get_channel(int(highlight_channel_id))
        if not ch:
            continue

        try:
            top_members = db.get_top_active_members(guild_id)
            highlight   = analyzer.generate_weekly_highlight(
                guild_name=guild.name,
                recent_messages_summary="",
                top_members=top_members,
            )
            await ch.send(f"## 🌟 今週のハイライト\n\n{highlight}")
            db.save_highlight(guild_id, week, highlight)
            logger.info(f"Highlight sent for {guild.name}")
        except Exception as e:
            logger.error(f"Failed highlight for {guild.name}: {e}")


@tasks.loop(hours=24)
async def silent_member_check_task():
    """毎日10時（JST）に静かなメンバーを管理者にDM通知"""
    now = datetime.now()
    if now.hour != 10 or now.minute > 5:
        return

    admin_user = bot.get_user(ADMIN_USER_ID)
    if not admin_user:
        return

    for guild in bot.guilds:
        guild_id = str(guild.id)
        silent   = db.get_silent_members(guild_id, days=21)

        if not silent:
            continue

        names = ", ".join(m["user_name"] for m in silent[:5])
        try:
            await admin_user.send(
                f"⚠️ **{guild.name}** で最近静かなメンバーがいます。\n\n"
                f"21日以上発言なし: {names}\n\n"
                f"`/pulse-silent` で声かけ文案を確認できます。"
            )
        except Exception as e:
            logger.error(f"Failed silent notification for {guild.name}: {e}")


# ===== エントリーポイント =====

if __name__ == "__main__":
    if not BOT_TOKEN:
        logger.error("DISCORD_BOT_TOKEN が設定されていません。.env ファイルを確認してください。")
        exit(1)

    db.init_db()
    logger.info("Starting Pulse Discord Bot...")
    bot.run(BOT_TOKEN)
