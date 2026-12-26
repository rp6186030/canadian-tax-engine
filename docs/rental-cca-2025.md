# Rental depreciation for 2025

Checked 2026-12-24 against [T776 E (25), pages 1–4 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf) and [Guide T4036 Rev. 25](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html), definitions and chapters 2, 4 and 5.

## What to enter

For a [rental sale](rental-sale-2025.md), enter the class even if you claim zero. The rules below describe classes without sales. For [co-owned rentals](co-owned-rental-2025.md), use your own amounts in all CCA fields.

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

## Opening balance

Use the rental-only balance in [2024 T776 Area A, column 21](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-24e.pdf). Adjust for 2024 investment tax credits claimed, refunded or carried back. You must still own property in that class at year-end.

**First claim on an older rental.** [T4036, column 2](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html#P699_65337) tells first-time claimants to “skip this column”. [Folio S3-F4-C1, paragraphs 1.64–1.66](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html) defines the balance as “the excess (if any) of all the increases over all the decreases to that UCC” since the class began. Capital cost increases the balance and prior CCA reduces it. BrightTax uses the confirmed balance in `openingUcc` for its calculation. This does not tell you how to fill in column 2 on a first claim.

For a single building with only an opening balance, show the short confirmation. If the owner lives there or used to live there, pass `includesHome` to `rentalCcaConditionsQuestion` to show the full home and change-of-use checks. Keep the class, tax year and opening balance help beside the fields.

For a building always used solely as a rental with no earlier CCA or adjustments, use the building cost including eligible pre-2025 capital costs, excluding land. Never enter those costs as 2025 additions. That would give the higher first-year amount. If use was mixed or changed (for example, you lived there between rentals), omit the class unless you have confirmed the rental-only balance separately. [T4002, Personal use of property](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) allows a method that records full cost and subtracts personal use from the annual claim. Copying that full balance here would overstate the rental share.

## Classes and additions

- A condo normally takes the building’s class. Use a separate row per building acquired after 1971 with building capital cost of **$50,000 or more**, including its share of legal fees. Group smaller buildings by class. Split price and shared costs by relative value, including the land share of a condo. Enter total land cost on 9923. Land never earns CCA.
- Include only the rental part of eligible 2025 purchases and improvements. Subtract government assistance and exclude your own labour and costs already deducted. Check T4036 before splitting improvements between classes. Capital improvements to central heating, plumbing or wiring generally follow the building. Freestanding stoves and fridges go in Class 8.
- Check each building and improvement separately. BrightTax leaves out unfinished work, meaning work **not complete and less than 90% rented by the end of 2025**. T4036’s available-for-use rules may allow a limited claim if you earned rent during construction. Equipment must first earn rent in 2025.
- A previous independent landlord can have claimed CCA. Apply the [BrightTax limits on purchases and previous owners](business-cca-2025.md#purchases-and-previous-owners). Paying for improvements to a building you own is a separate case.
- Omit uncertain claims, vehicles, leaseholds, separate equipment elections and extra building allowances, including the proposed 10% rate for qualifying purpose-built housing and commercial conversions. Keep balances for anything omitted. Check [changes of use and subsection 45(2)](rental-2025.md#homes-and-changes-of-use) before claiming on a home or former home.

Checked 2026-12-26 against [T4036 pp. 6–9, 28, 40 and 42–43](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4036/t4036-25e.pdf#page=40). Suppose you buy $2,000 of Class 8 rental furniture through an independent dealer. A previous owner you did not deal with at arm’s length claimed CCA. With full rental use for a full year, sufficient net rent and no other class activity, the ordinary half-year calculation gives $2,000 × 0.5 × 20% = $200. The enhanced calculation would give $600. BrightTax excludes the purchase.

## Area A

The [CRA rate chart](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html) and [T4002 Chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) give the rates and equipment classes. T776 endnotes 6 and 8 call the reaccelerated investment incentive property (RIIP) rules **proposed changes**. The 2025 form uses them. The [CRA folio notice](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html) records enactment on March 26, 2026, effective January 1, 2025. The ordinary half-year example at the end of T4036 does not apply to these qualifying additions.

| Class | Typical property | Column 17 factor | Column 20 rate |
| --- | --- | ---: | ---: |
| 1 | Most buildings acquired after 1987 | ½ | 4% |
| 3 | Most buildings acquired before 1988 outside Class 6 | ½ | 5% |
| 6 | Certain frame, log or metal buildings, often acquired before 1979 or without underground supports | ½ | 10% |
| 8 | Freestanding appliances, furniture, phones and ordinary tools costing at least $500 each | ½ | 20% |
| 12 | Ordinary tools and kitchen utensils under $500 each, china, cutlery and linens | 0 | 100% |

Column 23 in T4036 mentions possible first-year proration. [Folio S3-F4-C1, paragraph 1.42](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html) ties it to a short tax year. These owners earn property income over a calendar tax year. Buying or first renting partway through the year does not shorten that year.

Columns 7 and 13 equal opening balance plus purchases. No immediate expensing applies. Columns 10 and 12 equal additions. Round column 17 to cents before adding it to 13 for column 19. Column 18 is zero. Multiply 19 by the class rate and round to cents, up to column 7.

Combine rents and losses before CCA. A claim cannot create or enlarge a loss. Even the old exception for certified multi-unit buildings ended in 1994. BrightTax combines equipment and building income only when no separate leasing limit is required. This can include a furnished unit rented for one price. If you lease equipment on its own or charge separately, check with the CRA. Where income must be allocated, each limit applies separately. If a separate limit applies or you’re unsure, leave the whole CCA claim blank. Keep reporting all rental and leasing income and expenses. See [archived IT-195R4, paragraphs 11–13](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/it195r4/archived-rental-property-capital-cost-allowance-restrictions.html).

Reserve chosen amounts first. Apply remaining positive amount 5 to maximum requests in order. Column 21 records the allowed choice. Column 22 and Chart B stay blank, so 23 equals 21. Keep 24 (7 less 23) for next year. Area A amount ii sums 23 for line 9936. This reduces amount 6, 9946 and [T1 line 12600](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf). Gross 12599 stays unchanged.

## Minimum tax

[T691 E (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) names 12600 and includes rental CCA in row 5. With net rent N after CCA, the screen uses 9936 plus the full loss bound for unknown carrying charges on row 5. Row 6 is N plus row 5, floored at zero. Row 7 (67830) is the positive excess of 5 over 6. With positive CCA, N is nonnegative, so 7 is zero for any charges. With a loss, CCA is zero and the [existing upper bound](rental-2025.md#minimum-tax) stands. Net rent also affects signed row 1, credits on rows 98–99, regular tax in Parts 2–3 and potentially foreign credits in Part 4. Positive Part 5 row 11 still stops the estimate.
