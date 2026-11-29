"use client";
import { useState } from "react";
import { useCore } from "@/lib/core";
import { SUBJECT_COLORS } from "@/lib/data";
import { Card, ConfidenceBadge, ErrorBox, Loading, Note, PageHeader, Select } from "@/components/ui";
import { VBar } from "@/components/charts";
import { useTopic } from "@/components/TopicDrawer";

export default function Weightage() {
  const { core, error } = useCore();
  const { open } = useTopic();
  const [sid, setSid] = useState("SCI");
  if (error) return <ErrorBox error={error} />;
  if (!core) return <Loading />;
  const { pr, an } = core;
  const subj = pr.nodes.filter((n) => n.level === "subject").sort((a, b) => b.expected_count - a.expected_count);
  const total = subj.reduce((s, n) => s + (n.expected_count_rounded ?? 0), 0);
  const topics = pr.nodes.filter((n) => n.level === "topic" && n.key.startsWith(sid + "/")).sort((a, b) => b.expected_count - a.expected_count);
  const bihar = an.pattern_by_paper.map((r) => r.bihar_specific_pct);
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const cur = an.pattern_by_paper.map((r) => r.current_pct);
  return (
    <div className="space-y-5">
      <PageHeader title="Expected Subject-wise Weightage" desc="Predicted number of questions per subject and topic in the next paper, with an empirical 80% range from backtest errors. Treat these as planning guides, not fixed allocations." />
      <Card title={`Mutually exclusive subjects (rounded total = ${total})`} subtitle="Each question belongs to exactly one subject, so the counts add up to the paper size.">
        <div className="grid gap-5 lg:grid-cols-2">
          <table className="tbl">
            <thead><tr><th>Subject</th><th className="text-right">Historical avg</th><th className="text-right">Last 5 avg</th><th className="text-right">Predicted</th><th className="text-right">Rounded</th><th className="text-right">80% range</th><th>Confidence</th></tr></thead>
            <tbody>
              {subj.map((n) => (
                <tr key={n.key} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => open(n.key)}>
                  <td><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: SUBJECT_COLORS[n.key] }} />{n.name}</td>
                  <td className="text-right tabular-nums">{n.historical_avg.toFixed(1)}</td>
                  <td className="text-right tabular-nums">{(n.last5 / 5).toFixed(1)}</td>
                  <td className="text-right tabular-nums">{n.expected_count.toFixed(1)}</td>
                  <td className="text-right font-semibold tabular-nums">{n.expected_count_rounded}</td>
                  <td className="text-right tabular-nums">{n.range_80[0]}–{n.range_80[1]}</td>
                  <td><ConfidenceBadge c={n.count_confidence} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <VBar data={subj.map((n) => ({ name: n.name.split(" ")[0] + (n.key === "HIS_BIH" ? " (Bihar)" : ""), Predicted: +n.expected_count.toFixed(1), Low: n.range_80[0], High: n.range_80[1] }))} bars={[{ key: "Low", color: "#cbd5e1" }, { key: "Predicted", color: "#3b6fe0" }, { key: "High", color: "#94a3b8" }]} height={320} />
        </div>
      </Card>
      <Card title="Overlapping lenses (not additive)" subtitle="These cut across subjects. Don't add them to the subject totals.">
        <div className="grid gap-3 md:grid-cols-2">
          <Note>Bihar-specific questions: <b>{avg(bihar).toFixed(1)}%</b> of a paper on average (≈ {(1.5 * avg(bihar)).toFixed(0)} of 150), last 5 papers {avg(bihar.slice(-5)).toFixed(1)}%. They are already counted inside History, Geography, Polity, Economy, Environment and Current Affairs.</Note>
          <Note>Current-affairs-linked questions: <b>{avg(cur).toFixed(1)}%</b> on average, last 5 papers {avg(cur.slice(-5)).toFixed(1)}%. They include static-subject questions framed around recent events.</Note>
        </div>
      </Card>
      <Card title="Topic-level expected questions" right={<Select value={sid} onChange={setSid} options={core.meta.taxonomy.map((s) => ({ value: s.id, label: s.name }))} />}>
        <table className="tbl">
          <thead><tr><th>Topic</th><th className="text-right">Historical avg</th><th className="text-right">Predicted</th><th className="text-right">80% range</th><th>Confidence</th></tr></thead>
          <tbody>{topics.map((n) => (
            <tr key={n.key} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => open(n.key)}>
              <td>{n.name}</td><td className="text-right">{n.historical_avg.toFixed(2)}</td><td className="text-right font-semibold">{n.expected_count.toFixed(1)}</td><td className="text-right">{n.range_80[0]}–{n.range_80[1]}</td><td><ConfidenceBadge c={n.count_confidence} /></td>
            </tr>))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
