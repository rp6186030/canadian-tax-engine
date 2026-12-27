# Capital gains and losses for 2025

Issue #90 covers individually owned investments outside registered accounts. For [joint investments](joint-investments-2025.md), use your share of each amount and check your spouse’s or common-law partner’s separate accounts for superficial losses too. Enter `capitalGains: null` for no dispositions. Otherwise supply `dispositions` and confirm `meetsConditions`. Each entry needs a type (`shares`, `bonds` or `crypto`), `proceeds`, `adjustedCostBase` and `outlaysAndExpenses` in Canadian dollars. Enter zero explicitly. Enter capital gains dividends only on the T5.

## Sources checked 2026-12-23

I inspected the saved PDFs marked (25) and the 2025 edition of Guide T4037.

- [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf), pages 3–4. Subtract columns 3 and 4 from column 2 for each disposition. Total proceeds and signed results separately for shares and mutual fund units (13199/13200), bonds (15199/15300) and crypto-assets (15200/15301). Add the results on row 11 and include [T5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf) box 18 on 17400. Apply row 23’s **50%** once to the signed total on 19700. Row 24 uses the project’s nearest-cent rule, with ties away from zero.
- [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 2–3. Only a positive 19900 goes to 12700. A loss remains on 19900 with the carryforward and T1A instructions from Schedule 3 page 4. A negative 19900 also triggers a checklist reminder about carrying the loss forward. Line 26600 asks about total specified foreign property cost **over CAN$100,000 at any time**. The mandatory question includes property later sold. Sale proceeds and individual cost bases cannot establish that total.
- The [CRA’s T1135 examples](https://www.canada.ca/en/revenue-agency/services/tax/international-non-residents/information-been-moved/foreign-reporting/questions-answers-about-form-t1135.html) combine a foreign bank balance and foreign shares held at the same time. See also the [definition and exclusions](https://www.canada.ca/en/revenue-agency/services/tax/international-non-residents/information-been-moved/foreign-reporting/foreign-income-verification-statement.html).
- [Guide T4037](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html), definitions and chapters 1–3. For arm’s-length sales, unrelated parties generally act in their own interests. Convert proceeds at sale, each cost at acquisition and each expense when incurred, even if payment was later. Check average cost for identical properties and include crypto-asset exchanges.
- T4037 chapter 2, lines 9 and 10. A regular personal sale needs a gain after selling expenses and the $1,000 minimum adjusted cost base. Screen listed personal property gains and losses separately. Keep the catch-all for other reportable cases, including bad debts. The family question concerns investments given or sold to family or later sold after receipt from family.
- T4037 chapter 2, line 6. Screen annual net gains or losses over CAN$200 on foreign money itself. Treasury bills and stripped bonds are outside scope because interest must be separated before calculating a gain. The guide gives no separate rule for ordinary bonds traded between interest dates.
- T4037 chapter 5. Only a sale at a loss needs the superficial loss check. Both the acquisition or right to buy in the 30 calendar days before through 30 days after sale and ownership or purchase rights on day 30 after sale matter. Check affiliated persons and exceptions.
- [T5008](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5008/t5008-fill-25e.pdf), page 2. Box 20 can require adjustment. Use the separate negative box 21 entry below for the special sole-slip instructions.
- [T1206](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf), pages 1–3 and 6. The screen excludes listed share classes on designated exchanges, mutual funds and excluded debt. Ordinary crypto-assets fall outside the listed property types. Adults exclude gains unrelated to a relative’s business. For minors, at least one parent must have been a Canadian resident during 2025. Certain non-arm’s-length share gains, including through a trust, can become dividends. The question flags possible cases for review without deciding every exception.

Ownership, account and quick resale restrictions limit this item. Other reportable property, family investment transfers, donated securities, business trading, trading in options, reserves and deferrals need separate rules. Rows 13, 20 and 25 stay blank. Row 16 takes T3 box 21. Row 18 takes only the current [business investment loss reduction](business-investment-loss-2025.md). See [line 25300](other-year-losses-2025.md) for losses of other years. The [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) farm and small business credit on 61499 remains blocked.

## Superficial losses and slip entries (#289)

Sources checked 2026-12-26 against the 2025 forms and [Guide T4037](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html), chapter 5, Identical properties and Chart 1.

### Check each investment sold at a loss

Check your records for the period from 30 calendar days before the sale through 30 calendar days after it. Both endpoints and the sale date count. Check the adjacent year when needed. Did you or an affiliated person acquire the same or identical property or have the right to buy it in that period? At the end of day 30 after the sale, did you or an affiliated person still own the replacement or have the right to buy it?

Check joint holdings, automatic reinvestments, a spouse or common-law partner, corporations either of you controls and affiliated trusts. T4037 includes a trust and its majority-interest beneficiary or someone affiliated with that beneficiary. Check purchases by a TFSA, RRSP or FHSA as well. The registered plan exclusion for sales does not resolve who acquired a replacement. Ask the CRA if affiliation, identical property, overlapping sales or an exception in the guide is uncertain.

Use the existing amounts on each `capitalGains.dispositions[]` entry. On the sales page with replacement questions, `meetsConditions` confirms the common sale conditions and that every loss was checked. The person checks the dates and quantities. BrightTax does not match trades. Choose `superficialLoss` for each loss.

| Choice | What the person confirmed |
| --- | --- |
| `none` | One or both tests failed, including a replacement sold before the end of day 30 with no replacement or right left. The ordinary loss stands. |
| `fullSelf` | You acquired the whole replacement outside a registered plan. |
| `fullAffiliate` | An affiliated person, including a qualifying corporation or trust, acquired the whole replacement outside a plan. |
| `fullRegistered` | A registered plan acquired the whole replacement and you confirmed the affiliation and denial. |
| `partial` | Only part was replaced or retained. BrightTax stops. |
| `unsure` | You cannot establish the treatment. BrightTax stops. |

Only the three full choices take `replacementConfirmed`. A true answer confirms the date window, full replacement, ownership or rights to the full quantity at the end of day 30, and no exception. A false answer stops. For 100 sold and 40 bought back, the CRA material checked gives no partial calculation. Ask the CRA how much to claim and what to do with the remaining cost.

BrightTax preserves Schedule 3 columns 2 to 4 and shows zero in column 5 for a fully denied loss. The positive denied amount appears under **BrightTax superficial losses**, numbered by the sale’s position starting at 1. This extra row is a BrightTax presentation choice. It does not create a deduction or carryforward on 19900.

If you acquired the replacement yourself outside a plan, T4037 says you can usually add the denied amount to its cost. Keep a record and include it once. Recalculate your average cost at each purchase of identical investments, including identical fund units and identical investment crypto-assets. Check all T3 box 42 adjustments. Enter the revised `adjustedCostBase` of the units sold on a later sale, whether this year or next. Include eligible losses denied in an earlier year the same way. BrightTax never adds them automatically. For an affiliate or registered plan, the guide does not settle the buyer’s cost here. Ask the CRA before changing it.

### Slips

- [T4PS (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4ps/t4ps-fill-25e.pdf#page=2) and T4037 Chart 1 note 7. Enter each slip once as `t4psSlips: [{ "box34": "-30.00", "hasOtherAmounts": false }]`. Brackets mean a loss. Schedule 3 row 15 (17400) adds signed box 34 to T5 box 18 and T5013 box 151 before row 17 adds T3 gains. Answer yes for another money box, a Yes in box 40 or uncertainty. Those cases stop. Box 38 is already in 34 and needs separate foreign tax review. Boxes 40 and 41 can require RC359.
- [T5008 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5008/t5008-fill-25e.pdf#page=2). Enter `negativeT5008: { "box21": "-31.01", "soleSlipConfirmed": true, "capitalConditionsConfirmed": true }` separately. The slip directs $1 to 13199 and the negative amount exactly as printed to 13200. Leave box 20 and expenses out and never repeat the sale. The slip does not define “no other slips”. BrightTax requires confirmation that this is the person’s only tax slip, even counting unrelated slips, and checks other slip entries. It also refuses competing sales on those lines. Confirm an ordinary investment sale and a fully allowed capital loss. Business trades, options, short sales, possible denied losses and uncertainty stay outside this path.

### Existing files and scope questions

All new keys are optional. The existing sales question still excludes superficial losses on pages without replacement details. Existing yes answers to broad scope questions still stop the estimate. When the new entries are offered, use `SUPERFICIAL_LOSS_QUESTIONS`, `CAPITAL_SLIP_QUESTIONS` and `CAPITAL_SCOPE_INSTRUCTIONS` and ask the scope questions again. For `questions.capitalGains`, exclude only the covered slips entered above and converted losses entered on 25300 from the relevant refusal and catch-all lists. Keep registered purchases in the replacement check. For `questions.otherInvestmentIncome`, leave out T4PS slips fully covered by box 34. Keep all other reasons to answer yes, including other investment income. No app page has changed here.

## Sales after exercising employee options

[Guide T4037, Disposition of eligible securities](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) (checked 2026-12-25) puts qualified small business corporation shares on Schedule 3 Part 3 line 1. “In all other cases, report the transaction on line 4 of Part 3.” BrightTax accepts private company shares only when you acquired them through employee options and know they were not qualified small business corporation shares. Enter the sale under `shares`. If unsure, stop and check.

Selling soon after you exercise an employee option does not by itself mean you bought for quick resale. Include the purchase price and employment benefit for the shares sold only. Check the broker’s cost and the guide’s identical property rules before entering the adjusted cost base.

## Minimum tax

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1–8, reads 19700 on row 15 and T1 12700 on row 21. Foreclosures and repossessions (12400/15500), treaty exemptions (25600) and graduated rate estates are excluded, leaving rows 16–19 at zero. Row 20 equals row 15. Row 22 shows the magnitude of the difference. A negative row 15 forces zero on row 23. Otherwise the difference restores the untaxed remainder without rounding twice. It reaches rows 27, 44, 81 and 82. No separate adjustment is made for a denied loss, T4PS box 34 or negative T5008 box 21. The revised totals on 19700 and 12700 already account for them.

T1 12700 increases 15000 and can change 23400, 23600 and 26000 (T691 row 1), 33800 and 34900 (rows 98–99), and 40400 and 35000 (Part 2 rows 1–2). A positive Part 5 line 11 flows through the [minimum tax calculation](minimum-tax-2025.md). Tests also check [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) adjusted income versus working income, medical thresholds, the [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf) donation limit and the [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) basic personal amount reduction.
