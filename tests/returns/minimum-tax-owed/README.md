# Minimum tax and carryover for 2025 Saskatchewan returns

These six invented returns use the final contract for [issue #244](https://github.com/rp6186030/canadian-tax-engine/issues/244). All filers are single Saskatchewan residents for the full year. The fixtures include the applicable tax rows through T1 row 167 and the applicable T691 parts. Each money entry has a working. T691 uses printed row numbers. The other forms use a printed five-digit field code where available. Percentage-only rows are stated in the workings.

| Return | Main coverage | T1 41700 | SK428 row 68 | T691 Part 8 row 17 for 2026 | Settlement |
| --- | --- | ---: | ---: | ---: | ---: |
| 01 | T4 wages and a $530,000.00 gain on investment land | $80,999.55 | $2,601.87 | $5,203.73 | Owing $114,210.40 |
| 02 | Both types of Canadian dividends, a $190,000.00 cash gift and a gain on shares | $55,849.79 | $6,172.94 | $12,345.87 | Owing $48,693.98 |
| 03 | Rental house, $20,000.00 recapture and gains on both building and land | $97,390.68 | $5,924.48 | $11,848.96 | Owing $134,741.59 |
| 04 | U.S. dividends and withholding, a Canadian share gain and a cash gift | $47,476.63 | $11,262.93 | $22,438.42 | Owing $28,636.74 |
| 05 | $1,000.00 prior carryover claimed, with no minimum tax for 2025 | $38,467.74 | | $4,700.00 | Refund $4,824.33 |
| 06 | CPP, OAS and a share gain with an $8,000.00 OAS repayment | $79,391.68 | $5,463.73 | $10,927.46 | Owing $126,715.15 |

- In return 03, T691 Part 1 row 5 is $2,400.00 of mortgage interest. Row 6 uses $26,000.00 of net rent including recapture, adds back the $2,400.00 of interest and adds the $316,050.00 taxable property gain. Row 7 is zero.
- In return 04, Form T2209 gives $668.85 on T1 line 40500. T691 Part 4 row 11 gives $800.00. The special credit goes to T2036 row 2, which leaves $400.00 for the Saskatchewan credit. T691 Part 7 row 12 rounds the exact product of $131.15 and $800.00 divided by $1,200.00 to $87.43. The cash gift lowers regular federal tax enough to exercise this calculation.
- In return 05, the $6,500.00 balance includes $1,800.00 from 2018. The project chooses to use the 2018 portion first. The unclaimed $800.00 expires and is deducted on Part 8 row 16. T1 line 40427 is $1,000.00 and SK428 line 61540 is $500.00.
- In return 06, the federal worksheet caps the $30,726.90 income-based OAS recovery at $8,000.00 after the $200.00 overpayment already recovered. The repayment reduces T1 line 23600 and returns on line 42200. Line 42200 is blank in the other fixtures.

Ten earlier minimum-tax stops now have full settlements. Minimum-tax return 08 keeps the stop. Its Part 5 row 11 is $18,201.67 and its Part 2 row 7 is −$3,194.87. T691 keeps that row signed, while T1 line 42900 floors basic federal tax at zero. The contract leaves the Saskatchewan amount and carryover unresolved for that case.

## Sources and verification

Checked **2026-12-25**. The saved forms used for the calculations were inspected and show the printed year suffix `(25)`. The workings use the printed tax constants and the project's nearest-cent rounding. The ratios on the federal basic personal amount worksheet, the foreign tax credit forms and T691 Part 7 row 12 are carried at full precision to the money result.

- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1–10. Part 8 lists 2018–2024. The CRA line 40427 page also mentions 2016. The fixtures follow the form. [CRA line 40427](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-40427-minimum-tax-carryover.html)
- [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8, including the transfers at 40427, 41700 and 42200. [CRA line 41700](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/deductions-credits-expenses/line-41700-minimum-tax.html)
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3, and [Worksheet SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), pages 1 and 3. SK428 prints the additional minimum tax on row 68 and the foreign credit on row 70. The saved Saskatchewan guide refers to rows 67 and 69. [2025 Saskatchewan guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html)
- [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), lines 12000, 12010, 12100, 23500, 30000, 30100, 34990 and 40425.
- [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf), pages 2–4, and [T776](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf), Part 4 and Areas A, E and F.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 3–6, and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf), pages 1–2.
- [T2209](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf), pages 1 and 3–5, [T2036](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf), pages 1–2, and the [Canada–U.S. tax treaty](https://www.canada.ca/en/department-finance/programs/tax-policy/tax-treaties/country/united-states-america-convention-consolidated-1980-1983-1984-1995-1997-2007.html), Article X(2)(b).

A second script started from the fixture inputs and used integer cents and exact fractions. It matched the full row sets, 3,618 money amounts, four ratios and 12 CPP month counts across the 17 changed or added fixtures. It also matched all 11 existing inputs to their originals. The scratch scripts are outside the repository. Engine comparison is pending integration.
