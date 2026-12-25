# Security options and eligible mission pay on 2025 Saskatchewan returns

Six invented returns for [issue #193](https://github.com/rp6186030/canadian-tax-engine/issues/193#issuecomment-8072582484). The filers were Saskatchewan residents throughout 2025 and had no dependants. The couple was married throughout the year. All six use `compare: listed` and carry the calculations through the refund or balance owing.

| Return | What to check | Outcome |
| --- | --- | --- |
| 01-t4-boxes-38-and-39 | T4 box 14 already includes the $8,000.00 in box 38. The $4,000.00 in box 39 goes to T1 line 24900. The employee keeps the shares. | Refund $2,388.25 |
| 02-private-company-share-sale | An arm's-length employee held the CCPC shares for more than two years. Box 41 gives a $6,000.00 deduction. The $12,000.00 purchase cost plus the full $12,000.00 benefit gives a $24,000.00 cost base. Proceeds of $28,200.00 less that cost base and $200.00 of selling costs yield a $4,000.00 gain. The shares go in Schedule 3 Part 3 row 4. | Owing $2,549.18 |
| 03-two-t4s-and-rrsp | The first employer reports the benefit and deduction in boxes 90 and 91. Both box 14 amounts go to T1 line 10100. The $6,500.00 RRSP deduction is in Step 3, and the $5,000.00 options deduction is in Step 4. Schedule 7 page 1 directs the full RRSP claim to line 20800 because the employee deducts all contributions and has no other reason to complete the schedule. | Owing $333.44 |
| 04-sale-with-deferred-benefit | T1212 starts at $18,000.00, releases $10,000.00 on 65210 and carries $8,000.00 on 65220. Line 10100 adds the release to the current T4 salary and half the release goes to line 24900. The separate sale has $22,070.00 proceeds, a $20,000.00 cost base ($10,000.00 cost plus the benefit), and $70.00 of fees. | Owing $486.93 |
| 05-regular-force-mission | Box 14 includes all $83,000.00 of pay. Box 43 identifies the $27,500.00 deduction on T1 line 24400. The pension contribution is deducted in Step 3 and the mission pay is deducted in Step 4. | Refund $2,850.45 |
| 06-couple-canada-workers-benefit | The $6,000.00 benefit is already included in the $41,000.00 on line 10100. The claimant's adjusted family net income is $40,625.00 on Schedule 6. The $3,000.00 options deduction brings taxable income to $37,625.00. The spouse has $0.00 of working and net income. | Refund $4,852.56 |

In return 06, the only Step 3 deduction is $375.00 of enhanced CPP. T1 line 23600 is therefore $40,625.00 with or without the Step 4 deduction. Schedule 6 reduces the $2,813.00 basic benefit by 15% of ($40,625.00 − $30,639.00), giving $1,315.10. If the $3,000.00 deduction were mistakenly used to reduce net income, the benefit would rise by $450.00 to $1,765.10. The spouse's net income gives the claimant $16,129.00 on T1 line 30300 and $19,491.00 on SK428 line 58120. Neither spouse received an RC210 slip.

The T4 inputs distinguish pay subject to CPP or EI from total employment income. Non-cash options in returns 01 and 06 increase box 26 and leave box 24 at salary. The arm's-length CCPC share disposition in return 02 is outside both boxes. Return 03 has contributions from two employers and gets back $565.25 of CPP and $213.20 of EI. Return 04 has only current salary in the CPP and EI earnings boxes. The printed Schedule 8 fields 50339, 50340 and 50341 correspond to the existing fixture identifiers for Part 3 rows 1, 8 and 21.

## Form T691

Part 1 starts from taxable income after any T1 deduction on line 24400 or 24900. The table traces both deductions and every applicable carry through row 95. A dash indicates a blank form row. There are no donated option shares, prospecting deductions, deferred profit-sharing plan deductions, loss carryovers, or minimum tax carryovers.

| Row | Working | 01 | 02 | 03 | 04 | 05 | 06 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | T1 line 26000 | $59,395.00 | $72,385.00 | $83,426.00 | $60,485.00 | $47,426.00 | $37,625.00 |
| 12 | Carry row 1 | $59,395.00 | $72,385.00 | $83,426.00 | $60,485.00 | $47,426.00 | $37,625.00 |
| 13 | Carry row 12 | $59,395.00 | $72,385.00 | $83,426.00 | $60,485.00 | $47,426.00 | $37,625.00 |
| 15 | Schedule 3 line 19700 | — | $4,000.00 | — | $2,000.00 | — | — |
| 20 | Carry row 15 after blank row 19 | — | $4,000.00 | — | $2,000.00 | — | — |
| 21 | T1 line 12700 | — | $2,000.00 | — | $1,000.00 | — | — |
| 22 | Row 20 less row 21 | — | $2,000.00 | — | $1,000.00 | — | — |
| 23 | Carry row 22 for a positive row 20 | — | $2,000.00 | — | $1,000.00 | — | — |
| 27 | Add rows 13, 14, 23 and 26 | $59,395.00 | $74,385.00 | $83,426.00 | $61,485.00 | $47,426.00 | $37,625.00 |
| 28 | T4 boxes 39 and 91 | $4,000.00 | — | $5,000.00 | — | — | $3,000.00 |
| 29 | Half of T1212 row 2 under footnote (7) | — | — | — | $5,000.00 | — | — |
| 30 (67910) | Add rows 28 and 29 | $4,000.00 | — | $5,000.00 | $5,000.00 | — | $3,000.00 |
| 31 (67914 × 40%) | No gifts of publicly listed option shares | — | — | — | — | — | — |
| 32 | Row 30 less row 31, floored at zero | $4,000.00 | — | $5,000.00 | $5,000.00 | — | $3,000.00 |
| 33 | Add rows 27 and 32 | $63,395.00 | $74,385.00 | $88,426.00 | $66,485.00 | $47,426.00 | $40,625.00 |
| 34 | Carry row 33 | $63,395.00 | $74,385.00 | $88,426.00 | $66,485.00 | $47,426.00 | $40,625.00 |
| 35 | T4 boxes 41 and 92 | — | $6,000.00 | — | — | — | — |
| 36 | No prospector or grubstaker deduction | — | — | — | — | — | — |
| 37 | No deferred profit-sharing plan deduction | — | — | — | — | — | — |
| 38 (67918) | Add rows 35 to 37 | — | $6,000.00 | — | — | — | — |
| 44 | Add rows 34, 38 and 43 | $63,395.00 | $80,385.00 | $88,426.00 | $66,485.00 | $47,426.00 | $40,625.00 |
| 58 | Enhanced CPP from T1 line 22215 | $605.00 | $615.00 | $1,074.00 | $515.00 | $1,074.00 | $375.00 |
| 61 | Eligible mission pay from T1 line 24400 | — | — | — | — | $27,500.00 | — |
| 63 | Add rows 54 to 62 | $605.00 | $615.00 | $1,074.00 | $515.00 | $28,574.00 | $375.00 |
| 78 | Add rows 63, 68 and 77 | $605.00 | $615.00 | $1,074.00 | $515.00 | $28,574.00 | $375.00 |
| 79 | Printed rate | 50% | 50% | 50% | 50% | 50% | 50% |
| 80 | Row 78 times row 79 | $302.50 | $307.50 | $537.00 | $257.50 | $14,287.00 | $187.50 |
| 81 | Carry row 44 | $63,395.00 | $80,385.00 | $88,426.00 | $66,485.00 | $47,426.00 | $40,625.00 |
| 82 | Add rows 80 and 81 | $63,697.50 | $80,692.50 | $88,963.00 | $66,742.50 | $61,713.00 | $40,812.50 |
| 83 | Carry row 82 | $63,697.50 | $80,692.50 | $88,963.00 | $66,742.50 | $61,713.00 | $40,812.50 |
| 93 | Carry row 83 after blank row 92 | $63,697.50 | $80,692.50 | $88,963.00 | $66,742.50 | $61,713.00 | $40,812.50 |
| 94 | Printed basic exemption | $177,882.00 | $177,882.00 | $177,882.00 | $177,882.00 | $177,882.00 | $177,882.00 |
| 95 | Row 93 less row 94, floored at zero | $0.00 | $0.00 | $0.00 | $0.00 | $0.00 | $0.00 |

Row 95 ends the minimum tax calculation for each filer. T1 line 42200 is blank in all six because none has a social benefits repayment.

## Sources and checks

Checked December 25, 2026 against the saved official CRA pages marked `(25)` and the linked reporting instructions. The calculations use the project's nearest-cent, half-up rule. A separate exact-arithmetic script recomputed the figures from the inputs and checked the structure of the nested fixtures.

- [T1, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [Federal Worksheet, page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) and [SK428, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf).
- [Line 24900](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-24900-security-options-deductions.html), [Form T1212](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1212/t1212-25e.pdf), [CRA capital gains guide and cost base](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) and [Schedule 3, pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf).
- [Line 24400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-24400-canadian-forces-personnel-police-deduction.html) and [National Defence Regular Force pay statements](https://www.canada.ca/en/department-national-defence/services/benefits-military/pay-pension-benefits/pay/statement.html).
- [CRA payroll treatment of non-cash options and CCPC shares](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4130/employers-guide-taxable-benefits-allowances.html), [Schedule 8, pages 1 and 3–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf) and [Schedule 7, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf).
- [Schedule 5, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), [Schedule 6, pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) and [T691 Part 1, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).
