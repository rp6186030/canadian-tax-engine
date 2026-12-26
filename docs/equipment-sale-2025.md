# Selling farm or business equipment in 2025

Checked the CRA forms and guides below on 2026-12-25. For a [business](business-cca-2025.md), enter sales in `businessCca` for Classes 8, 12 and 50. For a [farm](farm-cca-2025.md), use only `farmCca` for sales in those classes and Classes 10 and 16. Enter the whole class once, even if you claim no depreciation.

```json
{ "businessCca": {
  "days": 365,
  "classes": [
    { "class": "8", "openingUcc": "100.00", "additions": "0.00",
      "dispositions": [{ "capitalCost": "200.00", "proceeds": "310.00", "sellingExpenses": "10.00" }],
      "hasPropertyAtYearEnd": false, "claim": null }
  ],
  "meetsConditions": true
} }
```

List each item separately. Use its cost before depreciation, the full price before fees or loan payments, without GST/HST or PST charged to the buyer, and the selling costs. For a [trade-in](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html), use the dealer allowance as proceeds and the full new cost as a purchase. For scrap with no payment, enter zero proceeds. Count fully depreciated items when answering whether anything remained at year-end. With no disposals, a business can omit both sale fields. An empty list also means none. If you never claimed depreciation on a class with a sale, use the total cost of everything you owned in it at the start of 2025, less recovered sales taxes, rebates and grants. This works only if you never deducted that cost as an expense, always used everything in the class only for the business or farm and had disposed of nothing in it before 2025. Otherwise ask the CRA for the opening balance.

[CRA folio S3-F4-C1, paragraphs 1.13 and 1.103](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html) explains the class balance and restrictions on terminal losses. [Guide RC4022](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4022/general-information-gst-hst-registrants.html) explains why GST/HST collected for the CRA is separate from the price.

## Where the amounts go

[T4002 Chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) caps each item's price less selling costs at its capital cost. In the example, Area D columns 3 and 5, total 9926 and Area A column 5 are all $200. Column 7 is the opening balance plus purchases less those capped proceeds, or −$100. That gives $100 of recapture even if other equipment remains. A positive balance with nothing left gives a terminal loss. Both leave columns 21 and 22 at zero.

| Statement and worksheet | Recapture | Terminal loss |
| --- | --- | --- |
| [T2125 pp. 2–3, 5–6, 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) | 8230 then 3O | 9270 |
| [T2042 pp. 2–3, 5–6, 8–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) | 9600 | 9790 |
| [T1163 pp. 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1163/t1163-25e.pdf) with [T1175 pp. 2–3, 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf) | 9575 in Total B | 9896 in Total E |

Enter only other amounts on these lines. Leave equipment sales out of 8000 and the farm commodity lists. [RC4060](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/rc4060/rc4060-25e.pdf) p. 69 says 9600. Use 9575 as printed on T1163 p. 3, T1175 note 3 and RC4060 p. 35. Round each capped amount to whole dollars for T1175. Keep cents for Schedule 3.

For continuing classes, 9925 totals purchases. Columns 14 and 16 reduce qualifying additions for column 17, down to zero. Under proposed rules in note 8, multiply the remainder by 1/2 for Classes 8, 10 and 16, zero for 12 and 9/11 for 50. Column 18 takes 50% of any positive remainder of 10 less 11, 12 and 5, zero here. Apply the [T4002 rates](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html) of 20%, 30%, 100%, 40% and 55% for 8, 10, 12, 16 and 50 respectively to column 19, prorated by days over 365 and capped at column 7. Amount ii totals claims for 9936.

[Schedule 3 pp. 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) needs each description and acquisition year. Include every full price in 13599, even for a sale with no gain. Line 13800 includes $310 − $200 − $10 = $100 here. A loss on one machine cannot reduce another gain. Combine with rental property and investment land on line 5. Personal homes keep their own calculation. Apply 50% once to 19700 for 19900. A positive result goes to [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) 12700. The business or farm profit including recapture affects [CPP](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) and [working income](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf). The taxable gain affects family net income but stays out of both earnings calculations and the farm program totals.

## Market value

Checked 2026-12-26 against [T4037, gifts and transfers below market value](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) and [T4002 pp. 73–74](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4002/t4002-25e.pdf#page=73). A sale to someone you did not deal with at arm’s length for less than market value can require market proceeds. The rule does not lower a higher sale price. BrightTax still excludes transfers to a spouse or common-law partner, a trust for either of you, or a corporation, partnership or trust either of you controls.

For an otherwise covered machine with $10,000 cost, $4,000 UCC, $8,000 market value, no fees and no other class activity, entering a $5,000 sale would show $1,000 recapture. Using market value gives $4,000 recapture. Answer No for this below-market sale. A $9,000 sale passes the price check and gives $5,000 recapture.

## When to stop

Answer no to the equipment statements if unsure. A zero claim cannot skip a sale. Separate rules apply to personal use in the class, land or buildings, Class 6 fences and dugouts, passenger and zero-emission vehicles, quota or goodwill, gifts, below-market sales to anyone you did not deal with at arm’s length, sales to your spouse or common-law partner or to a business either of you controls, insurance, foreclosures, repossessions, special transfers, replacement property deferrals and reserves. Ask the CRA if selling costs exceed the price, the cost for the gain differs from capital cost, or the class or purchase falls outside the linked worksheets.

[T4002 Chapter 6](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-9.html) directs pre-1972 property to T1105. The qualified farm or fishing property list covers qualifying real property, shares, partnership interests, Class 14.1 property and fishing vessels. Ordinary machinery here goes on line 5 under [T4037](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html). [Qualified farm land](farm-land-2025.md) has a separate calculation for line 25400.

## Minimum tax

[T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) uses 19700 on row 15 and 12700 on row 21. The difference goes through rows 20, 22–23, 27, 33–34, 44, 81–82 and 93. Rows 5–7 cover rentals only. Gross 13499, 13699, 13899 and 14099 have no separate adjustment. Net 13500, 13700, 13900 or 14100 and 12700 reach signed row 1 through 23400 less 23500 and 25700.

CPP deductions 22200 and 22215 enter rows 57–58. Changes to 21400, 21500, 21900 and 25500 reach rows 52, 55–56 and 62, then 63, 78 and 80. Prior losses retain their checks at 41–42 and 48–50. Row 87 takes 40% of any farm land deduction on 25400. CPP credits 30800 and 31000 affect 33800 on row 98. Donations on 34900 affect 99. Part 2 uses 40400 and 35000. Foreign credits on 40500 affect Parts 3–5. Neither 42100 nor 45300 has a separate adjustment. A positive Part 5 line 11 leads to [minimum tax](minimum-tax-2025.md).
