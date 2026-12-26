# Disability amount for self: independent 2025 returns

Issue #57, prepared by Codex from official CRA sources, checked **2026-12-23**.
All people and amounts are invented. No engine source, engine tests or other
agents' answers were used to calculate these amounts. One complete return,
and five listed returns through T1 row 167 are included.
This is preparer checking, not independent reviewer approval.

## Sources and scope

- [T1 2025](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3-8.
- [Federal worksheets](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 5 line 31600, page 3 basic personal amount and page 7 top-up credit.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1-3, particularly page 2 line 58440.
- [Saskatchewan worksheets](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), page 2: the line 58440 worksheet is for people under 18 only.
- [T2201](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2201/t2201-23e.pdf), saved certificate, pages 1-3 and 15-16: certification and CRA eligibility approval.
- [CRA line 31600](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31600-disability-amount-self.html), explicitly showing 2025 amounts on the date checked; one live lookup.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 3-6; [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1-6 and 8.

Saved PDF pages were visually inspected, including both disability worksheets.
All monetary rates and constants come from these forms. Rounding follows the
project's `DECISIONS.md`: nearest cent, half up, with the basic-personal-amount
ratio kept exact. That is a project convention, not a claim about a universal
CRA intermediate-rounding rule.

For an eligible adult, T1 31600 is **$10,138.00** and SK428 58440 is **$13,986.00**.
These are amounts in the credit base, not cash refunds. Neither adult amount is
income-tested. `meetsConditions: true` confirms CRA approval covering 2025 and
all other eligibility conditions; it does not let the engine diagnose disability
or substitute a practitioner's certification for CRA approval. An approval that
ended before 2025 does not suffice.

All numeric returns have employment only, no family claims, no medical expenses,
no disability transfer and no CWB claim. Returns 04 and 05 explicitly use
CPP/EI-exempt employment, with zero pensionable/insurable earnings. Return 05 is
born in December 2007, so is 18 at year end; no child supplement applies. The
birth-month distinction does not change its zero CPP contributions.

## Coverage

| Return | Purpose | Result |
| --- | --- | --- |
| 01 | Complete adult return, both disability amounts fully usable | Refund $3,244.02 |
| 02 | Same ordinary income, `disabilityAmount: null`; claim lines blank | Refund $305.48 |
| 03 | Low tax, both non-refundable credits cut off | Nil $0.00 |
| 04 | No tax even before the disability claims | Nil $0.00 |
| 05 | Turns 18 in December; adult amounts, no supplement | Nil $0.00 |
| 06 | Large eligible dues still trigger AMT despite disability credit | Owing $81,801.25 |

Return 03 would owe $560.07 federal and $207.02 Saskatchewan tax without the
disability claim. The maximum reductions at the applicable credit rates would
be $1,470.01 and $1,468.53 respectively. The floors cut off $909.94 federal
and $1,261.51 provincial relief: both taxes become zero, with no refund created.
No transferable amount is claimed by another person in these fixtures.

Return 06 has $700,000.00 employment income and $500,000.00 eligible dues.
T691 adds back half the dues and enhanced CPP, giving adjusted taxable income
of $449,463.00. The minimum amount is $53,373.81 versus regular federal tax of
$37,997.73. Issue #244 carries the minimum amount to T1 line 41700 and adds
$7,688.04 on SK428 row 68. See the [minimum tax and carryover returns](../minimum-tax-owed/README.md)
for sources and verification of the completed settlement.
The disability amount feeds T1 33800 and hence **50%** of that credit in T691
Part 1 row 98. The whole provincial disability credit does not enter that row.

## Boundaries and required refusals

There is no user-entered disability dollar amount: the approved adult amount is
fixed. A proposed $10,138.01 or $13,986.01 claim is not an alternative numeric
case; those fields do not exist in the issue schema and must not be accepted as
an override. The printed child supplement maxima and care-expense thresholds
belong to the explicitly unsupported under-18 calculation.

The following cases must produce reasons and no normal return. They are kept in
this README because the fixture runner's only documented numeric refusal format
is `expect: MINIMUM_TAX_OWED`:

- `disabilityAmount: { "meetsConditions": false }`, including expired approval,
  pending approval, or another failed condition: refuse, not a zero-dollar claim.
- A December 2007 birth is an adult at December 31, 2025 (fixture 05); a January
  2008 birth is under 18 and is refused. January 2007 is also adult. The actual
  calendar cutoff is December 31, 2007 versus January 1, 2008; no birth day is
  requested by this input schema.
- An under-18 claimant is refused whether care expenses are $0.00, the federal
  printed $3,464.00 threshold, $3,464.01, the Saskatchewan $3,277.00 threshold,
  or $3,277.01. Do not use adult-only code to silently grant the printed child
  maximums of $16,052.00 federally or $27,972.00 provincially.
- Amounts transferred from a dependant remain blocked at T1 31800 and SK428
  58480. Self eligibility does not open those lines or the CWB disability supplement.
- Attendant-care/medical-expense interaction remains outside scope while medical
  claims are blocked. The confirmation still covers all conditions, including
  relevant claims by another person; absence of the claimant's own medical entry
  is not evidence that no one claimed attendant care.

Null and omitted lines are not printed zeros. The null fixture records the
expected blank state in its description; the implementation's own tests must
assert absence because omission from a listed fixture alone does not do that.

## Verification

For the original disability fixtures, a separate pass restarted from the inputs
with integer cents and exact rational
rates, without importing the first-pass calculator, engine or data files. It
matched all **575 monetary entries**, the complete return's month count, the
listed downstream line sets and the AMT refusal. Scratch arithmetic is not
production code. No expected amount was changed to match the engine.

`npm run typecheck` passed. `npx vitest run tests/returns/format.test.ts` passed
all 20 tests. Full engine comparison awaits the separate issue #57 implementation
and independent review.

Original format follow-up: the four listed returns omit blank T1 25700, T1 41600
and row 2 of the line 34990 worksheet. This removes 12 placeholder zeros,
leaving 563 monetary entries. Every retained amount and calculated zero is
unchanged; the complete return and AMT refusal are unchanged. Included rows on
the new worksheets/T691 have no additional printed five-digit field codes to
substitute for their row numbers.
