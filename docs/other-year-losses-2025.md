# Net capital losses of other years for 2025

Issue #153. Sources checked 2026-12-24 against the 2025 CRA pages and PDFs marked (25).

## Enter the amount you choose

Omit `netCapitalLosses` or use `null` for no entry. A zero claim leaves 25300 blank. For example, to use $300 of a $500 balance, enter

```json
{ "netCapitalLosses": { "available": "500.00", "claimed": "300.00", "meetsConditions": true } }
```

- **Available** comes from your latest assessment, reassessment or CRA My Account. Use your own unused balance after earlier claims and carrybacks. Enter the total for all years. Keep your own record of each year’s balance. The [line 25300 instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25300-net-capital-losses-other-years.html) require oldest losses first and separate records by year.
- **Claimed** cannot exceed either the balance or line 12700. [T5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf) box 18 goes to [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) line 17400. Page 4 nets gains and losses, applies 50% once at row 23 and sends only a positive 19900 to 12700. Never halve the earlier net loss again.
- **Conditions** follow [T4037, chapter 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html). The rates match for 2001–2024 and May 23, 1985 through 1987. Earlier sale agreements also trigger the pre-May 23 rules. The rate was two thirds in 1988–1989 and three quarters in 1990–1999. For 2000, check your notice of assessment or latest reassessment for that year. BrightTax only handles losses already at 50%. An unconfirmed claim above zero stops the estimate. With a zero claim, the answer does not stop it.

## Converted allowable business investment losses (#289)

Checked 2026-12-26 against [CRA Folio S4-F8-C1, paragraphs 1.5–1.9 and example 1](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-4-businesses/series-4-businesses-folio-8-losses/income-tax-folio-s4-f8-c1-business-investment-losses.html), [T4037, chapter 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) and the instructions for [line 21700](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-21699-21700-business-investment-loss.html) and [line 25300](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25300-net-capital-losses-other-years.html).

An unused allowable business investment loss (ABIL) generally carries back three years and forward ten as a non-capital loss. Any unused part becomes a net capital loss at the end of year ten and can reduce taxable capital gains indefinitely starting in year eleven. A 2014 loss first qualifies in 2025. A 2015 loss first qualifies in 2026. Tax years ending before March 23, 2004 had a different carryforward period. BrightTax accepts only original calendar years 2004–2014 for a 2025 claim. Their original inclusion rate matches 2025.

```json
{ "netCapitalLosses": {
  "available": "500.00", "claimed": "300.00", "meetsConditions": true,
  "convertedAbil": [{ "year": 2014, "craConfirmed": true }]
} }
```

Ordinary net capital losses need no new answer. Omit `convertedAbil` unless the balance includes a converted business investment loss. Give each original year once. Confirm that the CRA has included the unused amount in your net capital losses and that the same deduction applies for minimum tax. Include each conversion once in the combined available balance. The year entries add no dollars. Use the CRA balances in oldest-first order and keep the ordinary line 25300 limits. Leave these amounts off Schedule 3, including 17800, and off 21700 and 25200. A positive claim stops for an unconfirmed conversion, an unsupported year or a year before birth. Zero leaves 25300 blank and allows the estimate without suggesting use of an unconfirmed balance.

For these entries use `CONVERTED_ABIL_QUESTIONS` with the other line 25300 checks. Exclude only confirmed conversions entered here from the earlier business investment loss question (`questions.lossesOfOtherYears`). The engine never clears an earlier yes for the person. Earlier fishing losses and unconverted business investment losses still stop a claim.

**BrightTax limits.** BrightTax excludes listed personal property, farm, limited partnership and non-capital losses, mortgage foreclosures, conditional sale repossessions and final returns for someone who died.

## Where the deduction goes

The saved forms naming 25300 are [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) page 5, T691 page 3, [T2209](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) page 4 note (3) and [T657](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t657/t657-25e.pdf) pages 3 and 26. T2209 subtracts 25300 for its own net income calculation (#152). T657 uses the current deduction at Step 1 row 14 and historical deductions in Chart 1. See [farm land sales](farm-land-2025.md) for the deduction on 25400.

T1 row 63 enters 25700. Line 26000 is 23600 less 25700, floored at zero. The federal brackets and [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) use that result, as do [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf) row 17, [Schedule 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf) row 11 and [SK(S11)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.pdf) row 2. Total and net income, [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) OAS recovery and age amount, and the net-income donation limit stay unchanged.

For unconfirmed losses, the only loss reminder is to keep records and check with the CRA. For confirmed losses, the checklist flags room under both limits and indefinite carryforward. Before saying a claim saves no current tax, BrightTax checks T1 41700 and SK428 row 82 again without it. A refund alone cannot establish this. A claim can still change unused tuition or the credits your spouse or common-law partner can use.

## Loss carryover and minimum tax

[Form T1A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) Part 2 pages 1–2 includes 12700 in A and 25300 in B. C copies B, D copies A, F is D less E floored at zero, and G is C less F floored at zero. With no farming or fishing, L equals G. For a positive claim C is positive, so L is positive when 23400 less 23500, 24400, 24900, 25000, 25300, 25400 and the treaty exemption on 25600 is negative. A rental or business loss then triggers the existing carryover refusal. The message suggests claiming less only if that could clear this check. Otherwise, a legal excess gives a reminder about a possible non-capital loss and preserving capital losses. For a [farm loss](farm-loss-2025.md), a positive G also stops the estimate when K uses all of G. BrightTax shows only T1A Part 4 amount P.

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) Part 1 row 1 keeps the signed result through 25700. Rows 15–23 still restore the untaxed part of current gains. Row 42 (67922) is zero for the covered losses because the regular and deductible amounts match under note (10). Note (9) concerns other loss types. Row 43 enters 44 and 81. No part of 25300 enters the half add-back at 80. Tuition and donations can change 33800 and 34900 at rows 98–99 and 35000 in Part 2. Part 2 also uses the revised 40400. Part 3 row 15 feeds Part 5. A positive row 11 leads to [minimum tax](minimum-tax-2025.md).
