# Splitting pension income for 2025

Checked December 24, 2026. The saved forms print (25). BrightTax estimates one return at a time. Use the same election on both returns and enter the other person’s **line 23600 after the split**. BrightTax does not choose the split.

## What to enter

Use `pensionSplit: null` for no election. A zero election has the same effect. Otherwise confirm `meetsConditions` and use the agreed `splitAmount` from line 22 of [Form T1032](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf). Both partners must sign by the filing due date. Keep the form when filing electronically. Attach matching signed copies to both paper returns.

- **Transferring** — Enter all your own slips. For `monthsTogether` use 12 unless you married, became common-law or got back together in 2025. In those cases copy box 68030. Line 18 does not explain part months for those changes. Check with the CRA if unsure.
- **Receiving** — Copy `pensionAmountFromSplit` from line 33 and `taxDeducted` from line 36 of your completed joint form.

## How the lines work

1. The [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 5, gives the transferring partner’s eligible income on row 8. This becomes T1032 line 1. Lines 2, 8 and 16 are zero under the exclusions below, so line 17 equals line 1. Lines 18–21 allow 50% of line 17 after any proration by months over 12. Round each money row to cents, half up.
2. Line 22 goes to [21000](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-21000-deduction-elected-split-pension-amount.html) as a deduction or [11600](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-11600-elected-split-pension-amount.html) as income. The [CRA line 31400 table](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31400-pension-income-amount.html) still references older lines 14 and 28. Use the printed 2025 form.
3. The transferor uses line 31 (line 1 less line 22 through lines 23 and 30). The recipient uses line 34 (own eligible pension on 32 plus 33). Line 33 normally equals line 22. Step 4 note 1 may reduce it for a recipient under 65 with less than $2,000 on line 32 when the older partner has specified payments. A reduction requires less than $4,000 remaining after the note’s exclusions, so a reduced line 33 cannot exceed half of $3,999.99 rounded to cents. BrightTax checks these limits on the copied amount.
4. Cap [T1 line 31400](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) at $2,000. [SK428 row 33](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) takes the lesser of adjusted 31400 and $1,000 per [5008-PC line 58360](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html). [5008-D](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf) has no separate pension worksheet.
5. For [line 35](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/pension-income-splitting.html), multiply tax deducted on each transferring slip by eligible pension divided by all pension on that slip. Round once per slip, then add. Line 36 multiplies that sum by line 22 divided by **line 17**. Subtract it from all withholding on lines 37–39 or add it on lines 40–42. Carry the result to 43700.

## Partner claims

Use each person’s own line 23600 after the split for their age amounts. [Schedule 6](partner-workers-benefit-2025.md) uses your partner’s adjusted return in column 2. The split changes net income. Leave it out of working income. For [transferred credits](partner-transfers-2025.md), copy all amounts after the split, including your partner’s taxable income, pension amounts, age amounts, T1 row 96 and SK428 row 31. Do not move the pension a second time.

## Limits and other calculations

The [partner](partner-2025.md) and [pension](pensions-2025.md) restrictions still apply. Stop for a death in 2025, either person being non-resident on December 31, veterans benefits (T4A 128), retirement compensation arrangements (T4A-RCA 17) or foreign pensions in the split. Under [issue #126](https://github.com/rp6186030/canadian-tax-engine/issues/126#issuecomment-8051826241), stop when a transferring slip has eligible pension, tax deducted and non-pension income (T4A 020, 028, 042, 048, 105, 130 or [131](rdsp-income-2025.md), or T4RSP 22, 26 or 28). Line 35 supplies no allocation for that tax.

The ordinary income totals adjust OAS repayment, age and medical amounts, and the [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf) donation limit. [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) names none of the split lines separately. Lines 11600 and 21000 affect Part 1 row 1 through 23400 less 23500 and 25700 before floors. There is no add-back. Line 31400 and other credits affect row 98 through 33800, and donations affect row 99 through 34900. Part 2 rows 1 and 2 take 40400 and 35000. Part 3 row 15 feeds Part 5 row 4. Positive Part 5 row 11 stops the estimate before SK428 58360 or withholding on 43700.
