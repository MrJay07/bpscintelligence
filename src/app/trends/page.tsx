"use client";
import { useMemo } from "react";
import { useCore, shareSeries } from "@/lib/core";
import { SUBJECT_COLORS, SUBJECT_SHORT } from "@/lib/data";
import { Card, ErrorBox, Heatmap, Loading, Note, PageHeader } from "@/components/ui";
import { Lines, VBar, Donut } from "@/components/charts";
import { useTopic } from "@/components/TopicDrawer";

export default function Trends() {
  const { core, error } = useCore();
  const { open } = useTopic();
  const v = useMemo(() => {
    if (!core) return null;
    const subs = core.an.nodes.filter((n) => n.level === "subject").sort((a, b) => b.total - a.total);
    const heat = subs.map((n) => shareSeries(core, n));
    const pat = core.an.pattern_by_paper.map((r) => ({
      name: core.pshort(r.paper), "Bihar-specific %": r.bihar_specific_pct, "Current-linked %": r.current_pct,
      "Statement/Match/Chrono %": r.statement_match_chrono_pct, "5-option %": r.five_option_pct,
      Conceptual: +(100 * ((r.knowledge.conceptual || 0) + (r.knowledge.application || 0)) / r.n).toFixed(1),
      Hard: +(100 * (r.difficulty.hard || 0) / r.n).toFixed(1), Medium: +(100 * (r.difficulty.medium || 0) / r.n).toFixed(1),
    }));
    const w = core.an.windows;
    const win = subs.map((n) => ({ name: SUBJECT_SHORT[n.key], "All 27": w.all.subject_share[n.key], "Last 10": w.last10.subject_share[n.key], "Last 5": w.last5.subject_share[n.key], "Last 3": w.last3.subject_share[n.key] }));
    const fmt = Object.entries(core.an.distributions.question_format as Record<string, number>).map(([name, value]) => ({ name: name.replace(/_/g, " "), value }));
    const diff = Object.entries(core.an.distributions.difficulty_estimate as Record<string, number>).map(([name, value]) => ({ name, value }));
    return { subs, heat, pat, win, fmt, diff };
  }, [core]);
  if (error) return <ErrorBox error={error} />;
  if (!core || !v) return <Loading />;
  return (
    <div className="space-y-5">
      <PageHeader title="Examination Trend & Pattern Analysis" desc="How the BPSC Prelims paper has changed: subject weightage, question formats, Bihar focus, current-affairs balance and repetition, compared over the last 3, 5 and 10 papers and the full dataset." />
      <Note tone="warn">Windows of 3 or 5 papers are small samples. A change of 1–2 questions per paper is within normal paper-to-paper variation, so the trend labels treat it as "stable". Don't read a trend into short windows.</Note>
      <Card title="Subject × paper heatmap (% of paper)" subtitle="Click a subject row to open it.">
        <Heatmap rows={v.subs.map((n) => ({ key: n.key, label: n.name }))} cols={core.an.papers.map((p) => core.pshort(p.paper_id))} values={v.heat} fmt={(x) => (x ? x.toFixed(0) : "")} onRow={open} />
      </Card>
      <Card title="Subject weightage: last 3 vs last 5 vs last 10 vs all papers (%)">
        <VBar data={v.win} bars={[{ key: "All 27", color: "#94a3b8" }, { key: "Last 10", color: "#5b8def" }, { key: "Last 5", color: "#2a56c4" }, { key: "Last 3", color: "#e0663b" }]} unit="%" height={320} />
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Bihar-specific and current-linked share per paper (%)"><Lines data={v.pat} lines={[{ key: "Bihar-specific %", color: "#e0663b" }, { key: "Current-linked %", color: "#db2777" }]} unit="%" /></Card>
        <Card title="Question framing per paper (%)" subtitle="Statement / match / chronology formats, and 5-option questions as printed in the source"><Lines data={v.pat} lines={[{ key: "Statement/Match/Chrono %", color: "#8e44ad" }, { key: "5-option %", color: "#64748b", dashed: true }]} unit="%" /></Card>
        <Card title="Conceptual/application vs estimated difficulty per paper (%)"><Lines data={v.pat} lines={[{ key: "Conceptual", color: "#16a34a" }, { key: "Hard", color: "#dc2626" }, { key: "Medium", color: "#d4a017" }]} unit="%" /></Card>
        <Card title="Question-type distribution (all papers)"><Donut data={v.fmt} /></Card>
        <Card title="Estimated difficulty distribution" subtitle="Rule-based estimate (format, options, length, repetition). There is no candidate-response data."><Donut data={v.diff.map((d) => ({ ...d, color: d.name === "hard" ? "#dc2626" : d.name === "medium" ? "#d4a017" : "#16a34a" }))} /></Card>
        <Card title="Subject share trend, all papers (%)"><Lines data={core.an.papers.map((p, i) => { const r: any = { name: core.pshort(p.paper_id) }; v.subs.forEach((n, j) => (r[n.key] = v.heat[j][i])); return r; })} lines={v.subs.slice(0, 5).map((n) => ({ key: n.key, name: SUBJECT_SHORT[n.key], color: SUBJECT_COLORS[n.key] }))} unit="%" /></Card>
      </div>
    </div>
  );
}
