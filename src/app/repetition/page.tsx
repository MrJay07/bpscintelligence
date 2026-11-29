"use client";
import { useMemo, useState } from "react";
import { useCore } from "@/lib/core";
import { Q, paperLabel, useQuestions } from "@/lib/data";
import { Card, ErrorBox, Loading, Note, PageHeader, Select, Stat } from "@/components/ui";
import { HBar, VBar } from "@/components/charts";
import { useTopic } from "@/components/TopicDrawer";

export default function Repetition() {
  const { core, error } = useCore();
  const { data: qs } = useQuestions();
  const { open } = useTopic();
  const [kind, setKind] = useState<"concept" | "exact">("concept");
  const groups = useMemo(() => {
    if (!qs) return [];
    const m = new Map<string, Q[]>();
    for (const q of qs) {
      const g = kind === "exact" ? q.er : q.cg;
      if (g) m.set(g, [...(m.get(g) || []), q]);
    }
    return [...m.entries()].map(([g, items]) => ({ g, items })).sort((a, b) => b.items.length - a.items.length);
  }, [qs, kind]);
  if (error) return <ErrorBox error={error} />;
  if (!core || !qs) return <Loading />;
  const perPaper = core.an.pattern_by_paper.map((r) => ({ name: core.pshort(r.paper), "Repeat of earlier paper (%)": r.repeat_of_earlier_pct }));
  const bySubject = core.an.nodes.filter((n) => n.level === "subject").map((n) => ({ name: n.name, value: n.concept_repeat_questions, key: n.key })).sort((a, b) => b.value - a.value);
  const conceptsTop = core.an.concepts.slice(0, 25).map((c) => ({ name: c.concept, value: c.papers, key: c.subtopic }));
  return (
    <div className="space-y-5">
      <PageHeader title="Question Repetition Analysis" desc="Exact repeats (the same question asked again) and conceptual repeats (the same fact or concept tested with different wording), detected across all 27 papers." />
      <Note tone="warn">Repeats are found by text similarity, because the source book never merges repeated questions. Counts are a <b>lower bound</b>: reworded repeats with little word overlap are missed, and a few groups are false matches with the same answer. Each group lists its questions, so you can check every match.</Note>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Exact-repeat groups" value={new Set(qs.filter((q) => q.er).map((q) => q.er)).size} hint={`${qs.filter((q) => q.er).length} questions`} />
        <Stat label="Concept groups" value={new Set(qs.filter((q) => q.cg).map((q) => q.cg)).size} hint={`${qs.filter((q) => q.cg).length} questions`} />
        <Stat label="Recurring concepts (≥3 Qs)" value={core.an.concepts.length} hint="answer entities & named keywords" />
        <Stat label="Avg repeat rate / paper" value={`${(core.an.pattern_by_paper.reduce((s, r) => s + r.repeat_of_earlier_pct, 0) / core.an.pattern_by_paper.length).toFixed(1)}%`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Share of each paper repeating an earlier concept"><VBar data={perPaper} bars={[{ key: "Repeat of earlier paper (%)", color: "#8e44ad" }]} unit="%" /></Card>
        <Card title="Repeat questions by subject"><HBar data={bySubject} color="#8e44ad" onClick={(d) => open(d.key)} /></Card>
      </div>
      <Card title="Most recurring concepts (number of papers in which they appeared)" subtitle="Concept = a correct-answer entity or a named keyword. Click to open its subtopic.">
        <HBar data={conceptsTop} color="#3b6fe0" onClick={(d) => open(d.key)} />
      </Card>
      <Card title="Repeat groups" right={<Select value={kind} onChange={(v) => setKind(v as any)} options={[{ value: "concept", label: "Conceptual (incl. exact)" }, { value: "exact", label: "Exact only" }]} />}>
        <div className="space-y-3">
          {groups.slice(0, 120).map(({ g, items }) => (
            <div key={g} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <div className="mb-1 text-xs font-semibold text-slate-500">{g} · asked {items.length} times</div>
              <ul className="space-y-1 text-sm">
                {items.map((q) => (
                  <li key={q.id}><span className="chip mr-2 bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">{paperLabel(q.p[0], core.meta.papers)}</span>{q.q} <span className="text-emerald-700 dark:text-emerald-400">→ {q.at}</span></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
