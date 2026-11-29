"use client";
import { useMemo, useState } from "react";
import { useCore } from "@/lib/core";
import { SUBJECT_COLORS, SUBJECT_SHORT, useQuestions } from "@/lib/data";
import { Card, CategoryBadge, ConfidenceBadge, ErrorBox, Loading, Note, PageHeader, ProbBar, Stat } from "@/components/ui";
import { HBar, VBar } from "@/components/charts";
import { useTopic } from "@/components/TopicDrawer";
import { QuestionCard } from "@/components/QuestionCard";

// 38 districts of Bihar (with common alternate spellings used in questions)
const DISTRICTS: [string, string][] = [
  ["Araria", "araria"], ["Arwal", "arwal"], ["Aurangabad", "aurangabad"], ["Banka", "banka"], ["Begusarai", "begusarai"],
  ["Bhagalpur", "bhagalpur"], ["Bhojpur (Arrah)", "bhojpur|arrah|ara\\b"], ["Buxar", "buxar"], ["Darbhanga", "darbhanga"],
  ["East Champaran (Motihari)", "east champaran|purvi champaran|motihari"], ["Gaya", "gaya"], ["Gopalganj", "gopalganj"],
  ["Jamui", "jamui"], ["Jehanabad", "jehanabad"], ["Kaimur (Bhabua)", "kaimur|bhabua"], ["Katihar", "katihar"],
  ["Khagaria", "khagaria"], ["Kishanganj", "kishanganj"], ["Lakhisarai", "lakhisarai"], ["Madhepura", "madhepura"],
  ["Madhubani", "madhubani"], ["Munger", "munger|monghyr"], ["Muzaffarpur", "muzaffarpur"], ["Nalanda", "nalanda|bihar ?sharif|rajgir"],
  ["Nawada", "nawada"], ["Patna", "patna|pataliputra|patliputra"], ["Purnia", "purnia|purnea"], ["Rohtas (Sasaram)", "rohtas|sasaram|dehri"],
  ["Saharsa", "saharsa"], ["Samastipur", "samastipur"], ["Saran (Chhapra)", "saran|chhapra|chapra|sonepur|sonpur"],
  ["Sheikhpura", "sheikhpura"], ["Sheohar", "sheohar"], ["Sitamarhi", "sitamarhi"], ["Siwan", "siwan"], ["Supaul", "supaul"],
  ["Vaishali (Hajipur)", "vaishali|hajipur"], ["West Champaran (Bettiah)", "west champaran|pashchim champaran|bettiah|valmiki"],
];

export default function Bihar() {
  const { core, error } = useCore();
  const { data: qs } = useQuestions();
  const { open } = useTopic();
  const [district, setDistrict] = useState<string | null>(null);
  const v = useMemo(() => {
    if (!core || !qs) return null;
    const b = qs.filter((q) => q.b);
    const perPaper = core.an.pattern_by_paper.map((r) => ({ name: core.pshort(r.paper), "Bihar-specific": Math.round((r.bihar_specific_pct * r.n) / 100) }));
    const bySubj = Object.entries(core.an.distributions.bihar_by_subject as Record<string, number>).map(([k, value]) => ({ name: SUBJECT_SHORT[k], value, key: k })).sort((a, b) => b.value - a.value);
    const subs = core.pr.nodes.filter((n) => n.level === "subtopic" && core.meta.taxonomy.some((s) => s.topics.some((t) => t.bihar && n.key === `${s.id}/${t.id}/${n.key.split("/")[2]}`))).sort((a, b) => b.probability - a.probability);
    const ent = new Map<string, { n: number; papers: Set<string>; key: string }>();
    b.forEach((q) => { const e = q.at.trim(); if (!e || /only|both|none|more than|above|^[\d\s,()&and]+$/i.test(e) || e.length > 50) return; const x = ent.get(e.toLowerCase()) || { n: 0, papers: new Set(), key: `${q.s}/${q.t}/${q.st}` }; x.n++; q.p.forEach((p) => x.papers.add(p)); ent.set(e.toLowerCase(), x); });
    const concepts = [...ent.entries()].filter(([, x]) => x.n >= 2).sort((a, b) => b[1].papers.size - a[1].papers.size || b[1].n - a[1].n).slice(0, 30);
    const dist = DISTRICTS.map(([name, pat]) => { const re = new RegExp(`\\b(?:${pat})`, "i"); const list = qs.filter((q) => re.test(q.q) || re.test(q.at)); return { name, list }; });
    return { b, perPaper, bySubj, subs, concepts, dist };
  }, [core, qs]);
  if (error) return <ErrorBox error={error} />;
  if (!core || !v) return <Loading what="Bihar intelligence" />;
  const n = core.an.n_questions;
  const sel = v.dist.find((d) => d.name === district);
  const byId = new Map((qs || []).map((q) => [q.id, q]));
  return (
    <div className="space-y-5">
      <PageHeader title="Bihar Special Intelligence Centre" desc="All Bihar-specific questions in one place: history, freedom struggle, geography, rivers, economy, polity, culture, protected areas and current developments. These questions overlap with subject totals." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Bihar-specific PYQs" value={v.b.length} hint={`${(100 * v.b.length / n).toFixed(1)}% of all questions`} tone="brand" />
        <Stat label="Bihar-connected (incl. answers)" value={core.an.distributions.bihar_connected} hint={`${(100 * core.an.distributions.bihar_connected / n).toFixed(1)}%`} />
        <Stat label="Avg per paper" value={(v.b.length / core.an.n_papers).toFixed(1)} hint={`last 5: ${(core.an.pattern_by_paper.slice(-5).reduce((s, r) => s + r.bihar_specific_pct * r.n / 100, 0) / 5).toFixed(1)}`} />
        <Stat label="History of Bihar (subject)" value={core.node("subject", "HIS_BIH")?.total} hint={`predicted next: ${core.pnode("subject", "HIS_BIH")?.expected_count.toFixed(1)}`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Year-wise Bihar-specific questions"><VBar data={v.perPaper} bars={[{ key: "Bihar-specific", color: "#e0663b" }]} /></Card>
        <Card title="Subject-wise distribution of Bihar questions"><HBar data={v.bySubj} color={(d) => SUBJECT_COLORS[d.key]} onClick={(d) => open(d.key)} /></Card>
      </div>
      <Card title="Predicted Bihar-specific question areas" subtitle="Subtopics in the Bihar branches of each subject, ranked by predicted probability">
        <div className="overflow-x-auto"><table className="tbl">
          <thead><tr><th>Subtopic</th><th>Subject</th><th className="text-right">Hist. Qs</th><th className="text-right">Last 5</th><th>P(≥1)</th><th>Category</th><th>Conf.</th><th className="text-right">Exp.</th></tr></thead>
          <tbody>{v.subs.map((x) => (
            <tr key={x.key} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => open(x.key)}>
              <td>{x.name}</td><td className="text-xs">{SUBJECT_SHORT[x.key.split("/")[0]]}</td><td className="text-right">{x.historical_questions}</td><td className="text-right">{x.last5}</td>
              <td><ProbBar p={x.probability} /></td><td><CategoryBadge c={x.category} /></td><td><ConfidenceBadge c={x.confidence} /></td><td className="text-right">{x.expected_count.toFixed(1)}</td>
            </tr>))}</tbody>
        </table></div>
      </Card>
      <Card title="Most repeated Bihar facts (answers asked ≥ 2 times)">
        <div className="flex flex-wrap gap-2">
          {v.concepts.map(([k, x]) => <button key={k} className="chip bg-orange-50 py-1 text-orange-800 hover:bg-orange-100 dark:bg-orange-950 dark:text-orange-200" onClick={() => open(x.key)}>{k} · {x.n}× in {x.papers.size} papers</button>)}
        </div>
      </Card>
      <Card title="District-wise knowledge explorer" subtitle="PYQs that mention each of Bihar's 38 districts (or its headquarters and landmarks) in the question or answer. Click a district.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {v.dist.map((d) => (
            <button key={d.name} onClick={() => setDistrict(d.name === district ? null : d.name)} className={`rounded-lg border px-2 py-1.5 text-left text-sm ${district === d.name ? "border-brand-500 bg-brand-50 dark:bg-brand-900/30" : "border-slate-200 dark:border-slate-700"}`}>
              <div className="font-medium">{d.name}</div><div className="text-xs text-slate-500">{d.list.length} PYQs</div>
            </button>
          ))}
        </div>
        {sel && (
          <div className="mt-4 space-y-3">
            <h3 className="font-semibold">{sel.name}: {sel.list.length} questions</h3>
            {sel.list.length === 0 && <Note>No PYQ mentions this district directly. It's still worth knowing its headquarters, rivers and notable features.</Note>}
            {sel.list.slice(0, 30).map((q) => <QuestionCard key={q.id} q={q} meta={core.meta} byId={byId} />)}
          </div>
        )}
      </Card>
    </div>
  );
}
