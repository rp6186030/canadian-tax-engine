# Medical expenses for a single person — issue 72

Checked 2026-12-23. Only 2025 rules and amounts are used. The entry is
`medicalExpenses: null`, or an object with `expenses`, `meetsConditions`,
`wageLossPlanIncome` and `attendantOrFacilityCare`. The amount is one eligible total
for the person's own expenses, after reimbursements except those included in income
and not deducted elsewhere. Both flags are required yes/no
answers inside that object. There is no automatic selection of the 12-month period.

## Sources and rates

The saved PDFs were read as text and their relevant pages rendered and visually
checked. The source folder was read only. Web pages below expressly identify 2025.
Nine web lookups were used: three initial page opens, one search, four follow-up
page opens (including revisits), and one travel-method page check for the review
fixes below. No other tax software was used.

| Source | Rule or value |
| --- | --- |
| [5000-R E (25), page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) | 33099 is the expense total. Row 108: 3% of 23600. Row 109: lesser of that amount and $2,834. Row 110 floors the difference at zero. 33200 adds row 111, which stays blank for this scope. |
| [5008-C E (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) | 58689 copies 33099. Rows 44–48 use 3% of 23600 and the separate $2,681 limit. 58769 adds row 49, which stays blank. |
| [5000-D1 E (25), page 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) | Supplement: at least 18 at year end, resident in Canada throughout 2025, a 21500/33200 claim, adjusted family net income below $63,374, earned income at least $4,390. Row 7: $33,294. Row 12: 25%. Row 14: $1,504 maximum. Row 15: 5% reduction. |
| [CRA line 45200](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45200-refundable-medical-expense-supplement.html) | Confirms the worksheet eligibility and exclusion of wage-loss replacement plan income from earned income. |
| [RC4065, Medical Expenses 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4065/medical-expenses.html) | Eligible expenses, 12-month period, prior claims, care expenses and interaction with the disability amount. |
| [CRA lines 33099 and 33199](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-33099-33199-eligible-medical-expenses-you-claim-on-your-tax-return.html) | Expense list, reimbursement exception, documentation, disability-support deduction and death-period rules. |
| [5008-PC, Saskatchewan tax information for 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html) | 58689 uses the same expenses and period as 33099. FTTC qualifying expenses are expenses claimable on 33099. |

All new values are in the federal or Saskatchewan 2025 JSON file with those URLs,
exact rows and check date. `medicalSupplementBornBy` is 2007-12-31, the birth-date
boundary for the worksheet's age-18 test at the end of 2025. No new rate is in code.
Existing 14.5% federal and 10.5% Saskatchewan non-refundable credit calculations
consume the added medical amounts through the existing totals.

## Question checked sentence by sentence

The condition question is a list, not a paragraph. Its statements map as follows:

| Statement | CRA text or explicit scope limit |
| --- | --- |
| Answer yes only when every statement is true; answer no if unsure | Safe confirmation of eligibility; a positive unconfirmed claim returns a reason and no estimate. This is an interface instruction, not an extra CRA eligibility rule. |
| You paid the expenses for yourself | RC4065, line 33099; issue 72 limits the claim to self. |
| One period of 12 months in a row ending in 2025 | RC4065, period for which expenses can be claimed. |
| Not claimed by anyone for 2024 or by someone else for 2025 | RC4065 prior-year restriction and the requirement to claim only one's own eligible expenses once. |
| Each expense meets its own CRA rules; check the linked list | CRA lines 33099/33199 expense list and its supporting-document columns. The list is linked instead of recreated or shortened. |
| Exclude reimbursements unless included in income and not deducted elsewhere | CRA lines 33099/33199, medical expenses you can claim; preserves the exception instead of excluding all reimbursed expenses. |
| Records required for each expense and method; payee details where receipts are required | CRA lines 33099/33199, documents needed, and CRA meal/vehicle travel instructions. Simplified meals and vehicle travel do not need detailed expense receipts; supporting records and a vehicle kilometre log are retained. Accommodation still needs receipts. |
| Prescription, written certification or approved T2201 as required | CRA lines 33099/33199; these requirements depend on the expense. No identifying details are collected. |
| No overlap with disability supports or MHRTC | The [line 21500 instructions](disability-supports-2025.md) allow splitting an eligible cost between 21500 and 33099. Leave every dollar claimed on 21500 out of 33099. The existing Schedule 12 condition excludes expenses used for medical claims. Separate MHRTC and medical expenses remain supported. |
| Not a deceased person's return | RC4065 has a different 24-month period for death; that case remains outside scope. |

The care question expressly covers attendant care, full-time nursing-home care,
group-home care/supervision and specialized care/training. Ordinary medical care
is not excluded merely because it is medical care. The care rules linking 33099
and 31600 are not implemented; a positive claim involving care returns a reason.

The wage-loss question asks about T4 employment income and says to answer yes if
unsure. For an [entered plan](t4-amounts-2025.md), leave out its remaining taxable payments. Without that information a yes blocks only when a positive supplement could otherwise result.
Age, no earned income, insufficient earned income, zero eligible medical expenses,
the net-income limit and a supplement fully removed by its reduction all leave
the supplement at zero regardless of that exclusion.

## Worksheet, blank rows and interactions

The supplement is automatic. Earned income uses the shared employment guard and
subtracts 20700, 21200, 22900 and 23100, floored at zero. RRSP and enhanced CPP
deductions are not subtracted for this test. Tips, occasional employment income
and business profits can qualify even without a T4. The worksheet's row 1
reconstructs signed net income from
23400 minus 23500; it does not replace a negative amount with the floored 23600.
Row 5 applies the worksheet's own floor.

The worksheet uses form `5000-D1`, part `Line 45200 worksheet`, printed row numbers.
Rows 2 and 4 take [RDSP repayments and income](rdsp-income-2025.md) respectively. UCCB remains outside scope.
Row 9 now takes [disability supports](disability-supports-2025.md) from 21500.
The worksheet uses either or both claims. Leave row 10 blank without 33200.
Fixed percentage rows are represented by rate sources on the calculated rows,
as in the surrounding worksheet implementations.

The Saskatchewan fertility credit can coexist: CRA's 2025 5008-PC fertility
conditions expressly use expenses claimable on 33099. No rule there requires
deducting that tax credit from the medical expenses. Its private-plan reimbursement
exclusion remains separate. Entering the same eligible expenses in both claims
does not add them twice to 33099. The interaction test verifies both amounts and
their final refund effect. Ordinary medical expenses also coexist with a supported
disability amount; attendant/facility costs remain refused even if no disability
amount is entered. Separate MHRTC expenses can coexist on confirmation of no overlap.

Issue #75 accepts T4 box 85 without changing any medical amount. Its premiums
produce a reminder to check eligibility and include the selected-period amount
once in the separately entered medical total. An absent or smaller medical claim
does not block the estimate. See [box 85 entry notes](t4-box85-2025.md).

Null and zero expense claims write no medical lines and change nothing, including
when the conditions answer is false. Missing entries and missing answers are
invalid. A safe individual amount that would overflow a credit total gives a field
error, not a thrown arithmetic error. Validation and unsupported messages never
include the entered values.

## Minimum tax

[T691 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf),
checked 2026-12-23: all pages were searched for these new lines; pages 5 and 6 were
also visually checked. Neither 33099, 33200, 45200 nor the SK428 medical lines is
named directly. Federal medical expenses change **33800**, used in Part 1 row 98
at 50%, and **35000**, used in Part 2 row 2. The existing top-up credit remains in
35000. These are already `used` in `T691_T1_LINES`; no `stops` row needs building.
The refundable supplement and Saskatchewan credit do not change T691 rows.

Tests check the medical contribution to both T691 rows and prove an AMT-owing
return ($600,000 employment income, $500,000 dues and $9,000 medical expenses)
still returns `MINIMUM_TAX_OWED`, with no result or refund/balance amount.

## Validation and handoff

`npm ci` completed before implementation. Tests in `tests/data/medical-2025.test.ts`
check every new value and source. `tests/engine/medical.test.ts` covers thresholds,
rounding boundaries, age, earned income, negative net income, blank/zero/bad entries,
refusals, interactions, every new line's full label/working/sources, and final refund
or balance effects. Expected arithmetic was checked independently with decimal
arithmetic using the printed forms, not copied from engine output.

No medical return fixtures or `codex/returns-*` branches were read or written.
The coordinator added independent hand-worked returns before the review fixes.
This implementation is not its own approval.

## Review wording fixes

On 2026-12-23, checked the [CRA 2025 meal and vehicle travel instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25500-northern-residents-deductions/meal-vehicle-rates-used-calculate-travel-expenses.html).
The confirmation now asks for the records required by the chosen method and
explicitly allows simplified meals and vehicle travel without detailed expense
receipts. It retains supporting records, kilometre logs, accommodation receipts,
and applicable prescription/certification/T2201 requirements. The amount prompt
now states the taxable, undeducted reimbursement exception directly, including
reimbursements received or expected by someone else.

When wage-loss income is flagged and the supplement is zero, whether through
rounding or the income reduction, line 45200 explains: "The supplement comes to zero even when all of your T4 pay is counted, so wage-loss replacement plan income does not change it." It no longer asserts an exact earned-income amount or a passed minimum test.
The regression test compares all monetary rows and the outcome with the unflagged
case; neither changes. Separate regressions cover a simplified meal and an eligible
taxable reimbursement, alongside the complete-sentence wording checks.

Final `npm test`: both TypeScript checks and all 2,255 tests pass (50 test files).
No return fixtures were edited. No PR, GitHub comment, label change or merge was made.
