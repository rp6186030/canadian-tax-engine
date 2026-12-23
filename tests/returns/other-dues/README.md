# Dues paid outside a T4 — issue #80

These six invented 2025 Saskatchewan returns use listed comparisons. Each person
is single, has no dependants and worked all year. The receipts cover eligible,
unreimbursed annual dues paid in 2025, including applicable GST/HST. No receipt
duplicates a payroll deduction. Nobody claims a GST/HST rebate.

| Case | T1 21200 | T1 26000 | T691 Part 1 row 93 | Result |
| --- | ---: | ---: | ---: | ---: |
| 01 Receipts only | $375.00 | $44,210.00 | $44,605.00 | Refund $1,044.12 |
| 02 Receipts plus box 44 | $1,150.25 | $53,334.75 | $54,167.38 | Owing $72.32 |
| 03 RRSP and dues | $425.00 | $57,210.00 | $57,705.00 | Refund $666.29 |
| 04 Half-cent | $235.96 | $59,199.04 | $59,599.52 | Owing $380.20 |
| 05 Canada workers benefit | $540.10 | $30,184.90 | $30,592.45 | Refund $1,153.26 |
| 06 Interest and donations | $410.35 | $53,545.15 | $53,997.83 | Owing $389.79 |

In 03, after enhanced CPP, deducting only dues leaves $59,010.00 and deducting
only the RRSP contribution leaves $57,635.00. Together they bring income below
$57,375.00. Schedule 7 page 1 directs the full contribution straight to 20800
because none of the completion conditions apply.

In 04, SK428 row 6 is $5,736.04 × 12.5% = $717.005, rounded to $717.01.
In 05, Schedule 6 uses gross wages for working income and net income after
dues and enhanced CPP for the reduction. In 06, the gift is below the revised
75% limit and only Schedule 9 row 22 enters the top-up worksheet.

For T691, the only adjustments are dues (row 51) and enhanced CPP (row 58).
Rows 78–80 add back half their combined amount to taxable income. Row 93
stays below the $177,882.00 exemption on row 94 in every case, so row 95 is
zero and no minimum tax is owed.

The first pass used decimal arithmetic. A separate scratch script recalculated
all 600 listed amounts from the inputs with integer cents and exact fractions,
including the Schedule 8 split of box 16. Both passes follow the half-up
rounding decision in DECISIONS.md. No engine results were used.

## CRA sources checked 2026-12-23

- [Line 21200](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-21200-annual-union-professional-like-dues.html) and [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 3–6, and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [Schedule 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf), page 1, and [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), pages 2–5.
- [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf), pages 1–2, and [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 1 and 7.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3, and [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Part 1.

When adding these returns, Opus left out rows that are blank here and were written as zero (T1 25700
and 41600, and row 2 of the line 34990 worksheet when there is no donation). No amount changed.
