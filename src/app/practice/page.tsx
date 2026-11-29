"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCore } from "@/lib/core";
import { Q, paperLabel, usePracticeAI, useQuestions } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Card, ErrorBox, Loading, Note, PageHeader, Select, Stat } from "@/components/ui";
import { QuestionCard } from "@/components/QuestionCard";

type Test = { name: string; items: Q[]; started: number };

function shuffle<T>(a: T[], seed = Date.now()): T[] {
  const x = [...a]; let s = seed % 2147483647;
  for (let i = x.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}

export default function Practice() {
  const { core, error } = useCore();
  const { data: qs } = useQuestions();
  const { data: ai } = usePracticeAI();
  const store = useStore();
  const [mode, setMode] = useState("year");
  const [paper, setPaper] = useState("BPSC_PRE_71");
  const [subtopic, setSubtopic] = useState("");
  const [size, setSize] = useState("50");
  const [test, setTest] = useState<Test | null>(null);
  const [done, setDone] = useState<null | { correct: number; wrong: number; skipped: number }>(null);
  const answers = useRef<Record<string, boolean>>({});
  const [, force] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!test || done) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [test, done]);

  const aiQs: Q[] = useMemo(() => (ai?.questions || []).map((x) => {
    const [s, t, st] = x.st.split("/");
    return { id: x.id, p: [], q: x.q, o: x.o, a: [x.a], at: x.o[x.a], as: "ai_generated", e: x.e, ar: "", s, t, st, k: [], f: "direct", kt: "factual", d: "medium", b: s === "HIS_BIH" || x.st.includes("BGEO") || x.st.includes("EBIE") ? 1 : 0, bc: 0, c: 0, er: null, cg: null, sim: [], fl: ["ai_generated"], src: [0, 0, "AI-generated practice set", null] };
  }), [ai]);
  const subOptions = useMemo(() => core ? core.pr.nodes.filter((n) => n.level === "subtopic" && n.historical_questions >= 3).sort((a, b) => a.name.localeCompare(b.name)).map((n) => ({ value: n.key, label: `${n.name} (${n.historical_questions})` })) : [], [core]);

  if (error) return <ErrorBox error={error} />;
  if (!core || !qs) return <Loading what="question bank" />;

  function start() {
    if (!core || !qs) return;
    let items: Q[] = []; let name = "";
    if (mode === "year") { items = qs.filter((q) => q.p.includes(paper)); name = `Year-wise: ${paperLabel(paper, core.meta.papers)}`; }
    else if (mode === "topic") { const k = subtopic || subOptions[0]?.value; items = shuffle(qs.filter((q) => `${q.s}/${q.t}/${q.st}` === k)); name = `Topic-wise: ${core.pnode("subtopic", k)?.name}`; }
    else if (mode === "mock") {
      const n = +size; const subj = core.pr.nodes.filter((x) => x.level === "subject");
      const tot = subj.reduce((s, x) => s + x.expected_count, 0);
      for (const sj of subj) {
        const want = Math.round((sj.expected_count / tot) * n);
        const pool = shuffle(qs.filter((q) => q.s === sj.key && q.as === "source_book_key"));
        const fresh = pool.filter((q) => !store.p.attempts[q.id]);
        items.push(...[...fresh, ...pool.filter((q) => store.p.attempts[q.id])].slice(0, want));
      }
      items = shuffle(items).slice(0, n); name = `Mock test (${items.length} Qs, weighted by predicted subject distribution)`;
    } else if (mode === "weak") {
      const wrong = qs.filter((q) => (store.p.attempts[q.id] || []).some((a) => !a.ok));
      items = shuffle(wrong).slice(0, +size); name = `Weak-area revision test (${items.length} previously-wrong Qs)`;
    } else { items = shuffle(aiQs); name = "AI-generated practice set (not PYQs)"; }
    answers.current = {}; setDone(null); setTest({ name, items, started: Date.now() }); window.scrollTo({ top: 0 });
  }
  function submit() {
    if (!test) return;
    const correct = Object.values(answers.current).filter(Boolean).length;
    const answered = Object.keys(answers.current).length;
    const res = { correct, wrong: answered - correct, skipped: test.items.length - answered };
    const bySub: Record<string, { c: number; t: number }> = {};
    test.items.forEach((q) => { if (!(q.id in answers.current)) return; const k = `${q.s}/${q.t}/${q.st}`; bySub[k] = bySub[k] || { c: 0, t: 0 }; bySub[k].t++; if (answers.current[q.id]) bySub[k].c++; });
    store.saveTest({ id: String(Date.now()), name: test.name, ts: Date.now(), total: test.items.length, ...res, durationSec: Math.round((Date.now() - test.started) / 1000), bySubtopic: bySub });
    setDone(res); window.scrollTo({ top: 0 });
  }
  const elapsed = test ? Math.round(((done ? now : now) - test.started) / 1000) : 0;
  const byId = new Map(qs.map((q) => [q.id, q]));
  return (
    <div className="space-y-5">
      <PageHeader title="Practice Tests" desc="Year-wise full papers, topic-wise drills, mock tests weighted by the predicted subject distribution, weak-area retests, and a clearly-labelled AI practice set. Every attempt is saved to your progress." />
      {!test && (
        <Card title="Create a test">
          <div className="flex flex-wrap items-end gap-3">
            <Select label="Mode" value={mode} onChange={setMode} options={[{ value: "year", label: "Year-wise PYQ paper" }, { value: "topic", label: "Topic-wise test" }, { value: "mock", label: "Mock test (predicted mix)" }, { value: "weak", label: "Weak-area / incorrect questions" }, { value: "ai", label: "AI-generated practice set" }]} />
            {mode === "year" && <Select value={paper} onChange={setPaper} options={core.meta.papers.map((p) => ({ value: p.paper_id, label: p.label }))} />}
            {mode === "topic" && <Select value={subtopic || subOptions[0]?.value} onChange={setSubtopic} options={subOptions} />}
            {(mode === "mock" || mode === "weak") && <Select label="Questions" value={size} onChange={setSize} options={["25", "50", "100", "150"].map((x) => ({ value: x, label: x }))} />}
            <button className="btn-primary" onClick={start}>Start test →</button>
          </div>
          {mode === "ai" && <div className="mt-3"><Note tone="ai">{ai?._label || "AI-generated questions"}. They are for practice only and are never counted in PYQ statistics.</Note></div>}
          {mode === "year" && <p className="muted mt-2">BPSC Prelims is 150 questions in 2 hours. Papers here may have a few questions missing where the source lacked them.</p>}
        </Card>
      )}
      {test && (
        <div className="sticky top-12 z-20 card flex flex-wrap items-center justify-between gap-3">
          <div><div className="font-semibold">{test.name}</div><div className="muted">{Object.keys(answers.current).length}/{test.items.length} answered · {Math.floor(elapsed / 60)}m {elapsed % 60}s</div></div>
          <div className="flex gap-2">
            {!done && <button className="btn-primary" onClick={submit}>Submit test</button>}
            <button className="btn" onClick={() => { setTest(null); setDone(null); }}>{done ? "New test" : "Abandon"}</button>
          </div>
        </div>
      )}
      {done && test && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Score" value={`${done.correct}/${test.items.length}`} tone="brand" />
          <Stat label="Accuracy (answered)" value={`${done.correct + done.wrong ? ((100 * done.correct) / (done.correct + done.wrong)).toFixed(1) : 0}%`} />
          <Stat label="Wrong" value={done.wrong} tone="warn" />
          <Stat label="Skipped" value={done.skipped} />
        </div>
      )}
      {test && (
        <div className="space-y-3">
          {test.items.map((q, i) => <QuestionCard key={q.id} q={q} meta={core.meta} index={i} byId={byId} practice onAnswered={(ok) => { answers.current[q.id] = ok; force((x) => x + 1); }} />)}
          {!done && <button className="btn-primary" onClick={submit}>Submit test</button>}
        </div>
      )}
    </div>
  );
}
