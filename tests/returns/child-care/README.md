# 2025 Saskatchewan child care returns

Seven invented returns for [issue #132](https://github.com/rp6186030/canadian-tax-engine/issues/132). Each filer lived in Saskatchewan throughout 2025 and was under 65. The children lived with the filer or couple and had no infirmity. No special allowance was paid for any child. The expenses are eligible, unreimbursed daytime care costs supported by receipts. The single parents maintained a home for their children, had no child support obligation and had no competing eligible dependant claim. The Canada workers benefit and Saskatchewan active families benefit are outside these calculations.

Each JSON lists the relevant calculations through the refund or balance owing. T778 uses the printed five-digit code on numbered or unnumbered entries that have one. Box 67954 is informational and omitted as directed in issue #132. The entries use the project's nearest-cent, half-up rule for each money row.

| Return | T778 row 4 | Row 5 | Row 6 | Row 7 | T1 line 21400 | Outcome |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 Single parent, expenses limit | $8,000.00 | $6,250.25 | $32,000.02 | $6,250.25 | $6,250.25 | $4,335.06 refund |
| 02 Single parent, two-child limit | $13,000.00 | $14,000.25 | $43,333.33 | $13,000.00 | $13,000.00 | $4,974.04 refund |
| 03 Single parent, earned income limit | $8,000.00 | $7,800.25 | $6,666.67 | $6,666.67 | $6,666.67 | $3,247.95 owing |
| 04 Married, lower income | $8,000.00 | $5,750.25 | $44,000.00 | $5,750.25 | $5,750.25 | $614.14 owing |
| 05 Married, higher income, partner in school | $13,000.00 | $12,000.00 | $45,333.33 | $12,000.00 | $4,225.00 | $155.05 owing |
| 06 Married, lower income, row 8 | $13,000.00 | $12,000.00 | $32,000.00 | $12,000.00 | $7,775.00 | $2,518.88 refund |
| 07 Self-employed parent | $5,000.00 | $4,300.01 | $32,000.00 | $4,300.01 | $4,300.01 | $686.74 owing |

Return 02 has one child born in 2019 or later and one born from 2009 through 2018. The younger child is claimed as an eligible dependant and the older child is counted for the Saskatchewan child amount. Return 03 uses $10,000.01 of wages for row 6 and excludes $52,000.00 of bank interest. Return 07 uses $48,000.00 of professional profit after $1,000.00 of supplies and before the $3,092.75 CPP deduction. The child care expenses are deducted on T1 line 21400.

Returns 05 and 06 are the two sides of one couple. Before child care and social benefits repayment, their net incomes are $67,355.00 and $47,555.00. Their T1 line 23600 amounts after child care are $63,130.00 and $39,780.00. The higher-income spouse calculates first. On T778 row 10, $13,000.00 × 2.5% gives $325.00. Row 11 uses 10 weeks of the lower-income spouse's full-time study from January through March, for $3,250.00. Row 12 uses three separate months of part-time study from May through July, for $975.00. Both programs qualify. Row 13 (line 67980) adds to $4,225.00 and is below row 7. The lower-income spouse carries that amount into row 8 and deducts $7,775.00 on row 9. Both claims together equal the family's $12,000.00 of expenses. The lower-income spouse claims the two Saskatchewan child amounts. All seven deductions come from Part B or Part C.

## Form T691 minimum tax

For Part 1, row 1 is T1 line 26000. With none of the preceding adjustments, rows 12, 13, 27, 33, 34, 44 and 81 carry that amount. Row 52 takes T1 line 21400 and carries through rows 53 and 54. Row 57 takes the self-employed CPP deduction on T1 line 22200. Row 58 takes the enhanced CPP deduction on employment income on T1 line 22215. Row 63 adds the applicable amounts from rows 54, 57 and 58. Row 78 carries that sum and row 80 applies the printed 50% on row 79. Row 82 adds rows 80 and 81, and rows 83 and 93 carry the result because row 92 has no adjustment. Row 95 subtracts the printed $177,882.00 exemption on row 94 and floors at zero. Each return stops at row 95.

Amounts below are dollars. A dash marks an empty row.

| Return | Rows 1, 44, 81 | Rows 52–54 | Row 57 | Row 58 | Rows 63, 78 | Row 80 | Rows 82, 83, 93 | Row 94 | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 41,304.78 | 6,250.25 | — | 445.00 | 6,695.25 | 3,347.63 | 44,652.41 | 177,882.00 | 0.00 |
| 02 | 51,385.00 | 13,000.00 | — | 615.00 | 13,615.00 | 6,807.50 | 58,192.50 | 177,882.00 | 0.00 |
| 03 | 55,268.34 | 6,666.67 | — | 65.00 | 6,731.67 | 3,365.84 | 58,634.18 | 177,882.00 | 0.00 |
| 04 | 59,624.75 | 5,750.25 | — | 625.00 | 6,375.25 | 3,187.63 | 62,812.38 | 177,882.00 | 0.00 |
| 05 | 63,130.00 | 4,225.00 | — | 645.00 | 4,870.00 | 2,435.00 | 65,565.00 | 177,882.00 | 0.00 |
| 06 | 39,780.00 | 7,775.00 | — | 445.00 | 8,220.00 | 4,110.00 | 43,890.00 | 177,882.00 | 0.00 |
| 07 | 40,607.24 | 4,300.01 | 3,092.75 | — | 7,392.76 | 3,696.38 | 44,303.62 | 177,882.00 | 0.00 |

## CRA sources

Checked the saved official PDFs for the printed `(25)` edition on 2026-12-24.

- [T778](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf), pages 1–4, and [CRA guidance for line 21400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-21400-child-care-expenses.html).
- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 1 and 3–8, and the [Federal Worksheet, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 1 and 7.
- [Schedule 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), pages 2–4, and [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 1 and 3–7, [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1, and [T2125](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf), pages 2–3.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Part 1, pages 1–5.
