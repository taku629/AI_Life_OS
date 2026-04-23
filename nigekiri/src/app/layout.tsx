import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "逃げ切り計算機 — 何歳で会社を辞められるか、正直に計算します",
  description:
    "年齢・年収・支出・貯金を入れるだけ。FIRE 理論に基づいて「逃げ切り年齢」を即計算。シナリオ比較・もしも計算機付き。",
  openGraph: {
    title: "逃げ切り計算機",
    description: "何歳で会社を辞められるか、正直に計算します",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
