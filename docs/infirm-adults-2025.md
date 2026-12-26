# A partner with an infirmity or an adult eligible dependant in 2025

Checked 2026-12-24 against the saved CRA forms marked (25), the 2025 Saskatchewan guide and [Folio S1-F4-C2](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/series-1-individuals-1/income-tax-folio-s1-f4-c2-basic-personal-dependant-tax-credits.html). The initial check used two folio lookups. The review rechecked paragraphs 2.5–6, 2.16 and 2.53–56. The dollar amounts come from the 2025 forms.

## Choose one person

- For a [partner](partner-2025.md), choose `claimPartnerAmount` and set `partner.caregiver` to true. Omission means false. The ordinary support and one-claim rules still apply. Check unused [Schedule 2 transfers](partner-transfers-2025.md) separately.
- For an [adult dependant](adult-dependants-2025.md), add `"eligibleDependant": { "caregiver": true, "meetsConditions": true }` inside their `care` entry. Confirm the common conditions there too. Omit the group or use null for no claim. Choose only one eligible dependant across both lists and one per household. Leave `federalCaregiver` false for that person because it selects 30450.
- Use the extended definitions of child and parent in folio paragraphs 2.5–6 and [Income Tax Act paragraph 252(1)(b)](https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-252.html). A child includes someone who wholly depends on you for support and is in your custody and control now, or was immediately before turning 19. Under paragraphs 2.53–56, a competing partner claim bars this claim if the couple were partners throughout 2025 and did not live apart because their relationship broke down. A marriage later in the year alone does not bar it.
- A parent or grandparent can qualify with `caregiver: false`. An adult child, grandchild, brother or sister needs dependence due to infirmity. For either caregiver claim, the dependence must be solely due to a mental or physical infirmity for a considerable time. A temporary illness or injury does not count. See [Schedule 5 pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) and folio paragraphs 2.40–56 for support, residence and competing claims.
- If this child turned 18 in 2025, keep them on the children list and leave their child disability section blank. Use adult care for their eligible dependant and caregiver claim. If anyone claims an amount for them on Saskatchewan line 58160 or 58120, choose neither on the children list. At net income of $21,440 or more, there is no amount on either of those lines. If nobody claims either amount, check whether you qualify for line 58210. A federal line 30425 claim alone does not prevent line 58210.
- A dependant who died after turning 18 can qualify. BrightTax stops for a partner’s death or a new separation in 2025, a year-end partner with an eligible dependant claim, required child support for that dependant, disputes, split claims and 51100 for a minor. For your or your partner’s qualifying child under 18, check 30500.

## How the amounts work

Start with the claimant’s [T1 line 30000](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), including any [income reduction](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) on page 3. Add **$2,687** on Schedule 5 line 51090 or 51100 for a caregiver claim. Subtract the other person’s whole-year line 23600 and floor at zero for 30300 or 30400. See the [split income check](#split-income-on-another-return) before using the result.

**30425.** With that addition and income above **$8,624** and below **$28,798**, subtract income from $28,798, cap at **$8,601**, then subtract 30300 or 30400. Floor both differences at zero. At either endpoint the difference cannot be positive. BrightTax leaves the worksheet blank there and shows calculated zeros inside the interval.

Income alone can reduce the first amount to zero without removing eligibility. Folio example 7 distinguishes eligibility from the amount. Paragraphs 2.38, 2.58 and 2.64–65 explain the difference and the exclusion of 30450. Page 4 row 4 subtracts the amount actually claimed. At $21,440 of income, for example, both ordinary amounts are zero and 30425 is $7,358.

**Saskatchewan.** [SK428 rows 11–16](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) subtract income from **$21,440**, with no caregiver addition. Keep the result between zero and **$19,491**. On [5008-D page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf) subtract 58160 on row 4 only for that adult, after capping row 3 at $13,986. Floor row 5 at zero. At income of $7,454 or less, 58160 covers the full $13,986 so neither 58200 nor 58400 adds anything. A [qualifying parent](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html) born in 1960 or earlier with $12,000 of income can give $9,440 on 58160 and another $4,546 on 58400. The checklist suggests checking that option without changing the choice.

**Minimum tax.** [T691 pages 5, 6 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) name none of these lines directly. Lines 30300, 30400 and 30425 enter row 84 and 33500. Part 1 row 98 takes half of 33800. Part 2 row 2 takes all of 35000, including any 34990 top-up. Saskatchewan amounts have no effect. A positive Part 5 row 11 stops the estimate.

## Split income on another return

Keep the person’s actual income entries, including line 23600. Check [Form T1206 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf), pages 1, 4, 5 and 7, checked 2026-12-24. Answer `questions.otherPersonSplitIncome` once for the claims below. Skip each person’s unclaimed or zero amounts. Answer yes if unsure about a remaining claim. BrightTax checks federal credits before reporting minimum tax because an adjustment can change whether it is owed. It checks all claims after Step 6 and gives no estimate if an adjustment could affect a positive claim.

**Chart A, page 4.** Check for a split income deduction on the other person’s line 23200. Page 7 adds it back on line 6. Folio paragraph 2.16 explains the exception for personal credits.

| Claim | Whose income to check |
| --- | --- |
| 30300 and 58120 | Partner |
| 30400 and 58160 | Eligible child or adult |
| 30425 | Partner or adult eligible dependant |
| 30450, 58200 and 58400 | Each dependant claimed |
| 45200 | Partner only, [Federal Worksheet page 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), row 1, column 2 |
| 45300 | Eligible partner only, [Schedule 6 page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), row 7, column 2 |

Chart A also names the Saskatchewan active families benefit (SK479 row 1, column 2), which BrightTax leaves on the checklist. Outside Saskatchewan it names Yukon 58170, BC 58175, Yukon 58180 and Ontario 58185, low-income tax reductions in NB, NS, PEI and NL, BC sales and renter’s credits, Ontario childcare, low-income and seniors care at home credits, and Manitoba family income.

**Charts B and C, page 5.** Check whether the person transferring the amount completed or needed Form T1206. For a child or adult disability transfer, add 8A to worksheet row 11 for 31800 and 33C to row 10 for 58480. For partner transfers, add 8A to Schedule 2 row 7 for 32600 and 33C to Schedule SK(S2) row 7 for 58640. BrightTax cannot make those adjustments.

**33199 alone stays available.** Neither chart lists it. The Federal Worksheet on page 7 takes the dependant’s own [T1 page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) row 109 on row 2, or row 113 for Quebec. Check the partner separately if the refundable supplement applies.
