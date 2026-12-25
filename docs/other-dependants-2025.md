# Tuition transfers and medical expenses for other dependants in 2025

Checked 2026-12-24 against the rendered CRA forms marked (25). Six web lookups included an unavailable link, a search and the live line 32400 page, which already displayed 2026. The 2025 forms govern the transfer.

## Entries

List each person once in `otherDependants`, without identifying details. Enter `tuitionTransferred`, `medicalExpenses` and `line109` as dollar strings with two decimals. Use `"0.00"` for unused fields. Confirm only the applicable groups in `otherDependantsConditions`. An unconfirmed positive claim stops the estimate. With no claims, use an empty list and false. Older entries may omit both keys together.

Answer `hasDependants` for claims outside the supported choices. Supporting a parent or an adult student alone does not stop a return. Check caregiver and infirm dependant amounts on lines 30425, 30450, 58200 and 58400 separately. Adult disability transfers and eligible dependant claims outside the listed children remain out of scope.

## 32400

[Schedule 11 page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf) allows a parent or grandparent of the student or of the student’s spouse or common-law partner. A partner claiming 30300, 30425 or 32600 for the student prevents this transfer. Include a listed child here for tuition, even if under 18. Use Schedule 2 for a transfer from your own partner.

Check the signed [T2202 page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2202/t2202-fill-25e.pdf) or equivalent designation against the student’s line 32700. Only one recipient can claim it. Row 23 takes the lesser of current-year row 8 and **$5,000**, less row 16, floored at zero. BrightTax checks the ceiling per student. The person confirms row 23 and the designation because the student’s return is separate. Add the designations on [T1 page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), row 104. Check a smaller transfer if some would go unused. T2202 notes 2 and 3 and [SK428 page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) confirm Saskatchewan has no corresponding 2025 transfer line. Check interprovincial transfers with the CRA.

## 33199 and 58729

[5000-D1 page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) covers people dependent on either partner for support. Children of either partner aged 18 or older at year-end and grandchildren of any age form one group. The listed parents, grandparents, siblings, aunts, uncles, nieces and nephews must have been Canadian residents at some point in 2025. Dependent children under 18 stay on 33099.

[RC4065](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4065/medical-expenses.html) and [CRA medical expenses](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-33099-33199-eligible-medical-expenses-you-claim-on-your-tax-return.html) cover payment by either partner, eligibility, records and prior claims. Use one 12-month period ending in 2025 for both lines. Exclude duplicate claims and reimbursements unless taxable and undeducted. Special death periods and attendant or facility care need separate rules.

- Each `Line 33199 worksheet, dependant N` uses the person’s list position. Subtract row 2 from row 1 and floor each result at zero. Row 2 uses their federal line 109 (Quebec line 113), or what it would show. The threshold is 3% of net income up to **$2,834**. The engine checks the ceiling and uses the entered threshold.
- Row 4 of `Line 33199 worksheet` adds all row 3 amounts. Copy it to 33199 and SK428 row 49 (58729). No further reduction applies to that copy. Lines 33099 and 58689 stay blank without a family expense claim. The claimant’s separate 3% thresholds (federal $2,834 and Saskatchewan $2,681 maximum) still give zero on rows 110 and 48 in that case.
- Totals 33200 and 58769 enter the 14.5% and 10.5% credits. Neither claim is income. The limits already have sources in the 2025 rate files.

## Supplement and minimum tax

5000-D1 page 9 uses 33200 on row 10. Full-year residents aged 18 or older need at least $4,390 of eligible earnings and adjusted family net income below $63,374. Take 25% up to $1,504, less 5% of family income over $33,294, floored at zero. With only a 33199 claim, `medicalExpenses.expenses` of `"0.00"` means no expenses of your own on 33099. If excluding T4 wage-loss income could change 45200, a missing answer gives a field error and a yes stops the estimate. Unknown partner adjustments also stop a possible supplement.

[Form T691 pages 5, 6 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) names none of the three new lines directly. Lines 32400 and 33199 reach 33500 via row 106 and 33200. Part 1 row 98 uses 50% of 33800. Part 2 row 2 uses 35000 including any 34990 top-up. Neither 45200 nor SK428 changes minimum tax. Tests check a cent below, equal tax and a one-cent refusal on Part 5 row 11.
