import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SNS廃時間コンバーター — そのスクロール時間で何が手に入るか",
  description:
    "TikTok・Instagram・X・YouTubeの使用時間を入力するだけ。TOEIC・Python・簿記など、習得できるスキルをリアルタイムで計算。",
  openGraph: {
    title: "SNS廃時間コンバーター",
    description: "そのスクロール時間を学習に変えたら、何が手に入るか",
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
