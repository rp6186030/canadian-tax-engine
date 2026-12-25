# Issue 48: tuition, training credit and student loan interest

Builder: Codex. Checked 2026-12-23. This is a build handoff, not independent approval.

## Second wording review, 2026-12-23

Pulled the branch containing the independently prepared returns without inspecting their files. The remaining changes are wording and tests only. Tuition and qualifying exam fees are combined for each institution's greater-than-$100 test. Courses now present the post-secondary and occupational routes as alternatives, explicitly require enrolment, and do not require the student to be currently working in the occupation. Employer payments and labour-force assistance apply to both fees; parental employer allowances and athlete assistance are explicitly tuition-only. Extra charges or study materials outside a clearly certified eligible total, and flight-training fees, route to the unresolved-eligibility answer rather than an improvised amount.

Before pushing, the complete exported prompts and their fixed-text snapshot were reread against these sources, paragraph by paragraph:

| Prompt portion | CRA check |
| --- | --- |
| Opening, previous balances, required personal use | 2025 Schedule 11 introduction and rows 9–17; folio 2.46–2.48 |
| Canadian institution threshold | Folio 2.2–2.3 and 2.41: combined eligible tuition and exam fees at each institution |
| Canadian course alternatives and occupational skills | Folio 2.3, 2.7(a)–(b), 2.8–2.9 |
| Exam purpose, recipients, admission and preparation exclusions | Folio 2.40–2.42 |
| Year, certified amount, refunds and documents | Folio 2.30 and 2.62–2.68 |
| Shared funding exclusions and tuition-only exclusions | Folio 2.7(c)–(f) versus 2.41 |
| Living costs, books, extra school or exam charges | Folio 2.34–2.37 and 2.43–2.45; unresolved extras explicitly stop |
| Flight-training special review | Folio 2.38–2.39; no generic claim for flight hours |
| Foreign university and commuter routes, documents and funding | Folio 2.10–2.20, 2.31–2.33 and 2.63 |
| Training credit and notice ceiling | 2025 CRA line 45350; Schedule 11 rows 1–6 |
| Transfer and enrolment prompts | 2025 Schedule 11 page 2 |
| Saskatchewan carryforward and prior residence | 2025 SK(S11), note and rows 1–8 |
| Student loan interest | 2025 CRA line 31900; no wording changes |
| Unresolved eligibility | Project refusal path; no unverified amount is estimated |

Complete snapshots now protect every exported eligibility prompt and both mandatory scope questions, including sentences previously tested only by fragments. Seven isolated wording mutations were caught by the snapshot assertions: rent allowed, uncertainty answered no, occupational skills narrowed to current use, parental exclusion extended to exams, flight-review sentence removed, uncertified extras allowed, and an otherwise untested carryforward sentence deleted. Explicit whole-instruction assertions also cover the two reported survivors. Snapshot updates require a source review, not automatic acceptance of changed wording.

Final `npm test`: both typechecks and all 1,285 tests in 33 files pass, including the integrated hand-worked tests. Six page-open operations were used in this follow-up; the 2025 schedules were read from saved official text. No calculation, rate, input shape or return fixture changed.

## Review corrections, 2026-12-23

The eligibility gaps described in the original build record below have now been addressed using [CRA Folio S1-F2-C2](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-2-students/income-tax-folio-s1-f2-c2-tuition-tax-credit.html), paragraphs 2.3–2.11, 2.17–2.20, 2.30–2.45 and 2.62–2.68. The folio is effective May 3, 2021 and specifies the relevant 2011-and-later and 2017-and-later rules; its obsolete tax-rate examples were not used. Canadian course and occupational requirements, excluded employer/government funding, professional exam requirements, and the certified eligible portion of receipts are explained separately. Foreign university and US-commuter routes have separate instructions, including duration exceptions, attendance, thresholds and documents. Unconfirmed special cases, including short-course exceptions needing individual confirmation and deemed-resident claims, must answer the new mandatory `questions.tuitionEligibilityUncertain` question yes and receive no estimate.

`questions.livedOutsideSaskatchewanAtEndOf2024` is required for every return, including `tuition: null`. Yes routes to the existing previous-province refusal regardless of current balances. The original residence field inside a non-null tuition entry is retained and still refuses a false answer. Entry producers must now supply both new questions; missing answers are invalid rather than silently defaulted by the engine.

The [2025 CRA line 45350 page](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45350-canada-training-credit.html), “What is the Canada training credit limit,” supplies the $5,000.00 lifetime ceiling, checked 2026-12-23. `trainingCreditLifetimeMaximum` in federal data validates the entered notice limit, including when no credit is claimed. An excessive limit is invalid, never capped. The actual notice limit still controls Schedule 11. No confirmed arithmetic was changed.

Schedule 11 uses codes 32000, 32001 and 32700 for printed rows 1, 7 and 24. Box 32005 is written only when checked; 32010 and 32020 only when their month counts are positive.

Validation after these corrections: TypeScript passes; `npm test` has 1,267 passing tests and only the expected hand-worked-return coverage failure. All six previously surviving mutations were rerun separately in a temporary copy containing only engine code, rate data and builder tests: all six now fail the intended assertions. This follow-up used eight page-open operations over two official URLs, with no search or additional source download. The independent returns were neither read nor changed. The other review remains pending.

The sections below preserve the original build record and its then-outstanding review items.

Implemented T1 31900, 32300 and 45350; SK428 58520 and 58560; Schedule 11 and Schedule SK(S11), including their unused amounts carried forward. Entries retain the exact issue shapes. `null` means none. A non-null tuition entry records enrolment and calculates mandatory use even when the student would prefer to save the amount. Student loan interest is the eligible amount the person chooses to claim, not an automatically optimized claim.

The coordinator authorized `engine/entry-error.ts` and a narrow catch in `engine/return.ts`. A claim above its calculated maximum returns `invalid` with that maximum and no result. Other errors still throw. No shared draft, section, reader, supporting-line or total-row implementation changed. No PR, issue comment or label was created.

## Figures copied from the 2025 forms

All seven values are in `data/2025/`, with their source and checked date, and independently asserted in `tests/data/tuition-2025.test.ts`.

| Figure | Value | Source |
| --- | --- | --- |
| Canadian institution fee threshold, strictly exceeded | $100.00 | [5000-S11 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf), page 1, line 1 |
| Canada training credit percentage | 50% | Same form, page 1, line 2 |
| Federal income threshold | $57,375.00 | Same form, page 1, line 11 |
| Federal tax divisor | 14.5% | Same form, page 1, line 11 |
| Current-year tuition transfer cap before personal use | $5,000.00 | Same form, page 2, line 21 |
| Saskatchewan income threshold | $53,463.00 | [5008-S11 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.pdf), page 1, line 2 |
| Saskatchewan tax divisor | 10.5% | Same form, page 1, line 2 |

The schedules' pages and T1 pages 5, 6 and 8 and SK428 page 2 were rendered from the 2025 PDFs and inspected. Division uses the project's exact-integer, nearest-cent rounding helper. Neither schedule subtracts student loan interest when finding tuition room: federal uses T1 row 101 and Saskatchewan uses SK428 row 38.

## Input checks and refusals

- Missing sections, incomplete fields, malformed or negative amounts, non-boolean answers and enrolment months outside 0 through 12 are invalid. Each month field is checked against its own printed maximum; no unverified combined-month limit was invented.
- A positive Canadian eligible-fee total of $100.00 or less is invalid. A higher aggregate cannot establish the per-institution condition, so the amount's question says to include only institutions whose eligible fees exceed $100.00.
- Training credit above the lesser of 50% of Canadian fees and the entered assessment limit is invalid. Foreign fees and unused tuition never enlarge that limit. A positive training claim outside the confirmed age range (26 through 65 at year-end) is unsupported; the existing age-credit scope also stops returns aged 65 or older.
- A transfer above Schedule 11 line 23 is invalid. Only current-year amounts can transfer; unused amounts are consumed first. The question requires one designated parent or grandparent and an authorized tuition certificate. Existing spouse/common-law restrictions remain.
- Living outside Saskatchewan on December 31, 2024 is unsupported. Even zero current federal and Saskatchewan carryforwards do not prove that SK(S11)'s special 2016-based calculation would be zero. The issue's inputs cannot establish an exception safely.
- Tuition transferred to the student, scholarship income, LLP transactions, disability credit claims, and other existing unsupported situations remain blocked by their separate questions. The impairment flag records enrolment information only.
- Invalid and unsupported returns have no numeric result. User-entered private text is not repeated in diagnostic messages. The calculated maximum is the only amount disclosed for an excessive claim.

## Minimum tax

None of the five new main-form lines is individually named on T691. T1 31900 and 32300 feed T1 33500 and 33800. T691 Part 1 row 98 already reads 33800 and applies the printed 50%. They also change 35000 (including any existing 34990 top-up), already read by T691 Part 2 row 2. That changes Parts 3 and 5 through the existing calculation. These paths are documented beside the existing `used` entries in `T691_T1_LINES`; no `stops` line needed implementation.

T1 45350 is a refundable credit after the minimum-tax check. SK428 58520 and 58560 do not change federal T691. No new off-return adjustment was identified on T691.

Tests prove both that an already-minimum-tax return remains refused with all new claims and that tuition can cause a previously supported return to be refused. In the latter case, invented employment of $400,000.00 and dues of $250,000.00 give $150,000.00 taxable income and $275,000.00 adjusted taxable income. With $120,000.00 tuition, the minimum amount is $9,933.19 and regular federal tax is $8,892.92 after the existing top-up credit, so the result is unsupported with no estimate.

## Sources and remaining eligibility review

Ten distinct official source lookups were used, including the unsuccessful archive request. Schedule 11 was revisited for visual capture. No additional lookup was made after the coordinator confirmed the limit.

1. [5000-S11 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf), both pages.
2. [Live P105](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/p105/p105-students-income-tax.html), now labelled **2026**. It supplied no unsupported 2025 eligibility rule or 2026 amount to this implementation.
3. [Line 31900](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31900-interest-paid-on-your-student-loans.html), explicitly tax year 2025: eligible loan laws, borrower requirement, payments by another person, current/prior five years, no double claim, oldest amounts first, private/consolidated/judgment exclusions.
4. [Line 45350](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45350-canada-training-credit.html), explicitly tax year 2025: residency, age, filing, positive assessment limit, eligible Canadian institutions/examination bodies, tuition eligibility and 50% limit. Initially opened through the CRA Canada training credit redirect.
5. [T2202 page](https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t2202.html): its current downloadable forms are 2026. No amount or eligibility rule was taken from those forms. Schedule 11 itself supplies the 2025 certificate and box references.
6. [5008-S11 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.pdf).
7. [5000-R E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf).
8. [5008-C E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf).
9. [T691 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf). Relevant credit rows on pages 5 and 6 inspected visually; text searched across the complete form for this item's lines.
10. Attempted `https://www.canada.ca/content/dam/cra-arc/formspubs/pub/p105/p105-25e.pdf`: HTTP 404. No further download was authorized.

The saved official 5000-D1 E (25) page 7 text also supplies the expected top-up calculation in the regression tests; it required no web lookup.

**Before merging, the independent reviewer must check the 2025 P105 and complete the tuition amount questions.** The coordinator explicitly directed the build to proceed with these gaps reported. The amount questions currently ask for eligible fees supported by the listed certificates, and include the conditions confirmed in the opened 2025 sources. They do not claim to give the complete P105 eligibility rules. These areas were not fully confirmed in a 2025 source:

- General Canadian tuition eligibility beyond the certificate and per-institution threshold, including the precise institution/course tests and any age or occupational-purpose conditions for non-post-secondary courses. The narrower training-credit institution conditions are confirmed separately.
- Foreign tuition institution, attendance, course-duration and degree requirements, correspondence/online attendance rules and the special rules for a student commuting to a United States institution. The live 2026 P105 discusses these; they were not adopted as 2025 rules.
- The full list of included and excluded tuition and ancillary charges, any applicable ancillary-fee limits, and licensing/certification examination eligibility and excluded costs.
- Fee reimbursement, employer payment, government assistance or training-program exclusions and any taxable-income exceptions.
- Any additional certificate, transfer or special-situation rules in the 2025 guide that are not printed on the opened 2025 schedules. The printed transfer cap, personal-use priority, prior-year exclusion, authorized transfer and allowed recipient relationship are implemented.

The builder did not inspect or change `tests/returns/students/` or open any `codex/returns-*` branch. Independent hand-worked returns and independent approval remain outstanding.

## Validation

`npm ci` completed before implementation. Final `npm test`: both TypeScript checks pass; 1,238 tests pass and the sole expected coverage test fails, naming only T1 31900, 32300 and 45350 and SK428 58520 and 58560 as awaiting independent hand-worked returns. The new test files contain 97 tests. They cover all new figures, limits and boundaries, zero and missing entries, malformed data, blocked situations, each new row's full label/working/source and wording branches, final balance/refund effects, and minimum-tax refusal. No expected answer was obtained from engine output.

Next step: independently verify the unresolved 2025 P105 eligibility conditions, complete the exported amount questions as needed, integrate the separately prepared hand-worked returns, run the full suite, and obtain a different agent's form-by-form review before Raj's approval.
