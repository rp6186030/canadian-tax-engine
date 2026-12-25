# 2025 Saskatchewan farm loss returns

Six invented filers owned a Saskatchewan farm outright, lived in Saskatchewan all year and used the cash method for January 1 through December 31, 2025. All were under 65, with 12 CPP months. None participated in AgriStability, AgriInvest or the EI program for self-employed people, or made a CPT20 election. The sole proprietors' fiscal periods began in 2025, so the final fuel charge proceeds credit does not apply. [Issue #204](https://github.com/rp6186030/canadian-tax-engine/issues/204) · [CRA line 47556](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/deductions-credits-expenses/line-47556-other-refundable-credits.html)

The fixtures use `"compare": "listed"` and run through T1 row 167 and the applicable refund or balance owing field. They include calculated zeros and omit unused rows, including a zero T1 line 42200. Percentage results round to the nearest cent, half up. T2042 line 9946 records the actual result after inventory. T1 line 14100 refers to Guide T4002 for the restriction applied to that result.

| Return | T2042 9946 | T1 14100 | T1A Part 4 P | T1 25200 | Result |
| --- | ---: | ---: | ---: | ---: | ---: |
| 01 Main-source grain farm with wages and interest | −$7,720.00 | −$7,720.00 | — | — | $1,789.00 refund |
| 02 Small cattle farm with restricted loss | −$9,532.47 | −$6,016.24 | $3,516.23 | — | $743.52 refund |
| 03 Employee with restricted loss above the cap | −$39,885.16 | −$17,500.00 | $22,385.16 | — | $4,545.94 refund |
| 04 Farm profit with earlier restricted losses | $54,399.42 | $54,399.42 | — | $8,500.25 | $4,132.30 owing |
| 05 Market garden with a small loss and CCA | −$2,500.00 | −$2,500.00 | — | — | $691.37 refund |
| 06 Main-source loss and family workers benefit | −$11,001.00 | −$11,001.00 | — | — | $4,976.12 refund |

- **01** has one lot of unused purchased seed. Its cash cost was $1,020.00 and market value was $1,000.00 at year-end. The purchased inventory entry is the lower amount, $1,000.00. T2042 line 9942 adds it back to the $8,720.00 loss on line 9899. The other loss cases have no purchased inventory on hand.
- **02 and 03** would write “Section 31” beside T1 line 14099. Amount P shows the restricted loss available for carryback. Neither filer requests a carryback. They can carry it back up to three years or forward up to 20 years against net farm income. For each current-loss return, wages and any bank interest, after the employment CPP deduction, absorb the entire deductible farm loss. T1A Part 2 amounts G, K and L are therefore zero.
- **04** applies the full $6,000.25 assessed restricted loss from 2021 and $2,500.00 of the $6,000.00 balance from 2023. The unused balance is $3,500.00. Schedule 8 uses the full $54,399.42 farm profit and produces $6,057.03 payable on T1 line 42100. The loss claim changes taxable income after net income and CPP have been worked out.
- **05** claims $1,200.00 in CCA on $6,000.00 of opening Class 8 UCC for farm shop equipment. The equipment is used entirely in the farm business. The $1,300.00 operating loss becomes a $2,500.00 loss, which is fully deductible under the restriction formula. A smaller CCA claim would reduce the farm loss.
- **06** has two children, born in 2016 and 2021, who live with both parents. The farmer has the lower taxable income and claims both Saskatchewan dependent-child amounts and the family's basic workers benefit. The spouse's $25,000.00 wages give $24,785.00 of net income after the $215.00 enhanced CPP deduction. Schedule 6 excludes the farm loss from working income under footnote 2, so row 6 stays at $56,000.00. The loss reduces row 15 from $39,124.00 to $28,123.00 and raises the benefit from $1,540.25 to $2,813.00. Neither parent received an RC210 slip.

## CPP on wages and a farm loss

Returns 01, 02, 03, 05 and 06 keep the Part 5 working. Schedule 8
page 1 sends filers reporting employment and self-employment income
to Part 5. Page 5 directs self-employed filers there and sends them
back to the employment calculation if Part 5 rows 30 and 42 are both
zero. In these returns, row 1 carries the signed farm loss from T1
row 27, both contribution bases are zero, and Part 3b gives the same
base credit and enhanced deduction as the wages alone. The older
loss fixtures omit the intermediate Part 5 rows and give the same
CPP result. [Schedule 8 (25), pages 1 and 5–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) · [CRA line 22200 guidance on self-employment losses](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-22200-deduction-cpp-qpp-contributions-on-self-employment-other-earnings.html)

## Minimum tax

T691 Part 1 starts with T1 line 26000 on row 1. The current farm loss is already reflected there. These are active sole proprietorships. There is no adjustment for film property, rental or leasing property, a tax shelter or a partnership. In return 04, the earlier restricted losses came from ordinary farm operating expenses. Row 41 is zero because the full $8,500.25 is eligible for AMT purposes. Row 43 carries the zero adjustment, while rows 48 to 50 bring the eligible claim through rows 53 and 54 for the 50% addback.

Row 57 takes the farm CPP deduction from T1 line 22200 when it applies. Row 58 takes the enhanced employment CPP deduction from T1 line 22215. Rows 63 and 78 total the applicable amounts and row 80 takes 50%. Row 82 adds rows 80 and 81, row 83 carries that result and row 93 carries it through with row 92 blank. Row 95 subtracts the $177,882.00 exemption on row 94 and floors the result at zero. All six stop at row 95 and SK428 row 68 is blank.

Amounts are in dollars. A dash represents a blank field.

| T691 Part 1 rows | 01 | 02 | 03 | 04 | 05 | 06 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1, 12, 13, 27, 33, 34, 44, 81 | 38,430.45 | 51,042.76 | 132,426.00 | 42,361.66 | 59,410.00 | 19,724.00 |
| 41, 43, 49 | — | — | — | 0.00 | — | — |
| 48, 50, 53, 54 | — | — | — | 8,500.25 | — | — |
| 57 | — | — | — | 3,537.51 | — | — |
| 58 | 415.00 | 541.00 | 1,074.00 | — | 590.00 | 275.00 |
| 63, 78 | 415.00 | 541.00 | 1,074.00 | 12,037.76 | 590.00 | 275.00 |
| 80 | 207.50 | 270.50 | 537.00 | 6,018.88 | 295.00 | 137.50 |
| 82, 83, 93 | 38,637.95 | 51,313.26 | 132,963.00 | 48,380.54 | 59,705.00 | 19,861.50 |
| 94 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 |
| 95 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |

## Sources and checks

Checked the printed `(25)` form pages and CRA guidance on 2026-12-25. The T1A PDF came directly from the CRA because it was absent from the saved forms directory.

- [T2042, pages 2, 3 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf), [T4002 chapter 3 on purchased inventory](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-5.html), [T4002 CCA rate chart](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html) and [T4002 chapter 5 on farm losses](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html).
- [T1A, pages 1 and 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) and [T691, pages 1 to 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).
- [Schedule 8, pages 1 and 3 to 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf) and [Schedule 6, pages 2 to 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf).
- [T1, pages 3 to 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [Federal Worksheet, pages 1 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [SK428, pages 1 to 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) and [Saskatchewan tax information for line 58210](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html#line58210).

A separate Python script recalculated all 1,064 fixture amounts, seven counts and 109 T691 amounts from the inputs using integer cents and exact ratios. It also checked the fixture structure and the family benefit before and after the loss. `npm ci`, both type checks and all 29 format tests passed.

The inventory and CPP review recomputed 880 fixture rows and the six
T691 totals on row 93. All fixture amounts stayed the same. On engine
`5292dd2`, both type checks and 4,971 tests passed. The five loss
fixtures with wages still fail the listed-row check because the engine
omits all 24 Part 5 rows in each fixture. Every shared amount agrees.
