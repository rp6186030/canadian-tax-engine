# Selling a home received from a spouse or common-law partner in 2025

Checked 2026-12-25 against the CRA sources below and saved forms marked (25). [Issue 230](https://github.com/rp6186030/canadian-tax-engine/issues/230) sets the scope. The other [home sale rules](home-sale-2025.md) still apply.

## One sale, including both shares

Suppose you bought your home together in 2020. Your partner died in 2024 and their half passed directly to you at their tax cost. It was your only home throughout. The share may have passed through a will, by law or under joint title. Enter the sale once, with the full price you received. No purchase price or selling costs are needed here.

```json
{ "homeSales": [{
  "type": "home", "yearAcquired": 2020, "proceeds": "230000.00",
  "meetsConditions": true, "designatedYears": [2024, 2025], "designationConfirmed": true,
  "spouseTransfer": {
    "kind": "death", "yearTransferred": 2024, "joint": true,
    "principalYears": [2020, 2021, 2022, 2023], "rolloverConfirmed": true
  }
}] }
```

- **If your partner owned the home alone** until the transfer, enter `joint: false`, even if you received only part of it. If someone else still owned a share when you sold, enter only your share of every amount.
- **Before the transfer year**, enter the years your deceased partner could have designated. For a transfer during life (`kind: "living"`), enter the years your partner actually designated. If their form is missing, check before choosing no years. They may not have needed to file it before 2016. For a later transfer, ask the CRA about a late designation.
- **For those earlier years**, the home can qualify if you lived there as their spouse or common-law partner, even if they lived elsewhere. Leave out years when your partner or their family designated another home. For this rule, you count as family if you were their spouse or common-law partner all year, unless you lived apart all year under a court order or written separation agreement. If your partner owned the home alone, your designation of another home before the relationship does not disqualify those years. [Folio S1-F3-C2, paragraphs 2.10–2.16, 2.20–2.21 and 2.69–2.72 and examples 9–10](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c2-principal-residence.html) explains the difference.
- **From the year of death or transfer**, count that year only once, in `designatedYears`. Confirm both lists, including the family rules, whenever either list has a year. For a joint purchase, both shares must have the same ownership start and principal residence years.
- **For the 365-day test**, count from when you first owned the home. If your partner owned it alone, use the death or transfer. If you bought together, use the original purchase. For 2024 or 2025, answer `held365Days`. A shorter period needs a qualifying event on [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) 17906.

## What the estimate shows

[Form T2091(IND)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2091ind/t2091ind-25e.pdf) asks for one form per property. It does not explain how to enter a partner transfer. BrightTax shows the original year on 9955, your share of the sale price on 9954 and the combined years on 1 and 9956. Keep a note of the actual transfer year and how the years were combined. For a transfer during life, keep your partner’s designation form too and check whether both forms must be submitted.

One home designated for all years or all but one uses 17900 box 1. For boxes 2 and 3, line 10 adds your original share of the cost and subsequent improvements (`adjustedCostBase`, zero if none) to the cost that passed to you (`spouseTransfer.adjustedCostBase`). Include your share of the selling costs once on line 9. Line 23 exempts the gain times (combined years plus one) divided by years owned. With no designation, the $1,000 personal-use minimum applies once each to proceeds and combined cost.

[Guide T4037, personal-use property, transfers to a spouse and principal residence](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) covers cost, attribution and reporting. For a transfer during life, enter `spouseTransfer.gainIsMine` only if a gain remains after the exemption. A missing or negative answer then stops the estimate. If you were still married or common-law at the sale, your partner may have to report the gain on the transferred share. If separated but still married, you may need a joint signed election. If you were already divorced, no longer common-law partners or your partner had died by the sale, the gain usually stays with you. [Folio S6-F4-C1, paragraphs 1.2–1.5](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-6-trusts/folio-4-testamentary-trusts/income-tax-folio-s6-f4-c1-testamentary-spouse-common-law-partner-trusts.html) explains the usual 36 months after death, permitted extensions, cost and opting out.

If your partner bought alone before you were born, BrightTax stops even if the transfer was at cost. The exemption depends on your Canadian residence in the earlier years (folio 2.20 and 2.71). The year you were born can qualify. Check the dates if you entered a joint purchase or a transfer to you before you were born.

BrightTax stops for an uncertain rollover, a trust, another donor, multiple transfers, different share histories, disputed years, a December 31 purchase or the 1994 election. The existing 2025 status change check still applies.

Schedule 3 takes the remaining gain on 15800 into 19700, then applies 50% to net gains. [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) 12700 affects taxable income and [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf). [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) reads 19700 and 12700 on Part 1 rows 15 and 21. The difference feeds rows 22–23, 27, 44 and 81–82. The exemption has no separate add-back. Income, credits, ordinary tax and foreign credit limits still affect Parts 1–4. A positive Part 5 row 11 stops the estimate.
