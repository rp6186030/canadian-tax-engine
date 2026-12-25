# Independent 2025 Saskatchewan returns with federal benefit estimates

Six invented returns for issue #171. The 2025 tax returns use the saved CRA
forms marked (25). The Canada child benefit (CCB), including the child disability
benefit, and the Canada Groceries and Essentials Benefit (CGEB) use the July 2026
to June 2027 figures. Both benefits use adjusted family net income (AFNI) from
2025 T1 line 23600. None of these filers or their spouses has a UCCB or RDSP
adjustment. All are Saskatchewan residents and the family circumstances described
in each case continue throughout the payment period.

The tax fixtures list the usual rows through refund or balance owing. The
separate `benefitLines` list uses the same row format for the separate benefit
result. Calculation rows carry the month or quarter in `part`. Annual totals
and amounts payable on actual CRA payment dates have no `part`. An amount
calculated as zero is shown on the calculation and annual rows. A payment row
requires an amount payable. Claiming or receiving the CCB and CGEB has no effect
on the T1 settlement.

| Return | AFNI | CCB for the period | CGEB for the period | T1 settlement |
| --- | ---: | ---: | ---: | --- |
| 01 Single worker in the CGEB phase-in | $17,000.00 | $0.00 | $553.72 | Refund $1,903.35 |
| 02 Single parent with a child turning six | $50,003.96 | $7,120.98 | $945.40 | Refund $3,881.26 |
| 03 Couple with three children | $75,000.37 | $14,937.96 | $163.58 | Refund $1,528.40 |
| 04 Couple with one child approved for the DTC | $122,927.00 | $8,930.88 | $0.00 | Refund $129.25 |
| 05 Single parent with one child in shared custody | $41,001.00 | $3,344.76 | Estimate unavailable | Refund $329.63 |
| 06 High-income couple with one child | $206,000.00 | $0.00 | $0.00 | Owing $1,891.79 |

- Return 01 earns $108.72 of the additional single CGEB amount. The 2025 Canada
  workers benefit is a separate refundable credit on T1 line 45300.
- Return 02 stays at the younger-child CCB rate through the April birthday.
  The May and June amounts use the older rate. The CGEB chart gives a single
  parent the full $234.00 single supplement in addition to the $445.00
  first-child amount.
- Return 03 has a quarterly CGEB amount of $40.90. Because it is below $50.00,
  the CRA pays the full $163.58 annual calculation on July 3, 2026.
- Return 04's child disability benefit is $2,197.44 for the year and is paid
  with the CCB. The child's approved T2201 qualifies them for the benefit.
  The other spouse claims the available disability-related credits.
- Return 05 gets half the full-custody CCB computed on this parent's AFNI.
  Guide RC4210 says each eligible parent may get half the CGEB for the child.
  It leaves the split of the $445.00 first-child amount unspecified. The issue
  contract calls for omitting the CGEB estimate in that case.
- Return 06 uses a child who is old enough for the lower CCB maximum. The income
  reductions exhaust both benefits.

The CCB rate calculations and monthly amounts truncate to cents. The separate
check reproduced the CRA page's eight annual and monthly examples. CGEB amounts
round to the nearest cent, half up. In the CGEB chart, the single amount rises
from $445.00 to $493.72 between the $11,564.00 phase-in threshold and $14,000.00.
That is $48.72 ÷ $2,436.00, or 2%. The couple's CGEB falls from $890.00 to
$711.60 between the $46,432.00 phase-out threshold and $50,000.00. That is
$178.40 ÷ $3,568.00, or 5%. The separate check reproduced all 135 displayed
payment amounts across the two tables, treating the last column as four children.

These are estimates. The CRA determines the amounts and they can differ by a
few cents. One-time payments and the Saskatchewan low-income tax credit are
outside the estimates.

## Spouses

Only the spouse's line 23600 is needed on the filer’s return. Each of these
spouses has only wages and the enhanced CPP deduction. For the first additional
deduction, take 1% of pensionable wages up to $71,300.00 after the $3,500.00 basic
exemption. For the second, take 4% of pensionable wages over $71,300.00 up to
$81,200.00. The two deductions together are T1 line 22215 and reduce the spouse's
total income to line 23600. The filer combines their own line 23600 with that
amount.

| Return | Spouse T1 10100 and 15000 | Spouse S8 first additional CPP | Spouse S8 second additional CPP | Spouse T1 23600 |
| --- | ---: | ---: | ---: | ---: |
| 03 | 38853.91 | 353.54 | 0.00 | 38500.37 |
| 04 | 61507.07 | 580.07 | 0.00 | 60927.00 |
| 06 | 103074.00 | 678.00 | 396.00 | 102000.00 |

## T691 minimum tax

T691 row 1 takes T1 line 26000 and carries to rows 44 and 81. Row 58 copies the
enhanced employment CPP deduction from T1 line 22215. Rows 63 and 78 carry that
amount. Row 80 takes 50% of row 78. Row 82 adds rows 80 and 81 and carries
through row 83 to row 93. Row 95 subtracts the $177,882.00 exemption at row 94
and floors the result at zero. The form stops when row 95 is zero. All the
returns have zero federal and Saskatchewan minimum tax.

| Return | Rows 1, 44, 81 | Rows 58, 63, 78 | Row 80 | Rows 82, 83, 93 | Row 94 | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 17000.00 | 136.36 | 68.18 | 17068.18 | 177882.00 | 0.00 |
| 02 | 50003.96 | 469.74 | 234.87 | 50238.83 | 177882.00 | 0.00 |
| 03 | 36500.00 | 333.33 | 166.67 | 36666.67 | 177882.00 | 0.00 |
| 04 | 62000.00 | 590.91 | 295.46 | 62295.46 | 177882.00 | 0.00 |
| 05 | 41001.00 | 378.80 | 189.40 | 41190.40 | 177882.00 | 0.00 |
| 06 | 104000.00 | 1074.00 | 537.00 | 104537.00 | 177882.00 | 0.00 |
| 03 spouse | 38500.37 | 353.54 | 176.77 | 38677.14 | 177882.00 | 0.00 |
| 04 spouse | 60927.00 | 580.07 | 290.04 | 61217.04 | 177882.00 | 0.00 |
| 06 spouse | 102000.00 | 1074.00 | 537.00 | 102537.00 | 177882.00 | 0.00 |

## Sources

Checked December 24, 2026.

- [CCB calculation and shared custody](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html), modified October 22, 2026.
- [Child disability benefit](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/child-disability-benefit.html), modified December 16, 2026.
- [CGEB calculation](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much.html), [payment amounts](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payment-amounts.html), and [2025 base-year payments chart](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payments-chart.html), amounts and chart modified June 8, 2026.
- [Guide RC4210](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4210/canada-groceries-essentials-benefit.html), Rev. 26, and [CCB payment guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4114/canada-child-benefit.html) for small amounts.
- [CRA 2027 payment dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/benefit-payment-dates.html), modified December 18, 2026, and the 2026 dates on the [CCB](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/payment-dates.html) and [CGEB](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/payment-dates.html) pages.
- [2025 T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), [Schedule 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), and [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).
