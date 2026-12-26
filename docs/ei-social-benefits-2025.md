# EI and other benefits for 2025

Checked 2026-12-23. The saved CRA slips and forms below print “(25)”. Use the current copy of each 2025 slip. Enter both lists, `t4eSlips` and `t5007Slips`, with `[]` for none. Leave blank money boxes out or use `null`. Give a yes or no answer to each slip question. Answer yes if unsure. Never enter identifying information, including box 12 on either slip. T5007 box 13 is a report code, with no amount to enter.

## [T4E](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf), pages 1 and 2

- Box 14 goes to 11900. Box 37 goes to 11905 for information. Boxes 15, 17, 33 and 37 are each included in 14. Box 20 is already in 17 or 33. None is added again.
- For a Saskatchewan resident, both box 22 and Quebec tax withheld in box 23 feed 43700 alongside tax from any other Canadian slips.
- For `hasStoppingBoxes`, box 18 needs the tax exemption rules, 21 needs line 25600, and 24 is non-resident tax. Boxes 26 and 27 make up 30, which affects line 23200 and chart row 0. Box 36 needs provincial parental insurance rules. Any of these or an unlisted code stops the estimate. The page 1 dropdown offers code 35 without a page 2 explanation.
- Copy box 7 as `"30%"`, `"0%"` or `null` for blank. The [CRA entry instructions, page 3](https://www.canada.ca/content/dam/cra-arc/itavp/covidt4eq-en.pdf#page=3) confirm the zero option. Under [issue #103](https://github.com/rp6186030/canadian-tax-engine/issues/103), BrightTax ignores a T4E when all money boxes are blank or zero and there are no stopping boxes. This leaves the benefit and withholding lines unchanged at either rate.

### Several T4Es

Checked 2026-12-24 against the T4E (25) on page 1, 5000-R (25) on page 4 and 5000-D1 (25) on page 2, linked here. Under [issue #110](https://github.com/rp6186030/canadian-tax-engine/issues/110), use line 23400 after deductions and any [RDSP adjustments](rdsp-income-2025.md). At or below $82,125, even several 30% slips give zero on 23500 and leave 42200 blank. The OAS threshold is higher. Above $82,125, BrightTax stops if more than one slip with amounts shows 30%. Each slip has its own chart and BrightTax cannot combine them safely.

The page 1 chart applies at 30% and income **above $82,125**. Row 0 is box 15 with box 30 blank. Row 1 takes line 23400 less 12500 plus the RDSP repayment on 23200. UCCB stays outside scope. Row 2 subtracts $82,125. Take 30% of the smaller of rows 0 and 2, rounding to cents once on row 4. Otherwise the EI part of 23500 is zero.

## [T5007](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5007/t5007-fill-25e.pdf), pages 1 and 2

Box 10 goes to 14400 and box 11 to 14500, including provincial or territorial supplements. For `box11NeedsReview`, check whether the person lived with a spouse or common-law partner **when paid**. Page 2 assigns the amount by net income in that case. Also stop for money paid for someone else because [some care payments have different reporting rules](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-145-social-assistance-payments.html). The separate benefits question catches benefits and repayments missing from the entered slips.

## Where the amounts go

[5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8, and [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 2–3, show how to report the totals.

- Without OAS, federal supplements or RDSP adjustments, a positive T4E row 4 goes directly to 23500 and 42200. With any of these, the [OAS worksheet](seniors-2025.md) includes EI on row 7 and combines both repayments on row 21.
- Line 14700 enters total and net income and carries in full to 25000, then 25700. The 25000 worksheet and its $93,454 test apply only with line 14600. The deduction reduces taxable income on both the T1 and [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf).

[T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1–10, names none of these benefit lines separately. Part 1 row 1 rebuilds 26000 without the floors on 23600 and 26000. It includes 11900 and 14400/14500 via 14700 in 23400, then subtracts 23500 and 25700 (including 25000). Changes to credits reach rows 98 and 99 through 33800 and 34900, and Part 2 rows 1 and 2 use 40400 and 35000. Lines 11905, 42200 and 43700 have no effect. A positive Part 5 line 11 still stops the estimate.
