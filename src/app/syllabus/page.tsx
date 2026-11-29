"use client";
import { useState } from "react";
import { useCore } from "@/lib/core";
import { useStore } from "@/lib/store";
import { Card, CategoryBadge, ErrorBox, Loading, PageHeader, ProbBar, TierBadge } from "@/components/ui";
import { useTopic } from "@/components/TopicDrawer";

export default function Syllabus() {
  const { core, error } = useCore();
  const { open } = useTopic();
  const { p } = useStore();
  const [q, setQ] = useState("");
  const [openSet, setOpenSet] = useState<Set<string>>(new Set());
  if (error) return <ErrorBox error={error} />;
  if (!core) return <Loading />;
  const s = q.trim().toLowerCase();
  const match = (name: string) => !s || name.toLowerCase().includes(s);
  const toggle = (k: string) => setOpenSet((o) => { const n = new Set(o); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const statusDot = (k: string) => {
    const st = p.topicStatus[k];
    return <span title={st || "not started"} className={`inline-block h-2 w-2 rounded-full ${st === "completed" ? "bg-emerald-500" : st === "in_progress" ? "bg-amber-400" : "bg-slate-300"}`} />;
  };
  return (
    <div className="space-y-5">
      <PageHeader title="Complete BPSC Prelims Syllabus" desc="The official syllabus heads, broken into subjects, topics and subtopics, with live PYQ evidence at every level. Click any row for the full topic page. Low-frequency topics stay listed: nothing in the syllabus should be skipped."
        right={<input className="input w-72" placeholder="Search syllabus (e.g. Kosi, Panchayat)…" value={q} onChange={(e) => setQ(e.target.value)} />} />
      <Card title="Official syllabus heads (BPSC General Studies, Preliminary)" subtitle="Paraphrased from BPSC notifications. Check against the latest notification on bpsc.bihar.gov.in.">
        <div className="grid gap-2 md:grid-cols-2">
          {Object.entries(core.meta.areas).map(([k, v]) => {
            const n = core.node("area", k);
            return <div key={k} className="rounded-lg border border-slate-200 p-2 text-sm dark:border-slate-700"><span className="font-semibold">{k}</span> · {v}<div className="text-xs text-slate-500">{n?.total ?? 0} PYQs · {n?.share.toFixed(1) ?? 0}% of all</div></div>;
          })}
        </div>
      </Card>
      <div className="space-y-3">
        {core.meta.taxonomy.map((subj) => {
          const sn = core.node("subject", subj.id);
          const topics = subj.topics.filter((t) => match(t.name) || t.subtopics.some((st) => match(st.name)) || match(subj.name));
          if (!topics.length) return null;
          const isOpen = !!s || openSet.has(subj.id);
          return (
            <div key={subj.id} className="card !p-0">
              <button className="flex w-full items-center justify-between px-4 py-3 text-left" onClick={() => toggle(subj.id)}>
                <div><span className="mr-2 text-slate-400">{isOpen ? "▾" : "▸"}</span><span className="font-semibold">{subj.name}</span> <span className="text-xs text-slate-500">({subj.area})</span></div>
                <div className="text-sm text-slate-500">{sn?.total} PYQs · {sn?.share.toFixed(1)}%</div>
              </button>
              {isOpen && (
                <div className="border-t border-slate-100 px-4 pb-3 dark:border-slate-800">
                  {topics.map((t) => {
                    const tk = `${subj.id}/${t.id}`;
                    const tn = core.node("topic", tk);
                    return (
                      <div key={t.id} className="mt-3">
                        <div className="flex cursor-pointer items-center justify-between rounded-md bg-slate-50 px-2 py-1.5 dark:bg-slate-800/60" onClick={() => open(tk)}>
                          <div className="font-medium">{t.name}{t.bihar && <span className="chip ml-2 bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300">Bihar</span>}</div>
                          <div className="text-xs text-slate-500">{tn?.total ?? 0} Qs · {tn?.share_within_parent ?? 0}% of subject</div>
                        </div>
                        <table className="tbl mt-1">
                          <tbody>
                            {t.subtopics.filter((st) => match(st.name) || match(t.name) || match(subj.name)).map((st) => {
                              const k = `${tk}/${st.id}`;
                              const n = core.node("subtopic", k);
                              const pn = core.pnode("subtopic", k);
                              return (
                                <tr key={st.id} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => open(k)}>
                                  <td className="w-4">{statusDot(k)}</td>
                                  <td>{st.name}</td>
                                  <td className="w-20 text-right tabular-nums">{n?.total ?? 0} Qs</td>
                                  <td className="w-24 text-right text-xs text-slate-500">{n?.papers_appeared ?? 0}/{core.an.n_papers} papers</td>
                                  <td className="w-36">{pn && <ProbBar p={pn.probability} />}</td>
                                  <td className="w-24">{pn && <CategoryBadge c={pn.category} />}</td>
                                  <td className="w-48">{pn && <TierBadge t={pn.tier} />}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
