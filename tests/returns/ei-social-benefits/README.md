# EI, workers' compensation and social assistance returns: 2025 Saskatchewan

Eight invented returns for issue #56, all `compare: listed`, with a working for every listed line, down to T1 row 167 and the refund or balance owing. They were worked from the 2025 CRA forms by an agent that is not building this item, without opening the builder's branch, the engine code for this item or any engine output, and the engine was not run on them. This is preparer checking, **not independent reviewer approval**.

Everyone is born in June 1990, single, without dependants, and a Saskatchewan resident all year. Each has one T4 with CPP and EI premiums, and all but return 07 also have tax withheld on the T4. There is no CPP or EI overpayment. No T4E has any of boxes 18, 21, 24, 26, 27, 30 or 36.

| Return | What it checks | T1 23500 | T1 row 167 |
| --- | --- | ---: | --- |
| 01-zero-rate | Ordinary EI at 0% with line 23400 above 82,125.00: nothing repaid. Boxes 17 and 20 are not added again | 0.00 | Owing 5,817.94 |
| 02-maternity-parental | Box 37 goes to 11905 and is not added to total income again | 0.00 | Owing 3,194.81 |
| 03-box15-smaller | 30%: box 15 (5,000.00) is less than the income over the threshold; box 14 is not used | 1,500.00 | Owing 3,971.89 |
| 04-excess-smaller | 30%: the income over the threshold (1,169.45) is less than box 15; 30% of it is a half cent | 350.84 | Owing 3,303.54 |
| 05-at-threshold | 30% with line 23400 exactly 82,125.00: no chart | 0.00 | Owing 5,776.76 |
| 06-compensation-assistance | Two T5007 slips with a job: lines 14400, 14500, 14700, deducted on 25000 | 0.00 | Owing 656.57 |
| 07-workers-benefit | EI is not working income but lowers the benefit through net income (CWB 763.42). 30% rate under the threshold: no chart | 0.00 | Owing 307.39 |
| 08-high-income | EI tax from boxes 22 and 23, RRSP, donations, reduced basic personal amount | 2,400.00 | Owing 979.62 |

## Which rows are listed

- A row with a five-digit CRA code uses the code; otherwise the printed row number or letter.
- Blank rows are left out, including totals that no filled row feeds. Rows worked out as zero stay.
- The repayment uses only the T4E chart (`T4E`, `Repayment chart`, rows 0 to 4). Row 4 goes to T1 23500 and 42200. T1 42200 is listed only when the chart is filled in.
- No `5000-D1` rows are listed for line 23500 or line 25000, on the coordinator's decision for this issue. T1 page 4 and 5000-D1 page 2 also point to the line 23500 worksheet when line 23400 is over 82,125.00; with no OAS it gives the same amount. The line 25000 calculation is only for net federal supplements.
- Return 08 deducts all its RRSP contributions, within the limit, with no other Schedule 7 condition, so Schedule 7 is not completed (its page 1).

## Minimum tax

None owes minimum tax. On Form T691 Part 1, line 93 is taxable income plus 50% of the line 22215 deduction. Returns 01 to 07 are all below the 177,882.00 basic exemption (the highest is return 03, at 95,963.00), so line 95 is zero.

Return 08 is above it:

| T691 line | Amount | Working |
| ---: | ---: | --- |
| 1 | 184,526.33 | T1 26000 |
| 58, 63, 78 | 1,074.00 | T1 22215; no other adjustments |
| 80 | 537.00 | 1,074.00 x 50% |
| 93 | 185,063.33 | 184,526.33 + 537.00 |
| 95 | 7,181.33 | 185,063.33 - 177,882.00 |
| 97 | 1,472.17 | 7,181.33 x 20.5% |
| 98 | 1,587.29 | T1 33800 3,174.57 x 50% |
| 99 | 1,136.92 | T1 34900 1,421.15 x 80% |
| 103 | 0.00 | 1,472.17 - 2,724.21, floor zero |

## Second check

A separate script, not committed, started again from the JSON inputs with exact fraction arithmetic and integer cents, without using the first calculation. All 1,179 money entries matched, as did the list of rows in each return and the situation each return is meant to test. Percentage results are rounded half up to the cent, and the basic personal amount ratio is kept exact (DECISIONS.md).

## Sources

Checked 2026-12-23 against the saved official 2025 PDFs. The pages used were viewed as images and print "(25)".

- [T4E](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf), repayment chart and box notes.
- [T5007](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5007/t5007-fill-25e.pdf), box instructions.
- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8.
- [Federal worksheets, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 2, 3 and 7.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3.
- [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), pages 2–5.
- [Schedule 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf), page 1.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 3–6.
- [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf), both pages.
- [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Parts 1–3.
