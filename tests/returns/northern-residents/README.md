# 2025 Saskatchewan northern residents deductions

These six invented Saskatchewan returns use the entry and row names from [issue #186](https://github.com/rp6186030/canadian-tax-engine/issues/186#issuecomment-8071792627). Each uses `"compare": "listed"` and carries the claim from T2222 through the refund or balance owing. The travel expenses and airfare quotes are invented case facts.

| Return | T1 net income 23600 | T1 deduction 25500 | T1 taxable income 26000 | Settlement |
| --- | ---: | ---: | ---: | ---: |
| 01 Zone A teacher | $70,134.00 | $8,030.00 | $62,104.00 | $1,924.37 refund |
| 02 Couple with Zone B flight | $55,475.00 | $2,437.63 | $53,037.37 | $531.49 owing |
| 03 Move from Zone B to Zone A | $62,405.00 | $5,698.00 | $56,707.00 | $291.53 refund |
| 04 Mine board and residency cap | $30,725.00 | $6,145.00 | $24,580.00 | $3,823.47 refund |
| 05 Parent and child travel | $69,335.00 | $10,347.54 | $58,987.46 | $1,595.67 refund |
| 06 Low income and workers benefit | $21,122.00 | $4,224.40 | $16,897.60 | $2,153.00 refund |

- **01.** The teacher maintained a home in Stony Rapids and was the only resident claiming the basic amount. Each of rows 1 and 2 is 365 days × $11.00. T1 net income already reflects the registered pension contribution and both enhanced parts of CPP.
- **02.** Each spouse claims $2,007.50 basic residency on their own return for 365 days × $5.50 in La Ronge. This fixture follows the spouse taking the flight. The $860.25 lowest return airfare limits the trip, and the 50% Zone B rate gives $430.13 on row 15. The other spouse claims no part of this traveller’s standard amount.
- **03.** The direct August 1 move keeps the period continuous. The filer maintained their own home for 212 days in La Ronge and 153 days in Stony Rapids. Both residency amounts apply in each zone, giving $2,332.00 for Zone B and $3,366.00 for Zone A.
- **04.** The worker had a temporary Zone B assignment from October 1, 2024 through March 31, 2025, at an invented mine site 20 km from the boundary of Fort McMurray, a population centre over 40,000. They kept their principal home in Saskatoon during the assignment and moved to their own dwelling in Stony Rapids on April 1. Only 90 site days fall in 2025. The site qualifies for basic residency and row 9 (67529) reduces its $495.00 to $120.00. Box 31 is exempt and stays out of T1 10100. The other 275 days qualify for both Zone A amounts, giving $6,050.00. Row 12 limits the combined $6,170.00 to $6,145.00. They file in Saskatchewan and report the Alberta employment slip once. Schedule 6 uses the unchanged $30,725.00 net income, giving a $1,052.50 workers benefit after the reduction.
- **05.** The parent uses the $1,600.00 taxable employer allowance for their own personal trip, limited by the $1,127.44 airfare. The child lived with the filer at each trip and at year-end. Of the child’s $1,200.00 standard amount, $460.00 goes to the personal trip and $740.00 to the medical trip. The medical trip is limited to $730.10 of expenses. These medical travel costs appear on T2222 only. T4 box 14 already includes the box 32 allowance. The filer has the lower taxable income of the two parents and claims the Saskatchewan dependent child amount.
- **06.** Without the claim, federal tax would be $332.28 and Saskatchewan tax $42.06. The $4,224.40 residency deduction brings both to zero. T1 23600 and Schedule 6 row 7 remain $21,122.00, so the $1,633.00 workers benefit stays the same and the $520.00 withholding is refunded in full.

The T2222 main rows show the issue’s calculated zeros for an active claim. Charts are shown for the two returns with travel, and each trip uses only the column for its zone. T1 line 25700 is filled in all six because line 25500 feeds it. T1 lines 41600 and 42200 are blank.

## Form T691

Row 1 copies T1 line 26000. Rows 12, 13, 27, 33, 34 and 44 carry that amount forward unchanged. Row 58 takes the enhanced CPP deduction, and row 62 takes the full T1 line 25500. Rows 63 and 78 total those two entries. Row 80 applies the printed 50%, and row 81 copies row 44. Rows 82 and 83 carry their sum. No T691 row 92 amount applies, so row 93 equals row 83. Row 95 floors row 93 less the printed row 94 exemption at zero. The form ends the minimum tax check there in all six cases.

| Return | Rows 1, 44, 81 | Row 58 CPP | Row 62 northern | Rows 63, 78 | Row 80 half | Rows 82, 83, 93 | Row 94 | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | $62,104.00 | $866.00 | $8,030.00 | $8,896.00 | $4,448.00 | $66,552.00 | $177,882.00 | $0.00 |
| 02 | $53,037.37 | $525.00 | $2,437.63 | $2,962.63 | $1,481.32 | $54,518.69 | $177,882.00 | $0.00 |
| 03 | $56,707.00 | $595.00 | $5,698.00 | $6,293.00 | $3,146.50 | $59,853.50 | $177,882.00 | $0.00 |
| 04 | $24,580.00 | $275.00 | $6,145.00 | $6,420.00 | $3,210.00 | $27,790.00 | $177,882.00 | $0.00 |
| 05 | $58,987.46 | $665.00 | $10,347.54 | $11,012.54 | $5,506.27 | $64,493.73 | $177,882.00 | $0.00 |
| 06 | $16,897.60 | $178.00 | $4,224.40 | $4,402.40 | $2,201.20 | $19,098.80 | $177,882.00 | $0.00 |

## Sources and checks

Checked December 25, 2026 against the saved CRA PDF pages marked `(25)` and the CRA guidance below. A separate integer-cent script checked 730 monetary rows, the child count and all six minimum-tax calculations using exact half-up rounding. Engine comparison is pending.

- [T2222, pages 1–5 and 7–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2222/t2222-25e.pdf), [CRA line 25500 and prescribed zones](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25500-northern-residents-deductions.html) and [special work sites in prescribed zones](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/benefits-allowances/housing-travel-assistance-benefits-paid-a-prescribed-zone/board-lodging-transportation-a-special-work-site.html).
- [T1, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) and [Federal Worksheet, page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf).
- [SK428, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) and [CRA Saskatchewan tax instructions for line 58210](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html).
- [Schedule 8, pages 1 and 3–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [T2204, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf) and [Schedule 6, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf).
- [T691, Part 1, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).
