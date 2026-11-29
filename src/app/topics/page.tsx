"use client";
import { useMemo, useState } from "react";
import { useCore } from "@/lib/core";
import { SUBJECT_SHORT } from "@/lib/data";
import { CategoryBadge, ConfidenceBadge, ErrorBox, Explain, Loading, PageHeader, ProbBar, Select, TierBadge, Trend } from "@/components/ui";
import { useTopic } from "@/components/TopicDrawer";

type SortKey = "total" | "share" | "appearance_rate" | "last5" | "probability" | "expected" | "gap";

export default function Topics() {
  const { core, error } = useCore();
  const { open } = useTopic();
  const [level, setLevel] = useState<"topic" | "subtopic">("subtopic");
  const [subject, setSubject] = useState("all");
  const [sort, setSort] = useState<SortKey>("total");
  const [q, setQ] = useState("");
  const rows = useMemo(() => {
    if (!core) return [];
    return core.an.nodes.filter((n) => n.level === level && (subject === "all" || n.key.startsWith(subject + "/")) && (!q || n.name.toLowerCase().includes(q.toLowerCase())))
      .map((n) => ({ n, pn: core.pnode(level, n.key)! }))
      .sort((a, b) => {
        const f = (x: typeof a) => ({ total: x.n.total, share: x.n.share, appearance_rate: x.n.appearance_rate, last5: x.n.last5, probability: x.pn?.probability ?? 0, expected: x.pn?.expected_count ?? 0, gap: -(x.n.papers_since_last ?? 99) }[sort]);
        return f(b) - f(a);
      });
  }, [core, level, subject, sort, q]);
  if (error) return <ErrorBox error={error} />;
  if (!core) return <Loading />;
  return (
    <div className="space-y-5">
      <PageHeader title="Topic-wise Analysis" desc="Every topic and subtopic with its full frequency profile. Sort by any metric and click a row for the complete topic page." />
      <div className="card flex flex-wrap items-center gap-3">
        <Select label="Level" value={level} onChange={(v) => setLevel(v as any)} options={[{ value: "subtopic", label: "Subtopics" }, { value: "topic", label: "Topics" }]} />
        <Select label="Subject" value={subject} onChange={setSubject} options={[{ value: "all", label: "All subjects" }, ...core.meta.taxonomy.map((s) => ({ value: s.id, label: s.name }))]} />
        <Select label="Sort by" value={sort} onChange={(v) => setSort(v as SortKey)} options={[
          { value: "total", label: "Total questions" }, { value: "appearance_rate", label: "Appearance rate" }, { value: "last5", label: "Last 5 papers" },
          { value: "probability", label: "Predicted probability" }, { value: "expected", label: "Expected count" }, { value: "gap", label: "Most recently asked" }]} />
        <input className="input" placeholder="Filter by name…" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="muted">{rows.length} rows</span>
      </div>
      <div className="card overflow-x-auto">
        <table className="tbl">
          <thead><tr><th>{level}</th><th className="text-right">Qs</th><th className="text-right">Share</th><th className="text-right">Within parent</th><th className="text-right">Appear. rate</th><th className="text-right">Avg/paper</th><th className="text-right">Max</th><th className="text-right">Consec.</th><th className="text-right">L3/L5/L10</th><th>Last asked</th><th>Trend</th><th className="text-right">Repeats</th><th>P(next)</th><th>Cat.</th><th className="text-right">Exp.</th><th>Conf.</th>{level === "subtopic" && <th>Tier</th>}</tr></thead>
          <tbody>
            {rows.map(({ n, pn }) => (
              <tr key={n.key} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => open(n.key)}>
                <td><div className="font-medium">{n.name}</div><div className="text-xs text-slate-500">{SUBJECT_SHORT[n.key.split("/")[0]]}</div></td>
                <td className="text-right tabular-nums">{n.total}</td>
                <td className="text-right tabular-nums">{n.share.toFixed(2)}%</td>
                <td className="text-right tabular-nums">{n.share_within_parent ?? "-"}%</td>
                <td className="text-right tabular-nums">{n.appearance_rate}%</td>
                <td className="text-right tabular-nums">{n.avg_per_paper.toFixed(2)}</td>
                <td className="text-right tabular-nums">{n.max_in_paper}</td>
                <td className="text-right tabular-nums">{n.consecutive_appearances}</td>
                <td className="text-right tabular-nums">{n.last3}/{n.last5}/{n.last10}</td>
                <td className="text-xs">{n.last_paper ? core.pshort(n.last_paper) : "never"}{n.papers_since_last ? ` (${n.papers_since_last} ago)` : ""}</td>
                <td><Trend v={n.recent} /></td>
                <td className="text-right text-xs tabular-nums">{n.exact_repeat_questions}/{n.concept_repeat_questions}</td>
                <td>{pn && <ProbBar p={pn.probability} />}</td>
                <td>{pn && <CategoryBadge c={pn.category} />}</td>
                <td className="text-right tabular-nums">{pn?.expected_count.toFixed(1)}</td>
                <td>{pn && <ConfidenceBadge c={pn.confidence} />}</td>
                {level === "subtopic" && <td>{pn && <TierBadge t={pn.tier} />}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        <Explain items={[
          ["Share", "Questions in this node ÷ all questions analysed × 100."],
          ["Within parent", "Share of the parent subject (for topics) or topic (for subtopics)."],
          ["Appearance rate", "Papers with at least one question from this node ÷ papers analysed × 100."],
          ["Avg/paper", "Total questions ÷ number of papers analysed."],
          ["Consec.", "Number of times the node appeared in two consecutive papers."],
          ["Repeats", "Questions in exact-repeat groups / in conceptual-repeat groups (lower bound)."],
          ["P(next)", "Model estimate of the probability of at least one question in the next paper. This is not the same as historical share."],
          ["Exp.", "Expected number of questions in a 150-question paper."],
        ]} />
      </div>
    </div>
  );
}
