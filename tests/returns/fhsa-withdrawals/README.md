# FHSA withdrawals on 2025 Saskatchewan returns

Six invented returns for [issue #183](https://github.com/rp6186030/canadian-tax-engine/issues/183#issuecomment-8071143722). Each person is single, has no dependants and lived in Saskatchewan throughout 2025. The returns use `compare: listed` and show the form amounts through the refund or balance owing. The home purchase cases leave the separate home buyers’ credits blank. The employees have adjusted family net income above the $37,742.00 basic Canada workers benefit cutoff.

| Return | What to check | Outcome |
| --- | --- | --- |
| 01-taxable-withholding | A $6,000.00 taxable withdrawal goes to T1 12905. The $1,200.00 in box 30 increases T1 43700 to $11,200.00. Schedule 15 is blank. | Owing $1,889.18 |
| 02-open-and-qualify | All $7,500.33 from box 18 goes on 68935. Row 2 (68940) removes $1,500.33 made after the first qualifying withdrawal. Only $6,000.00 goes to T1 20805. Step 4 reports a $6,000.00 qualifying withdrawal and the address box is ticked. | Refund $870.82 |
| 03-prior-opening-first-qualifying | Rows 7 and 8 both show $7,000.00 because the first qualifying withdrawal was in 2025. The $9,000.00 current contribution and $2,000.00 unused amount give an $11,000.00 deduction, putting taxable income below the first federal and Saskatchewan bracket cutoffs. Step 4 reports $16,000.00 and the address box is blank. | Refund $2,279.86 |
| 04-first-qualifying-in-2024 | Rows 7 and 8 show $5,000.00 and $3,000.00, so rows 9 and 11 carry the $2,000.00 contributed after the first withdrawal in 2024. The account is in its final participation year. The $2,000.00 deduction on row 57 comes from the unused portion of the $3,000.00 paid before that withdrawal. | Owing $449.18 |
| 05-taxable-other-and-unused | T1 12905 reports $4,500.00 from box 22. T1 12906 reports $1,250.42 of property pledged as loan security from box 28. The claim on 20805 is $1,200.00 and Schedule 15 row 58 leaves $1,800.00. | Owing $2,160.82 |
| 06-senior-oas-and-age | A $16,000.00 taxable withdrawal increases T1 23400 from $79,500.00 to $95,500.00. OAS repayment rises from zero to $306.90 on 23500 and 42200. With line 23600 at $95,193.10, the federal age amount falls from $3,931.30 to $1,577.33 and the Saskatchewan amount falls from $319.90 to zero. | Owing $4,186.95 |

Returns 01 and 06 had no 2025 contributions, qualifying withdrawals or unused contributions to deduct, so no part of Schedule 15 applies. The taxable withdrawals go directly to line 12905 and do not enter the annual deduction calculation. In return 05 the unused prior contributions trigger Steps 2 and 3. Each 2025 qualifying withdrawal goes to 68960, and the two Schedule 15 checkboxes are captured by `openedFirstIn2025` (68930) and `sameAddress` (68965).

Schedule 15 uses the form line codes and the existing fixture convention for amounts that are known to be zero. Where rows 7 and 8 are supplied, they are shown separately. Otherwise their difference is zero because there was no first qualifying withdrawal in 2024. Rows 30–32 concern the 2024 carryforward used for the transfer calculation. Row 33 is zero because row 29 is zero and row 32 is at least $8,000.00. The taxable-only cases omit T1 20805 and all returns omit blank deductions and credits, including any unfed 25700 or 41600. T1 42200 appears only for return 06.

The five employees each have $65,000.00 of pensionable and insurable pay. Schedule 8 uses twelve months and a $3,500.00 exemption. On $61,500.00, the base and first enhanced contributions are $3,044.25 and $615.00, and there is no CPP2. The $3,659.25 in T4 box 16 matches both amounts. T2204 calculates $1,066.00 of required premiums at 1.64%, exactly the amount withheld, and no EI overpayment.

## Form T691

Row 1 copies T1 26000. The FHSA income is already in that amount. T691 does not add the FHSA deduction back. Rows 12, 13, 27, 33, 34 and 44 carry row 1 through without adjustments. The only add-back is enhanced CPP on row 58, which carries through rows 63 and 78 and is multiplied by 50% on row 80. Row 81 copies row 44. Rows 82 and 83 carry the sum of rows 80 and 81. There is no reduction on row 92, so row 93 equals row 83. Row 95 is zero after the printed exemption and the form ends the minimum tax calculation there.

| Return | Row 1 taxable income | Row 58 enhanced CPP | Row 80 half of row 58 | Row 93 adjusted taxable income | Row 94 exemption | Row 95 after exemption |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | $70,385.00 | $615.00 | $307.50 | $70,692.50 | $177,882.00 | $0.00 |
| 02 | $58,385.00 | $615.00 | $307.50 | $58,692.50 | $177,882.00 | $0.00 |
| 03 | $53,385.00 | $615.00 | $307.50 | $53,692.50 | $177,882.00 | $0.00 |
| 04 | $62,385.00 | $615.00 | $307.50 | $62,692.50 | $177,882.00 | $0.00 |
| 05 | $68,935.42 | $615.00 | $307.50 | $69,242.92 | $177,882.00 | $0.00 |
| 06 | $95,193.10 | $0.00 | $0.00 | $95,193.10 | $177,882.00 | $0.00 |

## Sources and checks

Checked December 25, 2026 against the saved CRA PDF pages marked `(25)` and the CRA slip and reporting instructions. A separate script recalculated all 774 amounts in integer cents and checked all six T691 calculations. It also checked the new JSON files for duplicate rows and missing workings because the format test covers the top-level returns. The first pass used Decimal and the project’s nearest-cent, half-up convention. Comparison with the engine is pending.

- [Schedule 15, pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s15/5000-s15-25e.pdf), [T4FHSA slip and instructions](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4fhsa/t4fhsa-fill-25e.pdf) and [CRA FHSA reporting instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/reporting-fhsa-activities-income-benefit-return.html).
- [CRA line 12905](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12905.html), [line 12906](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12906.html) and [line 43700](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-43700-total-income-tax-deducted.html).
- [T1, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [Federal Worksheet, pages 2, 4, 5 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [line 11500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-11500-other-pensions-superannuation.html) and [line 31400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31400-pension-income-amount.html).
- [Schedule 8, pages 1 and 3–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [T2204, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf) and [Schedule 6, page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf).
- [SK428, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), [Worksheet SK428, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf) and [T691, Part 1, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).
