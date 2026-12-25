# Children under 18 with an infirmity or disability in 2025

Checked 2026-12-24 against the printed CRA forms marked (25), the saved [Saskatchewan guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html) and [RC4064 for 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4064/disability-related-information.html). Two web lookups.

## Choose the claims separately

Leave `dependentChildren[i].disability` out or set it to `null` for no entry, including a child your partner claims on 30500. For an approved child with neither claim, use `caregiverAmount: false` and `transfer: null` to get a reminder. Confirm only the claims you choose. A transfer with all four entries zero claims both maximum amounts.

- [Schedule 5 pages 1, 3, 4 and 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) covers long-term dependence, extra help, living arrangements, shared custody and support. No disability tax credit approval is required for the caregiver amount. Count each qualifying child once on [T1 line 30499](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf). Line 30500 is $2,687 per child. A claim on 30400 for the same child leaves 51100 blank.
- Enter your partner’s full line 30500 in `partnerTransfers.federal.childCaregiver`, zero if omitted. [Schedule 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s2/5000-s2-25e.pdf) includes it on 35300 before working out the unused amount on 32600. Check both returns for duplicate claims.
- A transfer needs approved Form T2201, Canadian residence, regular support and the 30400 or 30450 test on the federal worksheet. Check RC4064 for competing claims and support payments. BrightTax stops for unconfirmed conditions, adult dependants, split transfers, different year-end provinces and medical claims for attendant or facility care. These cases need separate review.

## One worksheet per child

Use the child’s return or what it would show. Enter the total child care and attendant care **claimed** for that child by everyone on row 3 of each worksheet. Count deductions after limits. If every listed child has a worksheet, their combined amounts must cover both known line 21400 claims. A family total alone cannot establish the split.

| Worksheet | Base | Supplement | Reduce by care above | Maximum | Add the child’s credits |
| --- | ---: | ---: | ---: | ---: | --- |
| [5000-D1 page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) | $10,138 | $5,914 | $3,464 | $16,052 | T1 row 98 |
| [5008-D page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf) | $13,986 | $13,986 | $3,277 | $27,972 | [SK428 row 35](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) |

Floor the supplement at zero. Add it to the base, add the child’s credits and subtract their taxable income on 26000. Keep the result between zero and the base plus remaining supplement. Add federal rows 13 on 31800 and provincial rows 12 on 58480.

## Child care and minimum tax

[Form T778 pages 2–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) counts eligible children who qualify for the disability amount in `childCare.childrenWithDisability` only, zero if omitted. Row 2 (67960) adds $11,000 each to row 4, including in Part C’s 2.5% period limit. Count an eligible child born in 2008 with an infirmity but no disability amount in the row 3 group (`childrenBorn2009To2018`). The age exception requires dependence on you or your partner.

[Form T691 pages 3–6 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) takes 21400 on Part 1 row 52 and adds back half the combined deductions on row 80. Changes to income, repayments, regular tax and donations reach Part 1 rows 1 and 99 and Part 2 rows 1–2. Lines 30500, 31800 and 32600 affect half of 33800 on Part 1 row 98 and all of 35000 including any top-up on Part 2 row 2. No Saskatchewan credit enters. A positive Part 5 row 11 stops the estimate.
