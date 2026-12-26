# 2025 Saskatchewan foreign pension returns

Six hand-worked returns for [issue #251](https://github.com/rp6186030/canadian-tax-engine/issues/251#issuecomment-8100469419). The people are invented, lived in Saskatchewan throughout 2025 and have no dependants. Pension and treaty-exempt entries are already in Canadian dollars. Case 03 records the transferring spouse in the one-filer fixture format and shows the receiving spouse's entries below. No case has a Canada child benefit claim.

| Return | Pension on T1 11500 | Treaty deduction on T1 25600 | Foreign pension after treaty deduction | Refund or balance owing |
| --- | ---: | ---: | ---: | ---: |
| 01 · U.S. Social Security with OAS and CPP | $31,123.90 | $4,668.59 (15%) | $26,455.31 | $3,306.42 owing |
| 02 · U.S. Social Security received since before 1996 | $28,450.11 | $14,225.06 (50%) | $14,225.05 | $18,057.53 owing |
| 03 · U.S. Social Security split with a spouse | $36,000.40 | $5,400.06 (15%) | $30,600.34 before splitting | $750.10 refund |
| 04 · UK workplace pension with employment | $12,600.00 | $0.00 (blank on T1) | $12,600.00 | $2,398.36 owing |
| 05 · German social security with medical expenses | $19,952.60 | $4,000.49 (confirmed exempt amount) | $15,952.11 | $140.37 refund |
| 06 · U.S. Social Security with U.S. dividends | $41,234.56 | $6,185.18 (15%) | $35,049.38 | $3,328.57 owing |

- **01 and 02.** Apply the treaty percentage once to gross U.S. Social Security, with half a cent rounded up. In case 02 the benefits began before 1996 as U.S. disability benefits and continued as retirement benefits while the filer remained a Canadian resident. Canadian interest takes T1 23400 to $99,430.72. OAS recovery is 15% of the $5,976.72 excess over $93,454.00, or $896.51, on T1 23500 and 42200. Federal age amount uses T1 23600 of $98,534.21. Taxable income after deducting the treaty amount is $84,309.15.
- **03.** The election is $15,300.17, exactly half of $30,600.34 on the pension worksheet row 8. The giver keeps $15,300.17 of eligible pension and the $750.10 OAS withholding. The 66-year-old receiver has $8,600.54 of OAS on T1 11300 and $15,300.17 on T1 11600, for net and taxable income of $23,900.71. T1032 rows 32 to 34 are $0.00, $15,300.17 and $15,300.17. Rows 40 to 42 are zero because neither the received pension nor the receiver's OAS has withholding. Each spouse claims $2,000.00 on T1 31400 and $1,000.00 on SK428 58360.
- **04 and 05.** The 60-year-old's UK workplace pension qualifies for the pension income amount. Its exemption is $0.00. For the German pension, the entry is the confirmed fixed exempt amount converted to Canadian dollars. The federal and Saskatchewan medical expense tests in case 05 both use $33,357.09 from T1 23600. The 3% floor is $1,000.71 and the eligible expenses after the floor are $1,429.79.
- **06.** T2209 line 43300 is $8,300.00 of U.S. dividends. The treaty exempts the Social Security from tax in the United States. T2209 row 2 and T2036 row 4 both use the exact ratio $8,300.00 ÷ $43,349.38. The denominator is $49,534.56 net income less the $6,185.18 treaty deduction. The $1,245.00 of tax paid results in a $466.26 federal credit and a $321.98 Saskatchewan credit.

## T691 minimum tax

The pension reaches Part 1 row 1 through T1 26000. The treaty deduction flows through T1 25700. T691 row 17 is blank for all six returns because it applies to treaty-exempt capital gains. The table follows every row that carries the pension through the minimum tax test. All amounts are in Canadian dollars.

| T691 Part 1 rows | Working | 01 | 02 | 03 | 04 | 05 | 06 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1, 12, 13, 27, 33, 34, 44, 81 | Carry T1 26000 through the interim rows. No applicable adjustment enters this chain. | 47,476.25 | 84,309.15 | 23,900.71 | 60,155.00 | 29,356.60 | 43,349.38 |
| 58, 63, 78 | Carry the enhanced CPP deduction from T1 22215 in case 04. | — | — | — | 445.00 | — | — |
| 80 | Multiply row 78 by 50% in case 04. | — | — | — | 222.50 | — | — |
| 82, 83, 93 | Add row 80 to row 81 where applicable. There is no deduction at row 92. | 47,476.25 | 84,309.15 | 23,900.71 | 60,377.50 | 29,356.60 | 43,349.38 |
| 94 | Printed basic exemption. | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 | 177,882.00 |
| 95 | Row 93 less row 94, floored at zero. | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |

Row 95 is zero in every case. The form ends the calculation there, so none owes alternative minimum tax.

## CRA sources

Checked December 26, 2026. The applicable pages were reviewed in the saved forms with the printed `(25)` year suffix.

- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8, and [Federal Worksheet, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 1–5 and 7.
- [SK428, 5008-C](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3, and [Worksheet SK428, 5008-D](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), page 1.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 1 and 3–6, and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [T1032](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf), pages 1–4, and [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1–5.
- [T5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf), boxes 13, 15 and 16, [T2209](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf), pages 1 and 3–5, and [T2036](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf), pages 1–2.
- CRA guidance for [line 11500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-11500-other-pensions-superannuation.html), [line 25600](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25600-additional-deductions.html), [line 31400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31400-pension-income-amount.html) and [pension splitting](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/pension-income-splitting.html).
- [Canada–U.S. tax treaty](https://www.canada.ca/en/department-finance/programs/tax-policy/tax-treaties/country/united-states-america-convention-consolidated-1980-1983-1984-1995-1997.html), Articles X and XVIII, [Canada–UK tax treaty](https://www.canada.ca/en/department-finance/programs/tax-policy/tax-treaties/country/united-kingdom-convention-consolidated-1978-1980-1985.html), Article 17, and [CRA guidance on German social security pensions](https://www.canada.ca/en/revenue-agency/services/tax/international-non-residents/competent-authority-agreements-notices/change-taxation-social-security-pensions-received-germany-a-resident-canada-beginning-2005.html).
