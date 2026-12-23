# Investment expenses for 2025 Saskatchewan returns

These six invented returns for issue #84 use `"compare": "listed"`. Each person
is single, under 65, resident in Saskatchewan all year and has no dependants.
The expenses were paid in 2025 to earn taxable investment income, qualify for
the deduction and were not reimbursed. A zero input for an unused category
leaves that worksheet row blank. Calculated zeros remain in the ledger.

| Case | T1 22100 | T1 26000 | T691 Part 1 row 93 | Result |
| --- | ---: | ---: | ---: | ---: |
| 01 Borrowing interest | $1,300.00 | $38,700.00 | $39,350.00 | Owing $5,289.73 |
| 02 All three expenses | $962.00 | $64,838.00 | $65,288.90 | Owing $12,499.53 |
| 03 Mixed dividends | $425.00 | $43,775.00 | $41,787.50 | Owing $4,497.49 |
| 04 Federal bracket change | $700.00 | $57,300.00 | $57,650.00 | Owing $10,016.48 |
| 05 Canada workers benefit | $1,000.00 | $30,000.00 | $30,500.00 | Refund $1,259.81 |
| 06 Donation limit | $199.99 | $40,001.00 | $40,101.00 | Refund $800.00 |

In 03, the dividend gross-ups enter income before the deduction. Both dividend
credits use the taxable dividends. In 04, the deduction moves $58,000.00 below
the $57,375.00 federal threshold while leaving it above $53,463.00 for SK428.

In 05, employment is CPP- and EI-exempt with zero earnings in boxes 26 and 24.
The claimant meets the basic CWB conditions and received an RC210. Schedule 6
uses $28,000.00 of working income and $30,000.00 of adjusted family net income.
The $200.00 advance enters T1 41500 separately from the $1,161.25 on 45300.

In 06, Schedule 9 limits the $30,100.00 gift to $30,000.75. T1 row 74 rounds
$5,800.145 to $5,800.15 and SK428 row 6 rounds $4,200.105 to $4,200.11.
Both taxes fall to zero after credits, so the instalments are refunded.

## Minimum tax and checks

T691 Part 1 includes borrowing interest on row 64 and investment counsel fees
on row 67. The other expenses in 02 fall outside rows 64 to 67. Row 68 (67924)
therefore includes $901.79 in that case. Rows 78 to 80 add back 50%, rounded
to $450.90. In 03, rows 84 and 85 remove $2,300.00 × 13.0435% and $6,900.00
× 27.5362%, respectively, after rounding each product. Every row 93 is below
the $177,882.00 exemption. Row 95 is zero and no minimum tax is owed.

The first pass used decimal arithmetic and the project's half-up rounding rule.
A separate scratch script rebuilt the ledgers from the JSON inputs with integer
cents and rational rates. All 588 amounts and their form, part and line keys
matched. The script also checked the six adjusted taxable incomes. Neither pass
used engine output. These are preparer checks pending independent review.

## Official 2025 forms checked December 23, 2026

- [Federal Worksheet, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 1, 2, 7 and 8 for investment income, expenses, top-up and dividend credits.
- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3 to 8 for income through settlement.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1 to 3 and [Worksheet SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), page 3 for line 61520.
- [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), steps 1, 2 and 4 for the basic benefit and advance.
- [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf), pages 1 and 2 for the donation limit and credits.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Part 1 through row 95.
