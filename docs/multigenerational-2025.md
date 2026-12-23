# 2025 multigenerational home renovation tax credit — issue 66

Checked 2026-12-23. The saved 2025 PDFs were read locally; Schedule 12 pages 1–3 and T1 page 8 were also rendered and visually checked. No independent hand-worked return files were read or changed.

## Sources and amounts

- [2025 Schedule 12, 5000-S12 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s12/5000-s12-25e.pdf): pages 1–2 give eligibility; page 3 gives every calculation. Line 4 is **$50,000.00 per qualifying renovation**, shared between eligible individuals. Line 9 is **14.5%**. The printed maximum credit is $7,250 per renovation; no separate cap is needed after the expense limit. These are 2025 amounts, not the previous 15% rate.
- [2025 T1, 5000-R E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf): page 8, line 45355 and row 157; flows to 48200, row 167, then 48400 or 48500.
- [CRA line 45355 overview, explicitly tax year 2025](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45355-mhrtc.html).
- [Who can claim](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45355-mhrtc/who-claim-mhrt.html): eligibility checklist, land exception, separate structures, DTC attendant-care exception, death rules and shared costs.
- [Expenses you can claim](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45355-mhrtc/expenses-claim-mhrtc.html): expenses, exclusions, trust notification and separate renovation limits. **Date conflict described below.**
- [How to claim](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45355-mhrtc/how-claim-mhrtc.html): each claimant uses their own expenses; documentation; reimbursements and overlapping federal claims.
- [Saskatchewan information for 2025, line 58340](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html): provincial eligible expenditures are not reduced by other credits or grants. There is no blanket refusal for entering both Saskatchewan renovation and MHRTC. The separate federal reimbursement rule still applies; no provincial-credit deduction or invented prohibition is added.
- [2025 Form T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf): all ten pages read, relevant tax comparison pages visually checked.

Nine web lookup operations, counting two failed opens and two rereads of already opened pages. Seven initial page requests included the unsuccessful Schedule 12 URL and an unsuccessful long-form line-45355 URL; the saved PDF supplied the form. No further web calls were needed.

## Unresolved CRA date conflict

Schedule 12 page 2, **Qualifying expenditure**, says paid or incurred after December 31, **2022**. The live 2025 CRA **Expenses you can claim** page says after December 31, **2023**. Both links are above. This is not treated as a reason to silently select a source.

The coordinator directed this boundary: expenses after December 31, 2023 meet both sources. If any entered expense was paid or incurred in 2023, answer **no** to `meetsConditions`; the engine refuses the estimate, explains the two conflicting dates, and directs the person to the CRA. Expenses from 2022 or earlier do not qualify. This restriction is an unresolved-source limitation of BrightTax, not a claim that the 2025 form excludes 2023. A reviewer must check the conflict before approval.

## Entries, questions and boundaries

`multigenerationalRenovations` is an array, one entry per renovation, with `expenses`, `reimbursed`, `claimedByOthers`, and `meetsConditions`. Empty array or null means none; an omitted section is invalid. Each amount is nonnegative two-decimal text. Missing or null amounts are invalid; enter zero explicitly. Zero expenses mean no claim and do not trigger a false-condition refusal. A zero entry keeps its index, so a later entry is still named `Renovation 2`.

The question is a bullet list. This sentence-by-sentence source map follows its order (the introductory instruction is item 1):

| Item | What it confirms | CRA text checked |
| --- | --- | --- |
| 1 | Yes only when all confirmed; no when unsure | Product instruction; false is unsupported, with no number |
| 2 | Resident throughout 2025 | Schedule 12 page 1 notes; eligibility checklist |
| 3 | Completion in 2025; start/end of renovation period | Schedule 12 page 2 definitions; How to claim, When to claim |
| 4 | Senior or adult with DTC; attendant-care exception | Schedule 12 page 2; Who can claim checklist |
| 5 | Adult qualifying relation and complete relationship list | Schedule 12 page 2, Qualifying relation |
| 6 | Claimant resides/intends within 12 months, or related owner/trust beneficiary | Schedule 12 page 1, Eligible individual; both alternatives retained |
| 7 | Canadian dwelling; ownership at any time in 2025, including joint/trust ownership | Schedule 12 page 2, Eligible dwelling |
| 8 | Both people reside/intend within 12 months | Schedule 12 page 2; Who can claim checklist |
| 9 | Half-hectare rule and necessary-land exception | Who can claim, separate structure section |
| 10 | Enduring integral renovation; either person can occupy secondary unit | Schedule 12 page 2, Qualifying renovation |
| 11 | Facilities, local rules, new unit or conversion; separate structure permitted | Schedule 12 page 2; Who can claim, secondary unit and separate structure |
| 12 | One lifetime renovation per qualifying individual; no duplicate entries | Schedule 12 page 1 notes; Who can claim |
| 13 | Eligible claimants, own costs, agreed or Minister-decided allocation; shared maximum, not multiplied by occupants | Schedule 12 page 1 notes; How to claim, Splitting the credit |
| 14 | Reasonable directly attributable expenses before completion | Schedule 12 page 2, Qualifying expenditure |
| 15 | Expense-date restriction and conflict explanation | Both conflicting sources and coordinator decision above |
| 16 | Trust attribution, beneficiary notification, otherwise qualifying expense | Expenses you can claim, If expenses were incurred by a trust |
| 17 | Own labour/tools and complete listed ineligible costs | Expenses you can claim, DIY and exclusions |
| 18 | Related/non-arm's-length supplier GST/HST rule | Expenses you can claim, family work and exclusions |
| 19 | Receipts, supplier, work/goods, dates, invoice and payment proof | How to claim, Supporting documents; records retained, identifying data never entered |
| 20 | All reimbursements/assistance/rebates entered separately | Schedule 12 page 1 notes and page 3 line 2 |
| 21 | No same expenses in medical/HATC; distinct HATC accepted; medical unsupported | Schedule 12 page 1; How to claim, Impact on other credits; current engine scope |
| 22 | Saskatchewan claim separate; provincial assistance rule; federal rule retained | 5008-PC line 58340, Eligible expenses; Schedule 12 line 2 |
| 23 | Death situations refused rather than silently mishandled | Who can claim, If an individual dies; explicit product limitation |

`meetsConditions: false` with positive expenses refuses the whole return. This covers unresolved dates, uncertain eligibility, nonqualifying expenses, overlapping federal expenses, and death situations. The question tells the person how to answer in each case. Existing scope checks still refuse spouses, dependants, older claimants and other unsupported situations; the qualifying individual can be a different adult from the claimant.

Reimbursements cannot exceed this claimant's expenses (line 2 is included in line 1). Other claims cannot exceed $50,000 (line 6 has no negative floor). **Other claims may exceed this claimant's own expenses**: the other person incurred separate costs. There is no invalid comparison of line 5 to line 1 or line 3. Large raw expenses are capped separately before adding; the aggregate guard reports a field error rather than throwing.

## Calculations and minimum tax

Form ID is `Schedule 12`. For each nonzero-expense entry, rows 1–7 use part `Renovation N`, including the only renovation. Row 3 is the lesser of net expenses and the maximum; row 6 is the maximum minus others' claims; row 7 is the lesser of rows 3 and 6. Without a part, `45354` is row 8, and `10` is the credit. Apply the rate **once to the sum**, following the printed row order and project cent-rounding rule. Row 10 feeds T1 45355. No total-row code or shared reader/draft interfaces changed.

No new line is named by T691: neither T1 45355 nor Schedule 12 row 45354/10 changes its taxable-income adjustments or non-refundable-credit comparison. Changed T1 totals 48200, 48400 and 48500 are not used there either. Thus no `used` or `stops` entry or T691 calculation is added; the audit comment beside `T691_T1_LINES` records this conclusion. A whole-return test proves minimum tax remains unsupported even with the maximum MHRTC: $600,000 pay less $500,000 union dues produces T691 adjusted income $350,000 and minimum amount $34,008.19, greater than regular federal tax $14,505.51. The return exposes no amount.

Builder tests cover caps, shared amounts, full reimbursements, zero/blank/wrong entries, cent rounding, multiple renovations, every new line's full label/working/source, final refund/balance effects, independent Saskatchewan claims, blocked medical claims and minimum-tax refusal. Independent hand-worked returns and a different agent's review remain required.

Final builder validation: `npm ci` succeeded. `npm test` passed both TypeScript checks and 1,470 tests; the single expected failure is `tests/engine/input/coverage.test.ts`, naming only `T1 45355` as awaiting an independent hand-worked return. `git diff --check` passed. Finished before 02:15 Saskatchewan time on 2026-12-23.

## Wording review follow-up, 2026-12-23

Addressed both mandatory items in [the independent review](https://github.com/rp6186030/canadian-tax-engine/issues/66#issuecomment-7984570496). Reread all 23 condition bullets and the three amount prompts against Schedule 12 pages 1–2 and the CRA page text already obtained above; no new web lookups.

- Both residence conditions now require normally living there, rather than visits or temporary stays. The alternative qualifying-relative owner/trust-beneficiary route explicitly does not require that claimant to live there.
- The unit must explicitly be self-contained, have a private entrance and have its own facilities. Applicable local requirements and the separate-building allowance remain.
- The expense prompt includes the beneficiary's notified, reasonably attributable qualifying trust amount once. The shared-claim bullet also preserves that trust treatment, so it does not contradict the expense prompt.
- The exclusion list now names annual, recurring and routine repairs or maintenance. The records bullet also includes type and quantity of goods or services, as suggested by the reviewer.
- Full-sentence tests cover every changed sentence. Calculations, validation, rates and independent return files were not changed.

The optional section-order suggestion referred to main at `80fd23c7a52423c46df2eec3abc08db95ff141d9`. Current `origin/main` already orders disability before tuition, matching this branch's relative order of existing sections; no additional order change was made.

After pulling the coordinator's merged branch, `npm test` passed both typechecks and 1,609 tests. The only failure remains the expected independent-return coverage check for `T1 45355`. `git diff --check` passed.
