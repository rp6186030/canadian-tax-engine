# 2025 Saskatchewan returns with children and the Canada workers benefit

Six invented returns for issue #134. Each filer lived in Saskatchewan throughout
2025 and had one T4. Each child was under 18, had no income, lived with the filer
on December 31 and could not claim the Canada workers benefit (CWB) themselves.
Only the filer claims the basic CWB for the child. The couple lived together at
year-end and both spouses lived in Canada all year. Only the filer's return is shown.
Return 01 uses the existing CPP- and EI-exempt T4 pattern with printed zeros in
boxes 24 and 26. The other returns show the CPP calculations in the T1 workings
for lines 22215 and 30800 and include T2204 for EI.

| Return | Coverage | Schedule 6 row 15 | T1 45300 | T1 41500 | Settlement |
| --- | --- | ---: | ---: | ---: | ---: |
| 01-full-benefit | The parent gets the full family basic benefit. | $25,000.00 | $2,813.00 | | Refund $3,313.00 |
| 02-income-reduction | The 15% reduction at row 27 rounds from $1,407.315 to $1,407.32. | $40,021.10 | $1,405.68 | | Refund $2,054.15 |
| 03-full-time-student | The parent studied full time for all 12 months and qualifies through the child. | $23,795.00 | $2,813.00 | | Refund $3,463.00 |
| 04-disability-supplement | Adjusted income exceeds the basic benefit limit. The $843.00 supplement is reduced by $318.90. | $51,515.00 | $524.10 | | Refund $686.90 |
| 05-couple-with-child | Both columns apply. Row 14 subtracts the $16,386.00 maximum for the lower earner. | $47,044.00 | $352.25 | | Refund $638.21 |
| 06-rc210-advances | The $1,106.41 in RC210 box 10 exceeds the current benefit. Schedule 6 row 49 caps the amount added to federal tax. | $45,575.00 | $572.60 | $572.60 | Owing $745.40 |

`canadaWorkersBenefit.hasEligibleDependant` records the Yes answer (choice 1) for box 38100
in all six returns. As in the partner fixtures, the Schedule 6 answers are
inputs and the listed rows show the resulting amounts. A single parent uses
column 1 and skips row 14. The eligible dependant selects the $2,813.00 maximum
and $30,639.00 reduction base for the basic CWB, and the $49,389.00 reduction base
for the disability supplement. An eligible spouse already selects the family
amounts, so the child does not change the couple's Schedule 6 arithmetic.

Return 03 reports 12 months at Schedule 11 line 32020 and claims current federal
tuition at T1 line 32300. The student exception depends on the eligible child at
year-end. Returns 03 and 05 claim the Saskatchewan child amount on SK428 line
58210. In return 05 the filer has the lower taxable income for that claim. The
other parents claim T1 line 30400 and SK428 line 58160. Return 04 uses the adult
disability amounts on T1 line 31600 and SK428 line 58440 and transfers only the
CWB disability supplement from Schedule 6 row 42 to T1 line 45300.

Each JSON gives the working through T1 row 167 and the applicable refund or
balance owing. Calculated zeros are included. Blank rows and totals with no
filled inputs are omitted. Without an RC210 slip, Schedule 6 directs a zero at
row 49 and T1 line 41500 stays blank. The rounding rule is nearest cent, half up.

## Form T691 minimum tax

In Part 1, row 1 takes T1 line 26000. It carries through rows 12, 13, 27, 33,
34, 44 and 81. The enhanced CPP deduction at T1 line 22215 is the only add-back.
Enter it on row 58 and carry it through rows 63 and 78. Row 80 takes 50% of row
78. Return 01 has no CPP add-back. Row 82 adds rows 80 and 81, and the result
carries to row 83. With no row 92
adjustment, row 93 equals row 83. Row 95 subtracts the $177,882.00 exemption on
row 94 and floors the result at zero. The form says no minimum tax applies when
row 95 is zero. T1 lines 41500 and 45300 do not enter T691.

| Return | Rows 1 and 81 | Rows 58, 63 and 78 | Row 80 | Rows 82, 83 and 93 | Row 94 | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | $25,000.00 | | | $25,000.00 | $177,882.00 | $0.00 |
| 02 | $40,021.10 | $368.90 | $184.45 | $40,205.55 | $177,882.00 | $0.00 |
| 03 | $23,795.00 | $205.00 | $102.50 | $23,897.50 | $177,882.00 | $0.00 |
| 04 | $51,515.00 | $485.00 | $242.50 | $51,757.50 | $177,882.00 | $0.00 |
| 05 | $28,745.00 | $255.00 | $127.50 | $28,872.50 | $177,882.00 | $0.00 |
| 06 | $45,575.00 | $425.00 | $212.50 | $45,787.50 | $177,882.00 | $0.00 |

## CRA sources and checks

The saved official forms were checked on **2026-12-24**, including the printed
`(25)` edition marks. A separate exact-arithmetic script recalculated the rows
and minimum-tax proofs from the fixture inputs and checked the nested JSON
structure. The existing format test covers the top-level fixtures.

- [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), pages 1–5, [CWB eligibility](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb/who-is-eligible.html) and [CRA line 41500 guidance](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-41500-canada-workers-benefit-cwb-advance-payments.html).
- [Federal Income Tax and Benefit Information for 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html), and [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 1 and 3–8.
- [Federal Worksheet, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 7, and [Schedule 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), pages 2–4.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 3–6, and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [Schedule 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf), pages 1–2, and [T2202](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2202/t2202-fill-25e.pdf), box 25.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3, and [Saskatchewan tax information for 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html).
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Part 1, pages 1–5.
