"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type Status = "not_started" | "in_progress" | "completed";
export type Attempt = { ok: boolean; chosen: string; ts: number };
export type TestResult = {
  id: string; name: string; ts: number; total: number; correct: number; wrong: number; skipped: number;
  durationSec: number; bySubtopic: Record<string, { c: number; t: number }>;
};
export type Progress = {
  version: 1;
  topicStatus: Record<string, Status>;
  bookmarks: string[];          // question ids
  topicBookmarks: string[];     // subtopic keys
  notes: Record<string, string>; // subtopic key or question id -> note
  attempts: Record<string, Attempt[]>;
  tests: TestResult[];
  revision: Record<string, { last: number; step: number }>; // spaced revision per subtopic
};

const KEY = "bpsc-prelims-progress-v1";
const EMPTY: Progress = { version: 1, topicStatus: {}, bookmarks: [], topicBookmarks: [], notes: {}, attempts: {}, tests: [], revision: {} };
export const REVISION_STEPS_DAYS = [1, 3, 7, 14, 30, 60];

type Ctx = {
  p: Progress;
  setStatus: (k: string, s: Status) => void;
  toggleBookmark: (id: string) => void;
  toggleTopicBookmark: (k: string) => void;
  setNote: (k: string, v: string) => void;
  recordAttempt: (id: string, chosen: string, ok: boolean) => void;
  saveTest: (t: TestResult) => void;
  markRevised: (k: string) => void;
  replaceAll: (p: Progress) => void;
  reset: () => void;
  ready: boolean;
};
const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [p, setP] = useState<Progress>(EMPTY);
  const [ready, setReady] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setP({ ...EMPTY, ...JSON.parse(raw) });
    } catch { /* storage unavailable: run in-memory */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ }
  }, [p, ready]);

  const upd = useCallback((fn: (d: Progress) => Progress) => setP((d) => fn(d)), []);
  const api = useMemo<Ctx>(() => ({
    p, ready,
    setStatus: (k, s) => upd((d) => ({ ...d, topicStatus: { ...d.topicStatus, [k]: s } })),
    toggleBookmark: (id) => upd((d) => ({ ...d, bookmarks: d.bookmarks.includes(id) ? d.bookmarks.filter((x) => x !== id) : [...d.bookmarks, id] })),
    toggleTopicBookmark: (k) => upd((d) => ({ ...d, topicBookmarks: d.topicBookmarks.includes(k) ? d.topicBookmarks.filter((x) => x !== k) : [...d.topicBookmarks, k] })),
    setNote: (k, v) => upd((d) => ({ ...d, notes: { ...d.notes, [k]: v } })),
    recordAttempt: (id, chosen, ok) => upd((d) => ({ ...d, attempts: { ...d.attempts, [id]: [...(d.attempts[id] || []), { ok, chosen, ts: Date.now() }] } })),
    saveTest: (t) => upd((d) => ({ ...d, tests: [t, ...d.tests].slice(0, 200) })),
    markRevised: (k) => upd((d) => {
      const cur = d.revision[k];
      const step = cur ? Math.min(cur.step + 1, REVISION_STEPS_DAYS.length - 1) : 0;
      return { ...d, revision: { ...d.revision, [k]: { last: Date.now(), step } } };
    }),
    replaceAll: (np) => setP({ ...EMPTY, ...np }),
    reset: () => setP(EMPTY),
  }), [p, ready, upd]);
  return <StoreCtx.Provider value={api}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("StoreProvider missing");
  return c;
}

export function dueDate(r: { last: number; step: number }) {
  return r.last + REVISION_STEPS_DAYS[r.step] * 86400000;
}
