export interface ShachikuInputs {
  overtime: number;          // 月残業時間 0-200h
  paidLeave: number;         // 年有給消化 0-20日
  holidayContacts: number;   // 休日連絡 0-30回/月
  lastTrain: number;         // 終電帰り 0-22回/月
  cancelledPlans: number;    // 予定キャンセル 0-20回/月
  bossFear: number;          // 上司への恐怖度 1-10
  income: number;            // 手取り月収 万円
}

export type ShachikuLevel =
  | "一般市民"
  | "社畜見習い"
  | "本社畜"
  | "重症社畜"
  | "末期社畜"
  | "廃人寸前"
  | "伝説の社畜";

export interface HpPoint {
  year: number;
  hp: number;
}

export interface Breakdown {
  overtime: number;
  paidLeave: number;
  holidayContacts: number;
  lastTrain: number;
  cancelledPlans: number;
  bossFear: number;
}

export interface ShachikuResult {
  score: number;
  level: ShachikuLevel;
  levelRank: number;          // 0-6
  hpRemaining: number;        // 0-100
  extinctionYears: number | null;
  realHourlyWage: number;     // 円
  annualOvertimeHours: number;
  advice: string;
  hpProjection: HpPoint[];
  breakdown: Breakdown;
  breakdownMax: Breakdown;
}

interface LevelDef {
  level: ShachikuLevel;
  minScore: number;
  desc: string;
  advice: string;
}

const LEVELS: LevelDef[] = [
  {
    level: "一般市民",
    minScore: 0,
    desc: "正気を保っています。このまま守り続けて。",
    advice: "今の生活ペースなら逃げ切れる可能性があります。逃げ切り計算機もチェックを。",
  },
  {
    level: "社畜見習い",
    minScore: 15,
    desc: "少し染まりつつあります。要注意。",
    advice: "有給を意識的に取る習慣をつけましょう。月1日でも効果があります。",
  },
  {
    level: "本社畜",
    minScore: 30,
    desc: "立派な社畜です。会社の歯車になっています。",
    advice: "残業を週10時間削るだけで精神的HPが回復し始めます。今すぐ定時退社を試みて。",
  },
  {
    level: "重症社畜",
    minScore: 46,
    desc: "かなりヤバい状態です。警戒レベル急上昇。",
    advice: "転職活動を今すぐ始めることをお勧めします。行動しないと手遅れになります。",
  },
  {
    level: "末期社畜",
    minScore: 61,
    desc: "末期です。自分の名前が思い出せなくなる前に逃げてください。",
    advice: "休職または退職を真剣に検討してください。あなたの人生を取り戻す時間はまだあります。",
  },
  {
    level: "廃人寸前",
    minScore: 76,
    desc: "もはや人の形をした什器です。すぐに逃げてください。",
    advice: "今すぐ有給を全消化してください。緊急事態です。体が先に壊れます。",
  },
  {
    level: "伝説の社畜",
    minScore: 91,
    desc: "伝説になりました。次の世代へのサンプルとして保存されます。",
    advice: "……もう、ゆっくり休んでください。何があっても、あなた自身が一番大切です。",
  },
];

export function calculate(inp: ShachikuInputs): ShachikuResult {
  const overtimeRaw   = (Math.min(inp.overtime, 200) / 200) * 40;
  const paidLeaveRaw  = ((20 - Math.min(inp.paidLeave, 20)) / 20) * 20;
  const holidayRaw    = (Math.min(inp.holidayContacts, 30) / 30) * 20;
  const lastTrainRaw  = (Math.min(inp.lastTrain, 22) / 22) * 10;
  const cancelRaw     = (Math.min(inp.cancelledPlans, 20) / 20) * 5;
  const fearRaw       = ((inp.bossFear - 1) / 9) * 5;

  const score = Math.min(100, Math.round(
    overtimeRaw + paidLeaveRaw + holidayRaw + lastTrainRaw + cancelRaw + fearRaw,
  ));

  const hpRemaining = Math.max(0, Math.round(100 - score * 1.05));
  const hpDeclinePerYear = Math.max(1.5, score * 0.08);
  const extinctionYears = hpRemaining > 0
    ? Math.max(0, Math.round(hpRemaining / hpDeclinePerYear))
    : 0;

  // HP projection (up to 30 years or extinction + 3)
  const projMax = Math.min(30, (extinctionYears ?? 20) + 3);
  const hpProjection: HpPoint[] = [];
  for (let y = 0; y <= projMax; y++) {
    const hp = Math.max(0, Math.round(hpRemaining - y * hpDeclinePerYear));
    hpProjection.push({ year: y, hp });
  }

  const totalMonthlyHours = 160 + inp.overtime;
  const realHourlyWage = Math.round((inp.income * 10000) / totalMonthlyHours);
  const annualOvertimeHours = inp.overtime * 12;

  const levelDef = [...LEVELS].reverse().find((l) => score >= l.minScore) ?? LEVELS[0];
  const levelRank = LEVELS.findIndex((l) => l.level === levelDef.level);

  return {
    score,
    level: levelDef.level,
    levelRank,
    hpRemaining,
    extinctionYears,
    realHourlyWage,
    annualOvertimeHours,
    advice: levelDef.advice,
    hpProjection,
    breakdown: {
      overtime:        Math.round(overtimeRaw),
      paidLeave:       Math.round(paidLeaveRaw),
      holidayContacts: Math.round(holidayRaw),
      lastTrain:       Math.round(lastTrainRaw),
      cancelledPlans:  Math.round(cancelRaw),
      bossFear:        Math.round(fearRaw),
    },
    breakdownMax: {
      overtime: 40, paidLeave: 20, holidayContacts: 20,
      lastTrain: 10, cancelledPlans: 5, bossFear: 5,
    },
  };
}
