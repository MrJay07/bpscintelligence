"use client";
import React from "react";

export function Card({ title, subtitle, children, right, className = "" }: { title?: React.ReactNode; subtitle?: React.ReactNode; children?: React.ReactNode; right?: React.ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || right) && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="h2">{title}</h2>}
            {subtitle && <p className="muted mt-0.5">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, desc, right }: { title: string; desc?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="h1">{title}</h1>
        {desc && <p className="muted mt-1 max-w-3xl">{desc}</p>}
      </div>
      {right}
    </div>
  );
}

export function Stat({ label, value, hint, tone = "default" }: { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: "default" | "brand" | "warn" | "good" }) {
  const t = { default: "", brand: "text-brand-600 dark:text-brand-400", warn: "text-amber-600", good: "text-emerald-600" }[tone];
  return (
    <div className="card !p-3">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-semibold ${t}`}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

const CAT: Record<string, string> = {
  "Very High": "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
  High: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  Moderate: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  Low: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};
export const CategoryBadge = ({ c }: { c: string }) => <span className={`chip ${CAT[c] || CAT.Low}`}>{c}</span>;

const CONF: Record<string, string> = {
  High: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  Medium: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
  Low: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};
export const ConfidenceBadge = ({ c }: { c: string }) => <span className={`chip ${CONF[c] || CONF.Low}`}>{c} conf.</span>;

const TIER: Record<number, [string, string]> = {
  1: ["Tier 1 · Non-negotiable", "bg-rose-600 text-white"],
  2: ["Tier 2 · High priority", "bg-orange-500 text-white"],
  3: ["Tier 3 · Additional", "bg-slate-500 text-white"],
  4: ["Tier 4 · Current affairs", "bg-fuchsia-600 text-white"],
};
export const TierBadge = ({ t }: { t?: number }) => (t ? <span className={`chip ${TIER[t][1]}`}>{TIER[t][0]}</span> : null);

export function ProbBar({ p }: { p: number }) {
  const w = Math.max(2, Math.round(p * 100));
  const color = p >= 0.85 ? "bg-rose-500" : p >= 0.65 ? "bg-orange-500" : p >= 0.4 ? "bg-amber-400" : "bg-slate-400";
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className={`h-full ${color}`} style={{ width: `${w}%` }} /></div>
      <span className="tabular-nums text-xs">{(p * 100).toFixed(0)}%</span>
    </div>
  );
}

export function Loading({ what = "data" }: { what?: string }) {
  return <div className="card animate-pulse text-sm text-slate-500">Loading {what}…</div>;
}

export function ErrorBox({ error }: { error: string }) {
  return <div className="card border-rose-300 text-sm text-rose-600">Could not load data: {error}. Run <code>python -I pipeline/run_all.py</code> first.</div>;
}

export function Select({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label?: string }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      {label && <span className="text-slate-500">{label}</span>}
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export function Note({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "warn" | "ai" }) {
  const c = {
    info: "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200",
    warn: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200",
    ai: "border-fuchsia-200 bg-fuchsia-50 text-fuchsia-800 dark:border-fuchsia-900 dark:bg-fuchsia-950/40 dark:text-fuchsia-200",
  }[tone];
  return <div className={`rounded-lg border px-3 py-2 text-sm ${c}`}>{children}</div>;
}

export function Trend({ v }: { v: string }) {
  const m: Record<string, string> = { rising: "▲ rising", falling: "▼ falling", stable: "● stable" };
  const c = v === "rising" ? "text-emerald-600" : v === "falling" ? "text-rose-600" : "text-slate-500";
  return <span className={`text-xs font-medium ${c}`}>{m[v] || v}</span>;
}

/** Simple heat-map grid (rows x columns of numbers). */
export function Heatmap({ rows, cols, values, max, onRow, fmt = (v: number) => (v ? String(v) : "") }: {
  rows: { key: string; label: string }[]; cols: string[]; values: number[][]; max?: number; onRow?: (k: string) => void; fmt?: (v: number) => string;
}) {
  const mx = max ?? Math.max(1, ...values.flat());
  return (
    <div className="overflow-x-auto">
      <table className="text-[11px]">
        <thead>
          <tr>
            <th className="sticky left-0 bg-white px-2 text-left dark:bg-slate-900" />
            {cols.map((c) => <th key={c} className="px-0.5 py-1 font-medium text-slate-500 [writing-mode:vertical-rl] rotate-180">{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.key}>
              <td className={`sticky left-0 max-w-[220px] truncate bg-white pr-2 dark:bg-slate-900 ${onRow ? "cursor-pointer hover:text-brand-600" : ""}`} title={r.label} onClick={() => onRow?.(r.key)}>{r.label}</td>
              {values[i].map((v, j) => {
                const a = v / mx;
                return (
                  <td key={j} title={`${r.label} · ${cols[j]}: ${v}`} className="h-6 min-w-[24px] text-center tabular-nums"
                    style={{ background: v ? `rgba(59,111,224,${0.12 + 0.88 * a})` : undefined, color: a > 0.55 ? "white" : undefined }}>
                    {fmt(v)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Explain({ items }: { items: [string, string][] }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-brand-600">What do these metrics mean?</summary>
      <dl className="mt-2 grid gap-1">
        {items.map(([k, v]) => (<div key={k}><dt className="inline font-medium">{k}: </dt><dd className="inline text-slate-600 dark:text-slate-400">{v}</dd></div>))}
      </dl>
    </details>
  );
}
