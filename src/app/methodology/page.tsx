"use client";
import { useCore } from "@/lib/core";
import { useAudit } from "@/lib/data";
import { Card, ErrorBox, Loading, Note, PageHeader, Stat } from "@/components/ui";

export default function Methodology() {
  const { core, error } = useCore();
  const { data: audit } = useAudit();
  if (error) return <ErrorBox error={error} />;
  if (!core || !audit) return <Loading />;
  const s = core.pr.settings;
  return (
    <div className="space-y-5">
      <PageHeader title="Methodology & Data Quality" desc="How the data was extracted, cleaned, classified and modelled, and where its limits are." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Unique Prelims Qs" value={audit.unique_prelims_questions.toLocaleString()} hint={`of ${audit.expected_prelims_questions.toLocaleString()} expected`} />
        <Stat label="Coverage" value={`${((100 * audit.unique_prelims_questions) / audit.expected_prelims_questions).toFixed(1)}%`} tone="good" />
        <Stat label="Cross-listings removed" value={audit.cross_listed_duplicates} />
        <Stat label="Answers needing review" value={audit.answer_status.source_book_key_needs_review ?? 0} tone="warn" />
      </div>
      <Card title="1. Source & extraction">
        <ul className="ml-5 list-disc space-y-1 text-sm">
          <li>Source: <i>{audit.source}</i>, a born-digital PDF of {audit.pdf_pages} pages. No OCR was needed.</li>
          <li>Questions were parsed using the PDF's font and layout cues: bold numbered stems at the column margin, regular-weight options, bold exam tags and "Ans." lines. A look-ahead structural check handles the book's numbering typos and restarts ({audit.numbering_irregularities.length} irregularities found).</li>
          <li>Printed page 102 is missing from the PDF, so Modern History Q505–Q513 are absent.</li>
          <li>Non-Prelims papers mixed into the book (Bihar ADEO 2026, Special School Teacher 2026) were parsed but excluded.</li>
        </ul>
        <div className="mt-3 overflow-x-auto"><table className="tbl"><thead><tr><th>Paper</th><th className="text-right">Expected</th><th className="text-right">Found</th><th className="text-right">Missing</th></tr></thead>
          <tbody>{audit.papers.map((p: any) => <tr key={p.paper_id}><td>{p.label}</td><td className="text-right">{p.expected}</td><td className="text-right">{p.found}</td><td className={`text-right ${p.missing > 3 ? "font-semibold text-amber-600" : ""}`}>{p.missing}</td></tr>)}</tbody></table></div>
      </Card>
      <Card title="2. Quality control flags">
        <div className="grid gap-2 text-sm md:grid-cols-2">{Object.entries(audit.quality_flags as Record<string, number>).sort((a, b) => b[1] - a[1]).map(([k, n]) => <div key={k} className="flex justify-between rounded border border-slate-200 px-2 py-1 dark:border-slate-700"><code>{k}</code><span>{n}</span></div>)}</div>
        <p className="muted mt-2">Every answer is the <b>publisher's key</b>. No official BPSC keys were provided, so nothing is labelled "official" or "independently verified". The database has fields for both.</p>
      </Card>
      <Card title="3. Syllabus mapping">
        <ul className="ml-5 list-disc space-y-1 text-sm">
          <li>Hierarchy: 7 official syllabus heads → 9 subjects that don't overlap → topics → subtopics → concept keywords.</li>
          <li>Each question starts from the book's chapter and section, then auditable keyword rules (stem ×3, answer ×2, options ×1, explanation ×0.25) pick its subtopic.</li>
          <li>Questions whose <i>stem</i> names a Bihar entity move to the Bihar branch of their subject. "Bihar-specific" (stem) and "Bihar-connected" (answer) are overlapping flags.</li>
          <li>Keyword fallback (book default kept): {audit.classification_fallback} questions. A manual spot-check of 30 random questions found 27 correctly mapped.</li>
        </ul>
      </Card>
      <Card title="4. Statistics">
        <ul className="ml-5 list-disc space-y-1 text-sm">
          <li><b>Historical share</b> = questions in topic ÷ total questions × 100. <b>Appearance rate</b> = papers with the topic ÷ papers × 100. <b>Average frequency</b> = questions ÷ papers.</li>
          <li>Trends use per-paper share (this normalises the 100-question 38th paper). Changes smaller than about 1 question per paper are labelled "stable".</li>
          <li>Repetition: exact = high stem similarity and same answer, across different papers. Conceptual = moderate stem overlap and same answer, with a guard against different superlatives. Counts are lower bounds.</li>
        </ul>
      </Card>
      <Card title="5. Prediction engine">
        <ul className="ml-5 list-disc space-y-1 text-sm">
          <li>Target A: P(at least 1 question next paper). Components: Laplace-smoothed long-term rate, last-5 rate, an exponentially weighted rate (half-life {s.prob_half_life} papers), and a pooled recurrence-gap hazard.</li>
          <li>Blend weights were chosen by grid search to minimise the Brier score on validation papers only: base {s.prob_weights.base}, recent {s.prob_weights.recent5}, ewma {s.prob_weights.ewma}, gap {s.prob_weights.gap}.</li>
          <li>Target B: expected count = blended EWMA share (half-life {s.count_half_life}, λ = {s.count_lambda}) × 150. The 80% ranges are each node's empirical 10th–90th percentile backtest residuals.</li>
          <li>Validation is time-based (rolling origin), never random. Test-set results are shown on the Predictions page beside each prediction.</li>
          <li>Factors in the brief that can't be measured from PYQs alone (official syllabus changes, live current-affairs relevance) are <b>not</b> part of the probability. Bihar relevance, repetition and current-affairs share enter only the separately-labelled <b>Study Priority Index</b>: 45% probability, 25% expected count, 10% Bihar, 10% repetition, 10% current-affairs share.</li>
        </ul>
      </Card>
      <Card title="6. Limitations">
        <ol className="ml-5 list-decimal space-y-1 text-sm">
          <li>Single secondary source, with no original papers or official keys to cross-check.</li>
          <li>27 papers is a modest sample. Subtopic probabilities are mostly Medium or Low confidence.</li>
          <li>Difficulty is a rule-based estimate; no candidate-response data exists.</li>
          <li>Current-affairs linkage is inferred from wording and dates.</li>
          <li>The source shows 5-option questions from the 60th–62nd through the 68th paper but 4-option questions in the 69th–71st. Check this against the original papers before drawing conclusions.</li>
        </ol>
      </Card>
      <Note tone="warn">Copyright: the explanations come from the publisher's book. Keep them for personal study, and rebuild with <code>BPSC_EXPORT_EXPLANATIONS=0</code> before any public deployment.</Note>
    </div>
  );
}
