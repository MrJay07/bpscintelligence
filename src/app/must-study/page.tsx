"use client";
import { useMemo, useState } from "react";
import { useCore, reason } from "@/lib/core";
import { useNotesAI, useRevision } from "@/lib/data";
import { useStore } from "@/lib/store";
import { CategoryBadge, ConfidenceBadge, ErrorBox, Loading, Note, PageHeader, ProbBar, Select, TierBadge } from "@/components/ui";
import { useTopic } from "@/components/TopicDrawer";

const TIER_DESC: Record<number, string> = {
  1: "Non-negotiable: P(≥1 question) ≥ 85% or at least 2 questions expected. Highly repeated, core syllabus.",
  2: "High priority: P between 60% and 85%. Tested regularly, with important subtopics.",
  3: "Additional preparation: tested less often but still part of the syllabus. Never skip these entirely.",
  4: "Enrichment & current affairs: recent developments, schemes, awards, sports, S&T and Bihar developments.",
};

export default function MustStudy() {
  const { core, error } = useCore();
  const { data: rev } = useRevision();
  const { data: ai } = useNotesAI();
  const { open } = useTopic();
  const { p, setStatus } = useStore();
  const [sid, setSid] = useState("all");
  const tiers = useMemo(() => {
    if (!core) return null;
    const subs = core.pr.nodes.filter((n) => n.level === "subtopic" && (sid === "all" || n.key.startsWith(sid + "/")) && n.historical_questions > 0)
      .sort((a, b) => (b.study_priority_index ?? 0) - (a.study_priority_index ?? 0));
    return [1, 2, 3, 4].map((t) => ({ t, items: subs.filter((n) => n.tier === t) }));
  }, [core, sid]);
  if (error) return <ErrorBox error={error} />;
  if (!core || !tiers) return <Loading />;
  const years = (key: string) => {
    const n = core.node("subtopic", key);
    return n ? n.by_paper.map((v, i) => (v ? core.pshort(core.an.papers[i].paper_id) : null)).filter(Boolean) : [];
  };
  return (
    <div className="space-y-5">
      <PageHeader title="What You Must Study for the Next BPSC Prelims" desc="Every subtopic is placed in one of four tiers using the backtested prediction model, with the evidence behind it, what was actually asked, and what to study. Low-frequency topics remain in the syllabus; tiers set priority, not permission to skip."
        right={<Select value={sid} onChange={setSid} options={[{ value: "all", label: "All subjects" }, ...core.meta.taxonomy.map((s) => ({ value: s.id, label: s.name }))]} />} />
      {tiers.map(({ t, items }) => (
        <section key={t} className="space-y-3">
          <div className="flex items-center gap-3"><TierBadge t={t} /><span className="muted">{TIER_DESC[t]} ({items.length} subtopics)</span></div>
          <div className="grid gap-3 lg:grid-cols-2">
            {items.slice(0, t === 3 ? 40 : 60).map((n) => {
              const r = rev?.[n.key];
              const note = ai?.notes[n.key];
              const st = p.topicStatus[n.key] || "not_started";
              const y = years(n.key);
              return (
                <details key={n.key} className="card">
                  <summary className="cursor-pointer list-none">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold">{n.name}</div>
                        <div className="text-xs text-slate-500">{core.meta.taxonomy.find((s) => s.id === n.key.split("/")[0])?.name} › {core.meta.taxonomy.flatMap((s) => s.topics).find((x) => x.id === n.key.split("/")[1])?.name}</div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1"><ProbBar p={n.probability} /><div className="flex gap-1"><CategoryBadge c={n.category} /><ConfidenceBadge c={n.confidence} /></div></div>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">{n.historical_questions} PYQs · {n.papers_appeared} papers · expected {n.expected_count.toFixed(1)} Qs · priority index {n.study_priority_index} · <span className={st === "completed" ? "text-emerald-600" : st === "in_progress" ? "text-amber-600" : ""}>{st.replace("_", " ")}</span></div>
                  </summary>
                  <div className="mt-3 space-y-2 text-sm">
                    <div><span className="font-medium">Asked in: </span><span className="text-xs">{y.join(", ")}</span></div>
                    <div><span className="font-medium">Why it deserves attention: </span>{reason(n, core.pr.trained_on_papers)}{(n.bihar_share ?? 0) > 0.3 ? "; strong Bihar focus" : ""}{(n.repetition_share ?? 0) > 0.1 ? "; concepts repeat across papers" : ""}.</div>
                    {(note || r) && <div><span className="font-medium">What exactly to study: </span>{note ? note.expect.join(" · ") : r!.top_answers.slice(0, 8).map(([a]) => a).join(" · ")}</div>}
                    {r && r.facts.length > 0 && (
                      <div><div className="font-medium">Important associated PYQs (most recent first)</div>
                        <ul className="ml-5 list-disc">{r.facts.slice(0, 5).map((f) => <li key={f.id}>{f.q} <b className="text-emerald-700 dark:text-emerald-400">→ {f.a}</b> <span className="text-xs text-slate-400">({core.pshort(f.paper)})</span></li>)}</ul></div>
                    )}
                    {note && <div><span className="font-medium">Quick revision: </span>{note.revision.join(" | ")} <span className="chip ml-1 bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-950 dark:text-fuchsia-300">AI note</span></div>}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button className="btn" onClick={() => open(n.key)}>Open full topic page</button>
                      <button className="btn" onClick={() => setStatus(n.key, st === "completed" ? "in_progress" : "completed")}>{st === "completed" ? "Mark in progress" : "Mark completed"}</button>
                    </div>
                  </div>
                </details>
              );
            })}
          </div>
          {t === 3 && items.length > 40 && <Note>{items.length - 40} more Tier-3 subtopics are listed on the Topic-wise Analysis page.</Note>}
        </section>
      ))}
    </div>
  );
}
