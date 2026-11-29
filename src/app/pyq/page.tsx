"use client";
import { useMemo, useState } from "react";
import { download, questionsToMarkdown, useMeta, useQuestions } from "@/lib/data";
import { useStore } from "@/lib/store";
import { ErrorBox, Loading, PageHeader, Select } from "@/components/ui";
import { QuestionCard } from "@/components/QuestionCard";

const PAGE = 25;

export default function PyqExplorer() {
  const { data: meta } = useMeta();
  const { data: qs, error } = useQuestions();
  const { p } = useStore();
  const [f, setF] = useState({ paper: "all", subject: "all", topic: "all", subtopic: "all", diff: "all", fmt: "all", bihar: "all", ca: "all", repeat: "all", mine: "all", text: "" });
  const [page, setPage] = useState(0);
  const [practice, setPractice] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => { setF((o) => ({ ...o, [k]: v, ...(k === "subject" ? { topic: "all", subtopic: "all" } : k === "topic" ? { subtopic: "all" } : {}) })); setPage(0); };
  const subj = meta?.taxonomy.find((s) => s.id === f.subject);
  const top = subj?.topics.find((t) => t.id === f.topic);
  const order = useMemo(() => new Map((meta?.papers || []).map((x) => [x.paper_id, x.order])), [meta]);
  const list = useMemo(() => {
    if (!qs) return [];
    const t = f.text.trim().toLowerCase();
    return qs.filter((q) =>
      (f.paper === "all" || q.p.includes(f.paper)) && (f.subject === "all" || q.s === f.subject) && (f.topic === "all" || q.t === f.topic) &&
      (f.subtopic === "all" || q.st === f.subtopic) && (f.diff === "all" || q.d === f.diff) && (f.fmt === "all" || q.f === f.fmt) &&
      (f.bihar === "all" || (f.bihar === "yes" ? q.b : !q.b)) && (f.ca === "all" || (f.ca === "current" ? q.c : !q.c)) &&
      (f.repeat === "all" || (f.repeat === "exact" ? q.er : f.repeat === "concept" ? q.cg : !q.cg)) &&
      (f.mine === "all" || (f.mine === "bookmarked" ? p.bookmarks.includes(q.id) : f.mine === "wrong" ? (p.attempts[q.id] || []).some((a) => !a.ok) : !(p.attempts[q.id] || []).length)) &&
      (!t || q.q.toLowerCase().includes(t) || q.at.toLowerCase().includes(t) || Object.values(q.o).some((o) => o.toLowerCase().includes(t))))
      .sort((a, b) => (order.get(b.p[0]) ?? 0) - (order.get(a.p[0]) ?? 0));
  }, [qs, f, p, order]);
  const byId = useMemo(() => new Map((qs || []).map((q) => [q.id, q])), [qs]);
  if (error) return <ErrorBox error={error} />;
  if (!qs || !meta) return <Loading what="question database" />;
  const shown = list.slice(page * PAGE, (page + 1) * PAGE);
  const opt = (pairs: [string, string][]) => [{ value: "all", label: "All" }, ...pairs.map(([value, label]) => ({ value, label }))];
  return (
    <div className="space-y-4">
      <PageHeader title="Historical PYQ Explorer" desc={`Search and filter all ${qs.length.toLocaleString()} unique BPSC Prelims questions. Each one shows its original wording, options, the publisher's answer and explanation, syllabus mapping, similar PYQs and its source page.`}
        right={<div className="flex gap-2">
          <button className={practice ? "btn-primary" : "btn"} onClick={() => setPractice((x) => !x)}>{practice ? "Practice mode: ON" : "Practice mode"}</button>
          <button className="btn" onClick={() => download("bpsc-pyq-selection.md", questionsToMarkdown(list, "BPSC PYQ selection", meta.papers))}>⬇ Download ({list.length})</button>
        </div>} />
      <div className="card grid gap-2 md:grid-cols-3 xl:grid-cols-6">
        <Select label="Paper" value={f.paper} onChange={set("paper")} options={opt(meta.papers.map((x) => [x.paper_id, x.label]))} />
        <Select label="Subject" value={f.subject} onChange={set("subject")} options={opt(meta.taxonomy.map((s) => [s.id, s.name]))} />
        <Select label="Topic" value={f.topic} onChange={set("topic")} options={opt((subj?.topics || []).map((t) => [t.id, t.name]))} />
        <Select label="Subtopic" value={f.subtopic} onChange={set("subtopic")} options={opt((top?.subtopics || []).map((t) => [t.id, t.name]))} />
        <Select label="Difficulty (est.)" value={f.diff} onChange={set("diff")} options={opt([["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]])} />
        <Select label="Type" value={f.fmt} onChange={set("fmt")} options={opt([["direct", "Direct"], ["statement_based", "Statement-based"], ["match_the_following", "Match"], ["chronological_order", "Chronological"], ["assertion_reason", "Assertion-Reason"], ["fill_in_the_blank", "Fill blank"], ["odd_one_out", "Odd one out"]])} />
        <Select label="Bihar" value={f.bihar} onChange={set("bihar")} options={opt([["yes", "Bihar-specific"], ["no", "Non-Bihar"]])} />
        <Select label="Static / CA" value={f.ca} onChange={set("ca")} options={opt([["static", "Static GK"], ["current", "Current-linked"]])} />
        <Select label="Repetition" value={f.repeat} onChange={set("repeat")} options={opt([["exact", "Exact repeats"], ["concept", "Concept repeats"], ["none", "Not repeated"]])} />
        <Select label="My questions" value={f.mine} onChange={set("mine")} options={opt([["bookmarked", "Bookmarked"], ["wrong", "Answered wrong"], ["unattempted", "Unattempted"]])} />
        <input className="input md:col-span-2" placeholder="Search question, options or answer…" value={f.text} onChange={(e) => set("text")(e.target.value)} />
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="muted">{list.length.toLocaleString()} questions · page {page + 1} of {Math.max(1, Math.ceil(list.length / PAGE))}</span>
        <div className="flex gap-2">
          <button className="btn" disabled={page === 0} onClick={() => setPage((x) => x - 1)}>← Prev</button>
          <button className="btn" disabled={(page + 1) * PAGE >= list.length} onClick={() => setPage((x) => x + 1)}>Next →</button>
        </div>
      </div>
      <div className="space-y-3">
        {shown.map((q, i) => <QuestionCard key={q.id + (practice ? "-p" : "")} q={q} meta={meta} index={page * PAGE + i} byId={byId} practice={practice} />)}
      </div>
    </div>
  );
}
