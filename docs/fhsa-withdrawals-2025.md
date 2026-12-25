# FHSA withdrawals in 2025

Issue #183, checked December 25, 2026. The saved forms below print (25). The [original contribution rules](fhsa-2025.md) still apply except as described here.

## Copying a T4FHSA

If you have nothing to report for 2025, use `fhsa: null` even if you had an FHSA in an earlier year. For contributions alone, leave `fhsa.withdrawals` out or null. Otherwise enter `slips`, one object per 2025 slip, omitting blank boxes. Use an empty list for earlier activity alone. For example, a person with just a taxable withdrawal can enter `{"slips":[{"box22":"1000.00","box30":"100.00"}]}`. With no current or unused contributions, they can leave `fhsa.statement` null.

| [T4FHSA (25), pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4fhsa/t4fhsa-fill-25e.pdf) | Where the amount goes |
| --- | --- |
| 18 | Keep one total in `fhsa.contributions2025`. Never enter it again on a slip. |
| 20 | Schedule 15 Step 4, row 59 (68960). The slip identifies qualifying withdrawals. Only ask `sameAddress` for a positive total. It records tick 68965 without collecting an address. |
| 22 and own 26 | [Line 12905](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12905.html) includes box 22 and restricts box 26 to an amount that “relates to your own FHSA”. The slip says “Enter this amount on line 12905 of your return.” |
| 28 | [Line 12906](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12906.html) lists “Box 28 of all T4FHSA slips”. A bracketed amount entered with a minus sign gets a reminder about line 23200. Claiming it stops the estimate. |
| 30 | [T1 page 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) adds withholding to 43700 with the other slips. |

## What changes the deduction

[Schedule 15](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s15/5000-s15-25e.pdf) page 1 allows Step 4 alone. Steps 2 and 3 need current or unused contributions in the cases covered here. For an earlier opening, use the latest 2025 statement for rows 4, 15, 42, 44 and 52.

- Ask `firstQualifyingIn2024` when earlier activity can affect Steps 2 and 3. After a qualifying withdrawal, enter `contributionsAfterFirstQualifying` on 68940. Include all of box 18 if the first qualifying withdrawal was in 2024. When box 18 totals zero, skip this question or enter zero. Row 3 excludes these contributions from both rows 5 and 53.
- Use `statement.contributions2024` and `contributionsBeforeFirstQualifying2024` for rows 7 and 8. Ask for both when a first qualifying withdrawal in 2024 can make them differ. Otherwise row 9 is zero. Row 11 adds rows 9 and 10. Without designated withdrawals, row 12 remains zero.
- Add variable B on row 4 even after a taxable withdrawal. Row 40 is the lesser of rows 13 and 39. Deduct up to the lesser of rows 51 and 56 on line 20805. A smaller choice leaves the difference on row 58. Existing amounts are $8,000 on row 14 and $40,000 on row 46. The [CRA definitions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/definitions.html) cap FHSA carryforward at $8,000. Only 2023 and 2024 precede this return, giving at most $16,000 of prior annual limits.
- Box 22 does not change a 2025 Schedule 15 row. Before comparing contributions and RRSP transfers with room, subtract only the taxable withdrawals already made that year. Check for excess **at any time** even when annual totals fit. For earlier taxable withdrawals, use `statement.participationRoom2025` when checking new contributions. Ask `priorTaxableWithdrawal` when the ordinary room check or a positive variable B needs an explanation. Without earlier taxable withdrawals, a positive variable B still stops the estimate. The checklist explains that future room can increase without raising the lifetime deduction limit.

## Who can skip the activity list

Answer no to the whole list when there was no 2025 opening, contribution, entitlement after a death, T4FHSA slip or excess at any time in 2025, and no prior contribution left to deduct. For example, someone who bought in 2023, closed the account and has only a T4 for 2025 can skip the list.

## When the answer is yes or unsure

The activity question stops the estimate for excess amounts, designated withdrawals (38), transfers from an RRSP (32 and 34), designated transfers (36), transfers to someone else’s plan, unreported amounts, successor holders and receipts after a death. Beneficiary boxes 24 and 26 would go to 12906. The filer must identify beneficiary status because box 26 alone cannot distinguish it. The existing [opening tests](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/opening-your-fhsas.html) cover age, residence and the main homes of the holder and their then partner, including homes abroad.

[Closing your FHSA](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/closing-your-fhsa.html) ends participation by December 31 of the year after the first qualifying withdrawal or the year the holder turns 71. The fifteenth anniversary cannot occur by 2025. The earliest birth date in federal data is 1954-01-01. Step 2 distinguishes an end in a **prior** year. A first qualifying withdrawal in 2023 stops the estimate only if there is still something to report for 2025. A first one in 2024 or a 1954 birth year still allows 2025. Box 20 prompts a reminder to close by December 31 of the year after the first qualifying withdrawal, or earlier if the holder turns 71. Remaining property counts as income. Contributions after the first qualifying withdrawal are never deductible.

## Direct transfers

[Transfers between your own FHSAs](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/transfers-into-your-fhsas.html) need no entry and do not reduce your participation room. “If you make a direct transfer between your FHSAs, the transfer will have no immediate tax consequences.”

For a direct transfer to your own RRSP or RRIF, [CRA’s transfer instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/withdrawals-transfers-out-your-fhsas.html) say this generally “will not impact your unused RRSP deduction room or your unused FHSA participation room”. Without an excess, “you do not need to report the transfers out of your FHSAs into your RRSPs or RRIFs” ([CRA reporting guidance quoted in the review](https://github.com/rp6186030/canadian-tax-engine/issues/183#issuecomment-8071615637)). If you withdrew the money yourself and put it in another plan, enter the taxable withdrawal from box 22.

## Totals and minimum tax

T1 pages 3–8 add 12905 and 12906 through row 21 to 15000. Line 20805 enters 23300. Both paths affect 23400, benefit repayments, 23600, 26000, federal and [Saskatchewan tax](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf). Withholding affects 48200 and the final refund or balance. [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) pages 2–4 include net income in row 7 but exclude FHSA amounts from working income on row 5.

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1–10, names none of 12905, 12906, 20805, 43700 or Schedule 15. Part 1 row 1 uses signed taxable income through 23400, 23500 and 25700. Changes to 33800 and 34900 reach rows 98 and 99. Lines 40400 and 35000 reach Part 2 rows 1 and 2. Any change to 40500 reaches Part 3 row 7 and Part 4 row 11. Existing checks cover these paths. The withdrawal test gives positive Part 5 row 11 of $19,502.68 and no estimate.
