"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart, Clock, Coins, CalendarX, Share2,
  ChevronUp, ChevronDown, AlertTriangle, TrendingDown,
} from "lucide-react";
import HpChart from "@/components/HpChart";
import { calculate, type ShachikuInputs } from "@/lib/calculate";

// ── デフォルト値 ──────────────────────────────────────────

const DEFAULT: ShachikuInputs = {
  overtime:        45,
  paidLeave:        5,
  holidayContacts:  5,
  lastTrain:        3,
  cancelledPlans:   2,
  bossFear:         5,
  income:          25,
};

// ── レベルスタイル定義 ─────────────────────────────────────

const LEVEL_STYLE = [
  { badge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40", card: "card-green",  score: "text-emerald-300" },
  { badge: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",          card: "card-cyan",   score: "text-cyan-300"    },
  { badge: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",    card: "card-amber",  score: "text-yellow-300"  },
  { badge: "bg-orange-500/20 text-orange-300 border-orange-500/40",    card: "card-orange", score: "text-orange-300"  },
  { badge: "bg-rose-500/20 text-rose-300 border-rose-500/40",          card: "card-red",    score: "text-rose-300"    },
  { badge: "bg-red-600/30 text-red-300 border-red-600/50",             card: "card-red",    score: "text-red-300"     },
  { badge: "bg-red-900/40 text-red-200 border-red-700/60 badge-legend",card: "card-red",    score: "text-red-200"     },
] as const;

const LEVEL_EMOJI = ["😊", "😐", "😟", "😰", "😱", "💀", "👻"] as const;

function hpFillClass(hp: number) {
  if (hp > 70) return "progress-fill-green";
  if (hp > 40) return "progress-fill-amber";
  if (hp > 20) return "progress-fill-orange";
  return "progress-fill-red";
}

function hpTextClass(hp: number) {
  if (hp > 70) return "text-green-400";
  if (hp > 40) return "text-yellow-400";
  if (hp > 20) return "text-orange-400";
  return "text-red-400";
}

// ── SliderRow ─────────────────────────────────────────────

function SliderRow({
  label, note, value, min, max, step, unit, accent, onChange,
}: {
  label: string; note?: string; value: number;
  min: number; max: number; step: number; unit: string;
  accent?: boolean; onChange: (v: number) => void;
}) {
  const pct = `${((value - min) / (max - min)) * 100}%`;
  const fmt = Number.isInteger(step) ? String(value) : value.toFixed(1);
  const dec = () => onChange(Math.max(min,  parseFloat((value - step).toFixed(4))));
  const inc = () => onChange(Math.min(max,  parseFloat((value + step).toFixed(4))));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-sm font-medium text-slate-200">{label}</span>
          {note && <span className="ml-1.5 text-xs text-slate-600">{note}</span>}
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={dec}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/80 text-slate-500 hover:border-slate-500 hover:text-slate-300 transition-colors"
          ><ChevronDown className="h-3.5 w-3.5" /></button>
          <span className={`w-20 text-center text-base font-bold tabular-nums ${accent ? "text-red-300" : "text-white"}`}>
            {fmt}{unit}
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

function KpiCard({ icon, label, value, sub, danger }: {
  icon: React.ReactNode; label: string; value: string; sub?: string; danger?: boolean;
}) {
  return (
    <div className={`rounded-2xl p-4 ${danger ? "card-red" : "card"}`}>
      <div className={`mb-2 ${danger ? "text-red-400" : "text-slate-400"}`}>{icon}</div>
      <p className="text-xs text-slate-500 leading-tight">{label}</p>
      <p className={`mt-1 text-lg font-bold leading-tight ${danger ? "text-red-300" : "text-white"}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-600 leading-tight">{sub}</p>}
    </div>
  );
}

// ── スコア内訳バー ─────────────────────────────────────────

function BreakdownRow({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-28 shrink-0 text-xs text-slate-500">{label}</span>
      <div className="bar-track flex-1">
        <motion.div
          className="bar-fill"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: .5, ease: [.4, 0, .2, 1] }}
        />
      </div>
      <span className="w-10 text-right text-xs tabular-nums text-slate-500">
        {value}/{max}
      </span>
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

export default function ShachikuPage() {
  const [inputs, setInputs] = useState<ShachikuInputs>(DEFAULT);
  const set = (k: keyof ShachikuInputs) => (v: number) =>
    setInputs((p) => ({ ...p, [k]: v }));

  const result = useMemo(() => calculate(inputs), [inputs]);
  const ls     = LEVEL_STYLE[result.levelRank];
  const emoji  = LEVEL_EMOJI[result.levelRank];

  const onShare = () => {
    const extinctStr =
      result.extinctionYears === 0 ? "廃人化まで: もう限界\n"
      : result.hpRemaining >= 95  ? ""
      : `廃人化まで: あと${result.extinctionYears}年\n`;
    const text =
      `🔴 社畜度診断の結果\n\n` +
      `社畜スコア: ${result.score}点\n` +
      `レベル: ${result.level} ${emoji}\n` +
      `精神的HP残量: ${result.hpRemaining}%\n` +
      `実質時給: ${result.realHourlyWage.toLocaleString()}円\n` +
      extinctStr +
      `\n→ 社畜度計算機で診断 https://shachiku.vercel.app`;
    if (navigator.share) void navigator.share({ text });
    else void navigator.clipboard.writeText(text).then(() => alert("コピーしました！"));
  };

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-12 md:pt-16">

      {/* ヘッダー */}
      <motion.header initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-12 text-center">
        <p className="section-label mb-2">Corporate Slave Meter</p>
        <h1 className="text-shimmer-red text-5xl font-black md:text-6xl">社畜度計算機</h1>
        <p className="mt-3 text-sm text-slate-500">あなたの社畜レベルを、正直に診断します</p>
      </motion.header>

      {/* ─────────── 2カラム: 入力 + 結果 ─────────── */}
      <div className="grid gap-5 md:grid-cols-[1fr_1.1fr]">

        {/* 入力フォーム */}
        <motion.section initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .05 }}
          className="card p-6 space-y-6"
        >
          <SectionHeader title="あなたの労働状況" />

          <SliderRow label="月の残業時間"        value={inputs.overtime}        min={0}  max={200} step={5}  unit="h"  accent onChange={set("overtime")} />
          <div className="divider" />
          <SliderRow label="年間有給消化日数"     value={inputs.paidLeave}       min={0}  max={20}  step={1}  unit="日"        onChange={set("paidLeave")} />
          <SliderRow label="休日の業務連絡"  note="月" value={inputs.holidayContacts} min={0}  max={30}  step={1}  unit="回" accent onChange={set("holidayContacts")} />
          <div className="divider" />
          <SliderRow label="終電帰り"        note="月" value={inputs.lastTrain}       min={0}  max={22}  step={1}  unit="回"        onChange={set("lastTrain")} />
          <SliderRow label="予定キャンセル"  note="月" value={inputs.cancelledPlans}  min={0}  max={20}  step={1}  unit="回"        onChange={set("cancelledPlans")} />
          <div className="divider" />
          <SliderRow label="上司への恐怖度"       value={inputs.bossFear}        min={1}  max={10}  step={1}  unit=""   accent onChange={set("bossFear")} />
          <div className="divider" />
          <SliderRow label="手取り月収"      note="実質時給の計算用" value={inputs.income} min={10} max={100} step={1} unit="万円" onChange={set("income")} />
        </motion.section>

        {/* 結果パネル */}
        <motion.section initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .1 }}
          className="flex flex-col gap-4"
        >
          {/* メイン結果カード */}
          <div className={`${ls.card} p-7`}>
            <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-bold ${ls.badge}`}>
              {result.level}
            </span>

            <AnimatePresence mode="wait">
              <motion.div key={result.score}
                initial={{ scale: .88, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: .88, opacity: 0 }}
                className="mt-3"
              >
                <p className={`hero-score ${ls.score}`}>{result.score}</p>
                <p className="text-xl text-slate-400 -mt-1 font-light">
                  点 <span className="text-2xl">{emoji}</span>
                </p>
              </motion.div>
            </AnimatePresence>

            {/* HP バー */}
            <div className="mt-5">
              <div className="flex justify-between items-baseline mb-2">
                <span className="flex items-center gap-1 text-xs text-slate-500">
                  <Heart className="h-3 w-3" />精神的HP残量
                </span>
                <span className={`text-sm font-bold tabular-nums ${hpTextClass(result.hpRemaining)}`}>
                  {result.hpRemaining}%
                </span>
              </div>
              <div className="hp-track">
                <motion.div
                  className={`hp-fill ${hpFillClass(result.hpRemaining)}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${result.hpRemaining}%` }}
                  transition={{ duration: .7, ease: [.4, 0, .2, 1] }}
                />
              </div>
              {result.hpRemaining < 30 && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
                  <AlertTriangle className="h-3 w-3" />
                  {result.hpRemaining === 0 ? "HP0: もう限界です" : "危険域に入っています"}
                </p>
              )}
            </div>
          </div>

          {/* KPI 4枚 */}
          <div className="grid grid-cols-2 gap-3">
            <KpiCard
              icon={<Coins className="h-4 w-4" />}
              label="実質時給"
              value={`${result.realHourlyWage.toLocaleString()}円`}
              sub={`月${160 + inputs.overtime}h 労働`}
              danger={result.realHourlyWage < 800}
            />
            <KpiCard
              icon={<Clock className="h-4 w-4" />}
              label="年間超過労働"
              value={`${result.annualOvertimeHours}h`}
              sub={result.annualOvertimeHours > 0 ? `月${inputs.overtime}h × 12` : "残業なし！"}
              danger={result.annualOvertimeHours > 540}
            />
            <KpiCard
              icon={<TrendingDown className="h-4 w-4" />}
              label="廃人化まで"
              value={
                result.extinctionYears === 0   ? "もう限界"
                : result.hpRemaining >= 95     ? "余裕あり"
                : `あと${result.extinctionYears}年`
              }
              sub="現状継続の場合"
              danger={(result.extinctionYears ?? 99) <= 3}
            />
            <KpiCard
              icon={<CalendarX className="h-4 w-4" />}
              label="有給消化率"
              value={`${Math.round((inputs.paidLeave / 20) * 100)}%`}
              sub={`${inputs.paidLeave}日 / 20日`}
              danger={inputs.paidLeave < 5}
            />
          </div>

          {/* シェアボタン */}
          <button onClick={onShare}
            className="flex items-center justify-center gap-2 rounded-2xl border border-red-700/40 bg-red-500/10 py-3.5 text-sm font-bold text-red-300 hover:bg-red-500/20 transition-colors"
          >
            <Share2 className="h-4 w-4" />結果をシェアする
          </button>
        </motion.section>
      </div>

      {/* ─────────── 精神的HP 推移グラフ ─────────── */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 }}
        className="card mt-6 p-6"
      >
        <div className="flex items-center justify-between mb-5">
          <SectionHeader title="精神的HP 推移予測" />
          <div className="flex gap-4 text-xs text-slate-600 -mt-5">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-5 rounded bg-red-400" />HP
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-5 border-t border-dashed border-red-700 opacity-70" />廃人ライン
            </span>
          </div>
        </div>
        <HpChart projection={result.hpProjection} extinctionYears={result.extinctionYears} />
        <p className="mt-3 text-center text-xs text-slate-600">
          現状を続けた場合のシミュレーション（HP = 0 が廃人ライン）
        </p>
      </motion.section>

      {/* ─────────── スコア内訳 ─────────── */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .2 }}
        className="card mt-6 p-6"
      >
        <SectionHeader title="スコア内訳" desc="各要因の社畜化への寄与度" />
        <div className="space-y-4">
          <BreakdownRow label="月の残業時間"   value={result.breakdown.overtime}        max={result.breakdownMax.overtime} />
          <BreakdownRow label="有給未消化"      value={result.breakdown.paidLeave}       max={result.breakdownMax.paidLeave} />
          <BreakdownRow label="休日の業務連絡"  value={result.breakdown.holidayContacts} max={result.breakdownMax.holidayContacts} />
          <BreakdownRow label="終電帰り"        value={result.breakdown.lastTrain}       max={result.breakdownMax.lastTrain} />
          <BreakdownRow label="予定キャンセル"  value={result.breakdown.cancelledPlans}  max={result.breakdownMax.cancelledPlans} />
          <BreakdownRow label="上司への恐怖度"  value={result.breakdown.bossFear}        max={result.breakdownMax.bossFear} />
        </div>
        <p className="mt-4 text-right text-xs text-slate-600">
          合計 <span className="font-bold text-white">{result.score}</span> / 100点
        </p>
      </motion.section>

      {/* ─────────── AI 診断 ─────────── */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .25 }}
        className={`mt-6 rounded-2xl p-6 ${ls.card}`}
      >
        <p className={`text-xs font-bold uppercase tracking-widest mb-3 ${ls.score}`}>
          診断コメント
        </p>
        <p className="text-sm leading-7 text-slate-300">{result.advice}</p>
        {result.levelRank >= 3 && (
          <div className="mt-4 rounded-xl bg-white/5 border border-white/8 px-4 py-3">
            <p className="text-xs text-slate-400 leading-6">
              「逃げ切り計算機」と組み合わせると、<br />
              今の社畜状態を脱して<span className="text-white font-semibold">何歳でFIREできるか</span>も計算できます。
            </p>
          </div>
        )}
      </motion.section>

      {/* ─────────── 前提説明 ─────────── */}
      <section className="mt-8 rounded-2xl border border-white/5 bg-white/[0.018] px-5 py-5">
        <p className="text-xs font-semibold text-slate-500 mb-3">計算の前提</p>
        <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
          <li>・社畜スコア = 残業(40pt) + 有給未消化(20pt) + 休日連絡(20pt) + 終電(10pt) + キャンセル(5pt) + 恐怖度(5pt) の加重合計</li>
          <li>・精神的HP = 100 − スコア × 1.05（目安値）</li>
          <li>・廃人化推定 = HP ÷ 年間HP消耗率（スコア × 0.08）</li>
          <li>・実質時給 = 手取り月収 ÷（160 + 月残業時間）</li>
          <li>・個人差があります。あくまで目安としてご利用ください</li>
        </ul>
      </section>

      <footer className="mt-10 text-center text-xs text-slate-700">
        社畜度計算機 — 労働相談ではありません。転職のご判断はご自身で。
      </footer>
    </main>
  );
}
