# Rental depreciation for 2025

Checked 2026-12-24 against [T776 E (25), pages 1–4 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf) and [Guide T4036 Rev. 25](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html), definitions and chapters 2, 4 and 5.

## What to enter

Inside [rentalIncome](rental-2025.md), omit `cca` or set it to `null` for no claim. For example, this sole owner requests the maximum on a building and chooses a smaller amount for appliances.

```json
{
  "cca": {
    "classes": [
      { "class": "1", "openingUcc": "182000.00", "additions": "0.00", "claim": null },
      { "class": "8", "openingUcc": "0.00", "additions": "1000.00", "claim": "100.00" }
    ],
    "landAdditions": "0.00",
    "meetsConditions": true
  }
}
```

- Use the class and closing balance from **2024 T776 Area A, column 21**. Subtract investment tax credits claimed or refunded in 2024 and 2024 credits carried back. Use zero for a new class.
- Use a separate row per rental building acquired after 1971 with capital cost of **$50,000 or more** excluding land. Combine the rest by class. Check T4036 before splitting improvements to older buildings. The balance today cannot establish the original cost.
- Enter the rental portion of 2025 purchases from Areas B and C, column 5. Include purchase costs, remove government assistance and exclude your own labour and costs deducted elsewhere. Split shared costs and grants by relative value. Enter total land cost separately on 9923. Land never earns CCA.
- For 2025 additions, a building must be complete or at least 90% rented by year-end. Check renovations separately. Equipment must first earn rent in 2025. A used property can qualify even if the previous landlord claimed CCA. Following the [CRA incentive restrictions](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/sole-proprietorships-partnerships/report-business-income-expenses/claiming-capital-cost-allowance/accelerated-investment-incentive.html), BrightTax covers independent purchases with no prior ownership by you or anyone connected to you and no tax-deferred transfer.
- Leave out uncertain claims, vehicles, leasehold interests, separate equipment elections, extra building allowances and purchases from relatives. This includes the proposed 10% allowance for new purpose-built rental housing and qualifying commercial conversions. Account for omitted costs separately on T776. Sales, changes of use, recapture, terminal losses and the [other rental exclusions](rental-2025.md) stop the estimate even without a claim. Claiming building CCA when renting part of your home can jeopardize the principal residence exemption.

## Area A

The [CRA rate chart](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html) and [T4002 Chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) give the rates and equipment classes. T776 endnotes 6 and 8 call the reaccelerated investment incentive property (RIIP) rules **proposed changes**. The 2025 form uses them. The ordinary half-year example at the end of T4036 does not apply to these qualifying additions.

| Class | Typical property | Column 17 factor | Column 20 rate |
| --- | --- | ---: | ---: |
| 1 | Most buildings acquired after 1987 | ½ | 4% |
| 3 | Most buildings acquired before 1988 outside Class 6 | ½ | 5% |
| 6 | Certain frame, log or metal buildings, often acquired before 1979 or without underground supports | ½ | 10% |
| 8 | Appliances, furniture and ordinary tools costing at least $500 each | ½ | 20% |
| 12 | Ordinary tools and kitchen utensils under $500 each, china, cutlery and linens | 0 | 100% |

Column 23 in T4036 mentions possible first-year proration. [Folio S3-F4-C1, paragraph 1.42](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html) ties it to a short tax year. These owners earn property income over a calendar tax year. Buying or first renting partway through the year does not shorten that year.

Columns 7 and 13 equal opening balance plus purchases. No immediate expensing applies. Columns 10 and 12 equal additions. Round column 17 to cents before adding it to 13 for column 19. Column 18 is zero. Multiply 19 by the class rate and round to cents, up to column 7.

T4036 combines all rentals, including losses and equipment, before limiting CCA. A claim cannot create or enlarge a loss. Even the old exception for certified multi-unit buildings ended in 1994. Reserve chosen amounts first. Apply remaining positive amount 5 to maximum requests in order. Column 21 records the allowed choice. Column 22 and Chart B stay blank, so 23 equals 21. Keep 24 (7 less 23) for next year. Area A amount ii sums 23 for line 9936. This reduces amount 6, 9946 and [T1 line 12600](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf). Gross 12599 stays unchanged.

## Minimum tax

[T691 E (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) names 12600 and includes rental CCA in row 5. With net rent N after CCA, the screen uses 9936 plus the full loss bound for unknown carrying charges on row 5. Row 6 is N plus row 5, floored at zero. Row 7 (67830) is the positive excess of 5 over 6. With positive CCA, N is nonnegative, so 7 is zero for any charges. With a loss, CCA is zero and the [existing upper bound](rental-2025.md#minimum-tax) stands. Net rent also affects signed row 1, credits on rows 98–99, regular tax in Parts 2–3 and potentially foreign credits in Part 4. Positive Part 5 row 11 still stops the estimate.
