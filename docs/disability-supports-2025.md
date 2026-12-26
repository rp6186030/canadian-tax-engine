# Disability supports deduction for 2025

Checked 2026-12-25 for [issue 184](https://github.com/rp6186030/canadian-tax-engine/issues/184).
The [CRA form page](https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t929.html)
listed only **T929 E (24)**. Both pages of the [print form](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t929/t929-24e.pdf)
were checked visually. The [line 21500 instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-21500-disability-supports-deduction.html)
dated 2026-01-20 send row 12 to [T1 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), page 4, row 42.

## What to enter

Use `disabilitySupports: null` for no claim. A fully reimbursed claim also leaves no rows.

| Entry | CRA rule and scope |
| --- | --- |
| `paid` | T929 column 2. Use the claimant’s own 2025 costs before assistance. Only the person with the impairment can claim. The current line page allows splitting an eligible expense with 33099. Follow it for splits, despite the broader wording in [folio S1-F1-C3](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-1-health-medical/income-tax-folio-s1-f1-c3-disability-supports-deduction.html) ¶3.8. No one may count the same dollars on 33099 or 33199. |
| `reimbursed` | Column 3 and folio ¶3.12. Enter non-taxable help received or due to anyone for the costs entered. Exclude assistance included in income and not deductible when calculating taxable income. |
| `meetsConditions` | Page 2 and folio ¶¶3.1–3.10. Each support must enable employment, business, school or grant-funded research. Confirm receipts, the specific expense rules and any required documents. The help groups the line page’s list by prescription, written certification, neither, and attendant care. Follow [RC4064 for 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4064/disability-related-information.html) for the service and provider rules. An uncertain or negative answer stops a positive claim. |
| `otherEarnedIncome` | Page 2, earned income. Answer no for ordinary EI, CPP or QPP disability benefits or T4A box 130 apprenticeship grants alone. Answer yes for earnings supplements, Part II EI or similar support, similar income replacement programs or government COVID-19 payments on a T4A or T4E. Check the program behind [T4E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf) boxes 17 and 33. Answer yes if unsure. A yes stops the estimate only if net costs exceed row 11 without those payments. Otherwise a checklist note explains how to complete row 4. |
| `schoolWeeks` | Row 8 counts attendance at a designated institution or secondary school in an educational program. Use 0 for none. The 0–53 range is a calendar check. |

RC4064 still describes additions for 2024 and later, including ergonomic work chairs and service animals, as proposed changes. The CRA’s current line 21500 list includes both and requires a prescription.

## Limits and other lines

- Rows 1–3 subtract assistance. Row 4 uses 10100, 10400, taxable 13010 and positive 13500, 13700, 13900 or 14100. Exclude losses, CPP disability benefits, T4A box 130 and taxable FHSA income on 12905 and 12906. The existing employment questions stop net research grants and Wage Earner Protection Program payments.
- For students, row 5 recalculates 23600 without 21500 in a separate draft, including child care (21400) and benefit repayments (23500). Row 7 floors the excess over earned income at zero. Row 10 takes the least of row 7, **$375 per week** (row 9) and **$15,000** (row 10). Others skip rows 5–9 and use zero. The two limits are in `data/2025/federal.json`. Row 12 limits net expenses to rows 4 plus 10. Unused costs cannot carry forward.
- [Review decision](https://github.com/rp6186030/canadian-tax-engine/issues/184#issuecomment-8071758989). The program payments are already in net income. Adding eligible amounts to row 4 can reduce row 10 by at most the same amount. Row 11 can only stay level or rise. If row 3 is already covered, row 12 stays equal to row 3.
- [5000-D1 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) page 9 adds 21500 and 33200 on rows 9–11 even when only one applies. Line 45200 keeps its own earned income test. Use the medical section’s wage-loss answer when T4 pay could change the result. The [2025 guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html) also names 21500 for the federal logging credit, which remains blocked.
- [T691 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) Part 1 row 55 uses 21500 in full. Rows 63 and 78 feed the combined 50% add-back on row 80. Other effects include signed income at row 1, any changed 21400 at row 52, credits at rows 98–99 and tax and credits in Part 2. No separate row uses 45200. A one-cent minimum tax bill still stops the estimate.

## Attendant care

RC4064 under **Supplement for persons under 18** lists a reason the supplement may fall.
“You claimed attendant care expenses on line 21500 or on line 33099 of your tax return.”
The [line 31600 page](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31600-disability-amount-self.html)
agrees. [Folio S1-F1-C2](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-1-health-medical/income-tax-folio-s1-f1-c2-disability-tax-credit.html)
¶¶2.24–2.28 distinguishes medical claims from the section 64 deduction. The deduction alone leaves the adult base amount intact.
Attendant care in a medical claim and a minor’s own disability amount remain outside scope.
For transfers, pass on the actual care portion deducted after limits for row 3 of the 31800 and 58480 worksheets
(5000-D1 page 6 and [5008-D E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf) page 2).
The engine collects one cost total and cannot verify receipts or divide a mixed claim for another return.
