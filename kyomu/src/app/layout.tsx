import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "虚無時間計算機 — 1日に本当の自分の時間は何分あるか",
  description:
    "睡眠・通勤・労働・家事・SNSを入力するだけ。自由時間・残り人生の時間・生産性アドバイスを即計算。",
  openGraph: {
    title: "虚無時間計算機",
    description: "1日に本当の自分の時間は何分あるか",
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
