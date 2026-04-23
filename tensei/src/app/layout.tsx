import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "転生AI — あなたの異世界転生先、AIが決めます",
  description: "職業・得意技・弱点を入力するだけ。AIがあなたの異世界転生先とチートスキルを生成します。",
  openGraph: {
    title: "転生AI — あなたの異世界転生先",
    description: "職業・得意技・弱点を入力するだけ。AIがあなたの異世界転生先とチートスキルを生成。",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" className="h-full">
      <body className="min-h-full star-bg">
        {children}
      </body>
    </html>
  );
}
