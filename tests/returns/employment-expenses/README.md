# Salaried employment expenses for 2025

These seven invented Saskatchewan returns use `compare: listed`. Each person
is single, age 35, resident in Canada throughout 2025 and has no dependants.
The jobs are CPP and EI exempt. Printed zeros in boxes 24 and 26 mean we use
zero earnings for T2204 and Schedule 8. No one elects additional CPP. The
returns assume a signed T2200, required expenses paid in 2025 and no recovery
except the vehicle amounts on row 31. No one claims a GST/HST rebate or CWB.
The medical claimant was a full-time student at a designated institution
for more than 13 weeks.

T777 uses printed row numbers. Rows 18 and 19 are kilometre counts and row 20
is an exact ratio. Only row 30 rounds the employment share to cents. Blank
claims are omitted. For example, 03 has no entries above row 15 and uses zero
for that subtotal. A calculated zero such as row 55 in 03 stays in the list.

- **01** combines parking away from the usual workplace, supplies and work calls.
- **02** uses 4,000 of 12,000 km. Subtract the reimbursement after allocating costs.
- **03** uses a dedicated office occupying 12.35% of the home. The full amount fits.
- **04** has two jobs. Only the $1,500.00 job requires the office. Supplies leave
  $1,380.00 of room on row 53. Row 55 keeps $1,158.08 for future years.
- **05** includes every category, with all pension contributions and union dues
  from that job. Row 52 adds row 15 once to the related deductions.
- **06** has eligible unreimbursed medical bills for a single 12-month period
  ending in 2025, with receipts and no previous claim. There is no wage-loss
  income. On 5000-D1 page 9, $4,800.00 less $410.01 leaves $4,389.99.
  Even with a positive 33200, this misses the $4,390.00 minimum by one cent.
  Skip the supplement worksheet and leave 45200 blank.
- **07** moves from $58,000.00 to $57,250.00 across the $57,375.00 federal
  threshold. Saskatchewan stays in its second bracket.

## Minimum tax

T691 Part 1 starts with T1 line 26000. With no intervening adjustments, rows
1, 12, 13, 27, 33, 34, 44 and 81 agree. Union dues on row 51 flow through
53 and 54 to 63. Pension contributions on 20700 stay deducted. Row 68 has
no property expenses. Row 69 takes 22900. Only legal fees on 71 contribute
to row 76 (67926). Row 77 subtracts 76 from 69. Add 63 and 77 on row 78,
then take 50% on row 80. Add row 81 to get 82 and carry to 83. With no
row 92 adjustment, 93 equals 83. Subtract the $177,882.00 exemption on 94
and floor at zero. Row 95 ends the minimum tax calculation in every case.

Amounts are in dollars. Zeros in the proof include empty operands. The last
column is the signed T1 result, with refunds shown as negative amounts.

| Return | 1 / 81 | 51 / 63 | 69 | 71 / 76 | 77 | 78 | 80 | 82 / 93 | 95 | T1 167 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01-supplies | 47583.41 | 0.00 | 416.59 | 0.00 | 416.59 | 416.59 | 208.30 | 47791.71 | 0.00 | -702.71 |
| 02-vehicle | 63944.29 | 0.00 | 1055.71 | 0.00 | 1055.71 | 1055.71 | 527.86 | 64472.15 | 0.00 | 2991.30 |
| 03-home | 48910.32 | 0.00 | 2089.68 | 0.00 | 2089.68 | 2089.68 | 1044.84 | 49955.16 | 0.00 | -970.98 |
| 04-limited | 45000.00 | 0.00 | 1500.00 | 0.00 | 1500.00 | 1500.00 | 750.00 | 45750.00 | 0.00 | -348.56 |
| 05-combined | 75062.44 | 480.00 | 4057.56 | 350.00 | 3707.56 | 4187.56 | 2093.78 | 77156.22 | 0.00 | 660.30 |
| 06-medical | 4389.99 | 0.00 | 410.01 | 0.00 | 410.01 | 410.01 | 205.01 | 4595.00 | 0.00 | -125.00 |
| 07-bracket | 57250.00 | 0.00 | 750.00 | 0.00 | 750.00 | 750.00 | 375.00 | 57625.00 | 0.00 | 789.69 |

## Sources and checks

Checked the saved CRA forms marked E (25) on 2026-12-23.

- [T777](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t777/t777-25e.pdf), pages 1–3, and [line 22900](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-22900-other-employment-expenses.html).
- [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8, and [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 7 and 9.
- [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), page 1, for the student exclusion in 06.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 4–6, and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1–5.

A separate scratch script used exact fractions to recalculate each listed
row and the table from the inputs. No engine output was used. Independent
review is still needed.
