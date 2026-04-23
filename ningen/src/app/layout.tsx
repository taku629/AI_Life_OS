import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AIに奪われない人間力診断 — あなたのコミュニティタイプは？",
  description: "10問の質問に答えるだけ。AI時代に必要なあなたの人間力タイプと、必要なコミュニティのあり方を診断します。",
  openGraph: {
    title: "AIに奪われない人間力診断",
    description: "あなたのコミュニティタイプを診断します",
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
