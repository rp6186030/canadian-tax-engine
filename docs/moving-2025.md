# Moving expenses for an employee in 2025

Checked 2026-12-23 against [T1-M E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1-m/t1-m-25e.pdf), [CRA line 21900](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-21900-moving-expenses.html), [5000-R E (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) and [T691 E (25), pages 4–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).

Use `movingExpenses: null` for no claim. A group with all money fields zero also leaves the return unchanged. For a claim, answer no if unsure about any applicable condition.

| Confirmation | Source and scope |
| --- | --- |
| One move within Canada to a new usual home for employment, measured by the shortest public route | CRA line 21900 and T1-M pages 1 and 4. Row 3 must be at least 40 km. The working for row 29 shows both distances and their difference in kilometres instead of listing rows 1–3 separately. |
| Saskatchewan residence throughout 2025, move and work start in 2025, costs paid in 2025 | Issue #88 limits coverage. Other moves, school, self-employment, international moves and earlier expenses need separate treatment under pages 1–3. |
| Household transport, travel and temporary living | Pages 1–2 and 5. Use documented actual costs or amounts already calculated with CRA simplified rates. Temporary meals and lodging together cover at most 15 days. |
| Lease, incidental costs, vacant home, sale and purchase | Pages 2 and 5. Row 14 caps eligible costs at $5,000 while making reasonable efforts to sell. Rows 21–22 require a sale because of the move. |
| Exclusions, mobile homes and reimbursements | Page 3 lists ineligible costs and the mobile home exception. Pages 2 and 5 require row 25 for reimbursements and allowances outside income. Row 26 floors the difference at zero. |

Page 6 limits row 29 to the lesser of net costs and eligible income. Row 30 shows unused costs for future employment income at that location. The engine accepts no carry-in.

For row 28, enter T4 pay from the new workplace on line 10100 and any T4 clergy pay moved to 10400. Leave out tips and occasional earnings without a slip on line 10400. The form also allows eligible T4A pay, which BrightTax does not support. Enter only the new workplace share of lines 20700 and 21200 in `newWorkDeductions`. For [clergy claims](clergy-residence-2025.md), BrightTax subtracts the workplace share of 23100 separately. T1-M page 6 checked again 2026-12-25.

T1-M page 6 subtracts only deductions related to the new workplace. BrightTax uses Schedule 8 for enhanced CPP (22215) and [T777](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t777/t777-25e.pdf) row 17 for employment expenses (22900). For [issue #109](https://github.com/rp6186030/canadian-tax-engine/issues/109), I checked T1-M page 6, T777 page 1 and T691 page 4 again on 2026-12-24.

Ask only for a move with employment expenses or off-slip tips. Show only the amounts the person has. Enter zero for none and omit or leave an answer null if unsure.

- `movingExpenses.newWorkExpenses` is the part of line 22900 for the new workplace, including legal and accounting fees. When that workplace paid T4 wages in 2025, subtract just that amount on row 28, even if the former job paid nothing in 2025. Keep the full deduction on line 22900.
- `movingExpenses.newWorkTips` is the part of off-slip tips for the new workplace. Check it against tips alone, excluding occasional earnings. Show it in the working but leave it out of row 28 because it is outside the slips. Line 10400 already includes the full amount.
- A known expense share settles the expense deduction even if the tip share is unknown. Split T4 pay can still leave enhanced CPP uncertain. The checklist points to row 30 for costs to carry forward.

If the new workplace paid no T4 wages in 2025 and its share of lines 20700 and 21200 is zero, rows 28 and 29 are zero. Row 30 carries forward all net moving costs. This applies whether the expense answer is blank, zero or positive, even with off-slip tips. For example, parking paid before the first January paycheque stays on line 22900. A stated zero is still recorded as an answer. With positive new workplace pay, BrightTax still stops if related deductions make row 28 negative.

When the expense share is unknown, the following allocation rules are project decisions from [issue #103](https://github.com/rp6186030/canadian-tax-engine/issues/103), updating [issue #94](https://github.com/rp6186030/canadian-tax-engine/issues/94).

- With all T4 pay from the new workplace, subtract all of 22215. If there is no income outside T4 slips on 10400, also subtract the part of 22900 outside T777 row 1. Accounting and legal fees on row 1 may relate to another workplace, even one that paid no wages this year. See [T4044, chapter 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html). With income outside T4 slips on 10400, the workplace share of all of 22900 is uncertain.
- With T4 pay split between workplaces, the shares of both 22215 and 22900 are uncertain.

BrightTax compares row 29 with none and all of the uncertain amounts deducted. It stops if row 28 could be negative or the claim differs. Otherwise, when row 28 has a range, its label identifies the lower bound and the working shows both limits. Rows 29 and 30 are exact.

T1-M row 29 enters T1 line 21900 and total 23300. T691 uses the entire 22900 on row 69 and removes T777 row 1 fees through rows 71, 76 and 77. It uses 22215 on row 58. It names 21900 on row 56, included in rows 63 and 78 before the 50% add-back on row 80. The net income change reaches row 1 via 23400, 23600 and 26000. Credit changes flow through 33800 and 34900 to rows 98 and 99. Part 2 reads 40400 and 35000. Part 5 still stops the estimate when minimum tax is owed.

The regression examples also use [Schedule 8, page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) row 12 (1% enhanced CPP) and the [T4E repayment chart](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf) rows 2–4 ($82,125 threshold and 30% repayment), checked 2026-12-24. No rates changed.
