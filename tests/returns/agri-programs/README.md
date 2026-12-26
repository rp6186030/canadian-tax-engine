# 2025 Saskatchewan AgriStability and AgriInvest returns

The six invented filers lived in Saskatchewan all year and each owned one
farm with a December 31 year-end. Each produced eligible commodities and
participated in AgriStability, AgriInvest or both. CPP applied for all 12
months. None elected to pay additional CPP or joined the EI program for
self-employed people. The fixtures cover the income tax calculations.
The program forms still need to be completed. [Issue #211](https://github.com/rp6186030/canadian-tax-engine/issues/211)

Every fixture uses `"compare": "listed"` and shows the work through T1 row
167 and the applicable refund or balance owing. Round T1163 and T1175
entries to the nearest dollar, with halves away from zero. Keep vehicle
chart calculations in cents until transfer to T1163. The general return
uses cents, including the AGR-1 box 18 transfer. Calculated zeros are
included and unused rows are blank.

| Return | Coverage | T1163 line 9946 | T1 result |
| --- | --- | ---: | ---: |
| 01 Grain and program payments | Cash method, crop insurance, AgriStability, and odd cents | $49,600.00 | $12,129.17 owing |
| 02 Accrual cattle and machinery | Cattle inventory, tractor purchase, recapture and terminal loss | $41,977.00 | $9,543.06 owing |
| 03 Inventory and workspace loss | Purchased seed, prior workspace expenses and line 9934 | −$1,769.00 | $475.35 refund |
| 04 Job and restricted farm loss | Section 31 permits $8,500.50 on T1 line 14100 | −$14,501.00 | $1,070.20 refund |
| 05 Truck loan and AgriInvest | Running costs and interest split, plus a Fund 2 withdrawal | $39,999.00 | $9,317.89 owing |
| 06 Couple, children and workers benefit | Self-employment CPP, two Saskatchewan child amounts and family CWB | $16,841.00 | $915.52 refund |

- **01.** Include the $7,600.24 crop insurance payment with commodity receipts
  in Total A using code 401. Report the AgriStability payment from AGR-1
  box 14 on line 9544. The dedicated workspace is the principal place of
  business. T1163 line 9896 includes $1,293.00 from T1175 row 9, turning
  a $599.00 operating profit into a $694.00 loss on line 9969. Line 9942
  adds $694.00 of purchased seed. The $49,600.00 optional inventory
  adjustment fits within the $52,750.30 market value less the mandatory
  adjustment. With the same rounded amounts on T2042, line 9899 would
  still show the $599.00 profit, leaving line 9942 blank. The optional
  adjustment would bring amount 5C to $50,199.00. Subtracting the $1,293.00
  workspace expense would give $48,906.00 on T2042 line 9946. The $694.00
  difference in net income comes from the order of the home expenses
  and the mandatory inventory adjustment.
- **02.** The cattle inventory increases by $6,200.06, already included in
  the accrual Total A. The new Class 10 tractor was bought from an unrelated
  seller and ready for use in 2025. Its purchase price reflects any sales
  tax recoveries. T1175 Area A applies the proposed 2025 RIIP adjustment
  printed in endnote 8 and gives $18,842.00 of CCA. The Class 8 chute
  produces $2,250.00 of recapture on line 9575. The old Class 50 computer
  produces a $1,032.00 terminal loss in line 9896. Both assets sold for
  less than their original cost. RC4060 chapter 4 refers to line 9600
  for recapture. This return follows the printed line 9575 and T1175
  endnote 3.
- **03.** Unused seed cost $3,300.70 and was worth $2,980.50 at year-end.
  The lower amount goes in `purchasedValue`. The seed is the only stock
  on hand, so `fairMarketValue` is also $2,980.50. That value is below
  the $5,969.00 loss on line 9969 and rounds to $2,981.00 for line 9942.
  The dedicated workspace is the farm's principal place of business. The
  $1,219.00 current share goes to line 9896 and the $362.00 prior-year carryforward
  goes to line 9940. Line 9944 shows a $3,350.00 loss. Line 9934 adds
  back all $1,581.00 of eligible workspace costs, which can carry
  forward. The $1,769.00 remaining loss is fully deductible because
  farming is the main source of income. Bank interest absorbs the loss.
- **04.** The cattle farm is run for profit and does not qualify as the
  main source of income, alone or together with a subordinate source.
  The cash-method loss on line 9969 requires an inventory entry. The
  farm held no stock at year-end, so all three input fields are zero.
  Line 9942 is blank because there is no purchased stock to adjust.
  Subtotal B is calculated as $0.00.
  The filer would write “Section 31” beside T1 line 14099. The $6,000.50
  on T1A Part 4 row P is available for carryback, and the filer requests
  none. Schedule 8 Part 5 rows 30 and 42 are both zero, so Part 3b
  determines the CPP credit and deduction from employment.
- **05.** The two-seat pickup is used mainly to move grain or supplies.
  Allocate the shared running costs by the logbook ratio and add farm
  parking in full. The $4,588.04 result rounds to $4,588.00 on line
  9819. The same ratio gives $2,354.92 in farm loan interest, which
  rounds to $2,355.00 on line 9829. The positive $1,783.47 in AGR-1
  box 18 goes straight to T1 line 13000. RC4060 chapter 3 refers to
  line 9819 in its passenger-leasing subsection. T1163 lists leasing on
  line 9829. This return uses loan interest.
- **06.** The children were born in 2016 and 2021 and lived with both
  parents. The farmer has lower taxable income and claims both
  Saskatchewan child amounts. The spouse earned $33,000.00 in wages
  and had $32,705.00 in net income after the $295.00 enhanced CPP
  deduction. The farmer claims the family's basic workers benefit.
  Neither parent received an RC210 slip. The farmer owes $1,587.58
  in CPP and is entitled to $2,503.10 in CWB.

## Minimum tax

T691 row 1 starts with T1 line 26000, which includes the signed farm result
after any current loss restriction. Rows 12, 13, 27, 33, 34 and 44 carry
that amount to row 81. Line 41 deals with prior-year losses claimed on
T1 line 25200 and is blank for these current-year losses. The farm assets
are used in active business, and truck interest is a farm expense on
T1163 line 9829. No film, rental, leasing, tax shelter or investment
interest adjustment applies.

Rows 57 and 58 take T1 lines 22200 and 22215. Rows 63 and 78 carry their
sum with other adjustments blank. Row 80 takes 50% under row 79. Row 82
adds rows 80 and 81 and carries to rows 83 and 93, with row 92 blank.
All six stop at row 95 with zero after the $177,882.00 exemption. SK428
row 68 and T1 line 42200 are blank.

Amounts are in dollars. A dash marks a blank entry.

| T691 Part 1 rows | 01 | 02 | 03 | 04 | 05 | 06 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1, 12, 13, 27, 33, 34, 44, 81 | 46,396.05 | 39,302.85 | 161.27 | 57,864.50 | 39,245.79 | 15,913.80 |
| 57 | 3,203.95 | 2,674.15 | 0.00 | — | 2,536.68 | 927.20 |
| 58 | — | — | — | 635.00 | — | — |
| 63, 78 | 3,203.95 | 2,674.15 | 0.00 | 635.00 | 2,536.68 | 927.20 |
| 80 | 1,601.98 | 1,337.08 | 0.00 | 317.50 | 1,268.34 | 463.60 |
| 82, 83, 93 | 47,998.03 | 40,639.93 | 161.27 | 58,182.00 | 40,514.13 | 16,377.40 |
| 94 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 |
| 95 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |

## Sources and checks

Checked on 2026-12-25. The form pages show the printed `(25)` edition.

- [T1163, pages 3–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1163/t1163-25e.pdf), [T1175, pages 1–3 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf), [AGR-1, pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/agr-1/agr-1-fill-25e.pdf) and [T2042, pages 3, 4 and 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf).
- [RC4060, who should use T1163](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4060/rc4060-02.html), [chapter 3 on farm income and loss](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4060/rc4060-05.html) and [program payment list A](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4060/rc4060-11.html).
- [RC4060 chapter 4 on CCA](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4060/rc4060-06.html) and [the CRA equipment class chart](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html).
- [Guide T4002 chapter 5 on farm losses](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html) and [T1A, Part 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf).
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf) and [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf).
- [T1, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [Federal Worksheet, pages 1 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), [Saskatchewan line 58210 guidance](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html#line58210) and [T691, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).

A separate uncommitted Python script recalculated all 901 fixture amounts,
nine counts and 102 T691 amounts from the inputs using integer cents and
exact ratios. It also checked the T2042 comparison for return 01.
`npm ci`, both type checks and all 29 format tests passed. Engine comparison
is pending integration.
