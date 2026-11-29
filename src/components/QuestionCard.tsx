"use client";
import { useState } from "react";
import { Meta, Q, paperLabel, subtopicName } from "@/lib/data";
import { useStore } from "@/lib/store";
import { useTopic } from "./TopicDrawer";

const FMT: Record<string, string> = {
  direct: "Direct", statement_based: "Statement-based", match_the_following: "Match the following",
  chronological_order: "Chronological", assertion_reason: "Assertion-Reason", fill_in_the_blank: "Fill in the blank", odd_one_out: "Odd one out",
};

export function QuestionCard({ q, meta, index, byId, practice = false, onAnswered }: {
  q: Q; meta: Meta | null; index?: number; byId?: Map<string, Q>; practice?: boolean; onAnswered?: (ok: boolean, chosen: string) => void;
}) {
  const { p, toggleBookmark, recordAttempt, setNote } = useStore();
  const { open } = useTopic();
  const [chosen, setChosen] = useState<string | null>(null);
  const [reveal, setReveal] = useState(!practice);
  const [showNote, setShowNote] = useState(false);
  const bm = p.bookmarks.includes(q.id);
  const attempts = p.attempts[q.id] || [];
  const stKey = `${q.s}/${q.t}/${q.st}`;

  function choose(k: string) {
    if (chosen) return;
    setChosen(k);
    setReveal(true);
    const ok = q.a.includes(k);
    recordAttempt(q.id, k, ok);
    onAnswered?.(ok, k);
  }

  return (
    <article className="card">
      <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs">
        {index !== undefined && <span className="font-semibold text-slate-400">#{index + 1}</span>}
        {q.fl.includes("ai_generated") && <span className="chip bg-fuchsia-600 text-white">AI-generated practice question · not a PYQ</span>}
        {q.p.map((pid) => <span key={pid} className="chip bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">{paperLabel(pid, meta?.papers)}</span>)}
        <button className="chip bg-slate-100 hover:bg-slate-200 dark:bg-slate-800" onClick={() => open(stKey)}>{subtopicName(meta, stKey)}</button>
        <span className="chip bg-slate-100 dark:bg-slate-800">{FMT[q.f] || q.f}</span>
        <span className="chip bg-slate-100 dark:bg-slate-800" title="Rule-based estimate, not empirical">{q.d} (est.)</span>
        {q.b ? <span className="chip bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300">Bihar</span> : null}
        {q.c ? <span className="chip bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-950 dark:text-fuchsia-300">Current-linked</span> : <span className="chip bg-slate-100 dark:bg-slate-800">Static</span>}
        {q.er && <span className="chip bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">Exact repeat</span>}
        {q.cg && !q.er && <span className="chip bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">Concept repeat</span>}
        {q.as !== "source_book_key" && q.as !== "ai_generated" && <span className="chip bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" title={q.fl.join(", ")}>Answer needs review</span>}
        <span className="ml-auto flex gap-1">
          <button className="btn !px-2 !py-0.5" onClick={() => toggleBookmark(q.id)} title="Bookmark">{bm ? "★" : "☆"}</button>
          <button className="btn !px-2 !py-0.5" onClick={() => setShowNote((s) => !s)} title="Personal note">✎</button>
        </span>
      </div>
      <p className="whitespace-pre-line font-medium leading-relaxed">{q.q}</p>
      <ol className="mt-2 grid gap-1">
        {Object.entries(q.o).map(([k, v]) => {
          const correct = q.a.includes(k);
          const picked = chosen === k;
          const cls = reveal && correct ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40" : picked && !correct ? "border-rose-400 bg-rose-50 dark:bg-rose-950/40" : "border-slate-200 dark:border-slate-700";
          return (
            <li key={k}>
              <button disabled={!practice || !!chosen} onClick={() => choose(k)} className={`w-full rounded-lg border px-3 py-1.5 text-left text-sm ${cls} ${practice && !chosen ? "hover:border-brand-400" : ""}`}>
                <span className="mr-2 font-semibold">({k})</span>{v}
              </button>
            </li>
          );
        })}
      </ol>
      {practice && !reveal && <button className="btn mt-2" onClick={() => setReveal(true)}>Show answer</button>}
      {reveal && (
        <div className="mt-3 space-y-2 text-sm">
          <div><span className="font-semibold text-emerald-700 dark:text-emerald-400">Answer: ({q.a.join(", ") || "*"}) {q.at}</span>
            <span className="ml-2 text-xs text-slate-500">— {q.as === "ai_generated" ? "AI-generated answer" : "publisher's key"}{q.as !== "source_book_key" && q.as !== "ai_generated" ? "; flagged: " + q.fl.filter((f) => !["cross_listed_duplicate"].includes(f)).join(", ") : ""}</span></div>
          {q.e && <details open={!practice}><summary className="cursor-pointer text-slate-500">Explanation (source book)</summary><p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">{q.e}</p></details>}
          {q.k.length > 0 && <div className="text-xs text-slate-500">Concepts: {q.k.join(" · ")}</div>}
          {q.sim.length > 0 && byId && (
            <div className="text-xs">
              <div className="font-medium text-slate-500">Similar PYQs:</div>
              <ul className="ml-4 list-disc">
                {q.sim.map((id) => byId.get(id)).filter(Boolean).map((s) => (
                  <li key={s!.id}>{s!.q.slice(0, 120)} <span className="text-slate-400">({s!.p.map((x) => paperLabel(x, meta?.papers)).join(", ")}) → {s!.at}</span></li>
                ))}
              </ul>
            </div>
          )}
          <div className="text-[11px] text-slate-400">Source: PDF p.{q.src[0]} (printed {q.src[1] ?? "?"}), {q.src[2]}{q.src[3] ? " › " + q.src[3] : ""} · ID {q.id}{attempts.length ? ` · your attempts: ${attempts.filter((a) => a.ok).length}/${attempts.length} correct` : ""}</div>
        </div>
      )}
      {showNote && (
        <textarea className="input mt-2 w-full" rows={2} placeholder="Your note on this question…" value={p.notes[q.id] || ""} onChange={(e) => setNote(q.id, e.target.value)} />
      )}
    </article>
  );
}
