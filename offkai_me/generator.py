"""
Claude API を使ってオフ会LP用コンテンツを生成する
"""

import json
import os
from datetime import datetime

import anthropic
from dotenv import load_dotenv

load_dotenv()


def get_client() -> anthropic.Anthropic:
    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        raise ValueError("ANTHROPIC_API_KEY が設定されていません。.env ファイルを確認してください。")
    return anthropic.Anthropic(api_key=api_key)


SYSTEM_PROMPT = """あなたは若者向けコミュニティのオフ会企画のプロです。
入力されたコミュニティ情報をもとに、参加者が「絶対行きたい！」と思えるオフ会の企画・告知コンテンツを生成してください。

出力は必ず以下のJSON形式で返してください（マークダウンや説明文は不要、JSONのみ）:

{
  "catchcopy": "思わずシェアしたくなるキャッチコピー（20〜30文字）",
  "concept": "このオフ会のコンセプト説明（80〜120文字）",
  "highlights": [
    "参加するとこんな良いことがある①（30文字以内）",
    "参加するとこんな良いことがある②（30文字以内）",
    "参加するとこんな良いことがある③（30文字以内）"
  ],
  "target": "こんな人に来てほしい（50〜80文字）",
  "timeline": [
    {"time": "13:00", "title": "受付・交流タイム", "desc": "会場到着次第ゆるく交流スタート"},
    {"time": "13:30", "title": "タイトル", "desc": "内容説明"},
    {"time": "14:00", "title": "タイトル", "desc": "内容説明"},
    {"time": "15:30", "title": "タイトル", "desc": "内容説明"},
    {"time": "16:00", "title": "解散", "desc": "任意で二次会も！"}
  ],
  "icebreakers": [
    {
      "title": "アイスブレイク企画名①",
      "desc": "具体的なやり方の説明（50〜80文字）",
      "emoji": "🎯"
    },
    {
      "title": "アイスブレイク企画名②",
      "desc": "具体的なやり方の説明（50〜80文字）",
      "emoji": "🎲"
    },
    {
      "title": "アイスブレイク企画名③",
      "desc": "具体的なやり方の説明（50〜80文字）",
      "emoji": "🌟"
    }
  ],
  "note": "参加者へのひとこと（50〜80文字。温かく背中を押すメッセージ）"
}"""


def generate_event_content(
    community_name: str,
    theme: str,
    location: str,
    participant_count: str,
    atmosphere: str,
    date_hint: str,
) -> dict:
    """
    コミュニティ情報からオフ会LP用コンテンツをClaude APIで生成する。

    Returns:
        生成されたコンテンツのdict
    """
    client = get_client()

    user_message = f"""以下のコミュニティのオフ会を企画してください。

コミュニティ名: {community_name}
テーマ・ジャンル: {theme}
開催地域: {location}
想定参加人数: {participant_count}
雰囲気・方向性: {atmosphere}
開催希望時期: {date_hint if date_hint else "未定"}

このコミュニティにぴったりな、若者が「絶対行きたい！」と感じるオフ会コンテンツを生成してください。"""

    message = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=2000,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    raw = message.content[0].text.strip()

    # JSON部分だけを抽出（```json ... ``` で囲まれていた場合にも対応）
    if "```" in raw:
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]

    return json.loads(raw)


def render_html(
    generated: dict,
    community_name: str,
    location: str,
    date_hint: str,
    participant_count: str,
    form_url: str,
) -> str:
    """生成されたコンテンツからスタンドアロンHTMLを生成する"""

    highlights_html = "\n".join(
        f'<li class="highlight-item">{h}</li>'
        for h in generated.get("highlights", [])
    )

    timeline_html = "\n".join(
        f"""<div class="timeline-item">
          <div class="timeline-time">{t['time']}</div>
          <div class="timeline-content">
            <div class="timeline-title">{t['title']}</div>
            <div class="timeline-desc">{t['desc']}</div>
          </div>
        </div>"""
        for t in generated.get("timeline", [])
    )

    icebreakers_html = "\n".join(
        f"""<div class="ice-card">
          <div class="ice-emoji">{i['emoji']}</div>
          <div class="ice-title">{i['title']}</div>
          <div class="ice-desc">{i['desc']}</div>
        </div>"""
        for i in generated.get("icebreakers", [])
    )

    form_section = ""
    if form_url:
        form_section = f"""
    <section class="section form-section">
      <h2 class="section-title">参加申し込み</h2>
      <p style="text-align:center; margin-bottom: 24px; color: #555;">
        参加ご希望の方はこちらのフォームからお申し込みください
      </p>
      <div style="text-align:center;">
        <a href="{form_url}" target="_blank" class="apply-btn">参加を申し込む →</a>
      </div>
    </section>"""

    date_display = date_hint if date_hint else "日程調整中"
    generated_date = datetime.now().strftime("%Y年%m月%d日")

    return f"""<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{community_name} オフ会</title>
  <meta property="og:title" content="{community_name} オフ会｜{generated.get('catchcopy', '')}">
  <meta property="og:description" content="{generated.get('concept', '')}">
  <style>
    * {{ margin: 0; padding: 0; box-sizing: border-box; }}

    body {{
      font-family: -apple-system, BlinkMacSystemFont, 'Hiragino Sans',
                   'Yu Gothic', sans-serif;
      background: #0f0f1a;
      color: #f0f0f0;
      line-height: 1.7;
    }}

    /* ===== HERO ===== */
    .hero {{
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 40px 24px;
      background: linear-gradient(135deg, #1a1a3e 0%, #0d1b2a 50%, #1a1a3e 100%);
      position: relative;
      overflow: hidden;
    }}

    .hero::before {{
      content: '';
      position: absolute;
      width: 600px; height: 600px;
      background: radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%);
      top: -100px; left: -100px;
      border-radius: 50%;
    }}

    .hero::after {{
      content: '';
      position: absolute;
      width: 400px; height: 400px;
      background: radial-gradient(circle, rgba(236,72,153,0.1) 0%, transparent 70%);
      bottom: -50px; right: -50px;
      border-radius: 50%;
    }}

    .community-badge {{
      display: inline-block;
      background: rgba(99,102,241,0.2);
      border: 1px solid rgba(99,102,241,0.5);
      border-radius: 999px;
      padding: 6px 20px;
      font-size: 13px;
      color: #a5b4fc;
      letter-spacing: 0.05em;
      margin-bottom: 24px;
      position: relative; z-index: 1;
    }}

    .hero-title {{
      font-size: clamp(28px, 6vw, 52px);
      font-weight: 800;
      line-height: 1.2;
      margin-bottom: 20px;
      background: linear-gradient(135deg, #fff 0%, #a5b4fc 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      position: relative; z-index: 1;
    }}

    .hero-concept {{
      font-size: clamp(14px, 2vw, 18px);
      color: #94a3b8;
      max-width: 600px;
      margin-bottom: 40px;
      position: relative; z-index: 1;
    }}

    .meta-chips {{
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      justify-content: center;
      position: relative; z-index: 1;
    }}

    .chip {{
      background: rgba(255,255,255,0.08);
      border: 1px solid rgba(255,255,255,0.15);
      border-radius: 999px;
      padding: 8px 20px;
      font-size: 14px;
      color: #cbd5e1;
    }}

    .chip span {{ margin-right: 6px; }}

    /* ===== SECTIONS ===== */
    .section {{
      max-width: 800px;
      margin: 0 auto;
      padding: 60px 24px;
    }}

    .section-title {{
      font-size: 22px;
      font-weight: 700;
      color: #e2e8f0;
      margin-bottom: 32px;
      padding-bottom: 12px;
      border-bottom: 2px solid rgba(99,102,241,0.4);
    }}

    /* ===== HIGHLIGHTS ===== */
    .highlights-section {{ background: #13131f; }}

    .highlight-list {{
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }}

    .highlight-item {{
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 16px 20px;
      background: rgba(99,102,241,0.08);
      border: 1px solid rgba(99,102,241,0.2);
      border-radius: 12px;
      font-size: 15px;
      color: #e2e8f0;
    }}

    .highlight-item::before {{
      content: '✦';
      color: #6366f1;
      font-size: 18px;
      flex-shrink: 0;
    }}

    /* ===== TIMELINE ===== */
    .timeline-section {{ background: #0f0f1a; }}

    .timeline {{
      display: flex;
      flex-direction: column;
      gap: 0;
      position: relative;
    }}

    .timeline::before {{
      content: '';
      position: absolute;
      left: 72px;
      top: 0; bottom: 0;
      width: 2px;
      background: linear-gradient(to bottom, #6366f1, #ec4899);
    }}

    .timeline-item {{
      display: flex;
      gap: 24px;
      padding: 16px 0;
      align-items: flex-start;
    }}

    .timeline-time {{
      width: 60px;
      text-align: right;
      font-size: 13px;
      font-weight: 700;
      color: #6366f1;
      padding-top: 4px;
      flex-shrink: 0;
    }}

    .timeline-content {{
      flex: 1;
      background: rgba(255,255,255,0.04);
      border-radius: 10px;
      padding: 14px 18px;
      margin-left: 24px;
      border-left: 3px solid rgba(99,102,241,0.4);
    }}

    .timeline-title {{
      font-weight: 700;
      font-size: 15px;
      color: #e2e8f0;
      margin-bottom: 4px;
    }}

    .timeline-desc {{
      font-size: 13px;
      color: #94a3b8;
    }}

    /* ===== ICEBREAKERS ===== */
    .ice-section {{ background: #13131f; }}

    .ice-grid {{
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 20px;
    }}

    .ice-card {{
      background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 16px;
      padding: 24px 20px;
      text-align: center;
      transition: transform 0.2s, border-color 0.2s;
    }}

    .ice-card:hover {{
      transform: translateY(-4px);
      border-color: rgba(99,102,241,0.5);
    }}

    .ice-emoji {{ font-size: 36px; margin-bottom: 12px; }}
    .ice-title {{ font-weight: 700; font-size: 16px; color: #e2e8f0; margin-bottom: 10px; }}
    .ice-desc {{ font-size: 13px; color: #94a3b8; line-height: 1.6; }}

    /* ===== TARGET ===== */
    .target-section {{ background: #0f0f1a; }}

    .target-box {{
      background: linear-gradient(135deg,
        rgba(99,102,241,0.1) 0%, rgba(236,72,153,0.1) 100%);
      border: 1px solid rgba(99,102,241,0.3);
      border-radius: 16px;
      padding: 28px;
      font-size: 16px;
      color: #e2e8f0;
      line-height: 1.8;
    }}

    /* ===== FORM ===== */
    .form-section {{ background: #13131f; text-align: center; }}

    .apply-btn {{
      display: inline-block;
      background: linear-gradient(135deg, #6366f1 0%, #ec4899 100%);
      color: white;
      text-decoration: none;
      padding: 18px 48px;
      border-radius: 999px;
      font-size: 18px;
      font-weight: 700;
      transition: opacity 0.2s, transform 0.2s;
      letter-spacing: 0.05em;
    }}

    .apply-btn:hover {{
      opacity: 0.9;
      transform: translateY(-2px);
    }}

    /* ===== NOTE ===== */
    .note-section {{ background: #0f0f1a; text-align: center; }}

    .note-text {{
      font-size: 16px;
      color: #94a3b8;
      max-width: 500px;
      margin: 0 auto 16px;
      font-style: italic;
      line-height: 1.9;
    }}

    /* ===== FOOTER ===== */
    footer {{
      background: #0a0a12;
      text-align: center;
      padding: 24px;
      font-size: 12px;
      color: #475569;
    }}

    footer a {{
      color: #6366f1;
      text-decoration: none;
    }}

    @media (max-width: 600px) {{
      .timeline::before {{ left: 52px; }}
      .timeline-time {{ width: 44px; font-size: 11px; }}
    }}
  </style>
</head>
<body>

  <!-- HERO -->
  <section class="hero">
    <div class="community-badge">✦ {community_name}</div>
    <h1 class="hero-title">{generated.get('catchcopy', 'オフ会やります！')}</h1>
    <p class="hero-concept">{generated.get('concept', '')}</p>
    <div class="meta-chips">
      <div class="chip"><span>📍</span>{location}</div>
      <div class="chip"><span>📅</span>{date_display}</div>
      <div class="chip"><span>👥</span>定員 {participant_count}人</div>
    </div>
  </section>

  <!-- HIGHLIGHTS -->
  <div class="highlights-section">
    <section class="section">
      <h2 class="section-title">参加するとこうなる</h2>
      <ul class="highlight-list">
        {highlights_html}
      </ul>
    </section>
  </div>

  <!-- TARGET -->
  <div class="target-section">
    <section class="section">
      <h2 class="section-title">こんな人に来てほしい</h2>
      <div class="target-box">{generated.get('target', '')}</div>
    </section>
  </div>

  <!-- TIMELINE -->
  <div class="timeline-section">
    <section class="section">
      <h2 class="section-title">当日のタイムライン</h2>
      <div class="timeline">
        {timeline_html}
      </div>
    </section>
  </div>

  <!-- ICEBREAKERS -->
  <div class="ice-section">
    <section class="section">
      <h2 class="section-title">アイスブレイク企画</h2>
      <div class="ice-grid">
        {icebreakers_html}
      </div>
    </section>
  </div>

  <!-- NOTE -->
  <div class="note-section">
    <section class="section">
      <p class="note-text">"{generated.get('note', '')}"</p>
    </section>
  </div>

  <!-- FORM -->
  {form_section}

  <footer>
    <p>Generated by <a href="#">OffKai.me</a> — {generated_date}</p>
  </footer>

</body>
</html>"""
