# Saskatchewan renovation and fertility: independent 2025 returns

Issue #49. Prepared by Codex from the saved official 2025 CRA forms and page
images, checked **2026-12-23**. No engine source, engine tests, other item returns,
or other agents' branches were opened. The coordinator supplied the input schema
and authorized reading the top-level version 1 return format; only its field and
line identifiers were inspected. Expected amounts were calculated afresh using
deterministic decimal arithmetic. This is preparer checking, not approval by an
independent reviewer.

## Sources

The saved copies in `private/cra-2025/` were read without modification. The PDF
pages were rendered and visually inspected; extracted text assisted navigation.
No live web lookups were used, avoiding pages that may have rolled over to 2026.

- [Schedule SK(S12), 5008-S12](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s12/5008-s12-25e.pdf), page 1: eligibility dates, expense caps, base, sharing and rows 1-5.
- [SK428, 5008-C](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1-3: credit, tax rate and every downstream total.
- [SK479, 5008-TC](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-tc/5008-tc-25e.pdf), page 1: 61268, rows 9 and 10, and transfer to T1 47900.
- [Saskatchewan information, 5008-PC](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html), saved 2025 version: line 58340 and Saskatchewan Fertility Treatment Tax Credit sections. This live URL is not year-stable; the saved page explicitly describes 2025.
- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3-8: income, deductions, federal tax and refund/balance owing.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 3-6: employment CPP contributions and enhanced deduction.
- [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1: EI credit and overpayment.
- [Federal worksheets, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 7: top-up credit.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1-6 and 8: AMT adjustments and the federal tax comparison.

## Reading the fixtures

`01-complete-both.json` contains every applicable monetary line and worksheet for
the scoped return. The other files use `compare: listed`; they include all totals
affected by the claim through signed T1 row 167 and the refund/balance field.
Five-digit fields identify rows that have a printed field code. Percentage-only
rows are stated in the working. Blank claims are omitted, not written as zero.
Refund fields use a positive magnitude; row 167 retains its negative sign.

All people and slips are invented. Ordinary cases use a June 1990 birth date,
full-year Saskatchewan residence, no spouse or dependants, employment only,
no RRSP claim, and no other claims. The standard slip has employment/CPP/EI
earnings of $40,000.00, CPP of $2,171.75, no CPP2, EI of $656.00, and income tax
deducted of $5,000.00. The low-tax slip is $23,000.00 with CPP of $1,160.25,
EI of $377.20 and no tax deducted. Return 14 has $1,000.00 employment income,
zero CPP, EI-exempt employment with explicit box 24 of $0.00, and no tax deducted.

These are scoped calculation returns. In particular, the low-tax return does
not claim CWB, and fertility expenses are **not separately claimed** as medical
expenses on T1 33099. Eligibility to claim medical expenses does not itself put
an amount on that line. This isolates issue #49 and does not say that declining
other available credits is the best filing choice. The active families benefit
remains absent and blocked; SK479 row 8 is a blank/zero operand, not a newly
supported claim.

The shared-claim cases are expressly arithmetic-only as directed by the
coordinator: the `claimedByOthers` entry is exercised while real spouse/dependant
returns remain blocked. A single person with no eligible family cannot actually
invent another eligible family member. Senior and refusal cases below are
form-only, not executable JSON fixtures.

## Coverage and expected endpoints

| File | Main boundary or interaction | T1 row 167 |
| --- | --- | ---: |
| 01-complete-both | Complete return, both credits, fractional fertility expense | -6898.32 |
| 02-both-null | Both null; claim lines stay blank | -305.48 |
| 03-both-zero | Both explicit zero; SK(S12) row 3 = -1000.00 | -305.48 |
| 04-below-base | Expenses 999.99; row 3 = -0.01 | -305.48 |
| 05-at-base | Expenses 1000.00; row 3 = 0.00 | -305.48 |
| 06-above-base | Expenses 1000.01; row 5 = 0.01 | -305.48 |
| 07-at-both-caps | Renovation 5000.00; fertility 20000.00 | -10725.48 |
| 08-above-both-caps | Renovation 5000.01; fertility 20000.01 | -10725.48 |
| 09-far-above-caps | Renovation 9000.00; fertility 30000.00 | -10725.48 |
| 10-shared-first | Others claim 1250.25; self claims 2749.75 | -594.21 |
| 11-shared-all | Others claim all 4000.00; self claims zero | -305.48 |
| 12-shared-complement | Others claim 2749.75; self claims 1250.25 | -436.76 |
| 13-renovation-tax-limited | Maximum claim, provincial credit cut off at tax payable | 560.07 |
| 14-fertility-no-tax | No federal/SK tax; full fertility credit paid out | -10000.00 |
| 15-fertility-one-cent | Expenses 0.01; half-cent rounds up to 0.01 | -305.49 |
| 16-fertility-below-cap | Expenses 19999.99; credit rounds to 10000.00 | -10305.48 |
| 17-fertility-at-cap | Expenses 20000.00; maximum 10000.00 | -10305.48 |
| 18-fertility-above-cap | Expenses 20000.01; credit remains 10000.00 | -10305.48 |
| 19-renovation-first-tax-cent | Expenses 1000.05; round the whole SK428 credit base | -305.49 |

Schedule SK(S12) subtracts the **$1,000.00 base**, once, after limiting row 1 to
$5,000.00 ($6,000.00 only for the all-senior condition). Row 3 has **no negative
floor**. Row 5 does have one. Row 4 is the amount claimed by others out of the
post-base pool, not their gross expenses. The ordinary maximum on SK428 58340 is
$4,000.00, producing at most $420.00 of provincial tax relief before the tax floor.
The shared amounts in returns 10 and 12 add to $4,000.00 without a second base.

Return 13 has net/taxable income of $22,805.00. SK428 row 62 is $2,394.53.
Without renovation, its credit is $2,187.51 and provincial tax is $207.02.
With renovation, the credit is $2,607.51, so row 67 is $0.00: $207.02 is used
and $212.98 of the potential $420.00 relief is unused. T1 federal tax remains
$560.07. Unused renovation relief does not become a refund.

On SK479, **61268 is the full eligible expense total**. The form prints the
$10,000.00 cap on the result at row 9, not on 61268. This matters above
$20,000.00. Row 10 flows to T1 47900, then 48200 and signed row 167. Return 14
has $0.00 payable and $10,000.00 credits, hence a $10,000.00 refund.

The $1,000.00 base and $5,000.00 ordinary expense maximum are tested exactly and
one cent above. The $6,000.00 senior maximum is tested below. The fertility
$20,000.00 expense threshold and $10,000.00 result cap are tested at, one cent
above, and well above the underlying expense threshold. Zero and the first
positive cent are tested too. Income-bracket, EI and CPP boundaries unrelated
to these two claims are not repeated in this item.

## Senior cap: form-only cases and scope refusals

The higher cap requires **the claimant and every eligible family member** to be
65 or older at December 31, 2025. A December 1960 birth qualifies on age; a
January 1961 birth does not. Seniors are blocked elsewhere under the issue's
current scope, so a correct full senior return must not be claimed by these
fixtures. These calculations test the schedule, not support for senior returns.
All rows below use eligible expenses and `meetsConditions: true`.

| Case | Claimant / family | Expenses | Others | Row 1 | Row 2 | Row 3 | Row 4 | Row 5 / 58340 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| S1 | Born 1960-12; all 65+ | 6000.00 | 0.00 | 6000.00 | 1000.00 | 5000.00 | 0.00 | 5000.00 |
| S2 | Born 1960-12; all 65+ | 6000.01 | 0.00 | 6000.00 | 1000.00 | 5000.00 | 0.00 | 5000.00 |
| S3 | Born 1960-12; all 65+ | 9000.00 | 1250.25 | 6000.00 | 1000.00 | 5000.00 | 1250.25 | 3749.75 |
| S4 | Born 1960-12; family member under 65 | 6000.01 | 0.00 | 5000.00 | 1000.00 | 4000.00 | 0.00 | 4000.00 |
| S5 | Born 1961-01; not all 65+ | 6000.01 | 0.00 | 5000.00 | 1000.00 | 4000.00 | 0.00 | 4000.00 |

S1/S2 give a maximum $5,000.00 credit base, or $525.00 at 10.5% before the tax
floor. In S4 the claimant alone being 65 is insufficient. A 1990 birth paired
with `allFamilyMembers65OrOlder: true` is contradictory: do not give it the higher
cap. The engine must refuse with an explanation, rather than quietly grant an
age-ineligible amount. A genuine senior input must still hit the existing age
scope block until the rest of that return is supported.

## Eligibility, dates and negative-condition cases

The issue's single `meetsConditions` answer confirms every condition together.
Dates and receipts are not separately represented in the entries. These are
question/refusal tests to perform alongside the numerical fixtures, with no
numeric return when a condition is false:

- `skHomeRenovation = { expenses: "5000.00", claimedByOthers: "0.00", allFamilyMembers65OrOlder: false, meetsConditions: false }`: refuse and explain that the renovation eligibility conditions are not met; do not calculate a zero-credit return as if the claim had been accepted.
- `skFertility = { expenses: "20000.00", meetsConditions: false }`: refuse and explain that the fertility conditions are not met; do not pay the credit.
- A false confirmation must not become acceptable merely because its expenses are `"0.00"`.
- Renovation expenses paid or incurred on **2024-10-01** and **2025-12-31** are within the printed interval. **2024-09-30** and **2026-01-01** are outside. Qualifying ownership, a Saskatchewan principal residence and enduring/integral renovation are required. Third-party direct payments are excluded; routine maintenance, furniture, appliances, tools, cleaning and financing costs do not qualify. Related suppliers must be GST/HST-registered and all other conditions must hold.
- Fertility payments must fall in one selected 12-month period ending in 2025. For the explicit window **2025-01-01 to 2025-12-31**, both endpoints are included and 2024-12-31 / 2026-01-01 are outside that selected window. Another valid 12-month window may include an earlier 2024 payment; do not impose a blanket calendar-2025 payment rule.
- Fertility expenses must be eligible medical expenses for T1 33099, paid to an eligible health professional, donor bank, public/licensed clinic or hospital **within Saskatchewan**. The claimant must be a Saskatchewan resident at year end. Insurance-reimbursable expenses, travel and reversal of vasectomy/tubal ligation are excluded.
- Fertility is **one lifetime claim per individual**. A prior claim fails the confirmation even if the current expense is otherwise eligible. The claimant or spouse may claim; they cannot split it. A shared fertility claim is refused, not processed like renovation row 4.
- For renovation, eligible family means claimant, spouse/common-law partner and qualifying minor children as defined in 5008-PC, not every adult sharing the residence. Different families sharing a home have separate caps on their own respective expenses.
- A row 4 amount above the available post-base pool cannot actually be an amount "included in" that pool. Do not invent an eligibility rule that authorizes such overclaiming; valid sharing fixtures stay within the pool. The printed row 5 zero floor is already exercised with below-base expenses and when others use the whole pool.

## Minimum tax

Neither **SK428 58340** nor **T1 47900** is an operand in T691's adjusted taxable
income or regular **federal** tax comparison. Renovation changes provincial
non-refundable credits only. Fertility changes Step 6 refundable credits, after
T1 42000; it does not reduce T1 41700 or the federal tax used in T691 Part 3.
The T691 page 5 credit inputs are T1 33800 and 34900, not SK428 61500 or T1 47900.
Thus adding these two provincial claims cannot itself make an otherwise
non-AMT return owe AMT. Existing AMT checks for other income and claims still
apply. A separately elected federal medical-expense claim would be a separate
input/credit path, outside these fixtures.

For the standard slip, T691 Part 1 row 1 is $39,635.00; the enhanced CPP
deduction at row 58 is $365.00. Rows 63/78 are $365.00, row 80 is $182.50,
row 81 is $39,635.00 and rows 82/83/93 are $39,817.50, with all other
adjustments zero. Subtract the printed $177,882.00 exemption: row 95 is $0.00,
and the form says no AMT is payable. The low-tax case similarly gives row 93
of $22,902.50; the no-tax case gives $1,000.00. All three are below the exemption.

## Verification

Rounding follows `DECISIONS.md`: exact decimal multiplication, nearest cent,
half up; it is a project convention, not an asserted universal CRA rounding
instruction.

The second pass restarted from the input amounts with integer cents and rational
rates. It did not import the decimal first-pass calculator, engine, rate files,
or test helpers. It independently rebuilt the form amounts and matched **all 871
monetary entries** across 19 files, plus the 12-month count, the complete return's
full set of applicable line identifiers, and every listed downstream chain. It
also checked the senior table, the complementary shared pool, the $207.02 tax
cutoff / $212.98 unused credit, and the three T691 adjusted-income amounts.
No expected answer changed after comparison with engine output. Both arithmetic
scripts were temporary scratch work and are not part of the production engine.

Checks on 2026-12-23:

- `npm run typecheck`: passed.
- `npx vitest run tests/returns/format.test.ts`: passed, 20 tests.
- Separate exact-arithmetic pass: passed, 871 monetary entries and the checks
  listed above; fixture keys are unique and all amounts are two-decimal text.
- `npm test`: 1,149 passed, 20 failed on the pre-implementation branch. All 19
  new returns are rejected because `skHomeRenovation` and `skFertility` are not
  yet recognized; one coverage test rejects SK428 58340 and T1 47900 because
  those lines are not yet marked worked out. These are integration dependencies,
  not numerical discrepancies. The coordinator confirmed these failures are
  expected and replaced the full-suite requirement for this fixtures-only branch
  with typecheck and the format test.

Remaining work is to integrate the issue #49 implementation, compare these
unchanged answers to its results, and obtain a different agent's review. The
null cases describe required blank lines; omission from a listed fixture alone
does not assert absence, so the implementation's own tests must check that
distinction explicitly. Likewise, the README-only eligibility and age refusals
need implementation tests; they are not represented as successful numeric returns.
