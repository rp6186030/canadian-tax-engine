# Non-capital losses of other years for 2025

Issue #164. Checked 2026-12-24 against the 2025 CRA pages and forms marked (25).

## Your choice on line 25200

Omit `nonCapitalLosses` or use `null` for no entry. A zero claim leaves the line blank even if you answer no or are unsure. For example, to use $300 of a $500 balance, enter

```json
{ "nonCapitalLosses": { "available": "500.00", "claimed": "300.00", "meetsConditions": true } }
```

- Use your own [CRA balance for line 25200](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25200-non-capital-losses-other-years.html) after claims, carrybacks and expiry. Include eligible employment, property, business and unrestricted farm losses. Keep records by year. Use the oldest losses of each type first. You choose the amount up to your balance.
- [T4002 chapter 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html) and the line 25200 page give a general carryforward of up to 20 years for losses from tax years ending after 2005. The same page also mentions the last 7 years and 10 for farming or fishing. As agreed in #164, BrightTax uses the CRA balance and does not calculate expiry from either period. Check with the CRA if a loss is close to expiring.
- Use [net capital losses](other-year-losses-2025.md) only against taxable capital gains. The losses covered here can reduce any type of income. Neither type has to be claimed first. See [IT-232R3 paragraph 23](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/it232r3/archived-losses-their-deductibility-loss-year-other-years.html) for ordering only. Its historical periods are obsolete.

## When a claim stops the estimate

T4002 puts prior unrestricted and restricted farm losses and fishing losses on 25200. Restricted losses require net farm income. The guide describes prior fishing losses against net fishing income. BrightTax covers neither income and leaves these two claims out. Limited partnership losses belong on 25100. An [allowable business investment loss](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-21699-21700-business-investment-loss.html) can arise on shares or debt of a small business corporation. Its unused portion can become a net capital loss under a different timetable, so BrightTax excludes it.

For a positive claim, confirm the conditions for the losses being used. [T691 page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) row 41 and note (9) require the rules for each loss year. BrightTax cannot adjust earlier capital cost allowance or carrying charges on multiple-unit residential buildings, rental or leasing property, certified feature films or certified productions. Resource expenditures and depletion allowances also require separate review.

## Where the claim goes

Only [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) page 5 and T691 page 3 name 25200 in the saved forms. T1 row 62 enters 25700. Row 69 floors 23600 less 25700 at zero. The form gives no additional income ceiling. The checklist flags excess claims, unused room and expiry. It compares T1 41700 and [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) row 82 with and without one claim at a time before suggesting a claim saves no income tax.

- Taxable income drives both tax tables, [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf) row 17, [Schedule 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf) row 11 and [SK(S11)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.pdf) row 2. The donation limit, [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) OAS recovery and age amount, [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) CPP and the partner’s income on [Schedule 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s2/5000-s2-25e.pdf) and [SK(S2)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s2/5008-s2-25e.pdf) stay unchanged.
- [T1A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) Part 2 includes 25000 and 25300 in B. Neither B nor E includes 25200. A claim on 25200 cannot create a new 2025 loss. The [existing carryover check](other-year-losses-2025.md) still stops a rental or business loss when L is positive. BrightTax does not prepare T1A.
- [T2209](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) note (3) subtracts 25300 and omits 25200. [T2036](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf) uses the same denominator. Both tax amounts can change.
- T691 Part 1 starts with signed 23400 less 23500 and 25700. Row 41 is zero for covered claims and enters 43, 44 and 81. Row 48 copies 25200, row 49 copies 41 and row 50 takes the difference. Row 53 adds 47, 50, 51 and 52. Rows 54, 63 and 78 carry it to the single 50% calculation at row 80. Rows 82–103 use the revised income and credits including 33800 and 34900. Parts 2–4 use the revised 40400, 35000 and 40500. A positive Part 5 row 11 stops the estimate.
