# Capital gains and losses for 2025 · #90

Eight invented returns for single adults resident in Saskatchewan throughout the year,
with no dependants, foreign income, disability claim or prior minimum tax. Each sale
meets the conditions in #90. The T4 amounts cover twelve months of CPP eligibility.
Each net income exceeds the Schedule 6 page 3 basic CWB limit of $37,742.00.

I worked from the printed forms without using the engine. A separate integer-cent
script started from the inputs and checked all 816 amounts and the one exact ratio,
including line identities and the final balances. Neither scratch calculation is
committed. Each file uses `"compare": "listed"`. The payroll inputs reconcile to
Schedule 8 and T2204, so there are no overpayment claims. Percentage rows appear
in the workings. A blank source contributes nothing to an addition.

| Return | What to check | Schedule 3 line 19900 | T691 Part 1 row 93 | T1 outcome |
| --- | --- | ---: | ---: | ---: |
| 01 | Listed shares and employment | $2,000.00 | $53,767.50 | Refund $995.23 |
| 02 | Two share sales, bonds and crypto | $4,100.00 | $57,967.50 | Refund $466.79 |
| 03 | Net loss, blank 12700 | −$2,050.00 | $49,767.50 | Refund $1,495.23 |
| 04 | T5 boxes 13 and 18, no dispositions | $1,825.20 | $53,830.75 | Refund $935.73 |
| 05 | Three gains of $100.01 | $150.02 | $50,067.53 | Refund $1,457.73 |
| 06 | Full RRSP deduction and second federal bracket | $12,500.00 | $71,767.50 | Owing $1,090.81 |
| 07 | Mutual fund units, no T4 | $49,950.00 | $99,900.00 | Owing $8,102.23 |
| 08 | Reduced federal basic personal amount | $49,950.00 | $249,363.00 | Owing $22,653.76 |

In 03 the loss stays on Schedule 3. In 04 only box 18 enters line 17400.
Box 13 goes through the line 12100 worksheet. In 05 row 24 takes half of
$300.03 once. The project rounds the half-cent up. In 06 the $3,000.00
contribution is fully deducted under Schedule 7 page 1. Income after deductions
rises from $46,535.00 to $59,035.00 with the gain, crossing $57,375.00.

## Alternative minimum tax

For 01–07, Part 1 row 93 is taxable income plus the gain excluded from income
(row 23) and half the enhanced CPP deduction (row 80). In 03 the row 15
instruction sets row 23 to zero. In 05 the remainder is $300.03 less $150.02,
or $150.01. Each result is below the $177,882.00 exemption. Row 95 is zero
and the form stops there.

For 08, income before the taxable gain is $148,926.00. Including the gain puts
line 23600 inside the federal basic personal amount reduction range.

| T691 part and rows | Working for 08 |
| --- | --- |
| 1 · 1, 12, 13 | T1 26000 is $198,876.00. No property or partnership adjustments. |
| 1 · 15–20 | Schedule 3 line 19700 is $99,900.00. Rows 16–19 are zero, leaving $99,900.00 on row 20. |
| 1 · 21–23 | Subtract T1 12700 of $49,950.00. Row 20 is positive, so carry row 22 of $49,950.00 to row 23. |
| 1 · 27, 33, 34, 44 | $198,876.00 + $49,950.00 = $248,826.00. No other adjustments here. |
| 1 · 58, 63, 78–81 | T1 22215 is $1,074.00. Half is $537.00 on row 80. Row 81 repeats $248,826.00. |
| 1 · 82, 83, 93 | $537.00 + $248,826.00 = $249,363.00. No reductions on row 92. |
| 1 · 94–97 | ($249,363.00 − $177,882.00) × 20.5% = $14,653.61. |
| 1 · 98–103 | T1 33800 of $3,130.75 × 50% gives $1,565.38 on rows 98 and 102. Row 103 is $14,653.61 − $1,565.38 = $13,088.23. |
| 2 · 1–7 | $42,583.83 less $3,130.75 of federal credits gives $39,453.08. No carryover. |
| 3 · 1–6, 10, 15 | The 48% calculation on row 2 gives $18,937.48. Row 4 is zero for this resident. Regular net federal tax stays $39,453.08. |
| 4 · 11 | No foreign income or foreign tax. The special credit is zero. |
| 5 · 1–3, 4–6 | Net minimum tax is $13,088.23. Regular tax less zero surtax is $39,453.08. |
| 5 · 7–11 | Row 7 is max(0, $13,088.23 − $39,453.08) = $0.00. Rows 8–10 are zero. Row 11 is $0.00, so no alternative minimum tax is owed. |

## CRA forms checked 2026-12-23

The saved PDFs print “(25)”.

- [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf), pages 3–4, and [T5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf), boxes 13 and 18.
- [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8, and [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 1, 3 and 7.
- [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), page 3, and [Schedule 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf), page 1.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 3–6, and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3, and [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1–8.

Coordinator note (2026-12-23): the zero row T1 42200 was removed from the eight
files, because the project leaves it blank when no benefit is repaid. No amount
was changed.
