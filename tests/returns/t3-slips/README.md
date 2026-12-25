# 2025 Saskatchewan returns with T3 slips

Six invented returns for issue #154. All filers lived in Saskatchewan throughout 2025 and owned the units in taxable accounts. Return 05 is the return for one spouse of a couple that lived together all year. The other filers are single. Amounts are in Canadian dollars. Every T3 has zero foreign capital gains, and none of the filers has foreign investment expenses or a minimum tax carryover. [Issue #154](https://github.com/rp6186030/canadian-tax-engine/issues/154) · [Foreign tax rules in issue #152](https://github.com/rp6186030/canadian-tax-engine/issues/152)

| Return | Main coverage | Outcome |
| --- | --- | ---: |
| 01 Ordinary fund | One employee, all eleven covered boxes, $60.00 in foreign tax | $1,020.56 refund |
| 02 Three T3 slips and a T5 | Both Canadian dividend types, interest, multiple capital gains and a negative box 42 | $5,823.29 owing |
| 03 Share loss | A trust gain offsets part of the loss from a sale of shares | $4,364.73 owing |
| 04 Senior with OAS | Taxable dividends reduce the age amount and trigger an OAS repayment | $18,118.21 owing |
| 05 Married filer | The federal credit leaves foreign tax for the Saskatchewan credit | $5,082.86 owing |
| 06 Other income and cost base | Box 26 feeds T1 line 13000 and box 42 adjusts the units' cost base | $2,614.73 owing |

- Return 01 puts the full $1,800.00 from box 21 on Schedule 3 line 17600. The 50% inclusion gives $900.00 on T1 line 12700. The $800.00 in T3 box 25 ÷ $52,748.00 of net income × $4,643.81 of basic federal tax for T2209 purposes gives a $70.43 limit. That covers all $60.00 of the tax reported as `VARIOUS`, so T2036 is blank.
- Return 02 adds $1,250.50 and $849.51 on Schedule 3. Applying 50% once to $2,100.01 gives $1,050.01 after rounding. Federal Worksheet page 1 uses taxable dividends from the issuers' boxes. Page 8 uses their dividend credit amounts. The negative and positive box 42 adjustments both stay out of current income and tax.
- Return 03 has a $1,935.25 loss on the sale before the $900.24 T3 gain. This leaves a $1,035.01 net loss before inclusion and a $517.51 net capital loss on Schedule 3 line 19900. T1 line 12700 is blank.
- Return 04 would have $75,000.00 in net income and a $4,606.30 federal age amount before including the T3 dividends. Adding $25,300.00 of taxable dividends raises income before adjustments to $100,300.00, triggering a $1,026.90 OAS repayment. The repayment reduces net income to $99,273.10 for the $965.33 federal age amount and also goes on T1 line 42200. At that net income, the Saskatchewan age amount is zero and the $2,028.00 senior supplementary amount still applies.
- Return 05 has $825.00 of US tax on $5,500.00 of foreign income. T2209 row 2 uses $5,500.00 ÷ $41,130.00 × $3,625.14, including the $20.77 federal dividend credit added back under note (4). The $484.76 federal credit leaves $340.24. T2036 uses the same income ratio and $2,266.30 from SK428 row 69, giving $303.05 on SK428 row 70. The spouse's net income of $63,000.00 gives no spouse amount. [CRA Income Tax Folio S5-F2-C1](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-5-international-residency/folio-2-foreign-tax-credits-deductions/income-tax-folio-s5-f2-c1-foreign-tax-credit.html)
- Return 06 includes $28,000.00 from box 26 on T1 line 13000. The $400.00 box 42 adjustment belongs to the units' cost base for a future sale.

Each fixture uses `"compare": "listed"` and follows the calculation through T1 row 167 and the applicable refund or balance owing field. Lines use the five-digit code where printed and the printed row otherwise. Blank rows are omitted. Calculated zeros are kept, including the required zero on line 23500 where applicable. Only return 04 has a positive line 42200 to enter. Calculations use exact ratios and round to the nearest cent, half up. A separate integer-cent script checked all 638 listed amounts and the six minimum tax calculations from the inputs.

## Form T691 minimum tax

Part 1 row 1 copies T1 line 26000 and carries through rows 12 and 13. Where there is a gain, row 15 takes Schedule 3 line 19700, which carries through row 20. Row 21 copies T1 line 12700, and row 23 adds back the difference from row 22. Return 03 has a negative line 19700, so row 23 is zero as directed at row 15. Row 27 adds any row 23 adjustment to taxable income, which carries through rows 33, 34 and 44 to row 81.

Return 01 enters its $465.00 enhanced CPP deduction on row 58. It flows through rows 63 and 78 to the 50% add-back on row 80. Row 82 adds rows 80 and 81, and row 83 copies row 82. Rows 84 and 85 remove the dividend gross-ups using 13.0435% of T1 line 12010 and 27.5362% of the eligible portion of line 12000. The gross-ups carry through rows 86, 88 and 92 and are subtracted at row 93. Row 94 is the $177,882.00 exemption. Row 95 floors the difference at zero.

| Return | Row 1 | Row 23 | Row 58 | Row 80 | Row 83 | Row 84 | Row 85 | Row 93 | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | $52,748.00 | $900.00 | $465.00 | $232.50 | $53,880.50 | $60.00 | $228.00 | $53,592.50 | $0.00 |
| 02 | $43,057.57 | $1,050.00 | $0.00 | $0.00 | $44,107.57 | $60.00 | $532.00 | $43,515.57 | $0.00 |
| 03 | $35,000.00 | $0.00 | $0.00 | $0.00 | $35,000.00 | $0.00 | $0.00 | $35,000.00 | $0.00 |
| 04 | $99,273.10 | $0.00 | $0.00 | $0.00 | $99,273.10 | $1,500.00 | $3,800.00 | $93,973.10 | $0.00 |
| 05 | $41,130.00 | $0.00 | $0.00 | $0.00 | $41,130.00 | $30.00 | $0.00 | $41,100.00 | $0.00 |
| 06 | $28,000.00 | $0.00 | $0.00 | $0.00 | $28,000.00 | $0.00 | $0.00 | $28,000.00 | $0.00 |

The zeros show all operands used in the proof, including amounts that are blank on the form. All six stop at row 95. There is no minimum tax or special foreign tax credit to calculate.

## CRA sources

Checked the saved official 2025 PDF pages and printed `(25)` edition marks on **2026-12-24**.

- Trust and investment income slips. [T3, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t3/t3-fill-25e.pdf) · [T5, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf)
- Income, capital gains and the return through refund or balance owing. [5000-R, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [Schedule 3, pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf)
- Canadian dividends, investment income, OAS repayment, age amount and top-up credit. [5000-D1, pages 1, 2, 4, 7 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- Employment CPP and EI. [Schedule 8, pages 1 and 3–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) · [T2204, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf)
- Saskatchewan tax, age amount and dividend credit. [5008-C, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) · [5008-D, pages 1 and 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)
- Federal and provincial non-business foreign tax credits. [T2209, pages 1 and 3–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) · [T2036, pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf)
- Alternative minimum tax. [T691, Part 1, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
