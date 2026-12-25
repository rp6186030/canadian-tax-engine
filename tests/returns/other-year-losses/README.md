# 2025 Saskatchewan returns for net capital losses of other years

Six invented returns for [issue #153](https://github.com/rp6186030/canadian-tax-engine/issues/153). All filers lived in Saskatchewan throughout 2025. The couple lived together all year and the other filers are single. The unused balances come from ordinary listed-share sales in 2024, with no earlier use of the balances. The 2024 and 2025 inclusion rates are both 50%, so the assessed amounts already use the correct rate. The filers chose the claims themselves. [CRA Guide T4037](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) · [CRA line 25300](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25300-net-capital-losses-other-years.html)

| Return | T1 12700 | T1 25300 | Unused loss | T1 23600 | T1 26000 | Outcome |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 01 Partial share loss claim | $13,000.00 | $9,750.00 | $5,250.00 | $62,535.00 | $52,785.00 | $682.73 refund |
| 02 Claim capped at the gain | $12,000.00 | $12,000.00 | $8,000.00 | $64,000.00 | $52,000.00 | $8,614.73 owing |
| 03 T5 box 18 only | $48,000.00 | $12,000.00 | $12,000.00 | $48,000.00 | $36,000.00 | $4,614.73 owing |
| 04 Senior with OAS and an age amount | $20,000.00 | $11,000.00 | $7,000.00 | $97,318.10 | $86,318.10 | $18,874.43 owing |
| 05 Couple with donations | $60,000.00 | $22,000.00 | $8,000.00 | $281,000.00 | $259,000.00 | $3,895.46 owing |
| 06 One cent above the minimum amount | $250,000.00 | $66,100.98 | $0.00 | $398,926.00 | $332,825.02 | $84,264.61 owing |

- Return 01's deduction takes taxable income below the $57,375.00 federal threshold and the $53,463.00 Saskatchewan threshold.
- Return 02 has $20,000.00 available and deducts the full $12,000.00 taxable gain. Taxable income is the $52,000.00 of Canadian interest.
- Return 03 reports $96,000.00 from T5 box 18 on Schedule 3 line 17400. Half enters T1 line 12700 and supports the $12,000.00 claim.
- Return 04 has $98,000.00 on T1 line 23400. The OAS worksheet takes 15% of the $4,546.00 excess over $93,454.00, so the $681.90 repayment enters T1 lines 23500 and 42200. The federal age amount uses $97,318.10 of net income and comes to $1,258.58. The Saskatchewan age amount is $0.00 and the senior supplementary amount is $2,028.00. All of those figures are the same with or without the $11,000.00 claim.
- Return 05's spouse has $56,000.00 of net income. The filer claims the couple's $12,500.00 in receipted cash donations and the spouse leaves those receipts off their own return. Schedule 9's $210,750.00 limit uses net income. The 33% tier uses taxable income. Without the $22,000.00 loss claim, the entire $12,300.00 above the first $200.00 qualifies for 33%. With the claim, $5,586.00 qualifies for 33% and $6,714.00 for 29%. The federal donation credit is $3,819.44 and the Saskatchewan credit is $1,804.50.
- Return 06 uses the entire assessed balance of $66,100.98. After the claim, regular federal tax exceeds the minimum amount by $0.01.

Each return uses `"compare": "listed"` and shows the working through refund or balance owing. Rows use the five-digit CRA code where printed and the form's row identifier elsewhere. The payroll schedules support the listed T1 and SK428 lines. Blank rows are omitted and calculated zeros are shown. A second script used exact integer-cent arithmetic to recalculate all 626 listed amounts and all six minimum-tax proofs from the inputs. Percentage results round half up to the nearest cent under the project's convention.

## Form T691 minimum tax

Part 1 row 1 copies T1 line 26000 and carries through to row 13. Row 15 copies Schedule 3 line 19700. Rows 16 to 19 are blank, so row 20 carries row 15. Row 21 copies T1 line 12700 and rows 22 and 23 show the part of the current gain excluded from regular taxable income. Row 27 adds it to row 13 and carries to rows 33 and 34.

On T691 page 3, line 67922 (row 42) is the regular loss deduction less the loss deductible for minimum tax. Under footnote (10), the ordinary 2024 share losses support the same deduction for minimum tax up to the amount claimed. Use the assessed half-rate amounts. Each difference is $0.00, row 43 is $0.00, and the claim stays in taxable income through row 44. Footnote (9) concerns partnership, farm and other non-capital losses. The T2209 page 4 note (3) also subtracts line 25300 in its foreign-tax-credit calculation. These filers have no foreign income or foreign tax credit. [Department of Finance explanatory notes on paragraph 127.52(1)(i)](https://fin.canada.ca/drleg-apl/2024/nwmm-amvm-0424-n-2-eng.html)

Amounts are in dollars. A dash marks an unused row. Where applicable, row 58 copies T1 22215, rows 63 and 78 carry it, and row 80 adds back half. Row 81 copies row 44. Rows 82 and 83 then carry row 80 plus row 81 to row 93 because row 92 is blank. The row 94 exemption is $177,882.00 for all six.

| Return | Row 1 | Rows 15 and 20 | Row 21 | Rows 22 and 23 | 67922 and row 43 | Rows 44 and 81 | Rows 58, 63 and 78 | Row 80 | Rows 82, 83 and 93 | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 52,785.00 | 26,000.00 | 13,000.00 | 13,000.00 | 0.00 | 65,785.00 | 465.00 | 232.50 | 66,017.50 | 0.00 |
| 02 | 52,000.00 | 24,000.00 | 12,000.00 | 12,000.00 | 0.00 | 64,000.00 | — | — | 64,000.00 | 0.00 |
| 03 | 36,000.00 | 96,000.00 | 48,000.00 | 48,000.00 | 0.00 | 84,000.00 | — | — | 84,000.00 | 0.00 |
| 04 | 86,318.10 | 40,000.00 | 20,000.00 | 20,000.00 | 0.00 | 106,318.10 | — | — | 106,318.10 | 0.00 |
| 05 | 259,000.00 | 120,000.00 | 60,000.00 | 60,000.00 | 0.00 | 319,000.00 | — | — | 319,000.00 | 141,118.00 |
| 06 | 332,825.02 | 500,000.00 | 250,000.00 | 250,000.00 | 0.00 | 582,825.02 | 1,074.00 | 537.00 | 583,362.02 | 405,480.02 |

Returns 01–04 stop at Part 1 row 95. Returns 05 and 06 continue to Part 5. There is no prior minimum-tax carryover, foreign tax credit, surtax payable or investment tax credit. Part 3 row 4 is zero for a Saskatchewan resident with no foreign business income.

| T691 part and rows | Working | Return 05 | Return 06 |
| --- | --- | ---: | ---: |
| 1 · 97 | Row 95 × 20.5% | 28,929.19 | 83,123.40 |
| 1 · 98 | T1 line 33800 × 50% | 1,054.01 | 1,482.09 |
| 1 · 99 | T1 line 34900 × 80% if claimed | 3,055.55 | — |
| 1 · 102 | Add applicable credits on rows 98 to 101 | 4,109.56 | 1,482.09 |
| 1 · 103 | Row 97 less row 102 | 24,819.63 | 81,641.31 |
| 2 · 1 | T1 line 40400 | 60,243.23 | 84,605.49 |
| 2 · 2 and 4 | T1 line 35000, with no dividend credit | 5,927.45 | 2,964.17 |
| 2 · 5 and 7 | Row 1 less row 4, with no carryover | 54,315.78 | 81,641.32 |
| 3 · 1, 6, 10 and 15 | Regular net federal tax carries from Part 2 row 7 | 54,315.78 | 81,641.32 |
| 4 · 11 | Special foreign tax credit | 0.00 | 0.00 |
| 5 · 1 and 3 | Net minimum tax payable before comparison with regular tax | 24,819.63 | 81,641.31 |
| 5 · 4 and 6 | Regular net federal tax, with zero surtax | 54,315.78 | 81,641.32 |
| 5 · 7 | Row 3 less row 6, floored at zero | 0.00 | 0.00 |
| 5 · 11 | Row 7 less the zero investment tax credit adjustment, floored at zero | 0.00 | 0.00 |

## CRA forms checked

Checked the saved official PDFs and their printed `(25)` edition marks on **2026-12-24**.

- T1, pages 3–8, and Federal Worksheet, pages 1, 2, 4 and 7. [5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- Schedule 3, pages 3–4, and T5, boxes 13 and 18. [5000-S3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) · [T5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf)
- Schedule 8, pages 3, 4 and 6, T2204, page 1, and Schedule 6, page 3. [5000-S8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) · [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf) · [5000-S6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf)
- Schedule 9, pages 1–2, SK428, pages 1–3, and Worksheet SK428, page 1. [5000-S9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf) · [5008-C](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) · [5008-D](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)
- Minimum tax, pages 1–8, and foreign tax credit, page 4. [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [T2209](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf)
