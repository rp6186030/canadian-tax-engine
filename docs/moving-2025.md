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

For row 28, enter only T4 pay from the new workplace included on line 10100. Leave out pay without a slip, including tips and occasional earnings on line 10400. The form allows eligible T4A income, which BrightTax does not currently support. Subtract related amounts on 20700 and 21200. The base still blocks 22900, 23100 and 23200. Revisit row 28 before adding them. Line 22215 is calculated early and printed in order. With no new workplace pay, none of line 22215 applies. With no related deductions either, rows 28 and 29 are zero and row 30 carries all net costs forward. For split earnings, the form gives no allocation method. Issue #88 uses all of 22215 only if using none gives the same claim. If only the full CPP deduction would turn non-negative split earnings negative, the engine flags the unknown allocation. An uncertain deduction or negative row 28 stops the estimate.

T1-M row 29 enters T1 line 21900 and total 23300. T691 names 21900 on row 56, included in rows 63 and 78 before the 50% add-back on row 80. The net income change reaches row 1 via 23400, 23600 and 26000. Credit changes flow through 33800 and 34900 to rows 98 and 99. Part 2 reads 40400 and 35000. Part 5 still stops the estimate when minimum tax is owed.
