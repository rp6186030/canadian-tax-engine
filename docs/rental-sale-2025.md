# Selling Canadian rental property in 2025

Checked 2026-12-25 for [issue 231](https://github.com/rp6186030/canadian-tax-engine/issues/231). Rechecked the rental price rules on 2026-12-26 for [issue 258](https://github.com/rp6186030/canadian-tax-engine/issues/258) against Guides T4036 and T4037, Folio S3-F4-C1 and the linked T776, Schedule 3, T691, T1 and SK428 marked (25).

## Entering a sale

Report [rent and expenses](rental-2025.md) up to the sale as usual, including zero if there were none. A [co-owner](co-owned-rental-2025.md) enters the whole rent and shared expenses, then only **their own amounts** for CCA and the sale. Enter the sale once under `rentalIncome.cca.classes`, even if you never claimed depreciation. Omit `dispositions` or use `[]` for no sales. For example, this is one class row.

```json
{
  "class": "1", "openingUcc": "90000.00", "additions": "0.00", "claim": null,
  "hasPropertyAtYearEnd": false,
  "dispositions": [{
    "yearAcquired": 2020, "capitalCost": "100000.00", "proceeds": "80000.00",
    "sellingExpenses": "1000.00", "housingUnit": true, "meetsConditions": true,
    "land": { "adjustedCostBase": "20000.00", "proceeds": "25000.00", "sellingExpenses": "0.00" }
  }]
}
```

- Use the [confirmed opening balance](rental-cca-2025.md#opening-balance) of the whole class. For a rental-only building in its own class with no prior CCA or other adjustments, use its cost before 2025 excluding land. Put 2025 purchases and improvements in additions. Include buying costs in capital cost. Split the sale price reasonably at market value and keep support. The guide gives no single method. Split selling expenses separately. Claim each cost once.
- Report buildings in Classes 1, 3 and 6 with their land, including condo land. Use separate classes where required, generally buildings acquired after 1971 at a cost of at least $50,000. Count fully depreciated items when answering `hasPropertyAtYearEnd`. Equipment in Classes 8 and 12 can have multiple sales. Omit the land and housing questions for equipment.
- For one building sold from a continuing pool, enter only your share in `classCapitalCost`. Include your share of the cost before depreciation of the building sold, improvements and every item you kept in the class just before sale. Leave out land. For gifts and inheritances, confirm the capital cost and depreciation balance that apply to you with the CRA or your tax preparer.
- With multiple rental groups, enter `rentalGroup` on each class with a sale. The first group is 1. For housing acquired in 2024 or 2025, use [the holding question and life events](home-sale-2025.md#what-to-enter). [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) combines homes and rental housing on 17905 and 17906.

## Price, repairs and mortgage penalties

Enter your share of the full sale price before fees and mortgage repayment, including amounts due after 2025. [Guide T4036, Area F](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html) includes payments still to come. [Guide T4037, Claiming a reserve](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) works out the full gain first. A reserve is optional and outside this estimate.

T4036 chapter 3 treats repairs made only to sell as a capital expense. T4037 lists fixing-up costs under outlays and expenses. Enter these repairs once in `sellingExpenses`. Leave them out of rental expenses, capital cost and additions.

For an ordinary sale with no price moved from land, putting the same repair into 2025 improvements would raise both capital cost and UCC by the repair amount. Net proceeds would rise by that amount too. The lower of cost and net proceeds rises by exactly the same amount as UCC, leaving T776 column 7 unchanged. Net proceeds less capital cost also stays the same on Schedule 3.

For example, take a building that cost $100,000 with $90,000 of UCC and a $1,000 repair made only to sell it.

- At $116,000 with no other fees, recapture is $100,000 minus $90,000, or $10,000. The gain is $115,000 minus $100,000, or $15,000. As an improvement, the same differences are $101,000 minus $91,000 and $116,000 minus $101,000.
- At $92,000 with $2,000 of other fees and nothing left in the class, the terminal loss is $90,000 minus $89,000, or $1,000. As an improvement it is $91,000 minus $90,000. Neither gives a gain.

Leave a penalty for paying off a mortgage early because of the sale out of both selling costs and rental expenses. T4036 line 8710 normally spreads a penalty over the remaining original term. The CRA guides checked here do not explain how to claim it on sale. Ask the CRA before filing because it could lower your tax.

## Which land and buildings count

[Guide T4036, chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html) and [Folio S3-F4-C1, paragraphs 1.86–1.94](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html) compare the gross building price with its capital cost and its share of the undepreciated capital cost (UCC) just before sale. A building alone uses the whole opening UCC plus additions. For a pool, multiply that balance by building cost divided by class cost, rounding once to cents.

Pass the parsed class to [`rentalSaleConditions`](../engine/input/sections/rentalSales.ts) to select the statements for the sale. The boolean argument alone is for the static design preview. The entry remains one `meetsConditions` answer per sale. Answer no if any applicable point is false or uncertain. A missing answer needs a correction.

- **Shared class (1.89–1.90).** When property remains and the gross price is below both capital cost and the **whole** class balance, check every item, including anything you kept. A transfer from anyone you did not deal with at arm’s length or a change of use may limit the cost for depreciation. The class share needs market value at acquisition instead. BrightTax stops if the limit applies. For example, a $30,000 building in a class with $30,000 UCC appears to have an $18,000 share if a second building cost $20,000. If that cost was limited and the second building was worth $30,000, the share is $15,000. A $16,000 sale would wrongly move $2,000 if the land had enough gain.
- **Calculation A (1.86–1.88, 1.91–1.94).** Only below both capital cost and the **allocated** balance, confirm that the sale included the land under the building and any adjoining land needed to use it. Check whether anyone connected to you sold any of that land in 2025 and whether the three-year gain test on line 5 applies. These checks apply even when your land shows no gain. The folio allows different dates in the same year. This estimate covers only land sold with the building. Keeping necessary land or selling it in another year can require Calculation B.
- **Extra land (1.93).** In every Calculation A case enter only the necessary land here. Split the price, tax cost and selling costs reasonably. Report extra land separately only if another section covers its sale. Otherwise answer no. Ordinary acreage does not become farm land because you need to split it. If the yard sold for $25,000 on a $20,000 cost, its $5,000 gain can move to the building even if extra land sold for $15,000 on a $20,000 cost. Combining the two would hide that gain.
- **Separate items.** Keep separately depreciable items out of the building and land amounts. [T4036, Class 6](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html) includes certain fences. BrightTax has no rental sale entry for a Class 6 fence. If any item or extra land has no section that covers it, answer No and keep the whole sale for your return. Use Farm land sales only for actual farm land.

### Examples checked against the earlier questions

The earlier confirmation could miss these facts. The examples use dollars, no selling costs and no other class activity. The last column explains why an unconfirmed sale stops.

| Folio | Sale | Earlier result if confirmed | What the check catches |
| --- | --- | --- | --- |
| 1.88 | Building $20,000, UCC $80,000. The owner and a connected person each sold half the land for $30,000 on a $10,000 cost. | $40,000 terminal loss | Counting both land gains gives $60,000 building proceeds and a $20,000 loss. |
| 1.90 | $16,000 sale with the second building kept as described above and $10,000 available land gain. | $2,000 moved | At a $15,000 share nothing moves. |
| 1.93 | Building $70,000, UCC $90,000. Yard $25,000 and extra land $40,000, each costing $20,000. | $20,000 moved, no terminal loss | Only $5,000 moves. The loss is $15,000. |
| 1.94 | Building $70,000, UCC $90,000. Only an extra parcel sold for $25,000 on a $20,000 cost. The owner kept all necessary land. | Counting the parcel gives a $15,000 loss. | Calculation B gives $70,000 plus half of $20,000, leaving a $10,000 loss. |

If only part of the necessary land was kept, for example a driveway, the guides checked here do not settle how to combine the two calculations. Ask the CRA before filing.

## Following the money

In the example above, Calculation A adds $80,000 and $25,000 on line 3. Line 7 leaves $20,000 for the land because line 5 is zero. Line 13 takes the lower of $85,000 and $90,000. Line 16 leaves $20,000 for land. Schedule 3 shows those gross prices and the $1,000 building commission separately. The building has no capital gain and the land breaks even.

For Calculation A, BrightTax asks about a [superficial loss under T4037](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) only when line 16 is less than the land cost plus selling expenses. For example, $2,000 in land selling costs would turn the apparent $3,000 gain into a $2,000 loss. Check whether you or an affiliated person acquired the same or identical land or a right to buy it from 30 days before through 30 days after the sale and still held it or the right 30 days after the sale. If so, answer No unless you confirmed an exception. BrightTax stops when you cannot confirm the loss.

T4036 line 13 directs the deemed price to Area E column 3 and Area A column 5. The instructions for column 5 say to deduct related expenses before applying the capital cost ceiling. [T4037, definition of UCC](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) expressly includes “the proceeds of disposition of the property (either actual or deemed) minus the outlays and expenses incurred to sell it”. So Area E takes $85,000 less $1,000 once. The resulting $84,000 is below capital cost. The empty class has a $6,000 terminal loss on line 9948.

[Form T776](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf), pages 2–4 and 7, uses the lower of each asset’s capital cost and price less selling costs in Areas D and E. Sum to 9926 and 9928. Use the land price before fees on 9924. Column 7 subtracts column 5 from opening UCC plus additions. Add a negative balance back on 9947. Deduct a positive balance on 9948 only for an empty class. Both leave zero CCA and closing UCC. For continuing classes, 14 and 16 reduce the additions used in 17. Column 18 takes 50% of the positive remainder, zero for covered purchases. Existing [rates and limits](rental-cca-2025.md#area-a) apply to combined amount 5. The [CRA chart](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html) gives 4%, 5%, 10%, 20% and 100% respectively.

[Guide T4037, chapters 2, 3 and 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) and Schedule 3 pp. 3–4 put full prices on 13599 and gains after costs on 13800 alongside investment land. Only land can have a capital loss here. The 50% inclusion applies once to the combined net gain. [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) includes net rent on 12600 and taxable gains on 12700. Both affect [OAS repayment](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf#page=2), adjusted income on [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) and tax on [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf). Neither adds working income.

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) Part 1 uses signed taxable income on row 1. Rows 5–7 include 9947 and 9948 through 12600. Row 5 keeps 9936 and the [full-loss bound](rental-2025.md#minimum-tax) for unknown charges. Note 3 adds the positive net taxable gain from rental sales alone on row 6 before flooring. Gross 12599 stays out. Schedule 3 line 19700 and T1 line 12700 enter rows 15 and 21. The adjustments reach 12, 23, 27, 44, 81–82 and 93. Income can change credits on 98–99 and tax in Parts 2–4. A positive Part 5 line 11 triggers [minimum tax](minimum-tax-2025.md). Part 6 line 14 goes to T1 line 41700. SK428 row 68 adds half the difference between Part 7 lines 1 and 2.

## When the estimate stops

Sale validation compares building selling costs to line 13 when Calculation A applies. If no price moves, the original selling-cost check and message apply. Stop for costs above the applicable building or equipment price. Land costs can produce a capital loss. Also stop for the limited class costs described above, sales of necessary land by a connected person in 2025, earlier gains covered by line 5, missing or separately sold necessary land, extra land or separately depreciable items that cannot be reported separately, multiple sales in one building pool or additions after a building sale.

The conditions exclude former principal residences, changes of use, flips without a listed exception, businesses, partnerships, trusts, foreign or short-term rentals, uncertain market values or costs, special transfers or elections, reserves, replacement property and restricted losses. A terminal loss can create a rental loss. The existing carryover check still applies.
