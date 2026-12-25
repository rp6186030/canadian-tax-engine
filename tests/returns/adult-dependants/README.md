# 2025 Saskatchewan returns for adult dependants

Six invented returns for [issue #144](https://github.com/rp6186030/canadian-tax-engine/issues/144). All filers and dependants lived in Saskatchewan throughout 2025. The married filers lived with their spouses all year. Each single filer who claims line 30450 supports the relative in a separate home. The self-employed filer shares a home with their spouse and infirm parent, so the filer cannot claim the eligible dependant amount for the parent. Nobody else qualifies for lines 30300 or 30400 for a person claimed on line 30450. Each claim is made by one person, with no support-payment restriction or attendant or facility care claim. [CRA Income Tax Folio S1-F4-C2, paragraph 2.64](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/series-1-individuals-1/income-tax-folio-s1-f4-c2-basic-personal-dependant-tax-credits.html)

| Return | T1 30450 | SK428 58200 | SK428 58400 | T1 31800 | SK428 58480 | Outcome |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 01 Couple with a parent aged 70 | — | — | $13,986.00 | — | — | $920.53 refund |
| 02 Infirm brother | $7,822.61 | $948.61 | — | — | — | $5,381.41 owing |
| 03 Adult child with disability transfers | $3,897.75 | — | — | $1,366.75 | $8,576.75 | $11,880.46 owing |
| 04 Two provincial choices | $8,601.00 | $9,936.45 | $4,295.99 | — | — | $11,791.45 owing |
| 05 Student with tuition and medical expenses | $8,601.00 | $4,745.15 | — | — | — | $18,897.50 owing |
| 06 Self-employed filer with an infirm parent | $6,772.89 | — | $11,068.89 | — | — | $6,718.56 owing |

- Return 01 claims the provincial caregiver amount for a parent born in 1955 who lives with the couple. At $19,108.00 of net income, the parent gives exactly the $13,986.00 maximum. Schedule 5 requires an infirmity for the federal amount. [2025 Saskatchewan tax information, line 58400](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html)
- Return 02 supports an infirm brother in his own home. His $20,975.39 of net income puts both claims in their reduced ranges. Schedule 5 subtracts it from $28,798.00 and Worksheet SK428 subtracts it from $21,924.00.
- Return 03's adult child has an approved T2201 and $24,900.25 of taxable interest. Their own T1 row 98 and SK428 row 35 contain only the basic personal amounts of $16,129.00 and $19,491.00. Federal Worksheet row 7 and Worksheet SK428 row 6 are zero for an adult. The federal transfer uses row 12 and the provincial transfer uses row 11 because the child needed part of each disability amount.
- Return 04 chooses 58200 for the sister, who lives separately, and 58400 for the parent who shares the filer's home. The parent's $28,798.01 of net income is one cent over the federal limit and below the provincial caregiver limit. Only the sister has a positive Schedule 5 row 3, so box 51120 is 1.
- Return 05's adult child has $5,000.00 of current-year tuition, $17,178.85 of net and taxable income, and only the federal basic personal amount before tuition. The student's Schedule 11 uses $1,049.85 on row 16 and transfers $3,950.15 on line 32700 with a signed T2202. Saskatchewan's Schedule SK(S11) covers the student's own unused amounts. The child's $515.37 threshold on T1 row 109 leaves $3,624.91 of allowable expenses on the parent's lines 33199 and 58729. The parent paid $3,500.55 of their own expenses in the same 12 months ending December 31. The expenses were unreimbursed. Federal and Saskatchewan caps leave $666.55 and $819.55 of the parent's own expenses. The parent's income is all interest and does not meet the earned-income test for line 45200.
- Return 06's $83,500.17 of net professional income exceeds both CPP earnings maxima. Schedule 8 gives a $3,356.10 base credit on T1 line 31000, a $5,504.10 deduction on line 22200, and $8,860.20 payable on line 42100. The parent's $22,025.11 of net income reduces both caregiver claims.

The listed rows follow the 2025 forms through T1 row 167 and the refund or balance owing. The worksheets use the printed five-digit code when one appears, or the row number otherwise. Parts identify the line worksheet and, for the individual columns or charts, the dependant's position in `otherDependants`. Blank rows are omitted and calculated zeros are shown. A separate exact-arithmetic check recalculated all 614 monetary entries, six counts and six T691 proofs. Percentages use the project's nearest-cent, half-up rule.

## Form T691 minimum tax

Row 1 copies T1 line 26000. There are no adjustments through row 44, so the amount carries through rows 12, 13, 27, 33, 34 and 44 to row 81. Return 06 carries the CPP deduction from T1 line 22200 to T691 row 57, then to rows 63 and 78. Row 80 is 50% of row 78. Row 82 adds rows 80 and 81 and carries to row 83. Row 93 carries row 83 because row 92 is blank. Row 95 subtracts the exemption on row 94 and floors the result at zero. All six returns stop at row 95.

Amounts are in dollars. A dash marks an unused row.

| Return | Rows 1, 44 and 81 | Row 57 | Rows 63 and 78 | Row 80 | Rows 82, 83 and 93 | Row 94 | Row 95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 58,924.30 | — | — | — | 58,924.30 | 177,882.00 | 0.00 |
| 02 | 44,002.21 | — | — | — | 44,002.21 | 177,882.00 | 0.00 |
| 03 | 68,004.17 | — | — | — | 68,004.17 | 177,882.00 | 0.00 |
| 04 | 71,000.00 | — | — | — | 71,000.00 | 177,882.00 | 0.00 |
| 05 | 94,550.25 | — | — | — | 94,550.25 | 177,882.00 | 0.00 |
| 06 | 77,996.07 | 5,504.10 | 5,504.10 | 2,752.05 | 80,748.12 | 177,882.00 | 0.00 |

## CRA sources

Checked the saved official PDFs and their printed `(25)` edition marks on **2026-12-24**.

- T1, pages 3–8, and Schedule 5, pages 1 and 5. [5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [5000-S5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf)
- Federal Worksheet, pages 1, 6, 7 and 9. [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- Statement of Investment Income, page 1, box 13. [T5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf)
- SK428, pages 1–3, and Worksheet SK428, pages 1–2. [5008-C](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) · [5008-D](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)
- Federal Schedule 11, pages 1–2, T2202, page 2, and Saskatchewan Schedule SK(S11), page 1. [5000-S11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf) · [T2202](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2202/t2202-fill-25e.pdf) · [5008-S11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.pdf)
- Schedule 8, pages 3, 6 and 7, and Statement of Business or Professional Activities, pages 2–3. [5000-S8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) · [T2125](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf)
- Alternative Minimum Tax, Part 1, pages 1–5. [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

After the first engine run, the coordinator changed only the names of the worksheets and columns in these files so they match the engine's names. No amount changed.
