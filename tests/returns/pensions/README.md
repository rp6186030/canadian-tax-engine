# 2025 Saskatchewan pension returns

Seven invented returns for issue #107. The filers are single Saskatchewan
residents throughout 2025, with no dependants or employment income. Each
fixture uses `"compare": "listed"` and shows the working through T1 row 167
and the applicable refund or balance owing. Coded lines use the five-digit
CRA code. Other entries use the printed row number. Blank rows and totals
with no entries feeding them are omitted. Calculated zeros are kept. Percentage
calculations round to cents, half up, under DECISIONS.md.

Each T4A has box 018 at $0.00 under the issue correction. OAS and CPP slip
inputs follow issue #105. The RRIF payments are from each filer's own funds,
with no transfers, spouse-death proceeds or amounts in box 24. There is no
working income for the Canada workers benefit. [Issue #107](https://github.com/rp6186030/canadian-tax-engine/issues/107) · [Issue #105](https://github.com/rp6186030/canadian-tax-engine/issues/105)

| Return | Coverage | Outcome |
| --- | --- | ---: |
| 01 | A $42,500.30 lifetime employer pension at age 62 goes to T1 11500 and qualifies for both pension amounts. | Owing $344.61 |
| 02 | An employer pension, OAS and CPP at age 70 enter T1 11500, 11300 and 11400 respectively. All three slips feed 43700. Only the employer pension qualifies for the pension amount. Both age amounts use the income reduction. | Refund $379.87 |
| 03 | At age 72, two RRIF slips total $54,500.27 on T1 11500. Both pension caps apply, and both withholding amounts go to 43700. | Refund $388.80 |
| 04 | At age 63, an own-plan RRIF withdrawal of $31,200.20 goes to T1 13000. T1 31400 and SK428 58360 are blank. | Refund $285.52 |
| 05 | A regular annuity at age 68 puts $29,760.50 from T4A box 024 on T1 11500. The federal and Saskatchewan age amounts are $9,028.00 and $5,785.00. | Refund $379.82 |
| 06 | A $1,999.99 lifetime employer pension yields $1,999.99 on T1 31400 and $1,000.00 on SK428 58360. Canadian bank interest makes both credits usable. | Owing $2,121.82 |
| 07 | RRIF income brings T1 23400 to $119,811.14. The $3,953.57 OAS repayment goes on T1 23500 and 42200. Net income is $115,857.57, so both age amounts are $0.00 and the Saskatchewan senior supplement remains $2,028.00. | Owing $7,842.02 |

Return 07 uses Federal Worksheet line 23500 rows 1, 3 and 5 for the
$8,610.49 of OAS. Rows 6, 11 and 15 carry $119,811.14. Row 17 subtracts
the $93,454.00 base on row 16. Row 18 multiplies the $26,357.14 excess
by 15% and rounds to $3,953.57. Row 19 caps that amount at the OAS
available for repayment, and row 21 carries the result to the return.

## Minimum tax

Form T691 Part 1 row 1 starts with T1 26000. The pensions, annuity, RRIF,
OAS and CPP enter through that starting amount. Return 07 already reflects
the repayment deducted on T1 23500. With no adjustments on pages 1 to 3,
rows 12, 13, 27, 33, 34, 44 and 81 carry the row 1 amount. Row 78 adds
rows 63, 68 and 77, each with no applicable amounts. The annuity has no
related borrowing expense to enter on row 64. Row 80 takes 50% of
that zero, so rows 82 and 83 equal row 1. With no dividend or capital gains
adjustment on row 92, row 93 also equals row 1. Row 95 subtracts the
row 94 exemption and floors the result at zero. All seven stop at the
instruction below row 95, before the federal credits could flow from
T1 33800 to Part 1 row 98 and from T1 35000 to Part 2 row 2.
[Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

| Return | Row 1 taxable income | Row 80 add-back | Row 93 adjusted taxable income | Row 94 exemption | Row 95 net adjusted taxable income |
| --- | ---: | ---: | ---: | ---: | ---: |
| 01 | $42,500.30 | $0.00 | $42,500.30 | $177,882.00 | $0.00 |
| 02 | $56,204.13 | $0.00 | $56,204.13 | $177,882.00 | $0.00 |
| 03 | $54,500.27 | $0.00 | $54,500.27 | $177,882.00 | $0.00 |
| 04 | $31,200.20 | $0.00 | $31,200.20 | $177,882.00 | $0.00 |
| 05 | $29,760.50 | $0.00 | $29,760.50 | $177,882.00 | $0.00 |
| 06 | $28,410.32 | $0.00 | $28,410.32 | $177,882.00 | $0.00 |
| 07 | $115,857.57 | $0.00 | $115,857.57 | $177,882.00 | $0.00 |

## Sources and checks

The 2025 form pages and their `(25)` revision marks were checked on
December 24, 2026.

- Slip boxes and income routing. [2025 federal guide, retirement income summary table](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html#retiretable) · [T4A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf) · [T4RIF](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rif/t4rif-fill-25e.pdf) · [T5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf)
- OAS and CPP reporting and withholding. [CRA line 11300](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-11300-old-security-pension-oas.html) · [CRA line 11400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-11400-cpp-qpp-benefits.html) · [CRA line 43700](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-43700-total-income-tax-deducted.html)
- Federal income, repayment, credits, tax and settlement. [T1, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [Federal Worksheet, pages 1, 2, 4, 5 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [CRA line 31400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31400-pension-income-amount.html)
- Saskatchewan age and pension amounts, tax and credits. [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) · [Worksheet SK428, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf) · [2025 Saskatchewan tax information, line 58360](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html)

A separate scratch script started from the seven inputs and checked all 638
line amounts, the fixture structure, and the minimum-tax and settlement tables
using integer cents. npm ci, the typecheck and the repository format test
passed. Engine comparison and review are pending.
