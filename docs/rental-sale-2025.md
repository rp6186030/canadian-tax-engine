# Selling Canadian rental property in 2025

Checked 2026-12-25 against the linked CRA guides and forms marked (25). [Issue 231](https://github.com/rp6186030/canadian-tax-engine/issues/231) sets the limits of the estimate.

## Entering a sale

Report [rent and expenses](rental-2025.md) up to the sale as usual, including zero if there were none. A [co-owner](co-owned-rental-2025.md) enters the whole rent and shared expenses, then only **their own amounts** for CCA and the sale. Enter the sale once under `rentalIncome.cca.classes`, even if you never claimed depreciation. Omit `dispositions` or use `[]` for no sales. For example, this is one class row.

```json
{
  "class": "1", "openingUcc": "90000.00", "additions": "0.00", "claim": null,
  "hasPropertyAtYearEnd": false,
  "dispositions": [{
    "yearAcquired": 2020, "capitalCost": "100000.00", "proceeds": "80000.00",
    "sellingExpenses": "0.00", "housingUnit": true, "meetsConditions": true,
    "land": { "adjustedCostBase": "20000.00", "proceeds": "25000.00", "sellingExpenses": "0.00" }
  }]
}
```

- Use the [confirmed opening balance](rental-cca-2025.md#opening-balance) of the whole class. For a rental-only building in its own class with no prior CCA or other adjustments, use its cost before 2025 excluding land. Put 2025 purchases and improvements in additions. Include buying costs in capital cost. Split the sale price reasonably at market value and keep support. The guide gives no single method. Split selling expenses separately. Claim each cost once.
- Report buildings in Classes 1, 3 and 6 with their land, including condo land. Use separate classes where required, generally buildings acquired after 1971 at a cost of at least $50,000. For one building sold from a continuing pool, enter `classCapitalCost` for everything in that pool just before sale. Include additions made before the sale. Count fully depreciated items when answering `hasPropertyAtYearEnd`. Equipment in Classes 8 and 12 can have multiple sales. Omit the land and housing questions for equipment.
- With multiple rental groups, enter `rentalGroup` on each class with a sale. The first group is 1. For housing acquired in 2024 or 2025, use [the holding question and life events](home-sale-2025.md#what-to-enter). [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) combines homes and rental housing on 17905 and 17906.

## Price, repairs and mortgage penalties

Enter your share of the full sale price before fees and mortgage repayment, including amounts due after 2025. [Guide T4036, Area F](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html) includes payments still to come. [Guide T4037, Claiming a reserve](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) works out the full gain first. A reserve is optional and outside this estimate.

T4036 chapter 3 treats repairs made only to sell as a capital expense. T4037 lists fixing-up costs under outlays and expenses. Enter these repairs once in `sellingExpenses`. Leave them out of rental expenses, capital cost and additions.

For an ordinary sale with no price moved from land, putting the same repair into 2025 improvements would raise both capital cost and UCC by the repair amount. Net proceeds would rise by that amount too. The lower of cost and net proceeds rises by exactly the same amount as UCC, leaving T776 column 7 unchanged. Net proceeds less capital cost also stays the same on Schedule 3.

For example, take a building that cost $100,000 with $90,000 of UCC and a $1,000 repair made only to sell it.

- At $116,000 with no other fees, recapture is $100,000 minus $90,000, or $10,000. The gain is $115,000 minus $100,000, or $15,000. As an improvement, the same differences are $101,000 minus $91,000 and $116,000 minus $101,000.
- At $92,000 with $2,000 of other fees and nothing left in the class, the terminal loss is $90,000 minus $89,000, or $1,000. As an improvement it is $91,000 minus $90,000. Neither gives a gain.

Leave a penalty for paying off a mortgage early because of the sale out of both selling costs and rental expenses. T4036 line 8710 normally spreads a penalty over the remaining original term. The CRA guides checked here do not explain how to claim it on sale. Ask the CRA before filing because it could lower your tax.

## Following the money

[Guide T4036, chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html) compares the gross building price with both capital cost and its share of UCC. For a pool, multiply UCC by building cost divided by class cost, rounding once to cents. Below both limits, use Calculation A. In the example, lines 3 and 7 give $105,000 and $20,000. Line 13 takes the lower of $85,000 and $90,000. Line 16 leaves $20,000 for land. The terminal loss falls to $5,000 and the land gain is zero.

[Form T776](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf), pages 2–4 and 7, uses the lower of each asset’s capital cost and price less selling costs in Areas D and E. Sum to 9926 and 9928. Use the land price before fees on 9924. Column 7 subtracts column 5 from opening UCC plus additions. Add a negative balance back on 9947. Deduct a positive balance on 9948 only for an empty class. Both leave zero CCA and closing UCC. For continuing classes, 14 and 16 reduce the additions used in 17. Column 18 takes 50% of the positive remainder, zero for covered purchases. Existing [rates and limits](rental-cca-2025.md#area-a) apply to combined amount 5. The [CRA chart](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html) gives 4%, 5%, 10%, 20% and 100% respectively.

[Guide T4037, chapters 2, 3 and 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) and Schedule 3 pp. 3–4 put full prices on 13599 and gains after costs on 13800 alongside investment land. Only land can have a capital loss here. The 50% inclusion applies once to the combined net gain. [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) includes net rent on 12600 and taxable gains on 12700. Both affect [OAS repayment](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf#page=2), adjusted income on [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) and tax on [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf). Neither adds working income.

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) Part 1 uses signed taxable income on row 1. Rows 5–7 include 9947 and 9948 through 12600. Row 5 keeps 9936 and the [full-loss bound](rental-2025.md#minimum-tax) for unknown charges. Note 3 adds the positive net taxable gain from rental sales alone on row 6 before flooring. Gross 12599 stays out. Schedule 3 line 19700 and T1 line 12700 enter rows 15 and 21. The adjustments reach 12, 23, 27, 44, 81–82 and 93. Income can change credits on 98–99 and tax in Parts 2–4. A positive Part 5 line 11 stops the estimate.

## When the estimate stops

Stop if Calculation A moves proceeds to the building and there are building selling costs. Line 13 directs the amount straight to Area E, while the ordinary rule subtracts costs. The guide does not explain combining them. If nothing moves, use ordinary costs. Also stop for earlier land gains covered by line 5’s three-year test, land sold separately, multiple sales in one building pool, additions after a building sale or selling costs above the building or equipment price.

The conditions exclude former principal residences, changes of use, flips without a listed exception, businesses, partnerships, trusts, foreign or short-term rentals, uncertain market values or costs, special transfers or elections, reserves, replacement property and restricted losses. A terminal loss can create a rental loss. The existing carryover check still applies.
