# FHSA withdrawals in 2025

Issue #183, checked December 25, 2026. The saved forms below print (25). The [original contribution rules](fhsa-2025.md) still apply except as described here.

## Copying a T4FHSA

Leave `fhsa.withdrawals` out or null for no activity beyond the original entry. Otherwise enter `slips`, one object per 2025 slip, omitting blank boxes. Use an empty list for earlier activity alone. For example, a person with just a taxable withdrawal can enter `{"slips":[{"box22":"1000.00","box30":"100.00"}]}`. With no current or unused contributions, they can leave `fhsa.statement` null.

| [T4FHSA (25), pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4fhsa/t4fhsa-fill-25e.pdf) | Where the amount goes |
| --- | --- |
| 18 | Keep one total in `fhsa.contributions2025`. Never enter it again on a slip. |
| 20 | Schedule 15 Step 4, row 59 (68960). The slip identifies qualifying withdrawals. Only ask `sameAddress` for a positive total. It records tick 68965 without collecting an address. |
| 22 and own 26 | [Line 12905](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12905.html) includes box 22 and restricts box 26 to an amount that “relates to your own FHSA”. The slip says “Enter this amount on line 12905 of your return.” |
| 28 | [Line 12906](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12906.html) lists “Box 28 of all T4FHSA slips”. A bracketed amount entered with a minus sign gets a reminder about line 23200. Claiming it stops the estimate. |
| 30 | [T1 page 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) adds withholding to 43700 with the other slips. |

## What changes the deduction

[Schedule 15](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s15/5000-s15-25e.pdf) page 1 allows Step 4 alone. Steps 2 and 3 need current or unused contributions in the cases covered here. For an earlier opening, use the latest 2025 statement for rows 4, 15, 42, 44 and 52.

- Ask `firstQualifyingIn2024` when earlier activity can affect Steps 2 and 3. With any qualifying withdrawal, enter `contributionsAfterFirstQualifying` on 68940, all of box 18 if the first withdrawal was in 2024. Row 3 excludes these contributions from both rows 5 and 53.
- Use `statement.contributions2024` and `contributionsBeforeFirstQualifying2024` for rows 7 and 8. Ask for both when a first qualifying withdrawal in 2024 can make them differ. Otherwise row 9 is zero. Row 11 adds rows 9 and 10. Without designated withdrawals, row 12 remains zero.
- Add variable B on row 4 even after a taxable withdrawal. Row 40 is the lesser of rows 13 and 39. Deduct up to the lesser of rows 51 and 56 on line 20805. A smaller choice leaves the difference on row 58. Existing amounts are $8,000 on row 14 and $40,000 on row 46. The [CRA definitions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/definitions.html) cap FHSA carryforward at $8,000. Only 2023 and 2024 precede this return, giving at most $16,000 of prior annual limits.
- Box 22 does not change a 2025 Schedule 15 row. The CRA excess definition counts taxable withdrawals up to the time of each contribution. Check for excess **at any time** even when annual totals fit. For earlier taxable withdrawals, use `statement.participationRoom2025` when checking new contributions. Ask `priorTaxableWithdrawal` when the ordinary room check or a positive variable B needs an explanation. Without earlier taxable withdrawals, a positive variable B still stops the estimate. The checklist explains that future room can increase without raising the lifetime deduction limit.

## When the answer is yes or unsure

The activity question stops the estimate for excess amounts, designated withdrawals (38), RRSP transfers (32 and 34), designated transfers (36), other out-of-scope transfers, unreported amounts, successor holders and receipts after a death. Beneficiary boxes 24 and 26 would go to 12906. The filer must identify beneficiary status because box 26 alone cannot distinguish it. The existing [opening tests](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/opening-your-fhsas.html) cover age, residence and the main homes of the holder and their then partner, including homes abroad.

[Closing your FHSA](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/closing-your-fhsa.html) ends participation by December 31 of the year after the first qualifying withdrawal or the year the holder turns 71. The fifteenth anniversary cannot occur by 2025. Step 2 distinguishes an end in a **prior** year. A first qualifying withdrawal in 2023 stops the estimate. A first one in 2024 or a 1954 birth year still allows 2025. The new date in federal data is 1954-01-01.

Direct transfers between the holder’s FHSAs need no entry. [Transfers into your FHSAs](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/transfers-into-your-fhsas.html) says “If you make a direct transfer between your FHSAs, the transfer will have no immediate tax consequences.” [Withdrawals and transfers out](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/withdrawals-transfers-out-your-fhsas.html) says “Generally, you can directly transfer property from one of your FHSAs to another of your FHSAs without reducing your FHSA participation room.”

## Totals and minimum tax

T1 pages 3–8 add 12905 and 12906 through row 21 to 15000. Line 20805 enters 23300. Both paths affect 23400, benefit repayments, 23600, 26000, federal and [Saskatchewan tax](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf). Withholding affects 48200 and the final refund or balance. [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) pages 2–4 include net income in row 7 but exclude FHSA amounts from working income on row 5.

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1–10, names none of 12905, 12906, 20805, 43700 or Schedule 15. Part 1 row 1 uses signed taxable income through 23400, 23500 and 25700. Changes to 33800 and 34900 reach rows 98 and 99. Lines 40400 and 35000 reach Part 2 rows 1 and 2. Any change to 40500 reaches Part 3 row 7 and Part 4 row 11. Existing checks cover these paths. The withdrawal test gives positive Part 5 row 11 of $19,502.68 and no estimate.
