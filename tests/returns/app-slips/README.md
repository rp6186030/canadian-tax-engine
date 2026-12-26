# App slip returns for 2025

All three people are invented, single and Saskatchewan residents throughout
2025. They have no children, other income or claims beyond the entries shown.
Blank slip boxes are omitted. The T3 and T5 entries represent sole holdings
outside registered plans. None of the slips has an unlisted code or a
footnote that changes its treatment.

| Return | Key checks | Settlement |
| --- | --- | ---: |
| [01 mixed](01-mixed.json) | T4, T5, T3 and regular T4E benefits, with a partial RRSP deduction | Owing $1,503.68 |
| [02 T4E only](02-t4e-only.json) | No T4, no CPP or EI premium credit, no repayment at this income | Refund $1,089.32 |
| [03 T5 and T3 only](03-t5-t3-only.json) | No T4, both kinds of Canadian dividends and US non-business tax | Owing $4,970.51 |

01 models 42 weekly pays. T4 boxes 14, 24 and 26 show $61,234.57.
Weekly CPP and EI deductions total $3,475.07 and $1,004.22. Schedule 8
uses the full-year CPP exemption of $3,500.00 and returns the $39.86
excess. Schedule 3 includes $382.78 from the $765.55 T3 gain.
Schedule 7 deducts $2,567.89 of $5,260.96 available and carries $2,693.07
forward. Taxable income is $66,136.72. The two Canadian slips show
$10,068.94 of tax withheld.

02 puts the $13,372.17 of regular benefits on T1 line 11900 once.
Someone can have a 30% rate printed on the slip without having to repay
EI. Net income is below $82,125, so line 23500 is zero. Both basic
personal amounts cover tax and the refund equals T4E box 22.

03 puts $8,321.60 of U.S. portfolio dividends on line 12100 with the
Canadian interest. T2209 row 2 uses $55,910.68 of net income. Note 4 adds
the $2,137.74 Canadian dividend credit back to $3,630.60 of basic federal
tax before multiplying by the income fraction. The result limits the
$1,248.24 of foreign tax to a federal credit of $858.54. T2036 applies
the same income fraction to Saskatchewan tax before the foreign credit,
giving $384.43 on SK428 row 70.

The mixed return lists every applicable monetary form row. The two
no-T4 returns use the listed-lines comparison through T1 row 167.
The expected values were worked separately from the engine. A second
pass used integer cents and exact fractions to check the slip dividend
groups, withholding, foreign-credit limits and all three settlements.

## Sources

Checked December 26, 2026. The saved return and worksheet forms are the
2025 editions.

- Income, deductions, credits and settlement. [T1, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) · [Worksheet SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)
- Payroll, RRSP contributions and EI benefits. [2025 payroll formulas](https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/payroll-deductions-t4127-payroll-deductions-formulas/t4127-jan-120th-edition-effective-january-1-2025/t4127-jan-payroll-deductions-formulas-computer-programs.html) · [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) · [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf) · [Schedule 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf) · [T4E](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf)
- Investment income and foreign credits. [T5 guide (2025)](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4015/t4015-25e.pdf) · [T3 instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t3-statement-trust-income-allocations-designations-slip-information-individuals.html) · [Schedule 3, page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) · [T2209, pages 1, 3 and 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) · [T2036](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf)
