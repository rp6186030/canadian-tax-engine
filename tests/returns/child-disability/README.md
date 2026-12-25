# 2025 Saskatchewan child disability returns

Six invented returns for [issue #139](https://github.com/rp6186030/canadian-tax-engine/issues/139).
Each filer and child lived in Saskatchewan throughout 2025. Each child was
under 18 at year-end, lived with the filer or couple, and relied on them
for support. The children whose disability amounts are used have approved
Forms T2201. The claims involve no support payments, competing claims or
attendant or establishment care claimed as medical expenses. The parents
in the single-parent cases maintained homes for their children. No one
received a special allowance for a child.

Each JSON gives a working for every listed line through the refund or balance
owing. The `5000-D1` entries with a `Child 1` or `Child 2` part are the
Federal Worksheet for line 31800. The corresponding `5008-D` entries are
Worksheet SK428 for line 58480. The child number follows the order of
`dependentChildren`. Printed five-digit codes take precedence over row
numbers. The child counts on T1 and SK428 are integers. Monetary results
are rounded to the nearest cent, half up. Calculated zeros are included
and blank fields are omitted. T778 box 67954 is informational and is left
out under issue #132. These returns have no Canada workers benefit or
Saskatchewan active families benefit claim.

| Return | T1 30500 | T1 31800 | SK428 58480 | T1 21400 | T1 32600 | Outcome |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 01 Single parent, full transfer | $2,687.00 | $16,052.00 | $27,972.00 | — | — | $1,127.06 refund |
| 02 Care reduces both supplements | — | $14,515.75 | $26,248.75 | $7,800.25 | — | $6,600.00 refund |
| 03 Couple, two transfers | $5,374.00 | $26,190.00 | $49,842.99 | $9,378.01 | — | $4,305.17 refund |
| 04 Child uses part of both amounts | $2,687.00 | $8,180.25 | $23,462.25 | — | — | $5,086.40 owing |
| 05 Child care, Part C | — | — | — | $6,175.00 | — | $1,488.45 refund |
| 06 Partner's caregiver amount | — | — | — | — | $1,316.00 | $15,167.17 owing |

- In return 01, Schedule 5 row 5 gives $16,129.00 on T1 line 30400. The
  caregiver amount goes on T1 line 30500. The child had no taxable income
  or care expenses, so the full base and supplement transfer for both credits.
- Return 02 deducts daytime care costs of $5,000.25 for Child 1 and $2,800.00
  for Child 2, who was born in 2020. The first child's costs exceed the
  federal threshold by $1,536.25 and the Saskatchewan threshold by $1,723.25.
  On T778, the line 67960 and row 1 limits add to $19,000.00 on row 4.
  The receipts limit on row 5 sets the single parent's deduction.
- In return 03 the lower-income spouse claims both children on line 30500,
  SK428 line 58210 and the disability transfer worksheets. The filer deducts
  $9,378.01 of eligible daytime care, all for Child 2. Child 1 transfers the
  full amounts. Child 2's federal supplement on worksheet row 6 is $0.00,
  while Saskatchewan row 6 is $7,884.99. The per-child Saskatchewan cap
  applies on worksheet row 7 before the amounts are summed for line 58480.
- Return 04's child has $24,000.75 of taxable interest and no deductions or
  credits before the disability amount besides the basic personal amounts.
  The Federal Worksheet caps the transfer at row 12, $32,181.00 less $24,000.75.
  Worksheet SK428 caps it at row 11, $47,463.00 less $24,000.75. The child's
  income reduces lines 30400 and 58160 to zero. Schedule 5 page 6 allows line
  30500 when the child's income is too high for line 30400.
- Return 05 has one child with an approved T2201 and a younger child born in
  2021. Row 1 and line 67960 give a $19,000.00 limit. Part C row 10 is $475.00,
  row 11 uses 10 weeks of the lower-income spouse's qualifying full-time study,
  and row 12 uses three separate months of qualifying part-time study. Line
  67980 gives $6,175.00, which is below row 7. The lower-income spouse deducts
  the remaining $5,825.00 and has net income of $41,730.00 after the deduction.
  The filer claims only the child care deduction for these children.
- In return 06 the spouse has $17,500.00 of taxable interest and claims
  $2,687.00 on line 30500 for the child. Schedule 2 starts with that full
  amount on line 35300. Line 36100 gives $1,371.00 after the spouse's basic
  personal amount, leaving $1,316.00 on row 13 for the filer's line 32600.

## Form T691 minimum tax

Part 1 row 1 takes T1 line 26000. With no adjustments in the first sections,
that amount carries through rows 12, 13, 27, 33, 34, 44 and 81. Row 52
takes the T1 line 21400 child care deduction and carries it through rows
53 and 54. Row 58 takes the T1 line 22215 enhanced CPP deduction. Row 63
adds the amounts on rows 54 and 58, row 78 carries that sum, and row 80
takes 50%. Row 82 adds rows 80 and 81 and carries to row 83. There is no
row 92 adjustment, so row 93 carries row 83. Row 95 subtracts the
$177,882.00 exemption on row 94 and floors the result at zero. The form
stops there for all six filers.

Amounts below are dollars. A dash marks an empty row.

| Return | Rows 1, 44, 81 | Rows 52–54 | Row 58 | Rows 63, 78 | Row 80 | Rows 82, 83, 93 | Row 94 | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 62,000.00 | — | — | — | — | 62,000.00 | 177,882.00 | 0.00 |
| 02 | 51,634.75 | 7,800.25 | 565.00 | 8,365.25 | 4,182.63 | 55,817.38 | 177,882.00 | 0.00 |
| 03 | 57,976.99 | 9,378.01 | 645.00 | 10,023.01 | 5,011.51 | 62,988.50 | 177,882.00 | 0.00 |
| 04 | 54,000.75 | — | — | — | — | 54,000.75 | 177,882.00 | 0.00 |
| 05 | 61,180.00 | 6,175.00 | 645.00 | 6,820.00 | 3,410.00 | 64,590.00 | 177,882.00 | 0.00 |
| 06 | 73,500.00 | — | — | — | — | 73,500.00 | 177,882.00 | 0.00 |

## CRA sources

Checked the saved official forms and their printed `(25)` edition marks
on **2026-12-24**. A separate exact-arithmetic script recalculated the amounts
from the fixture inputs and checked the T691 workings above.

- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8.
- [Federal Worksheet, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 1, 6 and 7.
- [Schedule 5, 5000-S5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), pages 2–4 and 6, and [Schedule 2, 5000-S2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s2/5000-s2-25e.pdf), page 1.
- [SK428, 5008-C](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3, and [Worksheet SK428, 5008-D](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), page 2.
- [T778](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf), pages 1–4.
- [Schedule 8, 5000-S8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 4–6, and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Part 1, pages 1–5.
- [RC4064 Disability-Related Information 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4064/disability-related-information.html).

Coordinator note, 2026-12-24: return 06 was missing one entry, the partner's SK428 line 58210. It is blank on their return, so 0.00 was added. No amount changed.
