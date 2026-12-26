# AgriStability and AgriInvest farm income for 2025

Checked 2026-12-25 against [T1163 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1163/t1163-25e.pdf), [T1164 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1164/t1164-25e.pdf), [T1175 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf), [AGR-1 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/agr-1/agr-1-25b.pdf#page=2) and [Guide RC4060, 2025](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/rc4060/rc4060-25e.pdf). Page references below are to that guide.

## Which form to use

[Before you start](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4060/rc4060-02.html) and pages 25–26 direct a Saskatchewan participant with an allowable commodity to T1163. Count 2025 AgriStability interim payments and targeted advances. Supply-managed products alone do not qualify for AgriInvest. With no allowable commodity, use [T2042](farming-2025.md). If unsure, enter only `{ "agriPrograms": true }` under `farming` and check with the program office.

```json
{
  "farming": {
    "agriPrograms": true, "method": "cash", "income": { "9950": "13000.00" },
    "expenses": { "9960": "1800.00", "9665": "2000.00" },
    "inventory": null, "homeOffice": null, "meetsConditions": true
  },
  "agriInvest": { "fund2": "123.45" }
}
```

- Cover one Saskatchewan sole owner with a December 31 year-end. Tenants report only their crop share. Crop-share rent is rental income on T776 for tax purposes (page 34). A joint venture can affect program eligibility (page 27). Stop for joint ventures, partnerships, corporations, other farms (T1164), other businesses or provinces, T1139, method changes and livestock deferrals. They need separate calculations.
- Round each item on your commodity and program lists (pages 100–106). Copy Total A to 9950 and Total C including post-sale costs on 575 to 9960. BrightTax rejects individual codes and cannot check the classification. The example gives $13,000 − $1,800 − $2,000 = $9,200.
- Both expense groups count. Put AgriStability payments from AGR-1 box 14 on 9544 and repayments including negative box 14 on 9896 as positive costs. Box 15 needs separate review of debt or property cost. Check boxes 16–17 against your lists. Paid program fees go on 9807 (pages 34, 41 and 49).
- **Fund 2** goes to [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf#page=3) 13000 in cents, even without a farm. Use positive box 18 or the taxable amount on the annual statement once. Include withdrawn government contributions and interest. Exclude [your own Fund 1 deposits](https://agriculture.canada.ca/en/programs/agriinvest/resources/agriinvest-program-handbook). A withdrawal alone does not select T1163. Use `agriInvest: null` for none. A negative box 18 requires the unsupported deduction on 23200. Do not net it against positive withdrawals.
- Cash farms confirm that all T4A box 048 fees are included once. Custom feeding fees go in Total A (page 29). The fees cannot exceed 9950, 9601, 9611, 9614 and 9600 together, with $1.50 allowed for rounding in Total A. Include custom feeding costs in Total C (page 41).
- Accrual farms confirm fees earned in 2025, exclude fees reported earlier and keep a letter giving the earlier amount and year (page 10). Include stock changes by commodity code in Total A or Total C (pages 25 and 37), counted once. Either total may then be negative. Allowing a negative Total C is our reading of those pages. The guide does not state its sign explicitly.

## Order and limits

Round each printed amount on both forms once to the nearest dollar, with halves away from zero. Keep the vehicle charts in cents until 9819 and 9829. Leave other T1 amounts in cents.

1. T1163 gross 9959 is A + B from page 3 and goes to 14099. Expenses 9968 are C + D + E from page 4. Enter only the farm share in `homeOffice`, using the [usual keys](farming-2025.md) without `personalPart`. T1175 row 9 enters 9896 before 9969. Row 10 enters 9940.
2. Page 5 amount A is 9969 less 9940. For cash farms, 9942 is the lesser of the loss on **9969** and purchased stock. Use the [special animal valuation rules](farming-2025.md#inventory-and-profit) for horses and designated cattle. Limit optional 9941 to market value less that adjustment (pages 56–60). B is 9941 + 9942. C is A + B and goes to 9944. On a loss, add back the lesser of the loss and T1175 Total at 9934 and keep it for later. T2042 applies home expenses last, so the amounts carried forward can differ.
3. Transfer 9946 to 14100 subject to the [loss rules](farm-loss-2025.md). Page 89 allows the first $2,500 plus 50% of the rest, capped at $17,500 from $32,500 for a restricted farm. T1A Part 4 P is the remainder, available up to 3 years back or 20 forward against farm income.
4. Complete the program pages and AgriStability supplement separately. BrightTax leaves out benefits, deposits and fees. Pages 13–15 give June 30, 2026 without penalty and September 30, 2026 as the final program deadline with penalty. File the return showing the farm by then for eligibility. Normal filing and payment dates remain June 15 and April 30.

## Shared worksheets and sources

[2025 data](../data/2025/federal.json) adds only the two program deadlines. Use the existing `farmCca`, `businessCca`, `businessVehicle` and `restrictedFarmLosses` entries. Pass T1163 to the vehicle and equipment questions.

- T1175 Areas A–D keep the [farm classes and conditions](farm-cca-2025.md). Page 108 gives 10% for Class 6, 20% for 8, 30% for 10, 10.1 and 54, 100% for 12, 40% for 16 and 55% for 50. Prorate by days over 365 (page 65). Note 8 gives column 17 factors of 0 for 12, 9/11 for 50, 7/3 for 54 and 1/2 for the others. Tools under $500 can go on 9820 once (page 52). For Areas E and F and Classes 1, 3 and 6, see [farm buildings sold with land](farm-building-2025.md). Home CCA, quota, Part XVII and immediate expensing are outside these worksheets.
- Follow T1175 note 3 and page 35 for recapture on 9575 despite page 69 saying 9600. Gross income is the same. Terminal losses go on 9896. Leave these adjustments and current home costs out of the entered amounts.
- Use 9819 for running costs and 9829 for interest and leases as printed on T1163 and pages 52–53, despite page 54 mentioning 9819 for a lease. Page 53 says $10 a day through 2025 but its example uses $350 over 30 days and 366 days. Use [T2042 Chart B](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf#page=8) with actual days, $300 per 30 days for 2001–2023 purchases and $350 thereafter.
- RC4060 page 55 uses 85% of the higher of list price and floor, 5% GST plus [6% Saskatchewan PST](vehicle-cca-lease-2025.md) and a $1,000 refundable deposit test. The [vehicle rules](vehicle-cca-lease-2025.md) include the $61,000 Class 54 passenger ceiling and these lease amounts before tax.

| Lease starts | List floor | Per 30 days | Cost limit |
| --- | ---: | ---: | ---: |
| 2025 | $44,706 | $1,100 | $38,000 |
| 2024 | $43,529 | $1,050 | $37,000 |
| 2023 | $42,353 | $950 | $36,000 |
| 2022 | $40,000 | $900 | $34,000 |
| Earlier | $35,294 | $800 | $30,000 |

## Minimum tax

[T691 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) names 14100 in Part 1 row 8 note 4 only for partnership tax shelters. Rows 8 and 11 stay zero. Neither 14099, T1A P nor any T1163 or T1175 amount has a separate adjustment. Farm depreciation does not enter rental rows 5–7.

T1 13000 and deductible 14100 enter signed row 1 through 23400 less 23500 and 25700. Prior losses on 25200 affect 41 and 48–50. Changes in deductions on 21400, 21500, 21900, 22200, 22215 and 25500 reach 52, 55–58, 62, 63, 78 and 80. Credits on 33800 and 34900 affect 98–99. Part 2 uses 40400 and 35000. Foreign credit changes on 40500 reach Parts 3–5. [Tests](../tests/engine/agri-programs.test.ts) hold row 98 at $1,172.94. At $1,172.95 on row 97 the cent due on Part 5 line 11 stops the estimate.
