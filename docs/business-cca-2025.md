# Business equipment depreciation for 2025

Checked 2026-12-24 against [T2125 E (25), pages 2–6 and 8–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) and [Guide T4002, Chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html).

Use `businessCca: null` to skip capital cost allowance (CCA). For a [sole owner](self-employment-2025.md), enter the fiscal period in days and one row per class. For example, this entry claims the maximum on an opening balance and a purchase.

```json
{
  "businessCca": {
    "days": 365,
    "classes": [
      { "class": "8", "openingUcc": "1200.00", "additions": "900.00", "claim": null }
    ],
    "meetsConditions": true
  }
}
```

## What to enter

- For column 2 use the class balance from **column 19 of the 2024 form**. Subtract any applicable investment tax credits claimed or refunded in 2024 and 2024 credits carried back to earlier years. Enter the adjusted amount. Use zero for a new class.
- For column 3 use the business part from Area B column 5. Remove GST/HST claimed back, rebates, grants and assistance before subtracting personal use once. Use the regular method for a constant business share. Keep purchases out of current expenses. Report additions on the CRA form even if you skip the deduction here.
- Use only equipment bought in 2025 and available for use in the fiscal period. It can be second-hand. Check the CRA’s [accelerated investment incentive restrictions](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/sole-proprietorships-partnerships/report-business-income-expenses/claiming-capital-cost-allowance/accelerated-investment-incentive.html). BrightTax requires an independent purchase at arm’s length, no earlier ownership by you or a non-arm’s length party and no tax-deferred rollover. If unsure, answer no. An unconfirmed claim of zero in every class is omitted.
- Skip vehicle CCA (including Classes 10, 10.1 and 54), buildings, the home workspace itself, leasehold improvements, goodwill, Class 43 and other classes. Keep separate elections apart. Leave out additions bought before 2025 or outside the incentive. Partnerships need another calculation.
- A sale, trade-in, loss, destruction or change of use must be checked even without CCA. Proceeds above the class balance can put earlier deductions back into income as recapture on 8230. A positive balance in an empty class can give a terminal loss on 9270. BrightTax stops for these events.

## How it works

The [T4002 rate chart](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html) gives column 20. T2125 endnotes 6 and 8 use **proposed changes** for reaccelerated investment incentive property (RIIP). BrightTax follows the 2025 form.

| Class | Examples from Chapter 4 | Column 17 factor | Column 20 rate |
| --- | --- | ---: | ---: |
| 8 | Furniture, photocopiers, electronic telephones and ordinary tools costing at least $500 each | 1/2 | 20% |
| 12 | Ordinary tools under $500 each and computer software other than systems software. Excludes computer hardware and electronic communication devices | 0 | 100% |
| 50 | General-purpose computers, their systems software and ancillary data processing equipment. New network infrastructure belongs in Class 46 | 9/11 | 55% |

Area B 9925 totals the entered additions. Column 7 adds 2 and 3. There are no dispositions, pre-2025 additions or immediate expensing (endnote 1). Columns 10 and 12 equal 3, column 13 equals 7, and 14, 16 and 18 are zero. Round column 12 times the factor to cents at 17. Add 13 and 17 for 19.

Multiply 19 by the rate and days divided by 365. Round once to cents and cap at 7. Count the entire fiscal period, shorter only if the business started or stopped in 2025. For column 21 choose the maximum with `null` or enter any amount from zero to that limit. Keep **2025 column 22** (7 less 21) for next year. The example gives $510.00 of CCA and $1,590.00 left.

Area A amount ii totals column 21. Line 9936 takes that total to 9368, 9369 and 5D before the home expense limit at 7N. A loss is allowed. If the existing [T1A Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) check stops the estimate, a smaller claim may avoid the loss.

## Minimum tax

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) Part 1 rows 2–4 cover certified film acquired before March 1996. Rows 5–7 concern rental and leasing property on 12600. Neither adds back ordinary equipment CCA. Lines 9925, ii and 9936 have no direct T691 row.

Line 9946 changes [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) 13500, 13700 or 13900 and row 27. Signed taxable income enters T691 row 1 through 23400 less 23500 and 25700. [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) deductions 22200 and 22215 enter rows 57–58, then 63, 78 and 80. Child care on 21400 can change row 52. CPP credits 30800 and 31000 affect 33800 at row 98. Donations reach row 99 through 34900. Part 2 uses 40400 and 35000. Provincial lines, 42100 and 44800 have no separate adjustment. One cent due on Part 5 line 11 stops the estimate.
