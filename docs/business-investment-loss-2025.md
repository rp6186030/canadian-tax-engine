# Business investment losses for 2025

Issue #208. Checked 2026-12-25. [Form T1436](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1436/t1436-25e.pdf) prints 2025 at the top right and “T1436 E” at the foot. The other forms below print (25).

## What to enter

- This section is only for shares of a small Canadian private company or a debt it owed you, including money you paid under a guarantee. Leave it blank for anything else. If you sold public shares, funds, ordinary bonds or crypto-assets in 2025, use the capital gains section.
- Use Canadian dollars.

Leave `businessInvestmentLoss` out or use `null` for none. A valid entry with a zero gross loss leaves the return unchanged. For example, someone with $2,500 of qualifying losses from sales could enter

```json
{ "businessInvestmentLoss": {
  "grossLoss": "2500.00", "priorDeductions": "800.00", "priorReductions": "300.00",
  "meetsConditions": true, "election": false
} }
```

- Enter qualifying losses as a positive total on row 16. For each, subtract adjusted cost base and selling expenses from proceeds. Use zero proceeds for a subsection 50(1) election. Enter each transaction once.
- Enter 0.00 if you never claimed a capital gains deduction. This is the deduction for the lifetime capital gains exemption. If you filed Form T664, check your 1994 return for a claim.
- Use [Form T1436](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1436/t1436-25e.pdf) row 7 **after** applying the factors on rows 1–6 and row 14 from earlier Schedule 3 reductions. Row 14 cannot exceed row 7, even with a zero gross loss.
- Keep the worksheet. Attach the eight details listed on page 2 for each loss. If any loss uses subsection 50(1), attach the signed election letter too. For a worthless share under the inactive insolvent company rule, check for business restarting within 24 months after year-end (folio 1.29–1.32).

## Conditions

Does every loss meet all the points below that apply to it? Answer no if unsure.
- You had a capital loss on shares of a small business corporation or a debt it owed you. Money you paid to honour a guarantee of its debts counts as a debt. Leave out registered accounts and denied losses, such as superficial losses.
- The company met both tests when you disposed of the investment or at some point in the previous 12 months. For an election, any time in 2025 counts.
  1. It was a Canadian-controlled private corporation.
  2. At least 90% of its assets by fair market value were used mainly in an active business run primarily in Canada by it or a related corporation, or were shares or debts of connected small business corporations, or both.
- For a debt owed by a Canadian-controlled private corporation that was still bankrupt when you disposed of the debt, it can instead have met both tests when it last went bankrupt. If it was insolvent, it can instead have met both tests when a winding-up order was made under the Winding-up and Restructuring Act. For an election, look at the end of 2025.
- For a guarantee, it can instead have met both tests when it took on the debt and again at some point in the 12 months before an amount first became payable under the guarantee. This works only if you paid someone at arm’s length.
- For a debt, you lent the money or gave the guarantee to earn income for yourself from a business or property, such as interest or dividends, and not just to help someone. If you own shares of the company, a loan or guarantee to give it capital generally counts, even at a low interest rate. Exempt income does not count. A debt you received for capital property sold at arm’s length also counts.
- If you sold or transferred the investment, you did so in 2025 at arm’s length. You and the buyer were unrelated and each acted in your own interest.
- If you did not sell or transfer it, you are making the election and answered yes to the election question. You still held the share or debt at year-end and did not receive it for selling personal-use property.
- For an election on a debt, you can show the entire unpaid balance became uncollectible in 2025.
- For an election on a share, one of these applies.
  1. The company went bankrupt in 2025.
  2. It was insolvent and a winding-up order was made in 2025 under the Winding-up and Restructuring Act.
  3. At year-end the company was insolvent and the share was worth nothing. Neither the company nor any company it controlled was doing business. You reasonably expected it to be dissolved or wound up without starting business again.
- For shares issued after 1995 that did not replace older shares, skip this point. For older shares, none was issued before 1972 or replaced one that was, unless you got it after 1971 from someone at arm’s length. Their cost was not increased under old subsection 85(4).

If you answer no, the estimate stops with this message.

> BrightTax can include only losses that meet the conditions. Take out any loss you know does not qualify. If you sold public shares, funds, ordinary bonds or crypto-assets, enter the sale in the capital gains section instead. If you are unsure about a loss, check it with the CRA. See Guide T4037 under Allowable business investment loss at https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html

### Why the timing matters

[CRA Folio S4-F8-C1](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-4-businesses/series-4-businesses-folio-8-losses/income-tax-folio-s4-f8-c1-business-investment-losses.html) paragraph 1.11 requires the company to **still be bankrupt at disposition** for the bankruptcy exception. The question spells this out because a past bankruptcy alone is insufficient. Paragraphs 1.12, 1.20 and 1.23 put a subsection 50(1) disposition at the end of the taxpayer’s year, December 31, 2025. The company’s own year-end can differ.

See [T4037, Definitions and chapter 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) for the company tests and allowable loss, and the same guide on the lifetime capital gains exemption and the 1994 election. The folio covers the asset test and lookback (1.15–1.19), election conditions (1.21), bad debts, guarantees and income purpose (1.33–1.46), and old shares (1.51–1.52).

## Where the loss goes

[T1 page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) gets $2,500 on 21699. Row 15 is $800 less $300. Row 17 takes the lesser of that $500 and $2,500. [Schedule 3 page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) subtracts $500 on 17800 before the 50% inclusion rate on row 23. Only a positive 19900 reaches 12700 and limits 25300. A net capital loss stays on Schedule 3. T1436 row 18 leaves $2,000. Row 19 applies 50%, so row 20 sends $1,000 to 21700. This reduces capital gains deduction room for 2025 and later years. [Farm land sales](farm-land-2025.md) can qualify for 25400. Line 25395 remains unsupported.

[Form T1A Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) includes 21700 in B. With a positive allowable loss, G is positive when 23400 less 23500, 24400, 24900, 25000, 25300, 25400 and the treaty exemption on 25600 is negative. BrightTax stops there. Lines 25200 and 25500 are outside B and E. With a [farm loss](farm-loss-2025.md), B includes only the deductible loss on 14100. The restricted amount on Part 4 P stays separate. A positive G with a deductible farm loss triggers the farm carryover stop.

[Form T778 page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) compares net incomes before 21400 and 23500, including 21700 only once. The loss affects adjusted net income for benefits, [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) and the [medical supplement](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) on page 9. Earned income, working income and [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) pensionable earnings stay unchanged. Taxable income feeds federal and [Saskatchewan tax](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf).

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) names neither 21699 nor 21700. The deduction reaches signed row 1 through 23400 with no add-back. Schedule 3 line 19700 and T1 line 12700 feed rows 15 and 21, changing rows 20–23 and potentially the Part 4 row 3 ceiling. Credits reach rows 98–99 and Part 2, where regular tax also changes. A positive Part 5 row 11 leads to [minimum tax](minimum-tax-2025.md).
