export interface Inputs {
  age: number;         // 歳
  income: number;      // 手取り月収 万円
  expense: number;     // 月支出 万円
  savings: number;     // 現在の貯金 万円
  side: number;        // 副業収入 万円/月
  returnRate: number;  // 想定利回り %/年
  retireRatio: number; // 老後生活費 現在比 %
}

export interface Point {
  age: number;
  amount: number; // 万円
}

export type Status = "amazing" | "good" | "tough" | "impossible";

export interface Result {
  escapeAge: number | null;
  target: number;        // 万円（FIRE 目標額）
  monthlySavings: number; // 万円/月（手取り−支出+副業）
  progress: number;      // % 現在の達成率
  years: number | null;  // 逃げ切りまでの年数
  projection: Point[];
  status: Status;
  coastFIREAge: number | null; // 投資だけで到達できる年齢
}

/** 複利込みの月次シミュレーション（最大100歳まで） */
export function calculate(inp: Inputs): Result {
  const monthly = inp.income - inp.expense + inp.side;
  const annualRetire = inp.expense * (inp.retireRatio / 100) * 12;
  const target = Math.round(annualRetire * 25); // 4% ルール
  const monthlyRate = inp.returnRate / 100 / 12;

  let amount = inp.savings;
  const projection: Point[] = [{ age: inp.age, amount: Math.round(amount) }];
  let escapeAge: number | null = null;

  // Coast FIRE: 追加積立なしで利回りだけで target に到達する年齢
  let coastAmount = inp.savings;
  let coastFIREAge: number | null = null;

  for (let y = 1; y <= 100 - inp.age; y++) {
    for (let m = 0; m < 12; m++) {
      amount = amount * (1 + monthlyRate) + monthly;
      coastAmount = coastAmount * (1 + monthlyRate); // 積立なし
    }
    const age = inp.age + y;
    const rounded = Math.round(Math.max(0, amount));
    projection.push({ age, amount: rounded });

    if (!escapeAge && amount >= target) escapeAge = age;
    if (!coastFIREAge && coastAmount >= target) coastFIREAge = age;
    if (age >= 100) break;
  }

  const status: Status =
    !escapeAge ? "impossible" :
    escapeAge < 45 ? "amazing" :
    escapeAge < 65 ? "good" : "tough";

  return {
    escapeAge,
    target,
    monthlySavings: monthly,
    progress: target > 0 ? Math.min(100, Math.round((inp.savings / target) * 100)) : 0,
    years: escapeAge ? escapeAge - inp.age : null,
    projection,
    status,
    coastFIREAge,
  };
}

export function fmt(n: number): string {
  if (n >= 100_000_000) return `${(n / 100_000_000).toFixed(1)}億`;
  if (n >= 10_000) return `${(n / 10_000).toFixed(1)}億`;
  return `${n.toLocaleString()}万`;
}

export function fmtMan(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(1)}億円`;
  return `${n.toLocaleString()}万円`;
}
