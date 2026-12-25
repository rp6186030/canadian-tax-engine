# Support payments in 2025

Checked December 24, 2026 against the saved (25) forms and the CRA [support payments pages](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments.html) and [Folio S1-F3-C3](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c3-support-payments.html). Guide P102 could not be opened. The dates and Form T1198 limits are in `data/2025/federal.json`. No new tax rate applies.

## What to enter

Use `supportPayments: null` for none. Older entries without this section still work. Otherwise enter `paid` and `received` separately. Either can be null. Answer `meetsConditions` only if `total` differs from `childSupport` on either side. Otherwise skip it, even if you and the other parent were never a couple.

```json
{
  "paid": { "total": "12000.00", "childSupport": "4800.00" },
  "received": { "total": "18000.00", "childSupport": "12000.00", "ownSupportDue": null },
  "meetsConditions": true
}
```

- [T1 pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), rows 15 and 45. Enter actual payments under court orders or written agreements, including child support. Leave out gifts and extra voluntary amounts. Count a cheque when received and include support assigned under social assistance. In this example [12799 and 12800](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/lines-12799-12800-support-payments-received.html) are $18,000 and $6,000. [21999 and 22000](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-21999-22000-support-payments-made.html) are $12,000 and $7,200. Only 12800 enters income, through row 21. Only 22000 enters deductions, through 23300. Do not repeat support on 13000.
- [Amount you can claim or report](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments/what-amount-claim-report.html) generally treats child support under orders or agreements made from May 1, 1997 as non-taxable. For older ones, check for a change, effective date or election. A combined amount counts as child support unless a part is expressly for the recipient alone. If only child support was ever due under orders or agreements made after April 1997, enter the actual payments twice. The CRA fills 12799 or 21999 and leaves 12800 or 22000 blank. BrightTax shows zero on that second line.
- Otherwise enter child support due for 2025, paid or not. Subtract it and any earlier shortfall from the total, with a floor of zero. Check each person separately, combining all orders with that person.

**Earlier years.** If child support fell short, add up earlier child support due plus support deductible on 22000 or already reported on 12800. Subtract all support paid in those years. Add only a positive remainder to `childSupport` (folio 3.16–18). In Example 1, $9,000 + $4,200 − $13,200 leaves nothing to add. For someone who reported $600 in the CRA example below, $4,800 + $600 − $1,800 leaves $3,600. With $4,800 due in 2025 and $10,800 received, only $2,400 is taxable.

**Several people.** If one paid less than the child support due and another paid more, answer yes to `supportReceived`. Use `supportPaid` for the same check on deductions. Even equal totals can hide taxable income. One person paying $500 of $1,000 in child support and another paying $500 in spousal support cannot be combined (3.34–35). Keep payments made and received separate.

**When receipts fall short of child support**, answer `received.ownSupportDue`. If only child support was due, 12800 is zero. If support was also due for the recipient, ask the CRA. The page’s “Priority of child support” example reports $600 on $1,800 received against $4,800 due for children. Its stated rule and folio 3.3 and 3.16 give zero. BrightTax gives no estimate. At or above the child amount this answer has no effect. The payer gets zero on 22000 for a shortfall under either reading.

## When to check with the CRA

[The CRA conditions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments/what-support-payments.html) cover regular maintenance payments, amounts, timing and the recipient’s freedom to use the money. Couples must have lived apart after a breakdown. For parents who were never a couple, the payer must be a legal parent of the recipient’s child and a court order must set the support (3.10). Earlier payments must be expressly covered and from the year of the order or agreement or the preceding year (3.36). [Register each order or agreement](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments/registering-your-court-order-written-agreement.html) that includes spousal support on its own T1158. Keep payment records.

- Leave out verbal agreements, gifts and excess payments. Count payments through a support enforcement office. Exclude payments to others or for a set purpose from both amounts. Check money meant solely for the recipient, such as rent paid directly to a landlord. Daycare for a child does not trigger this check (3.14).
- Keep interest on late payments separate. The payer cannot deduct it and the recipient must report it as income (3.65). Check treaties if someone lived outside Canada (3.66).
- [Lump sums](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments/lump-payments.html) can qualify for catching up overdue payments or a court-ordered past period. Check prepayments and settlements that cancel debt with the CRA. A single deductible catch-up payment of at least $3,000 calls for T1198. Report taxable receipts in full this year. A Canadian resident with at least $3,000 for earlier years excluding interest can ask the CRA for a special calculation. BrightTax gives reminders and leaves that calculation to the CRA.
- You can omit unsupported deductions, including support paid, court-ordered repayments and eligible recipient fees, at the cost of possible tax savings. A court-ordered refund of support deducted this year or earlier is income. Never omit taxable income.

## Effects on other forms

The [partner](partner-2025.md) rules still apply to a 2025 separation. Do not claim both 22000 and the spouse or common-law partner amount for the same person (Schedule 5 p2). Required payments for the [child](children-2025.md) claimed on 30400 or 58160 need review, even if unpaid. Receiving support alone does not prevent the claim ([Schedule 5 p3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), [SK428 p1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)).

Line 23400 affects [EI](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf) and OAS repayments. Line 23600 changes income tests including [45200](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) and [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf). Support is neither earnings nor working income. [T778](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) compares incomes before 21400 and 23500, including both support adjustments.

[T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) names none of the four lines. 12799 and 21999 are informational. 12800 and 22000 reach Part 1 row 1 through signed 23400 less 23500 and 25700. There is no support add-back. Changes can reach row 52 through child care, rows 98–99 through credits and donations, Part 2 rows 1–2 through 40400 and 35000, and Part 3 row 7 and Part 4 row 11 through 40500. Part 5 row 11 still stops an estimate at the first cent owed.
