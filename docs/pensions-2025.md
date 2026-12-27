# Private pensions and annuities for 2025

Checked December 24, 2026. The saved CRA slips and forms print (25). Use age on December 31, 2025. A December 1960 birthday qualifies for the older column.

## Where each payment goes

The [2025 guide, retirement income summary table and footnotes 1 and 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html) gives these [T1 lines](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) for the supported payments.

| Slip and box | Under 65 | 65 or older |
| --- | --- | --- |
| [T4A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf) 016 | 11500 | 11500 |
| T4A 018 from a specified pension plan or money purchase registered pension plan | 13000 | 11500 |
| Other T4A 018 | 13000 | 13000 |
| T4A 024 or [T4RIF](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rif/t4rif-fill-25e.pdf) 16 | 13000 | 11500 |
| Positive T4RIF 22 | 13000 | Stop for conflicting instructions |
| [T4RSP](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rsp/t4rsp-fill-25e.pdf) 16 | 12900 | 12900 and eligible for the credit |

Use one entry per slip. For each positive T4A box 018, set `box018Plan` to `yes` for the two plans above or `no` for other plans. Choose `unsure` for a mixed or unknown payment. Before 65, all three answers put the full amount on 13000 with no pension credit for that payment. At 65 or older, `unsure` stops the estimate until you check with the payer. The [T4A instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4a-slip.html) give the general rule. The 2025 slip and guide identify the exception.

Page 2 of the T4A explains which amounts are already in the totals. Ignore boxes 108, 158, 180 and 190 when entering 018, and 111 and 115 when entering 024. Answer yes to the other amounts question for boxes 102, 109, 110, 128, 133 or 194. These still need separate rules. Count eligible box 135 premiums once in [medical expenses](medical-2025.md) on line 33099.

Enter boxes 16, 22 and 28 for each `t4rifSlips` entry, using `null` for blanks or an empty list for no slips. T4A 022, T4RIF 28 and [T4RSP](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/completing-slips-summaries/t4rsp-t4rif-information-returns/t4rsp-slip-summary/t4rsp-statement-rrsp-income.html) 30 go to 43700.

**T4RIF box 24.** Page 2 says box 16 includes the amount above the minimum. Enter box 16 once. For a spousal RRIF, enter box 24 separately for [Form T2205](spousal-plan-2025.md). The checklist gives one reminder for positive box 16 amounts. If it includes a refund of RRSP contributions you could not deduct, check Form T746 for a possible line 23200 deduction. The estimate excludes that deduction.

**T4RIF box 22.** Checked December 26, 2026. For someone 65 or older, the guide and [line 31400 table](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31400-pension-income-amount.html) point to 11500. For income unrelated to a death, page 2 of the slip and the [CRA recipient instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4rif-statement-income-a-registered-retirement-income-fund-slip-information-individuals.html) say 13000. The [issuer instructions](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/completing-slips-summaries/t4rsp-t4rif-information-returns/t4rif-slip-summary/t4rif-statement-income-a-registered-retirement-income-fund.html) confirm non-death amounts exist. The 2025 [line 11500 instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-11500-other-pensions-superannuation.html) include “the amount from box 16 and box 22 of your T4RIF slips” at 65 or older. But after the deceased-annuitant condition, the slip says “Otherwise, enter any income amounts on line 13000”. [Line 13000](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-13000-other-income.html) mentions “certain registered retirement income fund (RRIF) payments” without resolving the conflict. The worksheet starts from 11500, so the choice affects the credit. Issues #107 and #281 keep the stop. Blank and zero amounts cause no conflict.

## Limits and exclusions

The [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 5, starts with 11500. Row 2 subtracts the treaty deduction on 25600. The taxable part of [foreign pensions](foreign-pension-2025.md), including U.S. Social Security, counts at any age. U.S. IRAs and transfers of taxable payments in 2025 still stop the estimate. Row 7 adds only eligible T4RSP annuities. Row 8 is capped at $2,000 on 31400. [SK428 row 33](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) takes the lesser of 31400 and $1,000. The rule is in [5008-PC, line 58360](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html). [Worksheet SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf) has no separate calculation for this line.

Answer `pensionFromSpouseDeath` for spouse or partner death payments. For a joint election, see [pension income splitting](pension-split-2025.md). See [RDSP income](rdsp-income-2025.md) for box 131. Other death payments, retirement compensation arrangements, rollovers and negative amounts also need separate rules. Past-service pension contributions, including T4A box 032, matter only if you want to deduct them on your 2025 return. Check negative T4RIF amounts in 16 or 28 with the issuer. A deduction in box 22 needs line 23200. The RRIF question screens for death and deregistration in boxes 18, 20, 30 and 36. T4RIF page 2, checked December 26, 2026, excludes the direct transfer after a relationship breakdown in box 35 from income. Mark the RRIF as spousal if box 26 says yes or box 32 is filled in. With a current partner, leave it unmarked if only a former partner paid into that plan. Never enter identifiers. Page 2 excludes the box 37 annuity purchase from both income and deductions.

## Other calculations

Pensions can change OAS repayment and the age amounts. They enter net income for [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) row 7 and the medical supplement on worksheet page 9. They count toward neither working income test.

[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) names none of 11500, 12900, 13000, 31400, 43700 or SK428 58360 separately. Income reaches Part 1 row 1 through 23400 less 23500 and 25700, preserving negative income at 23600 and 26000. Credit changes, including 31400, reach row 98 through 33800 and donation changes reach row 99 through 34900. Part 2 rows 1 and 2 use 40400 and 35000. Part 3 row 15 feeds Part 5 row 4. If Part 5 row 11 is positive, [minimum tax](minimum-tax-2025.md) continues to Part 6 and SK428.
