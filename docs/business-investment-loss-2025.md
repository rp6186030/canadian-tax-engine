# Business investment losses for 2025

Issue #208. Checked 2026-12-25. [Form T1436](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1436/t1436-25e.pdf) prints 2025 at the top right and “T1436 E” at the foot. The other forms below print (25).

## What to enter

Leave `businessInvestmentLoss` out or use `null` for none. A zero gross loss leaves the return unchanged. For example, someone with $2,500 of qualifying losses from sales could enter

```json
{ "businessInvestmentLoss": {
  "grossLoss": "2500.00", "priorDeductions": "800.00", "priorReductions": "300.00",
  "meetsConditions": true, "election": false
} }
```

- Follow [T4037, Definitions and chapter 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) for the 90% asset test and the 12 months before disposal. Confirm every loss. Actual disposals require arm’s length dealings. An election treats qualifying bad debts or shares as disposed of for zero at year-end. [CRA Folio S4-F8-C1](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-4-businesses/series-4-businesses-folio-8-losses/income-tax-folio-s4-f8-c1-business-investment-losses.html) covers denied losses, corporation tests and exceptions (1.2, 1.11–1.21), uncollectible balances and guarantees (1.33–1.46) and special share reductions (1.49–1.58). Unconfirmed eligibility or adjustments outside T1436 stop the estimate.
- Enter qualifying losses as a positive total on row 16. For each, subtract adjusted cost base and selling expenses from proceeds. Enter each transaction once. Use row 7 **after** applying the factors on rows 1–6 and row 14 from earlier Schedule 3 reductions. Enter zero for both if you never claimed a capital gains deduction. Row 14 cannot exceed row 7.
- Keep the worksheet. Attach the eight details listed on page 2 for each loss. If any loss uses subsection 50(1), attach the signed election letter too. For a worthless share under the inactive insolvent company rule, check for business restarting within 24 months after year-end (folio 1.29–1.32).

## Where the loss goes

[T1 page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) gets $2,500 on 21699. Row 15 is $800 less $300. Row 17 takes the lesser of that $500 and $2,500. [Schedule 3 page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) subtracts $500 on 17800 before the 50% inclusion rate on row 23. Only a positive 19900 reaches 12700 and limits 25300. A net capital loss stays on Schedule 3. T1436 row 18 leaves $2,000. Row 19 applies 50%, so row 20 sends $1,000 to 21700. This reduces capital gains deduction room for 2025 and later years. Claims on 25395 and 25400 remain unsupported.

[Form T1A Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) includes 21700 in B. With a positive allowable loss, G is positive when 23400 less 23500, 24400, 24900, 25000 and 25300 is negative. BrightTax stops there. Lines 25200 and 25500 are outside B and E.

[Form T778 page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) compares net incomes before 21400 and 23500, including 21700 only once. The loss affects adjusted net income for benefits, [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) and the [medical supplement](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) on page 9. Earned income, working income and [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) pensionable earnings stay unchanged. Taxable income feeds federal and [Saskatchewan tax](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf).

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) names neither 21699 nor 21700. The deduction reaches signed row 1 through 23400 with no add-back. Schedule 3 line 19700 and T1 line 12700 feed rows 15 and 21, changing rows 20–23 and potentially the Part 4 row 3 ceiling. Credits reach rows 98–99 and Part 2, where regular tax also changes. Even one cent due on Part 5 row 11 stops the estimate.
