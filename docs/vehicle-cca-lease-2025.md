# Business vehicle depreciation and leases for 2025

Checked 2026-12-24 against [T2125 E (25), pages 2–3 and 5–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf), [T4002 automobile limits and definitions](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-2.html), [Chapter 3, line 9281](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-5.html), [Chapter 4, Area A and special situations](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) and [Saskatchewan PST](https://www.saskatchewan.ca/business/taxes-licensing-and-reporting/provincial-taxes-policies-and-bulletins/provincial-sales-tax).

Within [businessVehicle](business-vehicle-2025.md), set `cca` and `lease` to `null` when unused. Older entries without either key still work. Choose at most one. Keep receipts and business and total kilometres for this vehicle. Include job trips in total kilometres only. Leave CCA and leasing off any T777 job claim here. Answer no to the vehicle confirmation if unsure. You can omit either deduction and keep separate running costs.

## One owned vehicle

```json
{
  "cca": { "class": "10.1", "passenger": true, "openingUcc": "0.00", "cost": "58850.00", "costBeforeTax": "55000.00", "days": 365, "claim": null },
  "lease": null
}
```

- Check the T4002 vehicle table for the purchase year. Most cars are passenger vehicles. Small pickups and vans with up to three seats including the driver fall outside this group when used more than 50% to carry goods or equipment for income. For pickups, vans and SUVs check the 90% transport test and special work-site exceptions too.
- For ordinary 2025 purchases, enter the price before tax and before any trade-in in `costBeforeTax`. Add the actual sales taxes paid to that price for `cost`, then apply the credit rule below. Class 10 covers ordinary non-passenger vehicles at any price and passenger cars up to $38,000 before tax. Above that, each passenger car goes separately in Class 10.1. Its limit with 5% GST and 6% PST is $42,180. Class 54 covers qualifying electric, hydrogen and plug-in hybrid vehicles (at least 7 kWh) that would otherwise be in 10 or 10.1. Only passenger vehicles have the $61,000 limit, $67,710 with both taxes.
- A qualifying personal trade-in can lower both sales taxes. In the example, a $20,000 trade-in leaves $35,000 subject to GST and PST. Add $3,850 to the full $55,000 price to get $58,850. The Class 10.1 limit stays $42,180. See [CRA RC4022, Trade-ins, when the customer does not have to charge tax](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4022/general-information-gst-hst-registrants.html) and [Saskatchewan PST-18, February 2025, pages 1–3](https://sets.saskatchewan.ca/rptp/wcm/connect/708ed0ca-6d1d-4f88-bf74-e322b24f77fc/PST.018+Commercial+Vehicle+Sales+and+Leases.pdf?MOD=AJPERES&CACHEID=ROOTWORKSPACE-708ed0ca-6d1d-4f88-bf74-e322b24f77fc-plC.E6O), checked 2026-12-24.
- For an over-limit purchase, confirm both taxes applied or leave out the claim. T4002 does not clearly address just one tax on an over-limit sale. BrightTax stops if the two prices are equal because that shows no sales tax. It cannot tell from the difference alone which taxes applied.
- Skip the vehicle claim for a purchase rebate, government incentive, election out of Class 54 or a purchase outside the [BrightTax seller, earlier ownership and rollover limits](business-cca-2025.md#purchases-and-previous-owners). Taxis, daily rentals and freight trucks rated above 11,788 kg need other classes.
- For a passenger vehicle used less than 90% for business, keep the 2025 purchase GST/HST credit in the cost and subtract it from the opening balance for 2026. At 90% or more, or for a non-passenger vehicle, subtract any purchase credit from `cost` now. If the price exceeds a passenger limit and the credit would apply now, omit that claim. T4002 does not clearly specify the order of the cap and credit.
- For older vehicles, enter zero for both costs. Use the whole-vehicle class and balance from **2024 Area A column 19**, less 2024 investment credits claimed, refunded or carried back and any 2024 purchase GST/HST credit for a passenger vehicle used less than 90% for business. If there is no balance on the form, leave out the claim.
- If you started using a personal car for business, leave out its CCA. You can still enter running costs unless its value then exceeded what you paid, which may mean a capital gain. Selling, trading in or giving away a business vehicle, receiving proceeds or switching to personal use still stops the estimate. For a loss with no proceeds, stop only if the class is empty with a balance left. Ordinary changes in kilometres are fine.

T4002’s administrative method puts the whole allowable cost in Area B columns 3 and 5, zero in 4, then the whole amount in Area A column 3. The same worksheet totals equipment and vehicles at 9925 and ii.

Follow the proposed rules in notes 6 and 8 for eligible vehicles bought and ready to use in 2025. Column 17 is half of column 12 for 10 and 10.1, or 7/3 for 54. Round to cents, add to column 13 and apply 30% times fiscal days divided by 365. Round once at column 21 and limit to column 7. Count all days of the business year, including the first and last. Use the same days as equipment. Choose the maximum with `null` or enter a lower amount, including zero. Keep column 22 (7 less 21) for next year. Only at 9936 replace the vehicle claim with its business share, rounded once by kilometres. The full-year example gives $18,981 before personal use.

Checked 2026-12-26 against [T4002 pp. 9–10, 77, 80, 85–86 and 91](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4002/t4002-25e.pdf#page=91).

- For a non-arm’s-length passenger car purchase at $20,000 market value, with $12,000 of seller UCC, the cost limit is the least of $20,000, $38,000 plus applicable taxes and $12,000. Using $20,000 for a Class 10 enhanced claim would give $9,000 at full business use for a full year. The cost limit alone rules out that calculation.
- An independent dealer sells a used electric car for $30,000. An earlier owner who did not deal at arm’s length with the buyer claimed depreciation on it. The used vehicle fails the Class 54 test. At full use, the enhanced calculation would otherwise give $30,000 × (1 + 7/3) × 30% = $30,000. Check the class before filing.
- For an employee, [T4044 pp. 29–31](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4044/t4044-25e.pdf#page=29) and [T777 pp. 4–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t777/t777-25e.pdf#page=4) have a separate CCA calculation outside this estimate. A $20,000 vehicle purchase adds $0 to employment running costs.

## One passenger vehicle lease

```json
{
  "cca": null,
  "lease": { "charges": "7200.00", "deductedBefore": "0.00", "daysLeased": 365, "listPrice": "41000.00", "year": 2025 }
}
```

Chart C includes electric passenger cars. Enter current charges including taxes and bundled costs once at 20, prior deductions at 21, cumulative days at 22 and the manufacturer’s list price at 23. Leave out loan interest and CCA. Omit this claim for GST/HST recovered on the lease, a repayment due to you or imputed interest (any refundable deposit and total deposits over $1,000).

| Lease signed | 24 price floor | 25 monthly limit | 27 capital limit |
| --- | ---: | ---: | ---: |
| 2025 | $44,706 | $1,100 | $38,000 |
| 2024 | $43,529 | $1,050 | $37,000 |
| 2023 | $42,353 | $950 | $36,000 |
| 2022 | $40,000 | $900 | $34,000 |
| Earlier | $35,294 | $800 | $30,000 |

Add GST and PST to the table amounts. Round each printed row to cents. Row 24 takes 85% of the higher of the list price and the floor. Row 25 multiplies the monthly limit by days leased and divides by 30. Row 26 subtracts earlier deductions from row 25. Row 27 multiplies the capital limit by current charges and divides by row 24. Row 28 takes the lesser of rows 26 and 27. The example gives $7,199.98. For a 2024 lease with the same figures, 24 is $41,069.61 against $41,070 in the numerator, so 28 can be $7,200.07. The form gives no further cap. Chart A includes row 8 before the kilometre split at row 13 and sends row 16 to 9281.

## Minimum tax

[Form T691 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) has no separate row for either expense. Part 1 rows 5–7 cover property generating rent or lease income on 12600. The driver earns business income and pays costs on T2125. Row 41 and note 9 concern earlier losses on 25200. Neither applies to these expenses.

Lines 9281 and 9936 reach 9368, 9369, 5D, the home limit at 7N and 9946. T1 13500, 13700 or 13900 reaches row 27 and signed T691 row 1 through 23400 less 23500 and 25700. Child care 21400 and CPP 22200/22215 reach rows 52, 57–58, 63, 78 and 80. CPP credits 30800/31000 affect 33800 at row 98, donations 34900 affect row 99, and 40400 and 35000 enter Part 2. Changes to 40500 reach Parts 3–5. Provincial tax and CPP payable have no separate adjustment. Tests for both expenses stop at one cent due on Part 5 line 11.
