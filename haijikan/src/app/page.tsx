"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Share2, ChevronUp, ChevronDown, Clock,
  TrendingUp, Flame, Filter,
} from "lucide-react";
import SkillMeter from "@/components/SkillMeter";
import {
  calculate, SNS_APPS, SKILLS,
  type SNSInputs, type SkillDef,
} from "@/lib/calculate";

// ── デフォルト値 ──────────────────────────────────────────

const DEFAULT: SNSInputs = {
  tiktok:    1.5,
  instagram: 1.0,
  twitter:   0.5,
  youtube:   1.0,
  line:      0.5,
  other:     0.0,
};

// ── SNS スライダー色マップ（CSS変数経由） ─────────────────

const APP_SLIDER_STYLE: Record<keyof SNSInputs, string> = {
  tiktok:    "#ff0050",
  instagram: "#e1306c",
  twitter:   "#1d9bf0",
  youtube:   "#ff0000",
  line:      "#06c755",
  other:     "#8b5cf6",
};

// ── Tailwind グラデーション → CSS グラデーション変換 ──────

const TW_COLORS: Record<string, string> = {
  "blue-500": "#3b82f6", "blue-600": "#2563eb",
  "cyan-500": "#06b6d4", "indigo-500": "#6366f1",
  "red-500": "#ef4444", "orange-500": "#f97316",
  "yellow-500": "#eab308", "green-500": "#22c55e",
  "teal-500": "#14b8a6", "emerald-500": "#10b981",
  "pink-500": "#ec4899", "purple-500": "#a855f7",
  "amber-500": "#f59e0b", "rose-500": "#f43f5e",
  "slate-500": "#64748b", "violet-500": "#8b5cf6",
};

export function resolveGradient(skill: SkillDef): string {
  const parts = skill.gradient.split(" ");
  const from = parts[0].replace("from-", "");
  const to   = parts[1].replace("to-", "");
  return `linear-gradient(90deg, ${TW_COLORS[from] ?? "#888"}, ${TW_COLORS[to] ?? "#aaa"})`;
}

// ── カテゴリ フィルター ────────────────────────────────────

const CATEGORIES = [
  { key: "all",      label: "すべて",   emoji: "✨" },
  { key: "language", label: "語学",     emoji: "🗣️" },
  { key: "tech",     label: "テック",   emoji: "💻" },
  { key: "finance",  label: "資格・お金", emoji: "💰" },
  { key: "career",   label: "読書",     emoji: "📚" },
  { key: "body",     label: "身体",     emoji: "💪" },
] as const;

type Category = typeof CATEGORIES[number]["key"];

// ── SliderRow ─────────────────────────────────────────────

function SNSSlider({
  app, value, onChange,
}: {
  app: typeof SNS_APPS[number];
  value: number;
  onChange: (v: number) => void;
}) {
  const color = APP_SLIDER_STYLE[app.key];
  const pct = `${(value / app.max) * 100}%`;
  const dec = () => onChange(Math.max(0, parseFloat((value - 0.5).toFixed(1))));
  const inc = () => onChange(Math.min(app.max, parseFloat((value + 0.5).toFixed(1))));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-medium text-slate-200">
          <span className="text-base">{app.emoji}</span>
          {app.label}
        </span>
        <div className="flex items-center gap-1.5">
          <button onClick={dec}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/80 text-slate-500 hover:border-slate-500 hover:text-slate-300 transition-colors"
          ><ChevronDown className="h-3.5 w-3.5" /></button>
          <span className="w-14 text-center text-base font-bold tabular-nums text-white">
            {value.toFixed(1)}h
          </span>
          <button onClick={inc}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/80 text-slate-500 hover:border-slate-500 hover:text-slate-300 transition-colors"
          ><ChevronUp className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      <div className="slider-wrap">
        <input
          type="range" min={0} max={app.max} step={0.5} value={value}
          style={{ "--pct": pct, "--color": color } as React.CSSProperties}
          className="sns-range"
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
    </div>
  );
}

// ── メインページ ──────────────────────────────────────────

export default function HaijikanPage() {
  const [inputs, setInputs] = useState<SNSInputs>(DEFAULT);
  const [category, setCategory] = useState<Category>("all");
  const set = (k: keyof SNSInputs) => (v: number) =>
    setInputs((p) => ({ ...p, [k]: v }));

  const result = useMemo(() => calculate(inputs), [inputs]);

  const filtered = useMemo(() =>
    category === "all"
      ? result.skillResults
      : result.skillResults.filter((s) => s.skill.category === category),
    [result, category],
  );

  const onShare = () => {
    const top3 = result.achievableThisYear.slice(0, 3);
    const skillStr = top3.length > 0
      ? top3.map((s) => `・${s.skill.label}（${s.skill.unit}）`).join("\n")
      : `・${result.skillResults[0]?.skill.label ?? "スキルアップ"}へ近づける`;

    const text =
      `📵 SNS廃時間コンバーター\n\n` +
      `私のSNS時間: ${result.totalHoursPerDay.toFixed(1)}h/日（年間${Math.round(result.totalHoursPerYear)}時間）\n\n` +
      `この時間を学習に使えば…\n${skillStr}\n\n` +
      `→ あなたも診断 https://haijikan.vercel.app`;
    if (navigator.share) void navigator.share({ text });
    else void navigator.clipboard.writeText(text).then(() => alert("コピーしました！"));
  };

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-12 md:pt-16">

      {/* ヘッダー */}
      <motion.header initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-10 text-center">
        <p className="section-label mb-2">SNS Time Converter</p>
        <h1 className="text-shimmer text-5xl font-black md:text-6xl">SNS廃時間<br className="md:hidden" />コンバーター</h1>
        <p className="mt-3 text-sm text-slate-500">
          そのスクロール時間を学習に変えたら、何が手に入るか
        </p>
      </motion.header>

      {/* ─────────── 入力 ─────────── */}
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .05 }}
        className="card p-6 space-y-5"
      >
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-base font-bold text-white">1日のSNS使用時間</h2>
          <p className="text-xs text-slate-500">スマホのスクリーンタイムを参考に</p>
        </div>

        {SNS_APPS.map((app) => (
          <SNSSlider
            key={app.key}
            app={app}
            value={inputs[app.key]}
            onChange={set(app.key)}
          />
        ))}

        {/* 合計サマリー */}
        <div className="mt-2 grid grid-cols-3 gap-3 pt-2 border-t border-white/5">
          <div className="text-center">
            <p className="text-xs text-slate-500 mb-1">合計/日</p>
            <p className="text-xl font-black text-white tabular-nums">
              {result.totalHoursPerDay.toFixed(1)}<span className="text-sm font-normal text-slate-400">h</span>
            </p>
          </div>
          <div className="text-center border-x border-white/5">
            <p className="text-xs text-slate-500 mb-1">年間</p>
            <p className="text-xl font-black text-white tabular-nums">
              {Math.round(result.totalHoursPerYear)}<span className="text-sm font-normal text-slate-400">h</span>
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-500 mb-1">日数換算</p>
            <p className="text-xl font-black text-orange-300 tabular-nums">
              {result.totalDaysPerYear}<span className="text-sm font-normal text-slate-400">日分</span>
            </p>
          </div>
        </div>
      </motion.section>

      {/* ─────────── ヘッドライン ─────────── */}
      <AnimatePresence mode="wait">
        {result.totalHoursPerDay > 0 && (
          <motion.div
            key={result.headline}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            transition={{ delay: .1 }}
            className="mt-5 rounded-2xl bg-gradient-to-r from-violet-500/20 to-pink-500/20 border border-violet-500/30 px-6 py-5 text-center"
          >
            <p className="text-xs text-violet-400 font-bold uppercase tracking-widest mb-2">
              <Flame className="inline h-3 w-3 mr-1" />変換結果
            </p>
            <p className="text-lg font-black text-white leading-snug">{result.headline}</p>
            {result.achievableThisYear.length > 0 && (
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {result.achievableThisYear.slice(0, 4).map((s) => (
                  <span key={s.skill.id}
                    className="rounded-full bg-green-500/15 border border-green-500/30 px-2.5 py-0.5 text-xs font-semibold text-green-300"
                  >
                    {s.skill.emoji} {s.skill.label}
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─────────── KPI ─────────── */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .12 }}
        className="mt-5 grid grid-cols-3 gap-3"
      >
        <div className="card p-4 text-center">
          <Clock className="h-4 w-4 text-slate-400 mx-auto mb-2" />
          <p className="text-xs text-slate-500">最も多い</p>
          <p className="mt-1 text-sm font-bold text-white">
            {result.topWaster ? `${result.topWaster.emoji} ${result.topWaster.label}` : "—"}
          </p>
          <p className="text-xs text-slate-600 mt-0.5">
            {result.topWaster ? `${inputs[result.topWaster.key].toFixed(1)}h/日` : ""}
          </p>
        </div>
        <div className="card p-4 text-center">
          <TrendingUp className="h-4 w-4 text-green-400 mx-auto mb-2" />
          <p className="text-xs text-slate-500">今年中に達成可能</p>
          <p className="mt-1 text-2xl font-black text-green-300">
            {result.achievableThisYear.length}
          </p>
          <p className="text-xs text-slate-600 mt-0.5">スキル</p>
        </div>
        <div className="card p-4 text-center">
          <Flame className="h-4 w-4 text-orange-400 mx-auto mb-2" />
          <p className="text-xs text-slate-500">年間ロス</p>
          <p className="mt-1 text-2xl font-black text-orange-300 tabular-nums">
            {result.totalDaysPerYear}
          </p>
          <p className="text-xs text-slate-600 mt-0.5">日分</p>
        </div>
      </motion.div>

      {/* ─────────── スキル変換一覧 ─────────── */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 }}
        className="mt-6"
      >
        {/* ヘッダー + カテゴリフィルター */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400" />スキル変換一覧
            </h2>
            <p className="text-xs text-slate-500">
              {SKILLS.length}スキル
            </p>
          </div>
          {/* カテゴリタブ */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                onClick={() => setCategory(c.key)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                  category === c.key
                    ? "bg-violet-600 text-white border border-violet-500"
                    : "border border-slate-700/60 bg-white/[0.03] text-slate-400 hover:border-slate-500 hover:text-slate-200"
                }`}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* スキルカード一覧 */}
        <div className="space-y-3">
          {filtered.map((sr, i) => (
            <SkillMeterWrapper key={sr.skill.id} skillResult={sr} index={i} />
          ))}
        </div>
      </motion.section>

      {/* ─────────── シェア ─────────── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .2 }}
        className="mt-6"
      >
        <button onClick={onShare}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-violet-700/40 bg-violet-500/10 py-4 text-sm font-bold text-violet-300 hover:bg-violet-500/20 transition-colors"
        >
          <Share2 className="h-4 w-4" />結果をシェアして友達に知らせる
        </button>
      </motion.div>

      {/* ─────────── 前提説明 ─────────── */}
      <section className="mt-8 rounded-2xl border border-white/5 bg-white/[0.018] px-5 py-5">
        <p className="text-xs font-semibold text-slate-500 mb-3">計算の前提・参考文献</p>
        <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
          <li>・TOEIC 600点: 約300時間、800点: 約600時間（英語学習一般的な目安）</li>
          <li>・Python基礎: 約100時間、副業レベル: 約400時間（プログラミングスクール調査参考）</li>
          <li>・FP3級・簿記3級: 各約100時間（試験対策目安）</li>
          <li>・読書: 1冊5時間として計算</li>
          <li>・個人差があります。学習効率・集中度により前後します</li>
        </ul>
      </section>

      <footer className="mt-10 text-center text-xs text-slate-700">
        SNS廃時間コンバーター — あなたの時間の使い方を、見直すきっかけに
      </footer>
    </main>
  );
}

// SkillMeter に resolveGradient を渡す wrapper
function SkillMeterWrapper({
  skillResult, index,
}: {
  skillResult: ReturnType<typeof calculate>["skillResults"][number];
  index: number;
}) {
  const { skill, progress, monthsToAchieve, alreadyAchievable } = skillResult;
  const gradient = resolveGradient(skill);

  const timeLabel = monthsToAchieve === Infinity
    ? "—"
    : monthsToAchieve < 1
    ? `${Math.round(monthsToAchieve * 30)}日`
    : monthsToAchieve < 12
    ? `${monthsToAchieve.toFixed(1)}ヶ月`
    : `${(monthsToAchieve / 12).toFixed(1)}年`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.35 }}
      className={`rounded-2xl p-4 border transition-colors ${
        alreadyAchievable
          ? "bg-white/[0.06] border-white/15"
          : "bg-white/[0.025] border-white/5"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="text-xl shrink-0 mt-0.5">{skill.emoji}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className={`text-sm font-bold ${alreadyAchievable ? "text-white" : "text-slate-300"}`}>
                {skill.label}
              </p>
              {alreadyAchievable && (
                <span className="rounded-full bg-green-500/20 border border-green-500/30 px-2 py-0.5 text-[10px] font-bold text-green-300">
                  今年中に{skill.unit}可能
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500 leading-snug">{skill.subLabel}</p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className={`text-base font-black tabular-nums ${alreadyAchievable ? "text-green-300" : "text-slate-400"}`}>
            {timeLabel}
          </p>
          <p className="text-[10px] text-slate-600">で{skill.unit}</p>
        </div>
      </div>

      <div className="mt-3">
        <div className="skill-bar-track">
          <motion.div
            className="skill-bar-fill"
            style={{ background: gradient }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, progress)}%` }}
            transition={{ duration: 0.7, delay: index * 0.04 + 0.1, ease: [0.4, 0, 0.2, 1] }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <p className="text-[10px] text-slate-600 truncate pr-2">{skill.impact}</p>
          <p className={`text-[10px] tabular-nums font-bold shrink-0 ${alreadyAchievable ? "text-green-400" : "text-slate-500"}`}>
            {progress}%
          </p>
        </div>
      </div>
    </motion.div>
  );
}
