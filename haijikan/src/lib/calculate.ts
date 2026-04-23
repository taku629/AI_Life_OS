// ── SNS アプリ定義 ───────────────────────────────────────

export interface SNSApp {
  key: keyof SNSInputs;
  label: string;
  emoji: string;
  color: string;   // HEX
  max: number;     // スライダー最大値 h/日
}

export const SNS_APPS: SNSApp[] = [
  { key: "tiktok",    label: "TikTok",    emoji: "🎵", color: "#ff0050", max: 8 },
  { key: "instagram", label: "Instagram", emoji: "📸", color: "#e1306c", max: 8 },
  { key: "twitter",   label: "X (Twitter)", emoji: "🐦", color: "#1d9bf0", max: 8 },
  { key: "youtube",   label: "YouTube",   emoji: "▶️", color: "#ff0000", max: 8 },
  { key: "line",      label: "LINE",      emoji: "💬", color: "#06c755", max: 4 },
  { key: "other",     label: "その他SNS", emoji: "📲", color: "#8b5cf6", max: 4 },
];

export interface SNSInputs {
  tiktok: number;
  instagram: number;
  twitter: number;
  youtube: number;
  line: number;
  other: number;
}

// ── スキル定義 ────────────────────────────────────────────
// requiredHours: そのスキルに必要な総学習時間

export interface SkillDef {
  id: string;
  category: "language" | "tech" | "finance" | "body" | "career";
  label: string;
  subLabel: string;    // 詳細説明
  emoji: string;
  requiredHours: number;
  unit: string;        // "取得" | "読了" など
  gradient: string;    // Tailwind グラデクラス
  impact: string;      // 習得したらどうなるか
}

export const SKILLS: SkillDef[] = [
  // 語学
  {
    id: "toeic600", category: "language",
    label: "TOEIC 600点",      subLabel: "日常英会話・就活に有利",
    emoji: "🇺🇸", requiredHours: 300,  unit: "取得",
    gradient: "from-blue-500 to-cyan-500",
    impact: "転職市場での評価UP。英語コンテンツが読めるようになる",
  },
  {
    id: "toeic800", category: "language",
    label: "TOEIC 800点",      subLabel: "グローバル企業の基準値",
    emoji: "🌏", requiredHours: 600,  unit: "取得",
    gradient: "from-blue-600 to-indigo-500",
    impact: "外資系・グローバル転職で一気に選択肢が広がる",
  },
  {
    id: "chinese", category: "language",
    label: "中国語 日常会話",   subLabel: "HSK3〜4級相当",
    emoji: "🇨🇳", requiredHours: 500,  unit: "習得",
    gradient: "from-red-500 to-orange-500",
    impact: "中国語話者14億人とコミュニケーション可能に",
  },
  // テック
  {
    id: "python_basic", category: "tech",
    label: "Python 基礎",      subLabel: "自動化・データ分析入門",
    emoji: "🐍", requiredHours: 100,  unit: "習得",
    gradient: "from-yellow-500 to-green-500",
    impact: "業務自動化で週数時間を節約できる",
  },
  {
    id: "python_pro", category: "tech",
    label: "Python 副業レベル", subLabel: "データ分析・スクレイピング案件",
    emoji: "💻", requiredHours: 400,  unit: "習得",
    gradient: "from-green-500 to-teal-500",
    impact: "クラウドソーシングで月3〜10万の副収入",
  },
  {
    id: "web_basic", category: "tech",
    label: "Web制作 初級",      subLabel: "HTML/CSS/JS でサイト制作",
    emoji: "🌐", requiredHours: 200,  unit: "習得",
    gradient: "from-orange-500 to-pink-500",
    impact: "フリーランス案件1件 = 数万〜数十万円",
  },
  // 資格・金融
  {
    id: "fp3", category: "finance",
    label: "FP3級",             subLabel: "家計・保険・税金の基礎知識",
    emoji: "💰", requiredHours: 100,  unit: "取得",
    gradient: "from-emerald-500 to-cyan-500",
    impact: "家計の無駄を見つけて年数十万の節約効果",
  },
  {
    id: "boki3", category: "finance",
    label: "簿記3級",            subLabel: "財務諸表が読めるようになる",
    emoji: "📒", requiredHours: 100,  unit: "取得",
    gradient: "from-slate-500 to-blue-500",
    impact: "経営・投資判断の精度が上がる",
  },
  {
    id: "boki2", category: "finance",
    label: "簿記2級",            subLabel: "経理・財務での評価UP",
    emoji: "📊", requiredHours: 350,  unit: "取得",
    gradient: "from-blue-500 to-violet-500",
    impact: "転職市場で即戦力として評価される",
  },
  // 読書・思考
  {
    id: "books30", category: "career",
    label: "ビジネス書 30冊",   subLabel: "年30冊読む習慣（1冊5h）",
    emoji: "📚", requiredHours: 150,  unit: "読了",
    gradient: "from-amber-500 to-orange-500",
    impact: "意思決定の質・思考の引き出しが劇的に増える",
  },
  {
    id: "books100", category: "career",
    label: "ビジネス書 100冊",  subLabel: "トップ1%の読書量",
    emoji: "🧠", requiredHours: 500,  unit: "読了",
    gradient: "from-purple-500 to-pink-500",
    impact: "知識・視点・語彙が同世代と圧倒的な差になる",
  },
  // 身体
  {
    id: "gym", category: "body",
    label: "理想の体型",         subLabel: "週4×1h の筋トレ1年",
    emoji: "💪", requiredHours: 200,  unit: "達成",
    gradient: "from-rose-500 to-orange-500",
    impact: "自己肯定感・集中力・睡眠の質が同時に向上",
  },
];

// ── 計算結果 ──────────────────────────────────────────────

export interface SkillResult {
  skill: SkillDef;
  yearlyHours: number;       // SNS 年間時間
  monthsToAchieve: number;   // 達成までの月数（年間時間で割る）
  yearsToAchieve: number;
  progress: number;          // 0-100 % （1年分で何%進むか）
  alreadyAchievable: boolean; // 1年以内に達成できるか
}

export interface HaijikanResult {
  totalHoursPerDay: number;
  totalHoursPerYear: number;
  totalDaysPerYear: number;   // 日換算
  topWaster: SNSApp | null;   // 一番多いアプリ
  skillResults: SkillResult[];
  achievableThisYear: SkillResult[];   // 1年以内に達成できるスキル
  headline: string;           // バズるヘッドライン
}

export function calculate(inp: SNSInputs): HaijikanResult {
  const totalHoursPerDay = Object.values(inp).reduce((s, v) => s + v, 0);
  const totalHoursPerYear = totalHoursPerDay * 365;
  const totalDaysPerYear = Math.round(totalHoursPerYear / 24);

  // 最多アプリ
  const topKey = (Object.keys(inp) as (keyof SNSInputs)[])
    .reduce((a, b) => inp[a] > inp[b] ? a : b);
  const topWaster = totalHoursPerDay > 0
    ? SNS_APPS.find((a) => a.key === topKey) ?? null
    : null;

  // スキル別計算
  const skillResults: SkillResult[] = SKILLS.map((skill) => {
    const monthsToAchieve = totalHoursPerYear > 0
      ? skill.requiredHours / totalHoursPerYear * 12
      : Infinity;
    const yearsToAchieve = monthsToAchieve / 12;
    const progress = totalHoursPerYear > 0
      ? Math.min(100, Math.round((totalHoursPerYear / skill.requiredHours) * 100))
      : 0;
    return {
      skill,
      yearlyHours: totalHoursPerYear,
      monthsToAchieve: Math.round(monthsToAchieve * 10) / 10,
      yearsToAchieve: Math.round(yearsToAchieve * 10) / 10,
      progress,
      alreadyAchievable: monthsToAchieve <= 12,
    };
  }).sort((a, b) => a.monthsToAchieve - b.monthsToAchieve);

  const achievableThisYear = skillResults.filter((s) => s.alreadyAchievable);

  // ヘッドライン生成
  let headline = "";
  if (totalHoursPerYear === 0) {
    headline = "SNSをほとんど使っていません。すごい。";
  } else if (achievableThisYear.length >= 3) {
    headline = `そのSNS時間で、今年だけで${achievableThisYear.length}個のスキルが手に入る`;
  } else if (achievableThisYear.length > 0) {
    headline = `そのSNS時間で、「${achievableThisYear[0].skill.label}」が今年中に${achievableThisYear[0].skill.unit}できる`;
  } else if (skillResults[0]) {
    headline = `${skillResults[0].skill.label}まで あと${skillResults[0].monthsToAchieve}ヶ月分のSNS時間がある`;
  }

  return {
    totalHoursPerDay,
    totalHoursPerYear,
    totalDaysPerYear,
    topWaster,
    skillResults,
    achievableThisYear,
    headline,
  };
}
