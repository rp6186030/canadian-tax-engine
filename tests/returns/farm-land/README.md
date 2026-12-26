# 2025 Saskatchewan farm land returns

Six invented returns for [issue #250](https://github.com/rp6186030/canadian-tax-engine/issues/250#issuecomment-8100498865). The owners were Canadian residents throughout the relevant years and Saskatchewan residents throughout 2025. Each sale is for bare land, is fully paid in 2025 and is reported for the seller's own share. The qualified post-June 17, 1987 parcels satisfy the 24-month ownership and two-year farming tests. All prior deductions in these returns were claimed after 2000.

The figures follow the saved CRA forms with their printed `(25)` editions. A second integer-cent calculation checked all 1,605 dollar amounts and six CPP month counts. The JSONs use `"compare": "listed"` and follow the applicable lines through T1 row 167 and the refund or balance owing. The two returns with minimum tax show the full applicable T691 calculation through the carryover balance, including the provincial addition. Expected figures were worked without using engine output.

## Parcels

| Return and parcel | Acquired | Use in 2025 | Qualified | Proceeds | Adjusted cost base | Outlays | Gain or loss |
| --- | ---: | --- | --- | ---: | ---: | ---: | ---: |
| 01, first quarter | 1984 | Farm | Yes | $447,620.50 | $99,200.00 | $5,745.50 | $342,675.00 |
| 01, second quarter | 2006 | Farm | Yes | $506,875.25 | $142,300.00 | $6,250.25 | $358,325.00 |
| 02, inherited land | 2021 | Other | No | $185,000.00 | $157,000.00 | $4,000.00 | $24,000.00 |
| 03, grain land | 1999 | Farm | Yes | $341,825.45 | $189,400.00 | $6,425.45 | $146,000.00 |
| 04, first parcel | 2002 | Farm | Yes | $746,015.21 | $128,000.00 | $8,015.21 | $610,000.00 |
| 04, second parcel | 2004 | Farm | Yes | $609,210.39 | $151,000.00 | $8,210.39 | $450,000.00 |
| 05, first rental parcel | 2003 | Rental | Yes | $287,400.00 | $176,400.00 | $3,000.00 | $108,000.00 |
| 05, second rental parcel | 2014 | Rental | Yes | $141,400.00 | $156,400.00 | $3,000.00 | −$18,000.00 |
| 06, former grain land | 2010 | Other | Yes | $174,000.00 | $150,000.00 | $4,000.00 | $20,000.00 |

## Form T657 limits and return outcomes

Chart 2025 Part 2 amount P reflects both the available lifetime room and the gain eligible under that chart. Amount Q takes the least of P and the two gains limits. T1 line 25400 carries the amount chosen up to that maximum.

| Return | Step 1 row 21 | Step 2 row 19 | Chart 2025 amount P | Maximum Q | T1 deduction | Result |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [01 Senior with two quarters](01-senior-two-quarter-sections.json) | $350,500.00 | $350,500.00 | $350,500.00 | $350,500.00 | $350,500.00 | Owing $39,640.70 |
| [02 Inherited land and shares](02-inherited-land-and-shares.json) | — | — | — | — | — | Refund $1,001.04 |
| [03 Investment history](03-farmer-with-investment-history.json) | $73,000.00 | $63,920.00 | $73,000.00 | $63,920.00 | $63,920.00 | Owing $11,375.87 |
| [04 AgriStability and lifetime limit](04-agristability-lifetime-limit.json) | $530,000.00 | $670,000.00 | $365,000.00 | $365,000.00 | $365,000.00 | Owing $149,817.51 before any T1237 credit |
| [05 Rental and carryforward loss](05-rental-loss-and-prior-capital-loss.json) | $41,000.00 | $38,200.00 | $45,000.00 | $38,200.00 | $38,200.00 | Owing $597.84 |
| [06 Parent taking a partial deduction](06-parent-with-partial-claim.json) | $10,000.00 | $10,000.00 | $10,000.00 | $10,000.00 | $6,000.00 | Refund $2,878.69 |

1. The 67-year-old farmer used the 1984 quarter principally in the farming business for at least five years while owning it. Both quarters go to Schedule 3 line 11000 and their $954,495.75 in gross proceeds go to T2042 line 9924. With no prior deductions, the $701,000.00 gain supports a $350,500.00 claim. The full taxable gain makes T1 line 23400 $411,767.35 and causes recovery of all $8,730.00 in OAS. After that repayment, T1 line 23600 is $403,037.35.
2. The employee inherited land with an established adjusted cost base. The deceased owner's land was never farmed by a qualifying user during the relevant ownership period. Schedule 3 line 13800 reports the $24,000.00 gain, and line 13200 shows the $29,000.00 share loss. Schedule 3 line 19900 is −$2,500.00. T1 line 12700 and the deduction are blank, so the three limits do not apply.
3. The 58-year-old farmer has $12,500.00 of earlier investment expenses and $4,200.00 of earlier investment income. These amounts accumulated after the $75,000.00 deduction on $76,000.00 of earlier eligible taxable gains. This year's $2,920.00 investment interest expense and $1,140.00 interest income make T936 amount C $10,080.00. T657 Step 2 row 19 is $73,000.00 + $76,000.00 − $75,000.00 − $10,080.00.
4. T1163 net farming income is $88,818.00. T1175 line 9924 reports $1,355,226.00, rounding only after adding the two exact proceeds ($1,355,225.60). The $260,000.00 prior deduction leaves $365,000.00 in lifetime room and $165,000.00 of eligible taxable gain after the current deduction. T1 taxable income is $248,313.90, above the $53,463.00 threshold on T1237. Form T1237 row 12 would have $165,000.00 and the Saskatchewan farm and small business capital gains tax credit may be available. The fixture records the possible credit and leaves SK428 line 61499 blank.
5. The owner farmed both parcels before renting them. T776 line 9924 uses $428,800.00 in gross proceeds, and the rental operations give a $2,800.00 loss. The $90,000.00 net qualified gain and $6,000.00 share gain give $48,000.00 on T1 line 12700. The owner uses $7,000.00 of a $11,000.00 assessed 2024 share loss. T936 Chart A attributes $3,000.00 of taxable gains to the shares. T657 Step 1 row 16 uses the remaining $4,000.00 of the loss claim. Since the $3,000.00 also enters T936 as both additional income and additional expense, CNIL is $2,800.00.
6. The single parent met the farm-use tests before leaving farming and had no rental receipts in 2025. The parent claims $6,000.00 of a possible $10,000.00, with net income of $51,615.00 for CCB and taxable income of $45,615.00 for income tax. The child's sixth birthday is in April. CCB row 20 is $7,220.54 for July through April and $5,946.54 for May and June. Averaging the 12 row 20 amounts gives $7,008.20 for the Annual row after dropping the fractional cent. The scheduled payments total $7,008.18.

## Form T691

| Return | Part 1 row 93 adjusted income | Part 1 row 95 above exemption | Part 7 row 2 basic federal tax | Part 5 row 11 additional tax | T1 line 41700 with minimum tax | SK428 row 68 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | $264,668.68 | $86,786.68 | $5,131.66 | $11,416.48 | $16,548.14 | $5,708.24 |
| 04 | $635,065.95 | $457,183.95 | $54,326.18 | $38,099.21 | $92,425.39 | $19,049.61 |

For the other four returns, the money rows below reconstruct the exemption test in Part 1. Row 83 adds taxable income on row 1, the capital-gain adjustment from row 23, and the 50% expense adjustment on row 80. Row 92 carries the 40% deduction adjustment through rows 87 and 88. There are no other adjustments in these cases.

| Return | Row 1 | Row 23 | Row 78 | Row 80 | Row 83 | Rows 87, 88 and 92 | Row 93 | Row 94 exemption | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 02 | $63,395.00 | $0.00 | $605.00 | $302.50 | $63,697.50 | $0.00 | $63,697.50 | $177,882.00 | $0.00 |
| 03 | $46,624.25 | $73,000.00 | $5,595.75 | $2,797.88 | $122,422.13 | $25,568.00 | $96,854.13 | $177,882.00 | $0.00 |
| 05 | $52,505.00 | $48,000.00 | $495.00 | $247.50 | $100,752.50 | $15,280.00 | $85,472.50 | $177,882.00 | $0.00 |
| 06 | $45,615.00 | $10,000.00 | $385.00 | $192.50 | $55,807.50 | $2,400.00 | $53,407.50 | $177,882.00 | $0.00 |

In 02, Schedule 3 line 19700 is −$5,000.00, so T691 Part 1 goes directly from the negative gain to zero on row 23. In 03, row 78 includes $2,675.75 of CPP from row 57 and $2,920.00 of investment interest from rows 64 and 68. In 05, there is no rental CCA or carrying charge on row 5, so row 7 is zero. The $7,000.00 claim is within the allowable carried 2024 share loss for both ordinary and minimum tax, so row 42 adds nothing. Rows 58 and 78 in 02, 05 and 06 contain only enhanced employment CPP.

## Sources

Checked 2026-12-26.

- [Schedule 3, pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf), [T657, pages 3–4, 25 and 27](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t657/t657-25e.pdf) and [T936, pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t936/t936-25e.pdf).
- [T4002 chapter 6](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-9.html), [2025 capital gains guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) and [Finance Canada's explanatory notes on carried capital losses for minimum tax](https://fin.canada.ca/drleg-apl/2024/nwmm-amvm-0424-n-2-eng.html).
- [T2042, pages 2–3 and 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf), [T1163, pages 3–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1163/t1163-25e.pdf), [T1175, page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf), [RC4060 chapter 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4060/rc4060-05.html) and [T776, pages 1–2 and 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf).
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), [SK428, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) and [T1237, pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1237/t1237-25e.pdf).
- [T1, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [federal worksheets, pages 1–4 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [Schedule 5, page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), [Schedule 8, pages 3–7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf).
- [CCB amounts](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html), [2026 payment dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/payment-dates.html) and [2027 payment dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/benefit-payment-dates.html).
