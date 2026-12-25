# 2025 Saskatchewan returns for infirm partners and adult eligible dependants

Six invented returns for [issue #148](https://github.com/rp6186030/canadian-tax-engine/issues/148), using the adult dependant entries from [issue #144](https://github.com/rp6186030/canadian-tax-engine/issues/144). Everyone lived in Saskatchewan throughout 2025. The married filers lived with and supported their spouses all year. Each single filer supported one adult who lived with them in a home the filer maintained throughout the year. Each claim is made by one person, without a support-payment restriction or an attendant or facility care claim.

A dash marks a blank row. The outcome comes from T1 row 167.

| Return | 51090 | 51100 | T1 30300 | T1 30400 | T1 30425 | SK428 58120 | SK428 58160 | Outcome |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 01 Infirm spouse | 2,687.00 | — | 3,803.63 | — | 4,797.37 | 6,427.63 | — | $770.30 refund |
| 02 Zero spouse amount | 2,687.00 | — | 0.00 | — | 6,897.47 | — | — | $6,617.14 owing |
| 03 Healthy parent aged 70 | — | — | — | 3,228.75 | — | — | 8,539.75 | $5,845.76 owing |
| 04 Infirm adult child | — | 2,687.00 | — | 692.55 | 7,908.45 | — | 3,316.55 | $9,992.05 owing |
| 05 Infirm brother | — | 2,687.00 | — | 9,465.35 | 0.00 | — | 12,089.35 | $7,388.63 owing |
| 06 High-income employee with infirm spouse | 2,687.00 | — | 1,439.37 | — | 7,161.63 | 4,439.81 | — | $9,622.58 owing |

- Return 01 uses $15,012.37 of spouse net income. Schedule 5 caps the caregiver amount at $8,601.00 before subtracting the spouse amount.
- Return 02 uses $21,900.53 of spouse net income. Schedule 5 page 2 row 5 floors the spouse amount at zero. Page 4 row 4 then deducts zero from the $6,897.47 on row 3. The Folio describes how income can eliminate the spouse amount and how the additional caregiver amount depends on the available caregiver amount exceeding the spouse amount. [CRA Income Tax Folio S1-F4-C2, paragraphs 2.29, 2.38 and 2.65](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/series-1-individuals-1/income-tax-folio-s1-f4-c2-basic-personal-dependant-tax-credits.html)
- Return 03's parent was born in 1955 and had net income of $12,900.25. The line 58400 worksheet caps row 3 at $13,986.00, then row 4 deducts the $8,539.75 already claimed for the same parent on line 58160. The remaining caregiver amount is $5,446.25. A parent born in 1960 or earlier can meet the Saskatchewan caregiver conditions without an infirmity. [2025 Saskatchewan tax information, line 58400](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html)
- Return 04's adult child had an approved T2201 and $18,123.45 of taxable interest. Their own T1 row 98 and SK428 row 35 contain basic personal amounts of $16,129.00 and $19,491.00. The worksheets give a partial federal transfer of $8,143.55 and the full Saskatchewan transfer of $13,986.00. The adult supplement is zero on both worksheets.
- Return 05 chooses line 58200. Worksheet SK428 row 3 gives $12,573.35 and row 4 deducts the $12,089.35 already claimed for the brother on line 58160, leaving $484.00. The brother's own row 109 is $280.52, or 3% of $9,350.65. The filer paid $5,210.79 of eligible unreimbursed expenses in the 12 months ending December 31. That leaves $4,930.27 for T1 line 33199 and SK428 line 58729. The filer's income is all interest, below the earned-income requirement for claiming the refundable medical expense supplement.
- Return 06 has $196,827.43 in wages and a $1,074.00 enhanced CPP deduction. The Federal Worksheet uses the exact ratio of $17,871.43 to $75,532.00 to reduce the line 30000 amount to $15,752.56. Schedule 5 uses that amount on row 1. Saskatchewan uses the printed $21,440.00 spouse base on row 11.

Each listed row includes its working. The entries use the printed five-digit code where present and the printed row number otherwise. Blank rows are omitted and calculated zeros are shown. Percentages use nearest-cent, half-up rounding and the basic personal amount worksheet retains the exact ratio until row 9. A separate exact-arithmetic check used the fixture inputs to recalculate all 668 monetary entries, the Schedule 8 month count, the basic personal amount ratio and 46 T691 table values.

## Form T691 minimum tax

T691 Part 1 row 1 copies T1 line 26000. There are no adjustments on pages 1 to 3, so the amount carries through rows 12, 13, 27, 33, 34 and 44 to row 81. Return 06 alone enters a deduction on row 58 from T1 line 22215. It carries to rows 63 and 78, and row 80 takes 50%. Row 82 adds rows 80 and 81. This carries to rows 83 and 93, since row 92 is blank. Row 95 subtracts the exemption on row 94, with a floor of zero. Returns 01 to 05 stop at row 95.

Amounts are in dollars.

| Return | Part 1 rows 1, 44, 81 | Rows 58, 63, 78 | Row 80 | Rows 82, 83, 93 | Row 94 | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 59,238.64 | — | — | 59,238.64 | 177,882.00 | 0.00 |
| 02 | 48,010.17 | — | — | 48,010.17 | 177,882.00 | 0.00 |
| 03 | 48,670.89 | — | — | 48,670.89 | 177,882.00 | 0.00 |
| 04 | 70,102.36 | — | — | 70,102.36 | 177,882.00 | 0.00 |
| 05 | 61,245.12 | — | — | 61,245.12 | 177,882.00 | 0.00 |
| 06 | 195,753.43 | 1,074.00 | 537.00 | 196,290.43 | 177,882.00 | 18,408.43 |

Return 06 continues to Part 5. The minimum amount of $1,580.01 is below the regular net federal tax of $37,290.85, so Part 5 row 11 is zero.

| Part | Row | Amount | Working |
| --- | --- | ---: | --- |
| 1 | 97 | 3,773.73 | Multiply row 95 by 20.5%. |
| 1 | 98, 102 | 2,193.72 | Take 50% of T1 line 33800 ($4,387.43) on row 98 and carry it to row 102. |
| 1 | 103 | 1,580.01 | Subtract row 102 from row 97, with a floor of zero. |
| 2 | 1 | 41,678.28 | Copy T1 line 40400. |
| 2 | 2, 4 | 4,387.43 | Copy T1 line 35000 and carry it to row 4. |
| 2 | 5, 7 | 37,290.85 | Subtract row 4 from row 1. Carry row 5 to row 7 with no minimum tax carryover. |
| 3 | 4 | 0.00 | Enter zero as directed for a Saskatchewan resident without foreign business income. |
| 3 | 1, 6, 10, 15 | 37,290.85 | Copy Part 2 row 7 and carry it through Part 3. Row 4 is zero and the other additions and credits are blank. |
| 5 | 1, 3 | 1,580.01 | Copy Part 1 row 103 and carry it to row 3. Part 4 has no special foreign tax credit. |
| 5 | 4, 6 | 37,290.85 | Copy Part 3 row 15. Row 5 copies the zero on Part 3 row 4. |
| 5 | 7, 11 | 0.00 | Subtract row 6 from row 3, with a floor of zero. There is no investment tax credit adjustment on row 10. |

## CRA sources

Checked the official PDF pages and their printed `(25)` edition marks on **2026-12-24**.

- T1 pages 3 to 8 and Schedule 5 pages 1 to 4. [5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [5000-S5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf)
- Federal Worksheet pages 1, 3, 6 and 7. [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- SK428 pages 1 to 3 and Worksheet SK428 pages 1 and 2. [5008-C](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) · [5008-D](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)
- Schedule 8 pages 3 to 6, EI premium worksheet and box 13 of the interest slip. [5000-S8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) · [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf) · [T5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf)
- Alternative Minimum Tax, Parts 1 to 5, pages 1 to 8. [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
