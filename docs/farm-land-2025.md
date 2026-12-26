# Farm land sales and line 25400 for 2025

Sources checked December 26, 2026. The forms print E (25), except T1436, which prints T1436 E and 2025.

## Entering a sale

Enter each parcel once under `farmLandSales`. Use your share in Canadian dollars. For example, a farmer who qualifies, has no earlier expenses, losses or deductions and wants the maximum can enter the following.

```json
{
  "farmLandSales": [{
    "yearAcquired": 2001, "proceeds": "151000.00", "adjustedCostBase": "50000.00",
    "outlaysAndExpenses": "1000.00", "use": "farm", "qualified": "yes", "meetsConditions": true
  }],
  "capitalGainsDeduction": { "claimed": null, "history": null, "meetsConditions": true }
}
```

[Schedule 3, pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) puts the price on 10999 and $151,000 less $50,000 and $1,000 on 11000. Other farm parcels share 13599 and 13800 with other real estate and equipment. Combine gains and losses before applying 50% on row 23. Here $50,000 goes to [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) 12700. A full $50,000 deduction reduces taxable income through 25700. The gain still counts in net income for credits, benefits and [OAS repayment](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf).

[Guide T4002, chapter 6](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-9.html) and [RC4060, pages 95–96](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/rc4060/rc4060-25e.pdf) explain who can farm the land, including the custody test just before age 19. For a purchase or agreement before June 18, 1987, check farming in the sale year or at least five years of farming during qualifying ownership. Otherwise check ownership throughout the preceding 24 months and either the two-year use and income tests or 24 months of qualifying family business use. Renting the land out does not decide eligibility. Choose Unsure if different people or years must be combined or the older corporation rule is unclear. Choose No for an estimate without the deduction and check with the CRA.

[Guide T4037](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) covers cost, gifts, inheritances, transfers and the 30-day superficial loss rules. Use the year you became an owner and verify any inherited or transferred cost. BrightTax covers directly owned Canadian capital property sold alone at market value and paid in full. It stops for ownership before 1972 (T1105), non-residence while owning the land, a 1994 election, partner transactions, gifts made, mixed sales, special transfers, reserves, replacement property, expropriation, foreclosure, repossession, deemed sales, restricted farm losses added to cost or unconfirmed losses. These cases need separate cost, gain or reporting checks. Shares, partnership interests, fishing property, qualified gains on slips and 25395 need other form rows.

Use `farm`, `rental` or `other` for the use at sale. Check with the CRA for mixed use. Area F, 9924 shows proceeds on [T2042](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf), [T1175](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf) or [T776](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf). T1175 rounds the total once to whole dollars (page 1 and RC4060 page 68). Check purchase cost separately for 9923. Without other rental entries, the checklist covers 9924 and no T776 is created.

## Choosing the deduction

- [T936](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t936/t936-25e.pdf) compares expenses and income since 1988. It uses 22100, net rent or loss, taxable dividends, interest, T3 box 26, AgriInvest Fund 2 and Chart A. Move any repaid refund interest from line 1 to line 6 when filing. Check page 2 for other property income such as taxable annuity amounts. Additional expenses require review.
- [T657](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t657/t657-25e.pdf) Step 1 excludes taxable T3 gains, then subtracts 25300 above T936 Chart A line 14 and the allowable business investment loss on 21700. Chart A line 20 separately removes the taxable trust gain. Step 2 includes earlier gains, the 1985 loss up to $2,000, earlier business investment losses, Chart 1 column G, current losses, T936 line C and earlier deductions. Chart 2 line 18 covers 2001–2024. [T1436](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1436/t1436-25e.pdf) line 6 doubles these for its own calculation. Earlier claims or T2048 need other adjustments.
- Chart 2025 Part 2 Q takes the least of the annual and cumulative limits and P. Here P is half the qualified gain, capped at $625,000 less earlier deductions. The full 2025 exemption covers $1,250,000 of gains. Leave `claimed` null for the maximum or enter a smaller amount, including zero. Zero lets you skip unconfirmed deduction details.
- Answer No for `history` (null) if you had none of the expenses, losses or deductions in the question. Earlier income and gains alone do not require Yes. With Yes, enter each earlier total separately. A missing investment income or gains total stays blank and contributes zero. This can only lower the estimate of the deduction or leave it unchanged. Complete the totals before filing. Choose Unsure if expenses, losses or deductions are unknown.
- [T1A Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) includes 25400 in B, excluding 25200 and 25500. Positive G with a rental, business, farm or allowable business investment loss needs a carryover calculation. [T2209 note 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) subtracts 25400 when allocating tax. [T1237 Step 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1237/t1237-25e.pdf) prompts a reminder when the lesser of half of 11000 and 12700 less 25300 exceeds 25400. Line 26000 must exceed $53,463. BrightTax leaves out SK428 line 61499.

## Minimum tax

[T691 Part 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) starts with signed 23400 less 23500 and 25700. Rented parcels join net rental gains before the 50% calculation on row 6, affecting 7 and 12–13. Schedule 3 line 19700 and T1 line 12700 enter 15 and 21, affecting 20, 22–23, 27, 33–34, 44 and 81–83. Earlier losses keep their adjustments. Row 87 takes 40% of 25400. Rows 88 and 92 include it before subtraction at 93. Rows 95 and 97, credits at 98–99 and totals 102–103 feed the [remaining parts](minimum-tax-2025.md), T1 lines 40427 and 41700 and [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) lines 61540 and 68. The other new worksheet rows have no separate adjustment.

With $400,000 interest and a $1,250,000 gain, the full deduction leaves $400,000 taxable and $775,000 adjusted. The minimum of $121,355.18 exceeds regular federal tax by $16,689.96. Without the claim, regular tax exceeds minimum tax. The [minimum tax limits](minimum-tax-2025.md#when-the-estimate-stops) still apply.
