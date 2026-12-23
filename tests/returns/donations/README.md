# Donations and gifts: independent 2025 returns

Worked from the CRA forms without opening the engine or using its answers. Case 01 is complete; the remaining cases use `compare: "listed"` for the changed worksheet and return lines through T1 row 167. Schedule 9 uses its right-hand row numbers and lettered amounts, with no part name. These are invented eligible chosen amounts; no donation already claimed in 2024 is repeated, no spouse shares the claim, and no current capital-property gains or depreciable-property adjustment applies. Older ecological gifts are unused 2015 gifts within their ten-year period. Payroll gifts appear only in box 46 and are added once.

Sources checked December 22, 2026: [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf), both pages; [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 7; [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), page 6; [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), page 2; [P113](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/p113/p113-gifts-income-tax.html). The saved Schedule 9, D1 and SK428 pages were inspected visually. One web lookup was used for P113. Case 13 also uses the independently worked home/adoption claims from item 46: federal home buyer 10000.00, accessibility 20000.00 and one eligible adoption 5286.07, all conditions confirmed.

The 75% limit is rounded to cents before comparison. Cases 05–07 bracket that limit. Cases 08–10 bracket the upper-rate portion, after subtracting the first 200.00; case 11 shows why old ecological gifts stay out of the 33% portion. Cases 14–16 bracket taxable income 253414.00. Case 13 has T1 33800 of 8311.35: adding Schedule 9 row 22 of 29.00 produces top-up base 20.97 and credit 0.72. Non-refundable credits can be wasted when claimed against insufficient tax; unclaimed eligible gifts may instead be carried forward subject to CRA's time limits. Case 12 deliberately shows that cutoff.

All cases pass T691 screening. The largest high-income minimum amounts are 11396.36 for cases 08–10 and 11164.36 for case 11, below ordinary federal tax 55406.68 and 55116.68 respectively. Cases 14–16 have minimum amounts 14019.26, 14019.26 and 14019.25, below ordinary federal tax 55319.68. The remaining inputs have adjusted taxable income below the exemption. The screen uses the 50% enhanced-CPP addback and 80% donation-credit allowance; no AMT number is added to the ordinary fixtures.

A separate pass from the entries using integer cents and exact rational arithmetic checked all 1423 monetary entries, the BPA ratio and applicable skipped rows. Scratch arithmetic is not committed. The repository suite is run separately and currently ignores these new subfolders.

| Return | T1 row 167 outcome |
| --- | --- |
| 01-all-entries-complete | Balance 6779.92 |
| 02-under-200 | Balance 6954.09 |
| 03-at-200 | Balance 6954.09 |
| 04-over-200 | Balance 6954.09 |
| 05-below-net-limit | Refund 30000.00 |
| 06-at-net-limit | Refund 30000.00 |
| 07-over-net-limit | Refund 30000.00 |
| 08-high-below-excess | Refund 4505.63 |
| 09-high-at-excess | Refund 4505.63 |
| 10-high-above-excess | Refund 4505.63 |
| 11-old-ecological-rate | Refund 4940.63 |
| 12-low-tax-cut-off | Refund 250.00 |
| 14-at-income-threshold | Balance 85363.87 |
| 15-above-income-threshold | Balance 85363.87 |
| 16-below-income-threshold | Balance 85363.87 |
| 17-box46-with-null | Balance 6954.09 |
| 18-zero | Balance 7004.09 |

Naming correction, December 23, 2026: on new forms, a printed five-digit CRA field code takes precedence over its row number. Version 1 forms retain their original names, including S8 Part 3 rows 1, 8 and 21. Schedule SK(S11) has no five-digit field codes, so its row numbers remain unchanged. Listed cases omit unused blank input rows and the unused Schedule 9 capital-property block; calculated zero results remain. No monetary amount was changed. References to row numbers in working text identify the printed form rows.

Case 13 is maintained separately on codex/returns-46-47 because it depends on both items 46 and 47; it is included on this combined branch.

Combined case 13: T1 row 167 remains a balance owing of 1836.89. Add this fixture only after both items are merged.
