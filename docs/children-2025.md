# Dependent children in 2025

Checked 2026-12-24 against the saved CRA forms marked (25), the 2025 guides and two CRA pages. Four web operations, two page opens and two searches within those pages.

List each dependent child born in 2007 or later once, even if your partner claims them. Use the child’s whole-year line 23600 or what they would have reported. Include the child in the [Form T1206 check](infirm-adults-2025.md#split-income-on-another-return) for a positive eligible dependant amount or disability transfer. Never enter names, birth dates or SINs. Use `dependentChildren: []` for no children. Set `hasDependants` only for the other claims listed in that question or if unsure.

```json
{
  "dependentChildren": [
    { "netIncome": "0.00", "claim": "eligibleDependant" },
    { "netIncome": "350.00", "claim": "childAmount" }
  ],
  "eligibleDependantConditions": true,
  "hasDependants": false
}
```

## Choosing the claim

- **eligibleDependant** selects one child. [Schedule 5 pages 2–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) and [CRA line 30400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-30400-amount-eligible-dependant.html) require support while the child was under 18 and lived in a home you maintained. Check partner status at that time, relationship, visits, school absences and competing claims. Only one person per household can claim. Include any UCCB lump sum assigned to the child. Row 1 uses your actual [line 30000](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), including its income reduction. Row 2 stays blank. Subtract 51106 from row 3 and floor at zero for 30400.
- [SK428 rows 14–16](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) use the same child. Subtract their income from $21,440, floor at zero and cap at $19,491. [5008-PC lines 58160 and 58210](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html) give Saskatchewan its own income test. Line 58160 can remain positive when 30400 is zero.
- **childAmount** counts one child in box 58209. Multiply by $7,704 for 58210. The child must have been under 18 at some point in 2025 and lived with the claimant at year-end or on the child’s date of death. Check special allowances and exclude children claimed on 58120 or 58160. Complete the chart on SK428 page 3 when filing.
- **none** leaves both choices blank for that child. Use false for `eligibleDependantConditions` when making no eligible dependant claim. Compare choices before filing.

Only one partner claims 58210. If both qualify, the partner with lower **taxable income** claims first. The question asks you to check both lines 26000 because net income alone cannot establish the order. For a transfer, enter the partner’s full 58210 in `partnerTransfers.saskatchewan.dependentChildren` and select `none` for those children. [SK(S2) row 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s2/5008-s2-25e.pdf) puts that amount on 59010 before subtracting credits used. Only the unused amount reaches 58640. Use 0.00 if blank. Older transfers without listed children may omit this field.

## Limits and checks

BrightTax stops for an eligible dependant claim with a year-end partner, required support for the child claimed as an eligible dependant or disputed claims. For a child who turned 18, use [adult care](adult-dependants-2025.md) for caregiver amounts and disability transfers.

For a child who turned 18 and depended on you because of an infirmity, check the [adult eligible dependant conditions](infirm-adults-2025.md). If this child turned 18 in 2025, keep them on the children list and leave their child disability section blank. Use adult care for their eligible dependant and caregiver claim. If anyone claims an amount for them on Saskatchewan line 58160 or 58120, choose neither on the children list. At net income of $21,440 or more, there is no amount on either of those lines. If nobody claims either amount, check whether you qualify for line 58210. A federal line 30425 claim alone does not prevent line 58210.

The [Canada workers benefit](family-workers-benefit-2025.md) has its own eligible dependant test. Support exceptions for eligible dependants need separate review. See [child disability claims](child-disability-2025.md) for children who were under 18 at year-end or died in 2025 before turning 18. Still report RC210 payments. The checklist covers that benefit, child care on 21400, [SK479 line 59800](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-tc/5008-tc-25e.pdf) and [filing for the Canada child benefit](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html).

[Medical expenses on 33099](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-33099-33199-eligible-medical-expenses-you-claim-on-your-tax-return.html) use age **at year-end**. A child who turned 18 can qualify for 58210 but their medical expenses belong on [33199](other-dependants-2025.md).

[T1 pages 5–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) include 30400 in row 84. [T691 pages 5, 6 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) use half of 33800 on Part 1 row 98 and all of 35000, including any 34990 top-up, on Part 2 row 2. No child line enters separately. Saskatchewan credits do not affect minimum tax. A positive Part 5 row 11 stops the estimate.
