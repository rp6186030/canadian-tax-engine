# Moving expenses for a move to work — issue #88

Six invented 2025 Saskatchewan returns with listed comparisons. Each person is single,
born in June 1990, has no dependants, lived in Saskatchewan all year, moved once within
Canada in 2025 to work as an employee, and meets the CRA conditions. All costs were paid
in 2025, none is a cost the CRA says cannot be claimed, temporary living is 15 days at
most, and the vacant-home conditions are met where that entry is used.

| Case | T1-M row 26 | Row 28 | T1 21900 | Row 30 | T691 row 93 | Result |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 Every Part 4 row | $25,266.10 | $83,626.00 | $25,266.10 | $0.00 | $71,929.95 | Refund $9,459.94 |
| 02 Limited, carry forward | $38,035.60 | $29,801.00 | $29,801.00 | $8,234.60 | $39,250.00 | Refund $3,272.56 |
| 03 Part at the new location | $9,566.35 | $40,930.00 | $9,566.35 | $0.00 | $65,231.83 | Refund $899.52 |
| 04 Vacant home above the limit | $8,358.15 | $51,515.00 | $8,358.15 | $0.00 | $47,578.43 | Refund $2,522.73 |
| 05 Reimbursement and CWB | $3,385.50 | $33,695.00 | $3,385.50 | $0.00 | $32,154.75 | Refund $2,052.84 |
| 06 Bracket crossing, donation | $9,944.50 | $65,375.00 | $9,944.50 | $0.00 | $60,715.25 | Refund $3,042.38 |

## How the rows are named and which are listed

- Form T1-M rows use form `T1-M`, the printed row number and no part.
- T1-M rows 1 to 3 are not in `lines`: they are kilometres, not money or a count. Each
  description shows the distance check.
- Blank rows are left out: an entry of `0.00`, a subtotal that no filled row feeds, and
  row 25 when nothing was reimbursed. Row 30 is kept when it works out to zero.
- Schedule 8 and Form T2204 rows are not listed, because a move does not change them. The
  amounts that other forms copy from them are listed.
- Minimum tax is not listed. Each description shows T691 rows 56 and 93; every row 93 is
  below $177,882, so row 95 is zero.

## What each case shows

- **01:** All of T1-M Part 4 rows 4 to 30 are filled. The old home was owned on a leased
  lot, so there is both a lease cancellation and a sale. RPP and dues come off row 28.
- **02:** Row 28 limits the claim, so employment income nets to zero. $24,000 of interest
  is not eligible income and stays taxable.
- **03:** Two T4 slips; only the second is at the new location. Row 28 is $41,600.00 with
  none of line 22215 taken off and $40,930.00 with all of it. The claim is $9,566.35 both
  ways, so all of it is used, as the issue says. There is also a $78.72 EI overpayment.
- **04:** $7,412.36 of vacant-home costs becomes $5,000.00 on row 14. The distances,
  64.1 km and 24.1 km, are exactly 40 km apart (binary floating point gives slightly less).
  The home has not sold, so there are no selling or buying costs.
- **05:** $1,500.00 reimbursed and not in income comes off on row 25. Schedule 6 working
  income stays at gross employment income; only net income falls. Row 27 of Schedule 6 is
  $3,454.50 × 15% = $518.175, rounded to $518.18.
- **06:** Without line 21900, taxable income would be $65,375.00, above the $57,375
  federal threshold. With it, $55,430.50.

## Checks

The first pass used decimal arithmetic. A second scratch script read only the JSON inputs
and recomputed all 698 rows in integer cents and exact fractions, including the Schedule 8
and T2204 steps. It also checked for missing, extra and duplicate rows. Both follow the
half-up rounding in DECISIONS.md. Neither script is committed. No engine code for this
item and no engine output was used. These are preparer checks, not independent approval.

## CRA sources checked 2026-12-23

Saved 2025 copies, each printing "(25)": Form T1-M (pages 1 to 6), T1 5000-R (pages 3 to 8),
SK428, Schedules 6 and 9, Schedule 8 (pages 4 and 5), Form T2204, Federal Worksheet 5000-D1
(page 7, and the text of the interest worksheet) and Form T691 (pages 4 and 5, and the text
of pages 1 to 3).

- [Form T1-M](https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t1-m.html)
- [Line 21900](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-21900-moving-expenses.html)
- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf)
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)
- [Federal Worksheet, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf)
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)
- [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf)
- [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf)
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
