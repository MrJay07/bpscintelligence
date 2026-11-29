"use client";
import { ANode, Analytics, Meta, PNode, Predictions, paperShort, useAnalytics, useMeta, usePredictions } from "./data";

export type Core = { meta: Meta; an: Analytics; pr: Predictions; node: (level: string, key: string) => ANode | undefined; pnode: (level: string, key: string) => PNode | undefined; pshort: (pid: string) => string };

export function useCore(): { core: Core | null; error: string | null } {
  const m = useMeta(), a = useAnalytics(), p = usePredictions();
  const error = m.error || a.error || p.error;
  if (!m.data || !a.data || !p.data) return { core: null, error };
  const meta = m.data, an = a.data, pr = p.data;
  const amap = new Map(an.nodes.map((n) => [`${n.level}|${n.key}`, n]));
  const pmap = new Map(pr.nodes.map((n) => [`${n.level}|${n.key}`, n]));
  return {
    core: {
      meta, an, pr,
      node: (l, k) => amap.get(`${l}|${k}`),
      pnode: (l, k) => pmap.get(`${l}|${k}`),
      pshort: (pid) => paperShort(pid, meta.papers),
    },
    error: null,
  };
}

/** Per-paper share series (%) of a node, normalised by paper size. */
export function shareSeries(core: Core, n: ANode) {
  return n.by_paper.map((v, i) => +((100 * v) / (core.an.papers[i].questions_in_data || 150)).toFixed(2));
}

export function reason(n: PNode, nPapers: number) {
  const parts = [`asked in ${n.papers_appeared}/${nPapers} papers (${n.appearance_rate}%)`, `${n.last5} question(s) in the last 5 papers`];
  parts.push(n.papers_since_last === 0 ? "asked in the most recent paper" : n.papers_since_last >= nPapers ? "never asked" : `last asked ${n.papers_since_last} paper(s) ago`);
  const comp = [["long-term", n.p_base], ["recent", n.p_recent5], ["recency-weighted", n.p_ewma], ["recurrence-gap", n.p_gap]] as const;
  const hi = [...comp].sort((a, b) => b[1] - a[1])[0];
  parts.push(`strongest signal: ${hi[0]} (${(hi[1] * 100).toFixed(0)}%)`);
  return parts.join("; ");
}

