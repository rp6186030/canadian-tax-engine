# Business vehicle depreciation and leases for 2025

Checked 2026-12-24 against [T2125 E (25), pages 2–3 and 5–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf), [T4002 automobile limits and definitions](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-2.html), [Chapter 3, line 9281](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-5.html), [Chapter 4, Area A and special situations](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) and [Saskatchewan PST](https://www.saskatchewan.ca/business/taxes-licensing-and-reporting/provincial-taxes-policies-and-bulletins/provincial-sales-tax).

Within [businessVehicle](business-vehicle-2025.md), set `cca` and `lease` to `null` when unused. Older entries without either key still work. Choose at most one. Keep receipts and business and total kilometres for this vehicle. Include job trips in total kilometres only. Leave CCA and leasing off any T777 job claim here. Answer no to the vehicle confirmation if unsure. You can omit either deduction and keep separate running costs.

## One owned vehicle

```json
{
  "cca": { "class": "10.1", "passenger": true, "openingUcc": "0.00", "cost": "55500.00", "costBeforeTax": "50000.00", "days": 365, "claim": null },
  "lease": null
}
```

- Check the T4002 vehicle table for the purchase year. Most cars are passenger vehicles. Small pickups and vans with up to three seats including the driver fall outside this group when used more than 50% to carry goods or equipment for income. For pickups, vans and SUVs check the 90% transport test and special work-site exceptions too.
- For ordinary 2025 purchases, enter both prices, including actual taxes in `cost`. Class 10 covers non-passenger vehicles and passenger cars up to $38,000 before tax. Above that, each passenger car goes separately in Class 10.1. Its limit with 5% GST and 6% PST is $42,180. Class 54 covers qualifying electric, hydrogen and plug-in hybrid vehicles (at least 7 kWh) that would otherwise be in 10 or 10.1. Only passenger vehicles have the $61,000 limit, $67,710 with both taxes.
- T4002 gives no clear private-sale example for a limit with only one tax. For an over-limit purchase confirm both taxes applied to the full price or omit that claim. The engine also checks that the entered taxes cover at least the taxes on the limit. Skip the vehicle claim for government-assisted purchases, purchases from relatives, prior ownership or transfers outside the [incentive conditions](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/sole-proprietorships-partnerships/report-business-income-expenses/claiming-capital-cost-allowance/accelerated-investment-incentive.html). Taxis, daily rentals and freight trucks rated above 11,788 kg need other classes.
- For older vehicles, enter zero for both costs. Use the whole-vehicle class and balance from **2024 Area A column 19**, less 2024 investment credits claimed, refunded or carried back and any 2024 purchase GST/HST credit for passenger use below 90% business. For 2025 credits below that threshold, adjust the 2026 opening balance instead. At 90% or more, or for a non-passenger vehicle, a purchase credit reduces cost immediately. Omit that purchase claim here because there is no credit field.
- Sales, trades, losses and switches to or from business use stop the estimate. Ordinary changes in kilometres are fine. T4002’s administrative method puts the whole allowable cost in Area B columns 3 and 5, zero in 4, then the whole amount in Area A column 3. The same worksheet totals equipment and vehicles at 9925 and ii.

Follow the proposed rules in notes 6 and 8 for eligible vehicles bought and ready to use in 2025. Column 17 is half of column 12 for 10 and 10.1, or 7/3 for 54. Round to cents, add to column 13 and apply 30% times fiscal days divided by 365. Round once at column 21 and limit to column 7. Count all days of the business year, including the first and last. Use the same days as equipment. Choose the maximum with `null` or enter a lower amount, including zero. Keep column 22 (7 less 21) for next year. Only at 9936 replace the vehicle claim with its business share, rounded once by kilometres. The full-year example gives $18,981 before personal use.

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
