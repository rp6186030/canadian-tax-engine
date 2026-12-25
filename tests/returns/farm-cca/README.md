# 2025 Saskatchewan farm machinery CCA returns

The six filers are single Saskatchewan residents under 65 with no dependants. Each is the sole owner of one cash-method farm with a December 31 year-end. All equipment is used entirely on the farm. Purchases were new, made at arm’s length and ready for use in 2025. Capital costs reflect any sales tax recoveries. CPP applies for all 12 months. There are no CPT20 elections, AgriStability or AgriInvest entries, or EI agreements for self-employment. [Issue #197](https://github.com/rp6186030/canadian-tax-engine/issues/197)

Each return uses `"compare": "listed"` and runs through T1 row 167 and the applicable refund or balance owing. The listings include calculated zeros and skip unused fields and totals with no filled inputs. Area A follows the 2025 reaccelerated investment incentive rules printed in T2042 footnotes 6 and 8. Percentage results use nearest-cent, half-up rounding. Schedule 6 row 15 equals T1 line 23600 in all six returns and exceeds the $37,742.00 basic workers benefit cutoff. None of the filers received an RC210 slip or qualifies for the disability supplement.

| Return | Machinery calculation | T2042 9936 | T2042 9946 | T1 result |
| --- | --- | ---: | ---: | ---: |
| 01 Opening grain equipment | Class 8 and Class 10 opening UCC give $4,970.12 and $11,580.05 of CCA. | $16,550.17 | $44,868.37 | $10,523.95 owing |
| 02 Tractor trade-in | The new tractor costs $90,000.00. The $30,000.00 allowance is the old tractor’s fair market value and leaves $60,000.00 to pay. Area A columns 14 and 16 each take $30,000.00, leaving $60,000.00 of net 2025 additions for the 1/2 uplift. | $45,000.00 | $87,633.25 | $26,226.78 owing |
| 03 Combine sold, class continues | $23,500.00 less $725.00 in selling fees leaves $22,775.00 of proceeds. Class 10 stays open with a CCA base of $33,225.00. | $9,967.50 | $56,204.50 | $14,369.74 owing |
| 04 Sprayer recapture | $17,380.29 of net proceeds exceeds the $8,350.92 opening UCC. The $9,029.37 recapture enters line 9600 and increases gross farm income on T1 line 14099. | $0.00 | $64,403.21 | $17,453.04 owing |
| 05 Terminal loss and small tool | The last Class 10 machine leaves $6,014.88 for line 9790. The $348.63 Class 12 wrench set is eligible for 100% CCA and is exempt from the half-year rule. | $348.63 | $56,165.49 | $14,356.51 owing |
| 06 Wages and partial computer claim | The Class 50 computer’s maximum CCA is $2,440.73. That claim would leave a $603.05 farm loss. The farmer claims $1,350.00 instead and has a $487.68 farm profit. | $1,350.00 | $487.68 | $740.21 refund |

## Minimum tax

T691 row 1 takes T1 line 26000, which includes the net farm income from line 14100. All machinery is used in active farming. The film property, rental or leasing property, tax shelter and prior-year loss adjustments are blank. With the other adjustments blank, rows 12, 13, 27, 33, 34 and 44 carry row 1 through to row 81.

Row 57 takes the farm CPP deduction from T1 line 22200. In return 06, row 58 also takes the employment CPP deduction from T1 line 22215. Row 63 adds the applicable deductions. Row 78 carries that total and rows 79 and 80 apply 50%. Row 82 adds rows 80 and 81, and row 83 carries the result. Row 93 carries row 83 because row 92 is blank. Row 95 subtracts the $177,882.00 exemption on row 94, with zero as the minimum. All six stop at row 95 with no minimum tax. T1 line 42200 and SK428 row 68 are blank.

Amounts are in dollars. A dash indicates a blank field.

| Return | 1, 12, 13, 27, 33, 34, 44, 81 | 57 | 58 | 63, 78 | 80 | 82, 83, 93 | 94 | 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 41,993.26 | 2,875.11 | — | 2,875.11 | 1,437.56 | 43,430.82 | 177,882.00 | 0.00 |
| 02 | 82,129.15 | 5,504.10 | — | 5,504.10 | 2,752.05 | 84,881.20 | 177,882.00 | 0.00 |
| 03 | 52,541.53 | 3,662.97 | — | 3,662.97 | 1,831.49 | 54,373.02 | 177,882.00 | 0.00 |
| 04 | 60,170.44 | 4,232.77 | — | 4,232.77 | 2,116.39 | 62,286.83 | 177,882.00 | 0.00 |
| 05 | 52,505.24 | 3,660.25 | — | 3,660.25 | 1,830.13 | 54,335.37 | 177,882.00 | 0.00 |
| 06 | 59,888.78 | 33.90 | 565.00 | 598.90 | 299.45 | 60,188.23 | 177,882.00 | 0.00 |

## Sources and checks

Checked the saved CRA form pages for their printed `(25)` edition and checked the CRA guidance on 2026-12-25.

- [T2042, pages 2–3, 5–6 and 8–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) for the income and expense lines, CCA, sale proceeds, recapture and terminal loss.
- [T4002 chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) and [the CRA class and rate chart](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html) for class assignments, net proceeds and the half-year exception for ordinary small tools.
- [Income Tax Folio S3-F4-C1, paragraphs 1.45 and 1.47](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html) for full capital cost and the fair market value limit on the trade-in portion. [CRA proceeds of disposition definition](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-22900-other-employment-expenses/capital-cost-allowance.html) for the allowance received on a trade-in.
- [Schedule 8, pages 3–4 and 6–11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [T2204, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf) and [Schedule 6, page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf).
- [T1, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [Federal Worksheet, page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [SK428, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) and [T691, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).

A separate Python script recalculated all 913 amounts, six CPP month counts and six T691 proofs from the inputs using integer cents and exact fractions. `npm ci`, both type checks and all 29 format tests passed. Engine comparison is pending integration.
