# Farm losses for 2025

Issue #204. Checked 2026-12-25 against [T4002 chapter 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html), the [line 25200 instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25200-non-capital-losses-other-years.html) and the forms marked (25) below.

## This year’s loss

For one [sole-owner farm](farming-2025.md), [T2042](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) pages 3–4 add 9941 and 9942 to 9899 at 4C. The whole amount passes through 5A, 5B and 5C. Home costs cannot create or increase a loss. If 5C is negative, 7N, 7P and 9945 are zero and costs stay on 7O. Line 9946 keeps the actual signed result. A smaller [depreciation claim](farm-cca-2025.md) can reduce a loss.

Ask for `farming.lossType` only when 9946 is negative. Look at your own work and income. Think about farm income before and after expenses, money invested, cash flow, how much of the work you did, past and possible profit, and what you did to carry out your plans.

A bad year or a side job does not rule out Main. After a bad year, think about how you usually make your living. Do not choose Main if you usually live on another job or business and it took most of your time and effort in 2025. If farming is usually your living but other work took most of your time and effort in 2025, choose Unsure. If you usually live on another job but spend most of your time on the farm, choose Unsure. Review these points each year.

Chapter 5 considers all the factors together, asks whether other income was secondary and gives no hours threshold. [Archived IT-322R](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/it322r/archived-farm-losses.html) paragraph 1 says a chief source may be expected to provide the bulk of income or the centre of work routine and be the major preoccupation. It describes someone whose chief source is not farming as devoting the major part of their time and effort to other work. Paragraph 3 says the limit will not necessarily apply in a loss year if the farm was a chief source before and is carried on the same way. BrightTax asks the farmer to choose and sends uncertain cases to the CRA.

- `main` means farming was your livelihood, with any other income secondary. Deduct the whole loss.
- `restricted` means you ran a business for profit and can show that, but farming was not your main income source. Deduct the first $2,500 and half the rest, up to $17,500. The cap applies from $32,500. T4002 dates this maximum to tax years ending after March 20, 2013. Round the deduction once to cents.
- `personal` means no loss is deductible. Remove the personal activity and check any receipts with the CRA. An omitted answer, `null` or `unsure` with a loss also stops the estimate until you can tell which applies.

[T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) page 3 keeps gross income on 14099. In the guide’s $9,200 example, line 14100 is −$5,850 and [T1A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) Part 4 amount P is $3,350. Only a positive remainder needs P and the words “Section 31” beside 14099. You can carry it up to 3 years back or 20 years forward. The deduction in any year cannot be more than your net farming income for that year. Use Form T1A to request a carryback. If you sell farmland, check Guide T4002, Chapter 5. Unused restricted farm losses may reduce your capital gain.

T1A Part 2 uses only the deductible loss in B and H. With a farm loss, C is positive. G is positive if 23400 less 23500, 24400, 24900, 25000 and 25300 is negative. This stops the estimate because K flows to Part 3 N or L is positive. Neither P nor a deduction on 25200 enters this test. If the cash method leaves room on line 9941 after both inventory adjustments, the message suggests adding inventory to income and deducting it next year.

## Earlier years

Use `restrictedFarmLosses` separately from [ordinary losses](non-capital-losses-2025.md). For example, with $3,000 farm profit you can enter

```json
{ "restrictedFarmLosses": { "available": "5000.00", "claimed": "3000.00", "meetsConditions": true, "rentalOrResource": null } }
```

Use the CRA’s unused balance, oldest first. T4002 specifically permits 2006–2024 restricted losses, even though the general line page also mentions ten years. BrightTax does not calculate expiry. Confirm availability with the CRA if unsure. A positive claim cannot exceed either the balance or positive 14100. Zero, omission or a null group makes no deduction. Add both types of claims on 25200.

Keep your unused restricted farm losses by year. The deduction in any year cannot be more than your net farming income for that year. If you sell farmland, check Guide T4002, Chapter 5. They may reduce your capital gain. Check with the CRA before a loss expires.

## Other calculations

For a [commission job](t4-amounts-2025.md), T4 box 42 is already in wages. The commission limit on T777 expenses applies before checking whether the deductible farm loss leaves an amount to carry over.

The deductible loss reaches 15000 and 23600 through row 27. [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) page 6 floors Part 4 row 3 at zero. With wages, [Part 5](self-employment-2025.md#cpp-and-other-forms) starts with the prorated deductible loss and returns to Part 3a or 3b when rows 30 and 42 are both zero. Employment CPP is unchanged. [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) row 3, [T778](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) and [T929 row 4](disability-supports-2025.md) exclude losses from earnings. T929 row 5 uses net income before supports. Benefits and [T2222](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2222/t2222-25e.pdf) row 12 use the resulting net income.

[T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) Part 1 row 1 includes 14100 and 25200 through 23400 less 23500 and 25700. Row 8 note 4 covers only partnership tax shelters. Neither 14099 nor P is added back. Row 48 uses all of 25200. Test row 41 first at zero, then up to the total of claims whose `rentalOrResource` is yes or unknown. Row 49 copies 41 and row 50 subtracts it from 48. See the [bound](non-capital-losses-2025.md#minimum-tax) and [remaining rows](farming-2025.md#minimum-tax). A positive Part 5 line 11 still stops the estimate.
