# Home and adoption returns (2025)

Fourteen invented CRA-form returns for issue 46. Case 01 is complete; the rest list all changed lines through T1 row 167. Unchanged facts and workings come from original returns 02 and 04. No engine code, tests or other agents answers were opened. The separately written second pass rechecked all 608 monetary entries with integer cents and exact rational arithmetic. npm test passed all 721 tests in 20 files, including typecheck. Scratch files are not committed.

Sources checked 2026-12-22:

- [5000-D1 page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), rendered and visually inspected: accessibility rows 1-4, including the subtraction with no printed floor.
- [T1 page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) and [SK428 page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), visually inspected in the preceding set.
- [Home buyers](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31270-home-buyers-amount.html): federal maximum 10000.00 shared across eligible buyers.
- [Saskatchewan guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html), saved 2025 copy: maximum 15000.00, Saskatchewan registration/location, occupancy within a year, and no GRP First Home Plan loan. Its prior-four-years ownership rule is checked separately from the federal prior-four-years owned-and-lived-in rule.
- [Accessibility](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31285-home-accessibility-expenses.html): qualifying dwelling/individual and eligible costs; cap 20000.00 before subtracting other claims.
- [Adoption](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31300-adoption-expenses.html): 19580.00 per eligible child, after assistance and shared between parents; Saskatchewan has no corresponding amount.

Four web lookups: three searches and an official accessibility-page open. All confirmation flags include every CRA eligibility condition, per coordinator clarification. Adoption periods ended in 2025, including the child starting permanent residence. Accessibility claims are made as an eligible relative for a qualifying parent; the parent has enough income that no additional dependant credit is available. Only the listed claims are made. The cases are calculation fixtures, not complete filing advice; other benefits and unrelated claims remain outside scope.

Home-buyer claims above 10000.00/15000.00 and accessibility other claims above the capped amount are invalid entries under issue 46, not silently capped numeric fixtures. Valid cap-and-above cases cover accessibility and adoption. Case 01 covers reimbursement, allocation between parents, two children and the resulting positive federal top-up. DECISIONS.md governs rounding and printed constants. All fixtures remain below the T691 177882.00 basic exemption, including its enhanced-CPP add-back, so minimum tax is zero for these facts.

| Return | Outcome |
| --- | --- |
| 01-all-items-complete | Refund $2481.07 |
| 02-buyers-below-maxima | Owing $3979.09 |
| 03-buyers-at-maxima | Owing $3979.09 |
| 04-buyers-different-shares | Owing $5704.09 |
| 05-accessibility-below-cap | Owing $4104.09 |
| 06-accessibility-at-cap | Owing $4104.09 |
| 07-accessibility-above-cap | Owing $4104.09 |
| 08-accessibility-shared | Owing $5264.09 |
| 09-adoption-below-cap | Owing $4164.99 |
| 10-adoption-at-cap | Owing $4164.99 |
| 11-adoption-above-cap | Owing $4164.99 |
| 12-two-children-net-shared | Owing $4860.99 |
| 13-low-tax-both-floors | Nil $0.00 |
| 14-null-and-empty | Owing $7004.09 |

Naming correction, December 23, 2026: on new forms, a printed five-digit CRA field code takes precedence over its row number. Version 1 forms retain their original names, including S8 Part 3 rows 1, 8 and 21. Schedule SK(S11) has no five-digit field codes, so its row numbers remain unchanged. Listed cases omit unused blank input rows and the unused Schedule 9 capital-property block; calculated zero results remain. No monetary amount was changed. References to row numbers in working text identify the printed form rows.
