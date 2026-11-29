"use client";
import { useMemo, useState } from "react";
import { useCore, reason } from "@/lib/core";
import { SUBJECT_SHORT } from "@/lib/data";
import { Card, CategoryBadge, ConfidenceBadge, ErrorBox, Explain, Loading, Note, PageHeader, ProbBar, Select, Stat } from "@/components/ui";
import { Calibration, VBar } from "@/components/charts";
import { useTopic } from "@/components/TopicDrawer";

export default function Predictions() {
  const { core, error } = useCore();
  const { open } = useTopic();
  const [level, setLevel] = useState<"topic" | "subtopic">("subtopic");
  const [subject, setSubject] = useState("all");
  const [cat, setCat] = useState("all");
  const rows = useMemo(() => core ? core.pr.nodes.filter((n) => n.level === level && (subject === "all" || n.key.startsWith(subject + "/")) && (cat === "all" || n.category === cat)).sort((a, b) => b.probability - a.probability) : [], [core, level, subject, cat]);
  if (error) return <ErrorBox error={error} />;
  if (!core) return <Loading />;
  const { pr, an } = core;
  const ev = pr.evaluation;
  const all = pr.nodes.filter((n) => n.level === level);
  const hist = Array.from({ length: 10 }, (_, i) => ({ name: `${i * 10}-${i * 10 + 10}%`, nodes: all.filter((n) => Math.min(9, Math.floor(n.probability * 10)) === i).length }));
  const subj = pr.nodes.filter((n) => n.level === "subject").map((n) => ({ name: SUBJECT_SHORT[n.key], "Historical share %": +(100 * n.historical_questions / an.n_questions).toFixed(1), "Predicted share %": +(100 * n.expected_count / pr.next_paper_size_assumed).toFixed(1) }));
  const cats = ["Very High", "High", "Moderate", "Low"].map((c) => ({ c, n: all.filter((x) => x.category === c).length }));
  const w = pr.settings.prob_weights;
  const metricRow = (lv: string, model: string) => { const m = ev[lv].test[model]; return <tr key={lv + model}><td>{lv}</td><td>{model}</td><td className="text-right">{m.brier.toFixed(4)}</td><td className="text-right">{m.log_loss.toFixed(3)}</td><td className="text-right">{m.precision.toFixed(2)}</td><td className="text-right">{m.recall.toFixed(2)}</td><td className="text-right">{m.f1.toFixed(2)}</td><td className="text-right">{m.ece.toFixed(3)}</td><td className="text-right">{m.n}</td></tr>; };
  const concepts = an.concepts.slice(0, 40).map((c) => ({ ...c, label: c.papers >= 4 && c.papers_since_last <= 10 ? "Statistically supported recurrence" : "Pattern-based" }));
  return (
    <div className="space-y-5">
      <PageHeader title="Future Question Prediction Engine" desc={`Estimated probability that each topic gets at least one question in the next BPSC Prelims, trained on ${pr.trained_on_papers} papers. The model was validated by rolling-origin backtesting: it trains on the papers before X and predicts paper X.`} />
      <Note tone="warn"><b>Historical share is not future probability.</b> A topic with 1% of all questions can still appear in most papers. {pr.disclaimer}</Note>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cats.map(({ c, n }) => <button key={c} onClick={() => setCat(cat === c ? "all" : c)} className={`card !p-3 text-left ${cat === c ? "ring-2 ring-brand-400" : ""}`}><CategoryBadge c={c} /><div className="mt-1 text-2xl font-semibold">{n}</div><div className="text-xs text-slate-500">{level}s · {c === "Very High" ? "≥85%" : c === "High" ? "65–85%" : c === "Moderate" ? "40–65%" : "<40%"}</div></button>)}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Probability distribution" subtitle={`Number of ${level}s per predicted-probability band`}><VBar data={hist} bars={[{ key: "nodes", name: level + "s", color: "#3b6fe0" }]} /></Card>
        <Card title="Historical vs predicted subject weightage (%)"><VBar data={subj} bars={[{ key: "Historical share %", color: "#94a3b8" }, { key: "Predicted share %", color: "#3b6fe0" }]} unit="%" /></Card>
      </div>
      <Card title="Topic-wise future probability" right={<div className="flex flex-wrap gap-2">
        <Select value={level} onChange={(v) => setLevel(v as any)} options={[{ value: "subtopic", label: "Subtopics" }, { value: "topic", label: "Topics" }]} />
        <Select value={subject} onChange={setSubject} options={[{ value: "all", label: "All subjects" }, ...core.meta.taxonomy.map((s) => ({ value: s.id, label: s.name }))]} />
      </div>}>
        <div className="max-h-[640px] overflow-auto">
          <table className="tbl">
            <thead className="sticky top-0 bg-white dark:bg-slate-900"><tr><th>{level}</th><th className="text-right">Hist. Qs</th><th className="text-right">Appear. rate</th><th>Predicted P</th><th>Category</th><th>Confidence</th><th className="text-right">Exp. Qs</th><th>Evidence & reason</th></tr></thead>
            <tbody>
              {rows.map((n) => (
                <tr key={n.key} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => open(n.key)}>
                  <td><div className="font-medium">{n.name}</div><div className="text-xs text-slate-500">{SUBJECT_SHORT[n.key.split("/")[0]]}</div></td>
                  <td className="text-right tabular-nums">{n.historical_questions}</td>
                  <td className="text-right tabular-nums">{n.appearance_rate}%</td>
                  <td><ProbBar p={n.probability} /></td>
                  <td><CategoryBadge c={n.category} /></td>
                  <td><ConfidenceBadge c={n.confidence} /></td>
                  <td className="text-right tabular-nums">{n.expected_count.toFixed(1)} <span className="text-xs text-slate-400">({n.range_80[0]}–{n.range_80[1]})</span></td>
                  <td className="max-w-md text-xs text-slate-600 dark:text-slate-400">{reason(n, pr.trained_on_papers)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Specific concepts likely to recur" subtitle="Answer entities and named concepts asked in at least 3 questions. These are recurrence evidence, not probabilities. Labels separate statistically supported recurrence (≥4 papers, seen in the last 10) from pattern-based items.">
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Concept</th><th className="text-right">Questions</th><th className="text-right">Papers</th><th className="text-right">In last 5</th><th>Last asked</th><th>Evidence type</th><th>Subtopic</th></tr></thead>
            <tbody>
              {concepts.map((c) => (
                <tr key={c.concept} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => open(c.subtopic.includes("/") ? c.subtopic : (core.pr.nodes.find((n) => n.level === "subtopic" && n.key.endsWith("/" + c.subtopic))?.key ?? ""))}>
                  <td className="font-medium capitalize">{c.concept}</td><td className="text-right">{c.questions}</td><td className="text-right">{c.papers}</td><td className="text-right">{c.in_last5}</td>
                  <td className="text-xs">{core.pshort(c.last_paper)} ({c.papers_since_last} ago)</td>
                  <td><span className={`chip ${c.label.startsWith("Stat") ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-slate-100 dark:bg-slate-800"}`}>{c.label}</span></td>
                  <td className="text-xs text-slate-500">{core.pr.nodes.find((n) => n.level === "subtopic" && n.key.endsWith("/" + c.subtopic))?.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Model validation: time-based backtest" subtitle={`Validation targets: papers ${pr.settings.validation_targets[0] + 1}–${pr.settings.validation_targets[pr.settings.validation_targets.length - 1] + 1} (used to choose weights). Test targets: papers ${pr.settings.test_targets[0] + 1}–${pr.settings.test_targets[pr.settings.test_targets.length - 1] + 1} (never used for fitting).`}>
        <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Weights chosen" value={<span className="text-sm">base {w.base} · recent {w.recent5} · ewma {w.ewma} · gap {w.gap}</span>} hint={`ewma half-life ${pr.settings.prob_half_life} papers`} />
          <Stat label="Subtopic Brier (test)" value={ev.subtopic.test.weighted.brier.toFixed(3)} hint={`baseline ${ev.subtopic.test.base.brier.toFixed(3)} · recent ${ev.subtopic.test.recent5.brier.toFixed(3)}`} tone="good" />
          <Stat label="Topic F1 (test)" value={ev.topic.test.weighted.f1.toFixed(2)} hint={`precision ${ev.topic.test.weighted.precision} · recall ${ev.topic.test.weighted.recall}`} />
          <Stat label="Subject count MAE (test)" value={pr.count_mae.subject.test.weighted.toFixed(2)} hint={`baseline ${pr.count_mae.subject.test.base} · recent-5 ${pr.count_mae.subject.test.recent5} questions`} />
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Level</th><th>Model</th><th className="text-right">Brier</th><th className="text-right">LogLoss</th><th className="text-right">Prec.</th><th className="text-right">Recall</th><th className="text-right">F1</th><th className="text-right">ECE</th><th className="text-right">n</th></tr></thead>
              <tbody>{["subject", "topic", "subtopic"].flatMap((lv) => ["base", "recent5", "weighted"].map((m) => metricRow(lv, m)))}</tbody>
            </table>
            <table className="tbl mt-4">
              <thead><tr><th>Count MAE (questions / paper), test</th><th className="text-right">Baseline</th><th className="text-right">Recent-5</th><th className="text-right">Weighted</th></tr></thead>
              <tbody>{["subject", "topic", "subtopic"].map((lv) => <tr key={lv}><td>{lv}</td><td className="text-right">{pr.count_mae[lv].test.base}</td><td className="text-right">{pr.count_mae[lv].test.recent5}</td><td className="text-right">{pr.count_mae[lv].test.weighted}</td></tr>)}</tbody>
            </table>
            <table className="tbl mt-4">
              <thead><tr><th>Subject (subtopic-level, test)</th><th className="text-right">Brier wtd</th><th className="text-right">Brier base</th><th className="text-right">Count MAE wtd</th><th className="text-right">base</th></tr></thead>
              <tbody>{Object.entries(pr.per_subject_subtopic_eval_test).map(([s, m]) => <tr key={s}><td>{SUBJECT_SHORT[s]}</td><td className="text-right">{m.weighted.brier?.toFixed(3)}</td><td className="text-right">{m.base.brier?.toFixed(3)}</td><td className="text-right">{pr.per_subject_count_mae_test[s].weighted}</td><td className="text-right">{pr.per_subject_count_mae_test[s].base}</td></tr>)}</tbody>
            </table>
          </div>
          <div>
            <div className="mb-1 text-sm font-medium">Calibration: subtopic level, weighted model, test papers</div>
            <Calibration bins={ev.subtopic.test.weighted.calibration} />
            <p className="muted">Points on the dashed diagonal mean the predicted probabilities matched observed frequencies.</p>
          </div>
        </div>
        <Explain items={[
          ["Brier score", "Mean of (predicted probability − outcome)². Lower is better; 0 is perfect."],
          ["Log loss", "Penalises confident wrong predictions heavily. Lower is better."],
          ["Precision / Recall / F1", "Treating P ≥ 50% as 'will appear': precision = share of those that did appear; recall = share of appearing topics that were flagged."],
          ["ECE", "Expected calibration error: average gap between predicted and observed frequency across probability bins."],
          ["MAE", "Mean absolute error of the predicted number of questions."],
          ["Recurrence-gap", "Pooled empirical probability that a topic appears, given how many papers have passed since it last appeared and how common it is overall."],
          ["Confidence", "High = this node's own backtest Brier ≤ 0.10 with ≥ 10 historical questions; Medium = Brier ≤ 0.20 with ≥ 4 questions; else Low."],
        ]} />
      </Card>
    </div>
  );
}
