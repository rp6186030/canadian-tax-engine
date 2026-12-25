# 2025 Saskatchewan returns for foreign investment income

Six invented returns for issue #152. All filers were under 65 and lived in Saskatchewan throughout 2025. The married filer lived with their spouse all year. Each investment belongs to the filer alone. Amounts are in Canadian dollars. The filers have no foreign investment expenses, treaty-exempt income or minimum tax carryovers. [Issue #152](https://github.com/rp6186030/canadian-tax-engine/issues/152)

| Return | Foreign tax paid | T1 40500 | SK428 row 70 | Outcome |
| --- | ---: | ---: | ---: | --- |
| 01 US dividends, tax paid is smaller | $120.00 | $120.00 | — | $1,301.74 refund |
| 02 Federal limit leaves a Saskatchewan credit | $750.00 | $432.66 | $256.35 | $4,657.15 owing |
| 03 Two countries, two calculations | $200.01 | $116.13 | $72.44 | $5,522.26 owing |
| 04 Two countries, one calculation | $200.00 | $114.07 | $70.64 | $5,265.85 owing |
| 05 Unslipped foreign interest, no foreign tax | $0.00 | — | — | $9,639.60 owing |
| 06 Married filer, tax a cent over the limit | $15.00 | $10.25 | $4.74 | $9,407.47 owing |

- Return 01 has one T5 with $200,000.00 of Canadian interest in box 13, $800.00 of US dividends in box 15 and $120.00 of foreign tax in box 16. Federal Worksheet row 2 includes both kinds of income. The $162.84 T2209 row 2 limit exceeds the foreign tax paid, so the federal credit covers it in full and T2036 is skipped. The filer paid $65,000.00 in instalments.
- Return 02 adds the $165.90 Canadian dividend tax credit back to $3,295.39 on T1 line 42900, per T2209 note (4). Applying the $5,000.00 ÷ $40,000.00 income ratio to $3,461.29 gives $432.66 on T2209 row 2. T2036 uses the same ratio and $2,050.77 on SK428 row 69. Its $256.35 provincial limit is smaller than the remaining $317.34 of foreign tax.
- Return 03 uses `Country 1` for the US and `Country 2` for New Zealand. The two T2209 row 3 amounts feed the single T2209 row 12. The two T2036 row 5 amounts feed SK428 row 70. Pooling the countries would lower each credit by one cent.
- Return 04 includes $800.00 of US dividends on Federal Worksheet row 2 and $533.33 of New Zealand dividends on row 6. The $200.00 of combined foreign tax calls for one T2209 calculation and one T2036 calculation. Calculating the two countries separately would raise each credit by one cent.
- Return 05 puts the $840.25 of US interest without a slip on Federal Worksheet row 6. With no foreign tax paid, the foreign tax credit rows are blank. The full $6,000.00 RRSP contribution goes directly to T1 line 20800 under the instructions on Schedule 7 page 1. The Canadian taxable dividends and dividend credits use the issuer's boxes.
- Return 06 assumes the issuer converted and rounded four US dividend payments and four corresponding withholdings to Canadian cents before summing them on the T5. Each payment reports $24.99 of dividends and $3.75 of tax, with 15% withheld in the source currency. On the T5 totals, 15% of $99.96 rounds to $14.99. T2209 line 43100 and T2036 row 1 use that cap. The filer claims no line 23200 deduction and reports the full $99.96 on T1 line 12100. The spouse's net income is $63,000.00 and gives no spouse amount. T2209 notes (1) and (2) and the folio explain how tax deductible under subsection 20(11) is excluded from the credit even when the deduction is unclaimed. A deduction actually taken under subsection 20(11) or 20(12) would also affect the income calculation. [CRA Income Tax Folio S5-F2-C1, paragraphs 1.22–1.24 and 1.81](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-5-international-residency/folio-2-foreign-tax-credits-deductions/income-tax-folio-s5-f2-c1-foreign-tax-credit.html)

Each fixture records the working through T1 row 167 and the applicable refund or balance owing. It uses the five-digit CRA code where printed and the worksheet row otherwise. Blank rows are omitted and calculated zeros are kept, including the zero Social Benefits Repayment on line 23500. The zero transfer to line 42200 is omitted. Calculations use exact ratios and round monetary results to the nearest cent, half up. A separate integer-cent script checked all 596 monetary entries, one exact ratio and all six minimum tax calculations from the inputs.

## Form T691 minimum tax

Part 1 row 1 copies taxable income from T1 line 26000. It carries through rows 12, 13, 27, 33, 34, 44, 81, 82 and 83. The RRSP contribution deducted in return 05 needs no add-back on these rows. For returns 02 and 05, rows 84 and 85 remove the gross-ups on Canadian dividends. Row 84 multiplies the amount on T1 line 12010 by 13.0435%. Row 85 multiplies the difference between T1 lines 12000 and 12010 by 27.5362%. Their sum carries through rows 86, 88 and 92 to the subtraction on row 93. Row 95 subtracts the $177,882.00 exemption on row 94 and floors the result at zero.

| Return | Part 1 row 83 | Row 84 | Row 85 | Row 93 | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 01 | $200,800.00 | — | — | $200,800.00 | $22,918.00 |
| 02 | $40,000.00 | $60.00 | $228.00 | $39,712.00 | $0.00 |
| 03 | $40,384.40 | — | — | $40,384.40 | $0.00 |
| 04 | $39,343.33 | — | — | $39,343.33 | $0.00 |
| 05 | $58,750.25 | $150.00 | $760.00 | $57,840.25 | $0.00 |
| 06 | $55,099.96 | — | — | $55,099.96 | $0.00 |

Returns 02–06 stop at row 95. Return 01 continues through the minimum tax comparison.

| T691 rows | Return 01 working |
| --- | --- |
| Part 1 rows 97, 98, 102 and 103 | Row 97 is $22,918.00 × 20.5% = $4,698.19. Rows 98 and 102 use 50% of T1 line 33800 ($2,268.71), rounded to $1,134.36. Row 103 is $3,563.83. |
| Part 2 rows 1, 2, 4, 5 and 7 | Subtract $2,268.71 of non-refundable credits from $43,141.79 on T1 line 40400. Basic federal tax is $40,873.08. |
| Part 3 rows 1, 6, 7, 9, 10 and 15 | Rows 1 and 6 are $40,873.08. The $120.00 T2209 credit on rows 7 and 9 leaves $40,753.08 on rows 10 and 15. |
| Part 4 rows 2, 4 and 6 | Rows 2 and 4 are the $800.00 of foreign dividends on which tax was paid. Row 6 is $800.00 × 20.5% = $164.00. |
| Part 4 rows 7, 9, 10 and 11 | Row 7 is $120.00 × 66.6666% = $80.00, which carries to row 9. Row 10 is the smaller of $164.00 and $80.00. Row 11 is the larger of $80.00 and the $120.00 T2209 credit from Part 3 row 7. |
| Part 5 rows 1, 2 and 3 | $3,563.83 less the $120.00 special foreign tax credit leaves $3,443.83 of net minimum tax. |
| Part 5 rows 4, 6, 7 and 11 | Regular federal tax after the foreign credit is $40,753.08, with no federal surtax. Subtract it from $3,443.83 and floor at zero on row 7. With no investment tax credit adjustment, row 11 is $0.00 and no minimum tax is owed. |

## CRA sources

Checked the saved official PDF pages and printed `(25)` edition marks on **2026-12-24**.

- T1, pages 3–8. [5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf)
- Federal Worksheet, pages 1, 3, 7 and 8. [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- T5, page 1, and reporting interest and foreign dividends. [T5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf) · [CRA line 12100](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12100-interest-other-investment-income.html)
- Federal non-business foreign tax credit and Saskatchewan foreign tax credit. [T2209, pages 1 and 3–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) · [T2036, pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf)
- Saskatchewan tax and dividend tax credit worksheet. [5008-C, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) · [5008-D, page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)
- RRSP contributions and the rule for direct entry on T1 line 20800. [Schedule 7, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf)
- Alternative minimum tax. [T691, Parts 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

After the review of #152 split one question in two, the coordinator added `"foreignTaxConditions": true` to the five returns with foreign tax. No amount changed.
