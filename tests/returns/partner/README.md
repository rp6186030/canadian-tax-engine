# 2025 Saskatchewan partner and marital-status returns

Eight invented returns for issue #113. Each filer lived in Saskatchewan throughout
2025. The partners were Canadian residents and the couples lived together on
December 31. The filer supported the partner in each case that claims the amount,
and only the filer claims it. The partners' income, where present, is interest.
All interest comes from individually owned accounts.
The returns have no dependants, transfers from a partner, pension split or RC210.

| Return | Coverage | Outcome |
| --- | --- | --- |
| 01-zero-partner-income | Partner income $0.00. T1 30300 is $16,129.00 and SK428 58120 reaches the $19,491.00 cap. | Owing $1,229.48 |
| 02-cent-below-basic | Partner income $16,128.99. Federal claim $0.01 and Saskatchewan claim $5,311.01. | Owing $10,345.34 |
| 03-higher-income-no-claim | Partner income $70,000.00 exceeds the filer's $40,000.00. Both partner amounts are blank. | Owing $5,614.73 |
| 04-age-66-low-income-partner | Partner income $7,000.00. The filer's own $50,000.00 reduces both age amounts. SK428 58220 is $2,028.00. | Owing $3,352.02 |
| 05-medical-supplement | $6,500.00 of eligible medical expenses for the couple, with a $226.06 refundable supplement. | Refund $2,756.94 |
| 06-reduced-basic | T1 30000 falls to $15,452.47, so the federal claim for a partner with $15,000.00 income is $452.47. | Owing $67,106.55 |
| 07-married-in-2025 | Married July 12 and together at year-end. The claims use the partner's whole-year $12,000.00. | Owing $7,535.58 |
| 08-widowed-before-2025 | Spouse died in 2024. The filer had no partner in 2025 and owes the same tax as return 03. | Owing $5,614.73 |

T1 page 1 takes the year-end status and, for a current partner, the partner's
whole-year net income. Read those unnumbered page 1 fields from the input.
Return 07 would show July 12 in the page 1 date box. Its
`statusChangedIn2025` is false under the issue's entry rule, which uses true for
a change to separated, divorced or widowed. The Schedule 5 box 55220 is blank
in all eight returns. The Saskatchewan calculation is printed on SK428 page 1
at rows 11, 12 and 58120.

Return 05 uses the filer's own $44,585.00 net income for both medical expense
floors. For the supplement, the `Line 45200 worksheet` part includes the filer's
column and the combined rows. The `Line 45200 worksheet, column 2` part carries
the partner's $10,000.00 through rows 1, 3 and 5. Adjusted family net income is
$54,585.00. The medical claim yields $1,290.61 at 25%. The reduction of $1,064.55
leaves $226.06. The partner has no working income, so the Schedule 6 secondary
earner exemption is $0.00. Family income exceeds the $49,393.00 basic CWB limit.
Neither partner is eligible for the disability tax credit. The other returns
have interest income only and no working income.

Each JSON lists the applicable numbered form rows through T1 row 167 and the
resulting balance or refund. It includes calculated zeroes and leaves blank
fields out. The `working` gives the source or arithmetic for each entry.
Percentage calculations follow the project's nearest-cent, half-up rule. The
basic personal amount worksheet keeps the row 7 ratio exact through row 9.

## Form T691 minimum tax check

Part 1 starts at row 1 with T1 line 26000 and carries that amount through rows 12,
13, 27, 33, 34 and 44. Return 05 is the only return with an amount at row 58.
It flows through rows 63 and 78. Row 80 is 50% of row 78, so it adds $207.50
to the $44,585.00 carried from row 44 to row 81. For the other returns that
addition is zero. Rows 82 and 83 carry the resulting amount to row 93. There are
no dividend or capital gains adjustments at row 92. Row 94 is the $177,882.00
basic exemption in each calculation. Row 95 is row 93 minus row 94, floored at
zero.

| Return | Part 1 row 1 | Part 1 row 58 | Part 1 row 93 | Part 1 row 95 |
| --- | ---: | ---: | ---: | ---: |
| 01-zero-partner-income | $40,000.00 | — | $40,000.00 | $0.00 |
| 02-cent-below-basic | $60,000.00 | — | $60,000.00 | $0.00 |
| 03-higher-income-no-claim | $40,000.00 | — | $40,000.00 | $0.00 |
| 04-age-66-low-income-partner | $50,000.00 | — | $50,000.00 | $0.00 |
| 05-medical-supplement | $44,585.00 | $415.00 | $44,792.50 | $0.00 |
| 06-reduced-basic | $210,000.00 | — | $210,000.00 | $32,118.00 |
| 07-married-in-2025 | $54,000.00 | — | $54,000.00 | $0.00 |
| 08-widowed-before-2025 | $40,000.00 | — | $40,000.00 | $0.00 |

The form stops at row 95 when it is zero. Return 06 continues as follows.

| T691 part and rows | Working | Amount |
| --- | --- | ---: |
| Part 1, 96–97 | $32,118.00 × 20.5%. | $6,584.19 |
| Part 1, 98 and 102 | T1 33800 of $2,306.22 × 50%. Rows 99–101 are blank. | $1,153.11 |
| Part 1, 103 | $6,584.19 minus $1,153.11. | $5,431.08 |
| Part 2, 1 | T1 line 40400. | $45,809.79 |
| Part 2, 2 and 4 | T1 line 35000, with no dividend credit. | $2,306.22 |
| Parts 2 (5 and 7) and 3 (1, 6, 10 and 15) | $45,809.79 minus $2,306.22, with no carryover or other federal tax adjustments. | $43,503.57 |
| Part 5, 1 and 3 | Part 1 row 103, with no special foreign tax credit. | $5,431.08 |
| Part 5, 4 and 6 | Part 3 row 15, with no federal surtax. | $43,503.57 |
| Part 5, 7 and 11 | Floor $5,431.08 minus $43,503.57 at zero, with no investment tax credit adjustment. | $0.00 |

The partner amount, age amount and non-refundable medical credit feed Part 1
row 98 through T1 line 33800. They also feed Part 2 row 2 through T1 line 35000.
There is no separate T691 entry for SK428 58120 or T1 45200. All eight returns
owe zero minimum tax.

## CRA sources

Checked the saved PDFs on **2026-12-24**, including the printed `(25)` edition
marks. A separate exact-arithmetic check recomputed the entries from the inputs.

- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 1 and 3–8.
- [Schedule 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), page 2 and footnote (1), and [CRA guidance for the partner amount](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-30300-spouse-common-law-partner-amount.html).
- [Federal Worksheet, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 1, 3, 4, 7 and 9, and [CRA guidance for the medical supplement](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45200-refundable-medical-expense-supplement.html).
- [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), pages 1–3.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 3–6, and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3, [Worksheet SK428, 5008-D](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), page 1, and [Saskatchewan tax information for 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html).
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Parts 1–3 and 5.

After comparison with the engine, only names changed: Schedule 5 rows carry the printed section "Line 30300", the partner column is written "column 2", and three Schedule 8 rows use their printed row numbers. No amount changed.
