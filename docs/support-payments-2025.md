# Support payments in 2025

Checked December 24, 2026 against the saved (25) forms and the CRA [support payments pages](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments.html) and [Folio S1-F3-C3](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c3-support-payments.html). Guide P102 could not be opened. The dates and Form T1198 limits are in `data/2025/federal.json`. No new tax rate applies.

## What to enter

Use `supportPayments: null` for none. Older entries without this section still work. Otherwise enter `paid` and `received` separately. Either can be null. Answer `meetsConditions` for the payments entered.

```json
{
  "paid": { "total": "12000.00", "childSupport": "4800.00" },
  "received": { "total": "18000.00", "childSupport": "12000.00", "ownSupportDue": null },
  "meetsConditions": true
}
```

- [T1 pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), rows 15 and 45. Enter actual payments under court orders or written agreements, including child support. Leave out gifts and extra voluntary amounts. Count a cheque when received and include support assigned under social assistance. In this example [12799 and 12800](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/lines-12799-12800-support-payments-received.html) are $18,000 and $6,000. [21999 and 22000](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-21999-22000-support-payments-made.html) are $12,000 and $7,200. Only 12800 enters income, through row 21. Only 22000 enters deductions, through 23300. Do not repeat support on 13000.
- For each former partner, combine all orders. Start with the earliest year. Count **all** payments that year toward child support first. Carry only uncovered child support to the next year. Enter the remainder plus 2025 child support due as `childSupport`. Subtract this from `total` and floor at zero. In folio 3.16–18 Example 1, earlier payments of $13,200 covered $9,000 due for the children. Even though $3,000 was legally overdue, the second year gives $21,600 less $12,000, or $9,600.
- Add up each direction separately. If one total falls below child support due and another exceeds it on the same side, answer no to the conditions. Pooling would offset one person’s shortfall against another’s spousal support (3.34–35).
- [Amount you can claim or report](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments/what-amount-claim-report.html) generally treats child support under orders or agreements made from May 1, 1997 as non-taxable. Check earlier ones for a change, effective date or election. A combined amount counts as child support unless a part is expressly for the recipient alone. For child support alone the CRA fills 12799 or 21999 and leaves 12800 or 22000 blank. BrightTax shows zero on that second line.

**When receipts fall short of child support**, answer `received.ownSupportDue`. If only child support was due, 12800 is zero. If support was also due for the recipient, ask the CRA. The page’s “Priority of child support” example reports $600 on $1,800 received against $4,800 due for children. Its stated rule and folio 3.3 and 3.16 give zero. BrightTax gives no estimate. At or above the child amount this answer has no effect. The payer gets zero on 22000 for a shortfall under either reading.

## When to check with the CRA

[The five conditions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments/what-support-payments.html) cover living apart after a breakdown, maintenance for the recipient or children, amounts and regular timing set in writing, direct payment or collection by an enforcing agent, and free use of the money. Payments before the order must be expressly covered and from that year or the preceding year (3.36). [Register each order or agreement](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments/registering-your-court-order-written-agreement.html) that includes spousal support on its own T1158. Do not register child-only orders. Keep payment records.

- Exclude confirmed non-support [lump sums](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments/lump-payments.html). Catch-up payments for overdue instalments and court-ordered support for a specified past period can qualify. Check T1198 for a single deductible catch-up payment of at least $3,000 taxable to the recipient. For the recipient’s special calculation, at least $3,000 must apply to previous years excluding interest, with Canadian residence and a tax advantage. BrightTax does not handle T1198. Report all taxable support in the year received.
- Taxable child support, payments to others or for a set purpose, and Quebec or cross-border payments with different rules need separate review. A court-ordered refund of previously or currently deducted support is income. Never omit taxable income.
- You can omit unsupported deductions from this estimate, including support paid, a court-ordered repayment of previously reported support or eligible recipient legal and accounting fees. That could cost you tax savings. Check 22000 for repayments and 22100 or 23200 for fees. Keep these amounts out of investment expenses.

## Effects on other forms

The [partner](partner-2025.md) rules still apply to a 2025 separation. Required payments for the [child](children-2025.md) claimed on 30400 or 58160 need review, even if unpaid. Receiving support alone does not prevent the claim ([Schedule 5 p3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), [SK428 p1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)).

Line 23400 affects [EI](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf) and OAS repayments. Line 23600 changes income tests including [45200](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) and [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf). Support is neither earnings nor working income. [T778](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) compares incomes before 21400 and 23500, including both support adjustments.

[T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) names none of the four lines. 12799 and 21999 are informational. 12800 and 22000 reach Part 1 row 1 through signed 23400 less 23500 and 25700. There is no support add-back. Changes can reach row 52 through child care, rows 98–99 through credits and donations, Part 2 rows 1–2 through 40400 and 35000, and Part 3 row 7 and Part 4 row 11 through 40500. Part 5 row 11 still stops an estimate at the first cent owed.
