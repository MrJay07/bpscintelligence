"use client";
import { useMemo } from "react";
import { useCore } from "@/lib/core";
import { SUBJECT_COLORS, SUBJECT_SHORT, useQuestions } from "@/lib/data";
import { Card, CategoryBadge, ErrorBox, Loading, Note, PageHeader, ProbBar, Stat } from "@/components/ui";
import { HBar, Lines } from "@/components/charts";
import { useTopic } from "@/components/TopicDrawer";
import { QuestionCard } from "@/components/QuestionCard";

const CA_SUBS = ["CA_NAT", "CA_INT", "CA_SCH", "CA_AWD", "CA_SPO", "CA_BOO", "CA_DAY", "CA_PER", "CAB_GEN", "ST_SPA", "ST_DEF", "ST_ICT", "ST_BIO", "EV_SCH", "EBH_SCH"];

export default function CurrentAffairs() {
  const { core, error } = useCore();
  const { data: qs } = useQuestions();
  const { open } = useTopic();
  const v = useMemo(() => {
    if (!core || !qs) return null;
    const cur = qs.filter((q) => q.c);
    const trend = core.an.pattern_by_paper.map((r) => ({ name: core.pshort(r.paper), "Current-linked %": r.current_pct, "CA subject %": +(100 * (r.subjects.CA || 0) / r.n).toFixed(1) }));
    const link: Record<string, number> = {};
    cur.filter((q) => q.s !== "CA").forEach((q) => (link[q.s] = (link[q.s] || 0) + 1));
    const linkData = Object.entries(link).map(([k, value]) => ({ name: SUBJECT_SHORT[k], value, key: k })).sort((a, b) => b.value - a.value);
    const subs = core.pr.nodes.filter((n) => n.level === "subtopic" && CA_SUBS.includes(n.key.split("/")[2])).sort((a, b) => b.probability - a.probability);
    const last3 = new Set(core.an.papers.slice(-3).map((p) => p.paper_id));
    const recent = cur.filter((q) => q.p.some((p) => last3.has(p)));
    return { cur, trend, linkData, subs, recent };
  }, [core, qs]);
  if (error) return <ErrorBox error={error} />;
  if (!core || !v) return <Loading />;
  const byId = new Map((qs || []).map((q) => [q.id, q]));
  return (
    <div className="space-y-5">
      <PageHeader title="Current Affairs Intelligence" desc="How BPSC uses current events: their share over time, which static subjects they hook into, and which current-affairs areas are predicted to matter." />
      <Note tone="warn">This module is built <b>only from historical PYQs</b>. No live news feed is connected, so it shows <i>which kinds</i> of current affairs BPSC asks, not this year's events. Pair it with a monthly current-affairs source: Bihar Economic Survey, Union and Bihar Budget, PIB, and BPSC-focused compilations.</Note>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Current-linked PYQs" value={v.cur.length} hint={`${(100 * v.cur.length / core.an.n_questions).toFixed(1)}% of all`} tone="brand" />
        <Stat label="Pure CA subject" value={core.node("subject", "CA")?.total} hint="awards, sports, national/international, Bihar CA" />
        <Stat label="Static subjects with CA hooks" value={v.linkData.reduce((s, x) => s + x.value, 0)} hint="CA framing on static topics" />
        <Stat label="In last 3 papers" value={v.recent.length} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Current-affairs share per paper (%)"><Lines data={v.trend} lines={[{ key: "Current-linked %", color: "#db2777" }, { key: "CA subject %", color: "#64748b", dashed: true }]} unit="%" /></Card>
        <Card title="Which static subjects carry current-affairs framing?" subtitle="Current-linked questions classified under a static subject"><HBar data={v.linkData} color={(d) => SUBJECT_COLORS[d.key]} onClick={(d) => open(d.key)} /></Card>
      </div>
      <Card title="Current-affairs-driven areas: predicted relevance" subtitle="These form Tier 4 (Enrichment & Current Affairs) of the Must-Study plan">
        <table className="tbl">
          <thead><tr><th>Area</th><th>Subject</th><th className="text-right">Hist. Qs</th><th className="text-right">Last 5</th><th>P(≥1)</th><th>Category</th><th className="text-right">Exp.</th></tr></thead>
          <tbody>{v.subs.map((n) => (
            <tr key={n.key} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => open(n.key)}>
              <td>{n.name}</td><td className="text-xs">{SUBJECT_SHORT[n.key.split("/")[0]]}</td><td className="text-right">{n.historical_questions}</td><td className="text-right">{n.last5}</td><td><ProbBar p={n.probability} /></td><td><CategoryBadge c={n.category} /></td><td className="text-right">{n.expected_count.toFixed(1)}</td>
            </tr>))}</tbody>
        </table>
      </Card>
      <Card title="How recent papers framed current affairs (last 3 papers)">
        <div className="space-y-3">{v.recent.slice(0, 20).map((q) => <QuestionCard key={q.id} q={q} meta={core.meta} byId={byId} />)}</div>
      </Card>
    </div>
  );
}
