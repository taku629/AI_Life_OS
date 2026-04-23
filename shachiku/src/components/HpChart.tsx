"use client";

import type { HpPoint } from "@/lib/calculate";

const W = 640;
const H = 200;
const PAD = { top: 16, right: 16, bottom: 32, left: 40 };

interface Props {
  projection: HpPoint[];
  extinctionYears: number | null;
}

export default function HpChart({ projection, extinctionYears }: Props) {
  if (!projection.length) return null;

  const maxYear = projection[projection.length - 1].year;
  const toX = (year: number) =>
    PAD.left + (year / Math.max(1, maxYear)) * (W - PAD.left - PAD.right);
  const toY = (hp: number) =>
    H - PAD.bottom - (hp / 100) * (H - PAD.top - PAD.bottom);

  const mainPath = projection
    .map((p, i) => `${i === 0 ? "M" : "L"}${toX(p.year)},${toY(p.hp)}`)
    .join(" ");

  const areaPath =
    mainPath +
    ` L${toX(projection[projection.length - 1].year)},${H - PAD.bottom}` +
    ` L${toX(0)},${H - PAD.bottom}Z`;

  // Danger zone fill (HP < 30)
  const dangerY = toY(30);
  const dangerAreaPath =
    `M${PAD.left},${dangerY}` +
    ` L${W - PAD.right},${dangerY}` +
    ` L${W - PAD.right},${H - PAD.bottom}` +
    ` L${PAD.left},${H - PAD.bottom}Z`;

  // X-axis tick step
  const xStep = maxYear <= 10 ? 2 : maxYear <= 20 ? 5 : 10;
  const xTicks: number[] = [];
  for (let y = 0; y <= maxYear; y += xStep) xTicks.push(y);

  // Y-axis labels
  const yLabels = [0, 25, 50, 75, 100];

  // HP bar gradient stop based on current HP
  const hp0 = projection[0].hp;
  const hpColor = hp0 > 70 ? "#22c55e" : hp0 > 40 ? "#eab308" : hp0 > 20 ? "#f97316" : "#ef4444";

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      style={{ height: H }}
      aria-label="精神的HP推移グラフ"
    >
      <defs>
        <linearGradient id="hp-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={hpColor} stopOpacity="0.3" />
          <stop offset="100%" stopColor={hpColor} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hp-line" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={hpColor} />
          <stop offset="100%" stopColor="#ef4444" />
        </linearGradient>
      </defs>

      {/* Danger zone background */}
      <path d={dangerAreaPath} fill="rgba(239,68,68,0.07)" />

      {/* Grid lines */}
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
            {v}
          </text>
        </g>
      ))}

      {/* Danger line label */}
      <text
        x={PAD.left + 4} y={dangerY - 4}
        fill="#ef4444" fontSize={8} opacity={0.7}
      >
        危険域
      </text>

      {/* X labels */}
      {xTicks.map((y) => (
        <text
          key={y}
          x={toX(y)} y={H - PAD.bottom + 14}
          fill="rgba(255,255,255,0.3)" fontSize={9}
          textAnchor="middle"
        >
          {y === 0 ? "現在" : `${y}年後`}
        </text>
      ))}

      {/* Area fill */}
      <path d={areaPath} fill="url(#hp-area)" />

      {/* Main line */}
      <path d={mainPath} fill="none" stroke="url(#hp-line)" strokeWidth={2.5} strokeLinecap="round" />

      {/* Extinction point */}
      {extinctionYears !== null && extinctionYears > 0 && extinctionYears <= maxYear && (
        <g>
          <line
            x1={toX(extinctionYears)} y1={toY(0)}
            x2={toX(extinctionYears)} y2={H - PAD.bottom}
            stroke="#ef4444" strokeWidth={1}
            strokeDasharray="4,3" opacity={0.6}
          />
          <circle cx={toX(extinctionYears)} cy={toY(0)} r={5} fill="#ef4444" />
          <text
            x={toX(extinctionYears)} y={toY(0) - 10}
            fill="#ef4444" fontSize={9}
            textAnchor="middle" fontWeight="bold"
          >
            廃人化
          </text>
        </g>
      )}

      {/* Current HP dot */}
      <circle cx={toX(0)} cy={toY(hp0)} r={5} fill={hpColor} />
    </svg>
  );
}
