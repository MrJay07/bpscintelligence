"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { StoreProvider } from "@/lib/store";
import { TopicDrawerProvider } from "./TopicDrawer";

export const NAV: [string, string, string][] = [
  ["/", "Overview Dashboard", "◎"],
  ["/syllabus/", "Complete Prelims Syllabus", "☰"],
  ["/subjects/", "Subject-wise Analysis", "▤"],
  ["/topics/", "Topic-wise Analysis", "▦"],
  ["/pyq/", "Historical PYQ Explorer", "⌕"],
  ["/repetition/", "Question Repetition", "↻"],
  ["/trends/", "Examination Trends", "↗"],
  ["/predictions/", "Future Predictions", "◆"],
  ["/weightage/", "Expected Weightage", "⚖"],
  ["/must-study/", "Must-Study Concepts", "★"],
  ["/bihar/", "Bihar Special", "◈"],
  ["/current-affairs/", "Current Affairs Intelligence", "✦"],
  ["/practice/", "Practice Tests", "✎"],
  ["/revision/", "Revision Notes", "❏"],
  ["/progress/", "My Preparation Progress", "✓"],
  ["/methodology/", "Methodology & Data Quality", "ⓘ"],
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const saved = (() => { try { return localStorage.getItem("bpsc-theme"); } catch { return null; } })();
    const d = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    setDark(d);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try { localStorage.setItem("bpsc-theme", dark ? "dark" : "light"); } catch { /* ignore */ }
  }, [dark]);
  useEffect(() => setMenu(false), [path]);

  return (
    <StoreProvider>
      <TopicDrawerProvider>
        <div className="flex min-h-screen">
          <aside className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 overflow-y-auto border-r border-slate-200 bg-white p-3 transition-transform dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${menu ? "translate-x-0" : "-translate-x-full"}`}>
            <div className="mb-4 px-2">
              <div className="text-xs font-semibold uppercase tracking-widest text-brand-600">BPSC Prelims</div>
              <div className="text-sm font-semibold leading-tight">Intelligence & Prediction Platform</div>
            </div>
            <nav className="space-y-0.5">
              {NAV.map(([href, label, icon]) => {
                const active = href === "/" ? path === "/" : path?.startsWith(href.replace(/\/$/, ""));
                return (
                  <Link key={href} href={href} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${active ? "bg-brand-50 font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-200" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}>
                    <span className="w-4 text-center opacity-70">{icon}</span>{label}
                  </Link>
                );
              })}
            </nav>
            <p className="mt-6 px-2 text-[11px] leading-snug text-slate-400">Built from 27 BPSC Prelims papers (1992–2025). Probabilities are model estimates, never guarantees.</p>
          </aside>
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/80 px-4 py-2 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
              <button className="btn lg:hidden" onClick={() => setMenu((m) => !m)}>☰ Menu</button>
              <div className="hidden text-sm text-slate-500 lg:block">Evidence-based preparation for the BPSC Combined Competitive (Preliminary) Examination</div>
              <button className="btn" onClick={() => setDark((d) => !d)}>{dark ? "☀ Light" : "☾ Dark"}</button>
            </header>
            <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-6">{children}</main>
          </div>
        </div>
      </TopicDrawerProvider>
    </StoreProvider>
  );
}
