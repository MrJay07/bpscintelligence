"use client";
import Link from "next/link";
import { useMemo } from "react";
import { useCore, shareSeries } from "@/lib/core";
import { SUBJECT_COLORS, SUBJECT_SHORT, useAudit } from "@/lib/data";
import { CategoryBadge, ConfidenceBadge, Card, ErrorBox, Loading, Note, PageHeader, ProbBar, Stat, TierBadge } from "@/components/ui";
import { Donut, Lines, VBar } from "@/components/charts";
import { useTopic } from "@/components/TopicDrawer";

export default function Overview() {
  const { core, error } = useCore();
  const { data: audit } = useAudit();
  const { open } = useTopic();
  const view = useMemo(() => {
    if (!core) return null;
    const subj = core.pr.nodes.filter((n) => n.level === "subject").sort((a, b) => b.expected_count - a.expected_count);
    const hist = subj.map((s) => ({ name: SUBJECT_SHORT[s.key], Historical: +s.historical_avg.toFixed(1), Predicted: +s.expected_count.toFixed(1) }));
    const top = core.pr.nodes.filter((n) => n.level === "subtopic").sort((a, b) => (b.study_priority_index ?? 0) - (a.study_priority_index ?? 0)).slice(0, 12);
    const last = core.an.papers.slice(-12);
    const off = core.an.papers.length - last.length;
    const trend = last.map((p, i) => {
      const row: any = { name: core.pshort(p.paper_id) };
      for (const s of subj) { const n = core.node("subject", s.key)!; row[s.key] = shareSeries(core, n)[off + i]; }
      return row;
    });
    const d = core.an.distributions;
    return { subj, hist, top, trend, d };
  }, [core]);
  if (error) return <ErrorBox error={error} />;
  if (!core || !view) return <Loading />;
  const { an, pr } = core;
  const ev = pr.evaluation.topic.test;
  const skill = 1 - ev.weighted.brier / ev.base.brier;
  return (
    <div className="space-y-5">
      <PageHeader title="BPSC Prelims Intelligence Dashboard" desc={<>Every number below is computed from {an.n_questions.toLocaleString()} unique questions of {an.n_papers} BPSC Prelims papers (38th 1992-93 to 71st 2025). Predictions come from a model that was validated by time-based backtesting.</>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="PYQs analysed" value={an.n_questions.toLocaleString()} hint={audit ? `${(100 * audit.unique_prelims_questions / audit.expected_prelims_questions).toFixed(1)}% of ${audit.expected_prelims_questions.toLocaleString()} expected` : undefined} />
        <Stat label="Papers" value={an.n_papers} hint="1992-93 → 2025" />
        <Stat label="Bihar-specific" value={`${(100 * view.d.bihar_specific / an.n_questions).toFixed(1)}%`} hint={`${view.d.bihar_specific} questions`} tone="brand" />
        <Stat label="Current-affairs linked" value={`${(100 * (view.d.static_or_current.current || 0) / an.n_questions).toFixed(1)}%`} hint="wording/date based" />
        <Stat label="Topic model Brier (test)" value={ev.weighted.brier.toFixed(3)} hint={`baseline ${ev.base.brier.toFixed(3)} · skill ${(100 * skill).toFixed(1)}%`} tone="good" />
        <Stat label="Repeat concepts" value={an.nodes.filter((n) => n.level === "subject").reduce((s, n) => s + n.concept_repeat_questions, 0)} hint="questions in repeat groups (lower bound)" />
      </div>

      <Card title="Next BPSC Prelims: predicted subject-wise questions" subtitle={`Expected count out of ${pr.next_paper_size_assumed}, with an 80% range from backtest errors. Subjects don't overlap, so the rounded counts add up to ${pr.next_paper_size_assumed}.`}
        right={<Link className="btn-primary" href="/predictions/">Full prediction engine →</Link>}>
        <div className="grid gap-4 lg:grid-cols-2">
          <table className="tbl">
            <thead><tr><th>Subject</th><th className="text-right">Hist. avg</th><th className="text-right">Predicted</th><th className="text-right">80% range</th><th>Confidence</th></tr></thead>
            <tbody>
              {view.subj.map((s) => (
                <tr key={s.key} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => open(s.key)}>
                  <td><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: SUBJECT_COLORS[s.key] }} />{s.name}</td>
                  <td className="text-right tabular-nums">{s.historical_avg.toFixed(1)}</td>
                  <td className="text-right font-semibold tabular-nums">{s.expected_count_rounded}</td>
                  <td className="text-right tabular-nums">{s.range_80[0]}–{s.range_80[1]}</td>
                  <td><ConfidenceBadge c={s.count_confidence} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <VBar data={view.hist} bars={[{ key: "Historical", color: "#94a3b8" }, { key: "Predicted", color: "#3b6fe0" }]} height={300} />
        </div>
      </Card>

      <Card title="Highest-priority subtopics for the next exam" subtitle="Ranked by Study Priority Index: a documented, expert-weighted blend of predicted probability, expected count, Bihar relevance, repetition and current-affairs share. It is a ranking, not a probability.">
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Subtopic</th><th>Tier</th><th>P(≥1 question)</th><th>Category</th><th className="text-right">Exp. Qs</th><th className="text-right">Hist. Qs</th><th>Confidence</th></tr></thead>
            <tbody>
              {view.top.map((n) => (
                <tr key={n.key} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => open(n.key)}>
                  <td><div className="font-medium">{n.name}</div><div className="text-xs text-slate-500">{SUBJECT_SHORT[n.key.split("/")[0]]}</div></td>
                  <td><TierBadge t={n.tier} /></td>
                  <td><ProbBar p={n.probability} /></td>
                  <td><CategoryBadge c={n.category} /></td>
                  <td className="text-right tabular-nums">{n.expected_count.toFixed(1)}</td>
                  <td className="text-right tabular-nums">{n.historical_questions}</td>
                  <td><ConfidenceBadge c={n.confidence} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Subject share, last 12 papers (%)" className="lg:col-span-2">
          <Lines data={view.trend} lines={view.subj.map((s) => ({ key: s.key, name: SUBJECT_SHORT[s.key], color: SUBJECT_COLORS[s.key] }))} unit="%" height={300} />
        </Card>
        <Card title="Static vs current-affairs">
          <Donut data={[{ name: "Static", value: view.d.static_or_current.static || 0, color: "#64748b" }, { name: "Current-linked", value: view.d.static_or_current.current || 0, color: "#db2777" }]} />
          <Note>"Current-linked" means the question's wording or dates point to recent events. It is inferred, not taken from an events database.</Note>
        </Card>
      </div>
      <Note tone="warn">{pr.disclaimer} Answers shown are the source book's (publisher's) key, not BPSC's official key. See <Link className="underline" href="/methodology/">Methodology & Data Quality</Link>.</Note>
    </div>
  );
}
