# Spousal RRSP and RRIF withdrawals for 2025

Checked December 25, 2026 against the 2025 CRA forms and [Guide T4040, chapter 5, pages 36–37](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4040/t4040-25e.pdf). BrightTax estimates one return at a time.

## Who reports what

Mark a slip as spousal if [T4RSP](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rsp/t4rsp-fill-25e.pdf) box 24 says yes or box 36 is filled in, or [T4RIF](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rif/t4rif-fill-25e.pdf) box 26 says yes or box 32 is filled in. Never enter the number in box 36 or 32. For a spousal RRIF enter box 24, using `null` for blank. Box 16 already includes this excess.

- **You received the slip.** With a current partner and a positive spousal T4RSP box 22 or T4RIF box 24, enter that partner’s contributions to all your RRSPs in each calendar year from 2023 through 2025 under `spousalPlan.received`. Exclude former partners. Use `0.00` for zero. If all three are zero, report the full payments. Otherwise complete [Form T2205](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2205/t2205-25e.pdf).
- **Your partner received the slip.** Copy your share from their form into `spousalPlan.line10` and `line21`, using zero for either blank. Leave their slips and tax deducted off your return. You can have both roles.
- **No form needed.** Report the whole payment if you have no current partner under the [supported marital statuses](partner-2025.md). Regular RRSP annuities and the RRIF minimum alone need no form. T4RSP boxes 27 and 25 go to [Schedule 7 Part E](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf). Leave `received` null with no withdrawal to check. Use `spousalPlan: null` if neither role applies.

## How the form works

Leave `prior` null if the contributor reported no withdrawals for 2023 or 2024. Otherwise enter the unused 2021 and 2022 balances at the start of 2023 and each year’s attributed income. Use contributions oldest first. Drop 2021 before 2024. Only amounts used from 2023 and 2024 reduce available contributions. In the page 2 example, $5,000 used $3,000 from 2022 and $2,000 from 2023. Page 2 calls the $2,000 “line 5”. [Issue #234](https://github.com/rp6186030/canadian-tax-engine/issues/234) follows page 1 and the heading “Lines 7 and 18”. Line 7 is $2,000 and line 5 is the 2025 withdrawal of $4,000.

1. Line 10 takes the lesser of spousal box 22 withdrawals and contributions still available. Line 11 keeps the balance. Each person reports their share on [T1 line 12900](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf).
2. Line 18 also uses up line 10. Line 21 takes the lesser of spousal RRIF excesses and contributions left. Line 22 keeps the rest of all spousal box 16 payments, including minimums. Each person uses 11500 if 65 or older at year-end, otherwise 13000. Only the slip holder claims the withholding on 43700 before any pension split.
3. [Federal Worksheet page 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) includes both partners’ respective 11500 shares, with a $2,000 credit base limit. RRSP withdrawals do not qualify. [SK428 row 33](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) caps the amount at $1,000. [T1032](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf) starts with worksheet row 8 and allows up to 50% after adjustments. Stop if the person transferring pension income moved a RRIF share to their partner and the affected slip has withholding. Line 35 gives no allocation for that case.

Use the updated 23600 on both returns after T2205 and any split. Check OAS recovery on worksheet page 2, [Schedule 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) and [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf). These withdrawals change net income and leave working income unchanged. Both partners keep a copy of T2205 or attach it on paper.

BrightTax stops for spousal SPP amounts, FHSA and other direct transfers, qualifying annuity purchases, deregistration, non-residence, different partners’ forms, a current couple living apart due to breakdown when paid, or a refund needing T746. Lines 2, 4, 12 and 14 stay blank. T4RSP box 20 also stops for the unused contribution refund. Check T746 for a possible deduction on 23200. Death in 2025 rules out T2205 but still requires the existing partner status review.

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) has no separate adjustment. Income reaches Part 1 row 1 through 23400 less 23500 and 25700 before floors. Credits including 31400 reach row 98 through 33800 and donations reach row 99 through 34900. Part 2 uses 40400 and 35000. Part 3 row 15 goes to Part 5 row 4. A positive Part 5 row 11 stops the estimate before provincial tax or withholding.
