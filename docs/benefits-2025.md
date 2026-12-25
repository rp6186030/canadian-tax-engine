# Federal benefits for July 2026 to June 2027

The optional `benefits` entry asks for a household estimate after filing the 2025 return.
Omit it or enter `null` to skip both estimates. For someone without children, use
`{ "children": [], "meetsConditions": true }` if the conditions apply. Each child needs
`birthYear`, `birthMonth`, `sharedCustody` and `disabilityTaxCredit`. The list is separate
from dependent children claimed on the 2025 return.

If BrightTax cannot estimate tax, it shows no benefits. A failed household condition or a
birth after 2025 stops both benefits and leaves the tax estimate intact. Other limits apply separately. An estimate has its own
`benefits.result.lines`, yearly entitlements and dated payments in cents.
The CRA decides what to pay. We assume no changes in marital status, residence, custody
or other benefits through June 2027. One-time payments and provincial credits are excluded.

## Income and eligibility

All links were checked 2026-12-24. Dates beside web pages are CRA modification dates.

- [T1 pages 1 and 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf)
  and [line 23600](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-23600-net-income.html)
  (2026-01-20) give each person’s net income, floored at zero. Both benefit pages use the sum,
  less UCCB and RDSP income (11700 and 12500), plus their repayments (21300 and the RDSP
  part of 23200). The return already stops for the filer’s adjustments. A yes to
  `partnerMedicalAdjustments` also stops both benefit estimates for a couple. A child’s income is excluded.
- [Who can apply](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/who-apply.html) (2026-10-22) covers care, Canadian residence,
  status, temporary permits, special allowances and the 40% to 60% shared custody range.
  For couples, only one parent receives the household amount. [Child disability benefit](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/child-disability-benefit.html)
  (2026-12-16) requires CRA approval of Form T2201 during the eligible months.
- [RC4210](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4210/gst-hst-credit.html)
  (2026-07-02) and [CGEB eligibility](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/who-eligible.html) (2026-03-02) cover residence at the
  month boundary, foreign officials, confinement, death, foster care and the child’s own
  relationship and parent history. The next quarter after turning 19 is the first as an
  individual and the first excluded as a child. People who have or had a spouse or partner can qualify earlier.
  So can parents who live or lived with their child. For single filers under 19 the conditions
  confirm whether the list reflects that exception. If it cannot, answer no.

## Canada child benefit (CCB)

[CRA amounts and eight examples](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html) (2026-10-22). Recalculate each month.
Rows 1–3 use $8,157 through the sixth birthday month and $6,883 thereafter through the
18th birthday month. Above the second threshold, row 7 uses the fixed amount and row 11
uses only the percentage of the excess. Row 12 adds the two reductions. Row 13
subtracts the total from row 3, with a minimum result of zero.

| Eligible children | Income over $38,237 through $82,847 | Income above $82,847 |
| --- | --- | --- |
| 1 | 7% of excess | $3,123 plus 3.2% of excess |
| 2 | 13.5% | $6,022 plus 5.7% |
| 3 | 19% | $8,476 plus 8% |
| 4 or more | 23% | $10,260 plus 9.5% |

Rows 14–19 start at $3,480 per approved child. Reduce by 3.2% of income over $82,847
for one approved child, or 5.7% for two or more, down to zero. Row 20 adds rows 13 and 19 at full custody.
Mixed custody stops the CCB because the page does not allocate the family reduction between children.

Row 21 divides row 20 by 12. Annual averages all 12 row 20 amounts. For shared custody,
take this parent’s 50% share in each calculation and drop fractional cents only at the end.
Truncating each half before averaging can lose a cent when a child turns six. The CRA
examples drop fractional cents in reductions and monthly amounts, including $548.896
shown as $548.89. Below $240 for the year, pay once in July. See [2026 CCB dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/payment-dates.html) (2026-10-22).

## Canada Groceries and Essentials Benefit (CGEB)

The [CGEB overview](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit.html) (2026-06-08) describes the 25% increase.
The [2025 base year amounts](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payment-amounts.html) (2026-06-08) already produce
the [published maximums](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much.html) (2026-11-30). Rows 1–4 give $445 for the filer,
$445 for a partner or a single parent’s first child, and $234 per remaining child, including
each beyond four under [issue 171](https://github.com/rp6186030/canadian-tax-engine/issues/171).
The chart groups four or more together. RC4210 allows half for a shared child but does
not explain how to split a first child’s amount, so shared custody stops the CGEB.

Rows 5–9 add $234 for a single parent. A single person without children builds up to
$234 at 2% above $11,564. Rows 10–14 reduce the total by 5% above $46,432, down to zero.
The [CRA chart](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payments-chart.html) (2026-06-08) gives both slopes for a single
person without children. ($493.72 − $445) ÷ ($14,000 − $11,564) gives 2%.
($679 − $500.60) ÷ ($50,000 − $46,432) gives 5%. Tests cover all 135 chart cells.

Row 15 divides by four. Round half up for percentages, quarters and the average of
four row 14 amounts. RC4210 describes a single July payment below $50 per quarter.
We compare the positive July entitlement with that limit before rounding the instalment. Scheduled payments can
differ from either annual estimate by cents. See [2026 CGEB dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/payment-dates.html)
(2026-06-08) and [2027 dates for both benefits](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/benefit-payment-dates.html) (2026-12-18).

## Tax checks

Neither benefit enters line 15000 or changes any row on [T691 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).
Part 1 row 1 still uses signed taxable income. A positive Part 5 row 11 stops the return
before benefits. The tests also check the tax and credit rounding on T1 pages 5–6 and
[SK428 pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf).
