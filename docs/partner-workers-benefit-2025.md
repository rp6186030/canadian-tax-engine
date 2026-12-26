# Canada workers benefit with a partner in 2025

For a Saskatchewan return, enter the [partner’s whole-year net income](partner-2025.md) once. For a claim, also enter `canadaWorkersBenefit.partner` as in this example.

```json
{ "isEligibleSpouse": true, "workingIncome": "5000.00", "hasDisabilityTaxCredit": false, "advancedBasic": "150.00" }
```

Use null without a partner. The [CRA eligibility rules](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb/who-is-eligible.html) apply separately. A filer under 19 must have lived with their partner or child at year-end. See [Schedule 6 with children](family-workers-benefit-2025.md) for the student exception and family amounts. A partnered basic claimant must have working income of their own. A partner who fails the eligible spouse test, for example because of full-time study over 13 weeks without an eligible dependant, leaves the filer on column 1. An eligible dependant can still qualify the filer for family amounts. Still include their RC210 box 10 if you claim the basic benefit.

## Schedule 6

All amounts below come from [5000-S6 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), pages 2–4. The form’s chart distinguishes two disability tax credits (DTCs) from one. The general web table does not show that separate column.

- Enter the eligible partner’s line 5 (38108). Include taxable scholarships and each business profit. Leave out business losses and social assistance. Social assistance reported before living together affects net income. Payments while together still need a separate review.
- The partner’s line 23600 feeds column 2. A zero might hide a loss. Without adjustments both give zero on line 12 (38110), so the signed amounts on lines 7 and 10 stay blank in that case. Line 14 takes the least of lines 5 and 12 for the lower earner and $16,386. Use column 2 on a tie.
- Basic benefit, lines 16–28. Family work must exceed $3,000 and adjusted family net income must be below $49,393. Take 27% of the working excess up to $2,813. Subtract 15% of net income above $30,639.
- Supplement, lines 29–42. The filer’s work must exceed $1,150. Take 27% of the excess up to $843. Subtract 15% above $49,389 with one DTC or 7.5% with two. The respective net income limits are $55,009 and $60,629. Neither part goes below zero. [CRA claiming instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb/how-to-claim.html) call for separate supplements and only one basic claimant.

## Advances and limits

[RC210](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-41500-canada-workers-benefit-cwb-advance-payments/rc210-working-income-tax-benefit-advance-payments-statement.html) and [line 41500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-41500-canada-workers-benefit-cwb-advance-payments.html) follow page 5. The basic claimant reports both box 10 totals. Each reports their own box 11. When the partner claims basic, the filer claiming only the supplement enters zero on line 46. If neither claims basic and there is a box 10 amount, the couple must choose a reporter. BrightTax stops a supplement-only estimate in that case. With neither part claimed here, line 43 is zero and line 49 is zero either way.

The estimate also stops for a partner’s death in 2025, a partner’s exempt income on lines 4 or 8, or partner UCCB or unknown [RDSP amounts](rdsp-income-2025.md) on lines 9 or 11. The existing medical adjustments question covers the same partner amounts.

Checked December 24, 2026 against the saved [2025 guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html), Schedule 6, [T1 pages 7–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) and the CRA pages linked above. Neither 41500 nor 45300 enters T691. Part 3 ends before advances, and the refundable credit stays outside Part 1 line 98. A positive Part 5 line 11 still stops the estimate.
