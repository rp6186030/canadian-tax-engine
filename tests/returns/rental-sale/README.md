# 2025 Saskatchewan rental sale returns

These six invented returns use the final [issue #231 contract](https://github.com/rp6186030/canadian-tax-engine/issues/231#issuecomment-8081131903). The owners lived in Saskatchewan throughout 2025. All sales were at fair market value to unrelated buyers. The properties were long-term rentals throughout ownership, with no personal use, change of use, prior land disposition, replacement property or reserve. Each price split is an assumed reasonable allocation supported by separate property values.

Each fixture gives the applicable amounts through the refund or balance, with a working for each row. The workers with no dependant exceed the $37,742.00 Canada workers benefit income limit. The parent exceeds the $49,393.00 family limit. All amounts were worked from the CRA forms and rechecked with a separate exact-arithmetic script.

## Prices and outcomes

The price columns are gross. The selling-cost column uses the same land, building and equipment order. The taxpayer owns all the property sold except in 05, where the table and JSON show their half share.

| Return | Land | Building | Equipment | Gross total | Selling costs (land / building / equipment) | Outcome |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| [01 Employee recapture and gains](01-employee-recapture-and-gains.json) | $76,000.00 | $260,000.00 | $0.00 | $336,000.00 | $1,900.00 / $6,000.00 / $0.00 | Owing $11,364.31 |
| [02 Senior OAS repayment](02-senior-oas-repayment.json) | $61,000.00 | $234,000.00 | $0.00 | $295,000.00 | $2,000.00 / $5,000.00 / $0.00 | Owing $9,823.82 |
| [03 Terminal losses](03-building-and-appliance-terminal-losses.json) | $64,000.00 | $186,000.00 | $1,800.00 | $251,800.00 | $1,000.00 / $5,000.00 / $0.00 | Refund $1,134.09 |
| [04 Calculation A](04-calculation-a.json) | $76,000.00 | $180,000.00 | $0.00 | $256,000.00 | $1,000.00 / $0.00 / $0.00 | Owing $3,963.96 |
| [05 Half owner keeps a rental](05-half-owner-keeps-second-rental.json) | $53,000.00 | $110,000.00 | $0.00 | $163,000.00 | $1,000.00 / $2,000.00 / $0.00 | Refund $1,097.62 |
| [06 Parent sells a condo](06-parent-condo-no-cca.json) | $53,000.00 | $180,000.00 | $0.00 | $233,000.00 | $2,000.00 / $3,000.00 / $0.00 | Refund $1,778.69 |

1. Part-year rents of $12,600.00 less operating expenses of $4,200.00 give $8,400.00 before the sale. Subtract the capped building proceeds of $250,000.00 from its opening UCC of $230,000.00 to recapture $20,000.00. The building and land gains are $4,000.00 and $24,100.00 after selling costs.
2. Before the sale adjustments, the senior has $91,111.14 of income including $5,500.00 of operating rent. Add $15,000.00 of recapture and $14,500.00 of taxable gains from the $19,000.00 building gain and $10,000.00 land gain. The resulting $120,611.14 exceeds the $93,454.00 OAS threshold by $27,157.14. At 15%, the $4,073.57 repayment is below the OAS received and goes to both T1 23500 and 42200.
3. The building price of $186,000.00 exceeds the $185,000.00 opening UCC before selling costs, so Calculation A does not apply. The $181,000.00 net price leaves a $4,000.00 terminal loss. The $1,050.00 refrigerator and $750.00 range leave a $2,200.00 terminal loss in Class 8. The $6,200.00 total turns a $1,500.00 operating profit into a $4,700.00 rental loss against employment income. Land proceeds less selling costs equal the $63,000.00 land cost. Schedule 3 totals a $0.00 gain, so T1 12700 is blank.
4. The $180,000.00 gross building price is below the $200,000.00 capital cost and $190,000.00 opening UCC. Calculation A moves $10,000.00 from the gross land price to the building. The class closes at zero with deemed building proceeds of $190,000.00. Deemed land proceeds of $66,000.00 less the $50,000.00 cost and $1,000.00 selling costs leave a $15,000.00 land gain. The total proceeds stay $256,000.00.
5. The whole sale was $326,000.00, split $106,000.00 land, $220,000.00 building and $0.00 equipment. The taxpayer reports half for the disposition. T1 12599 uses whole gross rents of $8,400.00 on the co-owned rental and $16,800.00 on the kept rental. Adding $3,000.00 of recapture to the taxpayer's $4,000.00 operating loss on the sold rental leaves a $1,000.00 loss. The retained building's separate Class 1 pool allows up to $6,960.00 before the income limit. The kept rental's $6,200.00 profit less the $1,000.00 loss limits the claim to $5,200.00 and leaves net rent of $0.00. The retained pool's closing UCC is $168,800.00.
6. The condo was held for 581 consecutive days, from January 12, 2024 to August 15, 2025. Schedule 3 line 17905 is No. The building's $170,000.00 cost and opening UCC are equal. Capped proceeds close the class at zero, with a $7,000.00 building gain and a $9,000.00 land gain. The $8,000.00 taxable gain brings adjusted family net income to $53,415.00. CCB row 20 is $7,094.54 for five months through the child's sixth birthday in November and $5,820.54 for seven months starting in December. Their average is $6,351.37. The monthly payments total $6,351.33. CGEB is $774.85 annually, with four quarterly payments of $193.71.

## Minimum tax

T691 Part 1 rows 5 to 7 include current-year CCA and carrying charges, with the net rental result on T1 12600 already reflecting recapture and terminal loss. None of the six returns has carrying charges. For row 6, add current-year CCA back to the rental result, include the positive net taxable gain from rental dispositions and floor the total at zero. In 03, the $4,700.00 rental loss and zero taxable gain give row 6 of $0.00. In 05, the $5,200.00 pre-CCA rental result and $7,500.00 taxable gain give row 6 of $12,700.00.

The table follows all affected T691 rows through row 95 and shows the CPP half add-back where it applies. Case 03 uses $0.00 in row 21 arithmetic because T1 12700 is blank. Row 95 is zero for each return, so the form directs that no minimum tax applies.

| T691 Part 1 | Working | 01 | 02 | 03 | 04 | 05 | 06 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | Taxable income, T1 26000 | $91,985.00 | $116,537.57 | $50,775.00 | $70,640.00 | $63,965.00 | $53,415.00 |
| 5 | CCA and carrying charges claimed. Only T776 9936 contributes here | $0.00 | $0.00 | $0.00 | $0.00 | $5,200.00 | $0.00 |
| 6 | T1 12600 plus row 5 and rental taxable gains, floored at zero | $42,450.00 | $35,000.00 | $0.00 | $11,700.00 | $12,700.00 | $11,800.00 |
| 67830 (7) | Row 5 less row 6, floored at zero | $0.00 | $0.00 | $0.00 | $0.00 | $0.00 | $0.00 |
| 12 | Row 1 plus row 7 | $91,985.00 | $116,537.57 | $50,775.00 | $70,640.00 | $63,965.00 | $53,415.00 |
| 13 | Copy row 12 | $91,985.00 | $116,537.57 | $50,775.00 | $70,640.00 | $63,965.00 | $53,415.00 |
| 15 | Total gains, Schedule 3 line 19700 | $28,100.00 | $29,000.00 | $0.00 | $15,000.00 | $15,000.00 | $16,000.00 |
| 20 | Copy row 15. No excluded gains | $28,100.00 | $29,000.00 | $0.00 | $15,000.00 | $15,000.00 | $16,000.00 |
| 21 | Taxable gains from T1 12700 | $14,050.00 | $14,500.00 | $0.00 | $7,500.00 | $7,500.00 | $8,000.00 |
| 22 | Row 20 less row 21 | $14,050.00 | $14,500.00 | $0.00 | $7,500.00 | $7,500.00 | $8,000.00 |
| 23 | Carry the non-taxable gain from row 22 | $14,050.00 | $14,500.00 | $0.00 | $7,500.00 | $7,500.00 | $8,000.00 |
| 27 | Add rows 13 and 23 | $106,035.00 | $131,037.57 | $50,775.00 | $78,140.00 | $71,465.00 | $61,415.00 |
| 33 | Copy row 27 | $106,035.00 | $131,037.57 | $50,775.00 | $78,140.00 | $71,465.00 | $61,415.00 |
| 34 | Copy row 33 | $106,035.00 | $131,037.57 | $50,775.00 | $78,140.00 | $71,465.00 | $61,415.00 |
| 44 | Copy row 34 | $106,035.00 | $131,037.57 | $50,775.00 | $78,140.00 | $71,465.00 | $61,415.00 |
| 58 | Enhanced employment CPP deduction from T1 22215, when applicable | $465.00 | — | $525.00 | $560.00 | $535.00 | $385.00 |
| 63 | Carry row 58, when applicable | $465.00 | — | $525.00 | $560.00 | $535.00 | $385.00 |
| 78 | Carry row 63, when applicable | $465.00 | — | $525.00 | $560.00 | $535.00 | $385.00 |
| 80 | 50% of row 78, when applicable | $232.50 | — | $262.50 | $280.00 | $267.50 | $192.50 |
| 81 | Copy row 44 | $106,035.00 | $131,037.57 | $50,775.00 | $78,140.00 | $71,465.00 | $61,415.00 |
| 82 | Add rows 80 and 81 | $106,267.50 | $131,037.57 | $51,037.50 | $78,420.00 | $71,732.50 | $61,607.50 |
| 83 | Copy row 82 | $106,267.50 | $131,037.57 | $51,037.50 | $78,420.00 | $71,732.50 | $61,607.50 |
| 93 | Copy row 83. No row 92 adjustment | $106,267.50 | $131,037.57 | $51,037.50 | $78,420.00 | $71,732.50 | $61,607.50 |
| 94 | 2025 basic exemption | $177,882.00 | $177,882.00 | $177,882.00 | $177,882.00 | $177,882.00 | $177,882.00 |
| 95 | Row 93 less row 94, floored at zero | $0.00 | $0.00 | $0.00 | $0.00 | $0.00 | $0.00 |

## Sources

Checked December 25, 2026. The saved forms print `(25)` on the pages used.

- Rental income, expenses, dispositions and CCA. [T776 pages 1–4 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf), [Guide T4036 for 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html).
- Real estate and depreciable property, the holding period and taxable gains. [Schedule 3 pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf), [Guide T4037 for 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html).
- Tax and credits, including OAS recovery, pension income and the eligible dependant. [T1 pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [Federal Worksheet pages 2, 4, 5 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [Schedule 5 pages 2–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), [SK428 pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), [Worksheet SK428 page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf).
- Employment CPP and EI and Canada workers benefit income limits. [Schedule 8 pages 3–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [T2204 page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), [Schedule 6 page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf).
- Minimum tax on rental income and capital gains. [T691 pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).
- Child benefit amounts and dates for July 2026 to June 2027. [CCB calculation](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html), [CGEB base amounts](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payment-amounts.html), [CGEB phase-out chart](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payments-chart.html), [2026 CCB dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/payment-dates.html), [2026 CGEB dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/payment-dates.html), [2027 dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/benefit-payment-dates.html).
