"use client";
import { useMemo, useState } from "react";
import { useCore, shareSeries } from "@/lib/core";
import { SUBJECT_COLORS, useQuestions } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Card, CategoryBadge, ConfidenceBadge, ErrorBox, Heatmap, Loading, PageHeader, ProbBar, Select, Stat, TierBadge, Trend } from "@/components/ui";
import { HBar, Lines } from "@/components/charts";
import { useTopic } from "@/components/TopicDrawer";
import { QuestionCard } from "@/components/QuestionCard";

export default function Subjects() {
  const { core, error } = useCore();
  const { data: qs } = useQuestions();
  const { open } = useTopic();
  const { p } = useStore();
  const [sid, setSid] = useState("HIS_IND");
  const v = useMemo(() => {
    if (!core) return null;
    const subj = core.meta.taxonomy.find((s) => s.id === sid)!;
    const sn = core.node("subject", sid)!;
    const sp = core.pnode("subject", sid)!;
    const topics = subj.topics.map((t) => ({ t, n: core.node("topic", `${sid}/${t.id}`)!, pn: core.pnode("topic", `${sid}/${t.id}`)! }));
    const subs = subj.topics.flatMap((t) => t.subtopics.map((st) => {
      const k = `${sid}/${t.id}/${st.id}`;
      return { k, name: st.name, topic: t.name, n: core.node("subtopic", k)!, pn: core.pnode("subtopic", k)! };
    }));
    const series = shareSeries(core, sn).map((v, i) => ({ name: core.pshort(core.an.papers[i].paper_id), share: v }));
    const heatRows = subs.filter((s) => s.n.total > 0).sort((a, b) => b.n.total - a.n.total).slice(0, 30);
    return { subj, sn, sp, topics, subs, series, heatRows };
  }, [core, sid]);
  const recent = useMemo(() => {
    if (!qs || !core) return [];
    const order = new Map(core.meta.papers.map((p) => [p.paper_id, p.order]));
    return qs.filter((q) => q.s === sid).sort((a, b) => (order.get(b.p[0]) ?? 0) - (order.get(a.p[0]) ?? 0)).slice(0, 6);
  }, [qs, sid, core]);
  if (error) return <ErrorBox error={error} />;
  if (!core || !v) return <Loading />;
  const byId = new Map((qs || []).map((q) => [q.id, q]));
  const checklist = v.subs.filter((s) => s.pn.tier === 1 || s.pn.tier === 2).sort((a, b) => (b.pn.study_priority_index ?? 0) - (a.pn.study_priority_index ?? 0));
  return (
    <div className="space-y-5">
      <PageHeader title="Subject-wise Analysis" desc="A dashboard for each subject: weightage, topic frequency, year-wise trend, repetition, predictions and a must-study checklist."
        right={<Select value={sid} onChange={setSid} options={core.meta.taxonomy.map((s) => ({ value: s.id, label: s.name }))} />} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <Stat label="Total PYQs" value={v.sn.total} />
        <Stat label="Weightage" value={`${v.sn.share.toFixed(1)}%`} />
        <Stat label="Avg / paper" value={v.sn.avg_per_paper.toFixed(1)} hint={`min ${v.sn.min_in_paper} · max ${v.sn.max_in_paper}`} />
        <Stat label="Last 5 papers" value={`${v.sn.mean_share_last5}%`} hint={<>prev 5: {v.sn.mean_share_prev5}% · <Trend v={v.sn.recent} /></>} />
        <Stat label="Predicted (next)" value={v.sp.expected_count.toFixed(1)} hint={`80% range ${v.sp.range_80[0]}–${v.sp.range_80[1]}`} tone="brand" />
        <Stat label="Bihar-specific" value={v.sn.bihar_specific_questions} />
        <Stat label="Repeat questions" value={v.sn.concept_repeat_questions} hint={`exact ${v.sn.exact_repeat_questions}`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Topic-wise question count" subtitle="Click a bar to open the topic">
          <HBar data={v.topics.map(({ t, n }) => ({ name: t.name, value: n.total, key: `${sid}/${t.id}` }))} color={SUBJECT_COLORS[sid]} onClick={(d) => open(d.key)} />
        </Card>
        <Card title="Year-wise share of this subject (%)">
          <Lines data={v.series} lines={[{ key: "share", name: "% of paper", color: SUBJECT_COLORS[sid] }]} unit="%" />
        </Card>
      </div>
      <Card title="Subtopic × paper heatmap (questions per paper)" subtitle="Top 30 subtopics by historical count. Click a row to open it.">
        <Heatmap rows={v.heatRows.map((s) => ({ key: s.k, label: s.name }))} cols={core.an.papers.map((p) => core.pshort(p.paper_id))} values={v.heatRows.map((s) => s.n.by_paper)} onRow={open} />
      </Card>
      <Card title="Subtopic predictions for the next paper">
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Subtopic</th><th className="text-right">Hist. Qs</th><th className="text-right">Papers</th><th className="text-right">Last 5</th><th>P(≥1)</th><th>Category</th><th className="text-right">Exp.</th><th>Conf.</th><th>Tier</th></tr></thead>
            <tbody>
              {v.subs.sort((a, b) => b.pn.probability - a.pn.probability).map((s) => (
                <tr key={s.k} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => open(s.k)}>
                  <td><div>{s.name}</div><div className="text-xs text-slate-500">{s.topic}</div></td>
                  <td className="text-right tabular-nums">{s.n.total}</td>
                  <td className="text-right tabular-nums">{s.n.papers_appeared}</td>
                  <td className="text-right tabular-nums">{s.n.last5}</td>
                  <td><ProbBar p={s.pn.probability} /></td>
                  <td><CategoryBadge c={s.pn.category} /></td>
                  <td className="text-right tabular-nums">{s.pn.expected_count.toFixed(1)}</td>
                  <td><ConfidenceBadge c={s.pn.confidence} /></td>
                  <td><TierBadge t={s.pn.tier} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Must-study checklist (Tier 1 & 2)">
          <ul className="space-y-1 text-sm">
            {checklist.map((s) => (
              <li key={s.k} className="flex items-center gap-2">
                <span className={`inline-block h-2.5 w-2.5 rounded-full ${p.topicStatus[s.k] === "completed" ? "bg-emerald-500" : p.topicStatus[s.k] === "in_progress" ? "bg-amber-400" : "bg-slate-300"}`} />
                <button className="text-left hover:text-brand-600" onClick={() => open(s.k)}>{s.name}</button>
                <TierBadge t={s.pn.tier} />
              </li>
            ))}
            {!checklist.length && <li className="muted">No Tier 1/2 subtopics in this subject. Revise them all evenly.</li>}
          </ul>
        </Card>
        <Card title="Most recent PYQs in this subject">
          <div className="space-y-3">{recent.map((q) => <QuestionCard key={q.id} q={q} meta={core.meta} byId={byId} />)}</div>
        </Card>
      </div>
    </div>
  );
}
