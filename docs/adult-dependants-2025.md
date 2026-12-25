# Adult dependants in 2025

Checked 2026-12-24 against the rendered CRA forms marked (25), the saved 2025 Saskatchewan guide and the CRA pages below. Six web lookups included one unavailable address and a search for the folio.

## Enter each person once

Use one `otherDependants` entry for the person’s [tuition and medical expenses](other-dependants-2025.md) and optional `care`. Omit `care` or use `null` for no adult claim. Enter the full year’s line 23600, choose line 30450 separately, choose at most one Saskatchewan amount, and use `transfer: null` for no disability transfer. Confirm the applicable conditions. Include the adult in the [Form T1206 check](infirm-adults-2025.md#split-income-on-another-return) for a positive eligible dependant, caregiver or infirm dependant amount or disability transfer. A positive claim without confirmation stops the estimate.

For someone who died in 2025 after turning 18, lines 30450, 58200 and 58400 can still apply. Folio S1-F4-C2 paragraph 2.60 asks for age 18 before the end of the year. BrightTax does not estimate a disability transfer from them, because no CRA text we found settles their year-end province.

A dependent child who turned 18 in 2025 stays on the children list for other purposes, including possible line 58210. Leave the child disability section blank and enter care only here. [Schedule 5 pages 1 and 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) use age at year-end for 30500. The questions check for double claims because the lists contain no identifiers. See [adult eligible dependants](infirm-adults-2025.md) for 30400, 51100, 30425 and 58160. BrightTax still stops for split claims and adults on T778.

## Caregiver and infirm dependant amounts

Subtract net income from the base for each person. Limit the difference to the range from zero to the maximum before adding.

| Claim | Base | Maximum | Worksheet |
| --- | ---: | ---: | --- |
| 30450 | $28,798 | $8,601 | [Schedule 5 page 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), rows 1–3. Count positive rows 3 on 51120. |
| 58200 | $21,924 | $13,986 | [5008-D page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), rows 1–6 |
| 58400 | $33,094 | $13,986 | Same page, separate rows 1–6 |

**30450.** Dependence must be solely due to an infirmity for a considerable time. No shared home is required. Page 5 asks for Canadian residence at some time in 2025 for everyone. Page 1 and [Folio S1-F4-C2, paragraph 2.60](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/series-1-individuals-1/income-tax-folio-s1-f4-c2-basic-personal-dependant-tax-credits.html) distinguish children and grandchildren. Requiring residence for them is a [BrightTax scope limit](https://github.com/rp6186030/canadian-tax-engine/issues/144#issuecomment-8054079990). Check with the CRA or leave that claim out.

Paragraphs 2.58 and 2.64 exclude 30450 when anyone can claim 30300 or 30400 for this person. Check 30400 first if you had no partner and lived together. Paragraphs 2.51 and 2.54–56 and Schedule 5 pages 2–3 allow only one 30400 per claimant and household. A claim for someone else uses that choice. Check other potential claimants too. If income alone reduces 30300 or 30400 to zero, check 30425 on page 4. You can still qualify.

**Saskatchewan.** The [2025 guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html) requires dependence due to impairment for 58200. For 58400, the person lived with you while at least 18 in a home you kept. Either partner’s parent or grandparent born in 1960 or earlier can qualify without impairment. Other eligible relatives need dependence due to impairment. Check Canadian residence except for children and grandchildren. Another person’s 58160 bars 58400. Subtract your own 58160 for the same adult on row 4, with a floor of zero on row 5. Leave row 4 blank for other people. Never combine 58200 and 58400 for one person. Above $7,938 and below $33,094, the checklist suggests checking 58400 if you chose 58200.

## Disability and minimum tax

[5000-D1 page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) and 5008-D page 2 use bases of $10,138 and $13,986. Enter zero on federal row 7 and provincial row 6. The printed $16,052 and $27,972 ceilings therefore never increase an adult transfer. Add the dependant’s [T1 row 98](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) or [SK428 row 35](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), then subtract their taxable income. Keep between zero and the base. Add adult and child results on 31800 and 58480.

[RC4064](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4064/disability-related-information.html) covers approved T2201, regular support, competing claims and the distinct child support exceptions for transfers. See also [Folio S1-F3-C3 paragraphs 3.73–77](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c3-support-payments.html). Different year-end provinces and medical claims for attendant or facility care require separate review.

[Form T691 pages 5, 6 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) names none of these lines directly. Lines 30450 and 31800 reach 33500, half of 33800 on Part 1 row 98 and all of 35000 including any 34990 top-up on Part 2 row 2. Neither 51120 nor the Saskatchewan amounts change minimum tax. Positive Part 5 row 11 stops the estimate.
