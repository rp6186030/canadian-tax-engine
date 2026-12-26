# 2025 Saskatchewan pension splitting returns

Seven invented married filers for issue #126. Both spouses live in Saskatchewan throughout 2025 and are together at year-end. They meet the joint election conditions and have no dependants or working income. Each fixture uses `"compare": "listed"`, includes a working for every entry and follows the calculation through T1 row 167 and the applicable refund or balance owing. [Issue #126](https://github.com/rp6186030/canadian-tax-engine/issues/126) · [Issue #107](https://github.com/rp6186030/canadian-tax-engine/issues/107) · [Issue #113](https://github.com/rp6186030/canadian-tax-engine/issues/113)

Form entries use the five-digit code where printed and the row number elsewhere. T1032 uses its printed step numbers. Box 68030 is a count of months. The ledgers omit blank rows, unused subtotals and a zero T1 line 42200. SK428 line 58360 takes the lesser of the post-election federal pension amount and $1,000.00. Amounts round to cents, half up, under DECISIONS.md. T1032 row 35 rounds the eligible withholding once per slip, then row 36 applies the exact election ratio and rounds again. [T1032](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf) · [CRA Saskatchewan guide, line 58360](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html#line-58360)

| Return | Coverage | Outcome |
| --- | --- | ---: |
| [01](01-age-70-maximum.json) | At age 70, $77,000.62 from an employer life pension and a RRIF allows a maximum split of $38,500.31. Withholding on OAS stays with the filer. | Refund $2,366.72 |
| [02](02-age-62-life-annuity.json) | At age 62, a lifetime employer pension qualifies for the split. The filer retains $1,999.99 of eligible pension and has zero withholding to allocate. | Owing $5,719.74 |
| [03](03-lower-oas-repayment.json) | An $18,000.00 split reduces the OAS repayment from $3,021.99 to $321.99 and restores $1,564.51 of the federal age amount. | Owing $1,338.74 |
| [04](04-married-in-july.json) | A July 1 wedding gives six full months and a $12,000.06 maximum. Both spouse amounts use the spouse's full-year income after the split. | Refund $2,395.61 |
| [05](05-receiver-age-60-rrif.json) | A 60-year-old receives $31,000.03 from the 69-year-old spouse's RRIF. T1032 Step 4 note 1 gives zero on row 33. | Refund $3,391.70 |
| [06](06-receiver-age-68-own-pension.json) | A 68-year-old adds an $850.11 split to $1,149.90 of their own eligible pension. Row 34 exceeds the federal pension amount cap by one cent. | Owing $5,846.83 |
| [07](07-mixed-t4a-withholding.json) | A T4A has a $49,000.41 lifetime pension and a $14,500.29 non-qualifying pension lump sum. The slip's $10,725.19 withholding yields $8,276.11 on row 35 and $3,394.95 on row 36. | Refund $1,260.46 |

For the transferring returns, the spouses' net incomes before the election are $24,400.00 each on 01, 02, 03 and 07, and $3,000.00 on 04. The elected amounts raise their line 23600 to $62,900.31, $26,399.99, $42,400.00, $44,500.47 and $15,000.06, respectively. On 04, that $15,000.06 covers the entire calendar year even though the election is prorated. It gives $1,128.94 on T1 line 30300 and $6,439.94 on SK428 line 58120. [Schedule 5, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) · [SK428, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)

For return 03, subtracting $93,454.00 from $113,600.60 and multiplying the difference by 15% gives $3,021.99 of OAS repayment before the election. After the election, line 23400 is $95,600.60, and 15% of $2,146.60 is $321.99. Both amounts are below the $8,600.12 OAS cap. T1 line 23600 falls from $110,578.61 to $95,278.61. For return 07, the lump sum goes to T1 line 13000. Rounding the eligible share of box 022 on T1032 row 35 gives $8,276.11. Using this amount on row 36 gives $3,394.95. Using unrounded row 35 would give $3,394.94. [Federal Worksheet, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [CRA retirement income summary table](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html#retiretable) · [T1032, page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf)

## Joint elections for the receiving returns

In Step 1, both couples have been married throughout 2025 and meet the residency and living-together conditions. In 05 the transferring spouse, age 69, has one T4RIF with $78,000.50 in box 16 and $17,000.13 in box 28. In 06 the transferring spouse, age 67, has an employer life pension with $27,400.27 in T4A box 016 and $4,690.79 in box 022. Their Federal Worksheet rows 1, 6 and 8 for line 31400 each equal their T1 line 11500 since there are no excluded amounts or T4RSP annuities. The 05 receiver has no pension of their own. The 06 receiver has $1,149.90 in T4A box 016, $34.56 in box 022 and $48,800.00 in T5 box 13. Their own pension likewise carries unchanged through Federal Worksheet rows 1, 6 and 8. [Federal Worksheet, page 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)

| T1032 step and row | Working | 05 | 06 |
| --- | --- | ---: | ---: |
| Step 2, 1 (68020) | Transferring spouse's Federal Worksheet row 8 | $78,000.50 | $27,400.27 |
| Step 2, 3 | Row 1 less box 128. Row 2 is blank | $78,000.50 | $27,400.27 |
| Step 2, 8 | Enter zero as directed for no RCA payments. Skip rows 4–7 | $0.00 | $0.00 |
| Step 2, 16 | Enter zero as directed for no veterans benefits. Skip rows 9–15 | $0.00 | $0.00 |
| Step 2, 17 | Add rows 3, 8 and 16 | $78,000.50 | $27,400.27 |
| Step 2, 19 | Copy row 17. Row 18 and box 68030 are blank for a full-year marriage | $78,000.50 | $27,400.27 |
| Step 2, 20 | Printed maximum rate | 50% | 50% |
| Step 2, 21 | Multiply row 19 by 50% and round | $39,000.25 | $13,700.14 |
| Step 3, 22 | Elected amount within row 21. Transferor deducts it on T1 21000 and receiver reports it on T1 11600 | $31,000.03 | $850.11 |
| Step 4, 23 | Copy row 1 | $78,000.50 | $27,400.27 |
| Step 4, 30 | Copy row 22. Skip rows 24–29 because there are no RCA payments | $31,000.03 | $850.11 |
| Step 4, 31 | Row 23 less row 30 | $47,000.47 | $26,550.16 |
| Step 4, 32 | Receiver's own Federal Worksheet row 8 in 06. Enter zero as directed in 05 | $0.00 | $1,149.90 |
| Step 4, 33 | Apply note 1 in 05 as worked below. Copy row 30 in 06 because the receiver is 68 | **$0.00** | **$850.11** |
| Step 4, 34 | Add rows 32 and 33 | $0.00 | $2,000.01 |
| Step 5, 35 (68040) | The transferring spouse's entire withholding is on eligible pension income | $17,000.13 | $4,690.79 |
| Step 5, 36 (68050) | 05 uses $17,000.13 × ($31,000.03 ÷ $78,000.50). 06 uses $4,690.79 × ($850.11 ÷ $27,400.27) | **$6,756.43** | **$145.53** |
| Step 5, 37 | Transferring spouse's full withholding before the election | $17,000.13 | $4,690.79 |
| Step 5, 38 | Copy row 36 | $6,756.43 | $145.53 |
| Step 5, 39 | Row 37 less row 38 goes to transferring spouse's T1 43700 | $10,243.70 | $4,545.26 |
| Step 5, 40 | Receiving spouse's withholding before the election | $0.00 | $34.56 |
| Step 5, 41 | Copy row 36 | $6,756.43 | $145.53 |
| Step 5, 42 | Row 40 plus row 41 goes to receiving spouse's T1 43700 | $6,756.43 | $180.09 |

For 05, Step 4 note 1 applies because the receiver is under 65, row 32 is below $2,000.00 and the transferring spouse is over 65 with RRIF payments. Subtract the $78,000.50 RRIF from row 1 to get $0.00. In the note 1 recalculation, row 17 is $0.00, row 18 is skipped, and rows 19 and 21 give $0.00 at the printed 50% rate. The recalculated maximum bounds row 22 at $0.00, which carries to row 30. Rows 24–29 stay skipped. Row 23 still copies row 1, so row 31 in the recalculation is $78,000.50 less $0.00. The lesser of the elected $31,000.03 and recalculated row 30 of $0.00 is $0.00 on the actual row 33. The actual elected income and tax allocation use the original rows 17 and 22 above. [T1032, pages 2–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf)

In Step 6, both spouses would sign and date the same joint election. They would keep it if filing electronically or attach signed copies to both paper returns. The transferring spouses' actual T1 line 23600 values are $47,000.47 and $26,550.16 after deducting row 22. Neither transferring spouse has other income, deductions or repayments in these two examples. Those are the `partner.netIncome` values in 05 and 06. Each transferring spouse can claim the full $2,000.00 federal pension amount from row 31. The receivers' T1 line 31400 entries are $0.00 and $2,000.00, and SK428 line 58360 follows with $0.00 and $1,000.00. [T1032, pages 1, 3 and 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf) · [CRA Saskatchewan guide, line 58360](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html#line-58360)

## Minimum tax

T691 Part 1 row 1 starts with T1 line 26000, already reflecting T1 line 11600 or 21000 and the OAS repayment on 03. Rows 12, 13, 27, 33, 34, 44 and 81 carry row 1 through without adjustments. There are no add-backs on rows 63, 68 or 77, so rows 78 and 80 equal zero. Rows 82 and 83 equal row 1. With zero adjustment on row 92, row 93 also equals row 1. Row 95 subtracts the $177,882.00 on row 94 and floors the result at zero. The form ends the 2025 minimum tax calculation there. The pension amount would otherwise flow through T1 lines 33800 and 35000 to Part 1 row 98 and Part 2 row 2. None of the filers has a minimum tax carryover. [T691, pages 1–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

| Return | Row 1 taxable income | Row 80 add-back | Row 93 adjusted taxable income | Row 94 exemption | Row 95 net adjusted taxable income |
| --- | ---: | ---: | ---: | ---: | ---: |
| 01 | $47,000.58 | $0.00 | $47,000.58 | $177,882.00 | $0.00 |
| 02 | $41,999.99 | $0.00 | $41,999.99 | $177,882.00 | $0.00 |
| 03 | $95,278.61 | $0.00 | $95,278.61 | $177,882.00 | $0.00 |
| 04 | $36,000.18 | $0.00 | $36,000.18 | $177,882.00 | $0.00 |
| 05 | $31,000.03 | $0.00 | $31,000.03 | $177,882.00 | $0.00 |
| 06 | $50,800.01 | $0.00 | $50,800.01 | $177,882.00 | $0.00 |
| 07 | $43,400.23 | $0.00 | $43,400.23 | $177,882.00 | $0.00 |

## Sources and checks

The saved 2025 CRA PDF pages and their `(25)` marks were checked on December 24, 2026.

- Election limit, pension amount, withholding and signing. [T1032, pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf) · [CRA pension income splitting](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/pension-income-splitting.html)
- Federal income, deduction, repayment, amounts and settlement. [T1, pages 1 and 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [Federal Worksheet, pages 1, 2, 4, 5 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [Schedule 5, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf)
- Slip entries and withholding. [T4A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf) · [T4RIF](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rif/t4rif-fill-25e.pdf) · [T5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf) · [CRA line 11300](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-11300-old-security-pension-oas.html) · [CRA line 43700](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-43700-total-income-tax-deducted.html)
- Provincial age, spouse and pension amounts, federal and Saskatchewan minimum tax. [SK428, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) · [Worksheet SK428, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf) · [T691, pages 1–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

A separate scratch calculation using integer cents and exact fractions checked the fixture structure, all 763 money entries, the month count, 44 joint-election values, 35 T691 values and the seven settlements. `npm ci`, both type checks and all 29 repository format tests passed. Engine comparison is pending.

When these returns were joined with the engine the coordinator changed names only: Form T1032 rows use the printed row number without the step name (68020 is row 1, 68040 row 35, 68050 row 36), and the count in box 68030 of return 04 is left out because it is the entry `monthsTogether`. Return 07 gained the entry `box018Plan`, which has no effect before age 65. No amount changed.
