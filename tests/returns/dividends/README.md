# Canadian dividends: independent 2025 returns

Issue #55. Prepared by Codex from official CRA sources, checked **2026-12-23**.
There are 28 invented returns: one complete mixed-dividend return, 24 listed
returns through signed T1 row 167, and three AMT refusals containing only T691
workings. No engine source, engine tests or other agents' answers were used to
calculate the expected amounts. This is preparer checking, not reviewer approval.

## Sources

Saved 2025 PDF pages were visually inspected, including both federal dividend
worksheets, Saskatchewan's dividend worksheet, and T691's separate gross-up
reversals and federal-tax comparison:

- [Federal worksheets 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 1 (12000/12010), page 3 (30000), page 7 (34990) and page 8 (40425).
- [Saskatchewan worksheets 5008-D](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), page 3 (61520).
- [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3-8; [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1-3.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1-6 and 8, particularly Part 1 rows 84/85/98 and Part 2 row 3.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 3-6; [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [T5 information for individuals](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t5-slips/t5-statement-investment-income-slip-information-individuals.html), box-to-return mapping, checked live.
- [Completing the T5 slip](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/completing-slips-summaries/financial-slips-summaries/return-investment-income-t5/t5-slip/completing-t5-slip.html), dated 2025-12-05: boxes 10-12 and 24-26, including the payer's alternative fractional credit formulas.

Four live lookups were used: one unsuccessful abbreviated T5 URL, one search
and the two official pages above. All tax-year amounts and rates were checked
against the saved 2025 forms. Current 2026 slip forms were not used.

## How to read the amounts

T5 **box 11** is other-than-eligible taxable dividends and **box 25** is eligible
taxable dividends. Copy them; do not gross them up again. Boxes 10 and 24 are
the actual amounts, not additional income. Copy federal credits from boxes 12
and 26, including the payer's cent rounding. Multiple slips are summed.

Without a slip, 5000-D1 uses **138%** of actual eligible dividends and **115%**
of actual other dividends, rounding those two products separately. Federal
credit rates on those taxable amounts are **15.0198%** and **9.0301%**,
respectively. The federal credit worksheet's A/B/C amounts contain **only
no-slip dividends**, even when T1 12000 and 12010 also contain T5 amounts.

The Saskatchewan worksheet uses **all** taxable dividends: other-than-eligible
at **2.519%**, eligible at **11%**, rounding the two products separately and
then adding them. Its credit cannot be substituted for the federal credit.
There is no dollar cap or tier within either dividend gross-up/credit worksheet.

All people are single, full-year Saskatchewan residents, born June 1990. Other
income is one invented T4. No family attribution, TOSI, foreign dividends,
medical, donations, refundable benefits or transferred credits are claimed.
The taxable-income boundary cases explicitly use CPP/EI-exempt employment with
zero pensionable/insurable earnings, to isolate the tax and BPA thresholds.
These are scoped arithmetic returns, not advice to omit other available claims.

Return 01 is complete: all applicable S8, T2204, T1, SK428 and dividend worksheet
amounts are included. Percentage-only rows are stated in the working. Listed
returns include all affected income, credit and tax totals, not just the claim.
Issue #244 completes returns 18–20 through settlement. See the
[minimum tax and carryover returns](../minimum-tax-owed/README.md) for sources
and verification of these amounts.

## Coverage

| File or pair | Purpose |
| --- | --- |
| 01-complete-mixed | Both kinds on two T5 slips and without slips; refund $122.27 |
| 02-none | Empty T5 list and null no-slip entry; dividend fields blank |
| 03-explicit-zero | Both T5 triples and no-slip amounts explicitly zero |
| 04 / 05 | Eligible-only and other-only T5 groups |
| 06 / 07 | Eligible-only and other-only no-slip amounts; absent kind explicitly zero |
| 08-one-cent-both | Actual amounts $0.01 each, separate rounding |
| 09-low-tax-cutoff | Both non-refundable dividend credits exceed remaining tax; no refund |
| 10-slip-credit-is-copied | Payer uses fractional formulas; supplied credits must not be overwritten |
| 11-53463-at / above | SK first threshold exactly and one cent above |
| 12-57375-at / above | Federal first threshold exactly and one cent above |
| 13-114750-at / above | Federal second threshold exactly and one cent above |
| 14-152750-at / above | SK second threshold exactly and one cent above |
| 15-177882-at / above | Federal third threshold and full-BPA endpoint exactly and one cent above |
| 16-253414-at / above | Federal fourth threshold and minimum-BPA endpoint exactly and one cent above |
| 17-amt-before | Last local accepted cent of dues before AMT crossing |
| 18-amt-first-cent | Next cent of dues: $0.01 of AMT owed and $53,257.47 balance |
| 19-amt-next-cent | One further cent: $0.01 of AMT owed and $53,257.47 balance |
| 20-amt-well-above | $10,000.00 more dues than first positive point: $2,275.01 AMT owed and $51,919.97 balance |
| 21-amt-exemption-at / above | T691 adjusted income at $177,882.00 and $177,882.01 after gross-up reversal |

The tax brackets use the **printed constants**, not reconstructed cumulative
tax. This produces the form's one-cent drop just above $114,750.00 federally
and $152,750.00 provincially with the project's cent-rounding convention. Do
not change those answers to smooth the transition.

The fixed dividend percentages have no monetary maximum to test. Zero and one
cent cover their lower input edge. Every printed federal and Saskatchewan tax
threshold reached by these dividends is also tested exactly and one cent above,
as are the BPA endpoints and T691 basic exemption. The top-up credit threshold
cannot be reached by the non-refundable-credit base in these dividend-only
claim scenarios; the dividend credit is outside T1 33800, so must not trigger it.

## The AMT boundary

Returns 17-20 keep T4 employment at $300,000.00 and actual T5 dividends at
$50,000.00 other-than-eligible plus $150,000.00 eligible. Only eligible dues
change. This is deliberately a high-dividend **and deduction** scenario, not
an assertion that dividend income alone must trigger AMT.

| Eligible dues | Adjusted taxable income, T691 Part 1 row 93 | Regular federal tax | Minimum amount | AMT owed |
| ---: | ---: | ---: | ---: | ---: |
| 250612.37 | 374156.88 | 38754.26 | 38754.26 | 0.00 |
| 250612.38 | 374156.87 | 38754.25 | 38754.26 | 0.01 |
| 250612.39 | 374156.87 | 38754.25 | 38754.26 | 0.01 |
| 260612.38 | 369156.87 | 35454.25 | 37729.26 | 2275.01 |

T691 row 84 applies **13.0435%** to T1 12010, while row 85 applies **27.5362%**
to T1 12000 minus 12010. Both products are rounded separately. These printed
percentage reversals need not equal a reconstruction of the actual dividends
to the cent. T691 Part 2 row 3 still subtracts the **full federal dividend tax
credit** in calculating regular tax. Part 1 row 98 uses half of T1 33800, not
half of the dividend credit and not half of T1 35000. The AMT-positive cases carry T691 Part 6 row 14 to T1 line 41700 and add the
Saskatchewan minimum tax at SK428 row 68.

## Refusals and blank fields

These cases belong in implementation input/scope tests, not successful numeric
fixtures. The documented fixture refusal format only covers AMT, so the other
refusals are recorded here:

- Within either T5 triple, a positive amount with either companion box omitted
  or null is invalid. For example, positive box 10 without boxes 11/12, or
  positive box 26 without boxes 24/25, must not be silently completed by guessing.
- A wholly absent triple is fine, as returns 04 and 05 demonstrate. Explicit
  zero triples and no-slip zeros are separately exercised in return 03.
- Foreign dividends/currency, T3/T4PS/T5013 dividends, T5 box 18 capital-gains
  dividends, TOSI and dividends from property lent/given by a family member
  remain blocked. `hasOtherBoxesOrCodes: true` must not be ignored.
- A December 2007 birth is 18 at year end; a January 2008 birth is under 18
  and any dividend input must be refused under this issue's scope.
- No SIN, business number, transit or account number is needed or accepted.
- An omitted field in a listed fixture does not itself assert absence. The
  implementation's own tests must explicitly check the blank dividend lines
  for return 02 and the absent other-dividend group for return 04.

## Verification

The original dividend fixtures used exact decimal arithmetic. A separate pass restarted from
each input using integer cents and rational rates, without importing that
calculator, the engine, data files or test helpers. It matched **3,063 monetary
entries**, the complete return's month count, exact BPA ratios, all downstream
line sets and the AMT classification of every return. A further rational check
of the 200 cent amounts immediately below the local AMT crossing found no AMT,
then confirmed the first positive cent and the next cent. Scratch arithmetic
was not committed as production code. No expected answer was changed to match
engine output.

`npm run typecheck` passed. `npx vitest run tests/returns/format.test.ts` passed
all 20 tests. Engine comparison and independent reviewer approval await the
separate issue #55 implementation.

Original format follow-up: all 24 listed returns omit blank T1 25700, T1 41600
and row 2 of the line 34990 worksheet. The eligible-only T5 case also omits
Saskatchewan dividend worksheet B and row 1 because no other-dividend amount
was entered. This removes 74 placeholder zeros, leaving 2,989 monetary entries.
All retained amounts, explicit input zeros and calculated zeros are unchanged;
the complete return and three AMT refusals are unchanged. Included new-form
rows have no additional printed five-digit field codes to substitute for their
row numbers or letters.
