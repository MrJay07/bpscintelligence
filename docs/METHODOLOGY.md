# Methodology

## 1. Extraction (pipeline/extract_lines.py, parse_questions.py)

* The source PDF is born-digital (no OCR needed). PyMuPDF yields every visual line with position and font weight.
* Layout rules: subject banner (bold, size ≥ 40), chapter heading (bold, 20–40), section heading (bold roman numeral
  + upper-case title), question stem (bold `n.` at the column margin x≈72/309.6), options (non-bold `(a)`–`(e)`,
  several per line allowed), exam tags (bold, e.g. `64th BPSC(Pre) 2018-19`), answer (`Ans. (x):` + explanation).
* Numbering in the book has typos and restarts, so a new question is accepted only if a **structural look-ahead**
  finds options or an exam tag before the next `Ans.` line.
* Edge cases handled: justified text splitting `Ans.` and `(d):` across lines, a tag and answer on one line, tags
  broken across lines (`48` + `th-52th BPSC (Pre)`), stray tags inside explanations, two-column reading order.

## 2. Dataset construction & quality control (build_dataset.py)

* Stable IDs: `Q` + chapter sequence + printed number (suffix `b`, `c` … if the book reuses a number).
* Scope: a record is *prelims* if any exam tag is a BPSC Prelims paper. ADEO / Special-Teacher-only records are kept but excluded.
* **Cross-listing removal:** same paper + token-Jaccard(stem+options) ≥ 0.85 + same correct answer → duplicate printing.
* **Exact repetition:** different papers, stem Jaccard ≥ 0.80 (or full-text ≥ 0.70) and same/similar answer.
* **Conceptual repetition:** stem Jaccard ≥ 0.50 and same answer, or ≥ 80% containment of the shorter stem + same
  answer; a *superlative guard* blocks pairs that differ in words like largest/smallest/first/north. Tokens are
  lower-cased, light-stemmed and stop-word filtered. Results are **lower bounds** (paraphrases are missed).
* **Flags:** missing answer, `Ans. (*)`, multiple accepted answers, deleted by BPSC, disputed, explanation naming a
  different option, figure-dependent, garbled maths layout, missing tag, non-contiguous options.
* **Answer status:** `source_book_key` or `source_book_key_needs_review`. There are fields for official keys, but none were supplied.

## 3. Syllabus mapping (taxonomy.py, classify.py)

* Hierarchy: 7 official heads (GS1–GS7) → 9 subjects that don't overlap → topics → subtopics → concept keywords.
* Score per candidate subtopic = 3·(stem keyword hits) + 2·(answer hits) + 1·(option hits) + 0.25·(explanation hits, max 4).
* Candidates come from the book's section. If none match, the classifier tries the whole subject, then the current-affairs
  subtopics (the book's "Miscellaneous" sections hold UN, appointment and sports items), and finally keeps the section default (flagged).
* **Bihar routing:** if the stem names a Bihar entity, the question moves to the Bihar branch of its subject.
  `is_bihar_specific` (stem / Regional-GK chapter) and `is_bihar_connected` (stem or answer) are overlapping flags.
* Question format (statement, match, chronology, assertion-reason, fill-blank, odd-one-out, direct), knowledge type
  (factual / conceptual / application), location- and data-based flags all come from transparent regex rules.
* `difficulty_estimate` is **rule-based** (format, 5 options, answer = "none/more than one", length, prior repetition).
  There is no candidate-response data, so it is not an empirical difficulty.

## 4. Historical analytics (analytics.py)

For every area, subject, topic and subtopic:

* Historical Share (%) = node questions ÷ total questions × 100
* Appearance Rate (%) = papers with ≥ 1 node question ÷ papers × 100
* Average Question Frequency = node questions ÷ papers
* min/max per paper, consecutive appearances, longest streak, last paper, papers since last, mean recurrence gap,
  last 3/5/10 totals, exact/concept repeat counts, share within parent.
* Trends use per-paper **share** (normalises the 100-question 38th paper). A change smaller than max(1 question/paper,
  25% of the node's mean) is labelled *stable*, to avoid reading trends into noise.

## 5. Prediction engine (predict.py)

**Target A — P(node gets ≥ 1 question in the next paper).** Components, each fitted only on earlier papers:

| Component | Formula |
|---|---|
| base | (k + 1) / (n + 2), Laplace-smoothed appearance rate |
| recent5 | same, over the last 5 papers |
| ewma | exponentially weighted appearance (half-life h), shrunk toward base |
| gap | pooled empirical P(appear \| papers-since-last bucket, base-rate band) |

Weighted model = convex blend; weights and h chosen by grid search to minimise Brier score on **validation** targets
(papers 11–20). Selected: base 0.6, recent 0.1, ewma 0.1, gap 0.2, h = 1.5 papers.

**Target B — expected count.** share = λ·EWMA(share, h) + (1 − λ)·mean share; count = share × 150. Selected h = 1.5,
λ = 0.75 by validation MAE. The 80% range is the node's empirical 10th–90th percentile of backtest residuals.
Subject counts are rounded by largest remainder so they total 150.

**Validation protocol.** Rolling origin: for T = 10…26, train on papers 1…T and predict paper T+1. Papers 11–20 are
validation, papers 21–27 are the untouched test set. Reported metrics: Brier, log loss, precision/recall/F1 at P ≥ 0.5,
expected calibration error with reliability bins, MAE of counts, per-level and per-subject breakdowns, against
historical-frequency and recent-trend baselines.

**Test-set results (papers 21–27):**

| Level | Brier: baseline | recent-5 | weighted |
|---|---|---|---|
| subject | 0.0071 | 0.0243 | **0.0047** |
| topic | 0.1174 | 0.1294 | **0.1141** |
| subtopic | 0.2057 | 0.2082 | **0.2020** |

Count MAE (questions per paper), test: subject: baseline 3.58, recent-5 **2.54**, weighted 2.71; topic: 1.67 / **1.48** / 1.51.
The weighted model is best for probabilities. For subject counts the simple recent-5 mean did slightly better on the
test papers; this is reported as is.

**Categories:** Very High ≥ 85%, High 65–85%, Moderate 40–65%, Low < 40%.
**Confidence:** High = the node's own backtest Brier ≤ 0.10 with ≥ 10 historical questions; Medium = ≤ 0.20 with ≥ 4; else Low.

**Factors not included in the probability.** Official syllabus changes, live current-affairs relevance, "conceptual
importance" and cross-topic links can't be measured reliably from PYQs alone, so they are left out. Bihar relevance,
repetition and current-affairs share feed only the separately-labelled **Study Priority Index**
(0.45·P + 0.25·min(1, expected/3) + 0.10·Bihar share + 0.10·min(1, 3·repetition share) + 0.10·current share).
It is a ranking aid, not a probability.

**Tiers (Must-Study):** Tier 4 = current-affairs-driven subtopics; otherwise Tier 1 if P ≥ 0.85 or expected ≥ 2,
Tier 2 if P ≥ 0.60, else Tier 3.

## 6. Limitations

1. One secondary source; no original papers or official keys.
2. 27 papers: subtopic probabilities are mostly Medium or Low confidence; concept-level output is recurrence evidence, not probability.
3. Keyword mapping: ~90% subtopic accuracy on a 30-question spot-check; 2.7% of questions kept the book-section default.
4. Repetition detection is lexical (lower bound).
5. The 5-option format appears in the 60th-62nd to 68th papers as printed; the 69th–71st are printed with 4 options. Verify against originals.
