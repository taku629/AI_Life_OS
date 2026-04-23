export interface TenshokuInputs {
  currentSalary: number;      // 現在年収 万円
  expectedSalary: number;     // 転職後想定年収 万円
  age: number;                // 現在年齢
  yearsHesitating: number;    // 転職をビビってる年数
  satisfaction: number;       // 現職満足度 1-10
  skillGrowth: number;        // 現職でのスキル成長率 1-10
  retireAge: number;          // 定年 デフォルト65
}

export type BiviLevel =
  | "行動派"
  | "慎重派"
  | "ビビり"
  | "重症ビビり"
  | "末期ビビり"
  | "化石";

export interface LossBreakdown {
  salaryLoss: number;         // 給与差 × ビビり年数 万円
  careerAssetLoss: number;    // 複利キャリア資産損失 万円
  skillStagnationLoss: number;// スキル停滞による機会損失 万円
  mentalCostLoss: number;     // 低満足度による精神コスト換算 万円
  total: number;              // 合計 万円
}

export interface YearlyPoint {
  year: number;
  withMove: number;   // 転職した場合の累計 万円
  without: number;    // しなかった場合の累計 万円
}

export interface TenshokuResult {
  biviScore: number;          // 0-100 ビビり係数
  biviLevel: BiviLevel;
  biviLevelRank: number;      // 0-5
  lossBreakdown: LossBreakdown;
  lifetimeLoss: number;       // 定年までの総損失 万円
  perDayLoss: number;         // 1日あたりの損失 円
  projection: YearlyPoint[];
  salaryDiff: number;         // 年収差 万円
  roiYears: number;           // 転職コスト回収年数
  advice: string;
  headline: string;
}

const BIVI_LEVELS: { level: BiviLevel; minScore: number; advice: string }[] = [
  {
    level: "行動派",
    minScore: 0,
    advice: "ビビり係数が低い。このまま行動し続けてください。転職市場では行動速度がすべてです。",
  },
  {
    level: "慎重派",
    minScore: 20,
    advice: "多少の慎重さはOK。ただし「情報収集だけ」で終わらないように。まずエージェントに登録を。",
  },
  {
    level: "ビビり",
    minScore: 40,
    advice: "ビビりが損失を生んでいます。転職活動と在職は両立できます。リスクゼロで始められます。",
  },
  {
    level: "重症ビビり",
    minScore: 55,
    advice: "重症です。現状維持バイアスに囚われています。1年の損失額を見てください。それがビビりのコストです。",
  },
  {
    level: "末期ビビり",
    minScore: 70,
    advice: "末期です。今日エージェントに登録するだけでいい。選考を受ける義務はありません。まず市場価値を知って。",
  },
  {
    level: "化石",
    minScore: 85,
    advice: "化石化しています。年齢が上がるほど転職難易度は上がります。今が人生最後のチャンスかもしれません。",
  },
];

export function calculate(inp: TenshokuInputs): TenshokuResult {
  const salaryDiff = Math.max(0, inp.expectedSalary - inp.currentSalary);

  // ── ビビり係数 ────────────────────────────────────────
  // 年収差が大きいほど・ビビり年数が長いほど・満足度が高いほどビビってる
  const salaryFactor    = Math.min(40, salaryDiff / 2);           // 最大40点
  const yearsFactor     = Math.min(30, inp.yearsHesitating * 6);  // 1年=6点 最大30点
  const satisfacFactor  = Math.max(0, (inp.satisfaction - 5) * 2);// 満足度が高いとビビり増
  const skillFactor     = Math.max(0, (inp.skillGrowth - 5) * 2); // スキル成長が低いとビビり
  const ageFactor       = Math.min(10, Math.max(0, (inp.age - 25) * 0.5)); // 年齢ペナルティ
  const biviScore = Math.min(100, Math.round(
    salaryFactor + yearsFactor + satisfacFactor - skillFactor + ageFactor
  ));

  const levelDef = [...BIVI_LEVELS].reverse().find((l) => biviScore >= l.minScore) ?? BIVI_LEVELS[0];
  const biviLevelRank = BIVI_LEVELS.findIndex((l) => l.level === levelDef.level);

  // ── 損失内訳 ─────────────────────────────────────────
  // 1. 給与差損（シンプル）
  const salaryLoss = salaryDiff * inp.yearsHesitating;

  // 2. 複利キャリア資産損失（給与差が毎年3%昇給複利）
  let careerAssetLoss = 0;
  let cumulativeDiff = salaryDiff;
  for (let y = 0; y < inp.yearsHesitating; y++) {
    careerAssetLoss += cumulativeDiff;
    cumulativeDiff *= 1.03;
  }
  careerAssetLoss = Math.round(careerAssetLoss - salaryLoss); // 単純差分超過分

  // 3. スキル停滞コスト（成長率が低い = 将来年収が上がりにくい）
  const skillStagnationMultiplier = Math.max(0, (7 - inp.skillGrowth) * 0.05);
  const skillStagnationLoss = Math.round(
    inp.currentSalary * skillStagnationMultiplier * inp.yearsHesitating
  );

  // 4. 精神コスト（低満足度を金額換算: 満足度1点 = 年収の2%）
  const mentalPenalty = Math.max(0, (6 - inp.satisfaction) * 0.02);
  const mentalCostLoss = Math.round(inp.currentSalary * mentalPenalty * inp.yearsHesitating);

  const total = salaryLoss + careerAssetLoss + skillStagnationLoss + mentalCostLoss;

  // ── 定年までの生涯損失 ───────────────────────────────
  const remainingYears = Math.max(0, inp.retireAge - inp.age);
  let lifetimeLoss = 0;
  let withSalary = inp.expectedSalary;
  let withoutSalary = inp.currentSalary;
  for (let y = 0; y < remainingYears; y++) {
    lifetimeLoss += Math.max(0, withSalary - withoutSalary);
    withSalary    *= 1.03;
    withoutSalary *= 1.02; // 現職は昇給鈍い想定
  }
  lifetimeLoss = Math.round(lifetimeLoss);

  // ── 1日あたり損失 ────────────────────────────────────
  const perDayLoss = Math.round((salaryDiff * 10000) / 365);

  // ── 転職コスト回収年数 ────────────────────────────────
  // 転職コスト想定: 転職活動3ヶ月分の副業損失+精神コスト = 年収の10%
  const moveCost = inp.currentSalary * 0.1;
  const roiYears = salaryDiff > 0 ? Math.round((moveCost / salaryDiff) * 10) / 10 : 99;

  // ── 資産推移プロジェクション ─────────────────────────
  const projection: YearlyPoint[] = [];
  let cumWith = 0;
  let cumWithout = 0;
  let wS = inp.expectedSalary;
  let woS = inp.currentSalary;
  const projYears = Math.min(remainingYears, 30);
  for (let y = 0; y <= projYears; y++) {
    projection.push({ year: y, withMove: Math.round(cumWith), without: Math.round(cumWithout) });
    cumWith    += wS;
    cumWithout += woS;
    wS  *= 1.03;
    woS *= 1.02;
  }

  // ── ヘッドライン ─────────────────────────────────────
  const headline = salaryDiff === 0
    ? "転職しても年収が変わらない設定です。スキルアップ or 現職交渉を検討して"
    : inp.yearsHesitating >= 3
    ? `${inp.yearsHesitating}年のビビりで ${total.toLocaleString()}万円 を捨てています`
    : `転職しない1年間で ${total.toLocaleString()}万円 の機会損失が発生しています`;

  return {
    biviScore,
    biviLevel: levelDef.level,
    biviLevelRank,
    lossBreakdown: {
      salaryLoss,
      careerAssetLoss,
      skillStagnationLoss,
      mentalCostLoss,
      total,
    },
    lifetimeLoss,
    perDayLoss,
    projection,
    salaryDiff,
    roiYears,
    advice: levelDef.advice,
    headline,
  };
}

export function fmtMan(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(1)}億円`;
  return `${n.toLocaleString()}万円`;
}
