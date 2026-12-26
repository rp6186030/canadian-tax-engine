# Hand-worked 2025 Saskatchewan co-owned rentals

Six invented returns for [issue #225](https://github.com/rp6186030/canadian-tax-engine/issues/225). All six filers lived in Saskatchewan throughout 2025. They rented at market rates on long-term leases and provided basic services. Ownership and use stayed the same throughout the year. The spouses each paid for their own half of the property. The co-owners in the other cases own their interests directly, with no partnership or trust. None sold rental property or had a minimum-tax carryover.

Each return uses `"compare": "listed"` and shows the workings through the T1 refund or balance owing. Empty form rows are omitted. Computed zeros include T776 9945 when a co-owner has zero expenses and T1 12600 when CCA uses the entire rental profit. T776 8299 and T1 12599 use the whole-property gross amounts on each return. Round each co-owner's signed share at T776 amount 2 to the nearest cent, with half a cent rounded away from zero.

| Return | T1 12599 | T776 9936 | T1 12600 | Settlement |
| --- | ---: | ---: | ---: | --- |
| 01 Spouse with half the profit | $24,700.20 | — | $4,179.51 | Owing $698.22 |
| 02 Spouse with interest on a separate loan | $24,700.20 | — | $2,479.26 | Refund $15.37 |
| 03 Pensioner co-owns with siblings | $10,200.40 | — | −$2,677.85 | Refund $367.45 |
| 04 Sole and half-owned rentals with one CCA limit | $34,000.42 | $2,050.01 | $0.00 | Owing $966.82 |
| 05 One-third owner claims building CCA and CWB | $22,100.45 | $2,400.16 | $2,833.23 | Refund $838.00 |
| 06 Parent's separate loan interest exceeds the profit share | $15,100.30 | — | −$1,000.34 | Refund $2,544.50 |

- The two $4,179.51 shares at T776 amount 2 sum to the property's $8,359.02 at 9369. Each spouse uses the other's T1 line 23600 as their spouse's net income. Only return 02 claims $1,700.25 of interest at 9945.
- Return 03 removes $1,850.62 of personal-use repairs and utilities before allocating the loss. The exact share of the $7,140.92 loss is −$2,677.845, which rounds to −$2,677.85.
- In return 04, Rental 1's −$2,500.20 at 9369 and Rental 2's $4,550.21 at amount 5 combine to $2,050.01 before CCA. The 4% building rate gives $4,840.01 on the filer's own opening UCC. The combined profit limits the claim to $2,050.01. Area A amount ii already uses the filer's share and carries to 9936 in full under T776 endnote 10.
- In return 05, the $15,700.16 whole-property profit at 33.333333% rounds to $5,233.39 before the $2,400.16 CCA claim. Schedule 6 uses $24,850.00 of working income and $27,469.73 of adjusted net income. The $92.21 phase-out leaves $1,540.79 on T1 line 45300.
- In return 06, the $1,800.12 profit share less $2,800.46 at 9945 leaves a $1,000.34 loss. T778 allows the full $4,800.25 of child care expenses. The $49,674.41 on T1 line 23600 is above the $49,393 family CWB limit. It gives an estimated $6,082.32 of CCB and $961.88 of CGEB for July 2026 through June 2027. The separate `benefitLines` show the monthly and quarterly estimates. Neither benefit enters the T1 settlement.

## T691 minimum tax

Row 5 includes the filer's share of any joint rental mortgage interest, interest on their own rental borrowing at T776 9945, and CCA at 9936. Row 6 adds those amounts back to signed T1 line 12600 and floors the result at zero. Row 7, code 67830, is row 5 less row 6, floored at zero. The parent has a $1,000.34 add-back because the separate interest created a loss. The pensioner's loss remains deductible in the minimum-tax calculation because it contains no carrying charges or CCA.

Amounts are in dollars. Equal carry rows share a line in the table. Zeros for absent adjustments show the operands used to check the form. Row 68 is zero because there are no eligible expenses at T1 22100. Footnote 11 also excludes interest already used for the row 7 calculation.

| T691 row and working | 01 | 02 | 03 | 04 | 05 | 06 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 · T1 26000 | 58862.51 | 46272.26 | 55463.06 | 51515.00 | 27469.73 | 49674.41 |
| Interest in row 5 | 3000.15 | 4700.40 | 0.00 | 2000.00 | 0.00 | 2800.46 |
| CCA in row 5 | 0.00 | 0.00 | 0.00 | 2050.01 | 2400.16 | 0.00 |
| 5 · CCA plus carrying charges | 3000.15 | 4700.40 | 0.00 | 4050.01 | 2400.16 | 2800.46 |
| 6 · T1 12600 plus row 5, floored at zero | 7179.66 | 7179.66 | 0.00 | 4050.01 | 5233.39 | 1800.12 |
| 7 (67830) · Row 5 less row 6, floored at zero | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1000.34 |
| 12, 13, 27, 33, 34, 44, 81 · Row 1 plus row 7, carried forward | 58862.51 | 46272.26 | 55463.06 | 51515.00 | 27469.73 | 50674.75 |
| 52, 53, 54 · T1 21400, carried forward | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 4800.25 |
| 58 · T1 22215 | 517.00 | 407.00 | 0.00 | 485.00 | 213.50 | 525.00 |
| 63, 78 · Rows 54 and 58, carried forward | 517.00 | 407.00 | 0.00 | 485.00 | 213.50 | 5325.25 |
| 80 · 50% of row 78 | 258.50 | 203.50 | 0.00 | 242.50 | 106.75 | 2662.63 |
| 82, 83, 93 · Rows 80 and 81, carried forward | 59121.01 | 46475.76 | 55463.06 | 51757.50 | 27576.48 | 53337.38 |
| 94 · Printed basic exemption | 177882.00 | 177882.00 | 177882.00 | 177882.00 | 177882.00 | 177882.00 |
| 95 · Row 93 less row 94, floored at zero | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |

The form stops at row 95 in all six cases. No federal or Saskatchewan minimum tax is owed.

## Sources and checks

Checked on December 25, 2026. The saved form pages used for the tax calculations print the `(25)` edition.

- [T776, pages 1–3 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf) and [Guide T4036, Rev. 25, chapters 2–4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html).
- [T1, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) and [Federal Worksheet, pages 4, 5 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf).
- [SK428, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) and [Worksheet SK428, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf).
- [Schedule 5, page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), [Schedule 6, pages 2–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), [Schedule 8, Parts 2 and 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), and [T2204, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf).
- [T778, pages 2–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) and [T691, Part 1, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).
- [CCB amounts](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html), [2025 base-year CGEB amounts](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payment-amounts.html), and [CGEB payments chart](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payments-chart.html). The CCB estimate truncates the reductions and monthly payments to cents. The CGEB estimate rounds reductions and quarterly payments to the nearest cent.
- [CRA 2026 CCB payment dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/payment-dates.html) and [CRA 2027 benefit payment dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/benefit-payment-dates.html).

A separate exact-arithmetic calculation checked the amounts, row keys, spouse reconciliation and all six T691 columns.
