# Investment expenses, 2025

Issue #84 adds `investmentExpenses` (null for none), the four rows of the 5000-D1
line 22100 worksheet, and T1 line 22100. The three required dollar fields are
`carryingCharges`, `interestExpenses` and `otherExpenses`; `meetsConditions` is a
required boolean. A positive claim with false conditions is unsupported, with
reasons and no estimate. An all-zero claim, including false conditions, is the
same as none. Missing, malformed and oversized entries are field errors.

## Sources checked December 23, 2026

The saved PDF pages were rendered and inspected visually, as well as read as text.

- [5000-D1 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 2: rows 1–3 are the three totals; row 4 adds them. There is no fixed cap, income cap or percentage on this worksheet.
- [5000-R E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), page 4: row 46 is line 22100, included in row 53 (23300). Row 54 keeps a negative result; row 56 floors net income at zero.
- [T691 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1, 4 and 10: the expense categories and exclusions below. Page 4 row 79 uses **50%**, already stored as `minimumTaxAddBackRate` in `data/2025/federal.json`; its source check date is refreshed. No new rate is introduced.
- [CRA line 22100](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-22100-carrying-charges-interest-expenses.html): the live page explicitly says **2025** for refund-interest repayments; no 2026 amount was used.
- [IT-238R2](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/it238r2/archived-fees-paid-investment-counsel.html), paragraphs 1–4 and 6–8: counsel fees, provider's business, reasonableness, management and record-keeping, general planning and registered-plan exclusions. This archived bulletin is linked by the current line 22100 page.
- [IT-99R5, paragraph 6](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/it99r5-consolid/archived-consolidated-legal-accounting-fees.html): reasonable return-preparation assistance for business or property income. Business income remains outside this item.

- [CRA Folio S3-F6-C1](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plan-folio-6-interest/income-tax-folio-s3-f6-c1-interest-deductibility.html), paragraphs 1.12, 1.20, 1.35 and 1.40, Example 7: checked December 23, 2026 for the review wording fix. The page is dated August 8, 2024.

Five web lookups for implementation, including one failed URL and the bulletin landing page; two further web calls for the wording review. Local PDF reads do not use web lookups.

## Category mapping and question comparison

The coordinator approved this restricted mapping on December 23, 2026 after the
worker identified that adding back all of 22100 would not follow T691. Each row
below corresponds to a complete list item in `INVESTMENT_EXPENSES_QUESTION`; the
test asserts the complete text, including the introductory uncertainty instruction.

| Question item | CRA text or explicit supported-scope restriction |
| --- | --- |
| Zero, paid in 2025, once, unreimbursed | Issue #84 requires paid-in-year and unreimbursed costs; the page describes amounts paid, and forbids already-deducted preparation fees. This scope does not implement accrual or reimbursement adjustments. |
| Taxable interest and Canadian dividends only | Supported-scope restriction, not a claim that other income cannot qualify under CRA rules. Foreign income, resources, carrying charges on flow-through shares, tax shelters, T3 and T5013 remain refused. Flow-through charges are explicitly named because T691 Part 9 row 1 gives them separate treatment. |
| Reasonable advice, administration or management of specific shares/securities | IT-238R2 paragraphs 1–3. General planning is excluded. |
| Provider's principal business; investment-administration record-keeping goes in carrying charges | IT-238R2 paragraphs 1 and 4. Accounting records can be investment counsel services; they must not be put in the non-add-back category just because they are called record-keeping. |
| Legal obligation and reasonable interest limit | Folio 1.12 and 1.20: the lesser of actual interest and a reasonable amount. |
| Trace the use during each interest period, including after returned capital | Folio 1.35 and 1.40: current use controls. |
| Personal use excluded, even while shares remain; capital-gains-only exclusion | Folio Example 7 and the line 22100 note. No requirement that income actually arose this year. |
| Uncertain allocation or exceptions require no | Scope safeguard: special interest rules are not implemented. |
| Other record-keeping and reasonable preparation/filing fees | Line 22100 second and third bullets, IT-99R5 paragraph 6. Only non-counsel record-keeping goes here. Preparation fees require property income and must not already be deducted. |
| Refund interest repaid after reassessment | Line 22100 tax-refund-interest paragraph: repayment in 2025, limited to previously reported income. No restriction to current-year interest income is invented. |
| Six plans excluded for management/advice | Line 22100 first bullet: PRPP, RRIF, RRSP, SPP, TFSA, FHSA. |
| Eleven plans/accounts excluded for borrowing interest | Line 22100 non-deductible interest bullet, including DPSP, RPP, RCA, net income stabilization account, RESP and RDSP. |
| Deposit boxes, student loans, publications, trading commissions | Line 22100 exclusion list; student-loan credit and capital-gain treatment are separate items. |
| General planning; separation/divorce/custody/visitation | IT-238R2 paragraph 3 and line 22100 legal-fee exclusion. |
| Policy loans, financing, collateral premiums, support legal fees | Explicit scope refusals. Policy loans need T2210; T691 rows 65/66 require categories outside this entry. Some support legal fees can qualify under CRA rules but remain unsupported here. |
| Keep documents | Line 22100 closing instruction. |

An expense fitting no category, or uncertainty about any condition or category,
requires a no answer and produces a reason rather than a number for a positive
claim. Equal amounts in two categories are not proof of a duplicate payment and
are not rejected. There is no numerical relationship between these three fields
that is intrinsically impossible; eligibility and no double counting are explicit
attestations.

## Minimum tax and downstream lines

- T1 **22100** is already `used` in `T691_T1_LINES`. T691 row **64** is borrowing interest (worksheet row 2); row **67** is counsel/qualifying management fees (worksheet row 1). Row **68** adds only those amounts. Rows **65/66** (collateral life insurance/financing) are refused. Worksheet row 3 is not in rows 64–67.
- T691 page 1 rows **2/10** and Part 9 row **1**, reaching Part 1 row **14**, concern film, partnership, resource or flow-through expenses. These stay refused by this item's scope and existing income questions. Footnote 11's exclusions cannot arise in a supported claim.
- The deduction changes **23300, 23400, 23600, 26000**. Signed 23400 reaches T691 Part 1 row **1**. The add-back reaches **78/80/82**, then the existing minimum amount and Part 5 comparison. Changed income-sensitive credits reach **33800/35000**, T691 row **98** and Part 2 row **2**; regular federal tax reaches **40400**, Part 2 row **1**. Donations may change **34900**, T691 row **99**. No other new printed T1 line is written.
- CWB adjusted net income changes, but Schedule 6 working income does not. Medical thresholds and supplement adjusted family income change; 22100 is not an earned-income deduction in the 5000-D1 page 9 eligibility test. Schedule 9's 75%-of-net-income donations limit changes. Final federal/provincial tax and refund/balance use the existing totals.
- `checkDeductionTotal` already checks row 23300 before addition and is reused unchanged. The new reader checks the three-field total with BigInt before any worksheet arithmetic.

The authorized change to `minimum-tax.ts` detects this worksheet and reads its
first two rows. When no worksheet exists, it retains the pre-existing calculation;
all-zero and null claims write no worksheet. The existing suite verifies old
returns, and focused tests verify a mixed claim, false-refusal prevention,
minimum-tax refusal without T4 income, and the one-cent minimum-tax boundary.

The wording fix was made on top of the independent-return commit 14e6bd0 without
opening or changing those returns. It changes no amount or calculation. The
whole-question test now checks current use, legal obligation, reasonableness,
uncertain allocations and the explicit flow-through exclusion. Reviewer recheck
is still required.
