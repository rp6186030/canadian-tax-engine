# Pension slip returns for issue #281

Five invented 2025 Saskatchewan returns and a paired age-65 stop.
All filers are Saskatchewan residents throughout 2025. Only return 03
has a current spouse. The fixtures use the approved scope of
[issue #281](https://github.com/rp6186030/canadian-tax-engine/issues/281).

The files contain JSON and end in `.json.pending`. The engine and app
fixture loaders discover only filenames ending in `.json`. After the
engine changes join, remove `.pending` and run the suite to compare the
hand-worked ledgers. In case 01, the slip input names preserve the four
informational box amounts so the test can catch incorrect inclusion.

| Return | Key result | Tax settlement |
| --- | --- | ---: |
| [01 Direct transfers and ALDA](01-direct-transfers-and-alda.json.pending) | T1 lines 11500 and 12900 are $1,271.84 and $4,027.36 | $478.97 refund |
| [02 Quebec withholding on OAS](02-oas-quebec-withholding.json.pending) | T1 line 43700 includes $127.46 from OAS box 23 | $127.46 refund |
| [03 Pension split and OAS withholding](03-split-and-oas-withholding.json.pending) | T1032 transfers $2,931.58 of pension tax and leaves both OAS withholding amounts with the transferor | $2,416.15 refund |
| [04 No CPP pensionable pay](04-no-cpp-pensionable-pay.json.pending) | CPP credits, deductions and overpayments are zero for every election month | $1,379.78 refund |
| [05 T4RIF box 22 at 64](05-rrif-box-22-at-64.json.pending) | $523.42 on T1 line 13000 | $0.00 |
| [05 T4RIF box 22 at 65](05-rrif-box-22-at-65-stop.json.pending) | Same facts apart from birth year. Expected stop for conflicting CRA instructions | — |

## Form workings

**01.** At 67 the T4RIF box 16 payment qualifies for the pension credit,
giving $1,271.84 federally and the $1,000.00 Saskatchewan limit. The RRSP
box 22 withdrawal stays on line 12900. T4RSP box 35 is $2,325.18 and
T4RIF box 35 is $2,173.64. Both are direct transfers under a settlement
for a relationship breakdown from before 2025. T4RSP box 37 is $3,410.27
and T4RIF box 37 is $1,427.86. Both are direct transfers to buy an
advanced life deferred annuity. Exclude all four amounts from income
and deductions. The $402.74 RRSP and $76.23 RRIF withholding add to
$478.97 on line 43700. [T4RSP, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rsp/t4rsp-fill-25e.pdf#page=2) · [T4RIF, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rif/t4rif-fill-25e.pdf#page=2) · [Federal Worksheet, line 31400](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf#page=5)

**02.** The taxpayer lives in Saskatchewan on December 31. The $8,034.79
OAS pension goes to line 11300 and is below the $93,454.00 repayment
threshold. OAS itself gives no pension income credit. The basic
personal amounts already cover the tax and the $127.46 withheld in
box 23 goes to line 43700 and is refunded. [CRA T4A(OAS) instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4a-oas-statement-old-security.html) · [CRA line 43700](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-43700-total-income-tax-deducted.html) · [Federal Worksheet, line 23500](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf#page=2)

**03.** Both spouses are 68 and lived together all year. The transferor
has a lifetime employer pension of $48,413.75 and OAS of $8,370.62.
They elect to split $18,237.19, below the $24,206.88 maximum on T1032
row 21. The transferor keeps the full employer pension on line 11500,
deducts the split on line 21000 and has $38,547.18 of net income.
The remaining eligible pension on row 31 is $30,176.56, enough for
both pension credit limits. There is no spouse amount on either side.

| Form T1032, page 4 | Amount | Working |
| --- | ---: | --- |
| 35 | $7,782.37 | T4A box 022 on eligible employer pension |
| 36 | $2,931.58 | Row 35 × $18,237.19 ÷ $48,413.75, rounded once |
| 37 | $8,074.83 | Add $251.37 in OAS box 22 and $41.09 in OAS box 23 to row 35 |
| 38 | $2,931.58 | Carry row 36 |
| 39 | $5,143.25 | Row 37 less 38, to transferor's line 43700 |
| 40 | $0.00 | Receiving spouse has no withholding on their own slips |
| 41, 42 | $2,931.58 | Carry row 36 to the receiving spouse's line 43700 |

The receiving spouse adds $18,237.19 at 11600 to $22,931.13 of
Canadian interest, which gives net income of $41,168.32. T1032 row 32
is zero and rows 33 and 34 are $18,237.19, giving the recipient both
pension credit limits. Both spouses keep the full age amounts and
Saskatchewan senior supplementary amount. The recipient's tax is
$2,031.64 federally and $1,350.75 provincially, leaving $450.81
owing after the transferred withholding. The fixture contains
the transferor's return. [T1032, pages 2–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf#page=2) · [CRA line 43700](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-43700-total-income-tax-deducted.html)

**04.** The two T4s report $9,017.39 and $4,018.27 of pay and
$0.00 in boxes 26, 16 and 16A. The taxpayer started receiving CPP
retirement benefits in July and receives both jobs' pay after an
August election effective date. No month count can create CPP
pensionable earnings here. Part 3 starts with zero from box 26 on
both slips, so zero is the lesser amount at row 2 for any prorated
maximum. Row 7 is zero after any basic exemption. Rows 11, 12 and
22 are zero, as is excess CPP paid on row 24. Line 30800 and line
22215 are zero and there is no CPP overpayment. The $7,154.82 CPP
pension remains on line 11400. EI on both slips totals $213.79.
T2204 row 10 caps the credit at $213.78 and row 15's $0.01 excess
is below the amount transferred to line 45000. [CRA CPP election guidance](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/starting-stopping-cpp-deductions.html) · [Schedule 8, pages 2–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf#page=2) · [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf)

**05.** For the 64-year-old, the positive $523.42 box 22 payment
unrelated to death goes to line 13000. It gives no pension credit.
The age-65 instruction conflict in the issue remains. The 2025
line 11500 page and retirement income table send a positive box 22
amount at age 65 to line 11500. Page 2 of the T4RIF and the CRA's
recipient page give line 13000 when the payment is unrelated to a
death. The age-65 variant expects the stop and gives no calculated
settlement. [CRA line 11500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-11500-other-pensions-superannuation.html) · [T4RIF, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rif/t4rif-fill-25e.pdf#page=2) · [CRA T4RIF box 22](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4rif-statement-income-a-registered-retirement-income-fund-slip-information-individuals.html)

The printed 2025 forms and official instructions were checked
December 26, 2026. A second exact-arithmetic pass independently
checked the income, credits, withholding and all five settlements.
[T1, 2025](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [Federal Worksheet, pages 4–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf#page=4) · [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) · [Saskatchewan Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)
