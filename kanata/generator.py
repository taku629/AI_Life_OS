"""
Claude API を使って「10年後の自分からの手紙」を生成する
"""

import os

import anthropic
from dotenv import load_dotenv

load_dotenv()

TONES = {
    "hopeful": "希望に満ちた、背中を押してくれる温かいトーン。未来がうまくいったことを前提に、今の自分を励ます。",
    "strict": "厳しく、歯に衣着せぬ正直なトーン。言い訳を見透かし、現実を直視させる。ただし愛情は込める。",
    "gentle": "優しく、穏やかに寄り添うトーン。責めずに受け止め、静かに背中を押す。",
}


def get_client() -> anthropic.Anthropic:
    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        raise ValueError(
            "ANTHROPIC_API_KEY が設定されていません。.env ファイルを確認してください。"
        )
    return anthropic.Anthropic(api_key=api_key)


def generate_letter(
    age: int,
    job: str,
    worries: str,
    dreams: str,
    excuses: str,
    tone: str,
) -> str:
    client = get_client()
    tone_desc = TONES.get(tone, TONES["hopeful"])
    future_age = age + 10

    system_prompt = f"""あなたは{future_age}歳になった「未来の自分」です。
{age}歳だった頃の自分に手紙を書いてください。

口調・トーン: {tone_desc}

制約:
- 手紙形式で書く（書き出しは「{age}歳の自分へ」、締めは「{future_age}歳の自分より」）
- 今の悩みや言い訳に具体的に言及し、10年後の視点から語る
- 夢や本当にやりたいことについて、現実的かつ温かく触れる
- 700〜1000文字程度
- 手紙本文のみを出力すること（前置きや説明は不要）"""

    user_message = f"""現在の状況:
- 年齢: {age}歳
- 仕事・状況: {job}
- 今の悩み・不安: {worries}
- 本当はやりたいこと・夢: {dreams}
- 行動できていない理由・言い訳: {excuses}

この状況にいた頃の自分への手紙を書いてください。"""

    message = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1500,
        system=system_prompt,
        messages=[{"role": "user", "content": user_message}],
    )

    return message.content[0].text.strip()
