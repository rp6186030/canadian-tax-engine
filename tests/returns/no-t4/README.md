# Returns without a T4: 2025 Saskatchewan

Eight invented returns for issue 67, all with `t4Slips: []`. Every return uses `compare: listed`, includes a working for every listed amount, and reaches T1 row 167. A zero balance leaves both 48400 and 48500 blank; otherwise the applicable refund or balance field is included. All people are adults, under 65, resident in Saskatchewan throughout 2025, with no employment or self-employment income, no paid work awaiting a T4, and no other unlisted income or claims. Eligibility conditions are satisfied for the claims entered. Out-of-scope benefits are not claimed.

The first pass used a standalone Decimal worksheet transcribed from the 2025 CRA forms. A separate script rebuilt the expected amounts from each JSON input using integer cents and exact rational arithmetic, without importing the first-pass calculator or any project calculation module. All **718 monetary entries** matched. Products and divisions round half up at the form line; printed bracket constants are copied. All 10 amounts in the high-income T691 reader table were also recomputed separately. No issue-67 implementation branch, engine calculation code or engine output was read, and no engine comparison was run. This is preparer checking, not independent reviewer approval.

## Blank items and zero totals

T1 page 3 instructs the reader to complete only applicable lines. With no earnings, contributions, premiums or withholding, T1 **10100, 22215, 30800, 31000, 31200, 31260, 43700, 44800 and 45000 are blank**, as are SK428 58240 and 58300. Interest does not create a Canada employment amount.

Schedule 8 page 1 explicitly leaves Part 3 blank without employment income, and Parts 4 and 5 do not apply to these people. Part 2 supplies months only for applicable contribution calculations; none is needed here. Form T2204 calculates overpaid employment premiums; there are none here. Neither form is completed, so none of its rows appears in the returns.

Under the coordinator's common issue-67 convention, total rows remain even when their component items are blank. Thus T1 21, 28, 15000, 23300, 23400, 23600, 26000, 96 and 48200, and SK428 row 31 and later totals, may be calculated zero amounts. Empty-component totals say that nothing was entered. This does not turn blank employment items into zero claims. T1 **23500 is explicitly 0.00** under its printed page-4 instruction when the EI/OAS repayment conditions do not apply. Unrelated absent items, such as an RRSP deduction, donation credit or political contribution, stay blank. Calculated tax floors and the top-up worksheet's calculated zero remain.

## Sources

Checked December 23, 2026 against the saved official 2025 PDFs, with visual page inspection. No 2026 rates were used.

- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8: applicable lines, totals, brackets, basic/disability amounts, credits and refund/balance.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), page 1: which parts apply.
- [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1: employment-premium overpayments.
- [Federal worksheets](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 1 interest and page 7 top-up.
- [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf), both pages: donation limits and rates.
- [Schedule 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf), both pages; [Schedule SK(S11)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.pdf): tuition use and carryforward.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), all pages: brackets and provincial credits.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Parts 1–3 and 5: high-interest minimum-tax check.

## Cases

| Return | Main check | T1 row 167 |
| --- | --- | --- |
| 01 | No income or payments; basic credits cannot produce a refund | $0.00 |
| 02 | $10,000.00 interest, below both basic personal amounts | $0.00 |
| 03 | $60,000.00 interest, second federal and SK brackets | Owing $10,902.99 |
| 04 | $60,000.00 interest and $1,000.01 donations, with separate first-$200 and excess credit rates | Owing $10,504.99 |
| 05 | $40,000.00 interest, $6,000.00 current tuition, $20,000.00 unused federal tuition and $5,000.00 unused SK tuition | Owing $1,628.44 |
| 06 | $40,000.00 interest and approved adult disability amount | Owing $2,676.19 |
| 07 | No income; $1,200.13 instalments refunded in full | Refund $1,200.13 |
| 08 | $300,000.00 interest, top brackets, minimum BPA and no minimum tax payable | Owing $108,994.40 |

Case 05 uses the old federal tuition first: $20,000.00 of unused tuition and $3,871.00 of current tuition are claimed, leaving $2,129.00 federal carryforward. Saskatchewan uses its full $5,000.00 carryforward, leaving none. There is no training-credit or transfer claim, so the related conditional schedule rows are skipped. The Canadian institution's fees exceed $100.00, the student lived in Saskatchewan at the end of 2024, and enrolment was two part-time and six full-time months. Screening questions remain the test runner's responsibility.

## Case 08: T691 reader working

Pure interest is not adjusted on T691, and there are no deductions to add back or dividend gross-ups to reverse. The lower-income cases are below the $177,882.00 adjusted-income exemption. T691 working is provided here rather than in JSON comparison lines.

| Part | Line | Amount | Working |
| --- | --- | ---: | --- |
| Part 1 | 93 | 300000.00 | Taxable interest income; no adjustments. |
| Part 1 | 94 | 177882.00 | Printed basic exemption. |
| Part 1 | 95 | 122118.00 | 300000.00 minus 177882.00. |
| Part 1 | 97 | 25034.19 | 122118.00 x 20.5%. |
| Part 1 | 98 | 1054.01 | T1 33800 of 2108.01 x 50%, half up. |
| Part 1 | 102 | 1054.01 | Row 98; no donations, logging or former-resident credit. |
| Part 1 | 103 | 23980.18 | 25034.19 minus 1054.01. |
| Part 3 | 15 | 71665.22 | T1 40400 of 73773.23 minus T1 35000 of 2108.01; no other adjustments or credits. |
| Part 5 | 7 | 0.00 | 23980.18 minus 71665.22, floor zero. |
| Part 5 | 11 | 0.00 | No investment-credit difference; minimum tax payable remains zero. |
