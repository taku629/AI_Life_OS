import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "転職ビビり損計算機 — 転職しない1年間でいくら損しているか",
  description: "現在年収・転職後想定年収・ビビってる年数を入力するだけ。機会損失・生涯損失・ビビり係数をリアルタイム計算。",
  openGraph: {
    title: "転職ビビり損計算機",
    description: "転職しない1年間でいくら損しているか、正直に計算します",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
