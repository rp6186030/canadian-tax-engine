# Farm machinery, sales and trade-ins for 2025

Checked 2026-12-25 against [T2042 E (25), pages 2–3, 5–6 and 8–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf), [T4002 Chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) and the CRA pages below. Use `farmCca: null` if there is no machinery claim or disposal. A sale still counts if the claim is zero.

```json
{ "farmCca": {
  "days": 365,
  "classes": [
    { "class": "10", "openingUcc": "60000.00", "additions": "90000.00",
      "dispositions": [{ "capitalCost": "50000.00", "proceeds": "30000.00", "sellingExpenses": "0.00" }],
      "hasPropertyAtYearEnd": true, "claim": null }
  ],
  "meetsConditions": true
} }
```

Use one row per class for the [farm](farming-2025.md). Keep last year’s class numbers. Use `[]` for no disposals. Choose `null` for the maximum or enter a smaller claim, including zero.

- The [2024 T2042, page 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-24e.pdf#page=5) shows closing UCC in Area A, **column 19**. Subtract applicable investment tax credits. Use zero only if the form shows zero, the class was fully depreciated or you owned nothing in it before 2025.
- If you cannot find the balance, ask your preparer. If you never claimed depreciation on something you already owned, a blank balance does not mean zero. The CRA folio linked below, paragraph 1.13, subtracts depreciation actually claimed. Leave out that class if you disposed of nothing in it. If you never claimed depreciation on a class with a sale, use the total cost of everything you owned in it at the start of 2025, less recovered sales taxes, rebates and grants. This works only if you never deducted that cost as an expense, always used everything in the class only for the business or farm and had disposed of nothing in it before 2025. Otherwise ask the CRA for the opening balance.
- Count everything you still owned in the class at year-end, even fully depreciated items and trucks or pickups entered only for running costs. A Class 10 pickup counts with a tractor. A Class 10.1 pickup belongs in the vehicle section and does not affect Class 10.

## Trade-ins

Enter the full new cost before the trade-in and the old machine’s allowance separately. Include delivery, installation and sales taxes paid, including PST. Subtract GST/HST recovered, grants, subsidies and rebates. A dealer allowance above market value needs a separate check.

- [T4002, definitions](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-2.html) — “Capital cost – generally the taxpayer's full cost of acquiring the property.”
- [Chapter 4, Area B](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) — “Enter on line 9925 the total business part of the cost of the equipment.”
- [CRA 2025 definitions of capital cost and proceeds of disposition](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html) — “When you trade in a property to buy a new one, your proceeds of disposition is the amount you receive for the trade-in.”
- [Income Tax Folio S3-F4-C1, paragraphs 1.45 and 1.47](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html) includes the trade in the purchase consideration and says “the portion of the cost attributable to the transfer shall not exceed the fair market value of the transferred property.”

## Classes and calculation

The [T4002 class chart](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html) and Chapter 4 give the classes and rates. The last column below uses T2042 note 8 under the proposed 2025 rules.

| Class | Examples | Rate | Column 17 factor |
| --- | --- | ---: | ---: |
| 6 | Eligible farm buildings, wood or galvanized steel grain bins, fences and dugouts | 10% | 1/2 |
| 8 | Drawn combines, seed drills, cultivators, plows, sprayers, grain loaders and dryers, silos, ordinary tools from $500 | 20% | 1/2 |
| 10 | Tractors, self-propelled combines, ordinary non-passenger trucks | 30% | 1/2 |
| 12 | Ordinary tools under $500 unless deducted on 9820, purchased application software | 100% | 0 |
| 16 | Freight trucks rated above 11,788 kg acquired after December 6, 1991 | 40% | 1/2 |
| 50 | General-purpose computers and systems software | 55% | 9/11 |

Chapter 4 lists frame (including wood-frame), log, stucco on frame, galvanized iron and corrugated metal buildings. Using the building to earn farm income satisfies the additional Class 6 condition regardless of its footings. The chart also lists portable buildings, all types of fences and dugouts in Class 6. Check the separate chart entries for grain storage, fruit and vegetable storage and greenhouses. Leave out land and your home.

BrightTax groups all Class 6 additions on 9927. The guide does not explicitly assign fences and dugouts to 9925 or 9927. That placement does not change the Class 6 calculation. See [farm buildings sold with land](farm-building-2025.md) for Classes 1, 3 and 6. See [farm structures](farm-structures-2025.md) for fences, dugouts and Class 8 sales with land.

1. Separate equipment (9925) and buildings (9927). For each machine in Area D, subtract selling costs from proceeds. Cap each item at capital cost before grouping by class for column 5 and total 9926. Send any excess to [Schedule 3 as an equipment gain](equipment-sale-2025.md). Stop for expenses above proceeds. A scrapped item can have zero proceeds. List disposals on [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) when filing. No capital loss arises on depreciable equipment.
2. Column 7 adds purchases to opening UCC and subtracts the capped net proceeds. A negative result is recapture on 9600 even with items left. Only then does the checklist suggest checking the replacement property rules. A positive balance in an empty class is a terminal loss on 9790. Both leave columns 21 and 22 at zero. Enter only other amounts on 9600 and 9790.
3. For continuing classes, qualifying 2025 additions fill columns 10 and 12. Column 11 is blank. Columns 14 and 16 therefore pass the sale proceeds through to reduce the additions for column 17, down to zero. Column 18 takes half the positive remainder of 10 less 11, 12 and 5. This is zero for these purchases. In the example, column 7 is $120,000 and column 17 adds half of $60,000. Column 19 is $150,000. Claiming 30% gives $45,000 and leaves $75,000.
4. Prorate the limit by farm days over 365 and cap it at column 7. Use the same days for all claims. Enter each class once across `farmCca`, `businessCca` and `businessVehicle.cca`. Pool eligible Class 10 work trucks with tractors here. Running costs can still go on Chart A. Amount ii includes all claims once. Line 9936 removes personal vehicle use and excludes home depreciation. A smaller claim may reduce a [farm loss](farm-loss-2025.md) after inventory adjustments.

## Limits and minimum tax

Use this section for whole classes used only for farming. For mixed use without a disposal, enter the farm share of the entire Class 8, 12 or 50 under [equipment depreciation](business-cca-2025.md) instead. For a Class 10 tractor and a family pickup in the same class, leave out the class in both sections if there was no disposal. If there was one, ask the CRA how to report it.

Additions must be bought or built and ready for farm use in 2025. Exclude your own labour when building or improving property. New and used purchases must meet the [BrightTax limits on the seller, earlier ownership and tax-deferred transfers](business-cca-2025.md#purchases-and-previous-owners). Skip an unsupported class only if there was no disposal. This includes mixed use, purchases from anyone you did not deal with at arm’s length, earlier purchases first ready in 2025, Part XVII, quota, separate elections and zero-emission machinery. Land has no CCA. Gifts, insurance settlements, special transfers and deferrals need separate calculations.

Checked 2026-12-26 against [T4002 pp. 77, 80, 90 and 106](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4002/t4002-25e.pdf#page=77) and [RC4060 pp. 72 and 82–83](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/rc4060/rc4060-25e.pdf#page=72). The $8,000 special cost example in the purchase limits also applies to a tractor. In a different case, an earlier owner who did not deal at arm’s length with the farmer claimed CCA on a tractor. The farmer buys it from an independent dealer for $10,000. With full farm use, a full year and no other class activity, the ordinary half-year claim is $10,000 × 0.5 × 30% = $1,500. Applying the enhanced Class 10 rate would give $4,500. BrightTax excludes the purchase.

[T691 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) has no farm machinery add-back. T2042 lines 9600, 9790 and 9936 change 9946 and [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) 14100. Gross 14099 is informational. Profit or a deductible loss reaches signed row 1 through 23400 less 23500 and 25700. Rows 5–7 cover rentals, row 8 note 4 covers partnership shelter losses and row 41 covers prior losses. Changes to 21400, 21500, 21900, [CPP](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) 22200 and 22215, and 25500 reach rows 52, 55–58 and 62 through 63, 78 and 80. Credits on 33800 and 34900 reach rows 98–99, 40400 and 35000 reach Part 2 and 40500 reaches Parts 3–5. Positive Part 5 line 11 leads to [minimum tax](minimum-tax-2025.md).
