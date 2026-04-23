"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp, AlertTriangle, Coins, Calendar,
  Share2, ChevronUp, ChevronDown, Zap, Clock,
} from "lucide-react";
import { calculate, fmtMan, type TenshokuInputs } from "@/lib/calculate";

// ── デフォルト値 ──────────────────────────────────────────

const DEFAULT: TenshokuInputs = {
  currentSalary:   400,
  expectedSalary:  500,
  age:              28,
  yearsHesitating:   2,
  satisfaction:      4,
  skillGrowth:       4,
  retireAge:        65,
};

// ── ビビりレベルスタイル ──────────────────────────────────

const BIVI_STYLE = [
  { card: "card-green",  badge: "bg-green-500/20 text-green-300 border-green-500/40",   text: "text-green-300"  },
  { card: "card-cyan",   badge: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",      text: "text-cyan-300"   },
  { card: "card-amber",  badge: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",text: "text-yellow-300" },
  { card: "card-orange", badge: "bg-orange-500/20 text-orange-300 border-orange-500/40",text: "text-orange-300" },
  { card: "card-red",    badge: "bg-rose-500/20 text-rose-300 border-rose-500/40",      text: "text-rose-300"   },
  { card: "card-red",    badge: "bg-red-700/30 text-red-200 border-red-700/50",         text: "text-red-200"    },
] as const;

// ── チャート ──────────────────────────────────────────────

function ProjectionChart({
  projection, salaryDiff,
}: {
  projection: ReturnType<typeof calculate>["projection"];
  salaryDiff: number;
}) {
  if (projection.length < 2) return null;
  const W = 640, H = 200;
  const PAD = { top: 16, right: 16, bottom: 32, left: 60 };

  const maxVal = Math.max(...projection.map((p) => p.withMove)) * 1.1;
  const toX = (y: number) =>
    PAD.left + (y / (projection.length - 1)) * (W - PAD.left - PAD.right);
  const toY = (v: number) =>
    H - PAD.bottom - (v / maxVal) * (H - PAD.top - PAD.bottom);

  const withPath    = projection.map((p, i) => `${i === 0 ? "M" : "L"}${toX(i)},${toY(p.withMove)}`).join(" ");
  const withoutPath = projection.map((p, i) => `${i === 0 ? "M" : "L"}${toX(i)},${toY(p.without)}`).join(" ");
  const areaPath    = withPath + ` L${toX(projection.length-1)},${H - PAD.bottom} L${toX(0)},${H - PAD.bottom}Z`;

  const yLabels = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxVal * r));
  const xStep = projection.length > 20 ? 10 : 5;
  const xTicks = projection.filter((_, i) => i % xStep === 0).map((p) => p.year);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }}>
      <defs>
        <linearGradient id="ts-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#22c55e" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
        </linearGradient>
      </defs>
      {yLabels.map((v) => (
        <g key={v}>
          <line x1={PAD.left} y1={toY(v)} x2={W - PAD.right} y2={toY(v)}
            stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
          <text x={PAD.left - 6} y={toY(v)} fill="rgba(255,255,255,0.25)"
            fontSize={9} textAnchor="end" dominantBaseline="middle">
            {v >= 10000 ? `${(v/10000).toFixed(0)}億` : `${(v/100).toFixed(0)}百万`}
          </text>
        </g>
      ))}
      {xTicks.map((y) => (
        <text key={y} x={toX(projection.findIndex(p => p.year === y))}
          y={H - PAD.bottom + 14} fill="rgba(255,255,255,0.25)"
          fontSize={9} textAnchor="middle">{y}年後</text>
      ))}
      <path d={areaPath} fill="url(#ts-area)" />
      <path d={withoutPath} fill="none" stroke="#ef4444" strokeWidth={2}
        strokeDasharray="6,4" opacity={0.7} />
      <path d={withPath} fill="none" stroke="#22c55e" strokeWidth={2.5} strokeLinecap="round" />
      {salaryDiff > 0 && projection.length > 5 && (
        <g>
          <line x1={toX(5)} y1={toY(projection[5].withMove)}
                x2={toX(5)} y2={toY(projection[5].without)}
            stroke="#fbbf24" strokeWidth={1} strokeDasharray="3,3" opacity={0.6} />
          <text x={toX(5) + 4} y={(toY(projection[5].withMove) + toY(projection[5].without)) / 2}
            fill="#fbbf24" fontSize={8} opacity={0.8}>差額</text>
        </g>
      )}
    </svg>
  );
}

// ── SliderRow ─────────────────────────────────────────────

function SliderRow({
  label, note, value, min, max, step, unit, accent, color, onChange,
}: {
  label: string; note?: string; value: number;
  min: number; max: number; step: number; unit: string;
  accent?: boolean; color?: string; onChange: (v: number) => void;
}) {
  const pct = `${((value - min) / (max - min)) * 100}%`;
  const fmt = step < 1 ? value.toFixed(1) : String(value);
  const dec = () => onChange(Math.max(min, parseFloat((value - step).toFixed(2))));
  const inc = () => onChange(Math.min(max, parseFloat((value + step).toFixed(2))));
  const textColor = color ?? (accent ? "text-amber-300" : "text-white");

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-sm font-medium text-slate-200">{label}</span>
          {note && <span className="ml-1.5 text-xs text-slate-600">{note}</span>}
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={dec}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/80 text-slate-500 hover:border-slate-500 hover:text-slate-300 transition-colors"
          ><ChevronDown className="h-3.5 w-3.5" /></button>
          <span className={`w-24 text-center text-base font-bold tabular-nums ${textColor}`}>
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

function KpiCard({ icon, label, value, sub, danger, highlight }: {
  icon: React.ReactNode; label: string; value: string; sub?: string;
  danger?: boolean; highlight?: boolean;
}) {
  const cardClass = danger ? "card-red" : highlight ? "card-green" : "card";
  const textClass = danger ? "text-red-300" : highlight ? "text-green-300" : "text-white";
  const iconClass = danger ? "text-red-400" : highlight ? "text-green-400" : "text-slate-400";
  return (
    <div className={`rounded-2xl p-4 ${cardClass}`}>
      <div className={`mb-2 ${iconClass}`}>{icon}</div>
      <p className="text-xs text-slate-500 leading-tight">{label}</p>
      <p className={`mt-1 text-lg font-bold leading-tight ${textClass}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-600 leading-tight">{sub}</p>}
    </div>
  );
}

// ── 損失内訳バー ──────────────────────────────────────────

function LossBar({ label, value, total }: { label: string; value: number; total: number }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-32 shrink-0 text-xs text-slate-500">{label}</span>
      <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-red-500"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
        />
      </div>
      <span className="w-24 text-right text-xs tabular-nums font-bold text-slate-400">
        {fmtMan(value)}
      </span>
    </div>
  );
}

// ── メインページ ──────────────────────────────────────────

export default function TenshokuPage() {
  const [inputs, setInputs] = useState<TenshokuInputs>(DEFAULT);
  const set = (k: keyof TenshokuInputs) => (v: number) =>
    setInputs((p) => ({ ...p, [k]: v }));

  const result = useMemo(() => calculate(inputs), [inputs]);
  const bs = BIVI_STYLE[result.biviLevelRank];

  const onShare = () => {
    const text =
      `💸 転職ビビり損計算機\n\n` +
      `ビビり係数: ${result.biviScore}点（${result.biviLevel}）\n` +
      `機会損失: ${fmtMan(result.lossBreakdown.total)}\n` +
      `定年までの生涯損失: ${fmtMan(result.lifetimeLoss)}\n` +
      `1日あたり: ${result.perDayLoss.toLocaleString()}円\n\n` +
      `→ 転職ビビり損計算機で診断 https://tenshoku-bivi.vercel.app`;
    if (navigator.share) void navigator.share({ text });
    else void navigator.clipboard.writeText(text).then(() => alert("コピーしました！"));
  };

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-12 md:pt-16">

      {/* ヘッダー */}
      <motion.header initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-12 text-center">
        <p className="section-label mb-2">Job Change Opportunity Cost</p>
        <h1 className="text-shimmer text-5xl font-black md:text-6xl">転職ビビり損<br className="md:hidden"/>計算機</h1>
        <p className="mt-3 text-sm text-slate-500">転職しない1年間で、あなたはいくら損しているか</p>
      </motion.header>

      {/* ─────────── 2カラム: 入力 + 結果 ─────────── */}
      <div className="grid gap-5 md:grid-cols-[1fr_1.1fr]">

        {/* 入力フォーム */}
        <motion.section initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .05 }}
          className="card p-6 space-y-5"
        >
          <h2 className="text-base font-bold text-white mb-1">あなたの状況</h2>

          <SliderRow label="現在の年収"         value={inputs.currentSalary}   min={200} max={2000} step={10}  unit="万円" onChange={set("currentSalary")} />
          <SliderRow label="転職後 想定年収"     value={inputs.expectedSalary}  min={200} max={3000} step={10}  unit="万円" accent onChange={set("expectedSalary")} />

          {/* 年収差インジケーター */}
          <div className={`rounded-xl px-4 py-2.5 text-center ${result.salaryDiff > 0 ? "bg-green-500/10 border border-green-500/20" : "bg-white/[0.03] border border-white/5"}`}>
            <p className="text-xs text-slate-500">年収差</p>
            <p className={`text-xl font-black tabular-nums ${result.salaryDiff > 0 ? "text-green-300" : "text-slate-400"}`}>
              {result.salaryDiff > 0 ? `+${result.salaryDiff}万円` : "差なし"}
            </p>
          </div>

          <div className="divider" />

          <SliderRow label="現在の年齢"          value={inputs.age}             min={20}  max={60}   step={1}   unit="歳"   onChange={set("age")} />
          <SliderRow label="ビビってる年数"       value={inputs.yearsHesitating} min={0}   max={10}   step={0.5} unit="年"   accent color="text-red-300" onChange={set("yearsHesitating")} />
          <SliderRow label="定年"                 value={inputs.retireAge}       min={55}  max={70}   step={1}   unit="歳"   onChange={set("retireAge")} />

          <div className="divider" />

          <SliderRow label="現職の満足度"  note="1=最悪 10=最高" value={inputs.satisfaction} min={1} max={10} step={1} unit="" onChange={set("satisfaction")} />
          <SliderRow label="現職でのスキル成長" note="1=停滞 10=急成長" value={inputs.skillGrowth} min={1} max={10} step={1} unit="" onChange={set("skillGrowth")} />
        </motion.section>

        {/* 結果パネル */}
        <motion.section initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .1 }}
          className="flex flex-col gap-4"
        >
          {/* ビビり係数カード */}
          <div className={`${bs.card} p-7`}>
            <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-bold ${bs.badge}`}>
              {result.biviLevel}
            </span>
            <AnimatePresence mode="wait">
              <motion.div key={result.biviScore}
                initial={{ scale: .9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: .9, opacity: 0 }}
                className="mt-3"
              >
                <p className={`hero-score ${bs.text}`}>{result.biviScore}</p>
                <p className="text-xl text-slate-400 -mt-1 font-light">ビビり係数</p>
              </motion.div>
            </AnimatePresence>

            {/* ビビりバー */}
            <div className="mt-5">
              <div className="flex justify-between items-baseline mb-2">
                <span className="text-xs text-slate-500">ビビり度</span>
                <span className={`text-xs font-bold ${bs.text}`}>{result.biviScore} / 100</span>
              </div>
              <div className="progress-track">
                <motion.div className="progress-fill-bivi"
                  initial={{ width: 0 }}
                  animate={{ width: `${result.biviScore}%` }}
                  transition={{ duration: .7, ease: [.4, 0, .2, 1] }}
                />
              </div>
            </div>
          </div>

          {/* KPI 4枚 */}
          <div className="grid grid-cols-2 gap-3">
            <KpiCard
              icon={<Coins className="h-4 w-4" />}
              label="ビビり機会損失"
              value={fmtMan(result.lossBreakdown.total)}
              sub={`${inputs.yearsHesitating}年分`}
              danger={result.lossBreakdown.total > 500}
            />
            <KpiCard
              icon={<TrendingUp className="h-4 w-4" />}
              label="定年までの生涯損失"
              value={fmtMan(result.lifetimeLoss)}
              sub={`残り${result.projection.length - 1}年`}
              danger={result.lifetimeLoss > 3000}
            />
            <KpiCard
              icon={<Clock className="h-4 w-4" />}
              label="1日あたりの損失"
              value={`${result.perDayLoss.toLocaleString()}円`}
              sub="今日もこの額が消えてる"
              danger={result.perDayLoss > 1000}
            />
            <KpiCard
              icon={<Zap className="h-4 w-4" />}
              label="転職コスト回収"
              value={result.roiYears < 12 ? `${result.roiYears}ヶ月` : "回収困難"}
              sub="転職コスト = 年収の10%想定"
              highlight={result.roiYears <= 6}
            />
          </div>

          {/* シェアボタン */}
          <button onClick={onShare}
            className="flex items-center justify-center gap-2 rounded-2xl border border-amber-700/40 bg-amber-500/10 py-3.5 text-sm font-bold text-amber-300 hover:bg-amber-500/20 transition-colors"
          >
            <Share2 className="h-4 w-4" />結果をシェアする
          </button>
        </motion.section>
      </div>

      {/* ─────────── ヘッドライン ─────────── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={result.headline}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          transition={{ delay: .12 }}
          className="mt-5 rounded-2xl bg-gradient-to-r from-red-500/15 to-amber-500/15 border border-red-500/25 px-6 py-5 text-center"
        >
          <AlertTriangle className="inline h-4 w-4 text-amber-400 mr-2 mb-0.5" />
          <span className="text-base font-black text-white">{result.headline}</span>
        </motion.div>
      </AnimatePresence>

      {/* ─────────── 損失内訳 ─────────── */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 }}
        className="card mt-6 p-6"
      >
        <h2 className="text-base font-bold text-white mb-5">機会損失の内訳</h2>
        <div className="space-y-4">
          <LossBar label="給与差損"           value={result.lossBreakdown.salaryLoss}          total={result.lossBreakdown.total} />
          <LossBar label="複利キャリア損失"   value={result.lossBreakdown.careerAssetLoss}      total={result.lossBreakdown.total} />
          <LossBar label="スキル停滞コスト"   value={result.lossBreakdown.skillStagnationLoss}  total={result.lossBreakdown.total} />
          <LossBar label="低満足度コスト"     value={result.lossBreakdown.mentalCostLoss}       total={result.lossBreakdown.total} />
        </div>
        <div className="mt-5 flex items-baseline justify-between rounded-xl bg-white/[0.03] border border-white/5 px-5 py-3">
          <span className="text-sm text-slate-400">合計損失（{inputs.yearsHesitating}年分）</span>
          <span className="text-2xl font-black text-red-300">{fmtMan(result.lossBreakdown.total)}</span>
        </div>
      </motion.section>

      {/* ─────────── 累計収入プロジェクション ─────────── */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .2 }}
        className="card mt-6 p-6"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold text-white">累計収入プロジェクション</h2>
          <div className="flex gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-5 rounded bg-green-400" />転職した場合</span>
            <span className="flex items-center gap-1.5"><span className="inline-block w-5 border-t-2 border-dashed border-red-400 opacity-70" />現職のまま</span>
          </div>
        </div>
        <ProjectionChart projection={result.projection} salaryDiff={result.salaryDiff} />
        {result.lifetimeLoss > 0 && (
          <p className="mt-3 text-center text-xs text-slate-600">
            定年（{inputs.retireAge}歳）までの差額累計:
            <span className="ml-1 font-bold text-red-300">{fmtMan(result.lifetimeLoss)}</span>
          </p>
        )}
      </motion.section>

      {/* ─────────── アドバイス ─────────── */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .25 }}
        className={`mt-6 rounded-2xl p-6 ${bs.card}`}
      >
        <p className={`text-xs font-bold uppercase tracking-widest mb-3 ${bs.text}`}>
          診断コメント
        </p>
        <p className="text-sm leading-7 text-slate-300">{result.advice}</p>
        <div className="mt-4 rounded-xl bg-white/5 border border-white/8 px-4 py-3">
          <p className="text-xs text-slate-400 leading-6">
            <Calendar className="inline h-3.5 w-3.5 mr-1 text-amber-400" />
            転職活動は在職中でも始められます。エージェント登録は無料・匿名・義務なし。
            まず<span className="text-white font-semibold">市場価値を知るだけ</span>でもリスクゼロです。
          </p>
        </div>
      </motion.section>

      {/* ─────────── 前提説明 ─────────── */}
      <section className="mt-8 rounded-2xl border border-white/5 bg-white/[0.018] px-5 py-5">
        <p className="text-xs font-semibold text-slate-500 mb-3">計算の前提</p>
        <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
          <li>・給与差損 = 年収差 × ビビり年数</li>
          <li>・複利キャリア損失 = 年3%昇給を想定した転職後との差分</li>
          <li>・スキル停滞コスト = 成長率が低いほど将来年収が上がりにくいことの損失換算</li>
          <li>・低満足度コスト = 精神的ストレスを年収比で金額換算（参考値）</li>
          <li>・転職コスト = 年収の10%と想定（活動期間・機会損失込み）</li>
          <li>・あくまで参考値です。転職の判断はご自身でお願いします</li>
        </ul>
      </section>

      <footer className="mt-10 text-center text-xs text-slate-700">
        転職ビビり損計算機 — 転職を強制するツールではありません。選択肢を広げるための参考に。
      </footer>
    </main>
  );
}
