# 2025 Saskatchewan returns for other dependants

Six invented returns for [issue #142](https://github.com/rp6186030/canadian-tax-engine/issues/142).
Each filer lived in Saskatchewan throughout 2025. The married couple lived
together throughout the year and each spouse earned their own interest. The
students filed Schedule 11 and signed their T2202 designations for unused
current-year tuition. Nobody else claimed the tuition or medical expenses.

Medical expenses were paid for eligible treatment during the 12 months ending
December 31, 2025. The expenses are unreimbursed and exclude attendant and
facility care. The relatives lived in Canada and depended on the filer for
support. Each row 2 uses the dependant's own T1 line 109. The worksheet floors
each column at zero before adding the amounts. SK428 line 58729 copies T1 line
33199 directly. [CRA guidance on lines 33099 and 33199](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-33099-33199-eligible-medical-expenses-you-claim-on-your-tax-return.html)

| Return | Coverage | Outcome |
| --- | --- | --- |
| 01-parent-tuition-at-cap | One child designates the full $5,000.00 on line 32700 of their Schedule 11. The parent uses the full federal credit. | Owing $8,400.48 |
| 02-couple-two-tuition-transfers | Two children designate $5,000.00 and $4,500.00 to the same parent. The $1,377.50 credit exceeds the parent's remaining $1,286.29 of federal tax by $91.21. T1 42900 is $0.00. | Owing $578.44 |
| 03-parent-age-80 | The parent's $21,000.00 net income gives them a threshold of $630.00. The filer claims $2,380.25 − $630.00 = $1,750.25 on T1 33199 and SK428 58729. | Owing $6,427.18 |
| 04-two-relatives-and-own-expenses | The brother's $600.00 is one cent below his $600.01 threshold. The aunt contributes $3,270.02. The filer's own $3,500.35 gives $666.35 federally and $819.35 in Saskatchewan after the separate caps. | Owing $21,782.84 |
| 05-adult-child-refundable-supplement | The child's expenses give $4,600.03 on T1 33200 and $733.96 on line 45200. | Refund $3,227.40 |
| 06-tuition-medical-and-donations | The same child gives $4,200.25 of tuition and $2,780.40 of allowable medical expenses. The $825.55 donation gives $210.41 federally and $111.70 in Saskatchewan. | Owing $17,526.75 |

The filer's Schedule 11 is blank. The tuition amounts already designated on
the students' Schedule 11 line 32700 go directly to T1 line 32400. Saskatchewan
has no corresponding transfer from a child or grandchild. T2202 page 2,
note 2 excludes Saskatchewan from the provincial designation. SK428 line
58560 is for the filer's own unused amounts from Schedule SK(S11).

The 5000-D1 naming follows the existing `Line 45200 worksheet` pattern.
Rows 1–3 use `Line 33199 worksheet, dependant 1` or
`Line 33199 worksheet, dependant 2`. The total row 4 uses
`Line 33199 worksheet`. With only dependant expenses, T1 33099 and SK428
58689 are blank. The filer still calculates their own threshold and the
zero result at T1 row 110 and SK428 row 48.

Return 05 has $42,000.00 of qualifying employment income and $41,615.00 of
adjusted family net income. The issue's zero-expense `medicalExpenses` entry
records that there is no wage-loss replacement income. The supplement is
$1,150.01 at 25% of line 33200, reduced by $416.05 at 5% of the income
above $33,294.00. The filer has no eligible spouse or dependant for Schedule 6,
and income exceeds its $37,742.00 basic Canada workers benefit limit.
The other returns have interest income only and do not meet the supplement's
$4,390.00 earned-income test. [CRA guidance on line 45200](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45200-refundable-medical-expense-supplement.html)

Each fixture lists its applicable amounts through T1 row 167 and the resulting
refund or balance owing. The `working` fields identify the source or calculation.
Blank fields and unused subtotals are omitted, and calculated zeros are shown.
Percentages use the project's nearest-cent, half-up rule. A separate script
recalculated all 600 listed amounts from the inputs with integer cents and
exact fractions. It also checked the T691 table. The preparer used the CRA
forms for both passes. The coordinator will compare the fixtures with the engine.

## Form T691 minimum tax

Part 1 carries T1 26000 from row 1 through rows 12, 13, 27, 33, 34 and 44.
Return 05 has enhanced CPP of $385.00 at row 58. This amount carries through
rows 63 and 78. Row 80 adds half of row 78 to taxable income from row 44
via row 81. Rows 82 and 83 carry the result to row 93, with no adjustment at
row 92. The exemption at row 94 leaves row 95 at zero in every return.

| Return | Row 1 | Row 58 | Row 80 | Row 93 | Row 94 | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01-parent-tuition-at-cap | $54,000.00 | — | $0.00 | $54,000.00 | $177,882.00 | $0.00 |
| 02-couple-two-tuition-transfers | $25,000.00 | — | $0.00 | $25,000.00 | $177,882.00 | $0.00 |
| 03-parent-age-80 | $45,000.00 | — | $0.00 | $45,000.00 | $177,882.00 | $0.00 |
| 04-two-relatives-and-own-expenses | $96,000.00 | — | $0.00 | $96,000.00 | $177,882.00 | $0.00 |
| 05-adult-child-refundable-supplement | $41,615.00 | $385.00 | $192.50 | $41,807.50 | $177,882.00 | $0.00 |
| 06-tuition-medical-and-donations | $85,000.00 | — | $0.00 | $85,000.00 | $177,882.00 | $0.00 |

T691 stops at row 95. If the calculation continued, Part 1 row 98 would take
50% of T1 33800, which already includes the tuition and medical credit effects.
Row 99 would take 80% of T1 34900 for donations.

## CRA sources

Checked the saved PDFs and their printed `(25)` edition marks on **2026-12-24**.

- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 1 and 3–8.
- [Federal Worksheet, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 1, 7 and 9.
- [SK428, 5008-C](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3.
- [Schedule 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf), page 2, [T2202](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2202/t2202-fill-25e.pdf), page 2, and [Schedule SK(S11)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.pdf), page 1.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 3–6, [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1, and [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), page 3.
- [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf), pages 1–2, and [T5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf), page 1.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Part 1, pages 1–5.
