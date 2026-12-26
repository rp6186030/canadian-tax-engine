# Selling a home, cottage or land in 2025

Checked 2026-12-25 against the linked CRA sources and the printed forms marked (25). [Issue 224](https://github.com/rp6186030/canadian-tax-engine/issues/224) sets the limits of the estimate.

## What to enter

Omit `homeSales` or use `[]` for no sales. Enter one sale per property. For example, a person who designates four of five years enters only their share of the proceeds and the following details.

```json
{ "homeSales": [{
  "type": "home", "yearAcquired": 2021, "proceeds": "255000.00",
  "meetsConditions": true, "designatedYears": [2021, 2022, 2023, 2024],
  "designationConfirmed": true
}] }
```

- Use `home` for a personal home or cottage, `personalLand` for vacant land used mainly for enjoyment and `investmentLand` for vacant land held for appreciation. Use only your share of each Canadian dollar amount. [Guide T4037](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html), definitions and chapter 2, distinguishes purchase costs and improvements in `adjustedCostBase` from selling costs in `outlaysAndExpenses`. Enter both unless box 1 applies to that property.
- Count each selling cost only once. If you claim it as a moving expense on line 21900, leave it out of `outlaysAndExpenses` ([Folio S1-F3-C4, paragraph 4.29](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c4-moving-expenses.html)).
- For a home, list the actual years chosen. Use `[]` for no designation. Confirm eligibility only for years chosen. [Folio S1-F3-C2](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c2-principal-residence.html) paragraphs 2.9–2.15 and 2.27–2.29 cover joint ownership, occupancy, the one-home family rule, historical partner definitions and building on land already owned. Your family cannot use the same years for a different home, even if you sell that home later.
- For a pre-construction purchase, enter the year ownership passed to you. The [CRA flipping rule](https://www.canada.ca/cra-property-flipping) restarts the holding period when you become the owner.
- For a home built on your land, enter the year you became the landowner. Leave out years before anyone eligible lived there when choosing designation years. If you owned the land before 2024 and later built or placed the home there, confirm you owned the finished home for at least 365 consecutive days before the sale. Otherwise BrightTax stops even with a life event. It cannot answer yes on 17905 for a land purchase before 2024. The CRA guidance checked does not settle when the period begins for a self-built home.
- For homes acquired in 2024 or 2025, answer `held365Days`. If false, list each applicable `lifeEvents` box from [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) 17906. The test is **365 consecutive days** before sale. Box 3 requires at least **90 days** apart and box 6 requires an eligible move at least **40 km** closer. A sale caused by or anticipating a listed event can pass the flipping test. A business sale still stops.

## Reporting and calculation

[Form T2091(IND)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2091ind/t2091ind-25e.pdf) page 2 requires Section 1 even for Schedule 3 line 17900 box 1. T4037 chapter 6 says page 1 only. The estimate follows the printed form. Page 1 gives instructions and the tax year. Page 2 records acquisition year 9955, own proceeds 9954 and years designated 9956. Complete the personal details separately when filing. Keep the form for electronic filing or sign and attach it on paper.

| 17900 | Calculation |
| --- | --- |
| 1 | One designation covering all years or all but one. No gain to enter for that home. |
| 2 | One designation covering fewer years. Complete Section 2. |
| 3 | Multiple designated homes. Complete both sections separately for each. |

T2091 lines 18–24 exempt the gain times (designated years **plus one**) divided by years owned, rounded once at line 23. Line 24 cannot go below zero. Line 54 feeds Schedule 3 **15800**. Personal losses are nil per folio 2.31. For undesignated personal sales, T4037 chapter 2 applies a **$1,000** minimum separately to proceeds and cost. A zero contribution to 15800 does not mean a sale below both thresholds must be reported. Row 9 has no proceeds code.

Investment land uses **13599** for proceeds and **13800** for the signed gain or loss. Check both **30-day** tests in T4037 chapter 5 before entering a loss. [Schedule 3](capital-gains-2025.md) combines results before applying **50%**. Only positive 19900 reaches [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) 12700. [Prior losses](other-year-losses-2025.md) reduce taxable income separately.

## Limits and checks

BrightTax requires direct ownership from 1982 onward and Canadian residency throughout. It excludes trusts, partnerships, farms, investments in housing, uncertain family values, reserves, foreclosures, repossessions and changes of use.

- For a home received at tax cost from a current, former or deceased spouse or common-law partner, use [the partner transfer questions](home-from-spouse-2025.md) instead. Other inheritances, gifts and transfers to or from a partner stop the estimate. If either owner held the property on February 22, 1994, check for a T664 or T664(Seniors) election. BrightTax cannot handle that election.
- If rental or business use was minor, there were no structural changes for it and nobody claimed CCA on the home, enter the sale in the home and land section only. Still report any rental or business income (folio paragraphs 2.59–2.60).
- BrightTax stops a designation for a lot over **0.5 hectare** or a December 31 acquisition. The form counts tax years ending after acquisition on lines 1 and 5. You may still qualify for an exemption. Keep the chosen years and check T4037 chapter 6. Clearing them would tax the whole gain.
- The form's family confirmation includes qualifying children under **18**. Use the earlier partner guidance for years before **2001**.

For missed or incorrect designations ask the CRA about amending the return. Folio 2.15.1 and [CRA election relief](https://www.canada.ca/en/revenue-agency/services/about-canada-revenue-agency-cra/complaints-disputes/late-amended-revoked-elections/which-tax-elections-qualify.html) explain discretionary acceptance and the possible penalty, the lesser of $8,000 or $100 per complete month. BrightTax does not calculate it.

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) uses 19700 and 12700 on Part 1 rows 15 and 21. Only the unexempted gain enters rows 20–23 and 27, 44, 81–82. Rows 16–19 stay zero. Signed income affects row 1, credits affect 98–99 and ordinary tax affects Parts 2–3. Foreign credit limits can change in Part 4. A positive Part 5 row 11 stops the estimate. [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) counts taxable gains in adjusted income only. [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) uses taxable income.
