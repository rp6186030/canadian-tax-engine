# 2025 Saskatchewan rental sales with a price adjustment

Six invented returns follow the [#258 contract](https://github.com/rp6186030/canadian-tax-engine/issues/258#issuecomment-8103042058). All owners are single Saskatchewan residents throughout 2025. They are sole owners and held their housing units for more than 365 days. Each building was always a long-term rental and was sold at fair market value together with its necessary land. There was no related-party sale of the necessary land, limited capital cost from a related purchase or change of use, or reportable prior land gain on Calculation A row 5. There are no additions, previous minimum-tax carryovers, mortgage penalties, personal use or reserves.

## Selling costs

Apply Calculation A to gross values, subtract each property's selling costs once from its deemed proceeds, then cap the building amount at capital cost for Area E. T4036 directs the gross deemed amount from Calculation A row 13 to Area E column 3. Its column 5 instructions define column 3 using “your proceeds of disposition minus any related expenses” and the cost cap. T4037's UCC definition explicitly applies the deduction for selling outlays to actual or deemed proceeds. Folio paragraphs 1.91–1.92 compute the allocation using fair market values and the two cost limits. The allocation establishes the proceeds before the expense deduction. Schedule 3 uses the same gross proceeds and subtracts the expenses in its own gain calculation. The sale-only costs stay out of rental operating expenses. [T4036 chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html), [T4037 UCC definition and chapter 2](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html), [Folio S3-F4-C1 paragraphs 1.85–1.94](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html).

Folio paragraph 1.88 covers necessary land sold by a connected person within the building owner's tax year. Paragraph 1.90 addresses market value for a pool share in specified related purchases and changes of use. Paragraph 1.93 restricts the worksheet to the land necessary to use the building and calls for a reasonable split of proceeds and basis. Case 05 applies that split. All six use the same-year rule, so paragraph 1.94's different-year calculation does not apply. [Folio S3-F4-C1 paragraphs 1.87–1.94](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html).

## Property and tax results

Amounts are in dollars. Building gross is Calculation A row 13. Area E is after building selling costs and the class cost cap. Area F is gross, including the separate rented farmland in case 05.

| Return | Building gross | Area E 9928 | Area F 9924 | Terminal loss | CCA | Net rent | S3 gain | Settlement |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| [01 Selling costs on building and land](01-building-and-land-selling-costs.json) | 62,000.00 | 59,899.80 | 134,000.70 | 2,100.20 | 0.00 | 17,820.20 | 5,850.20 | Owing $801.06 |
| [02 Continuing Class 1 pool](02-continuing-class-balance.json) | 26,666.16 | 25,415.98 | 22,134.51 | | 1,194.37 | 26,055.63 | 8,533.47 | Owing $3,195.32 |
| [03 Costs exceed actual building price](03-costs-exceed-actual-building-price.json) | 35,500.30 | 25,749.50 | 80,500.30 | 10,751.45 | 0.00 | 4,758.55 | 0.00 | Refund $250.00 |
| [04 Land breaks even](04-land-breaks-even-no-move.json) | 48,250.00 | 47,474.40 | 136,500.40 | 4,026.20 | 0.00 | 20,373.80 | 0.00 | Owing $708.18 |
| [05 Farmhouse with separate rented fields](05-farmhouse-yard-and-rented-fields.json) | 80,050.90 | 78,450.50 | 227,500.80 | 5,800.30 | 0.00 | 17,840.00 | 44,649.47 | Owing $5,655.92 |
| [06 Moved price and minimum tax](06-moved-price-minimum-tax.json) | 63,500.00 | 60,300.00 | 668,300.50 | 3,200.00 | 0.00 | 11,800.00 | 530,000.00 | Owing $112,284.34 |

1. Calculation A transfers $13,499.80 from the lot price of $147,500.50 to the building. The $2,100.20 in building costs reduces its $62,000.00 deemed proceeds to $59,899.80 and gives a $2,100.20 terminal loss. For the land, $134,000.70 less $124,000.00 of basis and $4,150.50 of selling costs gives a $5,850.20 gain.
2. The retained building cost $42,700.00. Both buildings originally cost less than $50,000 each and share a Class 1 pool. Calculation A row 9 is $55,275.33 multiplied by $39,800.00 ÷ $82,500.00, rounded to $26,666.16. Gross building proceeds rise from $17,000.67 to $26,666.16. Deducting $1,250.18 of selling costs leaves $25,415.98 in Area E and $29,859.35 in the pool before CCA. The $1,194.37 claim leaves $28,664.98 of closing UCC.
3. The seller spent $9,750.80 on fixing up the building solely for the sale. This exceeds the $8,500.55 actual building price. The $26,999.75 of gain available from the land increases deemed building proceeds to $35,500.30. The expense fits within those deemed proceeds and leaves $25,749.50 in Area E. The lot's deemed gross equals its ACB. Net rental income is $4,758.55 and the owner receives a refund of the $250.00 instalment paid.
4. The lot's $136,500.40 actual proceeds equal its basis. Row 8 limits the deemed building price to its $48,250.00 actual price. The $775.60 building fee leaves $47,474.40 in Area E and the $51,500.60 opening UCC produces a $4,026.20 terminal loss.
5. The farmhouse yard has a $38,250.70 gross price and a $31,000.40 ACB. Its $7,250.30 difference caps the move to the building, even though the opening UCC exceeds the building's own price by $11,450.20. The $1,350.53 yard selling costs produce a land loss of that amount. The extra fields have been held for rent and are entered once in farm land sales with rental use and no qualified property claim. They sell for $196,500.40, less $145,000.20 of basis and $5,500.20 of selling costs, for a $46,000.00 gain. Combined Area F is $31,000.40 plus $196,500.40. The year’s rent includes both the dwelling and the field lease. Both land results feed the taxable rental gain on T691 row 6.
6. The lot gives up $11,400.00 to bring the building to $63,500.00. The $3,200.00 building costs produce a terminal loss, while the $13,300.50 land costs reduce the land gain to $530,000.00. The 50% inclusion adds $265,000.00 to $11,800.00 of net rent. The $1,100.25 on T776 line 8710 is qualifying mortgage interest and appears on T691 row 5.

## T691 Part 1

Row 5 includes claimed rental CCA and eligible carrying charges. Under note 3, row 6 adds those amounts back to net rental income and includes the taxable gain from the rental dispositions before flooring at zero. The terminal loss is already in net rental income. Rows 22–23 add the remainder of the capital gain after the amount already counted as taxable. There are no other Part 1 adjustments.

| Row | Working | 01 | 02 | 03 | 04 | 05 | 06 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | Taxable income from T1 line 26000 | 20,745.30 | 30,322.37 | 4,758.55 | 20,373.80 | 40,164.74 | 276,800.00 |
| 5 | Rental CCA plus eligible carrying charges | 4,700.00 | 1,194.37 | 0.00 | 0.00 | 0.00 | 1,100.25 |
| 6 | Net rental income plus row 5 and taxable rental gains | 25,445.30 | 31,516.74 | 4,758.55 | 20,373.80 | 40,164.74 | 277,900.25 |
| 7 | Row 5 less row 6, floored at zero | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| 12, 13 | Add rows 1 and 7 | 20,745.30 | 30,322.37 | 4,758.55 | 20,373.80 | 40,164.74 | 276,800.00 |
| 15, 20 | Carry Schedule 3 line 19700 | 5,850.20 | 8,533.47 | 0.00 | 0.00 | 44,649.47 | 530,000.00 |
| 21 | T1 line 12700 when filled | 2,925.10 | 4,266.74 | | | 22,324.74 | 265,000.00 |
| 22, 23 | Row 20 less any row 21 | 2,925.10 | 4,266.73 | 0.00 | 0.00 | 22,324.73 | 265,000.00 |
| 27, 33, 34, 44, 81 | Add rows 13 and 23 and carry to row 81 | 23,670.40 | 34,589.10 | 4,758.55 | 20,373.80 | 62,489.47 | 541,800.00 |
| 82, 83 | Carry row 81 because row 80 adds zero | 23,670.40 | 34,589.10 | 4,758.55 | 20,373.80 | 62,489.47 | 541,800.00 |
| 93 | Carry row 83 because row 92 subtracts zero | 23,670.40 | 34,589.10 | 4,758.55 | 20,373.80 | 62,489.47 | 541,800.00 |
| 94 | Printed basic exemption | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 |
| 95 | Row 93 less row 94, floored at zero | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 363,918.00 |

Cases 01–05 stop at the exemption test. Case 06 continues through the federal tax comparison, settlement and carryover. No foreign tax credit applies, leaving Part 4 blank.

## Case 06 minimum tax and carryover

| Part | Rows | Amount | Working |
| --- | --- | ---: | --- |
| 1 | 19, 43, 53, 54, 63, 68, 76, 77, 78, 80, 88, 92 | 0.00 | No other gains, losses, expense deductions, dividend or capital gains deduction adjustments |
| 1 | 97 | 74,603.19 | Apply 20.5% to row 95 |
| 1 | 98, 102 | 1,054.01 | Apply 50% to T1 line 33800 |
| 1 | 103 | 73,549.18 | Subtract row 102 from row 97 |
| 2 | 1 | 66,117.23 | Carry T1 line 40400 |
| 2 | 2, 4 | 2,108.01 | Carry T1 line 35000 |
| 2 | 5, 7 | 64,009.22 | Subtract the credit. No prior carryover applies |
| 3 | 1, 6, 10, 15 | 64,009.22 | Carry basic federal tax through to regular net federal tax |
| 3 | 4, 9, 14 | 0.00 | Zero surtax and credit adjustments |
| 5 | 1, 3 | 73,549.18 | Carry the minimum amount to net minimum tax |
| 5 | 4, 6 | 64,009.22 | Carry regular net federal tax |
| 5 | 7, 11 | 9,539.96 | Subtract regular net federal tax from net minimum tax |
| 5 | 10 | 0.00 | Zero investment tax credit adjustment |
| 6 | 1, 3 | 64,009.22 | Carry basic federal tax |
| 6 | 4, 5, 7, 8, 12, 14 | 73,549.18 | The minimum amount exceeds regular federal tax. Carry row 14 to T1 line 41700 |
| 6 | 11 | 0.00 | Zero federal surtax |
| 7 | 1 | 73,549.18 | Carry the minimum amount from Part 1 row 103 |
| 7 | 2, 4, 8, 13 | 64,009.22 | Carry basic federal tax through the applicable adjustments |
| 7 | 7, 11, 12 | 0.00 | Zero credit adjustments |
| 7 | 14 | 9,539.96 | Subtract row 13 from row 1 for the new carryover |
| 8 | 1, 8, 11, 12, 13, 16 | 0.00 | No prior-year carryover and a zero limit on any 2025 claim |
| 8 | 2, 4, 9 | 64,009.22 | Carry tax before applying minimum-tax carryover |
| 8 | 10 | 73,549.18 | Carry the minimum amount from Part 1 row 103 |
| 8 | 14, 15, 17 | 9,539.96 | The additional 2025 tax is available to carry into 2026 |

SK428 row 68 adds $4,769.98, which is half the difference between T691 Part 7 rows 1 and 2. Adding that to $33,965.18 of regular Saskatchewan tax gives T1 line 42800 of $38,735.16. T1 line 43500 combines this with $73,549.18 of federal tax, and row 167 carries the $112,284.34 balance owing to line 48500.

Each JSON uses the listed comparison through T1 row 167 and the applicable settlement line. A separate exact-arithmetic calculation checked the row identities, 874 listed amounts, six Schedule 3 holding answers and 190 amounts in the T691 workings.

## Sources

Checked December 26, 2026. The saved CRA form pages were viewed and print “(25)”.

- Rental dispositions, expenses and CCA. [T776 pages 1–4 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf), [T4036 chapters 3–4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html).
- Capital gains and the holding question. [Schedule 3 pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf), [T4037 for 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html).
- Federal and provincial settlement and minimum tax. [T1 pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [Federal Worksheet page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [SK428 pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), [T691 pages 1–10](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).
