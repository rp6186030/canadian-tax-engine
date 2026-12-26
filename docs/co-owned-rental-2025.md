# Co-owned rental property in 2025

Checked 2026-12-25 against [T776 E (25), pages 1–4 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf) and [Guide T4036 Rev. 25, chapters 2–4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html).

## What each owner enters

Use the [rental entry](rental-2025.md) for properties with the same owners and shares. Use `additionalProperties` for further groups with the same fields except CCA. Keep each group separate through amount 5. T776 Part 3 lists multiple addresses. The guide does not prescribe a separate form per address or describe combining different percentages. BrightTax uses one calculation per group and combines them for the owner's CCA limit.

- Enter whole rents, other income, shared expenses and the personal portion for **all** owners. T776 8299 includes both 8141 and 8230. Each owner reports the whole gross on [T1 line 12599](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf#page=3).
- Enter `ownershipPercent` as text such as `"37.5"`. Omit it or enter `"100"` for a sole owner. The six-decimal limit is an entry limit. BrightTax multiplies signed 9369 by that share and rounds amount 2 once to cents, half away from zero under the project rule.
- Enter `coOwnerExpenses` for 9945, including `"0.00"` for none. Sole owners omit it or enter zero. T4036 under “Who reports the rental income or loss”, 8710 and 9945 supports deducting eligible interest on an owner's own borrowing to buy their share. Count it only once. Subtract 9945 from amount 2. Without recapture or terminal loss this gives amount 5.
- Fill in Part 2 on the form itself. BrightTax collects no owner details and cannot compare returns. Compare the gross amounts, shared costs and percentages together. Two owners with half of $101.01 each get $50.51 at amount 2, a cent over the total together. Their separate costs and CCA can differ.

## CCA and net rent

Enter **your share only** in the single `rentalIncome.cca` section, including opening balances, additions, land and chosen claims. Confirm your own balance if the old worksheet shows the whole building. Show `rentalCcaFieldHelp` with the co-owner flag whenever any group is shared. T776 note 10 and T4036 column 23 direct a co-owner to put only their share on 9936. BrightTax keeps Areas A, B, C and F on that same basis throughout, so amount ii already represents the owner's claim. The guide does not spell out this worksheet method.

[Existing CCA rules](rental-cca-2025.md) apply. The [CRA chart](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html) gives 4%, 5%, 10%, 20% and 100% for Classes 1, 3, 6, 8 and 12 respectively. Note 8 adds 50% of qualifying additions to the base for the first four and zero for Class 12. There is no new rate. Limit the claim to positive combined amount 5 after all losses. Deduct 9936 once to get amount 6, then 9946 and T1 12600. Only the net enters total income and [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) adjusted income. It adds no working income.

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) names 12600 in Part 1 row 5. Rows 5–7 include rental CCA and qualifying carrying charges, potentially including interest in 9945. The [full-loss bound](rental-2025.md#minimum-tax) still applies. Gross 12599 and partnership rows do not enter. The net affects signed row 1, the totals from row 12, credits at 98–99 and Parts 2–5. A positive Part 5 row 11 stops the estimate.

## When to stop

Owning an investment together does not itself create a partnership. Running a business together for profit can, even without a written agreement or a T5013. Refuse partnerships and trusts, including the related-business rentals described on [T1206 page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf). T776 9974 is for partners only. The existing exclusions for sales, changes of use and GST/HST remain.

Stop for changed shares, a split different from ownership or income or losses that must go back to someone who supplied money or property. T4036 points to archived CRA bulletins [IT-511R, paragraphs 2, 7 and 18–22](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/it511r/archived-interspousal-certain-other-transfers-loans-property.html) and [IT-510, paragraphs 2, 5 and 15–18](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/it510/archived-transfers-loans-property-made-after-may-22-1985-a-related-minor.html). Transfers or loans between spouses or common-law partners or to a related minor can affect who reports income, including when used to repay borrowing. Exceptions exist. If unsure, stop and check with the CRA.
