# Issue 65: Canada workers benefit

Built for a single person with no dependants, resident in Saskatchewan throughout 2025. This is an estimate, not a filed return.

## Sources checked December 23, 2026

The saved PDFs were rendered and visually inspected: all five Schedule 6 pages, T1 pages 7 and 8, and all ten T691 pages. The live CRA line pages explicitly identified tax year 2025. Nine web lookup operations were used, including two repeat page opens and one failed URL; no non-government tax source was used.

- [2025 Schedule 6, 5000-S6 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf): eligibility, column 1 calculations, optional exempt-income choice, RC210 boxes and advance-payment cap.
- [2025 T1, 5000-R E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf): pages 7 and 8, lines 41500 and 45300, their printed labels and totals.
- [Line 45300](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb.html), [eligibility](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb/who-is-eligible.html), and [claiming](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb/how-to-claim.html): DTC eligibility and approved T2201 for the supplement; claim on Schedule 6.
- [Line 41500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-41500-canada-workers-benefit-cwb-advance-payments.html): report advances through Step 4.
- [RC210 instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-41500-canada-workers-benefit-cwb-advance-payments/rc210-working-income-tax-benefit-advance-payments-statement.html): box 10 goes to 38120 and box 11 to 38122.
- [2025 T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf): no new minimum-tax row is required; see below.

## Values in data/2025/federal.json

Every value cites Schedule 6 and the date checked. Only the no-spouse, no-dependant column is supported.

| Data key | Value | Schedule 6 location |
| --- | --- | --- |
| cwbBasicWorkingBase | $3,000.00 | Page 4, row 17; page 2 says working income must exceed it |
| cwbBasicMaximum | $1,633.00 | Page 4, row 21 |
| cwbBasicReductionBase | $26,855.00 | Page 4, row 24 |
| cwbDisabilityWorkingBase | $1,150.00 | Page 4, row 30; page 2 says working income must exceed it |
| cwbDisabilityMaximum | $843.00 | Page 4, row 34 |
| cwbDisabilityReductionBase | $37,740.00 | Page 4, row 36 |
| cwbWorkingRate | 27% | Page 4, rows 19 and 32 |
| cwbReductionRate | 15% | Page 4, rows 26 and 38 |
| cwbBasicNetLimit | $37,742.00 | Page 3, basic CWB limit |
| cwbDisabilityNetLimit | $43,360.00 | Page 3, disability supplement limit |
| cwbLatestBirthDate | 2006-12-31 | Page 1: age 19 by the end of 2025 |

The printed net-income eligibility limits are kept separately from the phase-out bases. The engine does not invent a limit by dividing the maximum by the rate. Percentage rounding follows DECISIONS.md.

## Form order and zero assumptions

T1 asks for 41500 before 45300. The 41500 calculation writes Schedule 6 once; 45300 later copies row 42 or 28, or explains zero when the requested parts do not meet the working-income/net-income limits. No shared total or draft machinery changed.

- Schedule 6 uses form ID `S6`, with no `part`. Column 1 rows are named 1, 5, 6, 7, 10, 12, 13 and 15. The spouse codes 38106–38110 are never used.
- Step 2/3 is completed only for a requested part meeting the page 2 working-income minimum and page 3 net-income limit. Otherwise that step stays blank. Row 41 is explicitly zero if Step 2 was not completed.
- The printed percentage-only rows 19, 26, 32 and 38 are represented by the rate sources and workings on rows 20, 27, 33 and 39, as in the existing political worksheets. No percentage is presented as a money amount or a count.
- Rows 2 and 3 stay blank because scholarships and self-employment are still blocked. Row 1 uses only T1 10100 and 10400; the existing question still blocks unsupported non-T4 employment income.
- Rows 4 and 8 stay blank because tax-exempt income remains blocked. An active claim with T4 box 87 also gets a CWB-specific reason about the optional choice on page 2. **Coordinator-approved:** refuse that choice rather than assume an election. The existing T4 box 87 blocker remains in place even without a CWB claim.
- Row 7 is T1 23400 minus 23500, preserving a negative value; T1 23600 itself has already been floored. Row 12 applies Schedule 6's floor.
- Rows 9 and 11 stay blank because UCCB and RDSP income/repayments remain blocked. A future implementation of those items must add the Schedule 6 adjustments too.
- Spouse/dependant columns and row 14 stay blank under existing scope checks.
- Step 4 uses 38120 (row 44) and 38122 (row 47). Received advances are included even if the person claims neither part, or claims a different part from the type of advance received. **Coordinator-approved:** with neither claim, rows 43 and 49 are zero even when `meetsConditions` is false; this follows Step 4's explicit instruction. An inactive entry with zero amounts does not block a return and leaves the new lines blank.
- With an active claim but no advances, row 49 and T1 41500 are zero. With advances, row 49 is the lesser of the credit and the sum of both boxes.
- **Coordinator-approved:** `findWarnings` filters only `CWB_DISABILITY_SUPPLEMENT_CHECK` when `claimDisabilitySupplement` is true. Otherwise it remains visible. The generic CWB checklist reminder is also shown only when neither part is claimed. A supplement-only claimant gets a separate reminder to check whether the basic amount should also be claimed.

## Questions and refused entries

The conditions question lists residence, working income, age, full-time study, confinement, foreign-official tax exemption, and (only for the supplement) DTC eligibility with an approved T2201 covering 2025. It says to answer no when unsure. Tests compare complete sentences against these conditions. The RC210 question asks for totals from every slip, even without a claim, and tells someone unsure to check their slips first.

An active claim with unconfirmed conditions or a known birth year after the eligibility cutoff gives a reason and no number. Existing spouse, dependant, deceased, residency, scholarship, self-employment and exempt-income restrictions remain. Invalid booleans, negative/non-money entries, unexpected fields and missing required answers are field errors. Omitted/null advance boxes are blank; the section itself must be present or explicitly null. Combined advance-payment overflow is a field error before calculation. Error messages do not echo entered values or unknown field names.

The review fix compares a confirmed CWB disability supplement claim with Schedule 11 box 32005. If an active tuition entry answers no to disability or impairment, both `canadaWorkersBenefit.meetsConditions` and `tuition.disabilityOrImpairment` receive a conflict reason and no estimate is shown. The message explains which eligibility and CRA approval facts to check. Active means fees, carryforwards, claimed training credit, a transfer, or enrolment months; an empty entry or an unused training-credit limit alone does not trigger the check. A yes on box 32005 never establishes DTC eligibility by itself, and no claim on line 31600 is required. The saved Schedule 11 PDF, including page 2 box 32005, was visually checked on December 23, 2026. No additional web lookup was needed for the review fix. Full-time months remain unchanged: no reminder or cutoff was added.

## Minimum tax

Neither T1 41500 nor 45300 is named in T691 E (25), and neither changes its rows. Part 3 calculates regular federal tax before T1 adds advances at 41500; 45300 is refundable and is not part of T691 row 98's non-refundable credits. The `T691_T1_LINES` declaration records this finding in a comment; no line is incorrectly marked `used`, and no `stops` row was needed.

The new integration tests request both CWB parts on an invented return with $1,000,000.00 employment income and $1,100,000.00 union dues, both without advances and with $500.00 advances. T691 still produces an amount owing and the return gives only `MINIMUM_TAX_OWED`, with no estimate. The hand calculation is in the test comment.

## Validation and handoff

The item's 123 tests cover working-income and adjusted-net-income boundaries, maximums, cent rounding, both claim choices, signed row 7, RC210 caps, blank/zero entries, invalid and blocked cases, full questions, and every new result line's label, working and sources, including wording branches. Complete return tests check both T1 lines, their totals, refunds and balances owing. Review-fix tests cover conflicting and permitted tuition/disability combinations, inactive tuition, independent supplement eligibility and the basic-amount reminder. `npm ci` was run before the original build. After the coordinator merged main and the independent returns, final `npm test` passes both typechecks and all 1,958 tests across 45 files, including return coverage. `git diff --check` passes.

Independent review of this fix remains required. The builder did not open or edit `tests/returns/` or any `codex/returns-*` branch during the fix. No PR, issue comment, label change or merge was made by the builder.
