"use client";

import { motion } from "framer-motion";
import type { TimeBlock } from "@/lib/calculate";

interface Props {
  blocks: TimeBlock[];
  freeHoursPerDay: number;
  overflow: boolean;
}

export default function Timeline({ blocks, freeHoursPerDay, overflow }: Props) {
  const total = 24;

  // 表示するセグメント（0h は表示しない）
  const segments: { label: string; hours: number; bg: string; emoji: string }[] = [
    ...blocks
      .filter((b) => b.hours > 0)
      .map((b) => ({ label: b.label, hours: b.hours, bg: b.bg, emoji: b.emoji })),
  ];
  if (!overflow && freeHoursPerDay > 0) {
    segments.push({
      label: "自由時間",
      hours: freeHoursPerDay,
      bg: "#22c55e",
      emoji: "✨",
    });
  }

  return (
    <div className="space-y-3">
      {/* 横積み棒グラフ */}
      <div className="relative h-14 w-full overflow-hidden rounded-2xl bg-slate-800/60">
        <div className="flex h-full w-full">
          {segments.map((seg, i) => {
            const pct = Math.min(100, (seg.hours / total) * 100);
            return (
              <motion.div
                key={seg.label}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.6, delay: i * 0.05, ease: [0.4, 0, 0.2, 1] }}
                className="relative h-full shrink-0 overflow-hidden"
                style={{ backgroundColor: seg.bg + "cc" }}
                title={`${seg.label}: ${seg.hours}h`}
              >
                {pct > 7 && (
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow">
                    {seg.emoji}
                  </span>
                )}
              </motion.div>
            );
          })}
          {/* overflow red flash */}
          {overflow && (
            <div className="absolute inset-0 flex items-center justify-center bg-red-500/20">
              <span className="text-xs font-bold text-red-300">24時間を超えています</span>
            </div>
          )}
        </div>
      </div>

      {/* 目盛り */}
      <div className="relative h-4">
        {[0, 4, 8, 12, 16, 20, 24].map((h) => (
          <div
            key={h}
            className="absolute -translate-x-1/2 text-[10px] text-slate-600"
            style={{ left: `${(h / 24) * 100}%` }}
          >
            {h}h
          </div>
        ))}
      </div>

      {/* 凡例 */}
      <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center gap-1.5">
            <span
              className="inline-block h-3 w-3 rounded-sm"
              style={{ backgroundColor: seg.bg }}
            />
            <span className="text-xs text-slate-400">
              {seg.emoji} {seg.label}
              <span className="ml-1 tabular-nums text-slate-500">
                {seg.hours % 1 === 0 ? seg.hours : seg.hours.toFixed(1)}h
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
