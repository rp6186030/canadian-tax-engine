# Farming income for 2025

Checked 2026-12-25 against [T2042 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) and the CRA sources below. Use `farming: null` for no farm. Enter one Saskatchewan farm with one owner and a December 31 year-end. Corporations, partnerships, joint ventures, fishing and additional businesses need separate calculations.

Ask about **AgriStability and AgriInvest first**. Use [T1163 and T1175](agri-programs-2025.md) for a 2025 participant who produces an allowable commodity. If unsure, check with the program office before continuing. An old account, a withdrawal or crop insurance alone does not change the form. Enter taxable Fund 2 withdrawals separately, even without a farm.

## What to enter

```json
{
  "farming": {
    "agriPrograms": false, "method": "cash",
    "income": { "9371": "5000.00" }, "expenses": { "9811": "500.00" },
    "inventory": null, "homeOffice": null, "meetsConditions": true
  }
}
```

Use [T4002 Chapter 1](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-3.html) for timing. With `accrual`, enter amounts adjusted for inventory after calculating cost of goods sold. With `cash`, check prepaid expenses and post-dated cheques. Method changes need separate adjustments.

- [Chapter 2](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-4.html) gives the receipt codes. Use 9370, 9420 and 9470 only for items without their own line. Put pulses on 9420 and greenhouse vegetables on 9425.
- Use the full grain ticket before costs and deduct eligible costs separately (Chapter 3, 9790). With accrual accounting include grain sold in 2025 even if paid later. With cash accounting include ordinary cash tickets on receipt. Exchanging a storage ticket for a cash ticket counts as delivery for sale.
- T4002 says “If you received a deferred cash purchase ticket, you may be able to defer the income until the following tax year.” [IT-184R, paragraphs 1–5 and 10](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/it184r/archived-deferred-cash-purchase-tickets-issued-grain.html), the archived bulletin cited at 9370–9378, limits the ticket deferral to the cash method. For wheat, oats, barley, rye, flaxseed or rapeseed (canola) grown in a designated area such as Saskatchewan, check that a licensed primary or process elevator owes payment without interest after the delivery year. Include qualifying 2024 deliveries in 2025 and 2025 deliveries in 2026. Check other cases with the CRA.
- Report taxable support even without an AGR-1. Use 9541 for dairy subsidies, 9542 for government crop insurance and 9540 for other programs including disaster aid and livestock destruction payments. Deferring livestock sales or compensation needs a separate calculation. Use 9470 for beekeeping and 9604 for qualifying private insurance.
- Put incidental custom work and machinery rentals on 9601 before GST/HST. Enter [T4A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf) box 048 as issued. Ignore box 030 only if you included all of it on 9605 as farm patronage dividends. Enter withholding in 022.
- With the cash method, include all fees received in 2025. With accrual, include all fees earned in 2025, even if unpaid. Leave out fees reported earlier. Enter the part of all boxes 048 already reported in `farming.t4aReportedEarlier`. Omitted, `null` and zero mean none. BrightTax checks that the earlier amount fits those slips and the rest fits 9601. It adds nothing to income. See [the letter to the CRA and late slips](self-employment-2025.md#fees-reported-in-an-earlier-year) and [Guide T4002, pages 13–14](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4002/t4002-25e.pdf#page=13), checked 2026-12-25.
- Leave this amount blank for T1163. An accrual farm confirms the reporting year instead. Total A can include both custom feeding and changes in stock, so it cannot reliably show whether the fees fit. See [Guide RC4060, pages 10, 25, 29 and 37](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/rc4060/rc4060-25e.pdf#page=10), checked 2026-12-25.
- [Chapter 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-5.html) covers expenses. A tenant paying rent with crops can include market value in both income and 9811 or omit both. A landlord reports rent separately. Use 9760 and 9764 for machinery and Chart A to 9819 for one road vehicle. Exclude commuting from an off-farm home. A tool under $500 can go on 9820 or in Class 12 once.

## Inventory and profit

Deduct last year’s cash adjustments from 9942 and 9941 on 9937 and 9938 respectively. Subtract 9898 (4B plus 9936) from 4A to get **9899**. Chapter 3’s Chart 4 example says 9969 in error. The rule and the form both say 9899.

Enter `inventory` for an optional adjustment or a cash loss on 9899, even with zero stock.

- For `purchasedValue`, include paid stock still held from any year, including animals, feed and supplies. Use the lower of cost and market per item or group. For horses and designated cattle, use the special rules below. Line 9942 takes the lesser of the loss and purchased value.
- Enter `fairMarketValue` for all stock held, including crops you grew. Line 9941 takes `optional` up to that value less 9942, with a zero limit if 9942 equals or exceeds market value. Reverse both adjustments next year.

These rules apply to all horses. They also apply to cattle registered under the Animal Pedigree Act if you chose this treatment on your return. If you did not deal at arm’s length with the seller, use the seller’s purchase year and price. Otherwise use your own. Cash cost is allowed even above market. For animals bought in 2025, the charts allow values from 70% to 100% of cash cost. Earlier years use a different calculation. See [T4002 pp. 62–63](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4002/t4002-25e.pdf#page=62) and [RC4060 pp. 57–58](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/rc4060/rc4060-25e.pdf#page=57), checked 2026-12-26.

For example, you paid $10,000 for a horse still held at year-end. The seller did not deal at arm’s length with you and paid $6,000 in 2025. With a $12,000 loss before adjustments, no other stock and no optional adjustment, choosing full cash cost gives $6,000 on 9942 and a $6,000 loss. Using your $10,000 payment would leave only a $2,000 loss.

Add 9941 and 9942 to 9899 for 4C. For a sole owner 5C equals 4C. Limit home expenses to positive income on 7P, carry the excess on 7O and deduct 9945 to get 9946. Keep the actual result on 9946. Transfer 9659 and the profit or [deductible loss](farm-loss-2025.md) to [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) 14099 and 14100. Only net income enters row 27.

## Shared calculations

Reuse the T2125 `homeOffice`, `businessVehicle` and `businessCca` keys. Pass `T2042` to the vehicle and equipment questions. [Rates and limits](../data/2025/federal.json) come from the same sources checked 2026-12-24.

- [Equipment](business-cca-2025.md) and [vehicle CCA](vehicle-cca-lease-2025.md) use Area A and page 9 note 8. Column 20 rates and column 17 factors are 20% and 1/2 for Class 8, 100% and 0 for 12, 55% and 9/11 for 50, 30% and 1/2 for 10 and 10.1, and 30% and 7/3 for 54. Prorate by days over 365. Use [farm depreciation](farm-cca-2025.md) for tractors, combines, Class 6 farm buildings, fences, dugouts and equipment classes with sales. Class 6 includes wood or galvanized steel grain bins. Silos are Class 8. Never enter a class twice. Leave out quota. Building sales need a separate calculation.
- [Chart B](business-vehicle-2025.md) limits passenger interest to $350 for purchases after 2023 or $300 for 2001–2023 times days over 30. [Chart C and passenger limits by year](vehicle-cca-lease-2025.md#one-passenger-vehicle-lease) use 85%, days over 30, 5% GST and 6% PST. For a 2025 lease use a $44,706 price floor, $1,100 monthly limit and $38,000 capital limit. Class 54 passenger vehicles have a $61,000 cap.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) Parts 4 and 5 use the [existing CPP rules](self-employment-2025.md#cpp-and-other-forms). Profit also enters [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) row 3, [T778](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf), [45200](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) and [T929 row 4](disability-supports-2025.md) from #184, which uses T929 E (24). T929 row 5 uses net income before the supports deduction. The [northern residency limit](northern-residents-2025.md) uses 20% of the filed 23600 after that deduction. [Schedule 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf) uses the notice limit. [T1-M](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1-m/t1-m-25e.pdf) row 28 covers employee moves only.

Check for missed savings on [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) 61499 and T1 47556. Neither credit is calculated. Chapter 2 under 9600 identifies 2024–25 as the final fuel charge year. A credit claimed on T2043 is taxable in the same year. Line 9951 is for partnerships.

## Minimum tax

[T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) Part 1 row 8 note 4 names 14100 for tax shelter partnership losses. Rows 8 and 11 are zero here. Gross income, 9819 and 9936 have no separate adjustment. Profit or a deductible loss reaches signed row 1 through 23400 less 23500 and 25700. A northern deduction on 25500 also enters row 62. The prior loss checks on 25200 remain in rows 41 and 48–50.

Deductions 21400, 21500, 21900, 22200 and 22215 feed rows 52 and 55–58, then 63, 78 and 80. Credits on 33800 and 34900 reach 98 and 99. Part 2 uses 40400 and 35000. Changes to 40500 reach Parts 3–5. The farm test holds row 98 at $1,172.94. Row 97 at $1,172.95 leaves one cent due on Part 5 line 11 and stops the estimate.
