import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const font = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: { default: "Vindex Exam Analyzer", template: "%s | Vindex Exam Analyzer" },
  description: "CBE exam analysis, mark entry, reporting, and parent access.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${font.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
