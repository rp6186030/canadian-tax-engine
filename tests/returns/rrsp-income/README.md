# 2025 Saskatchewan returns for RRSP withdrawals and other income

Seven invented returns for issue #98, each with `compare: "listed"`. All filers
are single, under 65, resident in Saskatchewan throughout 2025 and have no
dependants. None makes a CPT20 election. Each listed line has a working through
T1 row 167 and the applicable refund or balance-owing line. Percentage results
round half up to cents under DECISIONS.md. Blank rows and totals with no entries
feeding them are omitted. Calculated zero amounts are kept. The form's five-digit
code identifies a coded row, including Schedule 7 row 4 (24500), Schedule 8 rows
1, 8 and 21 (50339, 50340 and 50341), and Schedule 6 rows 5 and 12 (38108 and 38110).

| Return | Coverage | Outcome |
| --- | --- | ---: |
| 01 | A $10,500.05 withdrawal and a small T4. T4RSP box 30 supplies $2,100.01 of withholding. | Refund $1,711.24 |
| 02 | Two T4RSP withdrawals, a $600.00 own-plan annuity and an $800.35 HBP repayment shortfall add to $9,501.35 on 12900. The annuity is outside the pension income amount because of the filer's age and the source of the payment. | Owing $261.31 |
| 03 | A deemed receipt of $24,500.00 on deregistration (box 26) and positive other RRSP income of $1,250.50 (box 28) add to $25,750.50 on 12900. | Owing $2,052.35 |
| 04 | Eligible HBP and LLP withdrawals of $15,000.00 and $6,000.00 go to 24700 and 26300. Contributions made after the withdrawals support a $2,500.55 deduction and a $1,100.49 carryforward. | Refund $875.50 |
| 05 | T4 boxes 66 and 67 add $12,125.51 to 13000. Taxable income rises from $50,525.00 to $62,650.51, crossing the $57,375.00 federal and $53,463.00 Saskatchewan thresholds. No allowance was transferred to an RRSP or pension plan. | Owing $331.29 |
| 06 | T4A box 028 is $21,000.10 of non-business other income on 13000. Schedule 6 uses $8,000.00 of working income and $28,955.10 of adjusted family net income, yielding a $1,034.98 Canada workers benefit. | Refund $583.25 |
| 07 | The $15,200.00 withdrawal is the only income. With no T4, employment, CPP and EI rows are blank. T4RSP box 30 supplies the entire refund. | Refund $4,560.00 |

In return 04, Schedule 7 row 25 (25900) is blank per the issue decision. Issue #98
calls for the filer to answer the address question when filing. Row 27 (26400)
is blank because the filer is the LLP student. There are no repayments required
in the first withdrawal year and the withdrawals leave T1 12900 blank. The
partial deduction triggers Schedule 7 Parts A to D alongside Part E. [Issue #98](https://github.com/rp6186030/canadian-tax-engine/issues/98)

## Minimum tax check

T691 Part 1 row 1 takes T1 26000. With no other adjustments on pages 1 to 3,
it carries through rows 12, 13, 27, 33, 34 and 44 to row 81. On page 4, the sole
add-back input is enhanced CPP on row 58, copied from T1 22215 where applicable.
It flows through rows 63 and 78. Row 80 takes 50% of row 78. Rows 82 and 83 add
row 80 to row 81. With no dividends or capital gains deductions on row 92,
row 93 takes that sum, floored at zero. Row 95 subtracts the $177,882.00 exemption
on row 94 and floors at zero. The instruction below row 95 ends the minimum-tax
calculation for every return. [T691 Part 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

| Return | Row 1 taxable income | Row 58 enhanced CPP | Row 80 add-back | Row 93 adjusted taxable income | Row 94 exemption | Row 95 net adjusted taxable income |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | $20,435.05 | $65.00 | $32.50 | $20,467.55 | $177,882.00 | $0.00 |
| 02 | $40,615.75 | $285.00 | $142.50 | $40,758.25 | $177,882.00 | $0.00 |
| 03 | $25,750.50 | Blank | $0.00 | $25,750.50 | $177,882.00 | $0.00 |
| 04 | $42,084.45 | $415.00 | $207.50 | $42,291.95 | $177,882.00 | $0.00 |
| 05 | $62,650.51 | $475.00 | $237.50 | $62,888.01 | $177,882.00 | $0.00 |
| 06 | $28,955.10 | $45.00 | $22.50 | $28,977.60 | $177,882.00 | $0.00 |
| 07 | $15,200.00 | Blank | $0.00 | $15,200.00 | $177,882.00 | $0.00 |

## Sources and checks

The form pages were checked on December 23, 2026, including their `(25)` marks.

- Income and withholding on the slips, and treatment of non-business box 028 and retiring allowances. [T4RSP, pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rsp/t4rsp-fill-25e.pdf), [T4A, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf), [T4, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4/t4-fill-25e.pdf), [CRA line 13000](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-13000-other-income.html)
- RRSP contributions, designations, shortfalls and withdrawals. [Schedule 7, pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf)
- CPP, EI and the Canada workers benefit. [Schedule 8, pages 3–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), [Schedule 6, pages 2–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf)
- Pension income amount, federal top-up, federal and Saskatchewan tax, and settlement. [Federal Worksheet, pages 5 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [T1, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [SK428, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)

A separate scratch script started from the seven inputs and checked all 909 line
entries and the T691 results using integer cents and exact fractional rates. It
also checked the line sets and fixture shape. The repository format test, which
covers its existing fixture sets, passed along with npm ci and the typecheck.
The engine comparison and reviewer approval remain separate steps.

Line names follow the other folders: Schedule 8 Part 3 rows 1, 8 and 21, Schedule 7 Part A row 4, and Schedule 6 rows 5 and 12 use the printed row number. The coordinator renamed them after the engine comparison. No amount changed.
