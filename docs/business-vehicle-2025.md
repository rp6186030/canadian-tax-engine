# Business vehicle costs for 2025

Checked 2026-12-24 against [T2125 E (25), pages 3, 4 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) and [Guide T4002, chapter 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-5.html).

Use `businessVehicle: null` for no claim. Zero costs have the same effect. A claim requires a [sole owner's business](self-employment-2025.md), even when the vehicle is its only expense.

## What to enter

- T4002 line 9281 requires separate calculations for different vehicles. BrightTax covers one. You can omit other claims, lease costs (Chart C) and depreciation (CCA). Leave anything bundled into the lease out of running costs.
- Enter reasonable costs for the fiscal period once. Remove assistance, reimbursements and GST/HST claimed as input tax credits. Keep receipts and [records of business and total kilometres](https://www.canada.ca/en/revenue-agency/services/tax/individuals/educational-programs/starting-work.html). Exclude personal trips and [ordinary commuting](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/it521r/archived-motor-vehicle-expenses-claimed-self-employed-individuals.html) from business use. The same vehicle can appear on [T777](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t777/t777-25e.pdf) for a job. Count each trip once.
- Chart A takes full running costs before dividing by use. Electricity is for zero-emission vehicles. Combine other eligible costs on 10 and leave 11 blank. BrightTax rounds business kilometres × amount 12 ÷ total kilometres once to cents at 13. Add business parking and extra business insurance in full at 14 and 15. For these alone, both distances can be `"0"`.
- Leave `interest` null unless claiming purchase loan interest. Exclude principal. Check the vehicle type in T4002, including zero-emission passenger vehicles. Joint owners must respect the combined limit for one owner.

Chart B uses interest payable under accrual accounting or paid under cash accounting and the corresponding days in the fiscal period (up to 365 in the guide's 2025 example). Amount 18 and its footnote give **$350** for purchases after 2023 or **$300** for 2001 through 2023, divided by **30** and multiplied by days. Round once to cents. For 365 days at $350, the result is $4,258.33. The guide illustrates this in whole dollars. Put the lesser of 17 and 18 on 19, then Chart A 4. Earlier passenger purchases need a separate interest calculation. Other motor vehicles use actual interest directly on Chart A 4.

## Where it goes

Chart A 16 enters 9281, then 9368, 9369 and 5D before the home office limit at 7N. Line 9946 reaches [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) 13500, 13700 or 13900 and row 27. [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) Parts 4 and 5 use the revised net earnings. The CPP credit on 31000 also enters [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) 58280. The existing [T1A Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) loss check still applies.

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) has no separate adjustment for 9281 or its interest. Part 1 row 1 uses signed taxable income through 23400, 23500 and 25700. CPP deductions 22200 and 22215 reach rows 57 and 58, then 63, 78 and 80. Rows 64–68 concern line 22100. Only the job claim on 22900 reaches row 69. CPP credits 30800 and 31000 affect 33800 at row 98 and 35000 in Part 2. Donations affect 34900 at row 99. Part 2 rows 1 and 2 use 40400 and 35000. Provincial tax and CPP payable or refunded have no separate effect. The tests vary only vehicle interest and show that one cent due on Part 5 line 11 stops the estimate.
