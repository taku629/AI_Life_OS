"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp, Target, Clock, Zap, Share2,
  ChevronUp, ChevronDown, Flame, Leaf, Settings2,
} from "lucide-react";
import Chart from "@/components/Chart";
import { calculate, fmtMan, type Inputs, type Result } from "@/lib/calculate";

// ── デフォルト値 ──────────────────────────────────────────

const DEFAULT: Inputs = {
  age: 25,
  income: 25,
  expense: 18,
  savings: 50,
  side: 0,
  returnRate: 4,
  retireRatio: 80,
};

// ── ステータス定義 ─────────────────────────────────────────

const STATUS = {
  amazing:    { badge: "EARLY FIRE 圏内",   badgeClass: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",   bodyClass: "card-cyan"  },
  good:       { badge: "逃げ切り可能",       badgeClass: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",   bodyClass: "card-cyan"  },
  tough:      { badge: "かなり厳しい",       badgeClass: "bg-amber-500/20 text-amber-300 border-amber-500/40", bodyClass: "card-amber" },
  impossible: { badge: "詰んでます",         badgeClass: "bg-rose-500/20 text-rose-300 border-rose-500/40",   bodyClass: "card-red"   },
} as const;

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
      {/* ラベル行 */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-sm font-medium text-slate-200">{label}</span>
          {note && <span className="ml-1.5 text-xs text-slate-600">{note}</span>}
        </div>
        {/* 値 ± ボタン */}
        <div className="flex items-center gap-1.5">
          <button onClick={dec}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/80 text-slate-500 hover:border-slate-500 hover:text-slate-300 transition-colors"
          ><ChevronDown className="h-3.5 w-3.5" /></button>
          <span className={`w-24 text-center text-base font-bold tabular-nums ${accent ? "text-cyan-300" : "text-white"}`}>
            {fmt}{unit}
          </span>
          <button onClick={inc}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/80 text-slate-500 hover:border-slate-500 hover:text-slate-300 transition-colors"
          ><ChevronUp className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      {/* スライダー */}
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
      <div className={`mb-2 ${danger ? "text-rose-400" : "text-cyan-400"}`}>{icon}</div>
      <p className="text-xs text-slate-500 leading-tight">{label}</p>
      <p className={`mt-1 text-lg font-bold leading-tight ${danger ? "text-rose-300" : "text-white"}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-600 leading-tight">{sub}</p>}
    </div>
  );
}

// ── シナリオカード ────────────────────────────────────────

function ScenarioCard({ icon, label, sublabel, result, colorClass, textColor }: {
  icon: React.ReactNode; label: string; sublabel: string;
  result: Result; colorClass: string; textColor: string;
}) {
  return (
    <div className={`${colorClass} rounded-2xl p-5`}>
      <div className={`flex items-center gap-1.5 ${textColor} mb-0.5`}>
        {icon}<span className="text-xs font-bold">{label}</span>
      </div>
      <p className="mb-3 text-xs text-slate-600">{sublabel}</p>
      {result.escapeAge ? (
        <>
          <p className="text-4xl font-black text-white leading-none">
            {result.escapeAge}<span className="text-sm font-normal text-slate-400 ml-1">歳</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">目標 {fmtMan(result.target)}</p>
          <p className="text-xs text-slate-600">月 +{result.monthlySavings}万円ペース</p>
        </>
      ) : (
        <p className="text-xl font-bold text-rose-400">逃げ切れません</p>
      )}
    </div>
  );
}

// ── SectionHeader ────────────────────────────────────────

function SectionHeader({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-base font-bold text-white">{title}</h2>
      {desc && <p className="mt-0.5 text-xs text-slate-500">{desc}</p>}
    </div>
  );
}

// ── メインページ ──────────────────────────────────────────

export default function NigekiriPage() {
  const [inputs, setInputs] = useState<Inputs>(DEFAULT);
  const [extraSave, setExtraSave] = useState(0);
  const [extraSide, setExtraSide] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const set = (k: keyof Inputs) => (v: number) => setInputs((p) => ({ ...p, [k]: v }));

  const result    = useMemo(() => calculate(inputs), [inputs]);
  const whatIfResult = useMemo(() => {
    if (extraSave === 0 && extraSide === 0) return null;
    return calculate({ ...inputs, expense: inputs.expense - extraSave, side: inputs.side + extraSide });
  }, [inputs, extraSave, extraSide]);

  const scenarios = useMemo(() => ({
    current:  result,
    tryHard:  calculate({ ...inputs, expense: inputs.expense - 2, side: inputs.side + 3 }),
    serious:  calculate({ ...inputs, expense: inputs.expense - 5, side: inputs.side + 8 }),
  }), [inputs, result]);

  const sc = STATUS[result.status];
  const remaining = Math.max(0, result.target - inputs.savings);

  const onShare = () => {
    const text = result.escapeAge
      ? `私は${result.escapeAge}歳で逃げ切れます\n目標資産: ${fmtMan(result.target)}\n\n逃げ切り計算機 → https://nigekiri.vercel.app`
      : `逃げ切り計算機で計算したら詰んでました\nhttps://nigekiri.vercel.app`;
    if (navigator.share) void navigator.share({ text });
    else void navigator.clipboard.writeText(text).then(() => alert("コピーしました！"));
  };

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-12 md:pt-16">

      {/* ヘッダー */}
      <motion.header initial={{ opacity:0, y:-12 }} animate={{ opacity:1, y:0 }} className="mb-12 text-center">
        <p className="section-label mb-2">Financial Freedom Calculator</p>
        <h1 className="text-shimmer text-5xl font-black md:text-6xl">逃げ切り計算機</h1>
        <p className="mt-3 text-sm text-slate-500">何歳で会社を辞められるか、正直に計算します</p>
      </motion.header>

      {/* ─────────── 2カラム: 入力 + 結果 ─────────── */}
      <div className="grid gap-5 md:grid-cols-[1fr_1.1fr]">

        {/* 入力フォーム */}
        <motion.section initial={{ opacity:0, x:-12 }} animate={{ opacity:1, x:0 }} transition={{ delay:.05 }}
          className="card p-6 space-y-6"
        >
          <SectionHeader title="あなたの情報" />

          <SliderRow label="現在の年齢"   value={inputs.age}      min={18}  max={65}   step={1}   unit="歳"  onChange={set("age")} />
          <div className="divider" />
          <SliderRow label="手取り月収"   value={inputs.income}   min={10}  max={150}  step={1}   unit="万円" accent onChange={set("income")} />
          <SliderRow label="月の支出"     value={inputs.expense}  min={5}   max={100}  step={1}   unit="万円" onChange={set("expense")} />
          <div className="divider" />
          <SliderRow label="貯金・投資"   value={inputs.savings}  min={0}   max={10000} step={50}  unit="万円" accent onChange={set("savings")} />
          <SliderRow label="副業収入"     note="月" value={inputs.side} min={0} max={50} step={1} unit="万円" onChange={set("side")} />

          {/* 詳細設定 */}
          <button onClick={() => setShowAdvanced(v => !v)}
            className="flex w-full items-center gap-2 text-xs text-slate-600 hover:text-slate-400 transition-colors pt-1"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>詳細設定（利回り・老後生活費）</span>
            {showAdvanced ? <ChevronUp className="h-3 w-3 ml-auto" /> : <ChevronDown className="h-3 w-3 ml-auto" />}
          </button>
          <AnimatePresence>
            {showAdvanced && (
              <motion.div initial={{ height:0, opacity:0 }} animate={{ height:"auto", opacity:1 }} exit={{ height:0, opacity:0 }}
                className="overflow-hidden space-y-5"
              >
                <SliderRow label="想定利回り" note="年" value={inputs.returnRate} min={0} max={10} step={0.5} unit="%" onChange={set("returnRate")} />
                <SliderRow label="老後の生活費" note="現在比" value={inputs.retireRatio} min={50} max={100} step={5} unit="%" onChange={set("retireRatio")} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* 月間収支サマリー */}
          <div className={`rounded-2xl px-5 py-4 text-center ${result.monthlySavings < 0 ? "card-red" : "bg-white/[0.03] border border-white/5"}`}>
            <p className="text-xs text-slate-500 mb-1">月間収支</p>
            <p className={`text-2xl font-black ${result.monthlySavings < 0 ? "text-rose-400" : "text-white"}`}>
              {result.monthlySavings >= 0 ? "+" : ""}{result.monthlySavings}
              <span className="text-sm font-normal text-slate-400 ml-1">万円/月</span>
            </p>
            {result.monthlySavings < 0 && (
              <p className="mt-1 text-xs text-rose-400">支出が収入を上回っています</p>
            )}
          </div>
        </motion.section>

        {/* 結果パネル */}
        <motion.section initial={{ opacity:0, x:12 }} animate={{ opacity:1, x:0 }} transition={{ delay:.1 }}
          className="flex flex-col gap-4"
        >
          {/* メイン結果カード */}
          <div className={`${sc.bodyClass} p-7`}>
            {/* バッジ */}
            <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-bold ${sc.badgeClass}`}>
              {sc.badge}
            </span>

            <AnimatePresence mode="wait">
              {result.escapeAge ? (
                <motion.div key={result.escapeAge}
                  initial={{ scale:.88, opacity:0 }} animate={{ scale:1, opacity:1 }} exit={{ scale:.88, opacity:0 }}
                  className="mt-3"
                >
                  <p className="hero-age">{result.escapeAge}</p>
                  <p className="text-xl text-slate-400 -mt-1 font-light">歳で逃げ切れます</p>
                  <p className="mt-2 text-sm text-slate-500">
                    今から <span className="font-bold text-white">{result.years}年後</span>
                    {result.coastFIREAge && result.coastFIREAge < (result.escapeAge ?? 99) && (
                      <span className="ml-2 text-xs text-slate-600">Coast FIRE: {result.coastFIREAge}歳</span>
                    )}
                  </p>
                </motion.div>
              ) : (
                <motion.div key="impossible" initial={{ opacity:0 }} animate={{ opacity:1 }} className="mt-4 py-4">
                  <p className="text-4xl font-black text-rose-400">逃げ切れません</p>
                  <p className="mt-2 text-sm text-rose-400/70">支出を減らすか、収入を増やしてください</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 進捗バー */}
            <div className="mt-5">
              <div className="flex justify-between items-baseline mb-2">
                <span className="text-xs text-slate-500">達成率</span>
                <span className="text-xs text-slate-400 tabular-nums">
                  {fmtMan(inputs.savings)} <span className="text-slate-600">/ {fmtMan(result.target)}</span>
                </span>
              </div>
              <div className="progress-track">
                <motion.div className="progress-fill" initial={{ width:0 }}
                  animate={{ width: `${result.progress}%` }} transition={{ duration:.7, ease:[.4,0,.2,1] }}
                />
              </div>
              <p className="mt-1.5 text-right text-sm font-bold text-white">{result.progress}%</p>
            </div>
          </div>

          {/* KPI 4枚 */}
          <div className="grid grid-cols-2 gap-3">
            <KpiCard icon={<Target className="h-4 w-4" />}    label="FIRE 目標額"   value={fmtMan(result.target)}       sub="年間支出×25（4%ルール）" />
            <KpiCard icon={<TrendingUp className="h-4 w-4" />} label="月間貯蓄"     value={`${result.monthlySavings}万円`} danger={result.monthlySavings < 0} />
            <KpiCard icon={<Clock className="h-4 w-4" />}      label="残り必要額"   value={fmtMan(remaining)}
              sub={result.monthlySavings > 0 ? `月${result.monthlySavings}万ペース` : undefined}
            />
            <KpiCard icon={<Zap className="h-4 w-4" />}        label="現在の達成率"  value={`${result.progress}%`}
              sub={result.progress < 10 ? "まだこれから" : result.progress < 50 ? "折り返しへ向け" : "半分以上達成！"}
            />
          </div>

          {/* シェアボタン */}
          <button onClick={onShare}
            className="flex items-center justify-center gap-2 rounded-2xl border border-cyan-700/40 bg-cyan-500/10 py-3.5 text-sm font-bold text-cyan-300 hover:bg-cyan-500/18 transition-colors"
          >
            <Share2 className="h-4 w-4" />結果をシェアする
          </button>
        </motion.section>
      </div>

      {/* ─────────── 資産推移グラフ ─────────── */}
      <motion.section initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:.15 }}
        className="card mt-6 p-6"
      >
        <div className="flex items-center justify-between mb-5">
          <SectionHeader title="資産推移グラフ" />
          <div className="flex gap-4 text-xs text-slate-600 -mt-5">
            <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-5 rounded bg-cyan-400" />資産</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-px w-5 border-t-2 border-dashed border-orange-400 opacity-70" />目標</span>
            {whatIfResult && <span className="flex items-center gap-1.5"><span className="inline-block h-px w-5 border-t-2 border-dashed border-green-400 opacity-70" />もしも</span>}
          </div>
        </div>
        <Chart result={result} inputs={inputs} whatIfResult={whatIfResult ?? undefined} />
      </motion.section>

      {/* ─────────── シナリオ比較 ─────────── */}
      <motion.section initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:.2 }}
        className="card mt-6 p-6"
      >
        <SectionHeader title="シナリオ比較" desc="努力量によって逃げ切り年齢がどう変わるか" />
        <div className="grid gap-3 md:grid-cols-3">
          <ScenarioCard icon={<Leaf className="h-3.5 w-3.5" />}  label="今のまま"      sublabel="現状維持"          result={scenarios.current}  colorClass="card"        textColor="text-slate-400" />
          <ScenarioCard icon={<Zap  className="h-3.5 w-3.5" />}  label="ちょっと頑張る" sublabel="節約 2万 + 副業 3万" result={scenarios.tryHard}  colorClass="card-cyan"   textColor="text-cyan-400" />
          <ScenarioCard icon={<Flame className="h-3.5 w-3.5" />} label="本気モード"     sublabel="節約 5万 + 副業 8万" result={scenarios.serious}  colorClass="card-green"  textColor="text-green-400" />
        </div>

        {scenarios.current.escapeAge && scenarios.serious.escapeAge && (
          <div className="mt-4 rounded-2xl bg-white/[0.025] border border-white/5 px-5 py-4 text-center">
            <p className="text-sm text-slate-400">
              本気を出すと
              <span className="mx-2 text-2xl font-black text-white">{scenarios.current.escapeAge - scenarios.serious.escapeAge}年</span>
              早く逃げ切れます
            </p>
          </div>
        )}
      </motion.section>

      {/* ─────────── もしも計算機 ─────────── */}
      <motion.section initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:.25 }}
        className="card mt-6 p-6"
      >
        <SectionHeader title="もしも計算機" desc="「もし◯万節約したら」「もし副業で◯万稼いだら」をリアルタイムで試算" />
        <div className="space-y-6">
          <SliderRow label="追加節約"    note="月" value={extraSave} min={0} max={20} step={1} unit="万円" accent onChange={setExtraSave} />
          <SliderRow label="副業追加収入" note="月" value={extraSide} min={0} max={30} step={1} unit="万円" accent onChange={setExtraSide} />
        </div>

        <AnimatePresence>
          {whatIfResult && (
            <motion.div initial={{ opacity:0, y:8, height:0 }} animate={{ opacity:1, y:0, height:"auto" }}
              exit={{ opacity:0, y:8, height:0 }} className="mt-6 overflow-hidden"
            >
              <div className="rounded-2xl border border-white/8 bg-white/[0.025] p-6 text-center">
                <p className="text-xs text-slate-500 mb-3">月 +{extraSave + extraSide}万円 追加すると…</p>
                {whatIfResult.escapeAge ? (
                  <>
                    <p className="text-6xl font-black text-white leading-none">
                      {whatIfResult.escapeAge}<span className="text-xl font-normal text-slate-400 ml-1">歳</span>
                    </p>
                    {result.escapeAge && whatIfResult.escapeAge < result.escapeAge && (
                      <p className="mt-3 text-lg font-bold text-green-400">
                        {result.escapeAge - whatIfResult.escapeAge}年 早くなります！
                      </p>
                    )}
                    {result.escapeAge && whatIfResult.escapeAge === result.escapeAge && (
                      <p className="mt-2 text-xs text-slate-500">変化なし（すでに最速に近い）</p>
                    )}
                  </>
                ) : (
                  <p className="text-rose-400 font-bold text-xl">それでも難しいですね…</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* ─────────── 前提説明 ─────────── */}
      <section className="mt-8 rounded-2xl border border-white/5 bg-white/[0.018] px-5 py-5">
        <p className="text-xs font-semibold text-slate-500 mb-3">計算の前提</p>
        <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
          <li>・FIRE 目標額 = 老後年間支出 × 25（4% 安全引出しルール）</li>
          <li>・複利計算: 毎月積立 × 月次複利（年利 ÷ 12）</li>
          <li>・インフレ・税金・社会保障の変動は考慮していません</li>
          <li>・Coast FIRE = 追加積立なしで利回りだけで目標に到達できる年齢</li>
        </ul>
      </section>

      <footer className="mt-10 text-center text-xs text-slate-700">
        逃げ切り計算機 — 投資助言ではありません。参考値としてご利用ください。
      </footer>
    </main>
  );
}
