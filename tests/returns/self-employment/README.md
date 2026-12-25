# 2025 Saskatchewan self-employment returns

These eight invented returns use `compare: listed` and show the working from
T2125 through T1 row 167. Each person is single, age 35, and lived in
Saskatchewan throughout 2025. Each has one sole proprietorship, no dependants,
and a December 31 year-end. No one elects to pay additional CPP or joins the EI
program for self-employed people.

T2125 starts at line 8000 because the entry supplies adjusted sales or fees.
The figures for Parts 3A and 3B would require the original sales and adjustments.
Business inventory costs and operating wages are separate. Form rows use the
printed five-digit code where the row has one, including 50339, 50340 and 50341
in Schedule 8 and 38108 and 38110 in Schedule 6. Other entries use the printed
row number or letter. Blank rows are omitted. Calculated zeros are kept.
Percentage results are rounded to cents under DECISIONS.md. The Schedule 8
Part 5 row 20 multiplier stays exact until the resulting amount is rounded.

| Return | What it covers | Result |
| --- | --- | ---: |
| 01-freelancer-no-t4 | Professional fees, other operating income, the 50% meals limit and Schedule 8 Part 4 | $11,643.66 owing |
| 02-shop-cost-of-goods | Six inventory and direct cost entries give $99,900.00 in cost of goods sold. Self-employment uses both CPP tiers. | $60,685.53 owing |
| 03-t4-under-first-maximum | Schedule 8 Part 5 applies the remaining $500.00 exemption to commission income. | $11,150.24 owing |
| 04-t4-over-first-maximum | The T4 has both a CPP shortfall and excess CPP2. After a $16.00 second-tier charge on the side income, $9.90 is still refundable on line 44800. | $1,812.19 owing |
| 05-home-office-limited | The dedicated office occupies 10% of the home. The $819.69 claim uses the available income, leaving $530.78 at T2125 row 7O. | $0.00 |
| 06-loss-against-pay | The $2,500.00 business loss reduces net income. Footnote (2) to Schedule 6 keeps working income at $29,500.00. Schedule 8 returns to Part 3b. | $2,489.26 refund |
| 07-low-income-workers-benefit | Schedule 6 takes $6,300.17 of business profit as working income. The $891.05 basic benefit exceeds the CPP payable. | $557.83 refund |
| 08-cpp-owing-no-income-tax | The full-time student has zero federal and Saskatchewan income tax. The entire balance is CPP on line 42100. | $190.40 owing |

Return 04 uses a T4 with an intentionally uneven CPP deduction. Its $32.00
CPP2 excess covers the $14.10 first-tier shortfall, leaving $17.90 to offset
self-employment contributions. Part 5 row 20 is $67,799.99 when the printed
multiplier is applied to $4,034.10. Row 30 therefore holds $0.01 and row 42
holds $199.99. Their contribution amounts round to $0.00 in the first tier
and $16.00 in the second. Rows 52 through 56 show how CPP2 restores the
employment base credit.

## Minimum tax

T691 Part 1 row 1 starts with T1 line 26000. With no applicable adjustments
before the CPP deductions, rows 12, 13, 27, 33, 34, 44 and 81 carry that
amount forward. Row 57 takes T1 line 22200 and row 58 takes T1 line 22215.
The sum carries to rows 63 and 78. Row 80 takes 50% of row 78. Add it to
row 81 on row 82 and carry through rows 83 and 93. There are no dividend or
capital gains adjustments on row 92. Row 94 is the printed exemption of
$177,882.00. Row 95 subtracts it from row 93 and floors the result at zero.
In return 02, row 93 equals the exemption exactly. All eight stop at row 95
with zero minimum tax, so SK428 has no additional minimum tax on row 68.

Amounts below are in dollars. A dash marks an empty CPP deduction. Negative
T1 row 167 amounts are refunds.

| Return | 1 / 81 | 57 | 58 | 63 / 78 | 80 | 82 / 93 | 95 | T1 167 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 45064.42 | 3104.49 | — | 3104.49 | 1552.25 | 46616.67 | 0.00 | 11643.66 |
| 02 | 175129.95 | 5504.10 | — | 5504.10 | 2752.05 | 177882.00 | 0.00 | 60685.53 |
| 03 | 44823.52 | 3086.50 | 0.00 | 3086.50 | 1543.25 | 46366.77 | 0.00 | 11150.24 |
| 04 | 74366.00 | 8.00 | 826.00 | 834.00 | 417.00 | 74783.00 | 0.00 | 1812.19 |
| 05 | 0.00 | 0.00 | — | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| 06 | 26740.00 | — | 260.00 | 260.00 | 130.00 | 26870.00 | 0.00 | -2489.26 |
| 07 | 6105.56 | 194.61 | — | 194.61 | 97.31 | 6202.87 | 0.00 | -557.83 |
| 08 | 4988.81 | 111.20 | — | 111.20 | 55.60 | 5044.41 | 0.00 | 190.40 |

## Sources and checks

The saved forms were checked for the printed `(25)` edition on 2026-12-24.

- [T2125](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf), pages 2–4.
- [Guide T4002, chapter 2](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-4.html) for commission income and inventory, and [chapter 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-5.html) for ordinary business meals and home expenses.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 1 and 3–11.
- [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), pages 1–5.
- [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8, and [Federal Worksheet 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 7.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1–5.

A separate Python script recalculated the 1,271 money entries and eight
month counts using integer cents and exact fractions. It also checked the
T691 table. The typecheck and 29 format tests passed. Comparison with the
engine and independent review remain pending.

Coordinator note (2026-12-24): T2125 rows no longer name their part, and Schedule 8 and Schedule 6 rows use their printed row numbers, as in the other folders. Return 06 no longer lists Schedule 8 Part 5: issue #104 decided that a business loss skips that part. No amount that remains was changed, and the balance is the same.
