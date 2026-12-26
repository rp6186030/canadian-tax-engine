# 2025 Saskatchewan T5013 returns

These six invented returns cover [issue #254](https://github.com/rp6186030/canadian-tax-engine/issues/254). Each filer was single, had no dependants, and lived in Saskatchewan throughout 2025. All T5013 amounts are the filer's own share in Canadian dollars. Each return uses `"compare": "listed"` and shows the applicable lines through the refund or balance owing. The workings use the printed 2025 CRA forms. A second calculation using integer cents and exact ratios checked all 803 monetary rows, four CPP month counts and the exemption calculations below.

| Return | Partnership treatment | Result |
| --- | --- | ---: |
| [01 Employee with a business loss](01-employee-limited-business-loss.json) | Code 0. Allowed business loss, carrying charges and return of capital | $2,280.54 refund |
| [02 Limited partner with CPP only on business income](02-limited-business-cpp-part-4.json) | Code 0. Box 104 is pensionable in Schedule 8 Part 4 | $10,568.61 owing |
| [03 Employee with additional CPP](03-employee-cpp-part-5.json) | Code 0. Schedule 8 Part 5 combines employment with the box 104 amount | $21,789.55 owing |
| [04 Retiree with two rentals](04-retiree-rental-partnership-and-own-cca.json) | Code 0. Partnership net rent and own rent with CCA | $702.19 refund |
| [05 Non-active partner with dividends and gains](05-non-active-partner-dividends-and-gains.json) | Code 1. Box 116, both classes of dividend and slip gains | $8,679.19 owing |
| [06 Two slips with U.S. dividends and a capital loss](06-two-slips-foreign-tax-and-net-capital-loss.json) | Code 0 on both slips. Federal and Saskatchewan foreign tax credits and a net capital loss | $4,441.73 owing |

- **01.** The $4,300.00 business loss in box 104 fits within $4,500.00 on both at-risk boxes. The issuer has already limited the loss, so T1 line 12200 is −$4,300.00. Keep the $1,300.00 in box 108 for an allowable future claim. Reduce the units' adjusted cost base by the $300.00 return of capital in box 113. Employment CPP stays based on the $60,000.00 of T4 pensionable earnings. The $1,100.00 on T1 line 22100 includes box 211 interest of $200.00 and box 215 charges of $900.00. The issuer confirms $700.00 of income for the box 215 offset.
- **02.** Box 104 puts $45,000.00 on T1 line 12200 and Schedule 8 Part 4 row 1. After the $3,500.00 exemption, $41,500.00 is subject to base and first additional CPP. T1 line 42100 is $4,938.50. Box 118 supplies $86,000.00 of gross business income on line 13499.
- **03.** Schedule 8 Part 5 row 1 uses $74,000.00. Combining it with $1,800.00 of pensionable employment earnings gives $67,800.00 subject to base and first additional CPP, and $4,500.00 subject to second additional CPP. T2204 row 1 includes the $1,800.00 of insurable earnings under Part A decision 4. If row 1 were zero under the footnote, row 7 would still be zero, row 15 would still refund $29.52 and row 16 would still be zero.
- **04.** Box 107 is $1,600.00 after the $700.00 of partnership CCA reported in boxes 040 and 220. Own net rent before CCA is $7,000.00. Combined rent before own CCA is $8,600.00, or $8,300.00 after box 212. The $2,400.00 own CCA claim fits both limits and the $4,000.00 class ceiling. T1 line 12600 is $6,200.00 and line 22100 includes the $300.00 rental financing charge through box 210. OAS and CPP retirement benefits do not qualify for the pension income amount.
- **05.** The partner does no similar work and is non-active, so the $35,000.00 net amount goes to line 12200. Box 118 supplies $55,000.00 on line 13499. Taxable other and eligible dividends are $2,300.00 and $5,520.00, with $1,036.78 of federal and $665.14 of Saskatchewan dividend tax credits. Schedule 3 line 17400 combines $4,000.00 from T5013 and $6,000.00 from T5, giving $5,000.00 of taxable gains.
- **06.** The U.S. dividends of $5,000.00 are included in net income of $38,000.00. The $750.00 tax is exactly 15% of the gross dividends. Using the exact $5,000.00 ÷ $38,000.00 ratio, T2209 gives a $417.28 credit and T2036 gives a further $255.72. That leaves $77.00 of the foreign tax uncredited. Schedule 3 adds $2,000.00 and −$6,000.00 at line 17400, producing a $2,000.00 net capital loss on line 19900. Keep the loss for an eligible year. T1 line 12700 is blank.

Schedule 6 Part A row 3 excludes line 12200. Return 01 is over the $37,742.00 basic CWB net-income cutoff. In 03, qualifying working income of $1,800.00 is below the $3,000.00 threshold. The other four filers have no qualifying working income. None has children eligible for CCB.

## Form T691 exemption check

An em dash denotes an unused T691 input row. The adjusted taxable income on row 93 is below the $177,882.00 exemption on row 94 in every case. Row 95 is zero and the form directs the filer to stop there when there is no carryover claim. These are supporting workings for the exemption check.

| Return | Row 1 taxable income | Row 5 rental CCA and charges | Row 6 rent before CCA and charges | Row 7 rental addition | Row 10 excess acquisition charges | Row 11 total | Row 12 subtotal | Row 23 gain adjustment |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | $54,935.00 | — | — | — | $200.00 | $200.00 | $55,135.00 | — |
| 02 | $42,115.75 | — | — | — | — | — | $42,115.75 | — |
| 03 | $70,727.90 | — | — | — | — | — | $70,727.90 | — |
| 04 | $29,250.00 | $3,400.00 | $9,300.00 | $0.00 | — | — | $29,250.00 | — |
| 05 | $45,630.75 | — | — | — | — | — | $45,630.75 | $5,000.00 |
| 06 | $38,000.00 | — | — | — | — | — | $38,000.00 | $0.00 |

In 01, row 10 is $900.00 less the confirmed $700.00. Rows 8 and 9 are blank because there is no tax shelter, so row 11 takes only row 10. The business loss has no separate add-back. In 04, Part A decision 5 assigns box 212 to the rental test. The printed row 5 refers to carrying charges included on T1 line 12600 and does not mention charges reported on line 22100 through box 210. T691 page 1 note 1 and the T4068 box 210 to 216 breakdown support including the partnership share in the rental test. Row 5 is $2,400.00 of own CCA plus $700.00 in box 220 plus $300.00 in box 212. Row 6 is $6,200.00 plus $2,400.00 and $700.00 of CCA. Box 212 was deducted separately from rent, so it does not increase row 6. Row 7 is zero and page 4 note 11 keeps the $300.00 out of rows 64 to 68. If the $300.00 were placed on row 66 instead, row 7 would still be zero and the $150.00 adjustment on row 80 would make row 93 $29,400.00. Row 95 would still be zero.

In 05, T691 rows 15 and 20 take the $10,000.00 from Schedule 3 line 19700. Subtract $5,000.00 on row 21 to give $5,000.00 on rows 22 and 23. In 06, the −$4,000.00 on row 15 goes directly to zero on row 23. For the foreign credit, the amounts relevant to T691 Part 4 would be $5,000.00 of taxed foreign non-business income on row 2 and $750.00 × 66.6666%, or $500.00, on row 7. That part is skipped because Part 1 row 95 is zero.

| Return | Row 57 CPP deduction | Row 58 enhanced employment CPP | Rows 64 and 68 investment interest | Row 78 expense base | Row 80 at 50% | Rows 82 and 83 before dividend adjustment | Rows 86, 88 and 92 dividend adjustment | Row 93 | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | — | $565.00 | $200.00 | $765.00 | $382.50 | $55,517.50 | — | $55,517.50 | $0.00 |
| 02 | $2,884.25 | — | — | $2,884.25 | $1,442.13 | $43,557.88 | — | $43,557.88 | $0.00 |
| 03 | $5,072.10 | $0.00 | — | $5,072.10 | $2,536.05 | $73,263.95 | — | $73,263.95 | $0.00 |
| 04 | — | — | — | — | — | $29,250.00 | — | $29,250.00 | $0.00 |
| 05 | $2,189.25 | — | — | $2,189.25 | $1,094.63 | $51,725.38 | $1,820.00 | $49,905.38 | $0.00 |
| 06 | — | — | — | — | — | $38,000.00 | — | $38,000.00 | $0.00 |

In 05, the T691 dividend amounts A, B and C are $7,820.00, $2,300.00 and $5,520.00. Row 84 is $2,300.00 × 13.0435%, or $300.00. Row 85 is $5,520.00 × 27.5362%, or $1,520.00. Subtract their $1,820.00 sum in row 92 to reach row 93.

## Current-year records for Form T936

Keep these current-year entries for the cumulative net investment loss records. None of the returns claims a capital gains deduction on T1 line 25400, so no T657 calculation is required. The amounts below do not assume any prior-year investment balance.

| Return | Row 1 carrying charges | Row 3 partnership loss | Amount A expenses | Row 8 dividends and interest | Row 9 net rent | Row 10 partnership income | Row 13 Chart A income | Amount B income |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | $1,100.00 | $4,300.00 | $5,400.00 | $900.00 | — | — | $0.00 | $900.00 |
| 02 | — | — | $0.00 | — | — | $45,000.00 | $0.00 | $45,000.00 |
| 03 | — | — | $0.00 | — | — | $74,000.00 | $0.00 | $74,000.00 |
| 04 | $300.00 | — | $300.00 | — | $6,200.00 | — | $0.00 | $6,200.00 |
| 05 | — | — | $0.00 | $7,820.00 | — | $35,000.00 | $5,000.00 | $47,820.00 |
| 06 | — | — | $0.00 | $38,000.00 | — | — | $0.00 | $38,000.00 |

In 05, Chart A rows 1 and 3 take the $5,000.00 from Schedule 3 line 19900, and rows 14 and 20 keep it in full. Row 19 is zero because no T3 gain was included. In 06, the −$2,000.00 on Chart A rows 1 and 3 gives zero on rows 14 and 20. No filer deducts a prior-year net capital loss, so T936 row 7 is zero.

## Sources

Checked December 26, 2026. The saved forms carry the printed `(25)` edition mark.

- [T5013 recipient instructions, Rev. 25](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t5013-inst/statement-partnership-income-instructions-recipient.html) and [T4068, Rev. 25](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4068/guide-partnership-information-return-t5013-forms.html), including boxes 104 to 108 and 210 to 220.
- [T1 pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [Federal Worksheet pages 1–2, 4, 7–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) and [Worksheet SK428 pages 1 and 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf).
- [Schedule 6 pages 2–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), [Schedule 8 pages 3–11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf).
- [T776 pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf), [Schedule 3 pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) and [T936 pages 1 and 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t936/t936-25e.pdf).
- [T691 pages 1–7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), [T2209 pages 1 and 3–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) and [T2036 pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf).
