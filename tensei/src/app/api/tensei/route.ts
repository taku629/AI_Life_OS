import { NextRequest } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: process.env.AI_BASE_URL ?? "https://api.openai.com/v1",
  apiKey: process.env.AI_API_KEY ?? process.env.OPENAI_API_KEY ?? "dummy",
});

const MODEL = process.env.AI_MODEL ?? "gpt-4o-mini";

export async function POST(req: NextRequest) {
  const { job, skill, flaw } = (await req.json()) as {
    job: string;
    skill: string;
    flaw: string;
  };

  if (!job || !skill || !flaw) {
    return new Response(JSON.stringify({ error: "入力が不足しています" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const prompt = `あなたは「なろう系異世界転生」の世界観を熟知した神様です。
以下の人間を異世界に転生させてください。

現在の職業: ${job}
得意なこと: ${skill}
弱点: ${flaw}

以下のJSON形式で回答してください（他のテキストは不要）:

{
  "title": "転生タイトル（「〜だった俺が、転生したら〜な件」形式で面白く、30文字以内）",
  "world": "転生先の世界観（50文字程度、具体的で面白い世界設定）",
  "cheatSkill": "チートスキル名（10文字以内、かっこよく）",
  "cheatSkillDesc": "チートスキルの説明（40文字程度、なぜ得意なことが最強スキルになったか）",
  "weakness": "デバフスキル名（8文字以内）",
  "weaknessDesc": "デバフの説明（30文字程度、弱点がどう異世界で悪化したか笑える感じで）",
  "party": [
    {"name": "キャラ名（6文字以内）", "role": "役割（4文字以内）"},
    {"name": "キャラ名（6文字以内）", "role": "役割（4文字以内）"},
    {"name": "キャラ名（6文字以内）", "role": "役割（4文字以内）"}
  ],
  "firstQuest": "最初のクエスト内容（50文字程度、具体的で面白い）",
  "verdict": "AIによる一言判定（60文字程度、このキャラの異世界適性を評価）",
  "rarity": "SSR か SR か R（スキルの強さによって判定）"
}`;

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const completion = await client.chat.completions.create({
          model: MODEL,
          messages: [{ role: "user", content: prompt }],
          stream: true,
          max_tokens: 800,
          temperature: 1.0,
        });

        for await (const chunk of completion) {
          const delta = chunk.choices[0]?.delta?.content ?? "";
          if (delta) {
            controller.enqueue(encoder.encode(delta));
          }
        }
        controller.close();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "AI error";
        controller.enqueue(encoder.encode(JSON.stringify({ error: msg })));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
