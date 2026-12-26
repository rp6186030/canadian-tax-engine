# Canadian dividends, 2025 - issue #55

Built by Codex; requires independent return fixtures and review. Sources checked on **2026-12-23**.
The saved 2025 PDFs were read without modifying them and rendered for visual inspection.
Seven web lookups were used across the build and revision: two unsuccessful opens, two unsuccessful
direct requests, two searches that found the correct CRA dividend and T5 pages, and one download
of the 2025 T4015 guide for the revision. No 2026 amounts were used.

## Sources and rates

| Data value | Printed percentage | Official source and row |
| --- | --- | --- |
| Federal `dividendEligibleGrossUp` | 138% | [5000-D1 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 1, row 12 |
| Federal `dividendOtherGrossUp` | 115% | 5000-D1, page 1, row 15 |
| Federal `dividendOtherCreditRate` | 9.0301% | 5000-D1, page 8, line 40425 worksheet row 6 |
| Federal `dividendEligibleCreditRate` | 15.0198% | 5000-D1, page 8, line 40425 worksheet row 7 |
| Federal `minimumTaxOtherDividendRate` | 13.0435% | [T691 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), page 5, row 84 |
| Federal `minimumTaxEligibleDividendRate` | 27.5362% | T691, page 5, row 85 |
| Saskatchewan `dividendOtherCreditRate` | 2.519% | [5008-D E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), page 3, row 1 |
| Saskatchewan `dividendEligibleCreditRate` | 11% | 5008-D, page 3, row 2 |

Return labels were checked on [5000-R E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf),
pages 3 and 7, and [5008-C E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), page 3.
Pages 5-6 of 5000-R and pages 1-2 of 5008-C were also viewed to work out the full-return test answers.

The [CRA T5 slip information page](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t5-slips/t5-statement-investment-income-slip-information-individuals.html)
confirms boxes 11 and 25 as taxable amounts, 12 and 26 as the federal credits, and box 18 as capital
gains dividends. The [CRA lines 12000 and 12010 page](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12000-taxable-amount-dividends-eligible-other-than-eligible-taxable-canadian-corporations.html)
confirms the two dividend types, asking the payer when unsure, and the family property attribution
rules; its minor-age wording expressly names 2025.
[T1206 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf), pages 1-2,
was visually checked for unlisted shares, mutual fund exceptions and related-business exclusions.

## Entries and scope

T5 groups are 10/11/12 and 24/25/26. If any box in a group is positive, all three must be entered,
including any printed zero. The entered taxable amounts and credits are used without recalculating
the issuer's slip. No-slip entries are actual dividends, with both `eligible` and `other` required;
`null` means none. Missing sections are invalid. Explicit zeros stay as zero rows; absent boxes
and a null no-slip entry leave their rows blank.

The dividend questions refuse T3/T4PS/T5013 dividends, foreign and capital gains
dividends, family property loans/transfers (including through trusts), amounts not from taxable
Canadian corporations, and an unknown dividend type. It also conservatively refuses dividends
from related businesses on unlisted, non-mutual-fund shares: the engine does not determine TOSI
exceptions. Existing split-income and private-debtor questions remain. Any positive dividend box
or actual no-slip dividend for a person under 18 at year end is refused, as required by issue #55.
[Joint investments](joint-investments-2025.md) now use the owner’s share. Existing foreign-currency, cancelled-slip, unidentified-box and non-individual T5
restrictions remain. Private identifiers and unknown fields are invalid, with no entered content
repeated in messages. All unsupported answers contain reasons and no numbers.

## Totals and minimum tax

The formerly zero T1 12000, 12010 and 40425 and SK428 61520 are built through the existing added-line
registry. Line 12010 remains a supporting line of 12000 and is never added to total income twice.
Income reaches 15000, 23400, 23600 and 26000; credits reach federal Part C and SK428 Part C, then
the refund or balance. Neither dividend credit is refundable. No shared total rows were changed.

T691 explicitly names **12000 and 12010** for Part 1 rows 84-85 and **40425** for Part 2 row 3.
All three are now `used`. Part 1 records rows 83-86, 88 and 92 and deducts row 92 before row 93;
Part 2 adds the dividend credit to row 4 and deducts it at rows 5/7 without flooring. The item also
changes the income/tax/credit totals already consumed by T691 (23400/23600/26000, 40400 and
33800/35000). SK428 61520 is not a T691 input. There are no additional off-return adjustments
for the supported dividends; the other stopped T691 lines stay stopped.

The whole-return boundary test uses invented pay of $1,000,000.00, no CPP/EI, and actual no-slip
dividends of $1,000.00 eligible plus $2,000.00 other. At dues of $594,561.89, minimum and regular
federal tax both equal $107,045.94. At dues of $594,561.90, regular tax is $107,045.93 and minimum
tax is $107,045.94: the whole return is refused, with no result or outcome. The arithmetic and
printed form references are recorded beside the tests, independently of engine output.

## Shared helper change authorized by the coordinator

**Review `engine/rate.ts`, `engine/rate-file.ts` and the accessor in `engine/federal/worksheet.ts`.**
The new `grossUpRate` kind has its own `grossUpRate` field and allows only 100%-200%. `parseRate`
requires an explicit option for it, and `applyGrossUp` requires the explicit gross-up value and
validates its range. Ordinary rates and bracket rates keep their 0%-100% restriction; `applyRate`
keeps rejecting numerators above the denominator. Both functions share exact integer half-cent
rounding away from zero. This change was required because the 138%/115% printed rates could not
be represented by the existing ordinary rate kind.

Tests cover the rate-kind bounds, input errors/privacy, blank/zero values, each dividend type,
multiple slips, no-slip rounding, every public line's full label/working/sources and wording
branches, interest alongside dividends, final refunds/balances, non-refundability, and T691.
Independent dividend return fixtures were neither opened nor edited. They were subsequently added
to this branch by the coordinator; the complete test suite now passes, including their coverage.

## Extra-check revisions, 2026-12-23

All four requests in [the extra Codex review](https://github.com/rp6186030/canadian-tax-engine/issues/55#issuecomment-7983288014)
were addressed without changing the confirmed calculations. The follow-up used one additional web
lookup: [T4015 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4015/t4015-25e.pdf).
Chapter 4, printed pages 9 and 11, was read as rendered PDF pages and checked on 2026-12-23.

- **Impossible T5 combinations:** the taxable amount cannot be below the actual amount, and zero
  actual dividends cannot have a positive taxable amount. The credit cannot exceed the actual
  dividend, taxable amount, or gross-up (taxable less actual). Both CRA credit methods are smaller
  than the gross-up/actual dividend, including cent rounding on each payment. Checks enforce these
  necessary relationships only: they do not reconstruct the issuer's percentage or impose a fixed
  tolerance on annual totals. Issuer amounts remain unchanged. Tests include both the fractional
  gross-up method (9/13 or 6/11) and the taxable-amount percentage method, summed over repeated
  payments, including tiny payments with zero credits. Errors identify the box and ask the person
  to check the slip without repeating any entered value. These comparisons need no percentage in
  the implementation and introduce no new rates.
- **Oversized totals:** `engine/input/dividend-totals.ts` checks no-slip gross-ups, taxable dividend
  totals, credit totals and dividends combined with every currently supported other income source.
  It uses bigint for products and sums and the sourced rate data for percentages, then returns a
  field problem before the existing calculations narrow to safe cents. This is a representation
  limit, not a CRA tax limit. No broad exception handler was added: missing or malformed rates and
  unrelated engine errors still throw. Tests cover both individual gross-ups, two no-slip types,
  multiple slips, T4 income, T5 interest, other interest, and the exact safe combined boundary.
- **Disjoint rates:** ordinary `Rate` allows no gross-up marker (or `false`); `GrossUpRate` requires
  `true`. Neither is assignable to the other. `applyRate` rejects the gross-up marker at runtime,
  even at 100%; `applyGrossUp` rejects ordinary rates at 100%. Type-error tests and runtime tests
  protect both directions. Ordinary outputs and all numeric calculations are unchanged.
- **Screening by topic:** separate questions now cover slip/source exclusions, uncertain dividend
  types, family transfers including trusts, related businesses, shares that cannot be allocated
  including no-slip amounts, under-18 dividends in T5 boxes 13/14, and a 2024 T1206 line C reserve.
  The minor question expressly excludes ordinary interest; zero dividend entries remain supported.
  The reserve question applies even without 2025 dividends or a sale. Tests compare the complete
  question text, including trust inclusion and yes/no direction, and prove each affirmative answer
  returns reasons without numbers.

Validation after revision: `npm test` passes both typechecks and **1,307 tests in 32 files**. No return
fixture was opened or changed, no confirmed calculation function was changed, and no other branch
was merged. Shared changes for review are `engine/rate.ts` and the preflight call in `engine/return.ts`;
the earlier authorized rate-file kind and worksheet accessor remain as described above.
