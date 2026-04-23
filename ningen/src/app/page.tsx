"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Share2, RotateCcw, ArrowRight, ChevronLeft } from "lucide-react";
import { QUESTIONS, RESULT_TYPES, calcResult, type ResultType } from "@/lib/quiz";

type Phase = "intro" | "quiz" | "result";

// ── プログレスバー ────────────────────────────────────────

function ProgressBar({ current, total }: { current: number; total: number }) {
  const pct = (current / total) * 100;
  return (
    <div className="w-full h-1.5 rounded-full bg-black/10 overflow-hidden">
      <motion.div
        className="h-full rounded-full bg-white/70"
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      />
    </div>
  );
}

// ── イントロ画面 ──────────────────────────────────────────

function IntroScreen({ onStart }: { onStart: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col items-center justify-center min-h-screen px-6 text-center"
    >
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
        className="text-7xl mb-6"
      >
        🧬
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-3xl md:text-4xl font-black text-white leading-tight mb-3"
      >
        AIに奪われない<br />人間力診断
      </motion.h1>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35 }}
        className="text-white/70 text-sm leading-relaxed mb-2 max-w-xs"
      >
        AIが進化するほど、<br />人間同士のつながりが価値を持つ時代。
      </motion.p>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.45 }}
        className="text-white/60 text-sm leading-relaxed mb-10 max-w-xs"
      >
        あなたの「人間力タイプ」と、<br />必要なコミュニティのあり方を診断します。
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55 }}
        className="flex flex-col items-center gap-3 w-full max-w-xs"
      >
        <div className="flex gap-6 text-white/50 text-xs mb-4">
          <span>📝 10問</span>
          <span>⏱ 約2分</span>
          <span>🎯 6タイプ</span>
        </div>
        <button
          onClick={onStart}
          className="start-btn w-full py-4 rounded-2xl text-base font-black tracking-wide text-white shadow-xl flex items-center justify-center gap-2"
        >
          診断スタート <ArrowRight className="h-5 w-5" />
        </button>
      </motion.div>
    </motion.div>
  );
}

// ── 質問カード ────────────────────────────────────────────

function QuizCard({
  questionIndex,
  selected,
  onSelect,
  onBack,
}: {
  questionIndex: number;
  selected: number | null;
  onSelect: (idx: number) => void;
  onBack: () => void;
}) {
  const q = QUESTIONS[questionIndex];

  return (
    <motion.div
      key={questionIndex}
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="flex flex-col min-h-screen px-5 py-8"
    >
      {/* 上部ナビ */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-white/50 hover:text-white/80 text-sm transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />戻る
        </button>
        <span className="text-white/60 text-sm font-medium">
          {questionIndex + 1} / {QUESTIONS.length}
        </span>
      </div>

      <ProgressBar current={questionIndex + 1} total={QUESTIONS.length} />

      {/* 質問 */}
      <div className="flex-1 flex flex-col justify-center py-8">
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className="text-6xl mb-4"
          >
            {q.emoji}
          </motion.div>
          <h2 className="text-xl md:text-2xl font-black text-white leading-snug">
            {q.text}
          </h2>
        </div>

        {/* 選択肢 */}
        <div className="space-y-3 max-w-md mx-auto w-full">
          {q.options.map((opt, i) => (
            <motion.button
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              onClick={() => onSelect(i)}
              className={`option-btn w-full text-left px-5 py-4 rounded-2xl text-sm font-medium leading-snug transition-all ${
                selected === i
                  ? "option-selected"
                  : "option-default"
              }`}
            >
              <span className="option-letter mr-2">
                {["A", "B", "C", "D"][i]}
              </span>
              {opt.text}
            </motion.button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ── 結果画面 ──────────────────────────────────────────────

function ResultScreen({
  result,
  onRetry,
}: {
  result: ResultType;
  onRetry: () => void;
}) {
  const onShare = () => {
    const text =
      `🧬 AIに奪われない人間力診断\n\n` +
      `${result.emoji} ${result.title}\n` +
      `「${result.subtitle}」\n\n` +
      `AI耐性: ${result.aiResistance}%\n\n` +
      `→ あなたも診断してみて https://ningen.vercel.app`;
    if (navigator.share) void navigator.share({ text });
    else void navigator.clipboard.writeText(text).then(() => alert("コピーしました！"));
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen px-5 py-10 flex flex-col items-center"
    >
      {/* 結果ヘッダー */}
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 180, delay: 0.1 }}
        className="text-center mb-6"
      >
        <p className="text-white/60 text-sm mb-2 tracking-widest uppercase font-bold">あなたのタイプ</p>
        <div className="text-7xl mb-3">{result.emoji}</div>
        <h2 className="text-3xl font-black text-white">{result.title}</h2>
        <p className="text-white/70 text-sm mt-1">{result.subtitle}</p>
      </motion.div>

      {/* AI耐性メーター */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="result-card w-full max-w-md mb-4 p-5"
      >
        <p className="text-xs font-bold uppercase tracking-widest mb-3 text-white/50">AI耐性スコア</p>
        <div className="flex items-end gap-3 mb-3">
          <span className="text-5xl font-black text-white">{result.aiResistance}</span>
          <span className="text-white/60 mb-1">/ 100</span>
        </div>
        <div className="h-3 rounded-full bg-white/10 overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: result.gradient }}
            initial={{ width: 0 }}
            animate={{ width: `${result.aiResistance}%` }}
            transition={{ duration: 1, delay: 0.4, ease: [0.4, 0, 0.2, 1] }}
          />
        </div>
        <p className="text-white/40 text-xs mt-2">
          {result.aiResistance >= 90
            ? "あなたの人間力はAIに代替されにくい"
            : result.aiResistance >= 75
            ? "まだ伸びしろあり。意識的に鍛えて"
            : "今すぐリアルなつながりを作る行動を"}
        </p>
      </motion.div>

      {/* 説明 */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="result-card w-full max-w-md mb-4 p-5"
      >
        <p className="text-white/80 text-sm leading-7">{result.description}</p>
      </motion.div>

      {/* 強み */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.42 }}
        className="result-card w-full max-w-md mb-4 p-5"
      >
        <p className="text-xs font-bold uppercase tracking-widest mb-3 text-white/50">あなたの強み</p>
        <div className="flex flex-wrap gap-2">
          {result.strengths.map((s) => (
            <span
              key={s}
              className="rounded-full px-3 py-1 text-xs font-semibold text-white"
              style={{ background: result.accentColor + "44", border: `1px solid ${result.accentColor}66` }}
            >
              {s}
            </span>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t border-white/10">
          <p className="text-xs text-white/40">注意点</p>
          <p className="text-sm text-white/60 mt-1">{result.weakness}</p>
        </div>
      </motion.div>

      {/* コミュニティアドバイス */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="result-card w-full max-w-md mb-6 p-5"
        style={{ background: result.accentColor + "22", borderColor: result.accentColor + "44" }}
      >
        <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: result.accentColor }}>
          コミュニティアドバイス
        </p>
        <p className="text-sm text-white/80 leading-7">{result.communityAdvice}</p>
      </motion.div>

      {/* 全タイプ一覧 */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55 }}
        className="result-card w-full max-w-md mb-6 p-5"
      >
        <p className="text-xs font-bold uppercase tracking-widest mb-3 text-white/50">6つのタイプ</p>
        <div className="grid grid-cols-3 gap-2">
          {RESULT_TYPES.map((t) => (
            <div
              key={t.id}
              className={`rounded-xl p-2.5 text-center text-xs transition-all ${
                t.id === result.id ? "ring-2 ring-white/40 bg-white/15" : "bg-white/5"
              }`}
            >
              <div className="text-2xl mb-1">{t.emoji}</div>
              <p className="text-white/70 font-medium leading-tight">{t.title}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* ボタン */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="flex gap-3 w-full max-w-md"
      >
        <button
          onClick={onShare}
          className="share-btn flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl text-sm font-bold text-white"
        >
          <Share2 className="h-4 w-4" />シェア
        </button>
        <button
          onClick={onRetry}
          className="retry-btn flex items-center justify-center gap-2 px-5 py-4 rounded-2xl text-sm font-semibold text-white/60"
        >
          <RotateCcw className="h-4 w-4" />もう一度
        </button>
      </motion.div>

      <p className="mt-8 text-center text-xs text-white/20">
        AIに奪われない人間力診断 — AI時代のコミュニティ探求ツール
      </p>
    </motion.div>
  );
}

// ── メインページ ──────────────────────────────────────────

export default function NingenPage() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<number[][]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<ResultType | null>(null);

  const handleStart = () => {
    setPhase("quiz");
    setQuestionIndex(0);
    setAnswers([]);
    setSelected(null);
  };

  const handleSelect = useCallback((optIdx: number) => {
    setSelected(optIdx);
    setTimeout(() => {
      const newAnswers: number[][] = [...answers, [optIdx]];
      if (questionIndex + 1 >= QUESTIONS.length) {
        setResult(calcResult(newAnswers));
        setPhase("result");
      } else {
        setAnswers(newAnswers);
        setQuestionIndex((i) => i + 1);
        setSelected(null);
      }
    }, 350);
  }, [answers, questionIndex]);

  const handleBack = () => {
    if (questionIndex === 0) {
      setPhase("intro");
    } else {
      setQuestionIndex((i) => i - 1);
      setAnswers((a) => a.slice(0, -1));
      setSelected(null);
    }
  };

  const handleRetry = () => {
    setPhase("intro");
    setQuestionIndex(0);
    setAnswers([]);
    setSelected(null);
    setResult(null);
  };

  // 背景グラデーション
  const bgGradient =
    phase === "result" && result
      ? result.gradient
      : "linear-gradient(135deg, #6366f1, #8b5cf6, #a855f7)";

  return (
    <div
      className="min-h-screen transition-all duration-700"
      style={{ background: bgGradient }}
    >
      <div className="mx-auto max-w-lg">
        <AnimatePresence mode="wait">
          {phase === "intro" && (
            <IntroScreen key="intro" onStart={handleStart} />
          )}
          {phase === "quiz" && (
            <QuizCard
              key={`q-${questionIndex}`}
              questionIndex={questionIndex}
              selected={selected}
              onSelect={handleSelect}
              onBack={handleBack}
            />
          )}
          {phase === "result" && result && (
            <ResultScreen key="result" result={result} onRetry={handleRetry} />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
