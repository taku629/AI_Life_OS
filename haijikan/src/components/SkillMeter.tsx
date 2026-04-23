"use client";

import { motion } from "framer-motion";
import type { SkillResult } from "@/lib/calculate";
import { CheckCircle2, Lock } from "lucide-react";

interface Props {
  result: SkillResult;
  index: number;
}

export default function SkillMeter({ result, index }: Props) {
  const { skill, progress, monthsToAchieve, alreadyAchievable } = result;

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
        {/* 左：スキル名 */}
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="text-xl shrink-0 mt-0.5">{skill.emoji}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className={`text-sm font-bold ${alreadyAchievable ? "text-white" : "text-slate-300"}`}>
                {skill.label}
              </p>
              {alreadyAchievable && (
                <span className="flex items-center gap-0.5 rounded-full bg-green-500/20 border border-green-500/30 px-2 py-0.5 text-[10px] font-bold text-green-300">
                  <CheckCircle2 className="h-2.5 w-2.5" />今年中に{skill.unit}可能
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500 leading-snug">{skill.subLabel}</p>
          </div>
        </div>

        {/* 右：達成期間 */}
        <div className="text-right shrink-0">
          {monthsToAchieve === Infinity ? (
            <Lock className="h-4 w-4 text-slate-700 mx-auto" />
          ) : (
            <>
              <p className={`text-base font-black tabular-nums ${alreadyAchievable ? "text-green-300" : "text-slate-400"}`}>
                {timeLabel}
              </p>
              <p className="text-[10px] text-slate-600">で{skill.unit}</p>
            </>
          )}
        </div>
      </div>

      {/* プログレスバー */}
      <div className="mt-3">
        <div className="skill-bar-track">
          <motion.div
            className="skill-bar-fill"
            style={{
              background: `linear-gradient(90deg, ${skill.gradient
                .replace("from-", "")
                .replace(" to-", ", ")
                // tailwindクラスを実色に変換するためインラインスタイル用のマッピングを使う
              })`,
            }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, progress)}%` }}
            transition={{ duration: 0.7, delay: index * 0.04 + 0.1, ease: [0.4, 0, 0.2, 1] }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <p className="text-[10px] text-slate-600">{skill.impact}</p>
          <p className={`text-[10px] tabular-nums font-bold ${alreadyAchievable ? "text-green-400" : "text-slate-500"}`}>
            {progress}%
          </p>
        </div>
      </div>
    </motion.div>
  );
}
