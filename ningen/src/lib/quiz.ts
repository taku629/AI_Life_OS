// ── 質問定義 ─────────────────────────────────────────────

export interface Option {
  text: string;
  scores: Partial<Record<Dimension, number>>;
}

export interface Question {
  id: number;
  text: string;
  emoji: string;
  options: [Option, Option, Option, Option];
}

// スコアの軸
export type Dimension =
  | "empathy"      // 共感力
  | "presence"     // 存在感・対面力
  | "community"    // コミュニティ志向
  | "depth"        // 関係の深さ
  | "leadership"   // 引っ張る力
  | "vulnerability"; // 弱みを見せる力

export const QUESTIONS: Question[] = [
  {
    id: 1,
    text: "友達から悩みを打ち明けられることが多い？",
    emoji: "💬",
    options: [
      { text: "よくある。なぜか相談役になりがち",    scores: { empathy: 3, depth: 2 } },
      { text: "たまにある",                          scores: { empathy: 2 } },
      { text: "あまりない",                          scores: { empathy: 1 } },
      { text: "ほぼない。自分も相談しない派",        scores: { vulnerability: -1 } },
    ],
  },
  {
    id: 2,
    text: "初対面の人との会話、どう感じる？",
    emoji: "🤝",
    options: [
      { text: "むしろ楽しい。どんな人か気になる",    scores: { presence: 3, community: 2 } },
      { text: "緊張するけど何とかなる",              scores: { presence: 2 } },
      { text: "苦手だけど必要なら頑張る",            scores: { presence: 1 } },
      { text: "できるだけ避けたい",                  scores: { community: -1 } },
    ],
  },
  {
    id: 3,
    text: "オンラインより対面のほうが好き？",
    emoji: "🏃",
    options: [
      { text: "断然対面。空気感が全然違う",          scores: { presence: 3, depth: 2 } },
      { text: "どちらかといえば対面",               scores: { presence: 2 } },
      { text: "目的による。効率ならオンライン",      scores: { presence: 1 } },
      { text: "オンラインのほうが楽",               scores: { presence: 0 } },
    ],
  },
  {
    id: 4,
    text: "コミュニティや勉強会に参加するのは？",
    emoji: "🌐",
    options: [
      { text: "積極的に参加。人との出会いが財産",    scores: { community: 3, leadership: 1 } },
      { text: "興味があれば参加する",               scores: { community: 2 } },
      { text: "誘われたら行く程度",                 scores: { community: 1 } },
      { text: "苦手で基本参加しない",               scores: { community: 0 } },
    ],
  },
  {
    id: 5,
    text: "誰かが落ち込んでいるとき、あなたは？",
    emoji: "🫂",
    options: [
      { text: "そっと寄り添う。解決より共感を大事に", scores: { empathy: 3, depth: 2 } },
      { text: "具体的なアドバイスをしようとする",    scores: { empathy: 1, leadership: 2 } },
      { text: "気づいてはいるが何もできない",        scores: { empathy: 1 } },
      { text: "気づかないことが多い",               scores: {} },
    ],
  },
  {
    id: 6,
    text: "10年以上続いている友人関係は？",
    emoji: "🔗",
    options: [
      { text: "複数いる。定期的に連絡も取る",        scores: { depth: 3, vulnerability: 2 } },
      { text: "1〜2人いる",                         scores: { depth: 2 } },
      { text: "疎遠になりがち",                     scores: { depth: 1 } },
      { text: "ほとんどいない",                     scores: { depth: 0 } },
    ],
  },
  {
    id: 7,
    text: "グループの中でのあなたの役割は？",
    emoji: "👥",
    options: [
      { text: "自然とまとめ役・企画役になる",        scores: { leadership: 3, community: 2 } },
      { text: "盛り上げ役・ムードメーカー",          scores: { presence: 2, community: 2 } },
      { text: "サポート役に徹する",                 scores: { empathy: 2, depth: 1 } },
      { text: "特に役割を持たないことが多い",        scores: { vulnerability: 1 } },
    ],
  },
  {
    id: 8,
    text: "自分の弱さや失敗を人に話せる？",
    emoji: "💎",
    options: [
      { text: "割と話せる。隠しても仕方ない",        scores: { vulnerability: 3, depth: 2 } },
      { text: "信頼できる人には話せる",              scores: { vulnerability: 2, depth: 1 } },
      { text: "あまり話せない。カッコ悪いと思う",    scores: { vulnerability: 1 } },
      { text: "弱みは絶対に見せない",               scores: { vulnerability: 0 } },
    ],
  },
  {
    id: 9,
    text: "AIが普及した今、人間同士のつながりについて思うことは？",
    emoji: "🤖",
    options: [
      { text: "だからこそリアルな関係が超重要だと思う", scores: { community: 3, presence: 2 } },
      { text: "便利だけど、何か大切なものが失われそう", scores: { depth: 2, empathy: 1 } },
      { text: "AIでも人間でも、どちらでもいい",      scores: {} },
      { text: "AIのほうが気楽。人間関係は疲れる",    scores: { community: -1 } },
    ],
  },
  {
    id: 10,
    text: "理想のコミュニティって？",
    emoji: "🌱",
    options: [
      { text: "少人数で深く、本音で話せる場所",      scores: { depth: 3, vulnerability: 2 } },
      { text: "多様な人が集まる刺激的な場所",        scores: { community: 3, leadership: 1 } },
      { text: "ゆるくつながれる居場所",             scores: { presence: 2, empathy: 1 } },
      { text: "今はとくに求めていない",             scores: {} },
    ],
  },
];

// ── 結果タイプ定義 ────────────────────────────────────────

export interface ResultType {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  description: string;
  aiResistance: number;   // AIに奪われにくさ 0-100
  strengths: string[];
  weakness: string;
  communityAdvice: string;
  gradient: string;       // CSS グラデーション
  accentColor: string;
  bgLight: string;
}

export const RESULT_TYPES: ResultType[] = [
  {
    id: "core",
    emoji: "🔥",
    title: "コミュニティの核",
    subtitle: "人が自然と集まってくるタイプ",
    description: "あなたは人をつなぎ、場を作る天才です。AIが効率化を進める時代に、「あなたがいるから行く」という場所を作れる人は極めて希少。リーダーシップと共感力を兼ね備えた、AI時代最強の人間力を持っています。",
    aiResistance: 95,
    strengths: ["場を作る力", "人を引きつける存在感", "コミュニティ設計力"],
    weakness: "燃え尽きやすい。自分のケアも忘れずに",
    communityAdvice: "小さくてもいいからリアルな場を主催してみて。あなたが集めた人が、次の時代の財産になる。",
    gradient: "linear-gradient(135deg, #f97316, #ef4444, #dc2626)",
    accentColor: "#f97316",
    bgLight: "#fff7ed",
  },
  {
    id: "empath",
    emoji: "🌊",
    title: "共感の達人",
    subtitle: "誰も気づかない感情を拾えるタイプ",
    description: "AIには絶対に持てない「人の痛みをリアルに感じる力」を持っています。誰かがつらいとき、あなたの存在が場の空気を変える。感情の機微を読む力は、コミュニティの潤滑油として誰よりも必要とされます。",
    aiResistance: 92,
    strengths: ["感情を読む力", "寄り添う力", "信頼関係の構築"],
    weakness: "相手に感情移入しすぎて疲弊することも",
    communityAdvice: "あなたの「聞く力」を活かせる小さなサポートグループが最高の居場所になる。",
    gradient: "linear-gradient(135deg, #06b6d4, #3b82f6, #6366f1)",
    accentColor: "#06b6d4",
    bgLight: "#ecfeff",
  },
  {
    id: "transformer",
    emoji: "🦋",
    title: "変革者型",
    subtitle: "多様性で時代を変えるタイプ",
    description: "固定概念にとらわれず、多様な人とつながれるあなたはAI時代の変革者。異なるコミュニティ間の橋渡しができ、新しい価値を生み出す触媒となれる人。縦のつながりより横の広がりに価値があります。",
    aiResistance: 88,
    strengths: ["異文化をつなぐ力", "新しい視点", "変化への適応力"],
    weakness: "広く浅くなりがち。意識的に深める関係も作って",
    communityAdvice: "異ジャンルのコミュニティを3つ以上持つこと。そこに橋をかけるあなたが唯一無二の存在になる。",
    gradient: "linear-gradient(135deg, #a855f7, #ec4899, #f43f5e)",
    accentColor: "#a855f7",
    bgLight: "#fdf4ff",
  },
  {
    id: "deep",
    emoji: "🌿",
    title: "深層つながり型",
    subtitle: "少数でも一生モノの関係を作れるタイプ",
    description: "広さより深さ。あなたが選んだ少数の人間関係は、AIには絶対に代替できない本物の絆です。弱みを見せ合える関係こそが、AI時代に人間が求める究極のコミュニティ。その構築力を持つあなたは希少です。",
    aiResistance: 90,
    strengths: ["深い信頼関係", "本音で話せる場作り", "長期的なつながり"],
    weakness: "新しい関係を作るのが苦手になることも",
    communityAdvice: "今の深いつながりを大切にしながら、年1人だけ「この人と深くなりたい」と思う人に投資してみて。",
    gradient: "linear-gradient(135deg, #22c55e, #10b981, #059669)",
    accentColor: "#22c55e",
    bgLight: "#f0fdf4",
  },
  {
    id: "sleeping",
    emoji: "🌱",
    title: "眠れる才能型",
    subtitle: "まだ開花していないコミュ力の原石",
    description: "人との関わりへの興味はあるのに、何かが邪魔してる。それは経験不足か、過去の傷か。でも「共感したい」という気持ちがある時点で、AI時代に必要な資質は持っている。あとは環境と一歩だけ。",
    aiResistance: 75,
    strengths: ["観察力", "潜在的な共感力", "誠実さ"],
    weakness: "行動に移す前に考えすぎてしまう",
    communityAdvice: "まず「入るだけでいい」低ハードルのコミュニティに参加してみて。話さなくていい、聞くだけでいい。",
    gradient: "linear-gradient(135deg, #fbbf24, #f59e0b, #d97706)",
    accentColor: "#f59e0b",
    bgLight: "#fffbeb",
  },
  {
    id: "surface",
    emoji: "⚡",
    title: "孤独予備軍",
    subtitle: "今すぐコミュニティが必要なタイプ",
    description: "効率とデジタルに最適化しすぎて、リアルなつながりが薄くなっています。AIが進化するほど、人間同士の体温が希少になる。今のあなたには、弱みを見せられる場所が最も必要です。まだ遅くはない。",
    aiResistance: 60,
    strengths: ["自立心", "効率的な思考", "デジタルリテラシー"],
    weakness: "本音を出す場所がない。孤立リスクが高い",
    communityAdvice: "今すぐリアルの場に出てみて。最初は週1回、1時間でいい。そこから全部変わり始める。",
    gradient: "linear-gradient(135deg, #64748b, #475569, #334155)",
    accentColor: "#64748b",
    bgLight: "#f8fafc",
  },
];

// ── スコア集計 → タイプ判定 ──────────────────────────────

export function calcResult(answers: number[][]): ResultType {
  // answers[i] = [optionIndex] for question i
  const totals: Record<Dimension, number> = {
    empathy: 0, presence: 0, community: 0,
    depth: 0, leadership: 0, vulnerability: 0,
  };

  QUESTIONS.forEach((q, qi) => {
    const optIdx = answers[qi]?.[0] ?? 0;
    const opt = q.options[optIdx];
    (Object.entries(opt.scores) as [Dimension, number][]).forEach(([dim, val]) => {
      totals[dim] = (totals[dim] ?? 0) + val;
    });
  });

  // タイプ判定ロジック
  const e = totals.empathy;
  const p = totals.presence;
  const c = totals.community;
  const d = totals.depth;
  const l = totals.leadership;
  const v = totals.vulnerability;
  const total = e + p + c + d + l + v;

  // 各タイプのスコア
  const typeScores: Record<string, number> = {
    core:        l * 2 + c * 1.5 + p,
    empath:      e * 2 + d * 1.5 + v,
    transformer: c * 2 + p * 1.5 + l,
    deep:        d * 2 + v * 2 + e,
    sleeping:    Math.max(0, 30 - total) * 2 + e,
    surface:     Math.max(0, 15 - c) * 2 + Math.max(0, 10 - d),
  };

  const bestId = Object.entries(typeScores).reduce((a, b) => b[1] > a[1] ? b : a)[0];
  return RESULT_TYPES.find((r) => r.id === bestId) ?? RESULT_TYPES[4];
}
