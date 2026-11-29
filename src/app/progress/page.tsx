"use client";
import { useMemo, useRef } from "react";
import Link from "next/link";
import { useCore } from "@/lib/core";
import { SUBJECT_SHORT, download, questionsToMarkdown, useQuestions } from "@/lib/data";
import { Progress, dueDate, useStore } from "@/lib/store";
import { Card, ErrorBox, Loading, Note, PageHeader, Stat } from "@/components/ui";
import { Lines, VBar } from "@/components/charts";
import { useTopic } from "@/components/TopicDrawer";

export default function MyProgress() {
  const { core, error } = useCore();
  const { data: qs } = useQuestions();
  const store = useStore();
  const { open } = useTopic();
  const file = useRef<HTMLInputElement>(null);
  const v = useMemo(() => {
    if (!core) return null;
    const subjects = core.meta.taxonomy.map((s) => {
      const keys = s.topics.flatMap((t) => t.subtopics.map((st) => `${s.id}/${t.id}/${st.id}`));
      const c = keys.filter((k) => store.p.topicStatus[k] === "completed").length;
      const ip = keys.filter((k) => store.p.topicStatus[k] === "in_progress").length;
      return { name: SUBJECT_SHORT[s.id], Completed: c, "In progress": ip, "Not started": keys.length - c - ip };
    });
    const acc: Record<string, { c: number; t: number }> = {};
    const qmap = new Map((qs || []).map((q) => [q.id, q]));
    Object.entries(store.p.attempts).forEach(([id, att]) => {
      const q = qmap.get(id); if (!q) return;
      const k = `${q.s}/${q.t}/${q.st}`; acc[k] = acc[k] || { c: 0, t: 0 };
      const last = att[att.length - 1]; acc[k].t++; if (last.ok) acc[k].c++;
    });
    const weak = Object.entries(acc).filter(([, x]) => x.t >= 3 && x.c / x.t < 0.6).sort((a, b) => a[1].c / a[1].t - b[1].c / b[1].t);
    const wrong = (qs || []).filter((q) => { const a = store.p.attempts[q.id]; return a && !a[a.length - 1].ok; });
    const tests = [...store.p.tests].reverse().map((t, i) => ({ name: `#${i + 1}`, "Accuracy %": t.correct + t.wrong ? +((100 * t.correct) / (t.correct + t.wrong)).toFixed(1) : 0 }));
    const due = Object.entries(store.p.revision).map(([k, r]) => ({ k, due: dueDate(r) })).sort((a, b) => a.due - b.due);
    return { subjects, acc, weak, wrong, tests, due };
  }, [core, qs, store.p]);
  if (error) return <ErrorBox error={error} />;
  if (!core || !v) return <Loading />;
  const name = (k: string) => core.pnode("subtopic", k)?.name ?? k;
  const attempts = Object.values(store.p.attempts).flat();
  const totalSubs = core.pr.nodes.filter((n) => n.level === "subtopic").length;
  const completed = Object.values(store.p.topicStatus).filter((s) => s === "completed").length;
  function importFile(f: File) {
    f.text().then((t) => { try { store.replaceAll(JSON.parse(t) as Progress); alert("Progress imported."); } catch { alert("Not a valid progress file."); } });
  }
  return (
    <div className="space-y-5">
      <PageHeader title="My Preparation Progress" desc="Topic completion, test performance, weak areas, incorrect questions and spaced-revision reminders. Everything is stored in this browser (localStorage); export a backup regularly."
        right={<div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => download("bpsc-progress-backup.json", JSON.stringify(store.p, null, 1), "application/json")}>⬇ Export backup</button>
          <button className="btn" onClick={() => file.current?.click()}>⬆ Import</button>
          <input ref={file} type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
          <button className="btn" onClick={() => confirm("Erase all progress in this browser?") && store.reset()}>Reset</button>
        </div>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Subtopics completed" value={`${completed}/${totalSubs}`} hint={`${((100 * completed) / totalSubs).toFixed(0)}%`} tone="good" />
        <Stat label="Questions attempted" value={Object.keys(store.p.attempts).length} hint={`${attempts.length} attempts`} />
        <Stat label="Overall accuracy" value={attempts.length ? `${((100 * attempts.filter((a) => a.ok).length) / attempts.length).toFixed(1)}%` : "-"} />
        <Stat label="Tests taken" value={store.p.tests.length} />
        <Stat label="Bookmarks" value={store.p.bookmarks.length} hint={`${store.p.topicBookmarks.length} topics`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Subject-wise syllabus progress"><VBar data={v.subjects} bars={[{ key: "Completed", color: "#16a34a" }, { key: "In progress", color: "#f59e0b" }, { key: "Not started", color: "#cbd5e1" }]} stacked height={300} /></Card>
        <Card title="Test accuracy over time">{v.tests.length ? <Lines data={v.tests} lines={[{ key: "Accuracy %", color: "#3b6fe0" }]} unit="%" /> : <p className="muted">No tests yet. <Link className="underline" href="/practice/">Take a practice test</Link>.</p>}</Card>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Weak areas" subtitle="Subtopics with at least 3 attempted questions and under 60% accuracy (latest attempt per question)">
          {v.weak.length ? <ul className="space-y-1 text-sm">{v.weak.map(([k, x]) => <li key={k}><button className="hover:text-brand-600" onClick={() => open(k)}>{name(k)}</button> <span className="text-rose-600">{x.c}/{x.t} ({((100 * x.c) / x.t).toFixed(0)}%)</span></li>)}</ul> : <p className="muted">No weak areas detected yet.</p>}
        </Card>
        <Card title="Revision reminders" subtitle="Spaced intervals of 1, 3, 7, 14, 30 and 60 days after each 'Mark revised'">
          {v.due.length ? <ul className="space-y-1 text-sm">{v.due.slice(0, 25).map(({ k, due }) => <li key={k} className={due <= Date.now() ? "font-semibold text-rose-600" : ""}><button onClick={() => open(k)}>{name(k)}</button> · due {new Date(due).toLocaleDateString()}</li>)}</ul> : <p className="muted">Mark topics as revised (topic page or Revision Notes) to schedule reminders.</p>}
        </Card>
      </div>
      <Card title={`Incorrect questions (${v.wrong.length})`} right={<button className="btn" disabled={!v.wrong.length} onClick={() => download("bpsc-incorrect-questions.md", questionsToMarkdown(v.wrong, "My incorrect questions", core.meta.papers))}>⬇ Download</button>}>
        {v.wrong.length ? <ul className="ml-5 list-disc space-y-1 text-sm">{v.wrong.slice(0, 50).map((q) => <li key={q.id}>{q.q.slice(0, 140)} <b className="text-emerald-700">→ {q.at}</b></li>)}</ul> : <p className="muted">None so far.</p>}
        <p className="muted mt-2">Retest them from <Link className="underline" href="/practice/">Practice → Weak-area test</Link>, or filter the <Link className="underline" href="/pyq/">PYQ Explorer</Link> by "Answered wrong".</p>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Bookmarked questions" right={<button className="btn" disabled={!store.p.bookmarks.length} onClick={() => download("bpsc-bookmarks.md", questionsToMarkdown((qs || []).filter((q) => store.p.bookmarks.includes(q.id)), "My bookmarked questions", core.meta.papers))}>⬇ Download</button>}>
          <ul className="ml-5 list-disc text-sm">{(qs || []).filter((q) => store.p.bookmarks.includes(q.id)).slice(0, 40).map((q) => <li key={q.id}>{q.q.slice(0, 120)}</li>)}</ul>
          {!store.p.bookmarks.length && <p className="muted">Use ☆ on any question to bookmark it.</p>}
        </Card>
        <Card title="Bookmarked topics & my notes">
          <ul className="space-y-1 text-sm">{store.p.topicBookmarks.map((k) => <li key={k}><button className="hover:text-brand-600" onClick={() => open(k)}>★ {name(k)}</button></li>)}</ul>
          <div className="mt-3 space-y-1 text-sm">{Object.entries(store.p.notes).filter(([, t]) => t.trim()).slice(0, 30).map(([k, t]) => <div key={k}><b>{k.includes("/") ? name(k) : k}:</b> {t}</div>)}</div>
        </Card>
      </div>
      <Note>Progress lives only in this browser. Clearing site data or switching device loses it unless you export a backup.</Note>
    </div>
  );
}
