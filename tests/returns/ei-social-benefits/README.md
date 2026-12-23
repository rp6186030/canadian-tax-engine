# EI and social benefits: source checkpoint, no returns yet

Issue #56, Codex, **2026-12-23**. Work paused before calculating EI repayment.
There are no numeric fixtures in this folder and no claim of completed coverage.
No engine code, engine tests or other agents' answers were opened.

The saved 2025 T1 pages 3-8 and federal worksheet pages 2-3 were read; the two
worksheet pages were also visually inspected. Sources:

- [2025 T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf).
- [2025 federal worksheets](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf).
- [CRA T4E box descriptions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4e-statement-employment-insurance-other-benefits.html).
- [CRA T5007 box descriptions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/statement-benefits-t5007.html).

Ten web lookups were used (two searches, five form/description/sample-page
opens, and three additional PDF opens; four PDF opens in total failed). The
saved form directory does not contain T4E or T5007. Current CRA form landing
pages link 2026. Attempts at the year-specific `t4e-25e.pdf`, `t4e-25b.pdf`,
`t5007-25e.pdf` and `t5007-25b.pdf` URLs did not return accessible PDFs. A link to
a sample 2025 T4E image was found, but the full 2025 repayment chart has not
been visually inspected. No additional lookups are authorized for this issue.

The missing dependency is the official **2025 T4E slip with its repayment chart**
and the 2025 T5007 slip, supplied locally or as saved page images. The coordinator
directed Codex to stop issue #56 here and proceed with issue #55.

Confirmed scope clarification from the coordinator: **T4E boxes 18, 21 and 36
are documented refusals**. In particular, box 18 is tax-exempt benefits, box 21
would require a line 25600 deduction, and box 36 is PPIP; they must not silently
be treated as ordinary taxable EI. Box 37 is the maternity/parental amount,
already included in box 14. The future implementation must still classify every
printed box as used, information-only or refused; this checkpoint is not that
completed inventory.

The federal worksheet's line 25000 calculation is conditional on a line 14600
net-federal-supplements amount. With only workers' compensation and social
assistance, the T1 instruction carries 14700 directly to 25000. Do not apply an
OAS threshold to that direct deduction. Line 23500 requires careful order:
23400 first, then the applicable repayment, then 23600. No repayment amount has
been inferred from that general direction in place of the missing T4E chart.

Exact next step: obtain and inspect the 2025 slip pages, finish the box inventory,
then build the requested threshold/repayment, mixed-benefit and basic-personal-
amount cases from those sources; perform a separate exact-arithmetic pass and
run typecheck plus the format test. No fixture or test result is asserted here.
