# Political contributions: independent 2025 returns

Prepared from CRA forms for issue #43, without accessing the engine, its tests or
other agents' answers. People and receipts are invented. All people are single,
Saskatchewan residents all year, under 65, with eligible contributions and no
advantage. Return 01 is complete; other returns use `compare: "listed"` and include
every changed line through T1 row 167. Unchanged lines come from our original
return 02. Return 15 also adds a $6,000.00 RPP deduction and reworks its effects.
The combined interest/political return is `../interest/06-interest-and-both-political.json`.

Sources checked **2026-12-22**:

- [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 8, line 41000 worksheet.
- [5008-D](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), page 3, line 73 worksheet.
- [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 4–8, and [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3.
- [Saskatchewan guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html), saved 2025 copy: official political receipts require contributions of at least $25. Its political section uses outdated row numbers; the fixtures use the printed 2025 SK428 row 73.

Federal contributions **at least $1,275** use the direct $650 maximum, without
worksheet rows. Saskatchewan contributions must be **more than $1,275** to bypass
the worksheet. Exactly $1,275.00 uses its third column: $525.00 × printed 33.33%
= $174.9825, rounded to $174.98, plus $475.00 = **$649.98**. The coordinator
confirmed this distinction and corrected issue #43. Printed percentage-only rows
are omitted; multiplication workings cite them. Rounding follows DECISIONS.md.

Coordinator decision: a positive Saskatchewan eligible total below $25 is not
refused. Calculate the worksheet and ask the person to check the receipt in the
checklist, since an advantage can reduce an eligible amount below $25. These
fixtures do not model that case. Case 17 replaces the provisional one-cent SK
receipt with federal $0.01 and Saskatchewan $25.00, with no advantage.

Downloaded source record (not committed private material):
`/Users/rajpatel/Main/Project/canadian-tax-engine/private/cra-2025/` contains
`5008-d-25e.pdf`, `5008-d-25e-p1.txt` through `-p3.txt`, and
`manifest-5008-d.json`. PDF SHA-256:
`70ac7a8e1e7e4b24ac59e529e898e607548f3a19ca27dbdb9213d951849ac276`.
Text extraction used macOS PDFKit; its reading order is not layout-preserving,
as recorded in the manifest. Two retrieval attempts were used for this PDF.

| File | Coverage | Outcome |
| --- | --- | --- |
| 01-both-complete | Both governments, first columns, cent rounding; complete return | Owing $2,215.58 |
| 02-federal-400 | Federal first-column upper boundary | Owing $2,084.57 |
| 03-federal-400-plus-cent | Federal second column, one cent above boundary | Owing $2,084.56 |
| 04-federal-750 | Federal second-column upper boundary | Owing $1,909.57 |
| 05-federal-750-plus-cent | Federal third column, one cent above boundary | Owing $1,909.57 |
| 06-federal-maximum | Federal $1,275 direct maximum | Owing $1,734.57 |
| 07-federal-above-maximum | Federal $1,275.01 direct maximum | Owing $1,734.57 |
| 08-sk-400 | Saskatchewan first-column upper boundary | Owing $2,084.57 |
| 09-sk-400-plus-cent | Saskatchewan second column, one cent above boundary | Owing $2,084.56 |
| 10-sk-750 | Saskatchewan second-column upper boundary | Owing $1,909.57 |
| 11-sk-750-plus-cent | Saskatchewan third column, one cent above boundary | Owing $1,909.57 |
| 12-sk-1275-third-column | Exactly $1,275 retains worksheet and $649.98 credit | Owing $1,734.59 |
| 13-sk-above-maximum | $1,275.01 bypasses worksheet for $650 | Owing $1,734.57 |
| 14-both-over-maximum | $2,000 to each government | Owing $1,084.57 |
| 15-low-tax-both-floor-zero | Positive federal $628.21 and SK $256.36 each exhausted by $650 credit | Nil $0.00 |
| 16-zero-contributions | Zero entries leave contribution/worksheet lines blank | Owing $2,384.57 |
| 17-federal-cent-sk-receipt | Federal one cent; SK $25 receipt | Owing $2,365.81 |
| 18-both-below-maximum | Both $1,274.99 use third columns | Owing $1,084.61 |

Across this folder and `../interest/`, a separate second pass from inputs using
integer cents and exact rational arithmetic checked all **930 monetary entries**,
plus counts, the exact BPA ratio and worksheet-skip paths. It did not load the
first-pass transcription ledger or an engine. Scratch files are not committed.
All 20 existing top-folder format tests pass; the format test was unchanged.
The full suite was not run because the independence restriction excludes the
engine and its tests. New-item integration and independent reviewer approval
remain with the coordinator and reviewer.
