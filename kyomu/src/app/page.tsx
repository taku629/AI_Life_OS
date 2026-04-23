"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Hourglass, Star, Calendar, Clock, Share2,
  ChevronUp, ChevronDown, Zap, ArrowRight, TrendingUp,
} from "lucide-react";
import Timeline from "@/components/Timeline";
import { calculate, type KyomuInputs } from "@/lib/calculate";

// ── デフォルト値 ──────────────────────────────────────────

const DEFAULT: KyomuInputs = {
  sleep:    7,
  work:     9,
  commute:  1.5,
  meals:    1,
  chores:   1,
  sns:      2,
  other:    0.5,
  age:      28,
  lifeExpectancy: 85,
};

// ── レベルスタイル ─────────────────────────────────────────

const LEVEL_META = {
  excellent: { label: "生産性エリート",   card: "card-green",  text: "text-green-300",  badge: "bg-green-500/20 text-green-300 border-green-500/40"  },
  good:      { label: "まずまず健全",      card: "card-cyan",   text: "text-cyan-300",   badge: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"    },
  average:   { label: "平均的な社会人",    card: "card-amber",  text: "text-yellow-300", badge: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40" },
  poor:      { label: "時間が足りてない",  card: "card-orange", text: "text-orange-300", badge: "bg-orange-500/20 text-orange-300 border-orange-500/40" },
  critical:  { label: "時間破産寸前",      card: "card-red",    text: "text-red-300",    badge: "bg-red-500/20 text-red-300 border-red-500/40"       },
} as const;

// ── SliderRow ─────────────────────────────────────────────

function SliderRow({
  label, emoji, value, min, max, step, accent, onChange,
}: {
  label: string; emoji: string; value: number;
  min: number; max: number; step: number;
  accent?: boolean; onChange: (v: number) => void;
}) {
  const pct = `${((value - min) / (max - min)) * 100}%`;
  const fmt = value % 1 === 0 ? String(value) : value.toFixed(1);
  const dec = () => onChange(Math.max(min, parseFloat((value - step).toFixed(2))));
  const inc = () => onChange(Math.min(max, parseFloat((value + step).toFixed(2))));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-200">
          {emoji} {label}
        </span>
        <div className="flex items-center gap-1.5">
          <button onClick={dec}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/80 text-slate-500 hover:border-slate-500 hover:text-slate-300 transition-colors"
          ><ChevronDown className="h-3.5 w-3.5" /></button>
          <span className={`w-16 text-center text-base font-bold tabular-nums ${accent ? "text-green-300" : "text-white"}`}>
            {fmt}h
          </span>
          <button onClick={inc}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/80 text-slate-500 hover:border-slate-500 hover:text-slate-300 transition-colors"
          ><ChevronUp className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      <div className="slider-wrap">
        <input type="range" min={min} max={max} step={step} value={value}
          style={{ "--pct": pct } as React.CSSProperties}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
    </div>
  );
}

// ── KPI カード ────────────────────────────────────────────

function KpiCard({ icon, label, value, sub, highlight }: {
  icon: React.ReactNode; label: string; value: string; sub?: string; highlight?: boolean;
}) {
  return (
    <div className={`rounded-2xl p-4 ${highlight ? "card-green" : "card"}`}>
      <div className={`mb-2 ${highlight ? "text-green-400" : "text-slate-400"}`}>{icon}</div>
      <p className="text-xs text-slate-500 leading-tight">{label}</p>
      <p className={`mt-1 text-lg font-bold leading-tight ${highlight ? "text-green-300" : "text-white"}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-600 leading-tight">{sub}</p>}
    </div>
  );
}

// ── SectionHeader ─────────────────────────────────────────

function SectionHeader({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-base font-bold text-white">{title}</h2>
      {desc && <p className="mt-0.5 text-xs text-slate-500">{desc}</p>}
    </div>
  );
}

// ── メインページ ──────────────────────────────────────────

export default function KyomuPage() {
  const [inputs, setInputs] = useState<KyomuInputs>(DEFAULT);
  const set = (k: keyof KyomuInputs) => (v: number) =>
    setInputs((p) => ({ ...p, [k]: v }));

  const result = useMemo(() => calculate(inputs), [inputs]);
  const lm = LEVEL_META[result.productivityLevel];

  const onShare = () => {
    const text =
      `⏰ 1日の虚無時間を計算したら…\n\n` +
      `自由時間: ${result.freeHoursPerDay.toFixed(1)}h/日（${result.freeMinutesPerDay}分）\n` +
      `残り人生の自由時間: ${result.freeDaysPerLife.toLocaleString()}日分\n` +
      `レベル: ${lm.label}\n\n` +
      `→ 虚無時間計算機で診断 https://kyomu.vercel.app`;
    if (navigator.share) void navigator.share({ text });
    else void navigator.clipboard.writeText(text).then(() => alert("コピーしました！"));
  };

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-12 md:pt-16">

      {/* ヘッダー */}
      <motion.header initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-12 text-center">
        <p className="section-label mb-2">Life Time Analyzer</p>
        <h1 className="text-shimmer text-5xl font-black md:text-6xl">虚無時間計算機</h1>
        <p className="mt-3 text-sm text-slate-500">あなたの1日に、本当の自分の時間は何分あるか</p>
      </motion.header>

      {/* ─────────── 2カラム: 入力 + 結果 ─────────── */}
      <div className="grid gap-5 md:grid-cols-[1fr_1.05fr]">

        {/* 入力フォーム */}
        <motion.section initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .05 }}
          className="card p-6 space-y-5"
        >
          <SectionHeader title="1日の時間配分" />

          <SliderRow label="睡眠"    emoji="😴" value={inputs.sleep}   min={3}   max={12}  step={0.5} onChange={set("sleep")} />
          <SliderRow label="労働"    emoji="💼" value={inputs.work}    min={0}   max={16}  step={0.5} accent onChange={set("work")} />
          <SliderRow label="通勤"    emoji="🚃" value={inputs.commute} min={0}   max={6}   step={0.5} accent onChange={set("commute")} />
          <div className="divider" />
          <SliderRow label="食事"    emoji="🍱" value={inputs.meals}   min={0.5} max={4}   step={0.5} onChange={set("meals")} />
          <SliderRow label="家事"    emoji="🧹" value={inputs.chores}  min={0}   max={5}   step={0.5} onChange={set("chores")} />
          <SliderRow label="SNS"     emoji="📱" value={inputs.sns}     min={0}   max={8}   step={0.5} accent onChange={set("sns")} />
          <SliderRow label="その他"  emoji="⬜" value={inputs.other}   min={0}   max={5}   step={0.5} onChange={set("other")} />

          <div className="divider" />

          {/* 合計インジケーター */}
          <div className={`rounded-2xl px-5 py-3 text-center ${
            result.overflow ? "card-red" : result.freeHoursPerDay < 1 ? "card-amber" : "bg-white/[0.03] border border-white/5"
          }`}>
            <p className="text-xs text-slate-500 mb-1">消費合計</p>
            <p className={`text-2xl font-black tabular-nums ${
              result.overflow ? "text-red-400" : "text-white"
            }`}>
              {result.totalUsed.toFixed(1)}<span className="text-sm font-normal text-slate-400 ml-1">/ 24h</span>
            </p>
            {result.overflow && (
              <p className="mt-1 text-xs text-red-400">24時間を超えています ⚠️</p>
            )}
          </div>
        </motion.section>

        {/* 結果パネル */}
        <motion.section initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .1 }}
          className="flex flex-col gap-4"
        >
          {/* メイン結果カード */}
          <div className={`${lm.card} p-7`}>
            <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-bold ${lm.badge}`}>
              {lm.label}
            </span>

            <AnimatePresence mode="wait">
              <motion.div key={result.freeMinutesPerDay}
                initial={{ scale: .9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: .9, opacity: 0 }}
                className="mt-3"
              >
                <p className={`hero-free ${lm.text}`}>
                  {result.overflow ? "0" : result.freeMinutesPerDay}
                </p>
                <p className="text-xl text-slate-400 -mt-1 font-light">分 / 日</p>
                <p className="mt-2 text-sm text-slate-500">
                  {result.overflow
                    ? "時間が足りていません"
                    : `= ${result.freeHoursPerDay.toFixed(1)}時間 の自由時間`}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* 自由時間割合バー */}
            <div className="mt-5">
              <div className="flex justify-between items-baseline mb-2">
                <span className="text-xs text-slate-500">1日に占める自由時間</span>
                <span className={`text-sm font-bold tabular-nums ${lm.text}`}>
                  {result.freeRatio}%
                </span>
              </div>
              <div className="progress-track">
                <motion.div
                  className="progress-fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${result.freeRatio}%` }}
                  transition={{ duration: .7, ease: [.4, 0, .2, 1] }}
                />
              </div>
            </div>
          </div>

          {/* KPI 4枚 */}
          <div className="grid grid-cols-2 gap-3">
            <KpiCard
              icon={<Calendar className="h-4 w-4" />}
              label="年間の自由時間"
              value={`${result.freeDaysPerYear}日分`}
              sub={`${(result.freeHoursPerDay * 365).toFixed(0)}時間`}
              highlight={result.freeDaysPerYear > 60}
            />
            <KpiCard
              icon={<Star className="h-4 w-4" />}
              label="残り人生の自由時間"
              value={`${result.freeDaysPerLife.toLocaleString()}日分`}
              sub={`残り約${result.remainingYears}年`}
            />
            <KpiCard
              icon={<Hourglass className="h-4 w-4" />}
              label="残り人生の総日数"
              value={`${result.totalLifeDays.toLocaleString()}日`}
              sub={`うち自由${result.freeRatio}%`}
            />
            <KpiCard
              icon={<Clock className="h-4 w-4" />}
              label="労働＋通勤"
              value={`${(inputs.work + inputs.commute).toFixed(1)}h/日`}
              sub={`年間${Math.round((inputs.work + inputs.commute) * 240)}h`}
            />
          </div>

          {/* シェアボタン */}
          <button onClick={onShare}
            className="flex items-center justify-center gap-2 rounded-2xl border border-green-700/40 bg-green-500/10 py-3.5 text-sm font-bold text-green-300 hover:bg-green-500/18 transition-colors"
          >
            <Share2 className="h-4 w-4" />結果をシェアする
          </button>
        </motion.section>
      </div>

      {/* ─────────── 年齢・寿命設定 ─────────── */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .12 }}
        className="card mt-6 p-6"
      >
        <SectionHeader title="残り人生の設定" desc="「残り人生の自由時間」計算に使用します" />
        <div className="grid gap-5 md:grid-cols-2">
          <SliderRow label="現在の年齢" emoji="🎂" value={inputs.age} min={15} max={80} step={1} onChange={set("age")} />
          <SliderRow label="想定寿命"   emoji="🕰️" value={inputs.lifeExpectancy} min={60} max={100} step={1} onChange={set("lifeExpectancy")} />
        </div>
      </motion.section>

      {/* ─────────── 24時間タイムライン ─────────── */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 }}
        className="card mt-6 p-6"
      >
        <SectionHeader title="24時間の内訳" desc="1日の時間がどこに消えているか" />
        <Timeline
          blocks={result.blocks}
          freeHoursPerDay={result.freeHoursPerDay}
          overflow={result.overflow}
        />
      </motion.section>

      {/* ─────────── WhatIf シミュレーション ─────────── */}
      {result.whatIf.length > 0 && (
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .2 }}
          className="card mt-6 p-6"
        >
          <SectionHeader title="もしこうしたら？" desc="改善シナリオで自由時間がどう変わるか" />
          <div className="space-y-4">
            {result.whatIf.map((w) => (
              <div key={w.label} className="rounded-2xl bg-white/[0.03] border border-white/5 p-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <p className="text-sm font-bold text-white">{w.label}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{w.example}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-black text-green-300 tabular-nums">
                      +{w.savedHoursPerDay.toFixed(1)}h<span className="text-xs font-normal text-slate-500">/日</span>
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />年間 +<span className="font-bold text-slate-300">{w.savedDaysPerYear}日分</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="h-3 w-3" />人生 +<span className="font-bold text-slate-300">{w.savedDaysPerLife.toLocaleString()}日分</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.section>
      )}

      {/* ─────────── 生産性アドバイス ─────────── */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .25 }}
        className={`mt-6 rounded-2xl p-6 ${lm.card}`}
      >
        <p className={`text-xs font-bold uppercase tracking-widest mb-3 ${lm.text}`}>
          <TrendingUp className="inline h-3.5 w-3.5 mr-1" />生産性アドバイス
        </p>
        <p className="text-sm leading-7 text-slate-300">{result.productivityTip}</p>

        {/* 自由時間の使い方ヒント */}
        {result.freeHoursPerDay >= 1 && (
          <div className="mt-4 rounded-xl bg-white/5 border border-white/8 px-4 py-3 space-y-2">
            <p className="text-xs font-semibold text-slate-400">自由時間 {result.freeHoursPerDay.toFixed(1)}h でできること</p>
            {result.freeHoursPerDay >= 0.5 && (
              <p className="flex items-center gap-2 text-xs text-slate-500">
                <ArrowRight className="h-3 w-3 text-green-500 shrink-0" />
                30分/日 × 365日 = <span className="text-white font-semibold">182時間の読書・学習</span>
              </p>
            )}
            {result.freeHoursPerDay >= 1 && (
              <p className="flex items-center gap-2 text-xs text-slate-500">
                <ArrowRight className="h-3 w-3 text-green-500 shrink-0" />
                1h/日 × 365日 = <span className="text-white font-semibold">365時間の副業・スキルアップ</span>
              </p>
            )}
            {result.freeHoursPerDay >= 2 && (
              <p className="flex items-center gap-2 text-xs text-slate-500">
                <ArrowRight className="h-3 w-3 text-green-500 shrink-0" />
                2h/日 の運動で<span className="text-white font-semibold">健康寿命を平均7〜10年延伸</span>（研究ベース）
              </p>
            )}
          </div>
        )}

        {/* 逃げ切り計算機との連携コール */}
        <div className="mt-4 rounded-xl border border-white/8 bg-white/[0.025] px-4 py-3">
          <p className="text-xs text-slate-400 leading-6 flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
            自由時間を副業・投資に使えば、<span className="text-white font-semibold">逃げ切り年齢</span>も早められます。
            逃げ切り計算機と組み合わせて使うと最強です。
          </p>
        </div>
      </motion.section>

      {/* ─────────── 前提説明 ─────────── */}
      <section className="mt-8 rounded-2xl border border-white/5 bg-white/[0.018] px-5 py-5">
        <p className="text-xs font-semibold text-slate-500 mb-3">計算の前提</p>
        <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
          <li>・自由時間 = 24h −（睡眠 + 労働 + 通勤 + 食事 + 家事 + SNS + その他）</li>
          <li>・年間自由時間 = 自由時間 × 365日 ÷ 24h（日数換算）</li>
          <li>・通勤・残業の WhatIf は出社 240日/年で計算</li>
          <li>・個人差があります。あくまで目安としてご利用ください</li>
        </ul>
      </section>

      <footer className="mt-10 text-center text-xs text-slate-700">
        虚無時間計算機 — あなたの時間を取り戻すための参考ツールです
      </footer>
    </main>
  );
}
