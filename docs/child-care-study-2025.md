# Child care while studying in 2025

Checked 2026-12-25 against [T778 E (25), pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) and [CRA Folio S1-F3-C1, paragraphs 1.37 and 1.45–1.46](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c1-child-care-expense-deduction.html). See [issue #215](https://github.com/rp6186030/canadian-tax-engine/issues/215) and the [basic claim](child-care-2025.md).

## School records

Answer `questions.childCareStudy` yes if you were the only person supporting the child and studied in 2025, or if you had higher net income and both of you studied at the same time. Answer yes if unsure and leave `childCare.study` blank until you can confirm the counts. A missing or null group stops the estimate only if Part D could add to your deduction.

T778 page 2 requires a program of at least three consecutive weeks at a secondary school, college, university or other designated institution. This includes certified occupational skills programs. Full time requires at least 10 hours a week on courses or program work. Part time requires at least 12 hours of courses in a calendar month.

- `fullTimeWeeks` counts weeks of full-time enrolment. With another person, count only weeks when both studied full time. For a higher earner completing Part D, these cannot exceed the Part C weeks on line 11. Lower and equal earners skip both parts.
- `months` counts part-time months for a sole supporter. With another person, count months of simultaneous enrolment in any combination of full-time and part-time programs. Exclude any month containing even part of a week counted on line 16.
- Enter both counts, using zero for none. The ranges of 0–53 weeks and 0–12 months and the Part C calendar check catch impossible totals. Only school records establish actual dates. A no answer beside study months or a study award gives a reminder. Neither [Schedule 11, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf) nor a scholarship establishes the dates.

## Calculation

Use Part D only if line 7 equals line 6 and at least one period qualifies. The lower earner or the agreed claimant with equal income stops at line 9. Line 6 already counts taxable awards and [T4A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf) box 130 once. [Scholarship exemptions](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-2-students/income-tax-folio-s1-f2-c3-scholarships-research-grants-other-education-assistance.html) and RESP educational assistance stay out of earned income.

| T778 lines | Calculation |
| --- | --- |
| 15–18 | Multiply line 4 by 2.5%, then by each count. Add the two amounts on 67990. |
| 19–20 | Subtract the basic deduction on line 9 or 14 from the annual limit and from eligible costs separately. |
| 21 | Take exactly two thirds of line 23600 without lines 21400 and 23500. Round once to cents. |
| 22 | Only with Part C, subtract line 6 from 67980. T778 prints no floor. Folio paragraph 1.46 describes the excess, so use zero for a negative difference to preserve line 14. |
| 23–25 | Take the least of lines 18–22 that apply. Add line 9 or 14. Carry line 25 to T1 line 21400 once. |

[5000-R, page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) puts 21400 before several deductions. Line 21 uses the same calculation as the income comparison, including [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) and 21500. The [disability supports](disability-supports-2025.md) calculation first runs a separate return without 21500. This ends the dependency. No study count adds income on 15000.

The final deduction changes 23400 before [EI repayment](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf). [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) and the [medical supplement](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) use signed net income. [Northern residents](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2222/t2222-25e.pdf), [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) and [family benefits](benefits-2025.md) use the completed return.

[T691 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) names only 21400 from this claim. Part 1 row 52 takes it in full, through rows 53, 54, 63 and 78 to the 50% add-back on row 80. Row 1 uses signed income after 23500 and 25700. A change to 25500 also reaches row 62. Credits reach rows 98–99 and ordinary tax reaches Part 2. No T778 box enters separately. The [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) test stops at one cent owing on Part 5 line 11.
