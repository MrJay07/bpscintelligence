# BPSC Prelims Intelligence, PYQ Analysis & Prediction Platform

An evidence-based research and preparation system for the **BPSC Combined Competitive (Preliminary) Examination**.
It turns a book of solved previous-year papers into a structured question database, maps every question onto the
BPSC Prelims syllabus, computes transparent statistics, and gives **backtested** probability estimates for the next paper.

> **Scope:** BPSC Prelims General Studies only (no Mains, Essay, Optional or Interview).
> **Honesty rules:** no fabricated PYQs or statistics; every number is computed from the database; historical
> frequency is kept separate from future probability; model performance is shown next to every prediction;
> AI-written notes and practice questions are labelled as such.

## What's inside

| Path | What it is |
|---|---|
| `pipeline/` | Python data pipeline (PDF → database → analytics → predictions → exports) |
| `pipeline/taxonomy.py` | Syllabus hierarchy (7 official heads → 9 subjects → 40 topics → 208 subtopics) + auditable keyword rules |
| `pipeline/exams.py` | Registry of the 27 Prelims papers (38th 1992-93 → 71st 2025) and the exam-tag parser |
| `content/` | AI-written study notes (14 priority subtopics) and 42 AI practice MCQs, labelled as AI-generated |
| `reports/PHASE1_DATA_AUDIT.md` | Phase-1 data audit (auto-generated) |
| `docs/METHODOLOGY.md` | Statistical & prediction methodology |
| `web/` | Next.js + TypeScript + Tailwind + Recharts website (static export) |
| `data/processed/` *(generated, git-ignored)* | `questions.jsonl`, `questions.csv`, `appearances.csv`, `bpsc_pyq.sqlite`, `analytics.json`, `predictions.json` |

## Quick start (Windows / PowerShell)

Requirements: Python 3.11+ with `pymupdf` (`pip install -r requirements.txt`), Node.js 18+.

```powershell
# 1. Build the database + analytics + predictions + website data from your copy of the PDF
$env:BPSC_SOURCE_PDF = "C:\Users\<you>\Downloads\BPSC General Studies Chapterwise Solved Papers (A.K. Mahajan).pdf"
python -I pipeline/run_all.py

# 2. Install and build the website
cd web
npm install
npm run build        # static site in web/out

# 3. Serve it locally
python -m http.server 3100 --directory out     # then open http://localhost:3100
# (or: npm run dev   for live development on http://localhost:3000)
```

The whole pipeline runs in about 40 seconds. Re-run it whenever new PYQ files are added (see *Adding new papers*).

## Website sections

1. Overview Dashboard (prediction panel up front) · 2. Complete Prelims Syllabus (searchable tree) ·
3. Subject-wise Analysis (9 dashboards) · 4. Topic-wise Analysis · 5. Historical PYQ Explorer (filters, practice mode, bookmarks, download) ·
6. Question Repetition · 7. Examination Trends (last 3/5/10/all) · 8. Future Predictions (probabilities, categories,
concept recurrence, backtest metrics, calibration) · 9. Expected Weightage · 10. Must-Study Concepts (Tier 1–4) ·
11. Bihar Special (incl. 38-district explorer) · 12. Current Affairs Intelligence · 13. Practice Tests (year-wise, topic-wise,
mock, weak-area, AI set) · 14. Revision Notes (PYQ-derived facts, confusable options, AI notes, spaced revision) ·
15. My Preparation Progress (status, weak areas, incorrect questions, reminders, export/import) · plus Methodology & Data Quality.

User progress is stored in the browser's `localStorage`; use **Export backup** on the Progress page to keep it safe.

## Key Phase-1 findings (see `reports/PHASE1_DATA_AUDIT.md`)

* 3,960 of 4,000 expected Prelims questions recovered (99.0%) across 27 papers; the book also mixes in Bihar ADEO and
  Special-Teacher 2026 questions, which are excluded.
* Printed page 102 is missing from the PDF (Modern History Q505–Q513).
* Answers are the **publisher's key**. 93 are flagged for review (deleted by BPSC, `Ans. (*)`, explanation contradicting the key, disputes).
* The book never merges repeated questions, so repeats are detected by text similarity (lower-bound counts).

## Adding new papers

1. Add the paper to `PRELIMS_PAPERS` in `pipeline/exams.py` (cycle, variant, year label, order, expected count).
2. If the new source has a different layout, add a parser (the stages after `parse_questions.py` only need the same
   record fields) and append its records before `build_dataset.py`.
3. Re-run `python -I pipeline/run_all.py` and rebuild the website. All statistics, backtests and predictions update automatically.

## Deployment

The site is fully static (`web/out`). It can be hosted on any static host (Netlify, Vercel static, GitHub Pages, S3).
**Before any public deployment** rebuild without the publisher's explanations, which are copyrighted:

```powershell
$env:BPSC_EXPORT_EXPLANATIONS = "0"; python -I pipeline/export.py; cd web; npm run build
```

Question text from BPSC papers and the derived statistics stay in; only the book's explanations are dropped.

## Copyright & data

`data/`, `web/public/data/` and the PDF are git-ignored because they're derived from a copyrighted book.
Regenerate them locally from your own copy. Keep the repository private if you commit generated data.
