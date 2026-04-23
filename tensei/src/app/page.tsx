"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Sword, Shield, Zap, Share2, RotateCcw } from "lucide-react";

type TenseiResult = {
  title: string;
  world: string;
  cheatSkill: string;
  cheatSkillDesc: string;
  weakness: string;
  weaknessDesc: string;
  party: { name: string; role: string }[];
  firstQuest: string;
  verdict: string;
  rarity: "SSR" | "SR" | "R";
};

const JOBS = ["大学生", "会社員", "エンジニア", "デザイナー", "営業", "医師", "教師", "料理人", "アーティスト", "フリーター", "その他"];
const SKILLS = ["コミュ力が高い", "論理的思考", "体力がある", "記憶力が良い", "絵が上手い", "料理が得意", "プログラミング", "数学が得意", "歌が上手い", "寝るのが得意", "その他"];
const FLAWS = ["飽き性", "方向音痴", "お金が無い", "運動が苦手", "人見知り", "遅刻が多い", "心配性", "頑固", "先延ばし癖", "食べすぎ", "その他"];

export default function TenseiPage() {
  const [job, setJob] = useState("");
  const [jobCustom, setJobCustom] = useState("");
  const [skill, setSkill] = useState("");
  const [skillCustom, setSkillCustom] = useState("");
  const [flaw, setFlaw] = useState("");
  const [flawCustom, setFlawCustom] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TenseiResult | null>(null);
  const [streamText, setStreamText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const getVal = (sel: string, custom: string) => sel === "その他" ? custom : sel;

  const canSubmit = getVal(job, jobCustom) && getVal(skill, skillCustom) && getVal(flaw, flawCustom);

  const onSubmit = async () => {
    if (!canSubmit) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setStreamText("");

    try {
      const res = await fetch("/api/tensei", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job: getVal(job, jobCustom),
          skill: getVal(skill, skillCustom),
          flaw: getVal(flaw, flawCustom),
        }),
      });

      if (!res.ok) throw new Error("転生に失敗しました…");
      if (!res.body) throw new Error("レスポンスが空です");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        accumulated += chunk;
        setStreamText(accumulated);
      }

      // parse JSON after streaming completes
      const jsonMatch = accumulated.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("解析エラー");
      const parsed = JSON.parse(jsonMatch[0]) as TenseiResult;
      setResult(parsed);
      setStreamText("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "不明なエラー");
    } finally {
      setLoading(false);
    }
  };

  const onReset = () => {
    setResult(null);
    setStreamText("");
    setError(null);
  };

  const onShare = () => {
    if (!result) return;
    const text = `${result.title}\n\nチートスキル：${result.cheatSkill}\n世界：${result.world}\n\n転生AI で診断 → https://tensei.ai`;
    if (navigator.share) {
      void navigator.share({ text });
    } else {
      void navigator.clipboard.writeText(text);
      alert("クリップボードにコピーしました！");
    }
  };

  const rarityColor = result?.rarity === "SSR"
    ? "rarity-SSR"
    : result?.rarity === "SR"
    ? "text-violet-300"
    : "text-slate-300";

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 md:py-16">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-10 text-center"
      >
        <p className="mb-2 text-xs uppercase tracking-[0.3em] text-violet-400">Isekai Simulator</p>
        <h1 className="text-4xl font-black tracking-tight text-white md:text-5xl glow-gold">
          転生AI
        </h1>
        <p className="mt-3 text-sm text-slate-400">
          あなたの情報を入力すると、AIが異世界転生先を診断します
        </p>
      </motion.div>

      <AnimatePresence mode="wait">
        {!result ? (
          /* Input Form */
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="card-isekai p-6 md:p-8"
          >
            {/* Job */}
            <Section icon={<Sword className="h-4 w-4 text-yellow-400" />} label="現在の職業" required>
              <ChipGroup options={JOBS} value={job} onChange={setJob} />
              {job === "その他" && (
                <input
                  className="mt-3 w-full rounded-lg border border-violet-800/50 bg-violet-950/50 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                  placeholder="自由入力..."
                  value={jobCustom}
                  onChange={(e) => setJobCustom(e.target.value)}
                />
              )}
            </Section>

            {/* Skill */}
            <Section icon={<Zap className="h-4 w-4 text-yellow-400" />} label="あなたの得意なこと" required>
              <ChipGroup options={SKILLS} value={skill} onChange={setSkill} />
              {skill === "その他" && (
                <input
                  className="mt-3 w-full rounded-lg border border-violet-800/50 bg-violet-950/50 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                  placeholder="自由入力..."
                  value={skillCustom}
                  onChange={(e) => setSkillCustom(e.target.value)}
                />
              )}
            </Section>

            {/* Flaw */}
            <Section icon={<Shield className="h-4 w-4 text-violet-400" />} label="あなたの弱点" required>
              <ChipGroup options={FLAWS} value={flaw} onChange={setFlaw} />
              {flaw === "その他" && (
                <input
                  className="mt-3 w-full rounded-lg border border-violet-800/50 bg-violet-950/50 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                  placeholder="自由入力..."
                  value={flawCustom}
                  onChange={(e) => setFlawCustom(e.target.value)}
                />
              )}
            </Section>

            {error && (
              <p className="mt-4 rounded-lg bg-rose-500/20 px-4 py-2 text-sm text-rose-300">{error}</p>
            )}

            <button
              onClick={onSubmit}
              disabled={!canSubmit || loading}
              className="btn-isekai mt-8 flex w-full items-center justify-center gap-2 rounded-xl py-4 font-bold text-white text-base"
            >
              {loading ? (
                <>
                  <Sparkles className="h-4 w-4 animate-pulse" />
                  転生先を生成中...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  転生する
                </>
              )}
            </button>

            {/* Streaming preview */}
            {streamText && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-6 rounded-lg border border-violet-800/30 bg-violet-950/40 p-4 text-xs leading-6 text-violet-300 font-mono whitespace-pre-wrap"
              >
                {streamText}
                <span className="inline-block w-2 h-4 bg-violet-400 animate-pulse ml-1 align-middle" />
              </motion.div>
            )}
          </motion.div>
        ) : (
          /* Result Card */
          <motion.div
            key="result"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* Rarity banner */}
            <div className="text-center">
              <span className={`text-2xl font-black tracking-widest ${rarityColor}`}>
                ★ {result.rarity} ★
              </span>
            </div>

            {/* Main card */}
            <div className="card-isekai glow-purple overflow-hidden">
              {/* Title */}
              <div className="border-b border-violet-800/40 bg-gradient-to-r from-violet-900/60 to-indigo-900/60 px-6 py-5">
                <p className="text-xs uppercase tracking-[0.2em] text-violet-400">転生タイトル</p>
                <h2 className="mt-1 text-xl font-black leading-tight text-yellow-300 md:text-2xl">
                  {result.title}
                </h2>
              </div>

              <div className="space-y-5 px-6 py-5">
                {/* World */}
                <Row label="転生先の世界">
                  <p className="text-sm leading-6 text-slate-200">{result.world}</p>
                </Row>

                {/* Cheat Skill */}
                <Row label="チートスキル" accent>
                  <div className="skill-badge inline-block mb-2">{result.cheatSkill}</div>
                  <p className="text-sm leading-6 text-slate-300">{result.cheatSkillDesc}</p>
                </Row>

                {/* Weakness */}
                <Row label="弱点（デバフ）">
                  <div className="inline-block mb-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1 text-sm font-semibold text-rose-300">
                    {result.weakness}
                  </div>
                  <p className="text-sm leading-6 text-slate-300">{result.weaknessDesc}</p>
                </Row>

                {/* Party */}
                <Row label="パーティメンバー">
                  <div className="flex flex-wrap gap-2">
                    {(result.party ?? []).map((p) => (
                      <div key={p.name} className="rounded-lg border border-violet-700/40 bg-violet-900/40 px-3 py-1.5 text-xs">
                        <span className="font-bold text-violet-200">{p.name}</span>
                        <span className="ml-1.5 text-violet-400">/ {p.role}</span>
                      </div>
                    ))}
                  </div>
                </Row>

                {/* First Quest */}
                <Row label="最初のクエスト">
                  <p className="text-sm leading-6 text-slate-200">{result.firstQuest}</p>
                </Row>

                {/* Verdict */}
                <div className="rounded-xl border border-yellow-400/30 bg-yellow-400/10 px-4 py-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-yellow-400">AI の判定</p>
                  <p className="mt-1.5 text-sm leading-6 text-yellow-100">{result.verdict}</p>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-3">
              <button
                onClick={onShare}
                className="btn-isekai flex flex-1 items-center justify-center gap-2 rounded-xl py-3 font-bold text-white text-sm"
              >
                <Share2 className="h-4 w-4" />
                シェアする
              </button>
              <button
                onClick={onReset}
                className="flex items-center justify-center gap-2 rounded-xl border border-violet-700/50 bg-violet-900/30 px-5 py-3 text-sm font-semibold text-violet-300 hover:bg-violet-900/50 transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                もう一度
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function Section({
  icon,
  label,
  required,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-6 last:mb-0">
      <div className="mb-3 flex items-center gap-2">
        {icon}
        <span className="text-sm font-semibold text-slate-200">{label}</span>
        {required && <span className="text-xs text-violet-400">*</span>}
      </div>
      {children}
    </div>
  );
}

function ChipGroup({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
            value === opt
              ? "bg-violet-600 text-white border border-violet-500"
              : "border border-violet-800/50 bg-violet-950/50 text-slate-400 hover:border-violet-600/50 hover:text-slate-200"
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function Row({
  label,
  accent,
  children,
}: {
  label: string;
  accent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className={`mb-1.5 text-xs font-semibold uppercase tracking-[0.15em] ${accent ? "text-yellow-400" : "text-violet-400"}`}>
        {label}
      </p>
      {children}
    </div>
  );
}
