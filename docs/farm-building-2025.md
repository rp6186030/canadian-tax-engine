# Farm buildings sold with land in 2025

Checked 2026-12-26. The eight forms linked below print E (25). Use one sole-owner farm, one `farmLandSales` row per parcel and one `farmCca.classes` row per class. Keep the existing [land and deduction entries](farm-land-2025.md). For each building add a disposition like this one.

```json
{
  "landSale": 1, "yearAcquired": 2002, "qualified": "yes",
  "capitalCost": "100000.00", "proceeds": "80000.00", "sellingExpenses": "1000.00"
}
```

Only when Calculation A moves some of the land price, confirm that the linked parcel contains only necessary land. Split the price, tax cost and selling costs reasonably between that parcel and any excess land. Paragraph 1.90 also calls for market value in the class share for connected purchases. Confirm special costs before entering them.

## What the farmer sees

This full-year farm sold its only building with its only parcel. There were no additions. The price covers the lower of cost and undepreciated capital cost (UCC).

1. Enter the land once under farm land sales. Enter each building separately under farm depreciation. Split the full price and the selling costs between the land and each building. Use their market values at sale for shared amounts. Keep the records you used. If unsure, check with the CRA before answering.
2. The usual [land fields](../engine/input/sections/farmLandQuestions.ts) for year, price, adjusted cost base, selling costs, use and qualification. Choose Farm. Preselect parcel 1. If you sell a quarter with a shop and need only the yard to use it, link just the yard and enter the rest separately (see [Folio S3-F4-C1, paragraph 1.93](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html), checked 2026-12-26). In the land confirmation, replace the land-alone statement with “I entered only the land price and land costs here. I entered every building sold with it under farm depreciation. The sale included no home, quota, fences, dugouts, dikes, lagoons, silos, movable bins or other property. No part was my principal residence.” Show the loss check only for a loss after any adjustment.
3. Farm days, class, opening UCC, additions and claim as on the [farm worksheet](farm-cca-2025.md). Leave land out of the opening balance even if you never claimed depreciation. Class 1 covers most buildings bought after 1987 unless another class applies. For Class 3, check the dates and improvement limits in Guide T4002. Wood or galvanized steel grain storage buildings are Class 6. Other grain storage buildings are Class 1. If unsure whether a bin counts as a building or real estate, answer no and check with the CRA.
4. In what year did you acquire this building? If you built it and are unsure which year to use, check with the CRA.
5. What was the building’s capital cost before depreciation? Include its share of buying costs and improvements. Leave out land and your own labour.
6. What was your share of the full building price before selling costs or mortgage payments? Leave out sales taxes charged to the buyer.
7. What did you spend to sell this building? Include its share of commissions and legal fees and any repairs made only to sell it. Count each cost once. Enter zero if none.
8. Did you still own anything in this class at year-end? Count fully depreciated items, including fences in Class 6. If unsure, check your records before answering.
9. Does this building qualify as farm property for the capital gains deduction? Check it separately from the land. Choose Yes if it meets the test, No if you know it does not, or Unsure if you need to check. The same “Who counts” and use tests follow for each asset.
10. Before confirming the sale, ask “Did you inherit any of this land or these buildings, receive any of it as a gift, or get any of it from a relative or connected business? Answer yes if unsure.” If yes, ask “Did you inherit any of these buildings in 2025 and sell it in 2025 with nothing left in its class?”
11. One [farm confirmation](../tests/engine/farm-building-questions.test.ts) covering class, year, opening balance, investment credit, empty class, ownership, use, price split, payment and transfers. Choose a deduction, including zero, for any net qualified gain.

Ask which parcel only for multiple sales. Keep the land and building cost checks visible until the first answer is No. Yes to the follow-up adds the inheritance check. A 2025 inheritance sold that year in a closed class requires confirmed additions, equal cost and starting UCC, and no deferral. These options change wording only. Show equipment and program questions only where applicable.

## Which price to use

[T4002 Chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) and [RC4060 pp.84–85](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/rc4060/rc4060-25e.pdf#page=85) use Calculation A only if the gross building price is below both capital cost and the building’s share of UCC. Allocate opening UCC plus additions by capital cost immediately before sale, rounding once to cents. For a continuing class below cost with positive UCC, enter `classCapitalCost` for all property then in the class. An empty class uses the sum of sold costs. Earlier disposals can leave UCC above cost.

- Only for Calculation A, confirm no line 5 gains in the previous three years. Shift the lesser of the gross land gain and the building shortfall to the lower threshold. Otherwise leave the worksheet blank.
- T4002 Chapter 4, Area A column 5, says “When completing the tables in Areas D and E, enter in column 3 of the table the lesser of:
  - your proceeds of disposition minus any related expenses
  - the capital cost of the property”
- T4002 line 13 says “enter the amount from line 13 in column 3 of Area E and include it in column 5 of Area A”. [T4037, definition of UCC](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) specifies “the proceeds of disposition of the property (either actual or deemed) minus the outlays and expenses incurred to sell it”. Line 13 identifies the destination. T4037 gives the net amount. For example, shift $5,000 from land to an $80,000 building. Show $85,000 on Schedule 3. Deduct $1,000 of selling costs once for Area E and cap the $84,000 at capital cost. The separate rental stop remains.
- Several buildings may share land until a price moves. Stop then because neither guide divides one gain among buildings. Also stop for fees above adjusted proceeds or uncertain earlier gains. Ask about the order of additions and the timing of multiple sales only if a building price is below both cost and the whole opening balance plus additions. This does not change when to ask for class cost.

## Forms and limits

- [T2042 pp.2–3, 5–6, 8–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) and [T1175 pp.1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf) put additions on 9927, capped proceeds on 9928 and land once on 9924. Column 7 below zero gives recapture, above zero in an empty class gives terminal loss. Both leave 21–22 zero. Otherwise use the [ordinary rates](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html) of 4%, 5% and 10% for Classes 1, 3 and 6. See RC4060 pp.65, 73–74, 107–108 and [farm CCA](farm-cca-2025.md) for days/365, the proposed 50% RIIP increase on net additions, the 50% half-year rule applied to zero for these purchases, the column 7 ceiling and 9936.
- T2042 lines 9600 and 9790 or [T1163 pp.3–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1163/t1163-25e.pdf) lines 9575 and 9896 feed farm results, outside commodity income. T1163 p.3, T1175 note 3 and RC4060 p.35 agree on 9575 despite p.69 saying 9600. Round each capped sale and combined land proceeds to whole dollars on T1175. Keep cents for Calculation A and Schedule 3. Additional farms on [T1164](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1164/t1164-25e.pdf) remain outside scope. Inventory and [farm loss rules](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html) still apply before T1 line 14100. Keep unused restricted losses for review.
- [Schedule 3 pp.3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) uses gross prices less basis and fees. Keep land losses and floor each building gain at zero. [T4002 Chapter 6](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-9.html) and RC4060 pp.94–96 apply separately to land and buildings. Qualified amounts go to 10999/11000, others to 13599/13800. Print zero for a present group and leave absent groups blank. Half the net gain reaches 12700. [T936 pp.1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t936/t936-25e.pdf) Chart A separates other gains. [T657 pp.3–5, 25–27](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t657/t657-25e.pdf) limits 25400 to eligible taxable gains, annual and cumulative limits and $625,000 less prior claims. Only positive amounts print on 12700 and 25400.
- Stop for unknown cost or eligibility, pre-1972 ownership, personal or changed use, a home, quota, unpaid price, special transfers, replacement property, reserves or restricted losses. These need separate gain or deferral checks. Split classes, extra allowances, Class 8 structures, movable bins, fences, dugouts, dikes and lagoons need separate classification or allocation. Classes 1 and 3 require a sale.

## Minimum tax

[Form T691 pp.1–10](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) uses signed 23400 less 23500 and 25700 at row 1, including 14100, 12700 and the deduction on 25400. No farm adjustment goes on rental rows 5–7 or shelter rows 8 and 11. Gross 14099, CPP payable 42100 and the workers benefit 45300 have no direct row.

- Part 1 uses Schedule 3 line 19700 at 15 and 12700 at 21. Follow 12–13, 19–23, 27, 33–34, 41–44 and 48–50 for gains and prior losses. Changes to 21400, 21500, 21900, CPP 22200 and 22215, and 25500 flow through 52–58, 62–63, 78 and 80–83. Row 87 takes 40% of 25400 before 88 and 92–95. Credits including CPP in 33800 and donations on 34900 affect 97–99 and 102–103.
- [The remaining parts](minimum-tax-2025.md) use 40400, 35000 and 40427 in Part 2 and 40500 in Parts 3–5, including Part 4 line 3. Positive Part 5 line 11 gives a full result through Part 6 line 14 to 41700, Part 7 line 14 and Part 8, and SK428 lines 61540, 68 and 70 where applicable. The existing negative Part 2 line 7 stop when minimum tax is due remains.
