# Independent Canada workers benefit returns — 2025 Saskatchewan

Fourteen invented single-person cases, all `compare: "listed"`, worked from CRA forms without reading the item builder, engine code, or engine output. Monetary results are rounded half up to cents under DECISIONS.md. Each listed line has checkable working; absent input rows and skipped steps are omitted, while calculated zeros remain. No benefit is entered on T1 45300 when it is zero. Step 4 explicitly requires row 49 zero when there is no RC210.

Sources checked December 23, 2026: [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), all five pages visually inspected; [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 5–8; [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf); [Schedule 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf), page-one skip instruction; and the [CRA CWB page](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb.html). The line 41500 webpage was inaccessible; the saved Schedule 6 page 5 and T1 page 7 supply the complete calculation and RC210 box references.

Column 1 uses row numbers, not the spouse codes 38106–38110. Own RC210 boxes use 38120 and 38122. Step 1 checkboxes are not result lines; all people have no spouse or dependants, meet the age/residence/student/prison/diplomat conditions, and have no optional exempt volunteer income. The supplement cases also claim the adult federal and Saskatchewan disability amounts with an approved T2201. The coordinator confirmed these naming and skip conventions.

Employment is CPP- and EI-exempt, with printed zero boxes 24 and 26 (the same explicit fixture convention used in original return 15). This keeps working income equal to T4 box 14 and isolates the benefit boundaries. All ordinary tax is in the first federal and Saskatchewan columns. No scholarships, self-employment, tax-exempt income, or other adjustments occur. Case 14 has sufficient RRSP room and deducts all its eligible contributions; no Schedule 7 completion trigger applies. Every adjusted taxable income is below the T691 exemption, including the RRSP case, so none owes minimum tax.

At 37741.99 the basic calculation already rounds/floors to zero; at 37742.00 the printed chart stops Step 2. At working income 3000.00 Step 2 is not completed; at 3000.01 its 27% product rounds to zero. RC210 amounts above the current benefit are capped by row 49, not fully repaid through line 41500. A person making no claim still completes Step 4, whose row 43 is zero.

A separate small script began again from the entries using integer cents and exact rational arithmetic. It checked every one of 971 monetary entries, identities, and skipped-step row sets. Scratch arithmetic is not committed. Typecheck and the existing top-level format test pass; that format test does not inspect new subfolders, so it needed no new-form allowance.

| Return | CWB | ACWB on 41500 | T1 row 167 |
| --- | ---: | ---: | ---: |
| 01-phase-in | 540.04 | 0.00 | -540.04 |
| 02-maximum | 1633.00 | 0.00 | -1633.00 |
| 03-phase-out | 1161.22 | 0.00 | 1740.26 |
| 04-below-income-limit | 0.00 | 0.00 | 4836.94 |
| 05-at-income-limit | 0.00 | 0.00 | 4836.94 |
| 06-above-limit-no-claim-advance | 0.00 | 0.00 | 4836.94 |
| 07-working-3000 | 0.00 | 0.00 | 0.00 |
| 08-working-3000-plus-cent | 0.00 | 0.00 | 0.00 |
| 09-disability-alone | 229.54 | 0.00 | -229.54 |
| 10-disability-and-basic | 2476.00 | 0.00 | -2476.00 |
| 11-advance-below | 2476.00 | 150.01 | -2325.99 |
| 12-advance-equal | 2476.00 | 2476.00 | 0.00 |
| 13-advance-above | 2476.00 | 2476.00 | 0.00 |
| 14-rrsp-reduces-net | 1633.00 | 0.00 | 18.44 |

Negative row 167 means a refund; positive means a balance owing.
