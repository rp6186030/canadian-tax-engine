# 2025 Saskatchewan child care returns for parents in school

Six invented returns for [issue #215](https://github.com/rp6186030/canadian-tax-engine/issues/215). The filers and their spouses lived in Saskatchewan throughout 2025. The children lived with them, had no income and received no special allowance. The families paid eligible, unreimbursed daytime child care costs and kept receipts. The single parents maintained their children's homes and had no child support obligation or competing claim. The study periods meet the T778 requirements for the length of the program and hours of attendance. Only the parents' T4 wages count as earned income for T778.

Each entry answers all 95 yes-or-no questions. The study question is Yes in all six because each filer attended a qualifying program and both spouses attended at the same time in returns 03 and 04. Return 06 answers Yes even though the expense limit keeps the calculation in Part B. In return 05 the child with an approved disability tax credit was under 18, and the claim is recorded in the child disability section.

The JSON files list the applicable calculations through T1 row 167 and the refund. T778 uses `67950`, `67960`, `67980` and `67990` where the calculated amount has a five-digit code. The informational box 67954 follows the existing child care fixture convention. Blank rows are omitted. The rows that calculate a zero retain it. Money calculations round to the nearest cent, half up, under the project rule. Return 06 follows the existing benefit fixtures' cent truncation for the CCB reduction and monthly amounts.

| Return | T778 row 6 | Row 7 | Row setting Part D row 23 | Row 23 | T1 line 21400 | Refund |
| --- | ---: | ---: | --- | ---: | ---: | ---: |
| 01 Single parent, full time | $6,000.02 | $6,000.02 | 18, eight full-time weeks | $1,600.00 | $7,600.02 | $1,755.01 |
| 02 Single parent, part time | $7,000.00 | $7,000.00 | 20, expenses remaining | $220.25 | $7,220.25 | $2,185.00 |
| 03 Couple, shared full time | $4,800.00 | $4,800.00 | 22, Part C limit above row 6 | $400.00 | $5,200.00 | $2,469.00 |
| 04 Couple, mixed study | $7,750.00 | $7,750.00 | 22, no excess above row 6 | $0.00 | $1,300.00 | $3,023.00 |
| 05 Single parent, two children | $5,200.00 | $5,200.00 | 21, two-thirds of net income before child care | $5,171.33 | $10,371.33 | $1,376.00 |
| 06 Single parent, Part B and benefits | $30,000.00 | $4,800.25 | Part B row 9 | | $4,800.25 | $4,217.93 |

Return 01 counts eight full-time weeks in February and March. Return 02 counts four part-time months from September through December. Form T778 line 67990 is $800.00 in return 02, with $220.25 of eligible expenses remaining after Part B.

In return 03 both spouses studied full time in the same 16 weeks from January through April. The higher earner's income before child care is $7,163.00. The spouse earned $4,500.00, deducted $10.00 of enhanced CPP and had $4,490.00 of net income. The spouse's $3,000.00 earned-income limit gives no deduction after the higher earner's $5,200.00 claim. After child care, the filer has the lower taxable income of $1,963.00 and claims the two Saskatchewan child amounts.

In return 04 the filer studied full time and the other spouse studied part time for the same four months from September through December. There are no shared full-time weeks. The filer's net income before child care is $11,543.75. The spouse earned $7,000.00 and deducted $35.00 of enhanced CPP. Their net income before child care is $6,965.00. The spouse's T778 row 7 is $4,666.67. After the filer's $1,300.00 claim, the spouse deducts $3,366.67 and reports $3,598.33 on T1 line 23600. The spouse claims the two Saskatchewan child amounts. The `otherPerson.claimed` entry is $0.00 because it supplies T778 row 8 only when the other person has higher net income.

Printed T778 row 22 has no floor. In return 04 the subtraction gives $1,300.00 less $7,750.00, or −$6,450.00. The CRA folio describes the limit as the amount by which the Part C limit exceeds two-thirds of earned income. There is no excess here. As confirmed for issue #215, rows 22 and 23 show $0.00, so row 25 keeps the $1,300.00 Part C claim. [CRA Folio S1-F3-C1, paragraph 1.46](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c1-child-care-expense-deduction.html).

In return 05 the younger child gives the $8,000.00 annual limit. The older child has an approved disability tax credit and gives the separate $11,000.00 limit. Twelve full-time weeks from January through March and four part-time months from September through December give $7,600.00 on line 67990. Row 21 instead limits the additional deduction to two-thirds of $7,757.00. All paid care was for the younger child, so no care costs reduce the older child's federal or Saskatchewan disability supplement. Schedule 6 takes the signed −$2,614.33 on row 7 and floors row 12 at zero, as directed on the form.

Return 06 includes four part-time study months. Expenses make T778 row 7 lower than row 6, so Part B supplies T1 line 21400. The $39,784.75 of net income feeds Schedule 6 and both benefit estimates. The Canada workers benefit is $1,441.14. The CGEB pays four instalments of $281.00, for $1,124.00. The two benefit estimates do not enter the T1 settlement. None of the six filers received an RC210 slip.

Return 06's annual CCB entitlement for July 2026 to June 2027 is **$7,836.32**. Row 20 is $8,048.66 for the ten months through the April sixth birthday and $6,774.66 for the two months after. The average is `(10 × $8,048.66 + 2 × $6,774.66) ÷ 12 = $7,836.32666…`. Drop the fractional cent after averaging. The twelve scheduled payments total **$7,836.30**, two cents less, because row 21 drops fractional cents from each month's payment separately. The CRA distinguishes the annual entitlement from the monthly figures in its examples and applies the older-child rate in the month after the sixth birthday. [Project benefit calculation](../../../docs/benefits-2025.md#canada-child-benefit-ccb), [CRA CCB calculation examples](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html).

## Form T691 minimum tax

Part 1 row 1 takes T1 line 26000 and carries it through rows 12, 13, 27, 33, 34 and 44 to row 81. Row 52 takes T1 line 21400 and carries it through rows 53 and 54. Row 58 takes T1 line 22215. Row 63 adds rows 54 and 58 and carries the result to row 78. Row 80 takes 50% of row 78, as printed at row 79. Row 82 adds rows 80 and 81. Row 83 carries row 82, and row 93 carries row 83 because row 92 has no adjustment. Row 95 subtracts the $177,882.00 exemption at row 94 and floors the result at zero. The form stops there for each return. None owes minimum tax.

| Return | Rows 1, 12, 13, 27, 33, 34, 44, 81 | Rows 52, 53, 54 | Row 58 | Rows 63, 78 | Row 80 | Rows 82, 83, 93 | Row 94 | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 1,345.01 | 7,600.02 | 55.00 | 7,655.02 | 3,827.51 | 5,172.52 | 177,882.00 | 0.00 |
| 02 | 3,209.75 | 7,220.25 | 70.00 | 7,290.25 | 3,645.13 | 6,854.88 | 177,882.00 | 0.00 |
| 03 | 1,963.00 | 5,200.00 | 37.00 | 5,237.00 | 2,618.50 | 4,581.50 | 177,882.00 | 0.00 |
| 04 | 10,243.75 | 1,300.00 | 81.25 | 1,381.25 | 690.63 | 10,934.38 | 177,882.00 | 0.00 |
| 05 | 0.00 | 10,371.33 | 43.00 | 10,414.33 | 5,207.17 | 5,207.17 | 177,882.00 | 0.00 |
| 06 | 39,784.75 | 4,800.25 | 415.00 | 5,215.25 | 2,607.63 | 42,392.38 | 177,882.00 | 0.00 |

## Checks

A separate integer-cent calculation matched all 1,471 return and benefit amounts, nine counts and the 48 amounts in the T691 table. The existing format test passed and the separate check validated the six nested files directly. Engine comparison awaits integration.

## CRA sources

Checked on **2026-12-25**, including the printed `(25)` marks on the saved PDF pages.

- [T778](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf), pages 1–4.
- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8, and [Federal Worksheet, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 6–7.
- [Schedule 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), pages 2–5, and [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), pages 1–5.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 1 and 3–6, and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3, [Worksheet SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), page 2, and [Saskatchewan tax information for 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html).
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Part 1, pages 1–5.
- [CCB calculation](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html), [child disability benefit](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/child-disability-benefit.html), [CCB 2026 payment dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/payment-dates.html) and [2027 benefit payment dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/benefit-payment-dates.html).
- [CGEB 2025 base-year chart](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payments-chart.html), [CGEB payment amounts](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payment-amounts.html) and [CGEB payment dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/payment-dates.html).
