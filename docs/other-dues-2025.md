# Other union and professional dues, 2025

Issue #80 adds `otherDues: { amount: "100.00", meetsConditions: true }`, or `null` for none.
The amount is the eligible total paid in 2025 outside all entered T4 box 44 amounts, including
GST/HST already on the receipts. A missing section, amount or yes/no answer is invalid. Zero
with either answer behaves exactly like no claim. A positive amount with a false answer is
unsupported, with a reason and no estimate. See the [employee GST/HST rebate](employee-gst-2025.md) for professional dues with tax shown on the receipt. Trade-union dues are exempt.

## Sources checked 2026-12-23

- [CRA line 21200](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-21200-annual-union-professional-like-dues.html), page dated 2026-01-20: categories, exclusions, GST/HST and duplicate receipts. It has no year-specific amount; the entry explicitly uses 2025.
- [Folio S2-F2-C1](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-2-employers-employees/folio-2-employment-expenses/income-tax-folio-s2-f2-c1-employee-professional-membership-other-dues.html), effective 2025-07-15: paragraphs 1.2, 1.4-1.5, 1.17-1.24.
- [5000-R E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), visually checked pages 4-6: row 39, totals and medical threshold.
- [T691 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), visually checked pages 1, 3-6 and 8: minimum tax.
- [5000-S6 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), visually checked pages 2-4: CWB working and adjusted net income.
- [5000-D1 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), visually checked page 9: refundable medical supplement.
- [5008-C E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), visually checked pages 1-2: Saskatchewan tax and medical threshold.

Four web lookups (including one failed URL check and one repeat to verify the link); PDFs were read from the saved 2025 package. No 2026 amount is used.
There is no new percentage, fixed limit or income cap for the dues deduction. Existing T691
data are independently checked in `tests/data/other-dues-2025.test.ts`: 50% add-back (row 79),
$177,882 exemption (row 94), 20.5% tax (row 96), and 50% of net non-refundable credits (row 98).

## Question compared with CRA text

The exported amount question and condition list are asserted in full in the item tests.
These are attestations about the eligible amount; BrightTax does not infer eligibility from
its size or reject matching receipt/T4 amounts, since separate payments can be equal.

| Question sentence or list item | CRA basis |
| --- | --- |
| Enter 2025 dues outside entered box 44; include GST/HST on receipts; zero if none | Line 21200 opening, GST/HST paragraph and duplicate-claim note |
| Answer yes only when applicable conditions hold; no when unsure and check with CRA/issuer | Input guidance; uncertainty must not silently become eligibility |
| Relates to employment; reasonable in the circumstances | Line 21200 opening; folio 1.2(c), (e) |
| Paid in 2025, or paid for you and reported as income | Line 21200 opening; folio 1.2(b). Employer-paid taxable dues are not wrongly excluded |
| No reimbursement or entitlement to reimbursement | Folio 1.2(d), applied to other dues by 1.17 |
| Dues needed for union/public-servant membership; association primarily improves members' employment/working conditions; collective-agreement withholding for non-members | Line 21200 category 1; folio 1.18-1.19 |
| Professional board dues required under provincial/territorial law | Line 21200 category 2 |
| Annual professional membership dues or required professional/malpractice insurance | Line 21200 category 3; folio 1.2(a), 1.4 and 1.23(b) |
| Parity/advisory/similar-body dues required under provincial/territorial law | Line 21200 category 4; folio 1.20 |
| No initiation fees, licences, special assessments or non-operating charges | Line 21200 exclusions; folio 1.4 and 1.23-1.24 |
| No pension/annuity/other insurance or benefit-plan charges; professional/malpractice exception retained | Line 21200 pension exclusion; folio 1.23(a)-(b) |
| Professional dues exclude examination, tuition/training, pre-membership student, record-check, mess and firearm-practice fees | Folio 1.5 and 1.22; these are not claims under line 21200 |
| Receipts, no duplicate box 44 amount or duplicate claim; keep receipts | Line 21200 receipt-based claim and duplicate-claim note |

The CRA permits a receipt-based claim and does not require a T4. Therefore an empty T4 list
does not block dues, but the employment connection and all other conditions still apply.
Employment income without a T4 and self-employment remain separately blocked.

## Lines, safeguards and interactions

`otherDues` feeds 21200. Its added calculation consumes every T4 and receipt feed, retains
the full printed row-39 label, and leaves the existing T4-only working unchanged. With no
T4 and no positive receipt amount it stays blank. The existing totals read 21200 and carry
it through 23300, signed 23400, floored 23600, 26000 and the final refund/balance.

Combined dues use BigInt until proven safe. The coordinator authorized a general guard
immediately before 23300: it uses every actual calculated component, including future
20805 and later deductions, with no changed formula or duplicated tax calculation. Both
guards return a clean field error, without any typed value. The numeric representation
limit is not presented as a CRA limit.

T691 directly names **21200** in Part 1 row 51. It is already `used`; no `stops` row is
opened. Through 23300, dues change **23400, 23600 and 26000**, represented by signed row 1.
They can change **33800** (BPA and medical credits) and **35000** (total credits), reaching
Part 1 row 98 and Part 2 row 2, and **40400** (taxable-income tax), reaching Part 2 row 1.
Existing **34900** can change when the donation net-income limit changes, affecting row 99.
All these are already `used`. Part 3 regular tax and Part 5 continue to refuse
a return owing minimum tax, including one-cent boundaries and negative net income.

CWB working income stays unchanged (Schedule 6 rows 1-6); adjusted net income falls (rows
7-15), potentially increasing CWB. Medical credit thresholds use the lower 23600, while
the refundable supplement's earned-income test explicitly subtracts 21200. Tests cover
both sides of its $4,390 boundary and its phase-out, as well as final refund/balance effects.

The independent hand-worked return and external review are separate work. T1 21200 was
already in `WORKED_OUT` because T4 box 44 was supported; this item adds no new printed line.
No files under `tests/returns/other-dues/` were read or written.
