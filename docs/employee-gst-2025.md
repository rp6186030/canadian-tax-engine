# Employee GST/HST rebate for 2025

Checked 2026-12-24 against [GST370 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/gst370/gst370-25e.pdf), [T4044 Rev. 25, chapter 11](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html), [5000-G](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html) and the CRA pages below.

For [commission expenses and travel meals](t4-amounts-2025.md), use the reduced amount from T777 row 4 only once and count only amounts deducted after the commission limit. Exclude box 77, insurance and property taxes.

Use `employeeGstRebate: null` for no claim. Otherwise enter four tax-inclusive expense totals and confirm eligibility. Enter zero for unused rates. Four zeros have no effect. An unconfirmed positive claim stops the estimate.

| Chart 1 | Entry | Part B |
| --- | --- | --- |
| 3A, GST | `expensesGst5` | Line 4 uses line 3 × 5/105 |
| 3B, HST | `expensesHst13` | Line 9 uses line 7 column 3B × 13/113 |
| 3C, HST | `expensesHst14` | Line 10 uses line 7 column 3C × 14/114 |
| 3D, HST | `expensesHst15` | Line 11 uses line 7 column 3D × 15/115 |

The [CRA calculation instructions](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/gst-hst-rebates/employees-partners/calculate.html) use column 1 less column 2. For dues alone, skip the charts and enter the same breakdown directly on lines 1 and 5. Line 8 totals HST expenses. Round each tax fraction once to cents under the project rounding rule. Line 12 adds lines 9 to 11. Line 15 adds lines 4 and 12 and goes to [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) row 160, line 45700. It increases 48200 and reduces row 167.

## What the questions check

| Confirmation or limit | CRA source |
| --- | --- |
| Costs deducted on 21200 and 22900, counted once, excluding personal use and unused home costs | T4044, situations 1–4. [T777](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t777/t777-25e.pdf) lines 17 and 54 exclude line 55. The four amounts together cannot exceed the two deductions. |
| Employer registered when costs arose and no listed financial institution at any time in the year | GST370 page 1 and T4044, “Do you qualify for the rebate” |
| Actual GST or HST paid, PST included with GST, taxable billed tips only | CRA calculation instructions, Part B |
| Exempt or zero-rated costs, suppliers, reimbursements and allowances | [Who can apply](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/gst-hst-rebates/employees-partners/eligibility.html), non-eligible expenses, and GST370 Chart 1. Vehicle insurance and registration are blacked out. With mixed costs the check excludes only whole cents of their work share that even the full reimbursement cannot cover. |
| Professional dues only with tax on the receipt. Box 44 cannot establish this. Trade-union dues are exempt. | [Memorandum 14.6](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/14-6/trade-unions-similar-employee-associations.html), paragraphs 1 and 7, and [RC4081](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4081/gst-hst-information-non-profit-organizations.html), professional memberships and GST24 |
| No duplicate recovery, credit or debit notes, or simplified registration suppliers | T4044, “Rebate restriction” |
| One application for the year, within four years of year-end. Send GST370 with the return and keep records. | [How to apply](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/gst-hst-rebates/employees-partners/file.html) and T4044 chapter 11 |

Answer no to `meetsConditions` if unsure. Answer yes to `questions.gstHstRebate` if unsure about exclusions. Issue #116 leaves out partners, earlier years, unreasonable allowances needing Part C, CCA (Chart 2, lines 2 and 6) and provincial HST paid separately (Chart 3, lines 13 and 14). Those rows stay blank.

A rebate received in 2025 still stops the estimate through `otherLine10400Income`. T4044 directs ordinary rebates to 10400 in the year received. A CCA rebate instead reduces undepreciated capital cost at the start of that year (T777 notes 6 and 10). This claim changes neither 10400 nor 22900.

## Other calculations

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) Part 1 still uses 21200 on row 51 and 22900 on row 69, excluding legal and accounting expenses on row 71. Neither GST370 nor 45700 changes any T691 row. The engine still refuses minimum tax before Step 6. [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) uses working and adjusted family net income. The [45200 worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) on page 9 uses earned income after deductions, adjusted family net income and medical amounts. Neither uses 45700.
