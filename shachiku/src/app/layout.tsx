import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "社畜度計算機 — あなたの社畜レベルを、正直に診断します",
  description:
    "残業時間・有給消化率・休日連絡を入れるだけ。社畜スコア・精神的HP・実質時給・廃人化までの年数を即計算。",
  openGraph: {
    title: "社畜度計算機",
    description: "あなたの社畜レベルを、正直に診断します",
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
