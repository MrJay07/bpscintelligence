"use client";
import { useEffect, useState } from "react";

// ---------- types (mirror pipeline/export.py) ----------
export type Paper = {
  paper_id: string; cycle: string; variant: string; year_label: string; order: number;
  expected_questions: number; is_prelims: boolean; label: string; note: string; questions_in_data?: number;
};
export type TaxSub = { id: string; name: string };
export type TaxTopic = { id: string; name: string; area: string; bihar: boolean; subtopics: TaxSub[] };
export type TaxSubject = { id: string; name: string; area: string; topics: TaxTopic[] };
export type Meta = { taxonomy: TaxSubject[]; areas: Record<string, string>; papers: Paper[]; source: string; explanations_included: boolean };

export type ANode = {
  level: "area" | "subject" | "topic" | "subtopic"; key: string; name: string; total: number; share: number;
  papers_appeared: number; appearance_rate: number; avg_per_paper: number; max_in_paper: number; min_in_paper: number;
  consecutive_appearances: number; longest_streak: number; last_paper: string | null; papers_since_last: number | null;
  mean_recurrence_gap: number | null; last3: number; last5: number; last10: number; appear_rate_last5: number;
  by_paper: number[]; slope_per_paper: number; long_term: string; recent: string; mean_share_last5: number;
  mean_share_prev5: number; exact_repeat_questions: number; concept_repeat_questions: number;
  bihar_specific_questions: number; share_within_parent?: number;
};
export type PatternRow = {
  paper: string; n: number; bihar_specific_pct: number; bihar_connected_pct: number; current_pct: number;
  five_option_pct: number; statement_match_chrono_pct: number; format: Record<string, number>;
  knowledge: Record<string, number>; difficulty: Record<string, number>; subjects: Record<string, number>;
  repeat_of_earlier_pct: number;
};
export type Concept = { concept: string; questions: number; papers: number; last_paper: string; papers_since_last: number; in_last5: number; subtopic: string; question_ids: string[] };
export type Analytics = {
  n_questions: number; n_papers: number; papers: Paper[]; nodes: ANode[]; pattern_by_paper: PatternRow[];
  windows: Record<string, { papers: string[]; subject_share: Record<string, number> }>; concepts: Concept[];
  distributions: Record<string, any>;
};
export type Metrics = { n: number; brier: number; log_loss: number; precision: number; recall: number; f1: number; ece: number; brier_climatology: number; calibration: { bin: string; n: number; mean_pred: number; observed: number }[] };
export type PNode = {
  level: "subject" | "topic" | "subtopic"; key: string; name: string; historical_questions: number; papers_appeared: number;
  appearance_rate: number; last3: number; last5: number; last10: number; papers_since_last: number; last_paper: string | null;
  p_base: number; p_recent5: number; p_ewma: number; p_gap: number; probability: number; category: string; confidence: string;
  node_backtest_brier: number | null; historical_avg: number; expected_count: number; range_80: [number, number];
  count_confidence: string; expected_count_rounded?: number; bihar_share?: number; repetition_share?: number;
  current_share?: number; study_priority_index?: number; tier?: number;
};
export type Predictions = {
  trained_on_papers: number; papers: string[]; next_paper_size_assumed: number;
  settings: { prob_half_life: number; prob_weights: Record<string, number>; count_half_life: number; count_lambda: number; validation_targets: number[]; test_targets: number[] };
  evaluation: Record<string, Record<string, Record<string, Metrics>>>;
  per_subject_subtopic_eval_test: Record<string, Record<string, Metrics>>;
  count_mae: Record<string, Record<string, Record<string, number>>>;
  per_subject_count_mae_test: Record<string, { weighted: number; base: number }>;
  nodes: PNode[]; disclaimer: string;
};
export type Q = {
  id: string; p: string[]; q: string; o: Record<string, string>; a: string[]; at: string; as: string; e: string;
  ar: string; s: string; t: string; st: string; k: string[]; f: string; kt: string; d: string; b: number; bc: number;
  c: number; er: string | null; cg: string | null; sim: string[]; fl: string[]; src: [number, number, string, string | null];
};
export type Revision = Record<string, {
  facts: { q: string; a: string; id: string; paper: string }[];
  traps: { distractor: string; in_question: string; in_id: string; correct_there: string; but_answer_of: string; answer_id: string }[];
  top_keywords: [string, number][]; top_answers: [string, number][]; bihar_questions: string[];
}>;
export type NoteAI = { title: string; explain: string; facts: string[]; traps: string[]; bihar: string; expect: string[]; revision: string[] };
export type NotesAI = { _label: string; notes: Record<string, NoteAI> };
export type PracticeAI = { _label: string; questions: { id: string; st: string; q: string; o: Record<string, string>; a: string; e: string }[] };
export type Audit = Record<string, any>;

// ---------- loader with module-level cache ----------
const cache: Record<string, Promise<any>> = {};
export function load<T>(name: string): Promise<T> {
  if (!cache[name]) {
    cache[name] = fetch(`/data/${name}.json`).then((r) => {
      if (!r.ok) throw new Error(`${name}.json: ${r.status}`);
      return r.json();
    });
  }
  return cache[name];
}

export function useJson<T>(name: string): { data: T | null; error: string | null } {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    load<T>(name).then((d) => live && setData(d)).catch((e) => live && setError(String(e)));
    return () => { live = false; };
  }, [name]);
  return { data, error };
}

export const useMeta = () => useJson<Meta>("meta");
export const useAnalytics = () => useJson<Analytics>("analytics");
export const usePredictions = () => useJson<Predictions>("predictions");
export const useQuestions = () => useJson<Q[]>("questions");
export const useRevision = () => useJson<Revision>("revision");
export const useNotesAI = () => useJson<NotesAI>("notes_ai");
export const usePracticeAI = () => useJson<PracticeAI>("practice_ai");
export const useAudit = () => useJson<Audit>("audit");

// ---------- helpers ----------
export const SUBJECT_COLORS: Record<string, string> = {
  HIS_IND: "#3b6fe0", HIS_BIH: "#e0663b", GEO: "#2a9d8f", POL: "#8e44ad", ECO: "#d4a017",
  SCI: "#16a34a", ENV: "#0ea5e9", CA: "#db2777", GMA: "#64748b",
};
export const SUBJECT_SHORT: Record<string, string> = {
  HIS_IND: "History (India)", HIS_BIH: "History (Bihar)", GEO: "Geography", POL: "Polity", ECO: "Economy",
  SCI: "Science", ENV: "Environment", CA: "Current Affairs", GMA: "Mental Ability",
};

export function paperShort(pid: string, papers?: Paper[]): string {
  const p = papers?.find((x) => x.paper_id === pid);
  if (!p) return pid.replace("BPSC_PRE_", "").replace(/_/g, "-");
  const v = p.variant === "re-exam" ? " Re" : p.variant === "cancelled" ? " (C)" : "";
  return `${p.cycle}${v}`;
}
export function paperLabel(pid: string, papers?: Paper[]): string {
  return papers?.find((x) => x.paper_id === pid)?.label ?? pid;
}
export function pct(x: number, d = 1) { return `${x.toFixed(d)}%`; }

export function subtopicName(meta: Meta | null, key: string): string {
  if (!meta) return key;
  const [s, t, st] = key.split("/");
  const subj = meta.taxonomy.find((x) => x.id === s);
  const top = subj?.topics.find((x) => x.id === t);
  if (st) return top?.subtopics.find((x) => x.id === st)?.name ?? key;
  if (t) return top?.name ?? key;
  return subj?.name ?? key;
}

export function download(filename: string, text: string, type = "text/markdown") {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function questionsToMarkdown(qs: Q[], title: string, papers?: Paper[]): string {
  const lines = [`# ${title}`, "", `_${qs.length} questions. Source answers = publisher's key (not official BPSC key)._`, ""];
  qs.forEach((q, i) => {
    lines.push(`**${i + 1}. ${q.q}**  `);
    Object.entries(q.o).forEach(([k, v]) => lines.push(`(${k}) ${v}  `));
    lines.push(`*Answer:* (${q.a.join(", ") || "*"}) ${q.at}  `);
    lines.push(`*Asked in:* ${q.p.map((p) => paperLabel(p, papers)).join("; ")}`, "");
  });
  return lines.join("\n");
}
