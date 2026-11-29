import type { Metadata } from "next";
import "./globals.css";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = {
  title: "BPSC Prelims Intelligence",
  description: "PYQ analytics, syllabus mapping and backtested question-trend predictions for the BPSC Preliminary Examination.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
