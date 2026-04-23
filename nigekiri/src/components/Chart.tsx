"use client";

import type { Result, Inputs } from "@/lib/calculate";

const W = 640;
const H = 220;
const PAD = { top: 16, right: 16, bottom: 32, left: 56 };

function niceStep(max: number): number {
  const raw = max / 5;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const r = raw / mag;
  if (r < 1.5) return mag;
  if (r < 3.5) return 2 * mag;
  if (r < 7.5) return 5 * mag;
  return 10 * mag;
}

function fmtY(n: number): string {
  if (n === 0) return "0";
  if (n >= 10000) return `${n / 10000}億`;
  return `${n}万`;
}

interface Props {
  result: Result;
  inputs: Inputs;
  whatIfResult?: Result;
}

export default function Chart({ result, inputs, whatIfResult }: Props) {
  const showUntil = Math.min(
    100,
    Math.max((result.escapeAge ?? inputs.age + 40) + 8, inputs.age + 20),
  );
  const points = result.projection.filter((p) => p.age <= showUntil);
  const wiPoints = whatIfResult
    ? whatIfResult.projection.filter((p) => p.age <= showUntil)
    : [];

  const maxAmount = Math.max(
    result.target * 1.3,
    points.at(-1)?.amount ?? result.target,
    wiPoints.at(-1)?.amount ?? 0,
  );
  const step = niceStep(maxAmount);
  const yMax = Math.ceil(maxAmount / step) * step;

  const toX = (age: number) =>
    PAD.left +
    ((age - inputs.age) / Math.max(1, showUntil - inputs.age)) *
      (W - PAD.left - PAD.right);
  const toY = (amt: number) =>
    H -
    PAD.bottom -
    (amt / yMax) * (H - PAD.top - PAD.bottom);

  const path = (pts: { age: number; amount: number }[]) =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"}${toX(p.age)},${toY(p.amount)}`).join(" ");

  const mainPath = path(points);
  const areaPath =
    mainPath +
    ` L${toX(points.at(-1)!.age)},${H - PAD.bottom} L${toX(inputs.age)},${H - PAD.bottom}Z`;

  const wiPath = wiPoints.length ? path(wiPoints) : null;

  const targetY = toY(result.target);
  const escapeX = result.escapeAge ? toX(result.escapeAge) : null;

  // Y axis grid labels
  const yLabels: number[] = [];
  for (let v = 0; v <= yMax; v += step) yLabels.push(v);

  // X axis age labels
  const ageSpan = showUntil - inputs.age;
  const ageTick = ageSpan <= 20 ? 5 : ageSpan <= 40 ? 10 : 15;
  const ageLabels: number[] = [];
  for (let age = inputs.age; age <= showUntil; age += ageTick) ageLabels.push(age);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      style={{ height: H }}
      aria-label="資産推移グラフ"
    >
      <defs>
        <linearGradient id="ng-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Grid */}
      {yLabels.map((v) => (
        <g key={v}>
          <line
            x1={PAD.left} y1={toY(v)}
            x2={W - PAD.right} y2={toY(v)}
            stroke="rgba(255,255,255,0.06)" strokeWidth={1}
          />
          <text
            x={PAD.left - 6} y={toY(v)}
            fill="rgba(255,255,255,0.3)" fontSize={9}
            textAnchor="end" dominantBaseline="middle"
          >
            {fmtY(v)}
          </text>
        </g>
      ))}

      {/* X labels */}
      {ageLabels.map((age) => (
        <text
          key={age}
          x={toX(age)} y={H - PAD.bottom + 14}
          fill="rgba(255,255,255,0.3)" fontSize={9}
          textAnchor="middle"
        >
          {age}歳
        </text>
      ))}

      {/* Area fill */}
      <path d={areaPath} fill="url(#ng-area)" />

      {/* What-if line */}
      {wiPath && (
        <path d={wiPath} fill="none" stroke="#22c55e" strokeWidth={1.5} strokeDasharray="6,3" opacity={0.7} />
      )}

      {/* Target line */}
      <line
        x1={PAD.left} y1={targetY}
        x2={W - PAD.right} y2={targetY}
        stroke="#f97316" strokeWidth={1.5}
        strokeDasharray="6,4" opacity={0.7}
      />
      <text
        x={PAD.left + 4} y={targetY - 5}
        fill="#f97316" fontSize={8} opacity={0.8}
      >
        目標 {result.target >= 10000 ? `${(result.target / 10000).toFixed(1)}億` : `${result.target.toLocaleString()}万`}円
      </text>

      {/* Main line */}
      <path d={mainPath} fill="none" stroke="#06b6d4" strokeWidth={2.5} strokeLinecap="round" />

      {/* Escape point */}
      {escapeX !== null && (
        <g>
          <line
            x1={escapeX} y1={targetY}
            x2={escapeX} y2={H - PAD.bottom}
            stroke="#22c55e" strokeWidth={1}
            strokeDasharray="4,3" opacity={0.5}
          />
          <circle cx={escapeX} cy={targetY} r={6} fill="#22c55e" />
          <circle cx={escapeX} cy={targetY} r={10} fill="none" stroke="#22c55e" strokeWidth={1.5} opacity={0.4} />
          <text
            x={escapeX} y={targetY - 16}
            fill="#22c55e" fontSize={10}
            textAnchor="middle" fontWeight="bold"
          >
            {result.escapeAge}歳
          </text>
        </g>
      )}
    </svg>
  );
}
