"use client";
import { useMemo, useState } from "react";
import { useCore } from "@/lib/core";
import { download, useNotesAI, useRevision } from "@/lib/data";
import { dueDate, useStore } from "@/lib/store";
import { Card, ErrorBox, Loading, Note, PageHeader, Select, TierBadge } from "@/components/ui";
import { useTopic } from "@/components/TopicDrawer";

export default function Revision() {
  const { core, error } = useCore();
  const { data: rev } = useRevision();
  const { data: ai } = useNotesAI();
  const store = useStore();
  const { open } = useTopic();
  const [sid, setSid] = useState("HIS_BIH");
  const [key, setKey] = useState<string | null>(null);
  const subs = useMemo(() => core ? core.pr.nodes.filter((n) => n.level === "subtopic" && n.key.startsWith(sid + "/") && n.historical_questions > 0).sort((a, b) => (b.study_priority_index ?? 0) - (a.study_priority_index ?? 0)) : [], [core, sid]);
  if (error) return <ErrorBox error={error} />;
  if (!core || !rev) return <Loading what="revision notes" />;
  const k = key && key.startsWith(sid + "/") ? key : subs[0]?.key;
  const r = k ? rev[k] : undefined;
  const note = k ? ai?.notes[k] : undefined;
  const name = (x: string) => core.pnode("subtopic", x)?.name ?? x;

  function md(x: string) {
    const rr = rev?.[x]; const nn = ai?.notes[x];
    const L = [`## ${name(x)}`, ""];
    if (nn) { L.push("**AI study note (verify before relying):** " + nn.explain, "", ...nn.facts.map((f) => `- ${f}`), "", "**Traps:**", ...nn.traps.map((t) => `- ${t}`), "", "**Quick revision:** " + nn.revision.join(" | "), ""); }
    if (rr) { L.push("**Facts tested in PYQs (publisher's key):**", ...rr.facts.map((f) => `- ${f.q} → **${f.a}** (${core!.pshort(f.paper)})`), ""); if (rr.traps.length) L.push("**Confusable options:**", ...rr.traps.map((t) => `- "${t.distractor}" (wrong in: ${t.in_question.slice(0, 80)}…) is the answer to: ${t.but_answer_of.slice(0, 80)}…`), ""); }
    if (store.p.notes[x]) L.push("**My notes:** " + store.p.notes[x], "");
    return L.join("\n");
  }
  const due = Object.entries(store.p.revision).filter(([, v]) => dueDate(v) <= Date.now());
  return (
    <div className="space-y-5">
      <PageHeader title="Revision Notes" desc="Short, high-value notes for last-minute revision. Each subtopic has (1) facts BPSC actually tested, taken directly from PYQs; (2) confusable options, where one PYQ's distractor is another PYQ's answer; and (3) AI-written concept notes for top-priority topics, clearly labelled."
        right={<div className="flex gap-2"><Select value={sid} onChange={(v) => { setSid(v); setKey(null); }} options={core.meta.taxonomy.map((s) => ({ value: s.id, label: s.name }))} />
          <button className="btn" onClick={() => download(`revision-${sid}.md`, `# Revision notes: ${core.meta.taxonomy.find((s) => s.id === sid)?.name}\n\n` + subs.map((s) => md(s.key)).join("\n"))}>⬇ Subject notes</button></div>} />
      {due.length > 0 && <Note>Revision due today: {due.map(([x]) => name(x)).join(", ")}</Note>}
      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <Card title="Subtopics (by priority)">
          <ul className="max-h-[70vh] space-y-1 overflow-y-auto text-sm">
            {subs.map((s) => (
              <li key={s.key}><button onClick={() => setKey(s.key)} className={`w-full rounded-md px-2 py-1 text-left ${s.key === k ? "bg-brand-50 font-semibold dark:bg-brand-900/40" : "hover:bg-slate-100 dark:hover:bg-slate-800"}`}>
                {s.name} <span className="text-xs text-slate-400">({s.historical_questions})</span>{ai?.notes[s.key] && <span className="ml-1 text-fuchsia-600">●</span>}
                {store.p.revision[s.key] && <span className="ml-1 text-xs text-emerald-600">✓</span>}
              </button></li>
            ))}
          </ul>
        </Card>
        {k && (
          <div className="space-y-4">
            <Card title={name(k)}>
              <div className="mb-3 flex flex-wrap items-center gap-2"><TierBadge t={core.pnode("subtopic", k)?.tier} /><button className="btn" onClick={() => open(k)}>Topic page</button><button className="btn" onClick={() => store.markRevised(k)}>✓ Revised</button><button className="btn" onClick={() => download(`revision-${k.replace(/\//g, "-")}.md`, md(k))}>⬇ Download</button></div>
              {store.p.revision[k] && <p className="muted mb-2">Last revised {new Date(store.p.revision[k].last).toLocaleDateString()} · next due {new Date(dueDate(store.p.revision[k])).toLocaleDateString()} (spaced: 1, 3, 7, 14, 30, 60 days)</p>}
              {note && (
                <div className="mb-4 space-y-2">
                  <Note tone="ai">{ai?._label}</Note>
                  <p className="text-sm">{note.explain}</p>
                  <ul className="ml-5 list-disc text-sm">{note.facts.map((f, i) => <li key={i}>{f}</li>)}</ul>
                  <div className="text-sm"><b>Exam traps:</b><ul className="ml-5 list-disc">{note.traps.map((f, i) => <li key={i}>{f}</li>)}</ul></div>
                  <div className="text-sm"><b>Bihar connection:</b> {note.bihar}</div>
                  <div className="rounded-lg bg-slate-100 p-2 text-sm dark:bg-slate-800"><b>60-second revision:</b> {note.revision.join(" | ")}</div>
                </div>
              )}
              {r ? (
                <div className="space-y-3 text-sm">
                  <div><b>Facts tested by BPSC</b> <span className="text-xs text-slate-500">(publisher's answer key · most recent first)</span>
                    <ul className="ml-5 mt-1 list-disc space-y-0.5">{r.facts.map((f) => <li key={f.id}>{f.q} <b className="text-emerald-700 dark:text-emerald-400">→ {f.a}</b> <span className="text-xs text-slate-400">({core.pshort(f.paper)})</span></li>)}</ul></div>
                  {r.traps.length > 0 && <div><b>Confusable options</b><ul className="ml-5 mt-1 list-disc">{r.traps.map((t, i) => <li key={i}>“{t.distractor}”: wrong answer to <i>{t.in_question.slice(0, 90)}…</i>, but the right answer to <i>{t.but_answer_of.slice(0, 90)}…</i></li>)}</ul></div>}
                </div>
              ) : <p className="muted">No PYQ facts for this subtopic yet.</p>}
              <textarea className="input mt-3 w-full" rows={3} placeholder="My revision notes…" value={store.p.notes[k] || ""} onChange={(e) => store.setNote(k, e.target.value)} />
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
