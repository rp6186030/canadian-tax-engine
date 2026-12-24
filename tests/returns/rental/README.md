# Hand-worked rental returns for 2025 · #99

Seven invented returns for single Saskatchewan residents under 65 with no
dependants. Each taxpayer is the sole owner of their Canadian rental property
or properties, charges market rent and provides basic services. The figures
cover long-term rents and current expenses in 2025. No return claims capital
cost allowance or a minimum-tax carryover.

Each JSON uses `"compare": "listed"` and shows the rental entries, applicable
federal and Saskatchewan calculations, and the refund or balance owing. T776
uses its field codes and printed amount labels, including amount A. Part 4
amounts 2 to 5 have no entries for these sole owners without adjustments. The
amount at line 9369 carries to amount 6 and then to line 9946. Empty sources and
totals fed entirely by blank rows are omitted. Worked zeros and the printed
bracket constants are retained. Percentage results use the project's
nearest-cent, half-up rule. Schedule 8 and T2204 establish the amounts
transferred to T1. The six slips match the required CPP and EI and generate no
overpayments.

| Return | What it covers | T1 12600 | T1 outcome |
| --- | --- | ---: | ---: |
| 01 | Small profit on one property and lease premium on T776 line 8230 | $63.45 | Refund $834.50 |
| 02 | Shared expenses reduced by a $2,930.00 personal portion | $10,530.00 | Owing $789.07 |
| 03 | Rental loss reduces total income from $55,000.00 to $49,950.00 | −$5,050.00 | Refund $1,602.61 |
| 04 | Rental loss with mortgage interest and a $2,000.00 T691 adjustment | −$2,000.00 | Refund $1,381.38 |
| 05 | Rent only, with no T4 and no working income for CWB | $28,000.00 | Owing $2,614.73 |
| 06 | Rental profit reduces the basic Canada workers benefit to $1,043.50 | $6,000.00 | Owing $585.64 |
| 07 | Taxable income rises from $56,465.00 to $58,465.00, crossing the $57,375.00 federal threshold | $2,000.00 | Owing $287.38 |

In 01, T776 line 8299 is $13,300.40 gross rent plus the $400.10 lease premium.
In 06, Schedule 6 working income stays at $25,000.00. Adjusted family net income
is $30,785.00 after the $215.00 enhanced CPP deduction and the $6,000.00 rental
profit. The benefit reduction is 15% of $3,930.00, or $589.50. In 07, $1,090.00
falls in the second federal bracket at 20.5%.

## Form T691 · Part 1

Row 5 takes deductible mortgage interest from T776 line 8710. Row 6 is the
signed net rental result before that interest, floored at zero under footnote
(3). Row 7 (code 67830) is row 5 minus row 6, floored at zero. In 04 that is
$5,000.00 minus $3,000.00, leaving $2,000.00 to add back. The expense is
entirely rental mortgage interest, so the upper bound in issue #99 and the
exact amount give the same result. In 01 the profit before interest exceeds
the carrying charges and the add-back is zero. Footnote (11) excludes the
interest used in this calculation from the non-deductible property expense
adjustment at row 68.

The table shows dollar amounts. Zero operands for absent items are included
here to make the calculation explicit. There are no other Part 1 adjustments.
The exemption leaves row 95 at zero for all seven. The form says no alternative
minimum tax applies at that point. There is no Saskatchewan minimum-tax adjustment.

| Row and working | 01 | 02 | 03 | 04 | 05 | 06 | 07 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 · T1 26000 | 44,648.45 | 52,145.00 | 49,435.00 | 41,595.00 | 28,000.00 | 30,785.00 | 58,465.00 |
| 5 · Rental carrying charges | 6,100.00 | 0.00 | 0.00 | 5,000.00 | 0.00 | 0.00 | 0.00 |
| 6 · Net rental result plus row 5, floored at zero | 6,163.45 | 10,530.00 | 0.00 | 3,000.00 | 28,000.00 | 6,000.00 | 2,000.00 |
| 7 (67830) · Row 5 less row 6, floored at zero | 0.00 | 0.00 | 0.00 | 2,000.00 | 0.00 | 0.00 | 0.00 |
| 12, 13, 27, 33, 34, 44, 81 · Row 1 plus row 7, carried forward | 44,648.45 | 52,145.00 | 49,435.00 | 43,595.00 | 28,000.00 | 30,785.00 | 58,465.00 |
| 58, 63, 78 · T1 22215 | 415.00 | 385.00 | 515.00 | 405.00 | 0.00 | 215.00 | 535.00 |
| 80 · 50% of row 78 | 207.50 | 192.50 | 257.50 | 202.50 | 0.00 | 107.50 | 267.50 |
| 82, 83, 93 · Row 80 plus row 81, with no reductions | 44,855.95 | 52,337.50 | 49,692.50 | 43,797.50 | 28,000.00 | 30,892.50 | 58,732.50 |
| 94 · Printed basic exemption | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 |
| 95 · Row 93 less row 94, floored at zero | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |

## Sources and checks

The saved CRA PDFs were opened and checked for the printed `(25)` edition on
2026-12-23. Guide T4036 was checked on the same date.

- [T776, Statement of Real Estate Rentals, pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf)
- [T4036, Rental Income, chapters 2–3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html)
- [T1, 5000-R, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf)
- [Federal Worksheet, 5000-D1, page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- [Schedule 6, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf)
- [Schedule 8, Parts 2 and 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)
- [T2204, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf)
- [SK428, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)
- [T691, Part 1, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

A separate exact-arithmetic pass started from the inputs and checked all 722
listed amounts and the T691 table. The format test covers the existing fixtures
it discovers. The separate pass also checked the structure and line identities
of the seven rental fixtures.
