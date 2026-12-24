# T4A income for students and apprentices

Seven invented 2025 Saskatchewan returns for [issue 93](https://github.com/rp6186030/canadian-tax-engine/issues/93).
Each person is single, lived in Saskatchewan throughout 2025 and at the end of
2024, and has no dependants. All awards are post-secondary bursaries or
scholarships outside employment and business. No one claims a disability
amount or needs an impairment exception. Only return 06 claims the CWB.

| Return | What to check | Result |
| --- | --- | --- |
| 01-summer | The entire award is exempt. Leave 13010 blank. After the $250.00 training credit, use $1,090.25 of tuition and carry forward $3,659.75. | Refund $1,750.00 |
| 02-basic | Two box 105 amounts share one $500.00 exemption. | Owing $1,239.73 |
| 03-part-time | Required materials and the basic exemption leave $400.00 taxable. | Nil $0.00 |
| 04-resp | Box 042 goes to 13000 and box 022 to 43700. | Refund $685.27 |
| 05-apprentice | Box 130 adds to income without increasing pensionable or insurable earnings. | Owing $644.52 |
| 06-workers-benefit | Taxable bursary income alone feeds Schedule 6 row 2. The 27% calculation rounds up at half a cent. | Refund $810.14 |
| 07-mixed-cents | Three awards share one basic exemption after the two enrolment exemptions. RESP income stays separate. No T4. | Owing $308.20 |

Each file compares the listed rows through T1 row 167. Blank fields and
unfed totals are omitted. Calculated zeros remain. In 03 neither settlement
box applies. Schedule 6 uses the taxpayer's column. In 01 the student spent
more than 13 weeks in full-time study and cannot claim the CWB.

I used the printed forms and decimal arithmetic, then checked every amount
again from the inputs in integer cents with half-up rounding. The second
script also checked the month count and T691 Part 1. The only adjustment
is half of line 22215 where applicable. All seven have zero on T691 row 95.
The scratch scripts stay outside the repository. Engine comparison and
independent review remain separate.

## CRA sources checked 2026-12-23

I checked the printed (25) editions in the saved CRA package.

- [T4A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf), pages 1–2, boxes 022, 042, 105 and 130.
- [Folio S1-F2-C3](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-2-students/income-tax-folio-s1-f2-c3-scholarships-research-grants-other-education-assistance.html), effective February 27, 2025, paragraphs 3.90–3.97, 3.101 and 3.103. This supplies the 2025 rules. The [part-time chart](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-13000-other-income/scholarship-exemption-part-time-enrolment.html) supplies the row sequence for 03. Its live year range has rolled forward.
- [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8, and [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 7, top-up credit.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 3–6, and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1.
- [Schedule 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf), pages 1–2, and [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), pages 1–5.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3, and [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1–5.
