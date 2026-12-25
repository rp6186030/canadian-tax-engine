# 2025 Saskatchewan support payment returns

These six invented returns use `"compare": "listed"` and go through T1 row 167.
The filers lived in Saskatchewan all year, had no current spouse or common-law
partner and separated from the relevant former partners before 2025. Support
was payable periodically under qualifying Canadian orders or agreements made
after April 1997. The parties lived apart, each agreement identified any spousal
support separately, and the recipients could use the payments as they chose.
The worker in return 06 had two separate agreements, one on each side.

T1 lines 21999 and 12799 record the actual payments made and received. Only
the deductible amount at line 22000 and the taxable amount at line 12800 feed
the income calculation. In return 02, the prior year's $7,150.00 of total
support covers that much of the $8,000.00 in child support due for tax purposes.
That leaves $850.00 to add to the $7,200.00 due for 2025, even though $650.00 of
the earlier payments was labelled spousal support. The $8,050.01 actually paid
leaves a one-cent deduction after the $8,050.00 child support amount.

In the CRA's example under “Priority of child support,” the recipient reports
$600.00 of spousal support although the payer covered only part of the child
support due. The rule on that page and the calculation in the folio give zero
for the same facts. Issue #162 leaves that recipient situation outside the
estimate. In these fixtures every recipient received at least the child
support amount due, so `ownSupportDue` is `null`.
For child support only, the CRA leaves the taxable or deductible field empty.

The parent in return 03 maintains a home for their six-year-old child, who has
no income or infirmity. The parent supports the child and is the only person
claiming the eligible dependant amount and the basic Canada workers benefit
(CWB) for that child. No one received advance CWB payments. Taxable spousal
support affects Schedule 6 row 15 through T1 line 23600. Schedule 6 row 5
counts the parent's wages as working income.

| Return | Support calculation or interaction | T1 result |
| --- | --- | ---: |
| 01-worker-pays-in-full | $14,400.00 paid, including $6,000.00 child support. Line 22000 is $8,400.00. | $2,563.31 refund |
| 02-worker-pays-in-part | $8,050.01 paid against $8,050.00 in current and uncovered prior child support. Line 22000 is $0.01. | $1,461.28 refund |
| 03-parent-receives-support-and-cwb | Of $11,290.25 received, $4,690.25 is taxable. Schedule 6 uses $31,964.80 of working income and $36,370.40 of adjusted net income. T1 line 45300 is $1,953.29. | $2,461.04 refund |
| 04-senior-pays-and-reduces-oas-repayment | Deducting $6,024.75 of spousal support reduces OAS repayment from $1,389.92 to $486.20. The reduced repayment enters both lines 23500 and 42200. | $5,131.35 owing |
| 05-spousal-support-and-interest | All $19,920.25 of support is taxable. The $102.38 of T5 interest is separate on line 12100. | $620.39 owing |
| 06-pays-one-partner-and-receives-from-another | $10,256.78 of taxable support received enters line 12800 and $7,432.21 paid enters line 22000. | $1,566.47 refund |

The returns keep calculated zeros and omit blank rows and totals without
filled inputs. T1 line 42200 is only filled for return 04. The five-digit CRA
field is used where the form supplies one, including Schedule 8 codes 50339,
50340 and 50341 and Schedule 6 codes 38108 and 38110.

## Minimum tax

T691 Part 1 row 1 uses T1 line 26000. It already reflects the taxable support
from T1 line 12800, the deduction from line 22000 and the OAS repayment on
line 23500 where applicable. T691 has no separate adjustment for these items.
Rows 12, 13, 27, 33 and 34 carry row 1 to row 44, which is copied to row 81.
For the four workers, row 58 takes the enhanced employment CPP deduction from
T1 line 22215, rows 63 and 78 carry it, and row 80 takes 50%. With row 92 blank,
rows 82, 83 and 93 carry the sum of rows 80 and 81. Row 95 subtracts the printed
basic exemption on row 94 and floors the result at zero. All six stop there
without minimum tax, so SK428 row 68 is blank.

Amounts are in dollars. A dash marks an inapplicable field. Negative amounts
on T1 row 167 are refunds.

| Return | 1 / 81 | 58 / 63 / 78 | 80 | 82 / 83 / 93 | 94 | 95 | T1 167 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 66459.75 | 854.57 | 427.29 | 66887.04 | 177882.00 | 0.00 | -2563.31 |
| 02 | 52921.41 | 499.21 | 249.61 | 53171.02 | 177882.00 | 0.00 | -1461.28 |
| 03 | 36370.40 | 284.65 | 142.33 | 36512.73 | 177882.00 | 0.00 | -2461.04 |
| 04 | 96209.15 | — | — | 96209.15 | 177882.00 | 0.00 | 5131.35 |
| 05 | 20022.63 | — | — | 20022.63 | 177882.00 | 0.00 | 620.39 |
| 06 | 55321.71 | 494.92 | 247.46 | 55569.17 | 177882.00 | 0.00 | -1566.47 |

## Sources and checks

Checked the saved official forms and their printed `(25)` marks on 2026-12-24.
Guide P102 was unavailable. The support calculations use the CRA line pages,
the folio and the decisions in [issue #162](https://github.com/rp6186030/canadian-tax-engine/issues/162).

- [Support payments received, lines 12799 and 12800](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/lines-12799-12800-support-payments-received.html) and [support payments made, lines 21999 and 22000](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-21999-22000-support-payments-made.html).
- [Amount you can claim or report, priority of child support](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments/what-amount-claim-report.html) and [Income Tax Folio S1-F3-C3](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c3-support-payments.html), paragraphs 3.3 and 3.16–3.18 and Example 1.
- [T1, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) and [Federal Worksheet 5000-D1, pages 1, 2, 4, 5 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf).
- [Schedule 5, pages 2–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) and [Schedule 6, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf).
- [Schedule 8, pages 3–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) and [T2204, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf).
- [SK428, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) and [Worksheet SK428, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf).
- [T691, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).

A separate Python calculation used integer cents and exact fractions to
verify all 774 listed amounts, four CPP month counts and six T691 calculations.
Both type checks and all 29 format tests passed. Engine comparison is pending
integration.
