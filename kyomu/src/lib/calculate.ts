export interface KyomuInputs {
  sleep: number;       // 睡眠  h/日
  commute: number;     // 通勤  h/日（往復）
  work: number;        // 労働  h/日
  chores: number;      // 家事  h/日
  sns: number;         // SNS   h/日
  meals: number;       // 食事  h/日
  other: number;       // その他 h/日
  age: number;         // 現在の年齢
  lifeExpectancy: number; // 想定寿命
}

export interface TimeBlock {
  label: string;
  hours: number;
  color: string;       // Tailwind テキスト色クラス
  bg: string;          // 塗り色（HEX / rgba）
  emoji: string;
  category: "fixed" | "semi" | "free";
}

export interface WhatIfItem {
  label: string;
  savedHoursPerDay: number;
  savedDaysPerYear: number;
  savedDaysPerLife: number;
  example: string;
}

export interface KyomuResult {
  blocks: TimeBlock[];
  freeHoursPerDay: number;
  freeMinutesPerDay: number;
  freeDaysPerYear: number;
  freeDaysPerLife: number;
  remainingYears: number;
  totalLifeDays: number;
  freeRatio: number;       // 0-100 %
  totalUsed: number;       // h/日（自由時間除く）
  overflow: boolean;       // 24時間超え
  whatIf: WhatIfItem[];
  productivityTip: string;
  productivityLevel: "excellent" | "good" | "average" | "poor" | "critical";
}

const BLOCKS_DEF: Omit<TimeBlock, "hours">[] = [
  { label: "睡眠",    color: "text-indigo-300",  bg: "#818cf8", emoji: "😴", category: "fixed"  },
  { label: "労働",    color: "text-rose-300",    bg: "#f87171", emoji: "💼", category: "fixed"  },
  { label: "通勤",    color: "text-orange-300",  bg: "#fb923c", emoji: "🚃", category: "semi"   },
  { label: "食事",    color: "text-yellow-300",  bg: "#fbbf24", emoji: "🍱", category: "semi"   },
  { label: "家事",    color: "text-teal-300",    bg: "#2dd4bf", emoji: "🧹", category: "semi"   },
  { label: "SNS",     color: "text-pink-300",    bg: "#f472b6", emoji: "📱", category: "semi"   },
  { label: "その他",  color: "text-slate-400",   bg: "#64748b", emoji: "⬜", category: "semi"   },
];

const PROD_TIPS: Record<KyomuResult["productivityLevel"], string> = {
  excellent: "自由時間が6時間以上！副業・学習・趣味に全力投資できる理想的な状態です。",
  good:      "自由時間は4〜6時間。1時間を毎日スキルアップに使えば、1年で365時間のアドバンテージ。",
  average:   "自由時間は2〜4時間。通勤時間を読書・Podcast・学習に変えるだけで大きく改善します。",
  poor:      "自由時間が2時間以下。SNSを半分削るだけで年間数十日の自由が生まれます。",
  critical:  "自由時間が1時間以下（または赤字）。今すぐ労働・通勤の見直しが必要です。この状態は持続不可能です。",
};

export function calculate(inp: KyomuInputs): KyomuResult {
  const keys: (keyof KyomuInputs)[] = ["sleep","work","commute","meals","chores","sns","other"];
  const vals: number[] = [
    inp.sleep, inp.work, inp.commute, inp.meals, inp.chores, inp.sns, inp.other,
  ];
  const totalUsed = vals.reduce((s, v) => s + v, 0);
  const freeHoursPerDay = Math.max(0, 24 - totalUsed);
  const overflow = totalUsed > 24;

  const blocks: TimeBlock[] = BLOCKS_DEF.map((def, i) => ({
    ...def,
    hours: vals[i],
  }));

  const remainingYears = Math.max(0, inp.lifeExpectancy - inp.age);
  const freeDaysPerYear = Math.round(freeHoursPerDay * 365 / 24);
  const freeDaysPerLife = Math.round(freeHoursPerDay * remainingYears * 365 / 24);
  const totalLifeDays   = remainingYears * 365;
  const freeRatio       = overflow ? 0 : Math.round((freeHoursPerDay / 24) * 100);
  const freeMinutesPerDay = Math.round(freeHoursPerDay * 60);

  // WhatIf シナリオ（現実的な改善案）
  const whatIf: WhatIfItem[] = [];
  if (inp.commute > 0) {
    const saved = inp.commute;
    whatIf.push({
      label: "通勤ゼロ（フルリモート）",
      savedHoursPerDay: saved,
      savedDaysPerYear: Math.round(saved * 240 / 24),   // 出社日数ベース
      savedDaysPerLife: Math.round(saved * 240 * remainingYears / 24),
      example: "通勤中は読書・Podcastに充てるだけで年間数十日分の学習効果",
    });
  }
  if (inp.sns > 0.5) {
    const saved = Math.max(0.5, inp.sns * 0.5);
    whatIf.push({
      label: `SNSを半分削る（-${saved.toFixed(1)}h/日）`,
      savedHoursPerDay: saved,
      savedDaysPerYear: Math.round(saved * 365 / 24),
      savedDaysPerLife: Math.round(saved * remainingYears * 365 / 24),
      example: "SNS時間を副業・学習に転換すると年収・スキルが大きく変わる",
    });
  }
  if (inp.work > 8) {
    const saved = inp.work - 8;
    whatIf.push({
      label: `残業ゼロ（-${saved.toFixed(1)}h/日）`,
      savedHoursPerDay: saved,
      savedDaysPerYear: Math.round(saved * 240 / 24),
      savedDaysPerLife: Math.round(saved * 240 * remainingYears / 24),
      example: "定時退社した時間をジム・料理・副業に。QoLが劇的に改善する",
    });
  }
  if (inp.chores > 1.5) {
    const saved = Math.max(0.5, inp.chores * 0.4);
    whatIf.push({
      label: `家事を効率化（-${saved.toFixed(1)}h/日）`,
      savedHoursPerDay: saved,
      savedDaysPerYear: Math.round(saved * 365 / 24),
      savedDaysPerLife: Math.round(saved * remainingYears * 365 / 24),
      example: "食洗機・乾燥機・家事代行で時間を「買う」という発想",
    });
  }

  const level: KyomuResult["productivityLevel"] =
    freeHoursPerDay >= 6 ? "excellent" :
    freeHoursPerDay >= 4 ? "good" :
    freeHoursPerDay >= 2 ? "average" :
    freeHoursPerDay >= 1 ? "poor" : "critical";

  return {
    blocks,
    freeHoursPerDay,
    freeMinutesPerDay,
    freeDaysPerYear,
    freeDaysPerLife,
    remainingYears,
    totalLifeDays,
    freeRatio,
    totalUsed,
    overflow,
    whatIf,
    productivityTip: PROD_TIPS[level],
    productivityLevel: level,
  };
}
