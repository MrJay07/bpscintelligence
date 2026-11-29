"use client";
import { createContext, useContext, useMemo, useState } from "react";
import { paperLabel, paperShort, subtopicName, useAnalytics, useMeta, useNotesAI, usePredictions, useQuestions, useRevision } from "@/lib/data";
import { Status, dueDate, useStore } from "@/lib/store";
import { CategoryBadge, ConfidenceBadge, Note, ProbBar, TierBadge, Trend } from "./ui";
import { VBar } from "./charts";
import { QuestionCard } from "./QuestionCard";

const Ctx = createContext<{ open: (k: string) => void }>({ open: () => {} });
export const useTopic = () => useContext(Ctx);

export function TopicDrawerProvider({ children }: { children: React.ReactNode }) {
  const [key, setKey] = useState<string | null>(null);
  return (
    <Ctx.Provider value={{ open: setKey }}>
      {children}
      {key && <Drawer k={key} onClose={() => setKey(null)} />}
    </Ctx.Provider>
  );
}

function Drawer({ k, onClose }: { k: string; onClose: () => void }) {
  const { data: meta } = useMeta();
  const { data: an } = useAnalytics();
  const { data: pr } = usePredictions();
  const { data: qs } = useQuestions();
  const { data: rev } = useRevision();
  const { data: ai } = useNotesAI();
  const store = useStore();
  const [showAll, setShowAll] = useState(false);
  const level = k.split("/").length === 3 ? "subtopic" : k.split("/").length === 2 ? "topic" : "subject";
  const node = an?.nodes.find((n) => n.level === level && n.key === k);
  const pn = pr?.nodes.find((n) => n.level === level && n.key === k);
  const parts = k.split("/");
  const list = useMemo(() => (qs || []).filter((q) => q.s === parts[0] && (!parts[1] || q.t === parts[1]) && (!parts[2] || q.st === parts[2]))
    .sort((a, b) => (meta?.papers.findIndex((p) => p.paper_id === b.p[0]) ?? 0) - (meta?.papers.findIndex((p) => p.paper_id === a.p[0]) ?? 0)), [qs, k, meta]);
  const byId = useMemo(() => new Map((qs || []).map((q) => [q.id, q])), [qs]);
  const note = ai?.notes[k];
  const r = rev?.[k];
  const status = store.p.topicStatus[k] || "not_started";
  const revState = store.p.revision[k];
  const chart = node ? node.by_paper.map((v, i) => ({ name: paperShort(an!.papers[i].paper_id, meta?.papers), questions: v })) : [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <aside className="h-full w-full max-w-3xl overflow-y-auto bg-white p-5 shadow-xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">{level} · {k}</div>
            <h2 className="text-xl font-semibold">{subtopicName(meta, k)}</h2>
          </div>
          <button className="btn" onClick={onClose}>✕ Close</button>
        </div>
        {node && pn && (
          <div className="mb-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <div className="card !p-2"><div className="muted">Historical Qs</div><div className="text-lg font-semibold">{node.total}</div><div className="text-xs text-slate-500">{node.share.toFixed(2)}% of all</div></div>
            <div className="card !p-2"><div className="muted">Appearance rate</div><div className="text-lg font-semibold">{node.appearance_rate}%</div><div className="text-xs text-slate-500">{node.papers_appeared}/{an!.n_papers} papers</div></div>
            <div className="card !p-2"><div className="muted">Next-paper probability</div><ProbBar p={pn.probability} /><div className="mt-1 flex flex-wrap gap-1"><CategoryBadge c={pn.category} /><ConfidenceBadge c={pn.confidence} /></div></div>
            <div className="card !p-2"><div className="muted">Expected Qs</div><div className="text-lg font-semibold">{pn.expected_count.toFixed(1)}</div><div className="text-xs text-slate-500">80% range {pn.range_80[0]}–{pn.range_80[1]}</div></div>
            <div className="card !p-2"><div className="muted">Last 3 / 5 / 10</div><div className="font-semibold">{node.last3} / {node.last5} / {node.last10}</div></div>
            <div className="card !p-2"><div className="muted">Last asked</div><div className="font-semibold">{node.last_paper ? paperLabel(node.last_paper, meta?.papers) : "never"}</div><div className="text-xs text-slate-500">{node.papers_since_last ?? "-"} papers ago</div></div>
            <div className="card !p-2"><div className="muted">Trend</div><div>long <Trend v={node.long_term} /></div><div>recent <Trend v={node.recent} /></div></div>
            <div className="card !p-2"><div className="muted">Repeats</div><div className="text-xs">exact {node.exact_repeat_questions} · concept {node.concept_repeat_questions}</div>{pn.tier && <div className="mt-1"><TierBadge t={pn.tier} /></div>}</div>
          </div>
        )}
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-500">My status:</span>
          {(["not_started", "in_progress", "completed"] as Status[]).map((s) => (
            <button key={s} className={status === s ? "btn-primary" : "btn"} onClick={() => store.setStatus(k, s)}>{s.replace("_", " ")}</button>
          ))}
          <button className="btn" onClick={() => store.toggleTopicBookmark(k)}>{store.p.topicBookmarks.includes(k) ? "★ Bookmarked" : "☆ Bookmark topic"}</button>
          <button className="btn" onClick={() => store.markRevised(k)}>✓ Mark revised</button>
          {revState && <span className="text-xs text-slate-500">next revision due {new Date(dueDate(revState)).toLocaleDateString()}</span>}
        </div>
        {chart.length > 0 && (
          <div className="card mb-4"><div className="mb-1 text-sm font-medium">Questions per paper</div><VBar data={chart} bars={[{ key: "questions", color: "#3b6fe0" }]} height={180} /></div>
        )}
        {note && (
          <div className="card mb-4 space-y-2">
            <Note tone="ai">AI-written study note. Not from BPSC or the source book; verify before relying on it.</Note>
            <h3 className="font-semibold">{note.title}</h3>
            <p className="text-sm">{note.explain}</p>
            <div><div className="text-sm font-medium">Important facts</div><ul className="ml-5 list-disc text-sm">{note.facts.map((f, i) => <li key={i}>{f}</li>)}</ul></div>
            <div><div className="text-sm font-medium">Examination traps</div><ul className="ml-5 list-disc text-sm">{note.traps.map((f, i) => <li key={i}>{f}</li>)}</ul></div>
            <div className="text-sm"><span className="font-medium">Bihar connection: </span>{note.bihar}</div>
            <div className="text-sm"><span className="font-medium">Expected question areas: </span>{note.expect.join(" · ")}</div>
            <div className="text-sm"><span className="font-medium">Quick revision: </span>{note.revision.join(" | ")}</div>
          </div>
        )}
        {r && (
          <div className="card mb-4 space-y-2 text-sm">
            <div className="font-semibold">What BPSC has tested here (derived from PYQs)</div>
            {r.top_answers.length > 0 && <div><span className="font-medium">Most-asked answers: </span>{r.top_answers.slice(0, 10).map(([a, n]) => `${a} (${n})`).join(" · ")}</div>}
            {r.traps.length > 0 && (
              <div><div className="font-medium">Traps: options that were wrong in one PYQ but right in another</div>
                <ul className="ml-5 list-disc">{r.traps.slice(0, 6).map((t, i) => <li key={i}>“{t.distractor}” was a distractor in <i>{t.in_question.slice(0, 80)}…</i> (answer: {t.correct_there}), but is the answer to <i>{t.but_answer_of.slice(0, 80)}…</i></li>)}</ul></div>
            )}
          </div>
        )}
        <textarea className="input mb-4 w-full" rows={3} placeholder="My notes for this topic…" value={store.p.notes[k] || ""} onChange={(e) => store.setNote(k, e.target.value)} />
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-semibold">All PYQs ({list.length})</h3>
          {list.length > 8 && <button className="btn" onClick={() => setShowAll((s) => !s)}>{showAll ? "Show fewer" : "Show all"}</button>}
        </div>
        <div className="space-y-3">{(showAll ? list : list.slice(0, 8)).map((q) => <QuestionCard key={q.id} q={q} meta={meta} byId={byId} />)}</div>
      </aside>
    </div>
  );
}
