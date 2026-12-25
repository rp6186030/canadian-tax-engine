# 2025 Saskatchewan business vehicle returns

These six invented returns use `compare: listed`. Each filer was a Saskatchewan
resident throughout 2025, had one sole proprietorship with a December 31 year-end,
and had no dependants. Return 06 uses the truck owner's return and the spouse's
whole-year net income. The spouses lived together at year-end, and the filer
supported the spouse and is the only one claiming the spouse amount. Return 05
uses a dedicated office that is the consultant's principal place of business and
takes up 10% of the home.

Chart A uses business kilometres divided by total kilometres, multiplied by
shared costs and rounded once to cents. Business parking and supplementary
business insurance are added in full. The two Chart B cases divide the applicable
monthly limit by 30 and multiply by the number of days before rounding. Truck
interest goes directly to Chart A row 4. The truck seats two and was used
mainly to carry tools and materials to earn income.

The JSON shows the work from T2125 through each filer's T1 refund or balance.
T2125 chart rows have no `part`, and kilometres use `count`. Adjusted sales or
fees start at line 8000. Blank fields and subtotals with no filled inputs are
omitted. Calculated zeros are kept, with T1 line 42200 left blank as requested.

| Return | Coverage | Line 9281 | T1 result |
| --- | --- | ---: | ---: |
| 01-freelancer-running-costs | Fuel, insurance, licensing, maintenance and roadside assistance. | $3,034.15 | $11,471.85 owing |
| 02-shop-2024-interest-limit | A 2024 zero-emission passenger vehicle. Chart B limits $5,600.08 of interest to $4,258.33 for 365 days. Chart A includes charging costs. | $5,061.55 | $38,287.53 owing |
| 03-commission-pre-2024-interest | A 2022 passenger car. Chart B limits $1,030.01 to $1,030.00 for 103 days. Chart A adds $233.15 of parking and $318.37 of supplementary insurance after allocating shared costs. | $4,269.83 | $16,710.74 owing |
| 04-vehicle-turns-profit-to-loss | The business's $1,970.00 profit before vehicle costs becomes a $510.00 loss against wages. Schedule 8 Part 3b calculates employment CPP. | $2,480.00 | $972.66 refund |
| 05-vehicle-lowers-home-office-limit | Vehicle costs reduce 5D from $1,800.27 to $594.22. Row 7N limits the claim to $594.22 and row 7O carries $855.78 forward. | $1,206.05 | $0.00 |
| 06-truck-with-spouse | The full $5,680.37 interest expense enters the truck's shared costs before allocation. With $12,000.00 of spouse net income, T1 line 30300 is $4,129.00 and SK428 line 58120 is $9,440.00. | $11,542.66 | $11,235.44 owing |

## Minimum tax

T691 Part 1 row 1 starts with T1 line 26000. With no earlier adjustments, the
amount carries through rows 12, 13, 27, 33, 34 and 44 to row 81. Row 57 takes T1
line 22200 and row 58 takes line 22215 when present. Their sum goes to rows 63
and 78. The vehicle loan interest is part of T2125 line 9281. Row 64 applies to
interest included on T1 line 22100, which is blank. Row 80 takes 50% of row 78.
Rows 82 and 83 carry the sum of rows 80 and 81 to row 93 because row 92 is blank.
Row 95 subtracts the printed exemption on row 94 and floors the result at zero.
All six stop at row 95, so there is no additional minimum tax on SK428 row 68.

Amounts are in dollars. A dash marks a blank field. A negative T1 row 167 is a refund.

| Return | 1 / 81 | 57 | 58 | 63 / 78 | 80 | 82 / 83 / 93 | 94 | 95 | T1 167 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 44593.18 | 3069.29 | — | 3069.29 | 1534.65 | 46127.83 | 177882.00 | 0.00 | 11471.85 |
| 02 | 118115.91 | 5504.10 | — | 5504.10 | 2752.05 | 120867.96 | 177882.00 | 0.00 | 38287.53 |
| 03 | 58500.79 | 4108.07 | — | 4108.07 | 2054.04 | 60554.83 | 177882.00 | 0.00 | 16710.74 |
| 04 | 45811.46 | — | 432.54 | 432.54 | 216.27 | 46027.73 | 177882.00 | 0.00 | -972.66 |
| 05 | 0.00 | 0.00 | — | 0.00 | 0.00 | 0.00 | 177882.00 | 0.00 | 0.00 |
| 06 | 48305.57 | 3346.57 | — | 3346.57 | 1673.29 | 49978.86 | 177882.00 | 0.00 | 11235.44 |

## Sources and checks

Checked the saved CRA PDFs and their printed `(25)` marks on 2026-12-24.

- [T2125, pages 2–4 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf).
- Motor vehicle and business-use-of-home expenses at lines 9281 and 9945. [Guide T4002, chapter 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-5.html).
- [Schedule 8, Parts 2, 3 and 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [T2204, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf).
- [T1, pages 1 and 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [Federal Worksheet 5000-D1, page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf).
- [Schedule 5, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), [SK428, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf).
- [T691, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).

A separate Python check recalculated 822 money entries, 18 counts and all six
T691 proofs from the inputs using integer cents and exact ratios. The fixture
format tests and type checks passed. Engine comparison is pending integration.

Coordinator note, 2026-12-24: in return 04, three Schedule 8 Part 3 rows now use the printed row number (1, 8 and 21) instead of the five-digit code, like the other returns. No amount changed.
