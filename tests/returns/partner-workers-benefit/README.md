# 2025 Saskatchewan returns with a partner and the Canada workers benefit

Seven invented returns for issue #120. The filers lived in Saskatchewan throughout
2025, and their spouses lived in Canada throughout the year. Each couple lived
together on December 31 and had no dependants. T1 page 1 takes the married status
and the spouse’s whole-year net income from the input. Only the filer’s return is
shown. The filer has one T4 and no other income. Return 02 has CPP and EI
contributions. The other T4s use the CPP- and EI-exempt pattern with printed zero
boxes 24 and 26, as in the original return 15.

| Return | Coverage | Schedule 6 row 15 | T1 45300 | T1 41500 | Settlement |
| --- | --- | ---: | ---: | ---: | ---: |
| 01-one-earner | Spouse has zero working and net income. Row 14 is zero. The filer claims both spouse amounts. | $24,000.00 | $2,813.00 | $0.00 | Refund $2,813.00 |
| 02-filer-lower-earner | Column 1 row 12 is $8,945.00, below its $9,000.00 of working income. Row 14 uses $8,945.00. | $21,815.00 | $2,813.00 | $0.00 | Refund $2,988.19 |
| 03-partner-exemption-cap | Both amounts in column 2 exceed $16,386.00. Row 14 uses the cap. | $27,944.19 | $2,813.00 | $0.00 | Refund $1,411.51 |
| 04-family-income-reduction | Row 27 rounds $729.165 to $729.17, reducing the basic benefit. | $35,500.10 | $2,083.83 | $0.00 | Owing $2,192.63 |
| 05-both-disability-credits | The family is above the $55,009 one-DTC limit and below the $60,629 two-DTC limit. The filer claims their own supplement at the 7.5% reduction rate. | $55,434.40 | $389.59 | $0.00 | Owing $1,574.66 |
| 06-both-rc210-advances | The filer reports both box 10 amounts, which total $1,151.11. Row 49 caps the amount at the current benefit. | $42,639.22 | $1,012.97 | $1,012.97 | Owing $61.25 |
| 07-ineligible-student-spouse | The spouse was a full-time student for more than 13 weeks. Schedule 6 uses column 1 and the no-eligible-spouse amounts. The ordinary spouse claims still apply. | $28,000.50 | $1,461.17 | $0.00 | Refund $175.76 |

Schedule 6 uses printed row numbers. The partner's working income is supplied as
one total at row 5, line 38108 in `Column 2`. The entry does not break that total into
rows 1 to 4. Rows 7, 10 and 12 (line 38110) in `Column 2` use the net income from the
top-level partner entry. The column 1 and shared rows follow the existing Schedule 6
fixtures with no part label. Rates appear in the workings for their products.

In return 05, adjusted family net income is also above the $49,393 basic CWB
limit, so Step 2 is skipped and row 41 is zero. Each spouse qualifies for a
supplement on their own Schedule 6. Their DTC eligibility does not involve the
filer claiming a caregiver amount or a transferred credit. In return 06 the filer
claims the basic benefit and reports both RC210 slips at rows 44 and 45.
Returns without RC210 slips show the zero directed by Schedule 6 row 49, with
T1 line 41500 blank. In return 07 the student rule applies to the spouse,
and the filer meets the separate eligibility conditions on Schedule 6 page 1.

## Form T691 minimum tax check

Part 1 row 1 starts with the filer's T1 line 26000. The amount carries through
rows 12, 13, 27, 33, 34 and 44. Only return 02 has an add-back at row 58 for
T1 line 22215. It carries to rows 63 and 78, and row 80 takes 50% of it. Row 82
adds row 80 to the income carried to row 81. Rows 82, 83 and 93 have the same
amount because there are no dividend or capital gains adjustments at row 92.
Row 95 subtracts the $177,882.00 basic exemption at row 94 and floors the result
at zero. The form says no minimum tax applies when row 95 is zero.

| Return | Part 1 row 1 | Row 58 add-back | Row 93 adjusted taxable income | Row 94 exemption | Row 95 net adjusted taxable income |
| --- | ---: | ---: | ---: | ---: | ---: |
| 01-one-earner | $24,000.00 | $0.00 | $24,000.00 | $177,882.00 | $0.00 |
| 02-filer-lower-earner | $8,945.00 | $55.00 | $8,972.50 | $177,882.00 | $0.00 |
| 03-partner-exemption-cap | $24,000.19 | $0.00 | $24,000.19 | $177,882.00 | $0.00 |
| 04-family-income-reduction | $35,500.10 | $0.00 | $35,500.10 | $177,882.00 | $0.00 |
| 05-both-disability-credits | $50,005.40 | $0.00 | $50,005.40 | $177,882.00 | $0.00 |
| 06-both-rc210-advances | $42,639.22 | $0.00 | $42,639.22 | $177,882.00 | $0.00 |
| 07-ineligible-student-spouse | $28,000.50 | $0.00 | $28,000.50 | $177,882.00 | $0.00 |

The zero values in the row 58 column indicate there is no add-back. T691
computes regular net federal tax in Parts 2 and 3 from T1 lines 40400 and 35000
and the adjustments printed on T691. T1 line 41500 enters federal tax later, at
line 42000. T1 line 45300 enters the refundable credits at line 48200. Neither
amount enters T691.

## Sources and checks

The saved official PDFs were checked on **2026-12-24**, including their printed
`(25)` edition marks. The JSON workings follow the printed forms and the
project’s nearest-cent, half-up rule. A separate script started from the inputs
and used integer cents and exact fractions to check 820 amounts, one CPP month
count, all row identities, the settlements and all seven T691 proofs. The
existing format test passed. Its scope excludes this folder, so the separate
script also checked the new JSON structure. The arithmetic scripts are kept
outside the repository.

- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 1 and 3–8.
- [Federal worksheet, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 7.
- [Schedule 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), page 2.
- [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), pages 1–5, and [CRA eligibility guidance](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb/who-is-eligible.html).
- [RC210 box descriptions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-41500-canada-workers-benefit-cwb-advance-payments/rc210-working-income-tax-benefit-advance-payments-statement.html) and [CRA line 41500 guidance](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-41500-canada-workers-benefit-cwb-advance-payments.html).
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 3–6, and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Parts 1–3.

The coordinator changed only the names of the column 2 rows and of rows 44 and 45 (38120 and 38121) to the codes printed on the form. No amount changed. In return 01 they also left out column 2 rows 7 and 10, which were $0.00: a partner with a loss also has $0.00 on line 23600, so the entry cannot tell whether those two rows are zero or negative. Row 12 is $0.00 in both cases.
