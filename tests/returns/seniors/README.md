# OAS, CPP and age amounts for 2025 Saskatchewan returns

Eight invented returns for [issue #105](https://github.com/rp6186030/canadian-tax-engine/issues/105). Each person is single, lived in Saskatchewan throughout 2025 and has no dependants or unlisted claims. The returns use `compare: listed` and show the applicable form amounts through the refund or balance owing. Each entry has a working and uses the five-digit CRA field when printed, or the printed row identifier otherwise. Calculated zeroes are included. Blank claims, rows skipped by the form and totals with no filled component are omitted.

| Return | Coverage | Outcome |
| --- | --- | --- |
| 01-oas-and-cpp | OAS and CPP retirement pension with withholding from both slips | Refund $280.00 |
| 02-low-income-supplement | Same pensions, plus a $6,500.00 federal supplement on line 14600 and deduction on line 25000 | Refund $280.00 |
| 03-one-cent-over-repayment-threshold | Line 23400 is $93,454.01. The repayment worksheet applies and rounds to $0.00 | Owing $20,113.34 |
| 04-full-repayment | $165,000.00 in interest and repayment of the full $8,000.00 of OAS remaining after recovery of a prior overpayment | Owing $58,670.28 |
| 05-turned-65-in-december | CPP disability on lines 11400 and 11410. Born in 1960 and eligible for the federal and Saskatchewan age amounts and the senior supplement | Refund $550.00 |
| 06-pay-at-67-no-election | 12 CPP months, CPP2, and a $2,162.65 OAS repayment that leaves net income at the $105,709.00 federal age amount cutoff | Owing $6,414.98 |
| 07-pay-at-66-elected-in-june | Six CPP months, including June. Federal and provincial age amounts both phase down | Owing $2,978.51 |
| 08-pay-at-72 | Zero CPP months, with EI still payable. Net income of $45,522.00 qualifies for the full federal age amount | Refund $165.33 |

Return 04 deducts $200.00 of OAS overpaid before 2025 and recovered in 2025. For this case the CRA says “you can claim a deduction on line 23200 of your return for the amount you repaid.” That deduction flows into line 23400. The repayment worksheet uses the same box 20 amount on row 4 to reduce the cap from $8,200.00 to $8,000.00. Row 13 stays blank because it covers RDSP repayments. The income-based result on row 18 is $13,476.90, so row 19 uses the $8,000.00 cap. Row 21 carries that amount to T1 lines 23500 and 42200. [CRA line 23200 instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-23200-other-deductions.html)

Return 05 reaches age 65 in December and starts OAS and CPP retirement the following January. The CPP disability benefit already included in box 20 appears on line 11410 for information. The employment returns have adjusted family net income above the Schedule 6 basic benefit cutoff of $37,742.00 for a single person with no eligible dependant. [OAS first payment](https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/while-receiving.html) · [CPP disability toolkit, page 32](https://www.canada.ca/content/dam/canada/employment-social-development/programs/pension-plan-disability-benefits/reports/cpp-disability-toolkit-interactive-EN.pdf#page=32)

## Form T691

Part 1 row 1 copies T1 line 26000, which already reflects any deduction for prior OAS recovery, current social benefits repayment or federal supplement. No adjustment on rows 2 through 44 changes that amount. In these returns row 58 is the only applicable add-back. It copies T1 line 22215 where calculated, and flows through rows 63 and 78 to the 50% calculation on row 80. Row 81 carries row 44, and rows 82 and 83 carry the sum of rows 80 and 81. With row 92 blank, row 93 equals row 83. Page 5 ends the minimum tax calculation when row 95 is zero. In the table, zero in row 58 denotes a zero add-back, including where there is no line 22215 entry.

| Return | Row 1 taxable income | Row 58 enhanced CPP | Row 80 half of row 58 | Row 93 adjusted taxable income | Row 94 exemption | Row 95 after exemption |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | $14,300.00 | $0.00 | $0.00 | $14,300.00 | $177,882.00 | $0.00 |
| 02 | $14,300.00 | $0.00 | $0.00 | $14,300.00 | $177,882.00 | $0.00 |
| 03 | $93,454.01 | $0.00 | $0.00 | $93,454.01 | $177,882.00 | $0.00 |
| 04 | $175,300.00 | $0.00 | $0.00 | $175,300.00 | $177,882.00 | $0.00 |
| 05 | $12,000.00 | $0.00 | $0.00 | $12,000.00 | $177,882.00 | $0.00 |
| 06 | $105,709.00 | $1,074.00 | $537.00 | $106,246.00 | $177,882.00 | $0.00 |
| 07 | $66,037.50 | $222.50 | $111.25 | $66,148.75 | $177,882.00 | $0.00 |
| 08 | $45,522.00 | $0.00 | $0.00 | $45,522.00 | $177,882.00 | $0.00 |

## Sources and checks

Checked December 24, 2026 against the saved CRA PDF pages marked `(25)` and the CRA slip and line instructions. The first pass used the printed forms with Decimal arithmetic and the project's nearest-cent, half-up rounding. A separate script rebuilt the calculations from the fixture inputs using integer cents and exact fractions. It matched all 918 amounts and all three Schedule 8 month counts and checked the T691 table. The format test covers the original top-level returns, so the separate script also checked these fixtures for unique form entries and complete workings. Independent review and comparison with the engine are pending.

- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8.
- [Federal Worksheet, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 1–4 and 7.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 1–6.
- [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), page 3.
- [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3, and [Worksheet SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), page 1.
- [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), Part 1, pages 1–5.
- [T4A(OAS) box instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4a-oas-statement-old-security.html) and [T4A(P) box instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4a-p-statement-canada-pension-plan-benefits.html).

Coordinator note (2026-12-24): Schedule 8 Part 3 rows 50339, 50340 and 50341 were renamed to their printed row numbers 1, 8 and 21, as in the other folders, and the zero row T1 42200 was removed from return 03. No amount changed.
