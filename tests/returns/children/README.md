# 2025 Saskatchewan returns with children

Seven invented returns for [issue #129](https://github.com/rp6186030/canadian-tax-engine/issues/129). Each filer was under 65 and lived in Saskatchewan throughout 2025. The filers' only income is T5 box 13 interest from individually owned accounts. Each child was under 18 in 2025, had no infirmity and lived with the parent or couple at year-end. No one received a special allowance for any child. The single and widowed parents supported their children in a home they maintained. No one else claimed the same dependant, and the filers had no child support obligation. The last filer was widowed before 2025.

| Return | T1 30000 | T1 30400 | SK428 58160 | SK428 58209 | SK428 58210 | SK428 58640 | Outcome |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 01-one-child-no-income | $16,129.00 | $16,129.00 | $19,491.00 | | | | Refund $247.41 |
| 02-three-children | $16,129.00 | $16,129.00 | $19,491.00 | 2 | $15,408.00 | | Owing $2,862.59 |
| 03-child-with-income | $16,129.00 | $11,128.75 | $16,439.75 | | | | Owing $9,213.16 |
| 04-child-above-saskatchewan-limit | $16,129.00 | $0.00 | $0.00 | | | | Owing $7,614.73 |
| 05-married-lower-income | $16,129.00 | | | 2 | $15,408.00 | | Owing $1,141.29 |
| 06-married-unused-child-transfer | $16,129.00 | | | | | $10,899.00 | Owing $14,708.60 |
| 07-widowed-reduced-basic | $15,452.47 | $15,452.47 | $19,491.00 | | | | Owing $63,561.20 |

Returns 01, 02 and 07 reach the Saskatchewan eligible dependant cap of
$19,491.00. Return 02 puts one child on line 58160 and counts the other two
on lines 58209 and 58210. Return 03 subtracts the child's $5,000.25 of net
income from both eligible dependant bases. In return 04 the child's net
income is $21,440.01, so both eligible dependant calculations floor at
zero. The filer enters no Saskatchewan child amount for that child.
Return 01 has $500.00 of instalments on T1 line 47600 and $252.59 of tax
payable. Return 07 keeps the Federal Worksheet row 7 ratio of
$32,118.00 divided by $75,532.00 exact through row 9. The reduced basic
personal amount then carries to Schedule 5 row 1.

Returns 05 and 06 are the two sides of one married couple living together
throughout 2025. Their net and taxable incomes are $24,000.00 and $75,000.00.
Return 05 claims $15,408.00 for both children and uses $4,509.00 of that amount
after its Saskatchewan basic personal amount of $19,491.00. Return 06 enters
the full $15,408.00 on Schedule SK(S2) line 59010 and deducts the first
spouse's adjusted taxable income of $4,509.00 on line 59120. The remaining
$10,899.00 flows through row 13 to SK428 line 58640. The federal transfer
schedule is blank because there are no federal credits to transfer.

Each JSON gives a working for every listed row through the refund or
balance owing. It includes calculated zeros and leaves blank fields and
empty totals out. Box 58209 is an integer count. Money is rounded to the
nearest cent, half up. These fixtures have no Canada workers benefit,
child care expenses or Saskatchewan active families benefit claims.

## Form T691 minimum tax

Part 1 row 1 takes T1 line 26000. With only interest income and no
deductions, the same amount carries through rows 12, 13, 27, 33 and 44.
Row 80 has no add-back, so rows 81 to 83 carry that amount. Row 92 has
no adjustment, leaving the same amount on row 93. Row 95 subtracts the
$177,882.00 exemption on row 94 and floors the result at zero.

| Return | Part 1 rows 1 and 93 | Part 1 row 94 | Part 1 row 95 |
| --- | ---: | ---: | ---: |
| 01 | $34,000.00 | $177,882.00 | $0.00 |
| 02 | $52,000.00 | $177,882.00 | $0.00 |
| 03 | $65,000.00 | $177,882.00 | $0.00 |
| 04 | $48,000.00 | $177,882.00 | $0.00 |
| 05 | $24,000.00 | $177,882.00 | $0.00 |
| 06 | $75,000.00 | $177,882.00 | $0.00 |
| 07 | $210,000.00 | $177,882.00 | $32,118.00 |

The form stops at Part 1 row 95 when it is zero. Return 07 continues
through Part 5. T1 line 30400 feeds lines 33500 and 33800, so it affects
the 50% credit on Part 1 row 98. It also flows through T1 line 35000 to
Part 2 row 2. SK428 lines 58160, 58210 and 58640 have no separate T691
entry.

| T691 part and rows | Working | Amount |
| --- | --- | ---: |
| Part 1, 96 and 97 | $32,118.00 × 20.5% | $6,584.19 |
| Part 1, 98 and 102 | T1 line 33800 of $4,481.22 × 50%. No amount on rows 99 to 101. | $2,240.61 |
| Part 1, 103 | $6,584.19 minus $2,240.61 | $4,343.58 |
| Part 2, 1 | Carry T1 line 40400. | $45,809.79 |
| Part 2, 2 and 4 | Carry T1 line 35000. No dividend credit on row 3. | $4,481.22 |
| Part 2 (5 and 7) and Part 3 (1, 6, 10 and 15) | $45,809.79 minus $4,481.22, with no further adjustment. | $41,328.57 |
| Part 5, 1 and 3 | Carry Part 1 row 103. No special foreign tax credit. | $4,343.58 |
| Part 5, 4 and 6 | Carry Part 3 row 15. No federal surtax. | $41,328.57 |
| Part 5, 7 and 11 | $4,343.58 minus $41,328.57, floored at zero. No investment tax credit adjustment. | $0.00 |

## CRA sources

Checked the saved official PDFs and their printed `(25)` marks on
**2026-12-24**. A separate exact-arithmetic calculation recomputed the
amounts from the inputs.

- [2025 T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 1 and 3–8.
- [2025 Federal Worksheet, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 1, 3 and 7.
- [2025 Schedule 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), pages 2–4, and [CRA guidance for line 30400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-30400-amount-eligible-dependant.html).
- [2025 SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3, and [Saskatchewan tax information for 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html).
- [2025 Schedule SK(S2), 5008-S2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s2/5008-s2-25e.pdf), rows 1 and 6–13.
- [2025 T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Parts 1–3 and 5.
