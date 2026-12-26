# Spousal RRSP and RRIF withdrawals

Six invented 2025 Saskatchewan returns for [issue #234](https://github.com/rp6186030/canadian-tax-engine/issues/234#issuecomment-8081349256). All filers lived in Saskatchewan throughout the year. Each return was worked from the CRA forms through the refund or balance owing. Schedule 8 uses the existing fixture row names, with the printed CRA field codes in the workings.

| Return | Plan income on this return | Result |
| --- | --- | --- |
| [01 Employee with a spousal RRSP](01-employee-rrsp.json) | $5,200.00 at T1 12900 | $1,347.30 refund |
| [02 RRSP contributor](02-rrsp-contributor.json) | $3,600.00 at T1 12900 | $986.96 owing |
| [03 Senior using both parts of T2205](03-senior-both-parts.json) | Nothing at T1 12900 and $12,250.00 at T1 11500 | $317.19 refund |
| [04 RRIF contributor](04-rrif-contributor.json) | $1,750.00 at T1 11500 and $2,700.00 at T1 12900 | $4,830.05 owing |
| [05 Prior attribution and child benefits](05-prior-attribution-and-child-benefits.json) | $3,600.00 at T1 12900 | $1,784.65 refund |
| [06 Widowed senior with a RRIF](06-widowed-senior-rrif.json) | $24,800.00 at T1 11500 | $2,363.18 owing |

## Contributions and attribution

| Return | 2023 | 2024 | 2025 |
| --- | ---: | ---: | ---: |
| 01 and 02, contributions by 02 to 01's RRSP | $1,300.00 | $0.00 | $2,300.00 |
| 03 and 04, contributions by 04 to 03's plans | $0.00 | $4,450.00 | $0.00 |
| 05, contributions by the current partner | $5,700.00 | $1,400.00 | $0.00 |
| 06, contributions to the original spousal plan | $0.00 | $0.00 | $0.00 |

### 01 Employee with a spousal RRSP

The $8,800.00 withdrawal uses all $1,300.00 from 2023, then all $2,300.00 from 2025. The partner reports the $3,600.00 on T2205 line 10. The employee reports the remaining $5,200.00 from line 11 and claims all $1,760.00 of T4RSP withholding. Line 7 is blank. The employee enters the partner's post-attribution net income of $66,995.00.

### 02 RRSP contributor

The contributor copies $3,600.00 from the employee's T2205 line 10 to T1 12900. This uses the contributions shown for return 01. The February 2025 contribution was deducted on the contributor's 2024 return. The employee's post-attribution net income is $58,695.00. The contributor has only their own T4 withholding.

### 03 Senior using both parts of T2205

The $2,700.00 RRSP withdrawal uses the first $2,700.00 of the $4,450.00 contributed in 2024. Line 18 carries that use into Part 2. The RRIF pays $14,000.00, including an $8,000.00 minimum. The $6,000.00 excess uses the remaining $1,750.00 of the 2024 contribution. T2205 line 21 assigns that $1,750.00 to the partner, and line 22 leaves $12,250.00 with the senior. The senior claims a $2,000.00 federal and $1,000.00 Saskatchewan pension income amount, plus all $270.00 RRSP and $1,200.00 RRIF withholding. The partner's net income is $48,250.00 after attribution.

### 04 RRIF contributor

The contributor was 69 at year-end and copies $1,750.00 from the senior's T2205 line 21 to T1 11500. This is the balance of the 2024 contribution after the $2,700.00 RRSP allocation, which the contributor also copies to T1 12900. The $1,750.00 is the federal pension income amount and the Saskatchewan claim is $1,000.00. The contributor has only their own OAS withholding. The partner's net income is $33,850.00 after attribution.

### 05 Prior attribution and child benefits

At the start of 2023 there was $2,600.00 available from 2022 and nothing available from 2021. There was no attribution in 2023. The partner reported $4,500.00 in 2024, using $2,600.00 from 2022 and $1,900.00 from 2023. Only $1,900.00 enters 2025 line 7. The 2022 contribution is outside the 2025 window.

The $8,800.00 withdrawal in 2025 uses the $3,800.00 left from 2023 and all $1,400.00 from 2024. Line 10 sends $5,200.00 to the partner. The filer reports $3,600.00 from line 11 and claims the full $1,760.00 of T4RSP withholding. The partner's net income before the 2025 attribution is $27,800.00, and the entered net income is $33,000.00. The filer claims the Saskatchewan amount for one dependent child. With the maximum $16,386.00 secondary earner exemption, family income for the basic CWB is still $49,949.00, above its $49,393.00 limit.

Adjusted family net income is $66,335.00, the sum of both post-attribution returns. The CCB reduction is $1,966.86. Row 20 is $6,190.14 in July and August, and $4,916.14 for each month from September through June after the child turns six. The CCB **Annual** row averages those 12 annualized values to $5,128.47. The two $515.84 payments and ten $409.67 payments total $5,128.38. The CGEB annual amount is $1,124.00 less $995.15, or $128.85. The CRA pays it in July because the quarterly amount is below $50.00. These federal estimates sit outside the T1 refund.

### 06 Widowed senior with a RRIF

The spouse made a $4,500.00 contribution in 2022 and died that year. It is outside the 2023 to 2025 window. No contributions are available for attribution for 2025. T2205 is unnecessary. The $24,800.00 at T1 11500 includes the $14,600.00 minimum and $10,200.00 of excess. The senior claims the pension income amounts and all $2,040.00 of RRIF withholding.

## Alternative minimum tax

The plan income enters T691 through T1 26000. The form makes no separate adjustment for the spousal RRSP or RRIF amounts. This table follows every affected carry through Part 1, along with the enhanced CPP adjustment for the employees. A dash marks a blank row. All figures are in dollars.

| T691 Part 1 row | Working | 01 | 02 | 03 | 04 | 05 | 06 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | T1 26000 | 58,695.00 | 66,995.00 | 33,850.00 | 48,250.00 | 33,335.00 | 47,100.00 |
| 12 | Carry row 1. No adjustments on rows 4, 7 or 11. | 58,695.00 | 66,995.00 | 33,850.00 | 48,250.00 | 33,335.00 | 47,100.00 |
| 13 | Copy row 12. | 58,695.00 | 66,995.00 | 33,850.00 | 48,250.00 | 33,335.00 | 47,100.00 |
| 27 | Carry row 13. No capital gains or resource property adjustments. | 58,695.00 | 66,995.00 | 33,850.00 | 48,250.00 | 33,335.00 | 47,100.00 |
| 33 | Carry row 27. Row 32 is blank. | 58,695.00 | 66,995.00 | 33,850.00 | 48,250.00 | 33,335.00 | 47,100.00 |
| 34 | Copy row 33. | 58,695.00 | 66,995.00 | 33,850.00 | 48,250.00 | 33,335.00 | 47,100.00 |
| 44 | Carry row 34. Rows 38 and 43 are blank. | 58,695.00 | 66,995.00 | 33,850.00 | 48,250.00 | 33,335.00 | 47,100.00 |
| 58 | Copy T1 22215 where applicable. | 505.00 | 605.00 | — | — | 265.00 | — |
| 63 | Carry row 58 where applicable. | 505.00 | 605.00 | — | — | 265.00 | — |
| 78 | Carry row 63 where applicable. | 505.00 | 605.00 | — | — | 265.00 | — |
| 80 | Multiply row 78 by 50%. | 252.50 | 302.50 | — | — | 132.50 | — |
| 81 | Copy row 44. | 58,695.00 | 66,995.00 | 33,850.00 | 48,250.00 | 33,335.00 | 47,100.00 |
| 82 | Add rows 80 and 81. | 58,947.50 | 67,297.50 | 33,850.00 | 48,250.00 | 33,467.50 | 47,100.00 |
| 83 | Copy row 82. | 58,947.50 | 67,297.50 | 33,850.00 | 48,250.00 | 33,467.50 | 47,100.00 |
| 93 | Carry row 83. There is no subtraction on row 92. | 58,947.50 | 67,297.50 | 33,850.00 | 48,250.00 | 33,467.50 | 47,100.00 |
| 94 | Apply the printed exemption. | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 |
| 95 | Subtract row 94 from row 93 and floor at zero. | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |

The instruction at row 95 ends the minimum-tax calculation. None of the returns owes minimum tax or has a minimum-tax carryover.

## Sources checked December 25, 2026

The saved CRA PDFs carry the printed (25) edition mark.

- [T2205](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2205/t2205-25e.pdf), both pages. The page 2 example refers to line 5 when it describes the prior-attribution deduction printed at line 7 on page 1. [T4RSP](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rsp/t4rsp-fill-25e.pdf) and [T4RIF](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rif/t4rif-fill-25e.pdf), slip boxes and recipient instructions.
- [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3 to 8. [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 1, 3, 4, 5 and 7. [T5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf), box 13.
- [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), pages 1, 3 and 4. [Schedule 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf), page 1. [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 1 and 3 to 6. [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1 to 3. [Worksheet SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), page 1. [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1 to 5.
- [CCB amounts](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html), [2026 CCB dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/payment-dates.html), and [2027 payment dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/benefit-payment-dates.html).
- [CGEB amounts](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payment-amounts.html), [2025 base-year chart](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payments-chart.html), [RC4210](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4210/canada-groceries-essentials-benefit.html), and [2026 CGEB dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/payment-dates.html).
