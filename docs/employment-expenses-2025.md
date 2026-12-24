# Salaried employment expenses for 2025

Checked 2026-12-23 against [CRA line 22900 for 2025](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-22900-other-employment-expenses.html), [T4044, revision 25](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html), [T2200 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2200/t2200-25e.pdf) and [T777 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t777/t777-25e.pdf). All forms below were checked on the same date.

Use `employmentExpenses: null` for no claim. A group with all money fields zero also leaves the return unchanged. Answer no to `meetsConditions` if unsure. Answer yes to the separate exclusions or GST/HST rebate question if unsure about those.

| What to confirm | Where to check |
| --- | --- |
| Costs paid in 2025, sales taxes, records, shareholder duties and comparable expenses | T4044 chapters 1 and 3. Keep a signed T2200 from each relevant employer. Part C covers the contract, allowances and reimbursements. Part D allows electronic signatures. |
| Collection fees, net of awards and reimbursements | CRA line 22900, salaried employees, accounting and legal fees. This category does not need T2200. Confirm eligibility before including accounting fees in `legalFees`. |
| Travel away from the usual workplace, lodging, fares, parking, vehicle costs and allowances | T4044 chapters 3 and 9 and T2200 questions 6–11. Exclude commuting. Put parking on row 6 and travel fares on row 8. Keep both kilometre counts. |
| Supplies, calls, cell plan allocation, office rent and paid help | T4044 chapter 3 and T2200 questions 3 and 5. Use supplies directly and only for work. Exclude equipment. A required assistant or substitute must be an employee. |
| Home use, eligible costs and allocation | T4044 chapters 3 and 8 and T2200 question 4. Work at home more than 50% of the time for at least four consecutive weeks, or use the space exclusively for employment and meet people there regularly and continually in person. Use the worker’s share of floor area. Adjust common space for hours of use. |

## Calculation and limits

T777 rows 18 and 19 are whole kilometres. Row 30 shows the exact row 20 fraction and rounds the product once to cents. Row 31 takes rebates, allowances and reimbursements outside income. A negative row 32 stops the estimate.

Row 48 uses the entered percentage, with up to two decimals. The page 3 example uses 2.9% of $14,400 for $417.60. BrightTax needs one share for all home costs and all row 15 expenses must relate to that job. Row 52 adds row 15 to that job’s share of lines 20700 and 21200. Row 53 floors remaining pay at zero. Row 54 limits the claim and row 55 shows unused costs for future income from the same employer.

Issue #94 excludes commissions, advertising, meals and entertainment, capital cost allowance, vehicle interest and leasing, tools, labour mobility, musical instruments, artists, TL2, multiple vehicles or work spaces and earlier home expenses. T4 box 77, other repayments, profit-sharing and forfeitures need separate rules. Claiming the employee GST/HST rebate on line 45700 requires GST370 and stops the estimate.

## Other forms

- [5000-R E (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) includes T777 row 17 on 22900 and in 23300. [T1-M E (25), page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1-m/t1-m-25e.pdf) row 28 now includes the new workplace share of 22900 in `newWorkDeductions`. This supersedes the earlier moving note. T777 is written once before T1-M when both apply.
- [5000-D1 E (25), page 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) subtracts 22900 for the $4,390 earned-income test. [Schedule 6, pages 2–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) keeps working income intact but uses the lower net income. [Schedule 9, row 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf) uses 75% of that net income.
- [T691 E (25), pages 1, 4–6 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) takes 22900 on row 69 and T777 row 1 on row 71. Rows 70 and 72–75 are zero here. Row 77 subtracts row 76 before rows 78–80 add back 50% of the combined expenses. Changes to 21900 reach row 56. Changes to 23400, 23500 and 25700 reach row 1. Credits on 33800 and 34900 reach rows 98–99. Part 2 uses 40400 and 35000. A positive Part 5 row 11 stops the estimate.
