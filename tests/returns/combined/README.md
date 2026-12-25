# Combined 2025 Saskatchewan returns

Invented returns prepared from the saved official 2025 CRA forms, checked December 23, 2026. Each uses `compare: listed`, records a working for every listed line, and reaches T1 row 167 and its refund or balance field. Blank, inapplicable entries are omitted; calculated zero results remain. These are scoped calculation fixtures, not filing advice: unclaimed benefits and other unsupported items are excluded.

The first pass used a standalone Decimal worksheet, with every rate and line dependency transcribed from the forms and their 2025 CRA line instructions. A second, separate script rebuilt the listed amounts from the JSON inputs with integer cents and exact `Fraction` arithmetic, without importing the first calculator or any project calculation module. Products and divisions round half up at the form line; bracket constants are copied as printed. No engine calculation code or output was read, and the engine was not run on these returns. The only project checks are typecheck and the format test. This is preparer checking, not independent reviewer approval.

## Sources

The PDF pages were inspected visually, with the saved page text used to locate instructions. Links refer specifically to the 2025 PDFs, not live 2026 replacements.

- [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8.
- [Federal worksheets](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), dividend and interest worksheets, home accessibility, basic personal amount, top-up and political contributions.
- [Schedule 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf), page-one completion conditions and deduction limit. All contributions in these cases are deducted, with no other completion trigger, so Schedule 7 is omitted.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), Parts 2 and 3; [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf).
- [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf), both pages.
- [Schedule 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf), both pages; [Schedule SK(S11)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.pdf).
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), all pages; [Saskatchewan worksheets](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf).
- [Schedule SK(S12)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s12/5008-s12-25e.pdf); [SK479](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-tc/5008-tc-25e.pdf).
- The 2025 CRA [volunteer line instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31220-volunteer-firefighters-amount-line-31240-search-rescue-volunteers-amount.html) confirm the $6,000.00 federal amount, and the [adoption line instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31300-adoption-expenses.html) confirm the $19,580.00 per-child ceiling. Both pages explicitly identify tax year 2025. The saved 2025 Saskatchewan guide confirms the provincial volunteer and home-buyer amounts.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Parts 1–3 and 5.

Eligibility flags confirm the conditions in the input contracts. Adults are Saskatchewan residents throughout 2025. Home-buyer conditions are satisfied separately for each government. Accessibility expenses in cases 01, 02 and 06 qualify for the claimant with approved disability; case 05 is an eligible adult child paying for a qualifying parent, whose income prevents other dependant credits. Accessibility and renovation claims are for distinct eligible expenses. Adoption expenses are eligible net expenses of a period ending in 2025. Volunteer claims meet the hours and no-exempt-pay conditions. Tuition institutions meet the fee threshold, CTC claims are within the assessment limit, and nobody moved into Saskatchewan from another province at the end of 2024. Student inputs report two part-time and six full-time months; enrolment-only fields are not monetary rows in these listed returns. There are no transfers, spouse claims or gifts of capital property.

## Coverage and outcomes

| Return | Interaction | T1 row 167 |
| --- | --- | --- |
| 01 | Home, accessibility, adoption, disability, volunteer and donation credits cross the top-up threshold; RRSP, dues, educator, renovation, fertility and instalments | Refund $22,096.54 |
| 02 | Federal tuition limited after disability and home amounts; Saskatchewan tuition untouched; loan interest, donations and dividend credit later in the order; CTC refundable | Refund $5,500.00 |
| 03 | Two T4s, CPP/EI refunds, RRSP, T5 interest, both dividend kinds, payroll donations, volunteer, student interest and educator supplies: taxable income $57,374.99 | Refund $38,758.51 |
| 04 | Same inputs except an RRSP deduction two cents smaller: taxable income $57,375.01, using the next federal column | Refund $38,758.50 |
| 05 | T5 and no-slip dividends, interest, dues, accessibility, donations and instalments: dividend credit exactly clears federal tax | Refund $2,273.44 |
| 06 | Low income: home, disability, volunteer, donations and political claims unused; tuition carried forward; CTC, educator, fertility and instalments refunded | Refund $1,450.00 |
| 07 | Saskatchewan home, disability, volunteer and renovation credits exceed tax; donations and political credits follow; federal tax remains owing after instalments | Balance $626.92 |
| 08 | High income, both dividend kinds with and without slips, interest, donations, dues, RRSP and instalments: regular federal tax is one cent above T691 minimum tax | Refund $58,247.65 |

The two-T4 pair deliberately uses accumulated RRSP room of $200,000.00 from a fictional assessment. Each employer withheld the annual CPP and EI maximums, so excess payroll contributions are refunded independently of the tax-credit order. T5 boxes 11/25 and 12/26 are copied as supplied; no-slip dividends, where present, are grossed up and credited separately.

Case 05 has federal bracket tax of $6,521.38, other non-refundable credits of $4,241.16, and a dividend credit of exactly $2,280.22. Saskatchewan tax remains $726.56. Case 06 deliberately claims donations despite the lack of remaining tax: the credit is wasted, rather than treated as refundable; choosing to preserve eligible donations for a later year would ordinarily avoid that waste. Its federal tuition carryforward is $17,500.00 and its Saskatchewan carryforward is $1,500.00. The $999.99 renovation expense produces signed Schedule SK(S12) row 3 of -$0.01 and row 5 of $0.00.

Case 08 is a deliberate stress input with eligible unreimbursed dues of $248,870.23 against $300,000.00 employment income. It is not a typical dues claim. T691 adds back half the dues and enhanced CPP, and reverses the two dividend gross-ups separately. Adjusted taxable income is $375,527.95; the minimum amount is $37,744.93 and regular federal tax is $37,744.94. The $0.01 margin leaves no minimum tax payable. Donations enter T691 at 80% of their federal credit, while the full dividend credit remains in the regular-tax comparison.

Final second pass: all **1,285 monetary entries across eight returns** independently matched exact rational arithmetic: 1,243 remain in JSON comparison lines and the 42 T691 entries below are reader workings. It also asserts the two bracket targets, exact-zero dividend equation, and one-cent T691 margin. All eight mix at least five requested items. Typecheck and the format-only suite pass; the engine comparison is intentionally left to the coordinator after the remaining items merge.

## Case 08: T691 reader working

These rows were moved verbatim from return 08 because the engine result does not expose T691 working. Every amount and working is unchanged. Screening questions `livedOutsideSaskatchewanAtEndOf2024` and `tuitionEligibilityUncertain` are answered by the test runner, so they are omitted from the inputs of returns 02 and 06.

| Part | Line | Amount | Working |
| --- | --- | ---: | --- |
| Part 1 | 1 | 315585.77 | Signed taxable income; positive here = 315585.77. |
| Part 1 | 44 | 315585.77 | No film, resource, security-option or capital-gain adjustments = 315585.77. |
| Part 1 | 51 | 248870.23 | T1 21200 = 248870.23. |
| Part 1 | 53 | 248870.23 | Dues only among rows 47, 50, 51, 52 = 248870.23. |
| Part 1 | 54 | 248870.23 | Carry row 53 = 248870.23. |
| Part 1 | 58 | 1074.00 | T1 22215 = 1074.00. |
| Part 1 | 63 | 249944.23 | Rows 54-62: dues plus enhanced CPP = 249944.23. |
| Part 1 | 78 | 249944.23 | No further property or employment adjustments = 249944.23. |
| Part 1 | 80 | 124972.12 | Row 78 x 50% = 124972.12. |
| Part 1 | 81 | 315585.77 | Carry row 44 = 315585.77. |
| Part 1 | 82 | 440557.89 | Rows 80 + 81 = 440557.89. |
| Part 1 | 83 | 440557.89 | Carry row 82 = 440557.89. |
| Part 1 | 84 | 7650.01 | Other taxable dividends 58650.00 x 13.0435% = 7650.01. |
| Part 1 | 85 | 57379.93 | Eligible taxable dividends 208380.00 x 27.5362% = 57379.93. |
| Part 1 | 86 | 65029.94 | Rows 84 + 85, rounded separately = 65029.94. |
| Part 1 | 88 | 65029.94 | No lifetime capital-gains exemption = 65029.94. |
| Part 1 | 92 | 65029.94 | No business-transfer deduction = 65029.94. |
| Part 1 | 93 | 375527.95 | Row 83 minus row 92, floor zero = 375527.95. |
| Part 1 | 94 | 177882.00 | Printed exemption = 177882.00. |
| Part 1 | 95 | 197645.95 | Rows 93 - 94, floor zero = 197645.95. |
| Part 1 | 97 | 40517.42 | Row 95 x 20.5% = 40517.42. |
| Part 1 | 98 | 1482.09 | T1 33800 x 50% = 1482.09. |
| Part 1 | 99 | 1290.40 | T1 34900 x 80% = 1290.40. |
| Part 1 | 102 | 2772.49 | Rows 98-101; no logging or former-resident credit = 2772.49. |
| Part 1 | 103 | 37744.93 | Rows 97 - 102, floor zero = 37744.93. |
| Part 2 | 1 | 78916.53 | T1 40400 = 78916.53. |
| Part 2 | 2 | 4577.17 | T1 35000 = 4577.17. |
| Part 2 | 3 | 36594.42 | T1 40425: full dividend credit remains in regular tax = 36594.42. |
| Part 2 | 4 | 41171.59 | Rows 2 + 3 = 41171.59. |
| Part 2 | 5 | 37744.94 | Rows 1 - 4 = 37744.94. |
| Part 2 | 7 | 37744.94 | No minimum-tax carryover = 37744.94. |
| Part 3 | 1 | 37744.94 | Part 2 row 7 = 37744.94. |
| Part 3 | 6 | 37744.94 | No surtax or recapture = 37744.94. |
| Part 3 | 10 | 37744.94 | No foreign or logging credit; floor zero = 37744.94. |
| Part 3 | 15 | 37744.94 | Row 10 minus political credit, floor zero = 37744.94. |
| Part 5 | 1 | 37744.93 | Part 1 row 103 = 37744.93. |
| Part 5 | 3 | 37744.93 | No special foreign credit = 37744.93. |
| Part 5 | 4 | 37744.94 | Part 3 row 15 = 37744.94. |
| Part 5 | 6 | 37744.94 | No foreign-business surtax = 37744.94. |
| Part 5 | 7 | 0.00 | Minimum 37744.93 minus regular tax 37744.94, floor zero = 0.00. |
| Part 5 | 10 | 0.00 | No investment credit difference = 0.00. |
| Part 5 | 11 | 0.00 | Rows 7 - 10, floor zero; no minimum tax owed = 0.00. |
