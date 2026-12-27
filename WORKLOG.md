# Work log

What each agent did, newest at the bottom. Raj reads this, so use short plain sentences.

Every agent adds one entry before it finishes a task, in the same branch as the work. Reviewers do not change the branch they check, so Opus adds their entry when the work is merged. Never include real names, SINs or client data.

Use this layout:

```
### YYYY-MM-DD HH:MM - #issue - agent and model - role (builder, hand-worked returns or reviewer)
- Did:
- Tested:
- Left or unclear:
```

Work before this log is recorded in the GitHub issues and pull requests.

## Entries

### 2026-12-23 20:55 - #56, #87, #88 - Opus 5.6 - coordinator
- Did: found the CRA's 2025 T4E and T5007 slips, which unblocks EI benefits. Saved most of the other 2025 slips and forms that later items need. Opened tasks for tips and for moving expenses. Started this log.
- Tested: the T4E and T5007 were opened and both print "(25)". The other saved forms still need that check when they are used.
- Left or unclear: Form T929 for 2025 was not found.

### 2026-12-23 21:10 - #90 - Codex GPT-6.3 Astra - builder
- Did: Added Schedule 3 for shares, mutual fund units, bonds, crypto-assets and T5 box 18. Positive taxable gains reach T1 line 12700. Net losses stay on Schedule 3. Updated the minimum tax check.
- Tested: Checked the 2025 forms, each new line, rounding, refusals, large totals, credits, refunds and a one-cent minimum tax bill. Type checks and 2,568 tests passed.
- Review fixes: Clarified personal sales, family transfers, foreign currency, split income, T-bills, stripped bonds and superficial losses. Added examples for foreign property and a checklist note for net losses.
- Retested: Both type checks and all 2,760 tests passed. All 272 returns matched the previous results, apart from one new net loss reminder.
- Left or unclear: The updated questions and checklist need a second review. The calculations are unchanged.

### 2026-12-23 21:02 - #90 - Codex GPT-6.3 Astra - hand-worked returns
- Did: worked eight Saskatchewan returns from the 2025 CRA forms. Showed why none owes minimum tax.
- Tested: a separate calculation checked all 816 amounts and the exact ratio. npm ci, the typecheck and all 29 format tests passed.
- Left or unclear: the coordinator still needs to compare these returns with the engine. GitHub showed no comments on #90, so I used the issue body.

### 2026-12-23 20:56 - #87 - Codex gpt-6.2-sol - builder
- Did: added tips and occasional earnings to line 10400 and used them for the employment amount, Canada workers benefit and refundable medical supplement. Kept the questions for missing regular pay and other unsupported income.
- Tested: checked the printed 2025 forms, tested both one-cent cutoffs, safe totals, and the refund or balance. Compared 18 returns with line 10400 blank against the previous engine and confirmed that a tips-only return can still be refused for minimum tax.
- Left or unclear: the coverage test is waiting for the separate hand-worked returns for line 10400. An independent review is still due.
- Review fixes: merged moving expenses, caught emergency volunteer pay missing from a T4, kept the existing estimate for clergy housing on a T4, and added moving and wage-loss tests. All 2,658 tests passed, including the joined returns.

### 2026-12-23 20:52 - #87 - Sonnet 5.6 - hand-worked returns
- Did: added 6 hand-worked returns with tips in `tests/returns/tips/`, worked from the 2025 CRA forms. I did not look at the builder's work or the engine's answers.
- Tested: a second script matched all 648 amounts. The typecheck and the return format test pass. The new returns have not been run against the engine.
- Left or unclear: someone still has to run these against the engine. The format test does not look inside the new folder.

### 2026-12-23 20:59 - #56 - Codex GPT-6.3 Astra - builder
- Did: added T4E and T5007 slips, the EI repayment and the deduction for workers' compensation and social assistance. Tax withheld on T4E slips now counts with or without a T4.
- Tested: checked the 2025 forms, repayment limits, rounding, invalid slips, large totals, minimum tax, refunds and balances. Type checks and 2,588 tests passed.
- Left or unclear: one coverage test awaits the separate hand-worked returns. Independent review is still needed. T4E code 35 has no printed explanation, so it stops the estimate.

### 2026-12-23 20:55 - #56 - Sonnet 5.6 - hand-worked returns
- Did: worked 8 returns for EI, workers' compensation and social assistance from the 2025 CRA forms, in tests/returns/ei-social-benefits/.
- Tested: a separate exact-arithmetic script matched all 1,179 money entries. The typecheck and the format test pass. The engine was not run on these returns.
- Left or unclear: the builder's engine still has to be compared with them. Only the T4E repayment chart rows are listed, not the line 23500 worksheet, as the coordinator decided.

### 2026-12-23 20:56 - #88 - Codex gpt-6.3-astra - builder
- Did: added moving expenses for one employee move, including the amount left for a future year.
- Tested: checked all 30 rows, distance and cost limits, CPP, credits, refunds and minimum tax. Both typechecks and 2,573 tests passed.
- Left or unclear: the only failing test awaits the independent return for line 21900. A reviewer still needs to check the work. If splitting CPP changes the claim, no estimate is shown.
- Review fixes: corrected zero-pay carryforwards and split CPP messages, showed kilometres on row 29 and clarified mortgage penalties. Both typechecks and all 2,585 tests passed, including the six joined returns.

### 2026-12-23 20:54 - #88 - Sonnet 5.6 - hand-worked returns
- Did: added six moving expense returns in tests/returns/moving, worked from the 2025 CRA forms. They cover every row of Part 4, a claim limited by income with an amount to carry forward, income partly from the new job, the vacant-home limit, a repayment from the employer and a tax bracket change.
- Tested: a second script recalculated all 698 rows and they match. npm ci, the typecheck and the format test pass. The engine was not run on these returns.
- Left or unclear: another agent must check the returns. T1-M rows 1 to 3 (kilometres) are not listed, and these returns use the form name T1-M with no part, a naming choice to match against the engine.

### 2026-12-23 21:07 - #88 - Opus 5.6 - reviewer
- Did: checked moving expenses twice against Form T1-M and the CRA page for 2025, using my own Python calculator. The first check asked for two changes: give an answer when the new job paid nothing in 2025, and show distances in kilometres instead of ten times as much. The second check approved commit 6c33879.
- Tested: 8,300 random returns in the first check and 8,000 in the second all agree with the engine, as do the boundary cases and 120 returns around minimum tax. 1,744 returns without a claim are the same as before. All 2,585 tests pass.
- Left or unclear: claims that depend on splitting enhanced CPP between two jobs are still refused, because the CRA form does not say how to split it. One more test would help, for a person whose deductions use up nearly all their pay from the new job.

### 2026-12-23 21:08 - #56 - Opus 5.6 - reviewer
- Did: checked EI benefits, workers' compensation, social assistance and the EI repayment against the 2025 CRA forms with a separate Python calculator. Approved commit 170e8dd.
- Tested: 3,529 returns agreed, including 102 refused for minimum tax. 3,480 returns kept the same amounts as main without these slips or with all-zero slips. All 17 deliberate breaks were caught. Type checks and 2,597 tests passed.
- Left or unclear: nothing blocking. Two T4Es at 30% are refused even at low income, as decided. FHSA and some other claims were not in the separate calculator, because this item does not change them.

### 2026-12-23 21:25 - #94 - Codex GPT-6.3 Astra - builder
- Did: added T777 and line 22900. After review, grouped the questions by cost, clarified telework and the GST/HST rebate, counted same-job tips and occasional earnings, and added a reminder for unused home costs. Moving expenses now account for lines 22215 and 22900 automatically.
- Tested: checked the 2025 forms, full questions, home and vehicle limits, all three moving cases, refunds and minimum tax to the cent. Both type checks and all 2,894 tests passed. No hand-worked returns changed.
- Left or unclear: the changes need another independent review. Upkeep of the work space alone is still outside scope.

### 2026-12-23 21:19 - #94 - Codex GPT-6.3 Astra - hand-worked returns
- Did: worked seven Saskatchewan returns from T777 through the refund or balance owing. The README shows why none owes minimum tax.
- Tested: a separate script checked all 723 rows and the T691 table using exact fractions. npm ci, the typecheck and all 29 format tests passed. The format test covers the original folder only.
- Left or unclear: independent review and comparison with the engine are still pending. GitHub showed no comments on #94, so I used the issue body and the assignment.

### 2026-12-23 21:22 - #93 - Codex GPT-6.3 Astra - builder
- Did: Added student and apprentice T4As, withholding and Schedule 6 row 2. After review, added a reminder when only the basic exemption applies because no program amounts were entered. Clarified the school and part-time questions and pointed to the T2202 months.
- Tested: Mixed awards, exemption boundaries, refusals, tuition, training credit, basic personal amount, refunds, balances and minimum tax. Checked tips with awards for the workers benefit and oversized income. Type checks and all 2,788 tests passed, including the independent returns.
- Left or unclear: Review of the fixes remains.

### 2026-12-23 21:20 - #93 - Codex GPT-6.3 Astra - hand-worked returns
- Did: worked seven student and apprentice returns from the 2025 CRA forms, including mixed awards and a bursary that qualifies for the Canada workers benefit. None owes minimum tax.
- Tested: a separate calculation in cents matched all 609 amounts and the enrolment count. npm ci, the typecheck and all 29 format tests passed.
- Left or unclear: the coordinator still needs to compare the returns with the engine and arrange review.

### 2026-12-23 21:24 - #87 - Opus 5.6 - reviewer
- Did: Reviewed tips and occasional earnings three times. At 62b68b3 I requested changes: emergency volunteer pay without a T4 was no longer refused by name. At a10f385 I requested changes: the moving claim counted tips as new workplace pay, so it refused some valid claims and allowed some that were too large. Both are fixed. Approved 5fb8cee.
- Tested: npm test passed each time (2,607, 2,716, then 2,719 tests). Expected answers came from my own calculator, written from the CRA forms.
  First check: 12,000 random returns and 1,616 boundary cases matched; 3,586 returns without tips matched main; 3,000 returns with tips matched the same pay on a CPP and EI exempt T4; 15 of 16 deliberate breaks were caught.
  Second check, with main 55471dc merged in: 3,000 returns with tips, 3,000 with tips plus EI or workers' compensation slips, 1,500 with moving costs and no tips, and the boundary cases matched. 183 of 3,000 with tips and moving costs were wrongly refused. 4,400 returns without tips matched main, and 2,000 tips and exempt T4 pairs matched. The joined total check accepts the largest safe total and rejects one cent more. All 6 deliberate breaks were caught, including the one missed before. Volunteer pay is refused by name, and clergy housing on an entered T4 gives the same answer as main.
  Third check: 6,000 returns with tips and moving costs matched, including those 183. The second check's other random returns still match. 6,000 returns without tips, 2,306 with moving claims, matched main apart from the reworded message and note. The new tests fail on the old code.
- Left or unclear: Nothing blocks. The engine does not print Form T691 row amounts, so only its owed or not owed result was compared. As on main, some entries of about $90 trillion stop with an error instead of a clear message.

### 2026-12-23 21:40 - #90 - Opus 5.6 - reviewer
- Did: checked capital gains, losses and T5 box 18 against the 2025 CRA forms and Guide T4037 with my own Python calculator. Asked for five wording changes at faceca8 and two at 19ae278 (superficial losses and registered accounts). Approved b36bad8, which changes only that wording and its test.
- Tested: 4,169 returns agreed in each of the first two checks, the second time with tips, EI and moving expenses mixed in, and one cent either side of owing minimum tax. All 15 deliberate breaks were caught in the first check. For b36bad8 I read the difference and ran the tests: all 2,760 passed.
- Left or unclear: Form T691 rows are not printed, so they were checked by reading the code and by where the minimum tax refusal starts. Gains with workers' compensation or social assistance above about $90 trillion stop with a raw error instead of a message.

### 2026-12-23 21:37 - #93 - Opus 5.6 - reviewer
- Did: checked student and apprentice T4As twice against the 2025 CRA forms and the scholarship folio with a separate Python calculator. Asked for three changes on commit 8375e6a, then approved commit 12e3fec with tips joined in.
- Tested: 3,218 returns agreed in the first check and 3,464 in the second, including 70 refused for minimum tax. In each check, 700 returns kept the same amounts as main without this entry or with all-zero slips. 24 of 25 deliberate breaks were caught. Type checks and 2,788 tests passed.
- Left or unclear: nothing blocking. No test covers a very large HBP or LLP shortfall together with a T4A, but the engine handles it correctly. The CRA web pages for students now show 2026, so the 2025 folio was used.

### 2026-12-23 21:54 - #99 - Codex GPT-6.3 Astra - builder
- Did: Added sole-owner rental income and expenses on T776 and T1 lines 12599 and 12600. Added the CCA reminder and checks for losses, minimum tax and oversized totals.
- Tested: Both type checks and 2,886 tests passed, including 58 rental and rate tests. Checked 90,300 combinations of net rent and carrying charges against the T691 upper bound with integer arithmetic.
- Left or unclear: Only the expected coverage check failed. Independent returns and review are pending. The whole loss is used to screen for minimum tax because line 9270 can also include interest. This can stop a return that would pass with exact charges.

### 2026-12-23 21:49 - #99 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked seven Saskatchewan rental returns from the 2025 CRA forms and showed the T691 rows that rule out minimum tax in each case.
- Tested: A separate exact-arithmetic check matched 722 amounts and all 70 T691 values. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The coordinator still needs to compare these returns with the engine.

### 2026-12-23 21:50 - #98 - Codex GPT-6.3 Astra - builder
- Did: Added taxable RRSP withdrawals, Schedule 7 Part E, T4 retiring allowances and T4A box 028 other income. Added filing reminders and checks for transfers, self-employment and other unsupported amounts.
- Tested: Type checks and all 2,897 tests passed. Checked the plan limits, repayment shortfalls, tax withheld, benefits, donations, refunds, large totals and a one-cent minimum tax bill.
- Review fixes: Merged #94. Clarified ordinary RRSP contributions from severance and kept T4A amounts out of tips. Added the LLP total limit to the question, corrected-slip guidance and reminders for a withdrawal and required repayment under the same plan.
- Retested: Both type checks and 2,974 tests passed. Compared all 293 returns with the merged version before the wording changes. All 43,633 result lines, outcomes and refusal reasons matched.
- Left or unclear: A second review is pending. The person filing checks prior LLP withdrawals and answers the Schedule 7 address question.

### 2026-12-23 21:52 - #98 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked seven Saskatchewan returns for RRSP withdrawals, retiring allowances and T4A other income from the 2025 CRA forms. The README shows why none owes minimum tax.
- Tested: A separate calculation in integer cents matched all 909 entries and checked the minimum tax results. npm ci, the typecheck and all 29 format tests passed.
- Left or unclear: The coordinator still needs to compare the returns with the engine and arrange review.

### 2026-12-23 21:55 - #94 - Claude Opus 5.6 - reviewer
- Did: checked T777, line 22900, the questions, the moving rule and Form T691 against the 2025 CRA forms and Guide T4044, first at 0b431e5 and again at b884171. The first check asked for five changes: telework, tips in the home office limit, the moving share of line 22900, shorter question groups and the GST/HST rebate question. All five are done. Approved at b884171.
- Tested: a separate calculator agreed with the engine on 3,060 returns in the first check and 2,950 in the second, including refusals. The second set mixed in gains, student awards, tips and moves, with minimum tax checked one cent either side. Returns without this entry match main. All 31 deliberate breaks were caught. Type checks and 2,894 tests passed.
- Left or unclear: nothing blocking. Upkeep of the work space alone stays refused. A person with both vehicle and parking costs sees two statements twice.

### 2026-12-23 22:10 - Session - Opus 5.6 - coordinator
- Did: merged six parts (#56, #87, #88, #90, #93, #94), each built by one agent, checked against returns worked by hand by a second, and approved by a third.
- Tested: every merge passed all tests on GitHub. A mixed check of the six parts together is running on Codex, in the workspace codex-mixed-check.
- Left or unclear: RRSP withdrawals (#98) and rental income (#99) are built and pushed but not merged. Each waits for its review. The latest comment on each issue says what comes next. The engine report (PR #37) does not cover tonight's parts yet.

### 2026-12-23 22:08 - #98 - Opus 5.6 - reviewer
- Did: checked RRSP withdrawals, retiring allowances and T4A box 028 twice against the 2025 CRA forms and guides with my own Python calculator. At e8e8624 I asked for two wording changes: the transfer question refused ordinary RRSP contributions made with severance money, and a T4A box 028 honorarium could be counted twice as tips. Both are fixed. Approved 5079378.
- Tested: 4,994 returns agreed in each check, including 43 refused for minimum tax and bills of one cent. Each time, 1,500 returns without this entry were identical to main, all-zero entries gave the same amounts, and another 1,500 matched equal entries on main. All 19 deliberate breaks were caught in the first check. Type checks and 2,974 tests passed at 5079378.
- Left or unclear: nothing blocking. Form T691 rows are not printed, so only owed or not owed was compared. Employment expenses were not mixed into these returns. BrightTax cannot see Lifelong Learning Plan withdrawals from earlier years, so the person confirms that limit.

### 2026-12-23 22:10 - Mixed-return check - Codex GPT-6.2 Sol - reviewer
- Did: Created the independent Python oracle and parallel audit runner under `tools/mixed-check/`. Reviewed engine commit `d54e634bb510a6573fad0c3a57d266cac6f2fe58`. T1-M row 28 wrongly subtracts old-workplace expenses in the all-new-T4 case. The one-cent witness creates one cent of EI repayment that is not owed. A split-pay case displayed an incorrect row 28 while leaving the deduction unchanged.
- Tested: Matched 25,032 entries across 286 hand-worked returns, then ran 12,000 random returns and 362 focused cases. Compared 4,266,045 shared rows. All 1,087 slip-order, empty-input and split-slip checks preserved results. Zero-dollar slips sometimes added zero rows. Adding a zero-dollar 30% T4E triggered the documented duplicate-rate refusal below the CRA threshold. Type checks and all 2,894 existing tests passed.
- Left or unclear: The engine was unchanged. The findings, refusal judgments, coverage counts and limits are in `tools/mixed-check/REVIEW.md`. The public calculation does not expose T691 rows, so the minimum-tax comparison used the refusal status at the calculated boundary.

### 2026-12-23 22:19 - #103 - Codex - builder
- Fixed T1-M row 28 for fees, tips and split pay. The working shows the range when the claim is certain. If the workplace share changes the claim, BrightTax stops. Empty T4Es leave the return unchanged.
- Merged the mixed checker and updated its workplace cases and slip mappings for the seven #98 fixtures. All 25,941 recorded values on 293 unchanged hand-worked returns matched.
- Ran npm ci and npm test. Both type checks and 2,981 tests passed. The mixed check against engine commit d9f5165 found no amount or status differences in 12,362 returns and 3,858,721 shared rows. The empty 30% T4E check passed.
- The checker exited 1 only for blank versus zero rows in 484 T4A or T5007 variations and one Schedule 3 variation. Those are outside #103. Independent review remains.

### 2026-12-23 22:15 - #99 - Codex GPT-6.3 Astra - builder
- Did: Merged #98 and kept the rental, RRSP and retiring allowance checks. Explained where to enter eligible disability-related changes and uncollectible rent, including a write-off larger than the year’s rent.
- Tested: Both type checks and all 3,043 tests passed. The two review examples matched to the cent. Tested the complete questions, mixed income and oversized totals.
- Left or unclear: Both deductions use the existing Other expenses field. The guide gives a general rule for line 9270. A second review and the Opus check are pending.

### 2026-12-24 13:06 - #105 - Codex GPT-6.3 Astra - builder
- Did: Added OAS, CPP benefits, employee elections and federal and Saskatchewan age credits. Combined EI and OAS repayments and limited line 23200 to the OAS recovery.
- Tested: Both type checks and 3,118 tests passed. All 500 under-65 estimates matched the starting commit. Another 972 large-input cases ran without a crash. Checked repayment limits, CPP months, minimum tax and final balances.
- Left or unclear: The one expected coverage test needs independent returns for eight lines. Review is pending. High-income supplement deductions and uncertain CPP proration stop the estimate.

### 2026-12-24 13:10 - #104 - Codex GPT-6.3 Astra - builder
- Did: Added one sole owner’s business, professional or commission income, home costs and CPP with or without a T4. Checked T4A boxes 020 and 048 against sales. Documented the 2025 forms and limits.
- Tested: Both type checks and 3,165 tests passed. Checked losses, partial years, CPP overpayments, benefits, oversized totals and the final refund or bill. A cent of minimum tax stopped the estimate.
- Left or unclear: Only the coverage test awaits the ten new lines in independent returns. Review is pending. As agreed in #104, a loss stays on the T1 and employment CPP uses Part 3 alone because Part 5 has no printed floor for the loss.

### 2026-12-23 22:12 - #99 - Codex gpt-6.2-sol - reviewer
- Did: Independently reviewed 2b0b675 against T776, T1, T1A, T691 and T4036 for 2025. Requested changes to the accessibility expense and uncollectible-rent instructions.
- Tested: 1,912 exact-cent return comparisons through T1 row 167, no-rent and zero-rent parity, invalid and oversized entries, the minimum tax cent boundaries and 11 detected mutations. All 2,959 tests passed.
- Left or unclear: Fix the two entry paths and rerun the checks after joining #98. The reviewed branch was untouched.

### 2026-12-24 12:50 - #99 - Codex gpt-6.2-sol - reviewer
- Did: Rechecked the accessibility and uncollectible-rent entry paths against T4036 (2025) and the #98 integration. Approved 2108b14.
- Tested: Matched 3,019 independent cases, including 1,104 mixed with taxable RRSP withdrawals or retiring allowances and 39 expected refusals. Null and all-zero rental responses matched main. Both type checks and all 3,043 tests passed.
- Left or unclear: T4036 gives a general rule for line 9270. BrightTax uses that category for the bad-debt deduction. The Opus read is still pending.

### 2026-12-24 12:51 - #99 - Claude Opus 5.6 - reviewer
- Did: Second read of 2108b14 against T776, T4036, T1206, T691 and T1A for 2025. Requested one change: the split income line can make an ordinary sole owner answer yes and be refused, although Form T1206 reaches rent only through a partnership or trust.
- Tested: 28 returns from my own calculator agreed, 19 to the cent and 9 refusals, including both sides of the cent where minimum tax starts. All 8 deliberate breaks were caught. Type checks and 3,043 tests passed.
- Left or unclear: Remove that line and check the new wording. No calculation needs to change. EI repayment, the workers benefit and the medical supplement were left to the first review.

### 2026-12-24 12:52 - #99 - Claude Opus 5.6 - reviewer
- Did: Checked the removal of the split income line from the rental question, its test text and the scope sentence in the rental notes. Approved c44447f.
- Tested: Type checks and all 3,043 tests passed. The change touches no calculation.
- Left or unclear: Nothing blocking. Two optional wording ideas remain in the review of 2108b14.

- ### 2026-12-24 13:07 - #98, #99, #103 - Codex gpt-6.2-sol - reviewer
- Extended the independent mixed checker for RRSP income, retiring allowances and rental income. Checked engine and rates at 2314a61. Blank and zero rows from empty or all-zero inputs are counted separately.
- Matched 26,663 recorded values on all 300 hand-worked returns, 140 additional rental T691 amounts and 4,013,139 shared line values on 12,435 base returns, including 12,000 random mixes. All 4,075 transformations agreed on amount and status. The run exited 0 in 51.05 seconds. Both type checks and all 3,050 existing tests passed.
- Recorded two cases that follow project policy and would allow an estimate with the exact form facts. Two nonempty 30% T4Es below $82,125 have zero repayment. A one-cent rental loss with zero carrying charges has zero T691 row 7 and zero minimum tax owing. The engine comparison covered the public T691 refusal boundary. The review records the remaining scope limits.

### 2026-12-24 12:53 - #103 - Opus 5.6 - reviewer
- Did: checked the moving expense and empty T4E fixes against Form T1-M, Form T777 and Guide T4044 with my own Python calculator. Approved 3585e95.
- Tested: 6,000 returns agreed, including 387 refused. 3,421 returns with no move and no empty T4E had the same amounts and results as main. An empty T4E changed nothing in 1,083 returns. All 8 deliberate breaks were caught. Type checks and 2,981 tests passed. The mixed check found no amount or status differences.
- Left or unclear: nothing blocking. BrightTax cannot tell which job tips and legal fees belong to, so it refuses some moves it could work out if it asked. The mixed check still exits 1 for blank versus zero rows, to be fixed later.

### 2026-12-24 13:00 - #109 - Codex GPT-6.3 Astra - builder
- Did: Added optional amounts for expenses and tips at the new workplace. T1-M line 28 subtracts the stated expenses and leaves out tips earned outside T4 slips. Blank answers keep the earlier checks.
- Tested: Both type checks and all 3,065 tests passed. Covered the three issue examples, all four mixed-check cases, a one-cent EI repayment, invalid answers and a one-cent minimum tax refusal.
- Left or unclear: Independent review remains. Split T4 pay can still leave the enhanced CPP share unknown.

### 2026-12-24 13:26 - #109 - Codex GPT-6.3 Astra - builder
- Did: Fixed the December move when the new job first pays in January. All net moving costs carry forward and parking stays on line 22900. Named legal and accounting fees in the question.
- Tested: The review example gives $4,682.02 owing and $2,000.00 carried forward. Checked blank and zero shares, tips and the refusal with one cent of pay. A deliberate change that ignored a stated zero failed the new source test. Restored the code and passed both type checks and all 3,071 tests.
- Left or unclear: The fix needs independent review.

### 2026-12-24 12:55 - #105 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked eight Saskatchewan returns from the 2025 CRA forms through the refund or balance owing. Included both uses of OAS box 20 in the full repayment case and showed why all eight returns owe no minimum tax.
- Tested: A separate exact calculation matched 918 amounts, three CPP month counts and the T691 table. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The coordinator still needs to compare the returns with the engine and arrange review.

### 2026-12-24 13:18 - #107 - Codex gpt-6.3-astra - builder
- Did: Added private pensions, RRIF payments, lump sums and annuities. Worked out the federal and Saskatchewan pension income amounts.
- Tested: Both type checks and 3,189 tests passed. Checked the limits, OAS repayment, age amounts, workers benefit, medical supplement, withholding, oversized totals and a one-cent minimum tax refusal.
- Left or unclear: One coverage test awaits the independent returns for 11500, 31400 and 58360. Review is pending. The CRA gives different lines for positive T4RIF box 22 at age 65 or older, so BrightTax stops there.

### 2026-12-24 13:15 - #105 - Opus 5.6 - reviewer
- Did: independent review of commit 4ea7746 with a separate Python calculator written from the 2025 CRA forms before opening the engine code. Verdict: REQUEST CHANGES for two wording fixes. No calculation problem found.
- Tested: 10,134 mixed and boundary returns. All 8,488 estimates matched through T1 row 167, and the refusals were as expected.
- Tested: 2,707 returns under 65 were identical to origin/main without the entry, and had the same results with an all-zero entry.
- Tested: minimum tax one cent either side in four cases, 16 empty T4E mixes, wrong and oversized entries, every new rate and every changed question.
- Tested: npm ci and npm test passed (3,134 tests), and tests caught all 12 deliberate breaks.
- Left or unclear: must fix the pension income question, which can turn away someone with only OAS and CPP, and the GIS reminder, which says "on time" where its CRA page does not.
- Left or unclear: optional, update the birth year 1950 row in docs/how-to-check-the-engine.md and check box 20 against box 18.

### 2026-12-24 13:20 - #105 - Opus 5.6 - reviewer
- Did: re-checked the two wording fixes and the birth year 1950 row at commit efa998e. Verdict: APPROVE.
- Tested: read every change since 4ea7746 outside tools/ and the log, confirmed tools/ matches main, and ran the 1950 example. npm ci and npm test passed (3,134 tests).
- Left or unclear: nothing blocking. Optional: change "no" to "yes" for 58080 and 58220 in docs/saskatchewan-coverage-2025.md, and check box 20 against box 18.

### 2026-12-24 12:59 - #104 - Codex gpt-6.2-sol - hand-worked returns
- Did: worked eight Saskatchewan self-employment returns from the 2025 CRA forms through the refund or balance owing. The README shows why none owes minimum tax.
- Tested: a second calculation in integer cents and exact fractions matched 1,271 money entries, eight month counts and the T691 table. npm ci, the typecheck and all 29 format tests passed.
- Left or unclear: comparison with the engine and independent review remain pending.

### 2026-12-24 13:31 - #104 - Codex GPT-6.3 Astra - builder
- Did: Fixed the four business questions from review and merged #105. Applied CPP months to business profits and checked OAS repayment after the CPP deduction.
- Tested: Both type checks and all 3,285 tests passed. Covered ages 62, 66, 70 and 72, CPP elections, pension starts, disability, the OAS threshold and oversized benefit totals.
- Left or unclear: The month entry is for CPT30 only. Separate stop or restart months on Schedule 8 lines 50372 and 50374 need their own entry, so the estimate stops. The combined changes await review.

### 2026-12-24 13:40 - #104 - Codex GPT-6.3 Astra - builder
- Did: Allowed profits up to $3,500 with no T4 pay when disability months or election status are missing. Explained why CPP is zero without printing an unknown month count. Clarified where to get help with a separate election month.
- Tested: Both type checks and all 3,292 tests passed. Checked every count from zero to 12, the $2,000 disability example, $3,500 and $3,500.01, T4s with and without pay and a retirement pension starting in 2025.
- Left or unclear: A new retirement pension can change the exemption separately, so that refusal stays. The next merge with main is pending.

### 2026-12-24 13:02 - #107 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked seven Saskatchewan pension returns from the 2025 CRA forms. They cover pension and annuity income, RRIF reporting by age, the federal and Saskatchewan pension amounts, and OAS repayment. The README shows why none owes minimum tax.
- Tested: A separate calculation in integer cents matched all 638 fixture amounts, the seven settlements and 35 T691 table values. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison and review are pending. The fixtures leave T4A box 018 at zero under the issue correction.

### 2026-12-24 13:40 - #113 - Codex gpt-6.3-astra - builder
- Did: Added marital status, the federal and Saskatchewan partner amounts and the partner’s income for the medical supplement. Checked shared claims and documented when the estimate stops.
- Tested: All 62 partner tests passed. Minimum tax one cent above regular tax stopped the estimate. Both type checks and 3,267 tests passed after npm ci.
- Left or unclear: Only the hand-worked coverage test failed. Lines 30300 and 58120 await the separate returns and independent review.

### 2026-12-24 13:33 - #107 - Codex gpt-6.3-astra - builder
- Did: Checked the 2025 slips and fixed the pension questions after review. Explained the amounts already counted, where to enter eligible health premiums and when to check Form T746. Limited the questions to relevant 2025 transfers and deductions. Fixed the negative RRIF messages.
- Tested: Both type checks and all 3,200 tests passed. Before age 65, all three answers about the box 018 plan gave the same full return. Checked the age cutoff, medical expenses, duplicate amounts, reminders and refusal wording.
- Left or unclear: The changes need a second look. The existing CRA conflict for positive T4RIF box 22 at 65 or older remains.

### 2026-12-24 13:24 - #110 - Codex GPT-6.3 Astra - builder
- Did: moved the check for several 30% T4Es to line 23500. They now give zero repayment through $82,125 on line 23400. Updated the README and EI notes.
- Tested: npm ci and npm test passed (3,143 tests). Checked both slip orders at the limit and one cent either side with and without OAS, empty slips, overflow, a refund and a minimum tax refusal.
- Left or unclear: independent review remains. Above the limit, BrightTax still stops because each slip has its own repayment chart.

### 2026-12-24 13:23 - #109 - Opus 5.6 - reviewer
- Did: checked the new workplace question against Form T1-M, Form T777 and CRA pages, using my own Python version of the T1-M rows. Asked for one change to e520aa9.
- Tested: 4,000 random returns agreed on amounts and refusals. 9,000 returns without the new answers matched main exactly. Type checks and 3,065 tests passed. Tests caught 8 of 9 deliberate breaks, and the missed one changes only wording and sources. The mixed check found no amount or status differences.
- Left or unclear: someone with new-job costs but no 2025 pay from that job is refused if they enter those costs. They should get a $0 claim with all moving costs carried forward, as on main. That needs fixing and a test. The mixed check stops at the rental examples on main too, so I skipped those in a temporary copy.

### 2026-12-24 13:31 - #109 - Opus 5.6 - reviewer
- Did: re-checked the fix for a new job that paid nothing in 2025. Approved cede694.
- Tested: the example gives a $0 claim, $2,000 carried forward and $4,682.02 owing. Negative income with some new pay is still refused. 4,000 random returns agreed with my corrected calculator. In 5,000 returns, only those with no new-workplace pay and a stated expense share changed. Without the new answers, all 5,000 matched main. Type checks and 3,071 tests passed.
- Left or unclear: nothing blocking. The mixed check still stops at the rental examples, on main too.

### 2026-12-24 13:31 - #110 - Opus 5.6 - reviewer
- Did: checked the rule for several 30% T4Es against the T4E, 5000-R, 5000-D1, T691 and the CRA page for line 23500, at commit f3c0948. Verdict: APPROVE.
- Tested: 7,496 random returns against my own calculation and main, around $82,125 and $93,454, with and without OAS and in different slip orders. All matched. Tests caught 8 of 9 deliberate breaks, and the ninth cannot change an amount. npm ci and npm test passed (3,143 tests).
- Left or unclear: nothing blocking. Optional: allow two 30% slips above the limit when only one has box 15, add a test for a slip with only tax withheld, and update tools/mixed-check to the new rule.

### 2026-12-24 - #105, #109, #110 - Codex gpt-6.2-sol - reviewer
- Extended the independent mixed checker for OAS, CPP and senior amounts, declared workplace costs and tips, and multiple 30% T4Es above $82,125. Checked engine and rates at `4c3c9a8f0c7feeed19e6bdaaae46ed1737014cbb`.
- Matched 27,583 recorded values across 308 hand-worked returns. Both type checks and all 3,164 repository tests passed. Ran 12,000 mixed random returns covering ages 17–90 plus directed cases. The mixed review records the part counts, form rows, correct amounts and refusal judgments.
- The expanded run matched 4,275,763 shared values and all statuses. It exited 1 for 213 all-zero OAS worksheet display changes. BrightTax continues to stop at the documented scope boundaries for high-income supplements and several 30% slips. The follow-up items are self-employment, private pensions and spouses or partners.

### 2026-12-24 13:44 - #116 - Codex GPT-6.3 Astra - builder
- Did: Added Form GST370 for employees and line 45700. Checked tax paid on expenses and professional dues against the actual deductions. Added filing and income reminders.
- Tested: Both type checks and 3,182 tests passed. Checked all four fractions, rounding, limits, refusals, refunds and balances. A one-cent minimum tax bill still stops the estimate.
- Left or unclear: Only the coverage test for line 45700 failed. The separate hand-worked returns and independent review are still due.

### 2026-12-24 13:31 - #107 - Opus 5.6 - reviewer
- Did: checked private pensions, RRIFs, annuities and both pension income amounts at a435937 against the 2025 CRA forms, slips and guide. Asked for changes.
- Tested: my own calculator matched 1,489 random and 1,919 boundary returns to the cent, including one cent either side of minimum tax. 1,308 returns without these slips equal origin/main. All 3,197 tests pass and caught all 13 deliberate breaks.
- Left or unclear: no wrong number was found. Four questions turn away people the engine can calculate: T4RIF box 24, T4A boxes already counted in 018 or 024, an unsure box 018 plan before 65, and past-service contributions with no year. CPP and EI contributions beside a pension were not retested.

### 2026-12-24 13:36 - #107 - Opus 5.6 - reviewer
- Did: checked the pension question fixes at ec9894d against the 2025 T4A and T4RIF slips. Approved.
- Tested: my own calculator matched 1,761 returns to the cent, including 800 random ones with CPP and EI earnings beside a pension. Amounts did not change from the version reviewed before. All 3,200 tests pass.
- Left or unclear: the transfer question could say "for your 2025 return", because transfers up to March 2, 2026 can count. High-income federal supplements were not retested. The tests need another run after joining the latest main.

### 2026-12-24 13:42 - #116 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked five employee GST/HST rebate returns from the 2025 CRA forms through the refund or balance owing. Used taxable professional dues in the dues case and documented the minimum tax calculation for every return.
- Tested: A separate exact calculation matched 518 return amounts and the T691 table. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The engine comparison is pending.

### 2026-12-24 13:43 - #104 - Codex GPT-6.3 Astra - builder
- Did: merged main through 7e12a95. Kept the pension questions and slip checks alongside the business questions, T4A boxes 020 and 048 and the checks on income before a business loss.
- Tested: one T4A with pension income and fees, negative commissions and fees, CPP at 62 and 72, a business loss beside a RRIF and four totals that a loss could hide. Both type checks and all 3,398 tests passed.
- Left or unclear: no open questions. The merged branch is ready for independent review.

### 2026-12-24 13:21 - #104 - Opus 5.6 - reviewer
- Did: checked self-employment income and its CPP at e1f5c67 with my own calculator, written from the 2025 CRA forms before opening the engine code. Compared each question with Guide T4002 (2025).
- Tested: 6,700 random returns and 1,852 boundary cases gave no wrong amounts. Minimum tax changes at the right cent. 2,400 returns without self-employment kept the same amounts as main. All 16 deliberate breaks were caught and 3,181 tests passed.
- Left or unclear: changes requested. Four lines in the self-employment question can wrongly refuse people: customers outside Saskatchewan, split income, a business that stopped during 2025, and rented or leased property. No calculation needs to change.

### 2026-12-24 13:35 - #104 - Opus 5.6 - reviewer
- Did: re-checked the wording fixes, the join with #105 and CPP on business profits for people of every age at ffef71d. Extended my own calculator for the months, OAS and CPP benefits.
- Tested: 7,785 returns were run and every estimate matched, including every birth month for turning 70 and OAS repayment at the exact cent. 2,700 returns without a business kept the same amounts and refusals as main. All 10 deliberate breaks were caught and 3,285 tests passed.
- Left or unclear: changes requested for one refusal. Someone with a CPP disability pension, no T4 pay and a profit of $3,500 or less owes no CPP whatever the months, so they should get an estimate.

### 2026-12-24 13:47 - #104 - Opus 5.6 - reviewer
- Did: final look at 82fca9d. Checked the small-profit fix, the two messages and the join with private pensions (#107). Approved.
- Tested: 2,360 new returns mixing a business with pensions, RRIFs, OAS and CPP matched my own calculator, as did 7,785 earlier cases run again. 3,600 returns without a business kept the same amounts and refusals as main. 3,398 tests passed.
- Left or unclear: nothing blocks. Optional for later: a disability pension with T4 pay and a zero in box 26 is still refused, as on main.

### 2026-12-24 13:52 - #116 - Opus 5.6 - reviewer
- Did: checked the employee GST/HST rebate at 520d0b6 against the 2025 CRA forms, Guide T4044 and CRA pages. Approved.
- Tested: my own calculator matched 936 returns to the cent, 520 of them random, including one cent either side of minimum tax. Without the entry, all amounts equal origin/main. All 3,254 tests pass and caught all 9 deliberate breaks.
- Left or unclear: nothing blocking. Returns with expenses or dues now get one extra reminder about the rebate. Costs tied to a taxed allowance are refused because the employer must sign Part C. My first run used a folder belonging to the #113 review and overwrote some of its files. I told the coordinator and repeated every #116 check in a new private folder.

### 2026-12-24 - #104, #107, #116 - Codex - reviewer
- Added T2125, self-employment CPP, private pensions and GST370 to the independent checker. Reviewed engine and rates at `d75868c7c5b461e516161a635d40e0880a38657e`.
- Matched all 29,989 values on 328 hand-worked returns. The 12,000 random and 1,634 directed and control returns compared 4,944,466 shared values in 56.90 seconds. Both type checks and all 3,422 tests passed.
- The checker exited 1 for five severance-only T4 worksheet differences and 238 zero-OAS display changes. Shared amounts, balances and scoped refusal statuses agreed. The review records the avoidable stops where CPP is already zero under cent rounding.
- Schedule 8 details with unknown months, individual GST receipt eligibility and every oversized input are outside this check. #113 and #120 remain follow-up work.

### 2026-12-24 13:30 - #113 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked eight 2025 Saskatchewan returns through the refund or balance owing. Checked SK428 rows 11, 12 and 58120, both medical supplement columns, and the T691 rows that show zero minimum tax due in every case.
- Tested: A separate exact-arithmetic script matched 796 amounts, one CPP month count, the basic personal amount ratio and the T691 summary. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The coordinator still needs to compare the fixtures with the engine when the implementation is ready.

### 2026-12-24 13:56 - #113 - Codex gpt-6.3-astra - builder
- Did: Fixed the four review questions, clarified time apart for work or care, and allowed the filer’s own share of Canadian interest on a joint T5. Other joint slip amounts still stop the estimate.
- Tested: npm ci and npm test passed both type checks and all 3,312 tests. The five examples from review now get estimates.
- Left or unclear: Stopped before integrating #104 and #116 as requested. Next fetch and merge origin/main, preserve both sets of changes, test partner credits and the medical supplement with business profit and loss, and check pay to a partner and joint ownership.

### 2026-12-24 14:03 - #113 - Codex gpt-6.3-astra - builder
- Did: Joined main at d75868c. Clarified joint ownership and wages paid to a spouse or common-law partner on T2125 lines 8340 and 9060.
- Tested: Ran npm ci and npm test. Both type checks and all 3,509 tests passed. Checked 30300, 58120 and 45200 with a profit and a loss, the earned-income cutoff, CPP, the final refund or balance, and the employee GST rebate with a partner.
- Left or unclear: The independent reviewer still needs to re-check the fixes and the merged branch.

### 2026-12-24 18:56 - #113 - Codex gpt-6.3-astra - builder
- Did: Clarified the living-apart question, message and notes for couples apart involuntarily without a relationship breakdown. No calculation changed.
- Tested: Checked the CRA marital status page for 2025 and tested both full sentences. Both type checks and all 3,509 tests passed.
- Left or unclear: The wording is ready for the reviewer to re-check.

### 2026-12-24 19:06 - #122 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked seven 2025 Saskatchewan partner transfer returns through the refund or balance owing. The $60,000 partner uses prior-year tuition and still transfers $5,000 of current-year tuition. Documented why each filer owes zero minimum tax.
- Tested: A separate exact-arithmetic script matched 712 amounts, the basic personal amount ratio, the partner inputs and the T691 results. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The coordinator still needs to compare the returns with the engine when the implementation is ready.

### 2026-12-24 13:52 - #113 - Opus 5.6 - reviewer
- Did: checked the partner amounts, line 45200 with a partner and the changed questions at f79d20d against the 2025 CRA forms. Asked for changes.
- Tested: my own calculator matched 1,374 returns, including one cent either side of each limit. 1,600 comparisons without a partner matched main at 7e12a95. npm ci, type checks and all 3,309 tests passed. Tests caught all 13 deliberate breaks. Repeated the comparisons and breaks in a new folder, with the same results, because another reviewer overwrote my scratch folder.
- Left or unclear: no wrong number was found. Four questions turn people away wrongly: non-deductible child support, a partner with an infirmity who is not dependent, a divorce finalized in 2025 after an earlier separation, and being unsure about a transfer. The first three also narrow the issue's list of refusals.

### 2026-12-24 18:54 - #113 - Opus 5.6 - reviewer
- Did: Re-checked the partner work at ee4422e after it was joined with main. All four question fixes are done. Asked for one more wording change: couples apart only for school or because one is in prison are still together under the CRA rules, but the question turns them away.
- Tested: Both type checks and all 3,509 tests passed. My own calculator matched all 2,090 estimates from 2,202 returns with a partner, covering business income, CPP, pensions, moving and the employee rebate. 1,600 comparisons without a partner matched main. All 12 deliberate breaks were caught.
- Left or unclear: The living-apart question, its message, the notes and the test need the new wording. Tuition, rent, dividends, EI and cost of goods sold beside a partner were not in the random returns.

### 2026-12-24 19:20 - #113 - Opus 5.6 (coordinator) - reviewer
- Did: Checked the one wording change left from the re-check. The living-apart question now also covers school, health and prison, as the CRA page does. Approved a631b6e.
- Tested: Read the whole change; no calculation is in it. Both type checks and all 3,509 tests pass.
- Left or unclear: Nothing for this item. The Canada workers benefit with a partner is #120 and transferred credits are #122.

### 2026-12-24 19:11 - #122 - Codex GPT-6.3 Astra - builder
- Did: Added Schedule 2 and Schedule SK(S2) for unused credits from a spouse or common-law partner. Each schedule works out its own transfer to line 32600 or 58640.
- Tested: Checked the 2025 forms, both schedules line by line, the questions, credit limits, rounding, large totals, refunds and balances. One cent of minimum tax stops the estimate. Both type checks and 3,571 tests passed.
- Left or unclear: The one failing coverage check awaits the hand-worked returns. Independent review is due. Check the tuition designation against the partner’s Schedule 11 line 23 because line 32300 also includes prior years.

### 2026-12-24 19:09 - #120 - Codex GPT-6.3 Astra - builder
- Did: Added Schedule 6 for spouses and common-law partners, the lower earner exemption, both disability rates and RC210 reporting. The checklist reminds partners to check missed claims. Added the sources and limits in docs/partner-workers-benefit-2025.md.
- Tested: Checked the 2025 CRA forms and pages. Both type checks and all 3,609 tests passed, including cent boundaries, questions, line sources, excessive totals, refunds, balances and minimum tax refusal.
- Left or unclear: Compare the seven independent partner returns and review the calculations. Existing single returns already cover both T1 line numbers, so the coverage test passed.

### 2026-12-24 19:50 - #104, #107, #116 - Opus 5.6 (coordinator) - reviewer
- Did: Read the mixed check results and joined them with main.
- Tested: Reran the check at c4f38fe with a new seed (777001) and 12,000 random returns in 58 seconds. Every balance agreed. Only the known Schedule 8 and zero-slip display differences appeared. After joining main, both type checks and all 3,509 tests pass.
- Left or unclear: The tool stops at the partner returns that #113 added to main until couples are added to it. That is the next job.

### 2026-12-24 - #113, #120, #122 - Codex - reviewer
- Extended the independent checker for partner credits and the family medical supplement. Added separate default-off switches for couple CWB and partner transfers. Reviewed engine and rates at `3167d0d125c8d12711024fd5d21af3ed4dcbf996`.
- Matched all 30,787 values on 336 main fixtures and all 1,534 values on the 14 follow-up fixtures. Both type checks and 3,509 tests passed. The 13,767-return engine run took 60.14 seconds and matched all refusal statuses.
- Found one-cent CPP deduction differences when a severance-only T4 sends pure business income through Schedule 8 Part 5. The smallest balance witness owes $0.04 and BrightTax shows $0.03. The checker also reports the existing all-zero OAS display difference.
- #120 and #122 still need engine comparison after they merge. The review records form sources, coverage, refusal judgments and the smallest examples.

### 2026-12-24 13:56 - #120 - Codex gpt-6.2-sol - hand-worked returns
- Did: Started `codex/returns-120` at the #113 partner branch commit `f79d20d`. Read issues #120 and #113 and the existing partner and workers benefit fixtures. Checked the printed 2025 Schedule 6 rows for the second column, the $16,386 secondary earner cap, the disability supplement and both spouses' RC210 box 10 amounts. The student-spouse case uses column 1 only under Schedule 6 pages 1–3. T1 adds line 41500 to line 42000 and line 45300 to line 48200. Neither amount enters T691. For the planned returns, T691 Part 1 row 95 will be zero if row 93 stays within the $177,882 exemption at row 94. Sources checked December 24, 2026. [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), [CRA eligibility](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb/who-is-eligible.html), [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf).
- Tested: `npm ci` and `npm test` passed on the partner baseline, including both type checks and 3,309 tests. The separate format run passed all 29 tests.
- Left or unclear: Stopped after the source check at Raj's request. All seven fixtures, their README and the separate exact-arithmetic check remain. Next, set the inputs for the seven cases in `tests/returns/partner-workers-benefit/` using the top-level partner fields from the #113 fixtures and the nested CWB partner fields from #120, then work Schedule 6 and carry each return through federal tax, Saskatchewan tax and settlement.

### 2026-12-24 14:09 - #120 - Codex - hand-worked returns
- Did: Worked seven 2025 Saskatchewan returns with a spouse through the refund or balance owing. Covered one earner, each column for the secondary earner exemption, the exemption cap, the family income reduction, two disability tax credits, two RC210 slips and a full-time student spouse. The README traces the T691 rows that give zero minimum tax in every case.
- Tested: A separate calculation using exact fractions matched 820 amounts, one CPP month count, the row sets, the seven settlements and the seven T691 proofs. `npm ci`, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison remains for the coordinator after the #120 calculation is ready.

### 2026-12-24 19:19 - #120 - Opus 5.6 - reviewer
- Did: Reviewed the Canada workers benefit with a partner at 46243d9 against the 2025 Schedule 6 and CRA pages. Approved it. No wrong number or misleading question was found.
- Tested: My own calculator matched all 1,526 returns, including one cent either side of each limit, and all seven hand-worked returns. 700 returns without a partner or without a claim have the same amounts as main at 3167d0d. Both type checks and all 3,616 tests pass. The tests caught all 12 deliberate breaks.
- Left or unclear: Two optional changes. Partner exempt income and UCCB or RDSP amounts need not stop a claim when the partner is not an eligible spouse. Hide the partner supplement reminder when their working income is $1,150 or less.

### 2026-12-24 19:25 - #125 - Codex GPT-6.3 Astra - builder
- Did: checked [2025 Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) pages 1–11 and the [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) on December 24. A business with only a retiring allowance now uses Part 4. Pay, pensionable earnings or CPP deducted keep Part 3. Missing months can be left blank when CPP is zero for every count. An all-zero OAS slip no longer triggers a repayment worksheet.
- Tested: reproduced the wrong cent first. The $3,500.25 example now gives $0.02 on 22200 and $0.04 owing. Checked one-cent profit and loss, CPP refunds, pay with zero or positive box 26, election and disability boundaries and zero OAS with and without EI. npm ci and npm test passed, including 3,627 tests. No existing expected amount changed.
- Left or unclear: independent review. Part 2 already checks pay and pensionable earnings. Separate 50372 and 50374 months still stop the estimate when needed. Schedule 13 agreements remain unsupported. Schedule 6 uses actual working income and excludes business losses.

### 2026-12-24 19:21 - #122 - Opus 5.6 - reviewer
- Did: Checked Schedule 2, Schedule SK(S2), the questions, the entry limits and the minimum tax check at 55be8cd against the 2025 CRA forms. Approved.
- Tested: My own calculator matched all 1,206 partner transfer returns that gave a number. All 38 that owe minimum tax were refused, and 27 more agreed one cent either side of that limit. 1,250 returns with no entry or an all-zero one equal main at 3167d0d. No realistic partner was refused. npm ci, both type checks and all 3,579 tests passed. Tests caught all 14 deliberate breaks.
- Left or unclear: The engine cannot check the tuition entered against row 23 of the partner's Schedule 11, so the question asks the person to. Two optional wording and layout notes are in the issue.

### 2026-12-24 - #120, #122, #125 - Codex - reviewer
- Enabled couple CWB and partner transfers by default. Checked engine and rates at `9d80aa652d16eb9b444812fc895320c82517eb1e` in a detached worktree. The published checker branch contains main through `40c7c65`.
- Matched 32,319 values on all 350 hand-worked returns. The independent run compared 12,000 random and 2,351 directed returns across 5,059,791 shared rows in 89 seconds. All amounts, refusal statuses and slip properties agreed. Both type checks and all 3,697 repository tests passed.
- #125 passed. Schedule 8 Part 4 now gives $0.02 on 22200 and the former one-cent balance witness owes $0.04. Unknown CPP months give zero through $3,500.05 of business profit. The all-zero OAS slip no longer fills the line 23500 worksheet.
- Recorded the checked amounts, part pairs, refusal judgments and preliminary checker corrections in `tools/mixed-check/REVIEW.md`. The check uses the public T691 decision, entered eligibility facts and the supplied tuition designation.

### 2026-12-24 19:36 - #129 - Codex GPT-6.3 Astra - builder
- Did: Added the eligible dependant amount, Saskatchewan child amounts and the transfer of unused child amounts between partners. Added questions, reminders and sources.
- Tested: Checked the 2025 forms, income limits, claim choices, transfer room, large totals, refunds and a one-cent minimum tax refusal. Both type checks and 3,734 tests passed.
- Left or unclear: Only the coverage test is waiting for the independent children returns. A separate review is still needed. Partners must compare taxable incomes when both qualify.

### 2026-12-24 19:24 - #126 - Codex GPT-6.3 Astra - builder
- Did: Added both sides of the 2025 pension split on Form T1032. Adjusted income, pension credits and tax deducted. Added questions, filing reminders and a guide.
- Tested: Both type checks and 3,541 tests passed. Checked the printed rows, limits, mixed slips, large amounts, OAS, age, medical and donation amounts, refunds and balances. A one-cent minimum tax bill stops either return.
- Left or unclear: The only failing test awaits independent returns for 11600 and 21000. Independent review remains. The form does not explain part months for marriage or reconciliation, so the question directs unsure users to the CRA.
- Integration: Merged main at 40c7c65 with #120 and #122. Clarified that partner transfer amounts come from the return after the pension split. Checked both Schedule 6 columns, the spouse amounts, federal and Saskatchewan age amounts and both transfers with a split. Both type checks and 3,721 tests passed. Only the expected coverage test for 11600 and 21000 remains.

### 2026-12-24 19:21 - #126 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked seven Saskatchewan pension splitting returns through their refunds or balances. The README shows both receiving couples' elections and the T691 rows that give zero minimum tax on all seven returns.
- Tested: A separate exact-arithmetic check matched 763 fixture amounts, the month count, 44 joint-election values, 35 T691 values and all seven settlements. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The coordinator still needs to compare the fixtures against the pension splitting calculation after integration.

### 2026-12-24 19:35 - #126 - Opus 5.6 - reviewer
- Did: Reviewed pension income splitting at f76424e against the 2025 Form T1032 and CRA pages. Approved it. No wrong number or wrong refusal was found.
- Tested: My own calculator matched all 1,490 returns in both roles and all seven hand-worked returns. All 666 couples add up. 1,300 returns with no split or a zero split match main at 40c7c65. Both type checks and all 3,729 tests pass. The tests caught all 13 deliberate breaks.
- Left or unclear: Dividends, rent, tuition, EI and net federal supplements beside a split were not in the comparison. Two optional wording changes are in the review comment. Form T1032 does not fully explain the note 1 recalculation, so the engine relies on the row 33 amount the couple enters.

### 2026-12-24 19:29 - #129 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked seven Saskatchewan returns with children through the refund or balance owing using the printed 2025 CRA forms. Covered federal and Saskatchewan eligible dependant amounts, the Saskatchewan child amount, a transfer between spouses, and the reduced basic personal amount for a widowed parent. The fixture README shows why none owes minimum tax.
- Tested: A separate exact-arithmetic script matched 622 monetary entries, two child counts, one ratio and all seven T691 proofs. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The coordinator can compare these fixtures with the engine when the #129 calculation is ready.

### 2026-12-24 20:35 - #125 - Opus 5.6 (coordinator) - reviewer
- Did: Reviewed the Schedule 8 fix for a T4 with only severance beside a business, the blank worksheet for an all-zero OAS slip and the zero CPP check for unknown months. Approved 9d80aa6.
- Tested: The independent check found no difference in 14,351 returns. A second run with seed 777003 and 12,000 random returns agreed on every tax amount. All 3,740 tests pass after joining main.
- Left or unclear: Two returns leave Part 4 rows 1, 5 and 8 blank because the months are unknown. CPP is zero there. The checker should expect that.

### 2026-12-24 21:10 - #129 - Opus 5.6 (coordinator) - builder
- Did: Reworded three questions after the review: support received now asks only about spousal support and taxable child support, the infirmity question leaves out short or minor illness, and the question about paying child support covers only an eligible dependant claim. Updated the README, notes and exact-text tests.
- Tested: Both type checks and all 3,796 tests pass. No calculation changed.
- Left or unclear: The reviewer of #129 checks the new wording.

### 2026-12-24 19:56 - #132 - Codex GPT-6.3 Astra - builder
- Did: Added child care expenses on Form T778 and T1 line 21400. Compared incomes after the other deductions. Added eligibility questions and reminders for unused costs and box 67954.
- Tested: Checked the 2025 forms, both age limits, shared claims, rounding, bad entries, large totals, EI repayment, medical credits, refunds and a one-cent minimum tax bill. Both type checks and 3,851 tests passed.
- Left or unclear: Only the expected coverage test for 21400 failed. The independent returns and review are pending. Part D and the other exceptions in the README stop the estimate.

### 2026-12-24 19:50 - #129 - Opus 5.6 - reviewer
- Did: Reviewed children under 18 (T1 30400, SK428 58160 and 58210, Schedule SK(S2) 59010) at 11b8e30. Requested changes to two questions that refuse ordinary parents: non-taxable child support received, and a child with a minor or short illness.
- Tested: 1,654 returns with children against my own calculator with no differences. 680 entries without children match main except one reworded message. 69 entry checks, minimum tax one cent either side, 16 deliberate breaks all caught, seven hand-worked returns match, and npm test passes (3,796).
- Left or unclear: Reword both questions and update their exact-text tests. Optional: limit the support paid question to 30400 and 58160. Child care, the active families benefit and the Canada workers benefit with children stay outside this item.

### 2026-12-24 19:48 - #132 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked seven Saskatchewan child care returns from the printed 2025 CRA forms through the refund or balance owing. Covered each of the three basic limits, both spouses' claims when one studied, and a self-employed parent. The README shows why none owes minimum tax.
- Tested: Recomputed 748 amounts, four counts, 63 T691 table cells and all seven settlements with a separate exact-arithmetic script. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The coordinator can compare the returns with the child care calculation after integration. Box 67954 is omitted under the issue correction.

### 2026-12-24 20:12 - #132 - Codex GPT-6.3 Astra - builder
- Did: Clarified whose costs count in shared custody, when leave fees may qualify and who may claim. Updated the checklist, the annual limit error, the exact wording tests and the notes on CRA Folio S1-F3-C1.
- Tested: Both type checks and all 3,859 tests passed. Compared all 371 hand-worked returns and two extra cases with 9c0fa46. No amounts or outcomes changed.
- Left or unclear: The new wording awaits review. The optional check comparing the two net income entries was left out as requested.

### 2026-12-24 - #125, #126, #129 - Codex - reviewer
- Fixed the checker for zero and negative business results with unknown CPP months. Added both pension split roles and the children calculations from the saved 2025 forms. Enabled children by default after merging main at `8ceb779c29e87f1eac4f276484d28b9ddb8775ff`.
- Matched 33,707 values on all 364 main fixtures and all 625 values on the seven pre-merge #129 fixtures. Compared 12,000 random returns, 2,533 directed cases and both returns of 1,200 couples across 5,548,247 shared rows in 67.07 seconds. All amounts, refusal statuses and slip properties agreed.
- Reconciled all 1,200 joint elections and combined tax deducted. In 240 couples the initial SK child claim matched the transfer input on the other return. Both type checks and all 3,796 repository tests passed.
- The review records the preliminary checker corrections and the refusal judgments. Full T691 workings, actual signatures and underlying child eligibility facts were outside the check.

### 2026-12-24 - Mixed-check seed follow-up - Codex - reviewer
- Placed lines 11600 and 21000 on the T1A Part 2 income and deduction rows. Corrected split T5 rounding and recognized a CPP pension-start refusal when negative total income is independently established.
- Replayed all five reported cases and ran seeds 777004, 777005 and 777006 at engine revision `8ceb779c29e87f1eac4f276484d28b9ddb8775ff`. All 364 fixtures and 50,799 base returns agreed on amounts, status, slip invariants and paired returns.
- The review records the form rows, exact T5 split and the accepted refusal causes. The engine and fixture files remain as on main.

### 2026-12-24 - #132, #134 - Codex - reviewer
- Added independent T778 Parts A–C and Schedule 6 eligible-dependant calculations from the saved 2025 forms. The two switches default to off pending integration on main.
- Matched all 752 recorded values on seven #132 fixtures and all 778 on six #134 fixtures. Ran 58 child-care and 41 family CWB oracle boundary returns plus two T778 Part D scope controls.
- Rechecked engine revision `8ceb779c29e87f1eac4f276484d28b9ddb8775ff` with both switches off at seed 777004. All 16,933 base returns and 5,546,303 shared rows agreed.
- Engine comparisons for the new features, their questions and refusal wording remain pending. The review records the official form rows and fixture commits.

### 2026-12-24 - Mixed check, pensions, couples and children - Opus 5.6 - coordinator
- Did: Read the changes at af37ed1 and confirmed that only the checker, its review notes and this log changed. T1A Part 2 supports counting line 11600 as income, so the engine was right in the three disputed returns.
- Tested: Reran the mixed check with my own seed, 777007. All 364 hand-checked returns and 33,707 values matched, with no differences in amounts, refusals, slips or couples. All 3,796 tests pass.
- Left or unclear: The #132 and #134 checks stay switched off until those items are on main. Then a full run is needed.

### 2026-12-24 20:27 - #136 - Codex GPT-6.3 Astra - builder
- Did: Added one business vehicle on T2125 line 9281. Chart B limits passenger vehicle interest before Chart A divides the costs. Parking and extra business insurance count in full.
- Tested: Checked the printed 2025 forms and Guide T4002. Both type checks and all 3,842 tests passed, including the interest limits, shared trips, losses, home office, CPP, refund and a one-cent minimum tax bill.
- Left or unclear: Independent returns and review are pending. The coverage test checks T1 and Saskatchewan lines and cannot flag missing T2125 charts. Lease costs, CCA, multiple vehicle claims and passenger vehicle interest before 2001 remain outside this item.

### 2026-12-24 20:00 - #134 - Codex GPT-6.3 Astra - builder
- Did: Added Schedule 6 box 38100 for parents. Applied family amounts, the age and student rules, and a reminder for parents who make no claim.
- Tested: Both type checks and all 3,887 tests passed. Checked the last cent of each benefit, advances, refunds, balances, errors and minimum tax. A separate calculation matched lines 15000, 41500 and 45300 on 2,000 family cases. All 1,440 checks without children matched the starting commit.
- Left or unclear: Independent family returns and review are pending. The coverage test already passes because both T1 lines were covered before this change.

### 2026-12-24 20:01 - #134 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six 2025 Saskatchewan family Canada workers benefit returns from the CRA forms through the refund or balance owing. Covered the full benefit, the reduction, a full-time student parent, the disability supplement, a two-earner couple, and RC210 advances. The fixture README shows the T691 rows that give zero minimum tax in every case.
- Tested: A separate exact-arithmetic script matched 775 amounts, three counts, all listed row identities, all six settlements and the T691 proofs. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The coordinator can compare the fixtures with the engine after the #134 calculation is ready.

### 2026-12-24 20:18 - #134 - Codex GPT-6.3 Astra - builder
- Did: Clarified which parent counts a shared child for both parts of the Canada workers benefit. The dispute question now covers this benefit even when neither parent claims line 30400 or 58210. No calculations changed.
- Tested: Both type checks and all 3,894 tests passed. At $20,000 each, the two parents get $2,813.00 and $1,633.00. Complete results for all 370 hand-worked returns matched 33ba7e4, including all six family cases.
- Left or unclear: The reviewer will recheck the questions. Schedule 6 does not settle the single amount for a full-time student whose only qualifying child counts for the other parent. BrightTax stops that claim.

### 2026-12-24 20:18 - #132 - Codex GPT-6.3 Astra - builder
- Did: Clarified the expenses question for parents who share custody and enter a new partner. Only costs paid by the filer and the person entered count. Updated the notes and exact wording test.
- Tested: Checked CRA Folio S1-F3-C1 paragraphs 1.27 and 1.28. Both type checks and all 3,859 tests passed.
- Left or unclear: The wording awaits review. No calculation changed.

### 2026-12-24 20:05 - #132 - Opus 5.6 - reviewer
- Did: Reviewed child care expenses (T778 Parts A to C, T1 21400) at 9c0fa46. Requested changes: two questions can lead a parent who shares custody to enter an ex they did not live with, or the ex's costs, and one condition can refuse a couple with a parent on leave.
- Tested: 1,477 returns against my own calculator with no differences. 550 returns without child care match main. 78 entry checks, minimum tax one cent either side, 13 deliberate breaks all caught, seven hand-worked returns match, and npm test passes (3,859).
- Left or unclear: Reword the questions and their exact-text tests. Optional: a check of the two net income entries, and one error message. Employment insurance repayment was not in my calculator.

### 2026-12-24 20:16 - #132 - Opus 5.6 - reviewer
- Did: Re-checked the child care wording at 2ccdde5. Both earlier problems are fixed. Requested one more wording change: a parent who shares custody and lives with a new partner is not told to leave out the ex's costs.
- Tested: 777 returns match my own calculator. Amounts, outcomes and refusals on those and 78 entry checks are the same as at 9c0fa46. npm test passes (3,859).
- Left or unclear: Reword the first line and third bullet of the costs question and their exact-text test.

### 2026-12-24 20:19 - #132 - Opus 5.6 - reviewer
- Did: Re-checked the child care costs wording at a4f9d40 and approved it. Parents who share custody are now told to leave out the other parent's costs unless that parent is the person entered.
- Tested: Both changed lines match CRA Folio S1-F3-C1 paragraphs 1.27 and 1.28. 777 returns and 78 entry checks are identical to 2ccdde5. npm test passes (3,859).
- Left or unclear: Nothing open on the wording or the calculation.

### 2026-12-24 20:23 - #134 - Codex GPT-6.3 Astra - builder
- Did: Clarified when a child must also have lived with the other parent for an agreement to be needed. The dispute question now tells people claiming none of the listed amounts to answer no.
- Tested: Checked both questions against Schedule 6 pages 1 and 4 for a parent whose child lives only with them, parents who agree or disagree, a couple and a parent making no claim. Both type checks and all 3,957 tests passed. Complete results for all 377 hand-worked returns matched aeef6c6, including the six family cases.
- Left or unclear: The reviewer will check the wording. No calculations changed.

### 2026-12-24 20:13 - #134 - Opus 5.6 - reviewer
- Did: Reviewed the Canada workers benefit with children at 33ba7e4. Requested changes: two parents who are not a couple can both answer yes for the same child, which shows the second parent $2,813.00 instead of $1,633.00. The shared custody question does not clearly cover a dispute about this benefit alone.
- Tested: 2,114 returns against my own calculator, 670 returns without children against main, 89 entry checks, 13 deliberate breaks, six hand-worked returns and npm test. All amounts match for the answers given.
- Left or unclear: Both questions, the code comment, the docs bullet and the question test need the fix. The student exception for the second parent is not settled by the form.

### 2026-12-24 20:21 - #134 - Opus 5.6 - reviewer
- Did: Re-checked the Canada workers benefit wording at b9b2556. Both earlier fixes work. Requested two more wording changes: a single parent whose ex does not live with the child could think they need an agreement, and a parent who claims nothing can be refused over a dispute.
- Tested: 2,114 returns, 89 entry checks and 1,140 entries without children or without a claim are identical to 33ba7e4. npm test passes (3,894).
- Left or unclear: Reword both sentences and update their exact-text tests. No calculation needs to change.

### 2026-12-24 20:25 - #134 - Opus 5.6 - reviewer
- Did: Re-checked the Canada workers benefit with children at 54fba62, with child care joined in from main, and approved it. Both reworded sentences match Schedule 6 pages 1 and 4 and subsection 122.7(10).
- Tested: 844 returns with child care and the benefit match my own calculator, 405 with both amounts. 2,114 returns, 89 entry checks and 1,140 entries without child care are identical to b9b2556. npm test passes (3,957).
- Left or unclear: Two optional wording notes are in the issue. Raj may want to ask the CRA about full-time students whose only child counts for the other parent.

### 2026-12-24 20:40 - #139 - Codex GPT-6.3 Astra - builder
- Did: Added the caregiver amount, federal and Saskatchewan disability transfers for children under 18, the partner’s Schedule 2 entry and the disability limit on Form T778. Added questions, checklist notes and a guide.
- Tested: Checked the printed 2025 forms and RC4064. Tested every worksheet row, care and income limits to the cent, two children, shared care, invalid entries, refunds, balances and a one-cent minimum tax refusal. npm test passed 4,004 tests.
- Left or unclear: The one expected coverage test needs independent returns for 30499, 30500, 31800 and 58480. Independent review is pending. Where only some children have worksheets, the person must confirm each child’s share of care expenses.

### 2026-12-24 - #132, #134 - Codex - reviewer
- Enabled child care and family CWB in the mixed checker against engine revision `13612cd3bde2d0ee960698c75e8142dc88bcf392`. Added paired T778 claims that use the other return's actual deduction on row 8 and check the shared costs and annual limit.
- All 377 hand-worked returns and 35,237 values matched. Seeds 777004, 777005 and 777006 compared 51,099 base returns across 17,075,958 shared rows. All amounts, statuses, slip checks and 3,600 couples agreed. Both type checks and all 3,957 repository tests passed.
- The review records the preliminary checker corrections, source rows and overlaps with other parts. Receipt, residence, enrolment and claimant eligibility facts remain inputs to the checks.

### 2026-12-24 - Mixed check with child care and the family workers benefit - Opus 5.6 - coordinator
- Did: Read the changes at 2ce09bc. Only the checker, its notes and this log changed. The #132 and #134 checks are now on by default.
- Tested: Reran with my own seed, 777011. All 377 hand-checked returns (35,237 values), 12,000 random returns, 2,589 chosen cases and 1,200 couples agreed, with no differences in amounts or refusals. All 3,957 tests pass.
- Left or unclear: Vehicle costs (#136) and children with a disability (#139) join the check when they reach main. Receipts, where a child lived and enrolment are facts the check cannot test.

### 2026-12-24 - #136, #139 - Codex - reviewer
- Added separately gated business vehicle and child disability checks from the saved 2025 forms. The mixed profiles and both returns of the paired profiles exercise the affected deductions and credits. Corrected the README to confirm child care and the workers benefit with children are checked by default.
- All six vehicle fixtures matched 840 values. Five child-disability fixtures matched 623 values. The last omits the partner's SK428 line 58210 input for Schedule SK(S2) row 59010. Supplying the required zero in a scratch copy gave 711 matching values across all six.
- At engine `4f94e1c`, seed 777012 with both flags off matched 377 fixtures, 12,000 random returns, 2,633 directed returns and 1,200 couples. The slip checks and both type checks passed, along with all 3,957 repository tests.
- Both new flags remain off on the pre-integration checkout. The enabled engine comparisons are pending. Main integrated #136 while this review was in progress.

### 2026-12-24 20:35 - #139 - Codex gpt-6.2-sol - hand-worked returns
- Worked six 2025 Saskatchewan returns from the CRA forms through the refund or balance owing. Covered the caregiver amount, both disability transfers, child care in T778 Parts B and C, and the partner transfer on Schedule 2. The fixture README shows the T691 workings for all six returns.
- A separate exact-arithmetic calculation matched all 706 monetary amounts, five counts and six minimum-tax proofs. npm ci, both type checks and all 29 format tests passed.
- The coordinator can compare the fixtures with the engine after the #139 calculation is ready.

### 2026-12-24 - #136 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan business vehicle returns through the refund or balance owing. Covered running costs, both passenger vehicle interest limits, business parking and insurance, a loss against wages, a lower home-office limit, and truck interest on a married filer's return.
- Tested: A separate exact-arithmetic script matched 822 money entries, 18 counts, and all six minimum tax calculations. npm ci, both type checks, and all 29 format tests passed.
- Left or unclear: The coordinator can compare the fixtures with the vehicle calculation after integration.

### 2026-12-24 20:40 - #136 - Codex GPT-6.3 Astra - builder
- Did: Used the four suggested wording changes for this vehicle’s kilometres, trips from a home business, employer payments and GST/HST, and the vehicle type. Updated the guide and exact wording tests. The taxi threshold is used only in the question.
- Tested: Checked T2125 pages 2 and 7, T777 line 31, T4002 and archived IT-521R paragraph 24. Both type checks and all 4,010 tests passed. The six hand-worked returns still match on all 840 listed rows. Their complete results, including 884 engine lines, outcomes and checklists, match bbbd61d byte for byte.
- Left or unclear: The wording awaits re-check. No calculations or hand-worked returns changed.

### 2026-12-24 20:50 - #136 - Opus 5.6 (coordinator) - builder
- Did: Changed one sentence in the vehicle question to the reviewer's text. A contractor could read "driving to a job" as driving to a customer. It now says "driving to work for an employer".
- Tested: npm test passes. No calculation changed.
- Left or unclear: The reviewer confirms this commit.

### 2026-12-24 20:38 - #136 - Opus 5.6 - reviewer
- Did: reviewed `bbbd61d` against T2125, T4002 chapter 3, IT-521R and T691. Requested four wording changes: kilometres for this vehicle only, home as the base of the business, employer payments and GST/HST before the split, and how to choose the vehicle type.
- Tested: 1,325 returns against my own calculator with no differences, 630 returns without a vehicle equal to `origin/main`, entry errors and refusals, six hand-worked returns, 15 of 15 deliberate breaks caught, `npm test` 4,009 passed.
- Left or unclear: the four wording fixes need a short re-check. The calculation needs no further change.

### 2026-12-24 20:43 - #136 - Opus 5.6 - reviewer
- Did: re-checked the wording changes from `bbbd61d` to `cec8595` against T4002, T2125, T777 and IT-521R. Requested one change: "driving to a job" can mean a customer's site.
- Tested: 1,325 returns, 630 returns without a vehicle and 89 entry checks gave the same results as `bbbd61d`. `npm test` 4,010 passed.
- Left or unclear: that one sentence and its test text. Nothing else blocks.

### 2026-12-24 - #136, #139 - Codex - reviewer
- Joined main at `d96e679`, enabled the business vehicle check by default and kept child disability opt-in. Generated disability worksheet care now follows the claims for each child, including both returns in the paired cases.
- Main seed 777022 matched 383 fixtures, 12,000 random returns, 2,683 directed returns and 1,200 couples. The #139 engine seed 777021 matched 389 fixtures including the corrected return 06, all 12,000 random returns and 1,200 couples. Both npm test runs passed, with 4,010 tests on main and 4,064 on the #139 branch.
- Both same-child sweeps correctly stop one cent below the combined claims. One directed status difference remains when the higher earner's T778 row 8 amount is for a different child. Federal Worksheet 5000-D1 page 6 row 3 is $0.00 in that case. The review records the one-cent witness and the allowed transfers.

### 2026-12-24 20:52 - #136 - Opus 5.6 - reviewer, last check
- Did: checked the one-sentence change from `cec8595` to `930daab` and approved it.
- Tested: read the full diff. `npm test` 4,010 passed.
- Left or unclear: nothing that blocks. Added here by the coordinator because the merge script skipped an entry with the same heading.

### 2026-12-24 20:55 - #142 - Codex GPT-6.3 Astra - builder
- Did: Added tuition transfers from children and grandchildren and medical expenses for other dependants. Checked the wage-loss answer when it can change the supplement.
- Tested: Checked the printed 2025 forms, questions, limits, large totals, refunds, balances and a one-cent minimum tax refusal. Both type checks and 4,094 tests passed.
- Left or unclear: The one expected coverage test needs independent returns for 32400, 33199 and 58729. Independent review is pending.

### 2026-12-24 20:53 - #139 - Codex GPT-6.3 Astra - builder, review fixes
- Did: Allowed partners to claim different amounts for the same child. Clarified shared custody, remarriage, extra care, costs and the credit totals for a child who does not file. The amounts in the questions come from the rate files.
- Tested: All 4,067 tests passed. Checked the combined claims with $5,000 of child income and the duplicate 30500 refusal. Removing the caregiver reminder in a temporary copy failed its new test. The hand-worked returns are unchanged from ddb1b5b.
- Left or unclear: Ready for re-check. The questions qualify the basic amounts because high net income can reduce the federal amount and part-year residence can reduce both. No rates or calculations changed.

### 2026-12-24 20:52 - #142 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan returns through the refund or balance owing. Covered one full tuition transfer, two transfers that exceed the recipient's federal tax, medical costs for an older parent and two other relatives, the refundable supplement for an adult child's medical costs, and tuition and medical costs with donations.
- Tested: A separate exact-arithmetic script matched all 600 fixture amounts and 36 T691 table values. All six returns owe zero minimum tax. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The coordinator can compare the figures and worksheet rows with the engine after integration.

### 2026-12-24 20:49 - #139 - Opus 5.6 - reviewer
- Did: reviewed `f910703`, then confirmed the same results on `ddb1b5b`, against the 2025 forms and RC4064. Requested changes to one entry check and five pieces of wording: partners who claim different amounts for one child, rows 98 and 35 for a child who files no return, blended families, "solely" and shared custody.
- Tested: 1,376 returns against my own calculator with no differences, 700 returns without the new keys equal to `origin/main`, entry errors and refusals, six hand-worked returns, 13 of 14 deliberate breaks caught, `npm test` 4,064 passed on `ddb1b5b`.
- Left or unclear: the fixes need a short re-check. The calculations need no change.

### 2026-12-24 20:55 - #139 - Opus 5.6 - reviewer
- Did: Re-checked bf8f7f2 after the five must-fix points. Approved. Read every changed sentence as five kinds of family against Schedule 5, RC4064, 5000-D1 and 5008-D.
- Tested: 400 new couples splitting 30500 and 31800/58480 for the same child match my own calculator to the cent, including one minimum tax stop. 2,076 earlier returns are unchanged. Of 53 entry checks, only the intended refusal and its message changed. npm test: 4,067 passed.
- Left or unclear: Optional: tell newcomers and emigrants in the two credit questions that the basic amounts may be lower. App screens not checked.

### 2026-12-24 - #136, #139 - Codex - reviewer
- Joined main at `644ccb9` and enabled both checks by default. Added couples where one parent claims the caregiver amount and the other claims the federal and Saskatchewan disability transfers for the same child.
- Seeds 777023, 777024 and 777025 matched every amount across 389 fixtures, 36,000 random returns, 8,196 directed returns and 3,600 couples. That includes 360 couples splitting the two claims for the same child. All slip checks and all 4,067 repository tests passed.
- Each mixed run exits 1 for the same directed refusal. The other person's T778 row 8 deduction can cover a different child and then does not belong in Federal Worksheet 5000-D1 page 6 row 3 for the listed child. This remains reproducible on main.

### 2026-12-24 21:06 - #142 - Codex GPT-6.3 Astra - builder, review fixes
- Did: Explained the claims for a healthy parent living with you, the medical threshold for someone who did not file and who counts as a parent or grandparent. Added the $33,094 worksheet base to the Saskatchewan data. No calculation changed.
- Tested: Both type checks and all 4,105 tests passed. The six hand-worked returns are unchanged from 0b3a896. All 681 engine lines and the six outcomes matched before and after. Only the checklist reminder changed in those results.
- Left or unclear: Ready for re-check. The 2025 schedule does not define step-parents. The question follows the review wording documented in issue #142.

### 2026-12-24 21:11 - #144 - Codex GPT-6.3 Astra - builder
- Did: Added Schedule 5 lines 30450 and 51120, Saskatchewan lines 58200 and 58400 and adult transfers on 31800 and 58480. Reused the child worksheets without the supplement. Merged the #142 review fixes and extended the interest overflow check to adult claims.
- Tested: Both type checks passed. Of 4,161 tests, 4,160 passed. Checked the printed rows and sources, questions, income limits to the cent, mixed claims, refunds, balances and a one-cent minimum tax refusal. Six web lookups.
- Left or unclear: Only the expected hand-worked coverage test failed for 30450, 58200 and 58400. Independent returns and review remain. See the adult dependant notes for the Canadian residence limit and the stop when income alone reduces 30300 or 30400 to zero.

### 2026-12-24 21:12 - #142 - Opus 5.6 (coordinator) - builder
- Did: Added the $28,798 income limit to the infirm dependant claims in `hasDependants`, with its Schedule 5 source in the rate file. The docs now say a yes stops the estimate.
- Tested: Both type checks and all tests pass. No calculation changed.
- Left or unclear: The reviewer checks this wording.

### 2026-12-24 21:05 - #145 - Opus 5.6 (coordinator) - builder
- Did: Fixed a wrong refusal found by the mixed check. Row 3 of the disability worksheets is now compared only with this person's own line 21400. The other person's claim may be for a child who is not listed, so it gives a checklist reminder instead of a stop.
- Tested: Both type checks and all tests pass, with expected amounts worked from 5000-D1 page 6 and 5008-D page 2 in the test. The old test held the wrong rule and was rewritten.
- Left or unclear: Another agent reviews this fix. No amount changes for returns that already gave an estimate.

### 2026-12-24 21:08 - #145 - Opus 5.6 - reviewer
- Did: Reviewed 883df56 against 5000-D1 page 6, 5008-D page 2 and T778. Requested one change: the reminder can make someone count the other person's care twice.
- Tested: 900 new returns match my own calculator through T1 row 167. Of 2,529 older returns only one error text changed. Worked out the amounts in the rewritten test from the forms. npm test: 4,067 passed.
- Left or unclear: Reword the reminder and its test. App screens not checked.

### 2026-12-24 21:10 - #145 - Opus 5.6 - reviewer
- Did: Re-checked 883df56..169f672. Approved. Confirmed on T778 that line 9 or 14 is right for everyone who can see the error, because Part D stops first.
- Tested: 900 returns with transfers and 2,529 older returns give the same amounts and refusals. Only the two texts changed. npm test: 4,067 passed.
- Left or unclear: App screens not checked.

### 2026-12-24 - #145 - Codex - reviewer
- Updated the mixed oracle using Federal Worksheet 5000-D1 page 6 row 3 and T778 row 8. The worksheet sum is tested against the filer's own claim, and the runner checks the reminder when the total falls short of both claims combined.
- Verified nine directed cases, including one cent below and at the filer's claim with a positive other claim, the combined-claim boundary and the separate-child case that #145 fixed.
- Seeds 777032 and 777033 on `f465db0` both exited 0. The runs matched 389 fixtures, 24,000 random returns, 5,468 directed returns and 2,400 couples with all statuses, reminders and slip checks agreeing. Both type checks and all 4,067 tests passed.

### 2026-12-24 21:04 - #144 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six 2025 Saskatchewan returns through the refund or balance owing. Covered the federal and Saskatchewan caregiver amounts, both adult disability transfers, tuition and medical expenses for the same dependant, and CPP for a self-employed filer. The README records the household facts and shows why each return owes no minimum tax.
- Tested: A separate exact-arithmetic script matched all 614 monetary entries, six counts and six T691 proofs. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The coordinator can compare the fixtures with the engine after #144 is ready.

### 2026-12-24 21:15 - #144 - Opus 5.6 (coordinator) - builder
- Did: Joined the six hand-worked returns, #142 and #145. Aligned worksheet and column names in the hand returns with no amount changed. Gave the $28,798 income limit in the line 30425 choice of `hasDependants`.
- Tested: All six hand returns match the engine to the cent. Both type checks and all 4,168 tests pass.
- Left or unclear: An independent review comes next.

### 2026-12-24 21:03 - #142 - Opus 5.6 - reviewer
- Did: Reviewed 0b3a896 against Schedule 11, T2202, T1 page 6, 5000-D1 pages 7 and 9, SK428 page 2, T691, RC4065 and the CRA line pages. Requested changes to three question texts. No amount is wrong.
- Tested: 1,426 returns match my own calculator through T1 row 167. 2,529 returns without the new keys are unchanged from bf8f7f2. About 65 entry checks, 14 deliberate breaks (12 caught, 2 without practical effect) and the six hand-worked returns. npm test: 4,104 passed.
- Left or unclear: hasDependants must describe the claims for a live-in parent on lines 58400, 30400 and 58160, line109 must give the 3% and $2,834 rule, and the tuition condition must include step-parents. App screens not checked.

### 2026-12-24 21:10 - #142 - Opus 5.6 - reviewer
- Did: Re-checked 0b3a896..ce837dc and the merge from main. Requested one clause: the infirm dependant bullet needs its $28,798 income limit, which my own suggested text left out.
- Tested: 1,426 returns and 66 entry checks give the same results as at 0b3a896, apart from two reworded texts. 2,529 older returns are identical to main. The six hand-worked returns match. npm test: 4,105 passed.
- Left or unclear: Add $28,798 to data/ with its source and use it in the question. Optional docs sentence about what a yes does. App screens not checked.

### 2026-12-24 21:14 - #142 - Opus 5.6 - reviewer
- Did: Re-checked ce837dc..16c639a and the merge from main at 36fd85f. Approved. The $28,798 limit matches Schedule 5 page 5, line 30450, row 1.
- Tested: 1,234 returns and 66 entry checks are identical to ce837dc, and 900 child care returns are identical to #145 at 169f672. npm test: 4,106 passed.
- Left or unclear: App screens not checked.

### 2026-12-24 - #142 - Codex - reviewer
- Added the default mixed check for tuition transferred by other dependants and their medical expenses, including the provincial copy, refundable medical expense supplement and minimum-tax effects. Worked the oracle from the saved 2025 forms before comparing with the public engine.
- Checked all 395 hand-worked returns and 37,388 values. Seeds 777051 and 777052 on `8d50f65` both exited 0, covering 24,000 random returns, 5,550 directed returns and 2,400 couples without discrepancies. The pairs included 545 couples where both partners claimed for different other dependants.
- The $5,000 student ceiling, the $2,834 threshold ceiling, the medical supplement and the one-cent minimum-tax boundaries all agreed. Both type checks and all 4,106 repository tests passed.

### 2026-12-24 21:28 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for business vehicles, children with a disability and other dependants (#136, #139, #142, #145).
- Tested: My own seed 777061 gave no differences on 395 hand-worked returns, 12,000 random returns, 2,722 directed returns and 1,200 couples.
- Left or unclear: The check does not know #144 yet, so the six adult dependant returns show as differences on main until that is added next.

### 2026-12-24 21:25 - #144 - Opus 5.6 (coordinator) - builder
- Did: Applied the reviewer's two wording fixes, for a child under 18 in `hasDependants` and for a dependant who died in 2025. Also reworded "single", named lines 30400 and 58160 in the checklist and added a refusal test at $30,000.
- Tested: Both type checks and all tests pass. No calculation changed.
- Left or unclear: The reviewer checks these texts.

### 2026-12-24 21:32 - #148 - Codex GPT-6.3 Astra - builder
- Did: Added Schedule 5 lines 51090, 51100 and 30425 and adult eligible dependants. Both Saskatchewan worksheets subtract 58160 only for the same adult. Merged the reviewed #144 wording at 485250a.
- Tested: Income limits to the cent, reduced basic amount, questions, sources, transfers, oversized totals, refunds and balances. A cent of minimum tax stops both claims. Both type checks and 4,235 tests passed.
- Left or unclear: Only the expected coverage test for 30425 failed. Independent returns and review are pending. The worksheet stays blank at the two income endpoints, where no additional amount is possible.

### 2026-12-24 21:24 - #144 - Opus 5.6 - reviewer
- Did: reviewed adult dependants at 53967c2. The amounts are right. Asked for two wording changes: the first hasDependants bullet can stop a single parent of an infirm child under 18, and "18 or older at the end of 2025" can stop someone whose parent died in 2025.
- Tested: 1,463 returns agreed with my own calculator. Of these, 1,404 matched through T1 row 167 and 59 stopped as expected. The six hand-worked returns matched too. 2,528 of 2,529 old returns were identical and one differed only in reworded text. Tests caught 12 of 13 deliberate breaks. All 4,168 tests passed.
- Left or unclear: no CRA sentence was found on Saskatchewan residence for a disability transfer from someone who died in 2025, so I asked for a stated BrightTax limit. App screens were not checked.

### 2026-12-24 21:26 - #144 - Opus 5.6 - reviewer
- Did: re-checked 53967c2..485250a, including the new docs paragraph. Approved. Both wording fixes are right for each kind of person.
- Tested: 1,463 adult dependant returns and 104 entry checks differ only in reworded messages. 2,529 older returns are identical. npm test: 4,168 passed.
- Left or unclear: the child disability section could also mention a child who died in 2025 before turning 18 (text from #139). App screens were not checked.

### 2026-12-24 21:25 - #148 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six 2025 Saskatchewan returns from the CRA forms through the refund or balance owing. Covered infirm spouses, a spouse amount reduced to zero, the provincial offsets for a healthy parent and an infirm brother, both adult child disability transfers, and the reduced federal basic personal amount.
- Tested: A separate exact-arithmetic script matched all 668 fixture amounts, the month count, the basic personal amount ratio and 46 T691 values. All six owe zero minimum tax. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The coordinator can compare the listed rows and amounts with the engine after integration.

### 2026-12-24 21:33 - #148 - Opus 5.6 (coordinator) - builder
- Did: Joined main and the six hand-worked returns. Three Schedule 8 row names in return 06 now match the engine's names. No amount changed.
- Tested: All six hand returns match the engine to the cent. Both type checks and all 4,242 tests pass.
- Left or unclear: An independent review comes next.

### 2026-12-24 21:41 - #144 - Codex - reviewer
- Added the default adult-dependant check for Schedule 5 box 51120 and T1 line 30450, both Saskatchewan caregiver choices and adult disability transfers. Derived the rows from the saved 2025 forms.
- Matched 38,008 values in 401 hand-worked returns. Seeds 777071 and 777072 on `d7ab7cd` both exited 0 after comparing 24,000 random returns, 5,640 directed returns and 2,400 couples. All amounts, statuses and invariants agreed.
- Checked both sides of all six income limits and the one-cent minimum-tax boundaries, including mixed adult and child disability transfers and tuition, medical expenses and care for the same adult. Both type checks and all 4,168 tests passed.

### 2026-12-24 21:42 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for adult dependants (#144).
- Tested: My own seed 777081 gave no differences on all 401 hand-worked returns, 12,000 random returns, the directed returns and 1,200 couples.
- Left or unclear: #148 is not in the check yet.

### 2026-12-24 21:55 - #148 - Codex GPT-6.3 Astra - builder
- Did: Kept 58210 available when 58120 and 58160 are zero. Clarified family relationships, competing claims and a child’s death before age 18. Corrected the $8,624 source and combined the Form T1206 checks into one question for positive claims.
- Tested: Both type checks and all 4,268 tests passed, including the six hand-worked returns. Checked each of the 14 affected lines at zero and one cent. The $22,000 child example gives a $15,708.36 balance with 58210.
- Left or unclear: Ready for another review. Line 33199 alone still uses the dependant’s own medical threshold. SK479 remains a checklist item.

### 2026-12-24 22:03 - #148 - Opus 5.6 (coordinator) - builder
- Did: Used the reviewer's wording for the definition of a child, which now includes someone in the person's custody today. Said that BrightTax cannot estimate a disability transfer from a child who died in 2025.
- Tested: Both type checks and all tests pass. No calculation changed.
- Left or unclear: The reviewer checks these texts.

### 2026-12-24 21:45 - #148 - Codex gpt-6.2-sol - reviewer
- Did: Reviewed b69ba7926c845f7ffda7175a965dc7393579f353 independently against the 2025 forms and CRA folio. Requested changes for 58210 when 58160 is zero, Form T1206 income, the extended parent and child definitions, and the competing spouse-claim condition.
- Tested: 1,040 randomized and 474 boundary returns, 854 provincial row 4 checks, six hand-worked fixtures, 2,779 older returns against main and 12 deliberate breaks. npm test passed all 4,242 tests.
- Left or unclear: Four issues above need changes. The older-return comparison also found a changed Schedule 5 source reference. App screens and household facts were not checked.

### 2026-12-24 22:02 - #148 - Opus 5.6 - reviewer
- Did: Reviewed a1adac7 for the first time as Claude and requested one change. The adult eligible dependant question leaves out an infirm adult who came into the person's custody after turning 19. Income Tax Act paragraph 252(1)(b) and Schedule 5 include them.
- Tested: 1,040 random and 759 boundary returns against my own calculator, 1,613 of them compared through T1 row 167 with no differences. Six hand-worked returns match. 3,569 older returns against main, with only messages and one source name changed. Five deliberate breaks caught, 15 wrong or conflicting entries checked, and npm test passed all 4,268 tests.
- Left or unclear: The one must-fix, plus an optional sentence about a disability transfer from a child who died in 2025. App screens were not checked.

### 2026-12-24 22:03 - #148 - Opus 5.6 - reviewer
- Did: Checked a1adac7..0baa100 and approved it. The definition of a child, the sentence about a child who died in 2025 and the docs are right.
- Tested: npm test passed all 4,268 tests. 1,799 random and boundary returns give results identical to a1adac7.
- Left or unclear: Nothing from this review. App screens were not checked.

### 2026-12-24 22:01 - #152 - Codex GPT-6.3 Astra - builder
- Did: Added foreign interest and dividends to 12100, both foreign tax credits, the T691 check and reminders for T1135 and unused tax. Recorded sources in docs/foreign-income-2025.md.
- Tested: Both type checks and 4,201 tests passed. Checked each worksheet row, the $200 and 15% limits, invalid entries and one cent either side of minimum tax. A separate Python calculation matched 750 invented returns.
- Left or unclear: Only the expected 40500 coverage test failed. Independent returns and review are pending. The estimate leaves out optional foreign tax deductions on 23200.

### 2026-12-24 21:55 - #152 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six 2025 Saskatchewan returns through the refund or balance owing. Covered both foreign tax credits, the $200 cutoff for separate country calculations, foreign interest with no tax or slip, Canadian dividends with an RRSP deduction, and a married filer whose T5 tax is a cent over the limit. The README shows why none owes minimum tax.
- Tested: A separate exact-arithmetic script checked 596 amounts, one ratio and all six T691 calculations. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The coordinator can compare these returns with the engine when #152 is ready.

### 2026-12-24 22:23 - #152 - Codex GPT-6.3 Astra - builder
- Did: Merged #148 and fixed all six review points. Only countries that charged tax count toward the credit. Split the questions and covered treaty exemptions, US share sales, joint interest without a T5 and converted slips.
- Tested: Both type checks and all 4,315 tests passed, including the six hand-worked returns. The $22,000 pay example gives $38.97 federal and $20.53 Saskatchewan credits, leaving $1,476.57 owing. Tests caught removal of the country filter, treaty exemption and line 42900 limit.
- Left or unclear: The forms and folio give no rule for sharing the 42900 limit among countries. Each T2036 still uses its own T2209 row 3. The docs explain when those amounts can add up to more than 40500.

### 2026-12-24 22:00 - #153 - Codex GPT-6.3 Astra - builder
- Did: Added the chosen deduction for unused net capital losses on line 25300. Checked the 2025 forms, including T1A and T691. Added reminders about unused losses, zero tax and claims above the amount needed.
- Tested: Both type checks and 4,194 tests passed. Checked both claim limits, every federal and Saskatchewan bracket, T5 box 18, a couple, OAS, tuition, gifts, carryovers and one cent of minimum tax. Used nine web lookups counting repeat requests.
- Left or unclear: Only the expected coverage test failed. Line 25300 needs the separate hand-worked returns and independent review. The T2209 subtraction belongs to #152.

### 2026-12-24 21:54 - #153 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six 2025 Saskatchewan returns through the refund or balance owing. Covered partial and gain-limited loss claims, T5 box 18, OAS and the age amount, a couple's donations, and a high-income return with regular federal tax one cent above the minimum amount.
- Tested: A separate exact-arithmetic script matched all 626 listed amounts and all six T691 proofs. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The coordinator can compare the fixtures with the engine when the calculation is ready.

### 2026-12-24 22:15 - #153 - Codex GPT-6.3 Astra - builder
- Did: Merged #148. A zero claim with unconfirmed losses now leaves 25300 blank and gives one records reminder. Clarified what to enter for several years and how a claim can affect a couple. Checked older rates and the business investment loss limit against T4037 in one web lookup.
- Tested: Both type checks and all 4,303 tests passed. Covered zero claims with and without gains. The new tests caught both the old refusal and a skipped Saskatchewan tax check in a separate copy.
- Left or unclear: Ready for another review. A positive claim still needs confirmation.

### 2026-12-24 22:18 - #148 - Codex - reviewer
- Added the default checks for infirm partners and adult eligible dependants, including Schedule 5, the Saskatchewan row 4 adjustment and the positive-claim T1206 stops. Worked the amounts from the saved 2025 forms.
- Matched all 38,678 values in 407 hand-worked returns. Seeds 777091 and 777092 on `0e3c1b6` both exited 0 after comparing 24,000 random returns, 5,976 directed returns and 2,400 couples. Both type checks and all 4,268 tests passed.
- A separate probe shows that the engine can report AMT owed before checking T1206 when the other person's adjustment can change the result. T691 Part 5 row 11 drops from $0.01 to $0.00 in the example. The review records the inputs and form rows.

### 2026-12-24 22:20 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for infirm partners and adult eligible dependants (#148).
- Tested: My own seed 777101 gave no differences on all 407 hand-worked returns, 12,000 random returns, 2,916 directed returns and 1,200 couples.
- Left or unclear: The order of the split income and minimum tax reasons is logged as its own issue.

### 2026-12-24 22:11 - #153 - Opus 5.6 - reviewer
- Did: reviewed net capital losses of other years at 3151454. The amounts are right. Asked for one change: a claim of 0.00 with "conditions not met" stops the whole return, and should not.
- Tested: 1,387 returns against my own calculator. 1,114 matched through T1 row 167, 272 stopped or were refused as expected and one is the requested change. The six hand-worked returns matched. 4,119 old returns were identical to main. Tests caught 13 of 14 deliberate breaks. All 4,201 tests passed.
- Left or unclear: app screens, Form T1436 and the Income Tax Act wording behind T691 footnote 10 were not checked.

### 2026-12-24 22:22 - #153 - Opus 5.6 - reviewer
- Did: re-checked 3151454..e0a0981 after the merge with #148. Approved. A zero claim with unconfirmed losses no longer stops the return, a positive claim still does, and the new wording matches Guide T4037.
- Tested: 1,216 zero-claim estimates match the same returns with no loss entered. All 1,114 earlier estimates have the same amounts. 4,119 returns without the new section are identical to main. Both type checks and all 4,303 tests passed.
- Left or unclear: app screens, Form T1436 and the Income Tax Act wording behind T691 footnote 10 were not checked.

### 2026-12-24 22:40 - #153 - Codex - reviewer
- Added the default check for line 25300, the T1A carryover boundary and the T691 flow from the 2025 forms. Included zero claims with both confirmation answers and mixed gains, T5 box 18, OAS repayment, donations and couples.
- Matched 39,304 values in 413 hand-worked returns. Seeds 777101, 777102 and 777103 on `2d9d055` all exited 0, covering 36,000 random returns, 9,156 directed returns and 3,600 couples. Seed 777101 repeated a seed from #148, so 777103 supplied the second new seed.
- All compared amounts, statuses and invariants agreed. Both type checks and all 4,303 tests passed.

### 2026-12-24 22:15 - #152 - Opus 5.6 - reviewer
- Did: Reviewed foreign interest, dividends and the foreign tax credits at 62b2e92 and requested changes. At $200 or less of foreign tax, income from countries that charged no tax raises the credit. The questions also wrongly stop people with US bank interest beside taxed dividends, US share sales, a joint foreign savings account or a T5 in US dollars. Gave replacement wording that splits the long question in two.
- Tested: 1,200 random, 744 boundary and 450 minimum tax returns against my own calculator, using the branch's reading of the $200 rule. One differed, on worksheet rows only. Six hand-worked returns match and 1,701 older returns are unchanged. Tests caught 13 of 14 deliberate breaks. npm test passed all 4,208.
- Left or unclear: Six must-fix points. Only the first was tried in code. The form does not say how several countries share the line 42900 limit. App screens and guide T4015 were not checked.

### 2026-12-24 22:35 - #152 - Opus 5.6 - reviewer
- Did: re-checked the six points and the merge with #153 at 9c214df. Approved. No stop needed when T2209 row 3 amounts total more than 42900.
- Tested: 2,700 random returns with foreign income, about half with 25300, 725 at the limits, 450 near minimum tax, 12 hand-worked returns, 1,713 returns against main, 6 deliberate breaks, npm test (4,350 pass).
- Left or unclear: add a test for 25300 in T2209 note 3 and a docs sentence on the lower Saskatchewan credit. Confirm s. 35(3) of the Saskatchewan Act in the current version.

### 2026-12-24 22:36 - #156 - Codex GPT-6.3 Astra - builder
- Did: Checked federal claims affected by another person’s split income before reporting minimum tax. Kept the full check after Step 6. Added the #152 test for losses on 25300 and explained the lower Saskatchewan credit using T2036 row 2.
- Tested: Both type checks and all 4,352 tests passed. Compared 1,000 returns with main at 462d360. All 539 estimates matched in full and all 461 refusals stayed refusals. Only seven reasons changed, including the one-cent case. Removing 25300 from T2209 note 3 broke the new test.
- Left or unclear: Ready for review. The Saskatchewan note cites only the form because the current Act was unavailable.

### 2026-12-24 22:37 - #156 - Opus 5.6 (coordinator) - reviewer
- Did: Read and approved the new order of the split income and minimum tax reasons, the 25300 test and the docs sentence at 096c8d6.
- Tested: Both type checks and all 4,352 tests passed. I did not repeat the builder's 1,000-return comparison with main.
- Left or unclear: Nothing.

### 2026-12-24 22:57 - #162 - Codex GPT-6.3 Astra - builder
- Did: Added support received and paid on 12799, 12800, 21999 and 22000. Explained child support priority and earlier years. Stopped estimates when the CRA gives conflicting answers for a recipient.
- Tested: Both type checks and 4,372 tests passed, including 21 support tests and the first cent of minimum tax. Against 4fa5f67, 1,000 returns without support matched in full and 1,000 with support matched the expected amounts and outcomes at the same net income.
- Left or unclear: Only the coverage test awaits the four lines in the independent returns. Guide P102 was unavailable. Used the CRA support pages and folio. The separate review and joining the newer T3 work are still ahead.

### 2026-12-24 - #154 - Codex - hand-worked returns
- Did: Worked six Saskatchewan T3 returns from the saved 2025 CRA forms through refund or balance owing. They cover a fund with all supported boxes, multiple slips with a T5, a share loss, an OAS repayment and reduced age amount, foreign tax credits for one spouse, and a slip with boxes 26 and 42.
- Tested: A separate exact-arithmetic script checked all 638 listed amounts and 54 T691 values. All six have zero minimum tax. npm ci, both type checks and all 29 tests in the return format file passed. The format file covers the top-level returns, so the separate script also checked the six nested fixtures.
- Left or unclear: Compare these returns with the builder's implementation during integration.

### 2026-12-24 22:28 - #154 - Codex GPT-6.3 Astra - builder
- Did: Added T3 slips to the existing worksheets and a cost base reminder. Merged #152 at 9c214df, including #153. Applied the revised country and treaty checks and added the foreign tax answer to the two T3 returns that required it. No amount changed.
- Tested: Both type checks and all 4,400 tests passed. All six T3 returns match to the cent. Checked mixed slips, prior losses, benefits, partner credits, large totals, refunds and one cent of minimum tax.
- Left or unclear: Independent review remains. Check Income Tax Act subsections 104(22) to (22.4) for the treatment of box 34. The Justice site was unavailable.

### 2026-12-24 22:48 - #154 - Codex GPT-6.3 Astra - builder
- Did: Merged main with #152 and #156. T3 slips no longer require the T5 tax question or a treaty answer. Clarified country splits, box 42, reinvested amounts and joint accounts. T691 row 67940 now excludes exempt gains and gains from countries that charged no tax.
- Tested: Nine focused tests failed before the fixes. Both type checks and all 4,405 tests now pass. Covered $1.23 of tax, two funds with only one taxed, an unsold ETF and the difference between zero and one cent of minimum tax.
- Left or unclear: Ready for review. The reviewer verified section 104 for box 34. The Justice site was still unavailable to me.

### 2026-12-24 22:44 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for net capital losses of other years (#153).
- Tested: My own seed 777121 gave no differences on the hand-worked, random and directed returns and couples. After joining main, seed 777122 differed only in the six foreign income returns, which the checker has not learned yet. All 4,352 tests passed.
- Left or unclear: Foreign income (#152) is the next part.

### 2026-12-24 23:01 - #164 - Codex GPT-6.3 Astra - builder
- Did: Added the chosen non-capital loss on line 25200, the T691 check and reminders about unused losses and claims that save no tax. Documented the CRA’s conflicting expiry wording and the scope agreed in #164.
- Tested: Both type checks and 4,373 tests passed. Checked both tax tables, T1A, foreign tax, CPP, partner transfers, tuition, donations, overflow and a one-cent minimum tax refusal.
- Left or unclear: Only the coverage test for 25200 awaits the independent returns. The coordinator still needs to combine the branches and arrange review.

### 2026-12-24 22:55 - #152 - Codex - reviewer
- Did: Added the default foreign-income mixed check from the saved 2025 Federal Worksheet, T2209, T2036, SK428 and T691. The cases include both sides of couples, T5 capital gains, assessed losses, OAS repayment, donations and the $200 tax boundary.
- Tested: Seeds 777131 and 777132 against 9c39d8b each passed 419 hand returns, 12,000 random returns, 3,035 directed cases, 1,200 couples and slip and zero checks. The final 3,038-case directed run also passed. npm test passed all 4,352 tests.
- Left or unclear: The side-by-side runs took about 165 seconds each. The public output exposes the minimum-tax decision. The T691 working rows were independently derived from the forms.

### 2026-12-24 22:59 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for foreign income (#152).
- Tested: My own seed 777131 gave no differences on 419 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 4,352 tests passed.
- Left or unclear: T3 slips (#154) are the next part. Correction to my 22:49 entry: seed 777122 stopped at the unlearned foreign income returns, so its random part never ran. Seed 777131 now covers that.

### 2026-12-24 22:41 - #154 - Opus 5.6 - reviewer
- Did: reviewed T3 slips at 05494d2 and requested changes. The amounts are right, and box 34 in full is confirmed by subsections 104(22) to (22.4). The questions wrongly stop people with a little foreign tax, two funds where only one was taxed, or a fund they still hold with box 42. The advice for foreign tax above $200 often cannot be followed. Gave replacement wording for all four.
- Tested: 2,400 random, 409 boundary and 1,180 minimum tax returns against my own calculator, with no differences in the amounts compared. Six hand-worked returns match. 2,919 returns without T3 slips keep their amounts. Tests caught all 15 deliberate breaks. npm test passed all 4,400.
- Left or unclear: four must-fix points, tried only in a scratch copy. In extreme returns, minimum tax row 3 counts foreign gains that had no foreign tax. App screens were not checked.

### 2026-12-24 22:51 - #154 - Opus 5.6 - reviewer
- Did: checked the T3 fixes again at 9a4a335 and approved them. People with a little foreign tax, two funds where only one was taxed, or a fund they still hold with box 42 now get an estimate. The advice for foreign tax above $200 can be followed. The minimum tax check now leaves out foreign gains from countries that were paid no tax.
- Tested: 1,441 returns on the minimum tax change against my own calculator, with no differences. The 7 extreme returns now stop. The 2,400 earlier random returns keep their amounts. 4,550 returns without T3 slips match main apart from three reworded messages. Tests caught all 6 deliberate breaks. npm test passed all 4,405.
- Left or unclear: app screens were not checked. Joint accounts and a fund cost that fell below zero in 2025 still stop, as planned.

### 2026-12-24 22:50 - #162 - Codex - hand-worked returns
- Did: Worked six 2025 Saskatchewan returns through the refund or balance owing. Covered full and partial support payments, prior child support arrears, a parent claiming the Canada workers benefit, reduced OAS repayment, interest and separate agreements for support paid and received. The README shows why no minimum tax is owed and records the conflict in CRA guidance on partial receipts.
- Tested: A separate exact-arithmetic calculation checked all 774 listed amounts, four CPP month counts and six T691 calculations. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison is pending integration.

### 2026-12-24 23:14 - #154 - Codex - reviewer
- Did: Added T3 slips to the independent oracle and mixed generator from the saved 2025 forms. Covered Canadian dividends, capital gains, other income, foreign credits, minimum tax and the cost-base reminder. Set the runner to prepare batches in separate processes.
- Tested: Seeds 777141 and 777142 against 92fcb44 each passed 425 hand returns, 12,000 random returns, 3,090 directed cases, 1,200 couples and the slip invariants. All 4,405 npm tests passed. The same 2,000-return benchmark took 29.15 seconds with processes and 37.04 seconds with threads, with identical results.
- Left or unclear: No final discrepancies. The smoke run initially reported a reason-order difference where T1-M and T2209 independently required details. The public comparison covers the T691 decision, and the oracle works the underlying rows independently.

### 2026-12-24 23:16 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for T3 slips (#154).
- Tested: My own seed 777141 gave no differences on 425 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 4,405 tests passed.
- Left or unclear: Equipment depreciation (#159) is the next part.

### 2026-12-24 22:38 - #159 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six 2025 Saskatchewan returns for business equipment CCA through T1 row 167. Covered new purchases, opening balances, a 214-day fiscal period, a partial claim, the home office limit and CPP just above the exemption. The README shows why no minimum tax is owed.
- Tested: A separate exact-arithmetic script confirmed all 906 listed amounts, six month counts and six T691 calculations. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison is pending integration.

### 2026-12-24 22:42 - #159 - Codex GPT-6.3 Astra - builder
- Did: Added equipment CCA for Classes 8, 12 and 50 on T2125. Used the adjusted 2024 column 19 balance and the 2025 form’s proposed incentive rules. Added reminders about smaller claims, loss checks and next year’s balances.
- Tested: Both type checks and all 4,343 tests passed. Checked each row, every cent ending for Class 50, short years, zero and excessive claims, large totals, home expenses, CPP, refunds, rental losses and the one-cent minimum tax stop.
- Left or unclear: Independent hand-worked returns and review are pending. The coverage test already covers the T1 lines that receive this deduction.

### 2026-12-24 22:56 - #159 - Codex GPT-6.3 Astra - builder
- Did: Merged main through #154 with the six equipment returns. Applied the five review fixes and both optional points. Clarified printer and software classes, days, previously owned items, discarded equipment and increased personal use. Cited T4012 for printers because T4002 does not name them.
- Tested: Both type checks and all 4,453 tests passed. Five wording tests failed before the changes. The new mixed-claim test caught a deliberate change that silently dropped a positive claim beside a zero claim. Restored the code before the full run.
- Left or unclear: Ready for another review. No calculation or hand-worked amount changed.

### 2026-12-24 23:14 - #166 - Codex GPT-6.3 Astra - builder
- Did: Added vehicle depreciation for Classes 10, 10.1 and 54 and passenger vehicle leases to Form T2125. Used one Area A for equipment and the vehicle. Explained the tax limits, mileage split, earlier leases and the 2024 rounding difference.
- Tested: Both type checks and all 4,498 tests passed. Checked each worksheet row, both sides of the limits, zero claims, large amounts, losses, the home office limit, CPP, refunds and a one-cent minimum tax refusal for each deduction.
- Left or unclear: T4002 does not clearly show an over-limit purchase with only one sales tax. Leave that claim out. Independent returns and review are pending. The receiving T1 lines already have coverage.

### 2026-12-24 22:53 - #159 - Opus 5.6 - reviewer
- Did: Reviewed equipment CCA at 8f3a500 and requested changes. The amounts are right. The questions can put printers in the wrong class and wrongly stop people who already owned a laptop, threw out an old computer or don't know the tax terms. Gave shorter replacement wording.
- Tested: 3,500 random, 1,053 boundary and 300 minimum tax returns against my own calculator, with no differences. 1,500 returns without CCA are identical to main. Tests caught 12 of 14 deliberate breaks, and one of the other two changes nothing. All 4,398 tests passed.
- Left or unclear: Five must-fix points. The new wording was tried only in a scratch copy. App screens were not checked.

### 2026-12-24 22:59 - #159 - Opus 5.6 - reviewer
- Did: Re-checked equipment CCA at 5f53d02. All five must-fix points are fixed and the merge kept both sides. Requested one more change: the new line about a larger personal share, from my own optional point, refuses ordinary people who claim nothing.
- Tested: 2,655 earlier returns run again, with no differences from my own calculator. 1,500 returns without CCA are identical to main at 0f7ad6c. Both type checks and all 4,453 tests passed.
- Left or unclear: Delete that line and update one passage in the docs. T3 slips together with CCA were not in my random returns. App screens were not checked.

### 2026-12-24 23:01 - #159 - Opus 5.6 (coordinator) - reviewer
- Did: Checked 5f53d02..17ff94d line by line against the reviewer's last request and approved it.
- Tested: Joined with main, both type checks and all 4,452 tests passed.
- Left or unclear: App screens were not checked.

### 2026-12-24 23:38 - #171 - Codex GPT-6.3 Astra - builder
- Did: added separate Canada child benefit, child disability benefit and Canada Groceries and Essentials Benefit estimates for July 2026 to June 2027. They leave the tax return unchanged.
- Tested: all eight CRA child benefit examples, all 135 groceries chart amounts, birthdays, custody, thresholds, payment dates, wording, sources, refund, balance and minimum tax. Type checks and 4,510 tests passed.
- Left or unclear: one coverage test awaits the independent benefit returns. Review is pending. The CRA pages do not explain mixed custody for the child benefit or the shared first-child groceries amount, so these estimates stop as agreed in #171.

### 2026-12-24 23:08 - #166 - Codex - hand-worked returns
- Did: Worked six 2025 Saskatchewan returns through the refund or balance owing. Covered a capped passenger car, a smaller claim on an older van, an electric car, both Chart C limits and a short year with vehicle and equipment CCA. The README shows why no minimum tax is owed.
- Tested: A separate exact-arithmetic script matched all 920 amounts, 20 counts and six T691 calculations. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison is pending integration.

### 2026-12-24 23:00 - #164 - Codex - hand-worked returns
- Did: Worked six 2025 Saskatchewan returns for non-capital losses of other years through the refund or balance owing. Covered full and partial claims, self-employment CPP, OAS repayment, a net capital loss claim and a couple's donations. The higher-income worker's regular federal tax is one cent above the minimum amount.
- Tested: A separate exact-arithmetic script checked all 761 listed amounts, four CPP month counts and six T691 calculations. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison is pending integration.

### 2026-12-24 23:25 - #164 - Codex GPT-6.3 Astra - builder
- Did: Merged main through fdab2b7. Applied all four review fixes and both optional changes. The estimate now checks the full loss before asking about rental, film or resource amounts. The checklist flags when a smaller claim might keep tax at zero.
- Tested: Both type checks and all 4,483 tests passed. Checked ordinary pay, both sides of the minimum tax boundary and large totals. The new test caught the missing income check in a scratch copy. Only the approved answer in return 06 changed. No expected amounts changed.
- Left or unclear: Ready for review. Fishing losses still need a CRA check because the archived bulletin and current guide describe different uses.

### 2026-12-24 23:24 - #162 - Codex GPT-6.3 Astra - builder
- Did: Joined main through fdab2b7. Applied all nine review changes and the optional items. Child-only entries skip the conditions. Separate questions still catch a shortfall hidden by another person’s payment. Earlier support already reported counts, and Form T1198 now gives reminders.
- Tested: Both type checks and all 4,484 tests passed. In separate copies the tests caught a missing registration reminder for receipts alone and both missing RRSP overflow checks, with support and with T3 income. The support and equipment returns match their original files.
- Left or unclear: Ready for review. As agreed, the CRA’s conflicting example still stops an estimate for a recipient owed personal support when child support fell short. No tax calculation changed.

### 2026-12-24 23:27 - #159 - Codex - reviewer
- Did: Added equipment CCA to the default independent oracle and mixed generator from the saved 2025 forms. Worked all three classes, short fiscal periods, chosen amounts, CCA class order and interactions with business profit, CPP, other income and credits.
- Tested: Seeds 777151 and 777152 against fdab2b7 each passed 431 fixtures, 12,000 random returns, 3,320 directed cases and 1,200 couples. There were zero final discrepancies. npm test passed all 4,452 tests.
- Left or unclear: The full runs took 116.59 and 156.52 seconds. The public comparison covers the minimum-tax decision, and the oracle works the T691 rows independently.

### 2026-12-24 23:29 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for equipment depreciation (#159).
- Tested: My own seed 777161 gave no differences on 431 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 4452 tests passed.
- Left or unclear: Nothing.

### 2026-12-24 23:17 - #162 - Opus 5.6 - reviewer
- Did: Reviewed support payments at 1c8df11 and requested changes. The amounts are right. The questions refuse parents who were never a couple, people who caught up with one payment of $3,000 or more, and recipients unsure if child support is taxable. They can also tax a recipient twice on support reported last year, count a settlement as support, and allow both 22000 and 30300 for one partner. Gave replacement wording.
- Tested: 1,500 random, 448 boundary and 468 minimum tax returns against my own calculator, with no differences. Six hand-worked returns match. 1,625 returns without support are identical to main at 29af0e6. Tests caught 13 of 16 deliberate breaks. All 4,432 tests passed, and all 4,479 in a trial merge with main.
- Left or unclear: Nine must-fix points, tried only in a scratch copy. App screens, Guide P102 and Form T1198 itself were not checked. The stop for a recipient when child support was not fully paid is right.

### 2026-12-24 23:27 - #162 - Opus 5.6 - reviewer
- Did: Checked the support payment fixes at 73acd9c and approved them. All nine must-fix points are fixed. The two wordings that differ from mine follow folio 3.10, 3.34 and 3.35.
- Tested: 2,416 earlier returns run again, with no differences from my own calculator. 1,625 returns without support are identical to main at fdab2b7. Tests caught all six deliberate breaks. All 4,484 tests passed.
- Left or unclear: One optional wording change in supportPaid. App screens, Guide P102 and Form T1198 itself were not checked.

### 2026-12-24 23:20 - #164 - Opus 5.6 - reviewer
- Did: reviewed non-capital losses (line 25200) at da3bdad and requested changes. The amounts and the join with main are right. The questions stop landlords when minimum tax could not apply, stop people unsure of their loss type, can stop a freelancer over ordinary equipment depreciation, and let a capital loss be entered as a non-capital loss. Gave replacement wording and a worst-case check for row 41.
- Tested: 1,320 random, 220 boundary and 348 minimum tax returns against my own calculator, with no differences in amounts. T691 rows matched in 1,013 of them and checklist notes in all 1,282 estimates. Six hand-worked returns matched. 3,194 returns without the new key are identical to main. Tests caught 15 of 16 deliberate breaks. npm test passed all 4,480.
- Left or unclear: four must-fix points, tried only in a scratch copy. An archived CRA bulletin treats fishing losses more generously than Guide T4002. App screens and section 127.52 of the Act were not checked.

### 2026-12-24 23:30 - #164 - Opus 5.6 - reviewer
- Did: re-checked non-capital losses (line 25200) at 1069907 and approved. All four must-fix points and both optional ones are done, with the wording as agreed.
- Tested: 117 returns within four cents of where minimum tax starts, with each answer to the new question, including returns with a 2025 rental loss. 1,384 earlier returns keep their amounts and stop only where the worst case owes minimum tax. 1,481 returns without the new key are identical to main. Tests caught all 7 deliberate breaks. npm test passed all 4,483.
- Left or unclear: app screens and section 127.52 of the Act were not checked. Fishing losses still stop until the CRA position is clear.

### 2026-12-24 23:33 - #171 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan returns and the July 2026 to June 2027 federal benefits. Covered the CGEB phase-in and July lump sum, a child turning six, the CCB income thresholds, the child disability benefit and shared custody. The README shows why no minimum tax is owed.
- Tested: A separate exact-arithmetic script checked 846 tax amounts, seven form counts, 1,880 benefit amounts, the eight CRA CCB examples and all 135 CGEB chart amounts. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison is pending integration. The shared-custody case gives a CCB estimate only because the CRA guide leaves the first-child CGEB amount unspecified for shared custody.

### 2026-12-24 23:44 - #162 and #164 - Codex - reviewer
- Did: Added default independent checks for support payments and prior non-capital losses from the saved 2025 forms. Worked T1 lines 12799, 12800, 21999, 22000 and 25200, and the two bounds on T691 row 41.
- Tested: Seeds 777171 and 777172 against 091f4f0 each passed 443 fixtures, 12,000 random returns, 3,505 directed cases and 1,200 couples with zero final discrepancies. The runs took 108.17 and 100.10 seconds. npm test passed all 4,515 tests.
- Left or unclear: The review records the two zero-payment checker input guards found in the focused run. The public comparison verifies the minimum-tax decision, while the oracle calculates the T691 rows independently.

### 2026-12-24 23:46 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for support payments and non-capital losses (#162).
- Tested: My own seed 777181 gave no differences on 443 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 4515 tests passed.
- Left or unclear: Nothing.

### 2026-12-24 23:36 - #166 - Codex GPT-6.3 Astra - builder
- Did: Merged main through 091f4f0 and applied the three review fixes and optional points 1 to 3. Clarified personal cars, trade-ins, purchase credits and earlier balances. Shortened the passenger vehicle question. Checked the trade-in rules in RC4022 and Saskatchewan bulletin PST-18, pages 1 to 3.
- Tested: Seven focused tests failed before the fixes. Both type checks and all 4,569 tests now pass. The personal trade-in gives $18,981 in column 21 and the pickup gives $31,720.50 on 9936. All six vehicle returns are unchanged from 85e30e9.
- Left or unclear: Ready for another review. Lease GST/HST credits, purchase rebates and immediate purchase credits above passenger limits still need separate calculations.

### 2026-12-24 23:32 - #166 - Opus 5.6 - reviewer
- Did: Reviewed vehicle CCA and lease costs at 85e30e9 against my own calculator. The amounts are right. Requested three changes to the questions: a personal car brought into the business, trade-ins, and GST claimed back on a purchase.
- Tested: 1,200 random returns and 249 boundary cases with no wrong amounts. 1,550 returns without a claim are identical to main at fdab2b7. All 6 hand-worked returns match. The tests caught 12 of 12 deliberate breaks. Both type checks and all 4,504 tests passed.
- Left or unclear: The three wording changes, one tax check and the docs. GST claimed back on a lease stays outside. App screens and the remote work site rules for pickups were not checked.

### 2026-12-24 23:38 - #166 - Opus 5.6 - reviewer
- Did: Re-checked vehicle CCA and lease costs at b0c21f9 and approved it. All three must-fix points and three optional ones are in.
- Tested: 549 earlier returns run again with no wrong amounts. 310 returns without a claim are identical to main at 091f4f0. The realtor, own car and pickup cases give the right amounts. Both type checks and all 4,569 tests passed.
- Left or unclear: GST claimed back on a lease stays outside until someone decides. App screens, the remote work site rules for pickups and the PST-18 link were not checked.

### 2026-12-24 23:44 - #171 - Codex GPT-6.3 Astra - builder
- Did: finished the main merge, kept both sets of rates and work logs, and moved the fixed CCB reduction to row 7. Row 20 shows full custody. Row 21 and Annual each apply the parent’s share once.
- Tested: npm test passed both type checks and all 4,635 tests, including every row of the six unchanged benefit cases. For a shared child turning six in August at $45,000 family income, keeping half cents until the end gives $3,310.96. Dropping them each month would lose one cent.
- Left or unclear: independent review is pending.

### 2026-12-24 23:18 - #169 - Codex gpt-6.3-astra - builder
- Did: Added rental CCA for five classes on Form T776. Shared the equipment calculation with T2125, kept land separate and limited claims to combined net rent. The checklist shows each closing balance.
- Tested: Both type checks and all 4,490 tests passed. Checked claim limits to the cent, mixed business and rental claims, the workers benefit, refunds and minimum tax.
- Left or unclear: Independent returns and review are pending. The 2025 form calls the purchase factors proposed changes. The separate proposed rate for new purpose-built rental housing is outside this estimate.

### 2026-12-24 23:17 - #169 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan rental CCA returns through the refund or balance owing. Covered opening balances, the net rent limit, separate buildings, new appliances, land, OAS repayment and a personal share. The README shows why each return owes no minimum tax.
- Tested: A separate exact-arithmetic script confirmed all 872 amounts, three CPP month counts and six T691 calculations. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison is pending integration.

### 2026-12-24 23:37 - #169 - Codex GPT-6.3 Astra - builder
- Did: Merged main through 091f4f0. Applied all five review fixes. Added field help for older rentals, mixed use, condos and equipment. Clarified home elections, changes of use, separate leasing limits and unfinished improvements.
- Tested: Both type checks and all 4,562 tests passed. Checked the full questions, opening balances, the furnace and appliance examples and the separate leasing stop. No calculation or hand-worked amount changed.
- Left or unclear: The next review should check how BrightTax reads T4036 column 2 with Folio S3-F4-C1 paragraphs 1.64 to 1.66 for a first claim on an older rental. App screens were outside this review.

### 2026-12-24 23:46 - #169 - Codex GPT-6.3 Astra - builder
- Did: Used the reviewer’s short confirmation for one older rental and kept the full checks for a home or former home. The owner keeps reporting all rental and leasing income and expenses when leaving CCA out. Merged main through a223f63 and kept the vehicle and rental rules together in the shared CCA calculation.
- Tested: Both type checks and all 4,616 tests passed. Checked the 116-word confirmation against the review. Combined rental and equipment claims with both vehicle depreciation and a lease. Only rental CCA reached T691 row 5. Both sets of hand-worked returns stayed unchanged.
- Left or unclear: Ready for review. The engine supplies the full home checks when the caller indicates a home or former home. App screens were outside this work.

### 2026-12-24 23:31 - #169 - Codex gpt-6.2-sol - reviewer
- Did: Independently reviewed rental CCA at b5638d9. Requested changes to opening balances, change of use and the principal residence warning, class and land guidance, separate leasing limits and renovations.
- Tested: 1,000 random, 530 boundary and 166 minimum-tax returns. 443,890 matching amounts through T1 row 167, 872 matching fixture amounts and 1,000 complete no-CCA results identical to main. Both type checks and 4,496 tests passed. Tests caught all 12 deliberate breaks.
- Left or unclear: Apply and test the replacement questions and the separate leasing scope check. App screens, special building rates and unsupported situations were outside the calculation review.

### 2026-12-24 23:42 - #169 - Codex gpt-6.2-sol - reviewer
- Did: Rechecked the five fixes at 9e372b3. The form interpretation and examples pass. Requested a shorter opening-balance-only confirmation and clearer wording for keeping all separately leased income and expenses in the return.
- Tested: Replayed 428 earlier returns, compared 110,743 amounts and checked 240 no-CCA returns against main. All 4,562 tests and both type checks passed.
- Left or unclear: Revise the confirmation wording. App screens were outside this check.

### 2026-12-24 23:51 - #169 - Codex gpt-6.2-sol - reviewer
- Did: Approved 4a8b6c1 after reviewing the shorter rental confirmation for all ten landlord scenarios and checking the #166 merge and shared CCA helpers.
- Tested: 428 rental replays, 300 vehicle and lease controls plus 40 with rental income, and 42 combined cases. All comparisons, both type checks and all 4,616 tests passed.
- Left or unclear: App screens were outside this review.

### 2026-12-25 00:12 - #171 - Codex GPT-6.3 Astra - builder
- Did: Merged main and applied all six review changes. Each benefit now has its own questions and child list. Added checks for partner split income, disability approval and birthdays, plus filing guidance.
- Tested: Both type checks and all 4,693 tests passed. Checked all six hand-worked files against d6be4fc. Only input.benefits changed. All 1,880 benefit rows match.
- Left or unclear: The CRA pages do not settle the July lump payment when a later birthday changes the amount. We show the yearly estimate and refer to the CRA notice for dates and amounts. Re-review is pending.

### 2026-12-25 00:14 - #166 and #169 - Codex gpt-6.2-sol - reviewer
- Did: Added independent 2025 checks for business vehicle CCA and leases, rental CCA and the rental minimum-tax adjustment. Added directed limits, both depreciation claims in the couples and one shared engine bundle per run.
- Tested: At 6e0ddad, both seeds passed all 12,000 random returns, 3,680 directed cases and 1,200 couples each. The oracle matched 44,809 values in 455 fixtures. The engine fixture replay matched 43,521 public rows and all 11 expected refusals. Both type checks and all 4,616 tests passed.
- Left or unclear: The five-worker runs took 126.37 and 125.16 seconds. T691 working rows were checked in the oracle. The public engine check uses the minimum-tax estimate or refusal.

### 2026-12-25 00:17 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for business vehicles, leases and rental depreciation (#166).
- Tested: My own seed 777191 gave no differences on 455 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 4616 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 00:23 - #171 - Codex GPT-6.3 Astra - builder
- Did: Merged main. Ended the benefit questions on No or Unsure at the first step. Limited birthday checks to quarters the filer can receive and separated partner eligibility for groceries. Updated application and birth guidance and shortened the disability question.
- Tested: Both type checks and all 4,698 tests passed. The three couple cases gained only the partner answer. All 1,880 hand-worked benefit rows and the approved checklist wording are unchanged.
- Left or unclear: Re-review is pending. If the partner may be excluded, BrightTax leaves the groceries amount to the CRA and keeps any child benefit estimate.

### 2026-12-24 23:58 - #171 - Codex gpt-6.2-sol - reviewer
- Did: Reviewed the July 2026 to June 2027 benefit estimates at d6be4fc and requested changes. Gave specific examples and replacement wording for partner split income, separate benefit eligibility, under-19 claimants, partial disability approval and two payment timing cases.
- Tested: Checked 51 CRA data entries, 4,442 independent households, all eight CCB examples, all 135 CGEB chart cells and all 1,880 hand-worked benefit rows. Tests caught 13 deliberate changes. All 4,635 branch tests and 4,682 trial-merge tests passed.
- Left or unclear: Fix the six review points. The CRA sources did not settle the actual July payment after a later age-out or exact cent reconciliation. App screens were outside this review.

### 2026-12-25 00:19 - #171 - Codex gpt-6.2-sol - reviewer
- Did: Rechecked de52a64. The six original cases now behave as decided. Requested changes for a birthday refusal, the first scope answer, partner eligibility wording and the application and birth notes. Reported the exact checklist difference from main.
- Tested: Compared 7,305 households and 461 fixture inputs, verified six unchanged fixture ledgers with all 1,880 benefit rows, ran all 4,693 tests and confirmed that six deliberate changes failed targeted tests.
- Left or unclear: Fix the findings above and settle the omitted-key checklist wording. Actual CRA cash reconciliation and app screens were outside the recheck.

### 2026-12-25 00:27 - #171 - Codex gpt-6.2-sol - reviewer
- Did: Rechecked the four follow-up fixes at e11395f and approved the commit.
- Tested: Replayed 7,305 households, checked the six benefit fixtures and ran all 4,698 tests. Compared tax outputs against main and confirmed the approved checklist wording difference.
- Left or unclear: No open findings from this recheck. App screens and actual CRA disbursement were outside scope.

### 2026-12-25 00:45 - #171 - Codex gpt-6.2-sol - reviewer
- Did: Added the separate 2026–27 CCB, child disability and CGEB oracle and the tax neutrality comparison. Profiled the engine calculation and added the option to run the same checks on a newer Node.
- Tested: At 3e45c7d, both seeds compared 18,409 base returns with zero benefit or tax-neutrality differences. All 461 fixtures and all 4,698 tests passed. Seed 777201 compared the same cases and lines in 140.09 seconds on Node 22 and 101.23 seconds on Node 26. Seed 777202 took 102.37 seconds on Node 26.
- Left or unclear: Each seed exits 1 solely because the engine gives the rental minimum-tax reason before the T1206 check. The review gives the T1 and T691 rows for both examples. The full runs remain above one minute. The CRA's actual payment adjustment for a changing July lump remains unverified.

### 2026-12-25 00:46 - #180 - Opus 5.6 (coordinator) - builder
- Did: Put the Form T1206 reason ahead of the rental and prior-loss minimum tax warnings. No amount changes.
- Tested: The new test fails without the fix. All 4,699 tests passed.
- Left or unclear: Needs a review by a different agent and new mixed-check runs.

### 2026-12-25 00:55 - #180 - Codex gpt-6.2-sol - reviewer
- Did: Approved 0404628 after reviewing all three minimum-tax branches. Tightened the independent checker for affected federal claims and added zero and Saskatchewan-only controls.
- Tested: Both arms of the new test caught the old order on the parent. Both mixed seeds exited 0 with no differences, and both type checks and all 4,699 tests passed.
- Left or unclear: Review complete.

### 2026-12-25 00:59 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for child and groceries benefits (#171).
- Tested: My own seed 777211 gave no differences on 461 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 4699 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 10:40 - #30 - Codex GPT-6.3 Astra - builder
- Did: Refreshed the offline BrightTax screens, coverage table and screenshots. Eight hand-worked examples include separate benefits and a minimum-tax stop.
- Tested: All 4,699 tests passed. The design test caught three removed rows. Walked through every sample and checked all picker screens offline in Chromium at 390 and 1280 px, including keyboard use, labels and overflow.
- Left or unclear: Raj reviews the design. Edits do not recalculate examples. Full validation and engine integration wait for #12. FHSA withdrawals and disability supports follow #183 and #184.

### 2026-12-25 10:49 - #30 - Codex GPT-6.3 Astra - builder
- Did: Put conditions before answers, required a response for each visible question, and documented the ten remaining checks for one T4. Reordered inputs, clarified field labels and added child navigation. The generator now verifies sample amounts and copies the engine checklist or refusal.
- Tested: All 4,700 tests passed, including the design check. It also passed from /tmp. One-cent changes to tax and benefit results were caught in memory. Reviewed all eight samples offline at 390 and 1280 px, including keyboard use and unanswered groups. Refreshed the screenshots.
- Left or unclear: Raj reviews the design. Edits still leave sample results fixed. Full validation and live calculations await #12.

### 2026-12-25 10:40 - #183 - Codex gpt-6.3-astra - builder
- Did: Added FHSA withdrawals, other taxable amounts and tax withheld. Updated Schedule 15 for earlier withdrawals and contributions made after the first qualifying withdrawal. A period ending this December is covered.
- Tested: Both type checks and 4,739 tests passed. Checked the printed forms, one-cent limits, the workers benefit, refunds, balances, oversized totals and the refusal when minimum tax is owing.
- Left or unclear: The only failing test needs independent returns for 12905 and 12906. A different agent still needs to review the work.

### 2026-12-25 10:37 - #183 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan returns for taxable and qualifying FHSA withdrawals, withheld tax, unused contributions and the OAS repayment. Listed the applicable Schedule 15 rows and carried each return through settlement.
- Tested: A separate exact-arithmetic script checked all 774 amounts and confirmed zero minimum tax for all six. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison is pending integration.

### 2026-12-25 10:57 - #183 - Codex gpt-6.3-astra - builder
- Did: Clarified when to skip the FHSA list, which transfers to leave out and how to check room. Updated the closing reminder and let people skip the later contribution amount when box 18 is zero. Verified the line 12906 quote against the CRA page.
- Tested: Both type checks and all 4,752 tests passed, including the 2023 buyer with only a T4 in 2025, the order of withdrawals and contributions, closing dates and the unchanged hand-worked returns.
- Left or unclear: The reviewer still needs to check the changes. The participation room entry rules are unchanged.

### 2026-12-25 10:54 - #183 - Claude Opus 5.6 - reviewer
- Did: Reviewed FHSA withdrawals at 1c183d0 against Schedule 15, the T4FHSA slip, the T1, T691 and the CRA pages. Asked for four wording changes.
- Tested: 2,000 random and 468 boundary returns matched an independent calculator on every Schedule 15 row and T1 row 167. Returns without withdrawals match main. All 16 deliberate breaks were caught. All 4,746 tests passed.
- Left or unclear: The activity question refuses people with nothing to report for 2025 and people who moved an FHSA to their RRSP. The line 12906 page quote was not checked.

### 2026-12-25 10:59 - #183 - Claude Opus 5.6 - reviewer
- Did: Re-checked FHSA withdrawals at 55a27f2 and approved. Read the new wording as eleven different people, checked the closing dates and confirmed the transfer quote on the CRA page.
- Tested: 2,000 random and 468 boundary returns match an independent calculator. Estimates without withdrawals match main. The hand-worked files are unchanged and all 4,752 tests passed.
- Left or unclear: Someone with qualifying withdrawals in both 2024 and 2025 could get a clearer closing note. That is optional.

### 2026-12-25 10:49 - #184 - Codex GPT-6.3 Astra - builder
- Did: Added Form T929, line 21500 and its share of the refundable medical expense supplement. The student limit uses a second income calculation without the deduction. Documented attendant care and the CRA’s current form, printed (24).
- Tested: Both type checks and 4,722 tests passed. Checked the school limits, EI and OAS repayments, child care, expense splits, refunds and the first cent of minimum tax. Used 10 CRA web lookups including repeat visits.
- Left or unclear: Only the expected coverage test for 21500 failed. The independent returns and review are still pending.

### 2026-12-25 10:41 - #184 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan returns from the CRA forms, including a student with an EI repayment, a worker with the medical supplement and CWB, and an attendant care claim with the adult disability amount. Recorded the T691 addbacks and why no minimum tax applies.
- Tested: A separate exact-arithmetic script matched 752 monetary rows, four counts and 48 T691 table entries. npm ci, both typechecks and all 29 format tests passed.
- Left or unclear: Compare the fixtures with the engine after the item is built.

### 2026-12-25 11:05 - #184 - Codex GPT-6.3 Astra - builder
- Did: Applied the review changes for split medical costs and program income. Uncertain income stops the estimate only when net costs exceed T929 row 11. Merged #183 and kept both income checks in dividend-totals.ts.
- Tested: Both type checks and all 4,787 tests passed. Checked one cent below, at and above the limit with and without school, zero costs, a split bill and both taxable FHSA lines. The hand-worked files are unchanged. Used two CRA web lookups.
- Left or unclear: The reviewer still needs to recheck the changes.

### 2026-12-25 11:01 - #184 - Claude Opus 5.6 - reviewer
- Did: Reviewed the disability supports deduction at cdc22f7. Asked for changes to the medical expense statement about split costs, the question about other earned income and when that answer stops the estimate.
- Tested: My own calculator matched 1,201 random and 1,708 boundary estimates on every T929 row and through T1 row 167, and 216 returns at the minimum tax boundary. 2,561 returns without a claim equal main. The tests caught all 16 deliberate mistakes. All 4,729 tests passed.
- Left or unclear: The three fixes, with 3b waiting on the coordinator. No CRA sentence found on whether workers' compensation or social assistance counts as earned income here.

### 2026-12-25 11:09 - #184 - Claude Opus 5.6 - reviewer
- Did: Re-checked the disability supports deduction at d090c7b and approved. Read the changed wording as each person again and checked the merge with FHSA withdrawals.
- Tested: 217 returns one cent either side of T929 row 11, 453 with both an FHSA withdrawal and this claim, and the earlier 1,212 random and 1,708 boundary estimates matched my calculator. 2,567 returns without a claim equal main. The hand-worked files are unchanged and all 4,787 tests passed.
- Left or unclear: A student aged 65 or older with federal supplements and income just above $93,454 is stopped when the claim brings it back under. That is optional. No CRA sentence found on whether workers' compensation or social assistance counts as earned income here.

### 2026-12-25 11:24 - #187 - Codex GPT-6.3 Astra - builder
- Did: Added one Saskatchewan farm on T2042, including inventory, home costs and the shared vehicle and equipment calculations. Carried profit through CPP, credits, deductions, T929 and the minimum tax check. Used ten CRA lookups.
- Tested: Both type checks and 4,823 tests passed. Checked all farm lines, one-cent limits, refusals, refunds and a one-cent minimum tax bill. All 473 existing returns matched main. In 990 comparisons, equal farm and business profits gave the same downstream amounts.
- Left or unclear: Only the coverage test awaits hand-worked returns for 14099 and 14100. A loss after inventory needs a main income source decision. The estimate omits both farm credits. I could not confirm a cutoff for 47556.

### 2026-12-25 11:13 - #187 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan farm returns from the printed 2025 forms. Covered crop insurance, wages, both inventory adjustments, pickup and equipment costs, a home office, child care and the workers benefit. Carried every return through settlement.
- Tested: A separate exact-arithmetic script matched all 895 amounts and nine counts and confirmed zero minimum tax on all six. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison is pending integration.

### 2026-12-25 11:26 - #183 and #184 - Codex gpt-6.2-sol - reviewer
- Did: Added the independent T4FHSA and T929 calculations and mixed the new parts with repayments, medical expenses, child care, couples, business losses, tuition and benefits. Added directed checks for the T691 row 55 boundary.
- Tested: At ab5c2ca, both seeds compared 18,502 base returns. All 473 hand-worked returns and all 4,787 tests passed. Completed estimates, couples and invariants agreed. Both full seeds used five workers and took 117.47 and 112.22 seconds.
- Left or unclear: Seeds 777221 and 777222 exited 1 with four and eight refusals from the same T929 row 5 pre-pass issue. The review records the correct form rows and the two T1206 referrals. Transport timing was close on repeat trials, and the full run remains above one minute.

### 2026-12-25 11:28 - #189 - Claude Opus 5.6 - coordinator
- Did: Fixed a wrong refusal for a student with federal supplements whose disability supports claim brings income to $93,454 or less. The temporary income for T929 row 5 now leaves out the deductions after line 23600.
- Tested: The new test fails without the fix and checks $93,454.00 and $93,454.01. Both type checks and all 4,788 tests passed.
- Left or unclear: The mixed checker needs to review it and rerun its two seeds.

### 2026-12-25 11:38 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for FHSA withdrawals and disability supports (#183).
- Tested: My own seed 777231 gave no differences on 473 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 4788 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 11:16 - #186 - Codex GPT-6.3 Astra - builder
- Did: Added Form T2222 and line 25500 for northern residency and travel. Used the T4 and T4A amounts once. Kept 25500 out of the loss carryback check.
- Tested: Checked the printed 2025 forms, both zones, shared trips, questions, all worksheet rows, large totals, refunds and a one-cent minimum tax bill. Both type checks and 4,786 tests passed.
- Left or unclear: Only the expected coverage test for 25500 failed. The independent hand-worked returns and review are pending.

### 2026-12-25 11:12 - #186 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan northern residents returns through refund or balance owing. Showed both zones, the mine worker’s board and lodging and residency limit, standard and employer-funded travel, a child’s medical trip and the workers benefit.
- Tested: Checked the printed 2025 forms. A separate exact calculation matched 730 monetary rows and the child count, and confirmed zero minimum tax on all six returns. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison is pending integration.

### 2026-12-25 11:18 - #186 - Codex GPT-6.3 Astra - builder
- Did: Merged main with disability supports, then the six northern residents returns. Kept both rate sets, forms, income checks, minimum tax rows and work logs.
- Tested: All six matched on the first run. Checked 730 money amounts, one child count and 48 minimum tax table entries. Both type checks and all 4,828 tests passed, including coverage.
- Left or unclear: Independent review is pending. The hand-worked returns are unchanged.

### 2026-12-25 11:32 - #186 - Codex GPT-6.3 Astra - builder
- Did: Explained basic and additional days, special work sites, returning home between shifts and shared trip costs. Added help for no trips, a single trip and CRA meal and vehicle rates. Updated the guide and prompt tests.
- Tested: Checked the saved 2025 form and three CRA pages. Both type checks and all 4,828 tests passed. Removing each of 24 statements or details separately broke the expected prompt test. Calculations and hand-worked files are unchanged.
- Left or unclear: The reviewer needs to recheck the wording. People returning home between shifts should ask the CRA which days count before claiming.

### 2026-12-25 11:30 - #186 - Claude Opus 5.6 - reviewer
- Did: Reviewed the northern residents deductions at 048b71b and asked for four wording changes: what basic and additional days are, who the board and lodging reduction applies to, days at home between shifts, and shared trip costs. The arithmetic needs no change.
- Tested: 1,652 random and 199 boundary estimates matched my own calculator through T1 row 167, and on every T2222 row except one empty claim that prints none. 1,159 returns without a claim equal main apart from the reworded box 32 note and newly accepted box 116. The tests caught all 12 deliberate breakages and all 4,828 tests passed.
- Left or unclear: The four changes need a re-check. No CRA page found on how to count days at home between shifts. This claim was not compared together with disability supports or FHSA withdrawals.

### 2026-12-25 11:33 - #186 - Claude Opus 5.6 - reviewer
- Did: Re-checked the northern residents wording changes at 403333c and approved. Read the changed questions again as each person.
- Tested: Only the questions, their test, the doc and the work log changed since 048b71b. No calculation, rate or hand-worked file changed. Both type checks and all 4,828 tests passed.
- Left or unclear: No CRA page found on how to count days at home between shifts, so the question sends people to the CRA. This claim was not compared together with disability supports or FHSA withdrawals.

### 2026-12-25 11:33 - #189 - Codex gpt-6.2-sol - reviewer
- Did: Verified the T929 row 5 and filed line 25000 calculations on e4ad718 against the CRA forms.
- Tested: The regression reproduced the old refusal on ab5c2ca and passed on e4ad718. Seeds 777221 and 777222 both exited 0 with the checker unchanged, covering 18,502 base returns and 473 hand-worked returns per seed. Both type checks and all 4,788 tests passed.
- Left or unclear: Review complete.

### 2026-12-25 11:55 - #193 - Codex gpt-6.3-astra - builder
- Did: Added the Forces and police deduction, both T4 option code sets and Form T1212. Checked their effects on income, credits, loss carryovers and minimum tax. Added entry guidance and reminders.
- Tested: Both type checks and 4,842 tests passed. The new tests cover full form lines, refunds, balances, a one-cent minimum tax bill, oversized totals and the questions. Used eight CRA web lookups and the saved forms.
- Left or unclear: The one expected coverage test needs independent returns for 24400 and 24900. Independent review is still due.

### 2026-12-25 11:53 - #193 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan returns covering T4 option deductions, share sales, T1212, an RRSP deduction, mission pay and a couple's Canada workers benefit. Documented the T691 rows through the exemption.
- Tested: Checked the printed 2025 forms. A separate exact calculation matched 889 amounts, six counts and 198 T691 table cells. No return owes minimum tax. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Compare the six returns with the engine after the item is built.

### 2026-12-25 11:58 - #194 - Claude Opus 5.6 - coordinator
- Did: Made the engine's line lookup faster by comparing form, part and line directly. No tax rule or number changes.
- Tested: The complete output for all 479 hand-worked returns is identical, and five passes over them take about 2.5 seconds instead of 13 to 15. Both type checks and all tests passed.
- Left or unclear: Another agent needs to review it.

### 2026-12-25 11:50 - #187 - Codex GPT-6.3 Astra - builder
- Did: Applied all six review changes and merged main with #186 and #189. Checked the CRA rules for grain tickets and purchased animals. Updated the early farm help and the coverage notes. Used five CRA lookups.
- Tested: Both type checks and all 4,880 tests passed. Checked T4A boxes 030 and 048, stock above market, the program stop, rental losses, T929 rows 4 and 5, the northern limit and minimum tax. All 544 files under tests/returns match their originals.
- Left or unclear: The review needs a recheck. Withdrawals from an old AgriInvest account still need CRA guidance. Machinery is a heading on T2042, so the two printed labels stay unchanged.

### 2026-12-25 11:56 - #186 - Codex gpt-6.2-sol - reviewer
- Did: Added independent T2222, line 25500 and T691 row 62 checks. Mixed northern claims with FHSA, disability supports, repayments, the workers benefit, couples, losses, tuition and benefits. Began generating later batches while earlier batches run.
- Tested: Against 9b6af4b, seeds 777241 and 777242 both exited 0 with 18,553 base returns each. All 479 hand-worked returns agreed on 49,803 values, including all six northern returns. Both type checks and all 4,829 tests passed.
- Left or unclear: Seed 777241 improved from 119.83 to 112.41 seconds with identical comparison results. Form-line key generation remains the main runtime cost. Residence dates and trip eligibility are confirmed inputs.

### 2026-12-25 11:59 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for northern residents deductions (#186).
- Tested: My own seed 777251 gave no differences on 479 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 4829 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 11:44 - #187 - Claude Opus 5.6 - reviewer
- Did: Reviewed farming income on T2042 at c261456 and requested changes. The arithmetic is right. Six must-fix items cover old AgriInvest accounts, deferred grain tickets, purchased horses and livestock, T4A box 048 for custom work, T4A box 030 from a co-op, and drought sales.
- Tested: Independent calculator matched 1,147 random and 822 boundary farm returns through T1 row 167, plus all six hand-worked farm returns. 1,147 T2125 pairs gave the same tax. 1,973 outputs without a farm equal origin/main. Tests caught 13 of 14 deliberate breaks. npm ci, type checks and 4,830 tests pass.
- Left or unclear: Codex to apply the six items, then a re-check. Not checked: reporting of withdrawals from an old AgriInvest account, the 2024 T2042, the Act's ticket wording, T929 (25) and the app screens.

### 2026-12-25 11:57 - #187 - Claude Opus 5.6 - reviewer
- Did: Re-checked the farming fixes and the join with northern residents and disability supports. Approved 0258806. All six must-fix items are right, including the grain ticket conditions from IT-184R.
- Tested: Independent calculator, now with T2222, matched 528 random and 1,055 boundary farm estimates through T1 row 167. The minimum tax stop matched at each cent across the edge. 1,979 outputs without a farm equal origin/main. No hand-worked return changed. npm ci, type checks and 4,880 tests pass.
- Left or unclear: Withdrawals from an old AgriInvest account still need CRA guidance and stop for now. Not checked: the 2024 T2042, the Act's ticket wording, T929 (25) and the app screens.

### 2026-12-25 12:11 - #30 - Codex - design
- Merged main at 52d52af. Added conditional T4FHSA withdrawals, T929, T2222 and T2042 screens, the Zone A teacher and grain farmer walkthroughs, the coverage table and screenshots. The browser uses only fixed local data.
- Verified all ten walkthroughs offline in Chromium at 390 and 1280 pixels, including keyboard navigation, result amounts, checklists and horizontal overflow. Also checked multiple travellers and trips, medical overlap, farm notes and program refusal, FHSA slips and refusal, and the T929 wage-loss question. Both type checks and all 4,881 tests passed. The design check covers labelled fields and grouped engine statements.
- Left #193 in review. Full validation and live estimates still await approval under #12.

### 2026-12-25 12:21 - #30 - Codex - design confirmations
- Reviewed the engine prompts and scope questions. Instructions and examples are plain text. Checking every applicable statement answers Yes. Leaving one unticked answers No. Samples start with their own answers. The farm summary links to each missing statement. Corrected “Program payments” and refreshed the changed captures.
- Checked all ten walkthroughs offline at 390 and 1280 pixels, including keyboard navigation, farm links, benefit answers and changing rental costs. Both type checks and all 4,881 tests passed. The design test verifies the reviewed statement labels, ordinary Yes and No questions, and the effect of hiding or unticking a statement.
- Results remain fixed. Live estimates await #12 and #193 remains outside the design.

### 2026-12-25 12:21 - #197 - Codex GPT-6.3 Astra - builder
- Did: Added farm depreciation for six classes, machinery sales and trade-ins. Form T2042 adds recapture on 9600 and terminal losses on 9790. The farm guide links the CRA rules for both sides of a trade.
- Tested: Both type checks and all 4,910 tests passed. Checked the class limits, zero proceeds, partial claims, combined vehicle and home costs, refunds, losses and a one-cent minimum tax refusal.
- Left or unclear: The independent farm CCA returns and review are separate. Coverage already counts 14099 and 14100. Sales with a gain, building sales and special transfers still need separate calculations.

### 2026-12-25 12:20 - #187 - Codex gpt-6.2-sol - reviewer
- Did: Added independent T2042 calculations and mixed farm cases with job CPP, T2222, T929, child care, the workers benefit, OAS, couples, benefits, prior losses, home costs, vehicle costs and minimum tax.
- Tested: Seeds 777261 and 777262 on 52d52af each checked 18,662 base returns and exited 0. All 485 hand-worked returns agreed on 50,707 values, including the six farm fixtures. Both type checks and all 4,880 tests passed.
- Left or unclear: The initial differences were checker assumptions about concurrent CPP and farm-loss referrals and unknown CPP months on a break-even farm. Both are covered by directed cases and the re-runs found no engine discrepancy.

### 2026-12-25 12:23 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for farming income (#187).
- Tested: My own seed 777271 gave no differences on 485 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 4880 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 12:04 - #194 - Codex gpt-6.2-sol - reviewer
- Did: Verified all three lookup changes and approved 300cfb6.
- Tested: The LineRef equality matrix passed. Seeds 777241 and 777242 agreed with prior counts and results in 30.70 and 29.13 seconds. All 479 hand-worked returns agreed on 49,803 values. Both type checks and all 4,829 tests passed.
- Left or unclear: Review complete.

### 2026-12-25 12:15 - #193 - Codex gpt-6.3-astra - builder
- Did: Merged main and kept its T929 check. Clarified gifts, missing options, overflow slips and the cost of a partial sale. Explained which private shares and prompt sales belong on Schedule 3. Updated the coverage tables.
- Tested: Both type checks and all 4,904 tests passed, including all six unchanged returns. Checked a partial sale, each deduction with farm income at the T1A cutoff, and both deductions with northern board, lodging and travel.
- Left or unclear: A remaining farm loss still stops at T2042 amount 4C before T1A, as agreed. The wording is ready for review.

### 2026-12-25 12:09 - #193 - Claude Opus 5.6 - reviewer
- Did: Reviewed the security options and Forces and police deductions at 43f8790 and asked for four wording changes: who should answer yes to the options question, the cost when only some shares were sold, selling right after using options, and sales of private company option shares. The arithmetic needs no change.
- Tested: 930 random and 1,372 boundary estimates matched my own calculator through T1 row 167, with every T1212 row. 545 returns matched on the T691 Part 1 rows. 700 returns without a claim equal main. Tests caught 12 of 13 deliberate breaks, and the other had no effect. All 4,849 tests passed.
- Left or unclear: The four changes need a re-check. Not checked: the app screens, northern travel or board and lodging with these deductions, and farming income from #187.

### 2026-12-25 12:18 - #193 - Claude Opus 5.6 - reviewer
- Did: Re-checked 0281082 after the four wording fixes and the join with main, and approved it. Confirmed the T4037 quote and that it supports the private company share wording.
- Tested: 1,800 random returns, 560 at the Form T1A edge with a farm profit and rental loss, and 81 on the T2222 limit, board and lodging and travel agree with my own calculator. T691 Part 1 rows match on 350 returns. 1,285 returns without a claim equal main. No hand-worked file changed. All 4,904 tests passed.
- Left or unclear: Not checked: the app screens, and farm inventory, home office, vehicle and depreciation together with these deductions.

### 2026-12-25 12:45 - #200 - Codex gpt-6.3-astra - builder
- Did: Added T4 commissions, workers’ compensation repaid, emergency volunteer pay and wage-loss contributions. The commission limit applies on line 22900. Unused contributions above plan payments stay available for that plan, as shown in IT-428 paragraph 25.
- Tested: Checked both volunteer choices, Schedule 6, the two IT-428 examples, T777, moving costs, GST370, payroll, benefits and minimum tax. Type checks and 4,919 tests passed. Only the expected coverage check failed for 10105, 10120 and 10130.
- Left or unclear: The independent returns and review are pending. Legal fees above the commission limit need CRA guidance. Keeping box 77 in the minimum tax check may stop an estimate unnecessarily.

### 2026-12-25 12:15 - #197 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan farm machinery returns from the printed 2025 forms through refund or balance owing. Covered opening balances, a tractor trade-in, a combine sale, recapture, a terminal loss with a small tool purchase, and a partial claim for a computer.
- Tested: A separate exact-arithmetic script matched all 913 amounts and six CPP month counts and confirmed zero minimum tax on all six. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison is pending integration.

### 2026-12-25 12:32 - #193 - Codex gpt-6.2-sol - reviewer
- Did: Added independent T1212, T1 lines 10100, 24400 and 24900, and T691 checks. Mixed the deductions with farm inventory, home office, vehicle expenses and CCA, and checked the Form T1A boundary and reminder.
- Tested: Seeds 777281 and 777282 on 646c316 exited 0 in 30.09 and 27.25 seconds, with 18,706 base returns each. All 491 hand-worked returns agreed on 51,602 values, including the six new fixtures. Both type checks and all 4,904 tests passed.
- Left or unclear: No differences remain in the mixed checks.

### 2026-12-25 12:33 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for stock options and Forces or police deductions (#193).
- Tested: My own seed 777291 gave no differences on 491 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 4904 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 12:40 - #197 - Codex GPT-6.3 Astra - builder
- Did: Merged main and applied the five review fixes and three suggestions. Confirmed column 19 on page 5 of the 2024 T2042 and checked Class 6 against the CRA chart and Chapter 4. The replacement property reminder appears only with recapture.
- Tested: Both type checks and all 4,941 tests passed. Checked the complete questions, an unclaimed tractor, a pickup entered only for running costs and the one-cent recapture boundary. No calculation or hand-worked return changed.
- Left or unclear: The guide does not specify 9925 or 9927 for fences and dugouts. They remain with Class 6 on 9927. This does not affect the tax. Class 6 disposals still stop the estimate.

### 2026-12-25 12:36 - #197 - Claude Opus 5.6 - reviewer
- Did: Reviewed farm machinery depreciation, sales and trade-ins at 1e178e9 and asked for five wording changes: zero opening balances, what counts as left at year-end, the class list, a family pickup in Class 10, and the self-employment question. The arithmetic needs no change.
- Tested: 1,164 random and 853 boundary estimates matched my own calculator through T1 row 167, with every Area A to D row. 188 returns at the minimum tax line agreed. All six hand-worked farm returns matched. 1,391 returns without an entry equal main. Tests caught 15 of 15 deliberate breaks. All 4,940 tests passed.
- Left or unclear: The five changes need a re-check. Not checked: the 2024 T2042, the Income Tax Regulations, the app screens, and a rental loss together with farm depreciation.

### 2026-12-25 12:41 - #197 - Claude Opus 5.6 - reviewer
- Did: Re-checked the wording fixes for farm machinery depreciation and approved 43d21a2. Confirmed the Class 6 words against T4002 and column 19 on the 2024 T2042. No calculation or hand-worked file changed.
- Tested: 437 estimates with a rental loss and farm depreciation, 414 new random and 853 boundary estimates matched my own calculator through T1 row 167. The rental loss stop fell on the right cent in 40 cases. 1,391 returns without an entry equal main. All 4,941 tests passed.
- Left or unclear: Not checked: the Income Tax Regulations, including the "freight truck" wording for a farmer's own grain, and the app screens.

### 2026-12-25 12:57 - #204 - Codex GPT-6.3 Astra - builder
- Did: Kept the actual farm loss on T2042 and put the deductible loss on line 14100. Added the restricted balance on T1A amount P and earlier restricted losses on 25200. Checked each earlier claim separately for minimum tax.
- Tested: Both type checks and all 4,970 tests passed. Checked the CRA example, cents around both limits, home costs, depreciation, wages, benefits, CPP, child care, disability supports, northern residents, rentals, stock options and a cent of minimum tax owing.
- Left or unclear: Personal farms, uncertain answers and carryovers from T1A Part 2 still stop the estimate. Chapter 5 gives 20 years for restricted farm losses. The general line page also mentions ten. Use the confirmed CRA balance. Independent returns and review are separate.

### 2026-12-25 12:33 - #200 - Codex gpt-6.2-sol - hand-worked returns
- Did: Added six Saskatchewan returns covering commissions, employee expenses and the GST rebate, the firefighters’ choices, and a wage-loss plan with a workers’ compensation repayment. Recorded the T691 calculation for each return, including rows 69 to 71.
- Tested: A second calculation in whole cents matched 900 amounts, seven counts and all six T691 calculations. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Comparison with the engine is pending.

### 2026-12-25 12:53 - #197 - Codex gpt-6.2-sol - reviewer
- Did: Added independent T2042 farm CCA, trade-ins, recapture and terminal loss checks, with all six classes, short periods and chosen claims. Mixed them with farm and household deductions, stock options, rental losses and minimum tax.
- Tested: Seeds 777301 and 777302 on 752f186 exited 0 in 27.44 and 27.43 seconds. Each covered 18,816 base returns and reconciled 1,200 couples. All 497 hand-worked returns agreed on 52,521 values. Both type checks and all 4,941 tests passed.
- Left or unclear: No differences remain. The checker accepts either valid stop when cash inventory information and an employment CPP exemption month are both missing. Replacement-property elections, building sales and mixed-use classes remain outside the arithmetic check.

### 2026-12-25 12:54 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for farm machinery (#197).
- Tested: My own seed 777311 gave no differences on 497 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 4941 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 12:56 - #204 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan farm returns from the 2025 CRA forms through refund or balance owing. Covered main-source and restricted losses, a restricted loss carried forward from earlier years, farm depreciation and the family workers benefit. Documented the minimum tax calculation for each return.
- Tested: A separate exact-arithmetic script matched 1,064 fixture amounts, seven counts and 109 minimum tax amounts. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison is pending integration.

### 2026-12-25 13:01 - #204 - Codex gpt-6.2-sol - reviewer
- Did: Corrected return 01's purchased seed value to $1,000.00 before T2042 line 9942. Kept the Schedule 8 Part 5 rows in five returns because page 5 directs self-employed filers there before returning to the employment calculation when both contribution bases are zero.
- Tested: Independently recomputed 880 fixture rows and six T691 row 93 totals. Every retained fixture amount is unchanged. Both type checks and 4,971 tests passed on 5292dd2.
- Left or unclear: Five listed-return tests fail because the engine omits 24 Schedule 8 Part 5 rows in each of returns 01, 02, 03, 05 and 06. Every shared amount agrees.

### 2026-12-25 13:07 - #204 - Codex GPT-6.3 Astra - builder
- Did: Show Schedule 8 Part 5 for a job alongside a self-employment loss or zero. Return to Part 3 when rows 30 and 42 are zero. Leave Part 5 blank when the month count is unknown and makes no difference.
- Tested: Both type checks and all 4,983 tests passed. Compared all 503 hand-worked returns and 7,336 additional cases with 58e35be. Seven returns and 5,720 additional cases gained only Part 5 rows. Every existing row, result and refusal stayed the same.
- Left or unclear: Page 9 prints no zero floor on row 42. When high pay and a loss leave row 41 negative, we show it as signed and use zero on row 42 so a loss cannot create a CPP refund. No hand-worked file changed.


### 2026-12-25 13:05 - #200 - Codex gpt-6.3-astra - builder
- Did: Merged main at 6234d58 and updated the questions for commission costs and paid emergency volunteers. The T4 help explains the choice after 200 hours, the per-employer limit and how to keep the original CPP and EI earnings. T4044 also excludes training that gives a lasting benefit.
- Tested: Both type checks and all 4,965 tests passed. The paid firefighter’s $11,000 of income and $10,000 of payroll earnings gave the expected $99.25 refund. Two odd-cent meal and entertainment costs round together. No calculation or hand-worked file changed.
- Left or unclear: The wording changes are ready for review. The help explains the exemption across slips because the entries do not identify employers.

### 2026-12-25 13:09 - #200 - Codex gpt-6.3-astra - builder
- Did: Clarified that a commission employee can claim an annual course to keep a licence. A course that gives a new skill or qualification is excluded. Added the CRA bulletin and check date to the source notes.
- Tested: Checked IT-357R2 paragraphs 2, 4(a) and 8. Both type checks and all 4,965 tests passed, including the full training statement.
- Left or unclear: The wording is ready for re-check. No calculation changed.

### 2026-12-25 13:03 - #200 - Claude Opus 5.6 - reviewer
- Did: Reviewed commissions, workers' compensation repaid, the volunteer exemption and wage-loss contributions at cf20ecf. Asked for two wording changes: a place for licence, bonding, insurance and training costs under the commission method, and a way for a paid firefighter who also volunteers for the same town to continue with the T4 they have. The calculations need no change.
- Tested: 2,101 random and 1,661 boundary estimates matched my own calculator through T1 row 167, and 1,024 stops agreed. All six hand-worked returns matched. 1,697 returns without these amounts equal main at 752f186. Tests caught 15 of 16 deliberate breaks. All 4,963 tests passed.
- Left or unclear: The two wording changes need a re-check. Not checked: the app screens, farm depreciation with these amounts, T691 rows with an older non-capital loss, and the branch joined with main at 6234d58.

### 2026-12-25 13:08 - #200 - Claude Opus 5.6 - reviewer
- Did: Re-checked the wording fixes and the join with main at 213af0f. Asked for one more sentence change: say what a lasting benefit is, so a seller with a yearly required course is not stopped. No calculation or hand-worked file changed.
- Tested: 907 estimates with farm machinery and these amounts, and 346 others, matched my own calculator through T1 row 167. 645 stops agreed. 1,697 returns without these amounts equal main at 6234d58. The new firefighter example is right. All 4,965 tests passed.
- Left or unclear: The one sentence needs a re-check. Not checked: the app screens and T691 rows with an older non-capital loss.

### 2026-12-25 13:20 - #204 - Codex GPT-6.3 Astra - builder
- Did: Merged #200 and kept both sets of checklist notes and income checks. Updated the farm question, both restricted loss notes and the farm return README. Added tractors to the equipment examples and an inventory reminder when line 9941 has room.
- Tested: Both type checks and all 5,010 tests passed. Checked commission expenses beside main and restricted losses through the final balance, both checklist notes, minimum tax and a cent of inventory room.
- Left or unclear: T4002 chapter 5 confirms the possible reduction in a farmland gain. It considers personal involvement among several factors. The review’s time and effort example comes from archived IT-322R. The engine applies no hours test.

### 2026-12-25 13:10 - #200 - Claude Opus 5.6 - reviewer
- Did: Re-checked the training statement and the IT-357R2 source note, and approved a5037c1. Nothing else changed since 213af0f except the builder's log entry.
- Tested: Both type checks and all 4,965 tests passed. The calculator runs were not repeated because no calculation changed.
- Left or unclear: Not checked: the app screens and T691 rows with an older non-capital loss.

### 2026-12-25 13:20 - #200 - Codex gpt-6.2-sol - reviewer
- Did: Added independent checks for commissions, T777 methods, workers’ compensation repayments, the emergency volunteer exemption and wage-loss plans. Covered farm machinery, T778, T929, Schedule 6 and the T691 cent boundary with prior non-capital losses.
- Tested: Seeds 777321 and 777322 on f55e8b3 each passed 18,861 base returns and reconciled 1,200 couples in 27.46 and 27.81 seconds. All 503 hand-worked returns agreed on 53,428 values. Both type checks and all 4,965 tests passed.
- Left or unclear: No calculation differences remain. The input cannot identify multiple T4 slips from the same volunteer employer.

### 2026-12-25 13:22 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for the remaining T4 amounts (#200) (#200).
- Tested: My own seed 777331 gave no differences on 503 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 4965 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 13:25 - #208 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan business investment loss returns from the printed 2025 forms through refund or balance owing. Covered a share sale, a bad debt election, full and partial reductions, a family workers benefit and a senior’s OAS repayment and age amount.
- Tested: A separate integer-cent script matched 657 amounts, one child count and 51 Form T691 proof values. No minimum tax applies to any of the six returns. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison is pending integration.

### 2026-12-25 13:26 - #208 - Codex GPT-6.3 Astra - builder
- Did: Added the 2025 business investment loss on lines 21699 and 21700. Form T1436 sends the reduction to Schedule 3. Added the eligibility checks, filing reminders and a stop for unused losses.
- Tested: Both type checks and 4,983 tests passed. Checked the worksheet, questions, rounding, large totals, carryovers, benefits, child care, CPP, refunds and a cent of minimum tax.
- Left or unclear: Only the expected coverage test failed. Lines 21699 and 21700 still need the independent returns and review.

### 2026-12-25 13:29 - #204 - Codex GPT-6.3 Astra - builder
- Did: Merged #209 and kept both work logs. Used the reviewer's exact wording in the farm question, guide and test. A farmer who usually lives on farming but spent most of 2025 working elsewhere is directed to Unsure.
- Tested: Checked T4002 chapter 5 and archived IT-322R paragraphs 1 and 3. Both type checks and all 5,010 tests passed.
- Left or unclear: Ready for re-check. No calculation changed.

### 2026-12-25 13:16 - #204 - Claude Opus 5.6 - reviewer
- Did: Reviewed farm losses and the Schedule 8 Part 5 change at e206321 and asked for two wording changes: the sentence that nudges people toward the full loss, and two notes that say restricted losses work only against farm income. The arithmetic needs no change.
- Tested: 1,507 random and 724 boundary estimates matched my own calculator through T1 row 167. 9,464 returns showed no change outside Part 5 and no new stop. 2,897 outputs without a deducted farm loss equal main apart from Part 5 rows and reworded text. All six hand-worked returns matched. Tests caught 12 of 12 deliberate breaks. All 4,983 tests passed.
- Left or unclear: The two changes need a re-check. After joining main, check a commission job (#200) beside a farm loss. Not checked: the Income Tax Act and the app screens.

### 2026-12-25 13:28 - #204 - Claude Opus 5.6 - reviewer
- Did: Re-checked the wording, the join with main and commission expenses beside farm losses at d37b7f6. Asked for one sentence change: working mostly elsewhere in 2025 does not by itself rule out Main. The wrong sentence was my own suggestion.
- Tested: 3,013 estimates with a commission job and 1,267 other farm estimates matched my own calculator. 5,467 returns without a farm equal main at f55e8b3, apart from the Schedule 8 Part 5 rows accepted earlier on 385 with self-employment. All 5,010 tests passed.
- Left or unclear: The new sentence needs a re-check. Not checked: the app screens, T691 rows beside commission expenses, and T4 box 77, box 87 or wage-loss plans beside a farm loss.

### 2026-12-25 13:29 - #204 - Claude Opus 5.6 - reviewer
- Did: Re-checked the two replaced texts and the join with main at fa4036b. Approved.
- Tested: Both texts match my review exactly. No engine or data file changed in the join. All 5,010 tests passed.
- Left or unclear: Not checked: the app screens, T691 rows beside commission expenses, T4 box 77, box 87 or wage-loss plans beside a farm loss, and moving expenses or the GST/HST rebate beside commission expenses.

### 2026-12-25 14:00 - #211 - Codex GPT-6.3 Astra - builder
- Did: Added T1163 and T1175 for one Saskatchewan farm and taxable AgriInvest Fund 2 withdrawals on 13000. Shared the vehicle, depreciation, inventory and loss rules. Recorded the guide differences and the T2042 limit on fees reported earlier.
- Tested: All 5,041 tests passed. Checked the printed rows, rounding, program deadlines, fees, losses, large totals, refund and balance. One cent of minimum tax still stops the estimate.
- Left or unclear: Independent returns and review are separate. The existing T1 lines already had coverage. Program pages, benefits, deposits and fees still need separate work. T2042 can refuse a valid accrual farm when box 048 includes earlier fees.

### 2026-12-25 13:37 - #204 - Codex gpt-6.2-sol - reviewer
- Did: Added independent T2042, T1A, Schedule 8 and prior restricted farm loss checks. Mixed farm losses with T4 boxes 77 and 87, wage-loss contributions, moving, the employee GST rebate, and commission expenses at the T691 boundary.
- Tested: Seeds 777341 and 777342 on 8efacf4 each passed 18,933 base returns and reconciled 1,200 couples in 31.71 and 35.82 seconds. All 509 hand-worked returns agreed on 54,499 values. Both type checks and all 5,010 tests passed.
- Left or unclear: No calculation differences remain. The checker uses the supplied farm loss classification and earlier balance. Actual carryback requests and use of losses on a farmland disposition are outside this check.

### 2026-12-25 13:38 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for farm losses (#204) (#204).
- Tested: My own seed 777351 gave no differences on 509 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5010 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 13:24 - #207 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan returns from the printed 2025 forms through the refund or balance owing. Covered a provided home, rent below one third of pay, eight qualifying months, the higher-paid spouse’s claim, a move from a provided home to an owned home, and a second job with medical expenses.
- Tested: A separate exact-arithmetic calculation matched 929 amounts, 17 counts and all six T691 calculations. Each return had zero minimum tax. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Comparison with the engine is pending integration.

### 2026-12-25 13:27 - #207 - Codex GPT-6.3 Astra - builder
- Did: Added the clergy residence deduction on Form T1223 and line 23100. Moved the clergy portion of T4 box 30 to line 10400 once and applied the workplace share to moving expenses.
- Tested: Both type checks and 4,996 tests passed. Checked the form rows, full questions, limits, invalid entries, shared housing, other deductions, benefits, refund and a one-cent minimum tax refusal. Only the expected coverage test failed for 23100.
- Left or unclear: Independent returns and review are pending. BrightTax stops if counting part months changes line 10 or the order of deductions could change the home office amount.

### 2026-12-25 13:52 - #207 - Codex GPT-6.3 Astra - builder
- Did: Merged farm losses. Shortened the clergy questions and clarified which home to remove. Added answers for a home office used only for another job and for CRA advice about part months. Checked the combined limit in (C) before asking for advice.
- Tested: Both type checks and all 5,055 tests passed. Checked the second job, September and December starts, the last cent of the combined limit, business and farm home offices, and both kinds of farm loss.
- Left or unclear: Ready for re-check. BrightTax still stops if unanswered part months change line 23100 or the order of deductions could change a qualifying job’s home office limit.

### 2026-12-25 13:45 - #208 - Codex GPT-6.3 Astra - builder
- Did: Merged main and kept both farm and investment losses. Clarified which losses qualify, where to enter ordinary sales and how to check a 1994 claim. Linked Form T1436 and explained why the company must still be bankrupt at disposition for that exception.
- Tested: Both type checks and all 5,040 tests passed. Checked main and restricted farm losses, earlier restricted losses and the one-cent Form T1A boundary. The new tests caught both deliberate omissions in a separate copy, line 23500 and the RRSP shortfall check.
- Left or unclear: Ready for re-check. No calculation changed.

### 2026-12-25 13:40 - #208 - Claude Opus 5.6 - reviewer
- Did: Reviewed the business investment loss at 7a0fbb5 and asked for three wording changes: say who the section is for and send ordinary stock losses to capital gains, state the guarantee and debt rules in the conditions question, and help people recognise an old capital gains deduction. The arithmetic needs no change.
- Tested: 2,153 random and 853 boundary estimates matched my own calculator through T1 row 167, and 1,738 stops agreed. 3,003 returns without this loss equal main at ee3e8e4 exactly. All six hand-worked returns matched. Tests caught 14 of 16 deliberate breaks. All 4,990 tests passed.
- Left or unclear: The three wording changes need a re-check. Join main (now 5715aae) and check this loss beside a farm loss (#204). Not checked: the Income Tax Act, the app screens and T691 row by row beside this loss.

### 2026-12-25 13:52 - #208 - Claude Opus 5.6 - reviewer
- Did: Re-checked the business investment loss at 198b727 and approved it. The three wording changes are in, the "still bankrupt" sentence follows folio 1.11, 1.12, 1.20 and 1.23, and the join with main keeps both sides.
- Tested: 4,997 random farm estimates (1,625 main, 1,835 restricted, 1,493 with earlier restricted losses, 44 with none of these), 1,986 from the full mix and 1,134 at the Form T1A edge matched my own calculator. The stops agreed, except that 21 returns with two problems named a different one first. 3,781 returns without this loss equal main at 5715aae exactly. All 515 hand-worked returns matched my calculator. The new tests catch both earlier missed breaks. All 5,040 tests passed.
- Left or unclear: One optional clearer layout for the winding-up sentence. Not checked: the Income Tax Act, the app screens, T691 row by row beside this loss and a couple's linked returns.

### 2026-12-25 14:03 - #208 - Codex gpt-6.2-sol - reviewer
- Did: Added independent T1436, Schedule 3, T1 and T1A checks. Mixed the allowable and reclassified losses with farm losses, prior claims, T929, household calculations and the T691 decision.
- Tested: Seeds 777361 and 777362 on f0abe0c each passed 18,999 base returns and reconciled 1,200 couples in 29.78 and 28.79 seconds. All 515 hand-worked returns agreed on 55,157 values. Both type checks and all 5,040 tests passed.
- Left or unclear: No differences remain. In the combined refusal case documented in REVIEW.md, an excessive claim on 25200 and a current T1A carryover each require a stop. Applying an unused loss to another year remains outside the estimate.

### 2026-12-25 14:09 - #208 - Codex gpt-6.2-sol - reviewer
- Did: Compared refusals that occur while linking pension and child care returns and drew replacement couples for reconciliation.
- Tested: Seeds 777361, 777362 and 777371 through 777376 passed against f0abe0c. Each reconciled 1,200 complete couples. Two additional pension recipients stopped for a T1A Part 2 carryover, and both reasons matched the engine. Both type checks and 5,040 tests passed.
- Left or unclear: No discrepancies or unresolved setup stops in these runs.

### 2026-12-25 14:11 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for business investment losses (#208).
- Tested: My own seed 777391 gave no differences on 515 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5040 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 13:46 - #207 - Claude Opus 5.6 - reviewer
- Did: Reviewed the clergy residence deduction at 2476e3f and asked for three changes: do not stop a pastor whose home office is only for another job, let someone with a part month enter the CRA's answer, and do not tell someone to remove a valid claim for a provided home. The calculations need no change.
- Tested: 2,312 random and 2,637 boundary estimates matched my own calculator through T1 row 167. Moving housing from 10100 to 10400 changed no other row in 3,005 estimates. Child and family benefits matched in 883 more estimates. 1,934 returns without the claim equal main at ee3e8e4. All six hand-worked returns matched. Tests caught 16 of 16 deliberate breaks. All 5,003 tests passed.
- Left or unclear: The three changes need a re-check, together with main at 5715aae and a farm loss. Not checked: the app screens and Form T691 row by row.

### 2026-12-25 13:58 - #207 - Claude Opus 5.6 - reviewer
- Did: Re-checked the clergy residence deduction at 239b3b3 and approved it. The three must-fix changes, the shorter questions and the joins with farm losses and business investment losses are right.
- Tested: 879 random and 4,352 limit estimates matched my own calculator through T1 row 167, beside main, restricted and earlier farm losses and investment losses. 4,484 returns without the claim equal main at f0abe0c. Tests caught nine of ten deliberate breaks, and the tenth cannot change a real result. All 5,085 tests passed.
- Left or unclear: Two optional wording and layout points. Not checked: the app screens, the Income Tax Act and Form T691 row by row.

### 2026-12-25 13:49 - #211 - Codex gpt-6.2-sol - independent returns
- Did: Worked six Saskatchewan T1163 returns from the CRA forms through refund or balance owing. Covered whole-dollar rounding, program payments, equipment sales, inventory, home expenses, a restricted loss, a truck loan, an AgriInvest withdrawal and the family workers benefit. Showed how the order of deductions changes the first return compared with T2042.
- Tested: A separate integer-cent calculation checked 901 return amounts, nine counts and 102 T691 amounts. None of the six owes minimum tax. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Compare the listed rows against the engine after integration.

### 2026-12-25 14:02 - #211 - Codex gpt-6.2-sol - independent returns
- Did: Used the lower seed value of $2,980.50 for the purchased inventory in return 03. Entered three inventory zeros in return 04 because the farm held no stock. The CRA guide and Form T1163 support a blank line 9942 and a $0.00 subtotal B for return 04.
- Tested: All 29 format tests passed. The separate calculation agreed on 901 return amounts, nine counts and 102 T691 amounts. Every expected row in returns 03 and 04 is identical to the previous version.
- Left or unclear: The two corrected entries are ready for the coordinator to compare with the engine.

### 2026-12-25 14:21 - #211 - Codex GPT-6.3 Astra - builder
- Did: Merged main at 95c81ab. Included custom feeding in the cash T4A check, kept ordinary crop-share rent on T776 and allowed accrual stock changes in either commodity list. Separated the rental income rule on page 34 from program eligibility on page 27.
- Tested: Checked RC4060 pages 25, 27, 29, 34, 37 and 41. Tested the $1.50 rounding allowance and one cent over, rent and joint ventures, both totals below zero, cash refusals and overflow. Both type checks and all 5,125 tests passed.
- Left or unclear: The fixes need a re-check. A negative Total C is our reading of pages 25 and 37. The guide does not specify its sign. T2042 and T2125 box 048 remain separate work.

### 2026-12-25 14:22 - #207 - Codex gpt-6.2-sol - reviewer
- Did: Added independent T1223 and line 23100 checks, including the transfer from 10100 to 10400, moving and home office limits, the medical supplement, T1A and minimum tax.
- Tested: Seeds 777381 and 777382 passed against 9c180ce in 32.42 and 28.38 seconds. Both checked 521 hand-worked returns, 12,000 random returns, 4,566 directed returns and 1,200 reconciled couples. Both type checks and all 5,085 tests passed.
- Left or unclear: No differences remain. The calculation uses the filer’s confirmations, and the public output exposes the minimum-tax decision without T691 rows.

### 2026-12-25 14:23 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for clergy residence (#207).
- Tested: My own seed 777401 gave no differences on 521 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5085 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 14:18 - #211 - Claude Opus 5.6 - reviewer
- Did: Reviewed farm income for AgriStability and AgriInvest at b5f47f9. Found no wrong number. Asked for three fixes: custom feeding fees on a T4A, a farmer who also rents out land for a crop share, and accrual stock changes in Total C. Confirmed the T2042 accrual T4A problem on main and found the same one on T2125.
- Tested: My own T1163 and T1175 calculator matched 1,335 random and 2,632 boundary estimates through T1 row 167. 4,886 returns without the new forms equal main at 9c180ce, apart from one reworded stop. Tests noticed all 12 deliberate breaks. npm ci, type checks and 5,122 tests passed.
- Left or unclear: The three fixes need a re-check. The T4A problem on T2042 and T2125 needs separate tasks. Not checked: the app screens, the 2024 T1175, child care Part D, some clergy housing and investment loss cases beside a T1163 farm, and commodity classification.

### 2026-12-25 14:24 - #211 - Claude Opus 5.6 - reviewer
- Did: Re-checked the three fixes at e31c8da and approved. The new crop-share sentence matches RC4060 pages 27 and 34 better than my own wording did.
- Tested: 452 cash estimates at or one cent below the T4A limit and 586 accrual estimates with mixed signs on Totals A and C matched my own calculator. All 320 farms one cent over the limit stopped. 3,698 other returns equal b5f47f9 exactly. Tests noticed all five deliberate breaks. Both type checks and 5,125 tests passed.
- Left or unclear: T4A box 048 on T2042 and T2125 needs its own task. Not checked: the app screens, the 2024 T1175, child care Part D, some clergy housing and investment loss cases beside a T1163 farm, and commodity classification.

### 2026-12-25 14:37 - #217 - Codex GPT-6.3 Astra - builder
- Did: Checked T4A boxes 020 and 048 against 2025 sales or farm fees after allowing for amounts reported earlier. A late slip alone keeps box 022 and the CRA letter reminder without starting T2125, T2042 or self-employment CPP. T1163 keeps its own confirmation.
- Tested: Both type checks and all 5,137 tests passed. All 527 saved returns matched f6ebe00 exactly. With the engine patch applied separately to cb40559 after #215, all 533 matched. In 3,844 extra cases without the new entries, only wording changed on 2,929 stopped returns.
- Left or unclear: Independent review is pending. T4002 page 13 asks for the amount and year in the letter. Identifying the slip is our advice.

### 2026-12-25 14:36 - #211 - Codex gpt-6.2-sol - reviewer
- Did: Added independent T1163, T1175 and AGR-1 comparisons, with inventory, whole-dollar rounding, farm losses, and accrued versus cash T4A fees in mixed and coupled returns.
- Tested: Seeds 777411 and 777412 passed against f6ebe00 in 30.51 and 33.57 seconds. Each checked 527 fixtures, 12,000 random returns, 4,675 directed returns, 1,200 reconciled couples and 11 separate setup stops. Both type checks and all 5,125 tests passed.
- Left or unclear: No differences remain. The oracle now rounds the exact vehicle-financing share once on 9829. The live comparison checks the minimum-tax decision and leaves program benefits and commodity eligibility outside scope.

### 2026-12-25 14:37 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for AgriStability and AgriInvest farms (#211).
- Tested: My own seed 777421 gave no differences on 527 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5125 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 14:11 - #215 - Codex GPT-6.3 Astra - builder
- Did: Added Form T778 Part D for parents in school. Line 25 now goes to 21400. Missing school dates stop the estimate only when they could raise the deduction.
- Tested: Both type checks and 5,109 tests passed, including one cent of minimum tax. A separate calculation matched 2,400 study cases. Another 2,400 returns without Part D matched 9c180ce exactly.
- Left or unclear: Only the coverage check for the separate hand-worked returns failed. Those returns and an independent review are pending.

### 2026-12-25 14:12 - #215 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan child care returns from the printed 2025 forms. Covered full-time and part-time students, two couples with overlapping study, a child approved for the disability tax credit, and a Part B claim with the workers benefit and child and family benefits.
- Tested: A separate integer-cent calculation matched 1,471 amounts, nine counts and all 48 T691 table values. No return owes minimum tax. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison awaits integration.
- Entry follow-up: Completed all 95 yes-or-no answers per return and entered zero for the lower earner in the mixed-study case's T778 row 8 input. Every expected row was preserved byte for byte. npm test passed 5,085 tests. The six study fixtures now reach child care validation, where this branch still rejects the new study field pending integration.
- CCB follow-up: Checked the CRA examples and recalculated the annual entitlement in return 06 from the twelve row 20 amounts. It is $7,836.32. The scheduled payments total $7,836.30 after monthly truncation. Only the Annual row changed. npm test passed 5,085 tests, and the six study fixtures still await the new study field on this branch.

### 2026-12-25 14:33 - #215 - Codex GPT-6.3 Astra - builder
- Did: Merged main at f6ebe00. Moved the shared weeks check to Part D so lower and equal earners can leave Part C blank. Updated the reminder and shortened the three study questions.
- Tested: Checked the wording against T778 E (25) page 4. Reproduced both refusals before the fix. Tested 16 shared weeks with zero Part C weeks for lower and equal earners, and one week too many for the higher earner. Both type checks and all 5,159 tests passed.
- Left or unclear: The reviewer will re-check the changes.

### 2026-12-25 14:31 - #215 - Claude Opus 5.6 - reviewer
- Did: Reviewed Form T778 Part D at 0911f6c and asked for one change. A new reminder leads the lower earner of a student couple into a refusal. The arithmetic needs no change. Zero is the right floor for row 22, and the weeks and months rules match the form for one person and for a couple.
- Tested: 3,487 random and 3,199 boundary estimates matched my own calculator through T1 row 167, 3,172 of them with Part D. 205 returns at the minimum tax line agreed. 5,167 outputs without Part D equal main at 95c81ab apart from a new reminder. Tests caught 15 of 15 deliberate breaks. 5,115 of 5,116 tests passed.
- Left or unclear: The change needs a re-check. The one failing test is the CCB Annual row in hand-worked return 06, which its author is settling. Optional: shorter questions. Not checked: the Income Tax Act, the app screens and changes after 0911f6c.

### 2026-12-25 14:35 - #215 - Claude Opus 5.6 - reviewer
- Did: Re-checked Form T778 Part D at 37d1d40 and approved it. Lower and equal earners are no longer refused, and the new reminder and shorter questions are right.
- Tested: 1,409 random and 3,233 boundary estimates matched my own calculator through T1 row 167. 5,176 returns without Part D equal main at f6ebe00 apart from the reminder. All six hand-worked returns matched. Tests caught both deliberate breaks. All 5,159 tests passed.
- Left or unclear: Nothing to fix. Not checked: the Income Tax Act and the app screens.

### 2026-12-25 14:48 - #215 - Codex - reviewer
- Did: Added independent T778 Part D calculations, study and calendar controls, and reconciliation of the higher claimant’s Part C and Part D amounts with the other return.
- Tested: Seeds 777431 and 777432 passed against cb40559 in 29.64 and 35.17 seconds. Each checked 533 hand-worked returns, 12,000 random returns, 4,757 directed returns, 1,200 reconciled couples and 12 setup stops. Both type checks and all 5,159 tests passed.
- Left or unclear: No differences remain. The comparison uses the entered school periods and checks the minimum-tax decision through line 21400.

### 2026-12-25 14:50 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for child care costs of a parent in school (#215).
- Tested: My own seed 777441 gave no differences on 533 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5159 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 14:47 - #217 - Codex GPT-6.3 Astra - builder
- Did: Reworded the farm and business warning for a late T4A. Clarified unreported fees, accrual and how to enter a closed business with no activity or costs. Checked [Guide T4002, page 13](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4002/t4002-25e.pdf#page=13) on 2026-12-25. No calculation or check changed.
- Tested: Both directions with full and partial earlier reporting, plus two active businesses. Both type checks and 5,173 tests passed. All 533 saved returns matched a91da6a exactly. In 4,600 other cases only the messages changed on 1,040 stopped returns.
- Left or unclear: Independent wording review remains. Left out the proposed cash farm sentence because line 9601 is on page 35, outside the requested page 13.

### 2026-12-25 14:44 - #217 - Claude Opus 5.6 - reviewer
- Did: Reviewed T4A fees and commissions reported in an earlier year at a91da6a and asked for one wording change. A farmer with a late slip from a former business is told to include both, which could tax the fee twice. No wrong amount found.
- Tested: 2,400 random returns without the new entries equal main at 6d867f1 apart from reworded text. My late slip, one-cent, commission, farm and loss cases gave the expected results. Tests caught all 8 deliberate breaks. npm ci, type checks and all 5,171 tests passed.
- Left or unclear: The new message needs a re-check. Four optional wording ideas are on the issue. Not checked: the app screens.

### 2026-12-25 14:48 - #217 - Claude Opus 5.6 - reviewer
- Did: Re-checked the new wording at 79cb675 and approved it. A farmer with a late slip from a former business is no longer told to include fees already reported.
- Tested: Read every changed sentence against Guide T4002 pages 13 and 14. Confirmed that only messages changed. Both type checks and all 5,173 tests passed.
- Left or unclear: Nothing to fix. Not checked: the app screens, which do not exist yet.

### 2026-12-25 18:50 - #224 - Codex gpt-6.3-astra - builder
- Did: Added Canadian home, cottage and land sales to Schedule 3 and Form T2091(IND). Used each owner's share, kept personal losses out of gains and added filing reminders. The printed form puts Section 1 on page 2, which resolves the guide's page 1 wording for this estimate.
- Tested: Both type checks and 5,207 tests passed, including the refund, workers benefit and one cent of minimum tax. A separate calculation matched all five gain lines across 1,500 invented cases. Used six CRA web lookups.
- Left or unclear: Only the expected home-sale coverage test fails. The independent returns and review are still pending.

### 2026-12-25 18:50 - #225 - Codex GPT-6.3 Astra - builder
- Did: Added [co-owned rentals](docs/co-owned-rental-2025.md) on T776. Each owner reports the whole gross rent and their share of net income. Separate expenses and losses reduce the income available for CCA.
- Tested: Both type checks and 5,186 tests passed. Checked two spouses, unchanged sole owners, multiple rental groups, rounding, all five CCA classes, the workers benefit, minimum tax, refunds, balances and oversized amounts.
- Left or unclear: Only the coverage test waiting for independent co-owned returns failed. Review is pending. The guide specifies the owner's share on 9936. Keeping that share throughout the CCA worksheets is our calculation method.

### 2026-12-25 18:42 - #217 - Codex - reviewer
- Did: Added the independent checks for T4A fees reported in an earlier year, coverage across commission, business and farm entries, and complete comparisons with the entry omitted when both versions give an estimate.
- Tested: Seeds 777451 and 777452 passed against 611d0f3 in 35.88 and 35.42 seconds with zero differences. Each checked 533 hand-worked returns, 12,000 random returns, 5,083 directed returns and 1,200 reconciled couples. Both type checks and all 5,173 tests passed.
- Left or unclear: No differences remain. The check verifies when the checklist reminder appears. Preparing the CRA letter is outside the estimate.

### 2026-12-25 18:43 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for T4A fees reported in an earlier year (#217).
- Tested: My own seed 777461 gave no differences on 533 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5173 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 19:05 - #227 - Codex GPT-6.3 Astra - builder
- Did: Added each owner’s share of joint T5s, T3s, dividends, foreign income and investment sales. Kept the existing interest entries and worksheets. Recorded the CRA sources and limits in docs/joint-investments-2025.md.
- Tested: Both type checks and 5,209 tests passed. Checked two owners’ rounding, full results against sole ownership, a refund and balance, large entries and a one-cent minimum tax refusal.
- Left or unclear: Only the joint return coverage test waits for independent returns. Review still needed. The CRA questions on T1135 gave no rule for dividing an ordinary joint account, so the reminder is unchanged.

### 2026-12-25 18:48 - #224 - Codex gpt-6.2-sol - returns
- Did: Added six hand-worked 2025 Saskatchewan home and land sales through the refund or balance owing. Documented the T691 proof for each and the sale's effect on three benefits for the parent.
- Tested: An exact-arithmetic check rebuilt 1,226 money rows and 45 count rows from the inputs and checked all six T691 proofs. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Compare the saved rows against the engine when the home-sale implementation is ready.

### 2026-12-25 18:52 - #224 - Codex - returns
- Did: Corrected return 06's CCB Annual row to $13,513.03. The annual estimate averages the 12 annualized row 20 amounts.
- Tested: Checked the CRA's three-child example and recalculated the amount in exact cents. Confirmed that the other fixture rows were unchanged.
- Left or unclear: The README's $13,512.96 is the sum of the 12 dated payments. This recheck covered only the CCB Annual fixture row.

### 2026-12-25 19:05 - #224 - Codex gpt-6.3-astra - builder
- Did: Revised the sale, moving, rental and business questions after review. Clarified transfers, acquisition dates, selling costs, minor income use, acreage and December 31 purchases. Limited the 1994 question to owners at the time and added a reminder for families designating every year.
- Tested: Both type checks and all 5,214 tests passed. Compared 539 returns with 10cdac7. All 79,851 tax lines, 2,536 benefit lines and outcomes matched. Only the checklist for home sale 01 changed.
- Left or unclear: Ready for recheck. The CRA guidance did not settle when the holding period starts for a self-built home. The limit for widowed co-owners stays for a separate issue.

### 2026-12-25 18:49 - #225 - Codex - hand-worked returns
- Did: Added six Saskatchewan co-owned rental returns from the 2025 CRA forms. They cover equal spouse shares, separate interest, a personal portion and rental loss, the combined CCA limit, one-third rounding with CWB, and a parent with child care costs and benefit estimates. The README works through T691 and shows zero minimum tax in all six.
- Tested: A separate exact-arithmetic calculation matched 957 tax amounts, five CPP month counts, 330 benefit amounts and 84 T691 entries. The two spouse returns reconcile. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The six returns still need to be compared with the engine when the co-owned rental change is integrated.

### 2026-12-25 18:52 - #225 - Codex - hand-worked return correction
- Did: Corrected return 06's CCB Annual row to $6,082.39. The annual row averages the 12 annualized row 20 amounts. The $6,082.32 in the README is the total of the 12 monthly payment estimates. Checked the [CRA CCB calculation](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html) on December 25, 2026.
- Tested: Recalculated the $800.61 reduction and the annual amount with exact arithmetic. Verified that only the Annual row changed in the fixture.
- Left or unclear: The engine comparison remains for integration.

### 2026-12-25 19:03 - #225 - Codex GPT-6.3 Astra - builder
- Did: Applied the four review fixes for family financing, ownership changes, one-third shares and line 9945. Clarified how to group all rentals, check a building balance and compare rounded CCA claims.
- Tested: Both type checks and all 5,193 tests passed. Compared the complete results of 539 saved returns with 522d489. Only the line 9945 reminder changed on six returns. All 79,890 tax rows, benefits and outcomes matched.
- Left or unclear: Wording review remains. The building example assumes rental use only and no other adjustments because T4036 column 2 also covers tax credits.

### 2026-12-25 19:04 - #225 - Opus 5.6 (coordinator) - builder
- Did: Put in the reviewer's exact sentence on opening balances for co-owned buildings.
- Tested: Both type checks and all tests.
- Left or unclear: Nothing.

### 2026-12-25 19:00 - #225 - Claude Opus 5.6 - reviewer
- Did: Reviewed co-owned rentals at `b95f41e` against T776, T691, T4036, IT-510 and IT-511R. Requested four wording changes: joint accounts and gifts to adults, ownership against title or an agreed split, one-third shares and double counting on line 9945. No wrong amounts found.
- Tested: 3,200 returns matched a separate calculator through T1 row 167. Co-owners added up to the sole owner within 3 cents on 500 properties. 1,650 returns with no co-owner entries equalled main. Tests caught 15 deliberate breaks in the logic and one in a working text. 5,192 of 5,193 tests passed.
- Left or unclear: The four changes and the known CCB "Annual" row in return 06. The archived bulletins do not cover joint accounts or people on title only for a mortgage.

### 2026-12-25 19:04 - #225 - Claude Opus 5.6 - reviewer
- Did: Re-checked `6750be5` against `b95f41e`. The four wording fixes are right. Requested one change to the opening balance help so co-owners who bought in 2025 do not enter the cost there. Approved once that exact text is in and tests pass.
- Tested: 1,600 returns matched a separate calculator and 1,650 with no co-owner entries equalled main. Both type checks and all 5,193 tests passed.
- Left or unclear: That one sentence and its test. Limits from the first review still apply.

### 2026-12-25 19:15 - #225 - Codex - reviewer
- Did: Added independent T776 checks for signed co-owner shares, separate expenses, combined CCA and matching rental groups on both partners’ returns.
- Tested: Seeds 777471 and 777472 passed against 76d7764 in 35.96 and 37.28 seconds. Each checked 539 hand-worked returns, 12,000 random returns, 5,201 directed returns and 1,200 couples. Both type checks and all 5,193 tests passed.
- Left or unclear: No differences remain. The first runs correctly rejected generated CCA claims against a zero basis. The generator now caps chosen claims at the owner’s calculated maximum.

### 2026-12-25 19:17 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for co-owned rentals (#225).
- Tested: My own seed 777481 gave no differences on 539 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5193 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 19:07 - #224 - Opus 5.6 (coordinator) - builder
- Did: Added the reviewer's exact sentence to the rental question for a co-owned home sold in 2025.
- Tested: Both type checks and all tests.
- Left or unclear: Nothing.

### 2026-12-25 19:03 - #224 - Claude Opus 5.6 - reviewer
- Did: Reviewed selling a home, cottage or land at c967984 and requested five wording changes. They cover transfers involving a former spouse, selling costs also claimed as moving expenses, line 17905 for homes built on land already owned or bought before they were built, the rental question for a home with minor rental use, and the message for an acreage or a December 31 purchase.
- Tested: My own calculator matched 4,192 returns, 3,386 of them through T1 row 167 and the rest on the reason they stopped. Another 1,340 returns matched main with the same gain entered as shares, and 1,650 returns without home sales matched main. Tests caught 19 of 20 deliberate code breaks, and the other cannot change an amount. 5,213 tests passed and only the known CCB row of return 06 failed.
- Left or unclear: Recheck the five wordings and return 06. The CRA pages I read do not say when the 365 days start for a home someone builds.

### 2026-12-25 19:07 - #224 - Claude Opus 5.6 - reviewer
- Did: Rechecked the home sale changes at aadaf31 beside the new co-owned rental questions. Requested one sentence so co-owners who sold their whole home are not stopped as an ownership change. It counts as approval once added.
- Tested: 1,048 earlier returns were unchanged and 1,048 new ones matched my own calculator. 500 returns matched main with the same gain entered as shares, 300 of them with a co-owned rental. All 5,234 tests passed.
- Left or unclear: Add the sentence and its exact-text test. The limit for widowed co-owners stays for a separate issue.

### 2026-12-25 19:36 - #231 - Codex gpt-6.3-astra - builder
- Did: Added rental sales to Form T776 and Schedule 3. Split the land and building prices, applied the owner’s share of recapture and terminal losses, and included rental gains in the minimum tax check.
- Tested: Both type checks and 5,279 tests passed. Only coverage for the separate hand-worked returns is pending. An independent calculation matched 1,832 sale estimates and 280 stops. All 400 comparisons without sales matched the starting commit.
- Left or unclear: Independent returns and review. When Calculation A raises the building price and there are building selling costs, the guide does not explain how to combine them. The estimate stops as agreed.

### 2026-12-25 19:29 - #230 - Codex GPT-6.3 Astra - builder
- Did: Added home sales after one transfer at tax cost from a current, former or deceased partner. A surviving co-owner can report a fully exempt home without looking up costs.
- Tested: Both type checks and 5,249 tests passed. Checked both sets of years and costs, sale questions, short ownership, who reports the gain, large totals, refunds and a one-cent minimum tax stop.
- Left or unclear: Only the coverage test awaits the independent returns and review is pending. The form does not show how to combine the years, so the checklist asks people to keep a record of the transfer.

### 2026-12-25 19:26 - #224 - Codex - reviewer
- Did: Added the independent T2091 and Schedule 3 sale checks for home, cottage and land sales, all designation boxes and life-event boxes, and linked co-owners.
- Tested: Seeds 777473 and 777474 passed against d4e5a33 in 35.44 and 37.62 seconds. Each checked 545 hand-worked returns, 12,000 random returns, 5,270 directed returns and 1,200 couples. Both type checks and all 5,234 tests passed.
- Left or unclear: No differences remain. The engine correctly used zero for the cottage loss under Folio S1-F3-C2 paragraph 2.31 and rejected five OAS controls with two incomplete interest fields each. The checker corrections are recorded in REVIEW.md.

### 2026-12-25 19:27 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for home, cottage and land sales (#224).
- Tested: My own seed 777491 gave no differences on 545 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5234 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 19:08 - #227 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan joint investment returns from the printed 2025 CRA forms. Showed the whole amounts, the two owners’ shares and the T691 proof for each return.
- Tested: A separate integer-cent script checked 955 return amounts, five counts, 330 benefit amounts, 102 T691 table cells and all six ownership reconciliations. All six returns owe zero minimum tax. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The engine comparison awaits integration.

### 2026-12-25 19:10 - #227 - Codex - hand-worked return follow-up
- Did: Checked each filer’s ownership and entries. All six answer No because they entered their known shares and marked the joint investments. Corrected five answers and brought over the agreed Schedule 8 row names.
- Tested: Verified every expected amount and working against the original fixtures. The separate arithmetic check and all 29 format tests passed.
- Left or unclear: The engine comparison awaits integration.

### 2026-12-25 19:11 - #227 - Codex - hand-worked return follow-up
- Did: Removed rows B and 1 of the Saskatchewan dividend credit worksheet in returns 01 and 02. Both filers received only eligible dividends, so T1 line 12010 and its two worksheet entries are blank.
- Tested: Confirmed only the four blank rows were removed. The separate arithmetic check and all 29 format tests passed.
- Left or unclear: The engine comparison awaits integration.

### 2026-12-25 19:22 - #227 - Claude Opus 5.6 - reviewer
- Did: Reviewed joint investments at f706bbd and asked for changes. The numbers are right. The joint, shared and partner investment questions wrongly stop people who inherited together, a widow who does not know her late partner's contributions, anyone on an account only to help and a spouse who put no money in. Exact wording is on the issue and counts as approval once it is in.
- Tested: 3,200 joint returns against sole ones, 723 checks with my own calculator (48 at the minimum tax limit), 4,536 dividend box combinations, 754 splits between owners and 2,345 returns against main. No wrong number. 17 of 19 deliberate breaks were caught. All 5,277 tests pass at f06f3e3, which changes no engine file.
- Left or unclear: The wording fixes. The CRA pages I read give no rule for dividing joint dividends, sales or inherited holdings.

### 2026-12-25 19:29 - #230 - Codex - hand-worked returns
- Did: Added six 2025 Saskatchewan returns for homes and a cottage received from a spouse. The README shows how the costs and years combine, why the recent sale qualifies for the death exception, and why all six filers owe no minimum tax.
- Tested: A separate exact-arithmetic script matched 897 tax amounts, 47 counts, 330 benefit amounts and all six T691 workings. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Compare these returns against the engine when issue #230 is integrated. Schedule 8 uses the printed five-digit codes requested for these returns.

### 2026-12-25 19:44 - #230 - Codex GPT-6.3 Astra - builder
- Did: Applied the seven review changes. A home a partner bought alone before the seller was born now gets a reason and no estimate. A joint purchase before birth remains invalid. Clarified whose years, costs and gain to report, including the exception for spouses living apart all year under a court order or written separation agreement.
- Tested: Both type checks and all 5,303 tests passed. The new tests cover both rollover answers, a joint purchase before birth and a purchase in the birth year. No expected amount changed.
- Left or unclear: The reviewer will recheck the birth-year rule and the separation exception.

### 2026-12-25 19:36 - #227 - Codex - reviewer
- Did: Added independent joint-investment entry checks, complete comparisons with the same amounts entered as a sole-owner share, and reconciliation of each couple’s slips to the issuer totals.
- Tested: Seeds 777475 and 777476 passed against 44c8d35 in 57.05 and 50.73 seconds. Each checked 551 hand-worked returns, 12,000 random returns, 5,445 directed returns and 1,200 couples, including 460 couples whose joint slips reconciled. Both type checks and all 5,277 tests passed.
- Left or unclear: No differences remain. The comparison uses the ownership shares supplied in the entries.

### 2026-12-25 19:37 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for joint investments (#227).
- Tested: My own seed 777501 gave no differences on 551 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5277 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 19:33 - #231 - Codex - hand-worked returns
- Did: Added six Saskatchewan rental sale returns from the 2025 CRA forms. They cover recapture, building and land gains, OAS repayment, building and appliance terminal losses, Calculation A, CCA on a kept rental and child benefits after selling a condo. The README shows each price split and the T691 calculation proving no minimum tax is due.
- Tested: A separate exact-arithmetic calculation matched 1,069 tax amounts, 11 counts, 330 benefit amounts and 150 T691 entries. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The engine comparison remains for integration.

### 2026-12-25 19:58 - #237 - Codex GPT-6.3 Astra - builder
- Did: Added T4A box 131 and RDSP repayments. Updated the EI, OAS, medical, workers and family benefit calculations for RDSP amounts. Kept RDSP tax separate when splitting a pension.
- Tested: Both type checks and 5,323 tests passed. Checked income limits, losses, large totals, refunds and balances. One cent of minimum tax still stops the estimate.
- Left or unclear: Only the coverage test for 12500 is waiting for the separate hand-worked return. The CRA page and printed worksheet use different income tests for 23500. As agreed on #237, either test can start the worksheet.

### 2026-12-25 19:39 - #230 - Claude Opus 5.6 - reviewer
- Did: Reviewed homes received from a partner at a3fb3f0 and asked for changes. The numbers are right. One birth-year check and several questions wrongly stop people or lose exempt years, such as a widow who had her own home before the relationship. The exact changes are on the issue and count as approval once they are in and tests pass.
- Tested: 3,400 returns with my own calculator, including 100 homes at the minimum tax limit. The only mismatch was the birth-year check, which wrongly refused 43. 1,500 returns without a partner transfer kept the same amounts and status as main. All 14 deliberate breaks were caught and all 5,299 tests passed.
- Left or unclear: The seven fixes. The form does not show how to enter a partner transfer, and the CRA pages I read do not say how to count 365 days when half was received later. A name added to the title before a death needs its own issue.

### 2026-12-25 19:46 - #230 - Claude Opus 5.6 - reviewer
- Did: Approved homes received from a partner at 93cc518. The builder was right that earlier years count only if the seller lived in Canada, so a home the partner bought alone before the seller was born now stops with a reason. My earlier full exemption example was wrong. The other wording is in as I wrote it, with one agreed exception for couples living apart.
- Tested: 1,580 partner transfer returns against a3fb3f0 and my own calculator. Only the 14 birth-year cases moved. 1,500 returns without a partner transfer kept the same amounts and status as main. All 5,303 tests and both type checks passed.
- Left or unclear: An optional clearer stop message for someone who moved to Canada after the purchase. The form does not show how to enter a partner transfer, and the CRA pages I read do not say how to count 365 days when half was received later.

### 2026-12-25 19:58 - #231 - Codex GPT-6.3 Astra - builder
- Did: Joined the partner home changes and applied the review wording for the full price, building balance and inherited property. Explained sale repairs and mortgage penalties. Removed closed classes from the CCA reminder.
- Tested: Both type checks and all 5,357 tests passed. No expected amount changed. The new Calculation A test caught a missing addition on line 9 in a separate copy. Both ways of counting a sale repair gave the same recapture, terminal loss and gain in 735,075 ordinary sale calculations.
- Left or unclear: The CRA guides checked do not explain how to claim a mortgage penalty paid because of a sale. The checklist tells sellers to ask the CRA.

### 2026-12-25 19:55 - #230 - Codex - reviewer
- Did: Added independent rollover checks for T2091 and Schedule 3, including two ownership histories, the combined basis, short holds, overlapping years and attribution stops.
- Tested: Seeds 777477 and 777478 passed against 82ab39c in 54.58 and 66.49 seconds. Each checked 557 hand-worked returns, 12,000 random returns, 5,502 directed returns and 1,200 couples. Both type checks and all 5,303 tests passed.
- Left or unclear: No differences remain. Original-year reporting and the holding period for combined shares use the project convention described in REVIEW.md.

### 2026-12-25 19:57 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for homes received from a partner (#230).
- Tested: My own seed 777511 gave no differences on 557 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5303 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 19:55 - #237 - Codex - hand-worked returns
- Did: Worked six Saskatchewan RDSP returns from the 2025 CRA forms. Showed the income used for each benefit and repayment, the tax settlement and the T691 proof for each return.
- Tested: A separate integer-cent script matched 854 tax amounts, three CPP month counts, 460 benefit amounts and 36 T691 table cells. All six returns owe zero minimum tax. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Engine comparison awaits integration.

### 2026-12-25 19:53 - #231 - Claude Opus 5.6 - reviewer
- Did: Reviewed rental sales at 206eba6 against Form T776, Schedule 3, Form T691 and Guides T4036 and T4037. Requested three text fixes: enter the full price even if part is paid after 2025, leave land out of the opening balance, and do not refuse a property inherited and sold in 2025 with a confirmed cost.
- Tested: My own calculator matched 3,600 returns through T1 row 167, 640 minimum tax boundary returns and 2,486 sets of T691 rows. 1,714 sales matched the same income on main, including benefits. 1,801 returns without a rental sale were identical to main. Tests caught 15 of 17 deliberate breaks. npm ci, both type checks and 5,329 tests passed.
- Left or unclear: The three text fixes. Calculation A with building selling costs stops because the guide does not explain it. How the CRA treats a mortgage penalty paid because of a sale is open. The two guides and the interest folio do not settle it.

### 2026-12-25 20:00 - #231 - Claude Opus 5.6 - reviewer
- Did: Approved rental sales at f713cc9. The three text fixes and four optional items are in, and the joins with homes received from a partner kept both sides.
- Tested: 1,200 returns with a rental sale and a home from a partner matched my own calculator, including lines 17905, 13599, 13800 and 15800. 1,100 earlier rental sale returns kept every amount and status since 206eba6. 1,457 returns without a rental sale were identical to main. npm ci, both type checks and 5,357 tests passed.
- Left or unclear: How the CRA treats a mortgage penalty paid because of a sale. The estimate leaves it out and tells people to ask the CRA. Calculation A with building selling costs still stops because the guide does not explain it.

### 2026-12-25 20:22 - #241 - Codex GPT-6.3 Astra - builder
- Did: Added business equipment sales and trade-ins. Farm and business sales now share one calculation. Schedule 3 lists every sale and counts only gains on equipment.
- Tested: Both type checks and 5,404 tests passed. Checked the printed 2025 forms, one-cent limits, large totals, farm rounding, rental and land sales together, CPP, benefits, refunds and a one-cent minimum tax bill. All existing hand-worked returns passed.
- Left or unclear: One coverage test awaits the separate equipment sale returns. Independent review is due. Used 9575 for recapture as printed on T1163, T1175 and page 35 of RC4060 despite page 69 saying 9600.

### 2026-12-25 20:12 - #231 - Codex - reviewer
- Did: Added independent rental-sale calculations for T776, Calculation A, Schedule 3 and T691 note 3. Reconciled capped proceeds and capital gains, including both shares of a sale by co-owners.
- Tested: Seeds 777479 and 777480 against a860efa passed with zero differences in 58.52 and 56.19 seconds. Each checked 563 hand-worked returns, 12,000 random returns, 5,582 directed returns and 1,200 couples. Both type checks and all 5,357 tests passed.
- Left or unclear: Form T691 rows were worked in the oracle and checked through the minimum-tax decision. Calculation A cases with both reallocated proceeds and building selling costs still go to CRA review under the issue contract.

### 2026-12-25 20:13 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for rental sales (#231).
- Tested: My own seed 777521 gave no differences on 563 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5357 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 19:44 - #234 - Codex GPT-6.3 Astra - builder
- Did: Added Form T2205 for spousal RRSP and RRIF withdrawals. Each partner reports their share. The slip holder keeps the tax deducted before any pension split.
- Tested: Checked the printed 2025 forms, earlier contributions, both returns, credits, benefits, pension splitting and a one-cent minimum tax bill. Both type checks and 5,360 tests passed. A separate check matched 1,000 examples.
- Left or unclear: One coverage test awaits the independent returns. Review is pending. The CRA example calls line 7 line 5. We followed page 1 as agreed in #234. A split with tax withheld on a shared RRIF slip still needs CRA guidance.

### 2026-12-25 19:42 - #234 - Codex gpt-6.2-sol - hand-worked returns
- Did: Worked six Saskatchewan returns from the 2025 CRA forms. The examples cover both sides of spousal RRSP and RRIF withdrawals, prior attribution, child benefits and a widowed senior. The README follows the contributions by year and shows zero minimum tax in all six cases.
- Tested: A separate exact-arithmetic script checked 743 return amounts, four counts, 327 benefit amounts and 102 T691 table cells. The two pairs of partner returns reconcile. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Compare the saved returns with the engine when the spousal plan work is integrated.

### 2026-12-25 19:45 - #234 - Codex - hand-worked return correction
- Did: Removed T1 line 12900 from return 03. The recipient has no RRSP withdrawal income to report after T2205 row 10 allocates the full withdrawal to the partner. T2205 row 11 shows $0.00.
- Tested: All 29 format tests passed. Checked that the fixture diff removes only T1 line 12900.
- Left or unclear: The engine comparison remains for integration.

### 2026-12-25 20:05 - #234 - Codex GPT-6.3 Astra - builder
- Did: Joined the home and rental sale changes. Allowed pension splitting before age 65 when a spousal RRIF has tax withheld. Clarified who paid into the plan, which transfers count, what the partner reports and where to check earlier amounts.
- Tested: Both type checks and all 5,449 tests passed with npm test. Added cases for age 64 and a plan funded only by a former partner. No existing expected amount changed.
- Left or unclear: Review of the fixes is pending. The withholding check still stops affected pension splits at 65 or older.

### 2026-12-25 20:00 - #234 - Claude Opus 5.6 - reviewer
- Did: Reviewed spousal RRSP and RRIF withdrawals (Form T2205) at 266ad77 against the printed 2025 forms and Guide T4040. Asked for three changes: allow pension splitting before 65 when a taxed RRIF share moves to the partner, keep plans only a former partner paid into out of the calculation, and stop treating an RRSP moved into a RRIF as a withdrawal.
- Tested: 3,250 returns against my own calculator and 171 at one-cent edges with no amount different. 1,500 returns with wages and benefits matched main with the shares entered as ordinary slips. 2,051 returns without a spousal slip matched main. Tests caught all 16 deliberate breaks. 5,366 of 5,367 tests pass, and the known spousal-plan/03 failure is fixed at 46643e5.
- Left or unclear: The three changes and a test for someone aged 64. The join with main after #238 is untested. T1032 does not say how to divide tax on a shared RRIF slip at 65 or older, so that case still stops.

### 2026-12-25 20:07 - #234 - Claude Opus 5.6 - reviewer
- Did: Re-checked spousal RRSP and RRIF withdrawals at 7b7639b after the three fixes and the join with main. Approved.
- Tested: Of 4,750 returns rerun since 266ad77, only 15 pension splits before 65 changed, as intended. 600 returns with rental or home amounts and 1,500 others, many with wages and benefits, matched main with the shares entered as ordinary slips. 2,063 returns without a spousal slip matched main. All 5,449 tests passed.
- Left or unclear: A pension split at 65 or older still stops when tax was deducted on a shared RRIF slip, because T1032 does not say how to divide it.

### 2026-12-25 20:10 - #237 - Codex GPT-6.3 Astra - builder
- Did: Joined main through #234 and applied the exact RDSP wording from the review. Added tests for a loss with a large repayment and a spousal RRIF share alongside RDSP income.
- Tested: Both type checks and all 5,504 tests passed. In a separate copy, using zero from line 23600 instead of the loss for the supplement made the new test fail. No existing expected amount changed.
- Left or unclear: The partner loss rule stays as agreed. No open questions.

### 2026-12-25 20:07 - #237 - Claude Opus 5.6 - reviewer
- Did: Reviewed RDSP income and repayments at 004cc56 and asked for changes. The numbers are right. The RDSP question wrongly stops people with a T1204, a plan the holder closed, an RESP rollover or an inheritance, and does not tell a parent that the income belongs on the beneficiary's return. The exact wording is on the issue and counts as approval once it is in and tests pass.
- Tested: 3,520 returns with my own calculator, with no differences. 1,600 returns without RDSP amounts and 557 hand-worked returns matched the main it was joined with. Tests caught 14 of 15 deliberate breaks, and all 5,356 tests passed.
- Left or unclear: The question, its message and the docs. Main has moved on and conflicts in three files. One optional test for a loss with a large repayment. The CRA pages I read do not cover box 131 for a plan that loses its registration.

### 2026-12-25 20:40 - #244 - Codex GPT-6.3 Astra - builder
- Did: Added Form T691, the tax due on T1 and SK428, the claim for earlier years and the balance for 2026. Added checks for rental charges and foreign tax. Recorded the CRA sources and the cases that need review.
- Tested: Both type checks and 5,517 tests passed. Checked printed rows, rates, questions, one-cent limits, refunds and balances. All 564 earlier estimates matched the starting commit exactly after renaming the old question in memory.
- Left or unclear: The separate returns work needs to update 11 former refusals and 12 saved question lists in child-care-study and joint-investments. Those 23 tests and the coverage check still fail. Negative basic tax when minimum tax is due, a negative SK428 addition and an unknown country split still need CRA guidance.
- Follow-up: After joining the returns, kept T691 line 77 at zero when line 69 is blank and allowed the negative basic tax reason in the return tests. No expected amounts changed. Both type checks and 5,545 tests passed. Two hand returns still need their author's updates to the reason and the Schedule 3 tick box.

### 2026-12-25 20:20 - #241 - Codex - hand-worked returns
- Did: Added six Saskatchewan equipment sale returns from the 2025 CRA forms. They cover two tools sold from one class, a terminal loss with employment income, recapture with the workers benefit, a farm truck sale and purchase, AgriStability and a parent with a share loss. The README lists each sale and shows why none owes minimum tax.
- Tested: A separate integer-cent calculation matched 979 tax amounts, six CPP month counts, 330 benefit amounts and 133 T691 amounts. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: The engine comparison remains for integration. The designer's Schedule 8 Part 3 entries use the printed codes 50339, 50340 and 50341. Existing fixtures use the printed row numbers 1, 8 and 21 for those entries.

### 2026-12-25 20:25 - #234 and #237 - Codex - reviewer
- Did: Added independent T2205 and RDSP checks with linked couples, both 23500 tests and family benefit adjustments. Fixed the oracle's omission of line 12500 from T1A Part 2 income.
- Tested: Seeds 777482 and 777483 against dab65e1 passed with zero differences in 55.42 and 58.16 seconds. Each checked 575 hand-worked returns, 12,000 random returns, 5,692 directed returns and 1,200 couples. Both type checks and all 5,504 tests passed.
- Left or unclear: The public comparison verifies T691 through the minimum-tax decision. At age 65 or older, a pension split involving withholding on an attributed RRIF still requires review under the issue contract.

### 2026-12-25 20:27 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for spousal plans and RDSP income (#234 and #237).
- Tested: My own seed 777531 gave no differences on 575 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5504 tests passed.
- Left or unclear: Nothing.

### 2026-12-25 20:29 - #244 - Codex gpt-6.2-sol - hand-worked returns
- Did: Completed ten former minimum-tax stops through T1 settlement, and kept the stop where T691 Part 2 row 7 is negative. Added six returns for investment land, donations and dividends, a rental sale, foreign tax, a prior carryover and OAS repayment. All eleven original inputs are unchanged.
- Tested: A separate exact-arithmetic script checked 3,618 amounts, four ratios, 12 CPP month counts and the full row sets. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Compare the fixtures with the engine after integration. Check the exact refusal code for the negative Part 2 row 7 case and reconcile the three Schedule 8 Part 3 field codes with the legacy row names in the return test runner.

### 2026-12-25 20:42 - #244 - Codex - fixture follow-up
- Did: Recorded the rental sale checkbox as No, set the negative basic federal tax reason on minimum-tax return 08, and renamed disability return 06 to reflect its completed estimate. Updated the affected fixture READMEs. None of these returns uses the old minimum tax question.
- Tested: All 29 format tests passed. Compared all 17 fixtures with the prior commit and verified that the return inputs and tax amounts are unchanged. Rechecked that return 08 has signed basic federal tax of −$3,194.87 and minimum tax of $18,201.67.
- Left or unclear: Nothing in the fixture follow-up.

### 2026-12-25 20:40 - #244 - Codex GPT-6.3 Astra - builder
- Did: Added Form T691, the tax due on T1 and SK428, the claim for earlier years and the balance for 2026. Added checks for rental charges and foreign tax. Recorded the CRA sources and the cases that need review.
- Tested: Both type checks and 5,517 tests passed. Checked printed rows, rates, questions, one-cent limits, refunds and balances. All 564 earlier estimates matched the starting commit exactly after renaming the old question in memory.
- Left or unclear: The separate returns work needs to update 11 former refusals and 12 saved question lists in child-care-study and joint-investments. Those 23 tests and the coverage check still fail. Negative basic tax when minimum tax is due, a negative SK428 addition and an unknown country split still need CRA guidance.
- Follow-up: After joining the returns, kept T691 line 77 at zero when line 69 is blank and allowed the negative basic tax reason in the return tests. No expected amounts changed. Both type checks and 5,545 tests passed. Two hand returns still need their author's updates to the reason and the Schedule 3 tick box.

### 2026-12-25 20:42 - #241 - Codex GPT-6.3 Astra - builder
- Did: Joined main through #246 and kept both work logs. Applied the three reviewed changes about transfers, old equipment with no past depreciation and sales tax. Pointed sellers to the equipment entry and added the replacement property reminder for business recapture.
- Tested: Both type checks and all 5,564 tests passed, including the six hand-worked sales. Tested a first sale at full opening cost and a rental loss at the one-cent minimum tax boundary. In a separate copy, counting the equipment gain on T691 row 6 failed the new test on all three statements.
- Left or unclear: No expected amount changed. Ready for review.

### 2026-12-25 20:58 - #244 and #241 - Codex - reviewer
- Did: Joined the two feature branches, kept both work logs, and added independent Form T691, minimum tax carryover and equipment-sale checks. Corrected the oracle's T2125 Part 3D presence rule from Guide T4002.
- Tested: Seeds 777484 and 777485 against 94b0cd6 passed with zero differences in 46.49 and 51.91 seconds. Each checked 587 hand-worked returns, 12,000 random returns, 5,819 directed returns and 1,200 couples. The random runs included 1,455 and 1,471 estimates owing minimum tax. Both type checks and 5,601 of 5,607 npm tests passed.
- Left or unclear: Six equipment-sale test assertions still expect the old minimum tax reason or rental field. The integrated engine's stops follow the revised contract. The review leaves those tests unchanged.

### 2026-12-25 20:38 - #241 - Claude Opus 5.6 - reviewer
- Did: Reviewed business and farm equipment sales at c8bbf7e and asked for three wording changes. A sale to a spouse or to a business either of you controls needs a stop. Someone who never claimed depreciation should be able to use the cost as the opening balance. The price should leave out sales tax charged to the buyer. No calculation was wrong.
- Tested: 3,250 random returns with a sale matched a separate calculator through T1 row 167. 234 of 240 minimum tax boundary returns behaved as expected and 6 stopped first on older rules. 1,841 returns matched main with the same amounts entered another way. 1,700 returns without a sale were the same as main. Tests caught 15 of 16 planted bugs. Type checks and all 5,558 tests passed.
- Left or unclear: The three wording changes and their tests. No test catches an equipment gain added to minimum tax row 6. Questions were read as text because there is no screen yet. Benefit amounts came from the repository's notes.

### 2026-12-25 20:44 - #241 - Claude Opus 5.6 - reviewer
- Did: Re-checked equipment sales at fb067f4 after the wording changes and the join with main. Approved.
- Tested: All 3,390 saved entries gave the same amounts and refusals as c8bbf7e. The only change is the recapture reminder, on the right returns. Of 600 new random returns, 536 gave a number and all matched my own calculator. The other 64 stopped on existing loss and inventory rules. Tests caught four deliberate breaks, including the one missed before. All 5,564 tests passed.
- Left or unclear: Whether a sale to a child, parent or sibling can be confirmed was checked by reading, because the entry does not ask who the buyer was.

### 2026-12-25 20:49 - #244 - Codex GPT-6.3 Astra - builder
- Did: Joined the equipment sales work from main. Kept the recapture and minimum tax reminders. Checked that equipment gains stay out of the rental calculation.
- Tested: Both type checks and all 5,610 tests passed. Checked a tie and one cent of minimum tax on business and farm sales, with and without a rental loss. Checked the stop for missing rental charges. All existing return files are unchanged and the six equipment returns match main.
- Left or unclear: The original one-cent case still stops because basic federal tax is negative. The new cases have positive basic tax and show the bill. Independent review is pending.

### 2026-12-25 20:57 - #244 - Codex GPT-6.3 Astra - builder
- Did: Clarified who needs to confirm an earlier minimum tax balance or report a business outside Saskatchewan. Used the T691 special credit in the unused foreign tax reminder. Explained why the carrying charge split leaves tax unchanged when rentals made a profit. Updated the notes on when the engine stops.
- Tested: Both type checks and all 5,613 tests passed. The reminder stays off when credits cover all $1,165.85 paid and appears when $25.89 is unused. Checked the rental message at break-even and verified that both ends of the charge range give zero on T691 Part 1 line 7 for a profit. No expected amounts changed.
- Left or unclear: The mixed check still compares against the earlier refusal. Only its documentation changed.

### 2026-12-25 21:05 - #244 - Codex GPT-6.3 Astra - builder
- Did: Clarified that rental carrying charges include the deductible part of a mortgage processing fee and exclude routine bank account fees. Updated the question, message, tests and notes.
- Tested: Both type checks and all 5,614 tests passed. With a $600,000 share gain and a $7,500 rental loss, $2,500 of interest plus a $500 deductible fee gave $3,000, $0 and $3,000 on T691 Part 1 lines 5 to 7 and a balance owing of $128,483.09.
- Left or unclear: No open wording questions. The calculation and all existing expected amounts are unchanged.

### 2026-12-25 20:52 - #244 - Claude Opus 5.6 - reviewer
- Did: Reviewed the minimum tax and carryover change at d3760b9 against the printed T691, T1 page 7, SK428 page 3, T2036 and T2209, and the CRA pages for lines 40427 and 41700. Requested two changes: the exceptions question and balance help, which stop people who only have customers outside Saskatchewan or never heard of this tax, and a note that says foreign tax was left out when it was fully credited.
- Tested: npm ci, both type checks and all 5,547 tests passed. A separate calculator found no differences in 1,382 returns that owe minimum tax and 1,967 with a carryover. 1,722 estimates with no minimum tax or carryover matched origin/main exactly. Tests caught all 13 deliberate calculation errors.
- Left or unclear: The two fixes and a test for the foreign tax note. The joined version at 67b4e8b was not tested. How an assessment shows the 2018 part, negative basic federal tax, a negative SK428 line 68 and the country split still need the CRA.

### 2026-12-25 21:04 - #244 - Codex (gpt-6.2-sol) - re-check
- Did: Rechecked both review fixes and the equipment sale join against the printed 2025 forms. Found that the rental message can lead someone to omit qualifying mortgage financing fees.
- Tested: Both type checks and all 5,613 tests passed. Three foreign credit scenarios, 27 equipment sale lines, two profitable rental sales and both financing fee entries matched the hand calculations. All 581 existing return files are unchanged.
- Left or unclear: Clarify which bank charges belong in the rental entry and update its copied wording.

### 2026-12-25 21:07 - #244 - Codex (gpt-6.2-sol) - re-check
- Did: Checked the rental wording and matching input question against the requested fix. Verified that the new test uses the hand-worked rental loss, T691 rows and balance.
- Tested: npm test passed both type checks and all 5,614 tests. The diff leaves the calculation and earlier expected amounts unchanged.
- Left or unclear: Nothing in this follow-up.

### 2026-12-25 21:09 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for minimum tax and equipment sales (#244 and #241).
- Tested: My own seed 777551 gave no differences on 587 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5614 tests passed.
- Left or unclear: Nothing.

### 2026-12-26 13:19 CST - BrightTax preview (#30, PR #32) - Codex
- Merged 2bcfeea3, preserving both work logs. Updated the offline design for 77 input sections and 95 scope checks. Added five hand-worked sale examples, the minimum-tax breakdown, 23 new captures and refreshed 12 existing captures.
- Tested both type checks and all 5,615 tests with npm test. Ran tests/design.test.ts and the five design coverage checks separately. Walked all 15 examples offline in Chromium at 390, 768 and 1280 pixels, including keyboard navigation, labels, contrast, width and optional entries.
- No fixture combines a home sale with minimum tax owing. Verified home sales and the minimum-tax investment land sale separately. Foreign pensions (#251) merged after the initial pull and remain excluded as requested, along with farm land (#250). The browser stays on fixed examples pending approval.

### 2026-12-26 13:08 - #250 - Codex (gpt-6.3-astra, high) - builder
- Did: Added farm land sales, the deduction on line 25400, Forms T936 and T657 and row 87 of Form T691. Added reminders for earlier amounts, unused claims and the Saskatchewan credit.
- Tested: Both type checks and 5,658 tests passed. The 45 new tests cover the questions, amounts, sources, cent limits, losses, benefits and minimum tax. Only the expected coverage check for line 25400 failed.
- Left or unclear: Add the independent returns and review the work. When joining #251, include both 25400 and the treaty part of 25600 in the T1A check. The Saskatchewan credit still needs Form T1237.

### 2026-12-26 12:56 - #250 - Codex (gpt-6.2-sol) - independent returns
- Did: Worked six Saskatchewan farm land returns from the 2025 CRA forms. Wrote out the parcel sales, the three deduction limits, the Saskatchewan credit note, and the two minimum tax calculations through federal and Saskatchewan tax.
- Tested: npm ci, both type checks and all 29 format tests passed. The format test checks the top-level returns. A separate integer-cent script checked the six new files directly, including 1,605 amounts and six CPP month counts.
- Left or unclear: The returns are ready for the builder's engine comparison. The Saskatchewan farm and small business credit is outside the calculation scope.

### 2026-12-26 13:11 - #250 - Codex (gpt-6.3-astra, high) - builder
- Did: Updated the question to allow farm land inherited when a spouse or common-law partner died. Documented the usual cost and the election to use market value.
- Tested: Checked the full wording and a widow’s sale using the cost carried over from her spouse. Both type checks and all 5,666 tests passed.
- Left or unclear: Review is in progress. The calculation and ownership year are unchanged.

### 2026-12-26 12:53 - #251 - Codex (gpt-6.3-astra) - builder
- Did: Added foreign pensions on 11500 and treaty deductions on 25600. Included the taxable part in pension credits and splitting. Updated foreign tax credits, loss checks and minimum tax.
- Tested: Both type checks and 5,644 tests passed. I checked rounding, both partners, OAS, age amounts, benefits, loss limits, refunds, balances and returns with and without minimum tax.
- Left or unclear: The only failing test awaits the independent 25600 return. Other pensions need a confirmed treaty amount. Foreign tax on pensions, mixed U.S. histories and other 25600 deductions still need review. Combine the T1A checks with #250 at integration.

### 2026-12-26 12:50 - #251 - Codex - independent returns
- Did: Worked six 2025 Saskatchewan returns from the CRA forms. They cover the two U.S. Social Security deduction rates, OAS repayment, pension splitting, a fully taxable UK pension, German social security with medical expenses, and both foreign tax credits on U.S. dividends. Recorded each treaty deduction and the T691 calculation in the README.
- Tested: A separate exact-arithmetic script checked all 694 monetary entries, the Schedule 8 month count and the README tables. All six T691 row 95 amounts were zero. npm ci, both type checks and all 29 format tests passed.
- Left or unclear: Comparison with the foreign pension engine is pending integration.

### 2026-12-26 13:06 - #251 - Codex - reviewer
- Did: Added the independent foreign-pension oracle and coverage for T1, D1, T1032, T2209, T2036, T1A and T691. Restored the mixed-check README lost in the previous merge and recorded the three overlapping refusal reasons.
- Tested: Seeds 777561 and 777562 exited zero against 1861346. Each checked 593 hand-worked returns, 12,000 random returns and 1,200 paired elections. Both type checks and all 5,651 tests passed.
- Left or unclear: The supported cases agree. Pensions with foreign tax paid on the pension itself and other unsupported treaty situations remain outside the calculation.

### 2026-12-26 13:08 - #250 - Codex (gpt-6.3-astra, high) - builder
- Did: Added farm land sales, the deduction on line 25400, Forms T936 and T657 and row 87 of Form T691. Added reminders for earlier amounts, unused claims and the Saskatchewan credit.
- Tested: Both type checks and 5,658 tests passed. The 45 new tests cover the questions, amounts, sources, cent limits, losses, benefits and minimum tax. Only the expected coverage check for line 25400 failed.
- Left or unclear: Add the independent returns and review the work. When joining #251, include both 25400 and the treaty part of 25600 in the T1A check. The Saskatchewan credit still needs Form T1237.

### 2026-12-26 12:56 - #250 - Codex (gpt-6.2-sol) - independent returns
- Did: Worked six Saskatchewan farm land returns from the 2025 CRA forms. Wrote out the parcel sales, the three deduction limits, the Saskatchewan credit note, and the two minimum tax calculations through federal and Saskatchewan tax.
- Tested: npm ci, both type checks and all 29 format tests passed. The format test checks the top-level returns. A separate integer-cent script checked the six new files directly, including 1,605 amounts and six CPP month counts.
- Left or unclear: The returns are ready for the builder's engine comparison. The Saskatchewan farm and small business credit is outside the calculation scope.

### 2026-12-26 13:16 - #250 - Codex - reviewer checkpoint
- Did: Joined round 36 and the farm-land branch, retained both work logs, and drafted the independent Schedule 3, T657, T936, T1 and T691 checks.
- Tested: The oracle agrees with 599 hand-worked returns and 73,501 values. Both type checks and all 5,702 npm tests passed on the join. The mixed smoke run found a one-cent T1A carryover when the engine still gives an estimate.
- Left or unclear: The loss check needs both 25400 and the treaty part of 25600. Paused for the coordinator before the two full seeds and the rest of the mixed-run triage.

### 2026-12-26 13:20 - #250 - Codex - reviewer checkpoint
- Did: Worked seven exact T936, T657 and T691 cases, including a Social Security pension beside a full farm-land deduction. Refined optional rows and the concurrent land and equipment checks from the printed forms.
- Tested: Checked 181 worked values and all 599 hand-worked fixtures. A focused run against 0f39f1e compared 60 returns and 13,965 shared rows, including 706 T691 rows. Only the reported one-cent T1A integration case differed.
- Left or unclear: Both full seeds await the corrected engine ref. The box 024 amount alone cannot establish a taxable annuity component for T936.

### 2026-12-26 13:10 - #251 - Codex (gpt-6.3-astra) - builder
- Did: Clarified which war service payments to leave out, how to enter the amount tax-free in Canada and how to distinguish U.S. Social Security from employer pensions. Updated the exact wording test, the README and the pension and foreign income guides.
- Tested: Both type checks and all 5,651 tests passed, including the six hand-worked returns. The diff showed no changes to calculations or expected amounts.
- Left or unclear: The wording changes are ready for review.

### 2026-12-26 13:07 - #251 - Claude Opus 5.6 - reviewer
- Did: Reviewed foreign pensions on 11500 and the treaty deduction on 25600 at 1861346. Asked for three wording changes: leave out war service payments that are not reported, make clear the tax-free part is about Canadian tax, and keep U.S. government and military pensions apart from Social Security.
- Tested: My own calculator matched 3,030 returns through T1 row 167. 1,700 returns without a foreign pension matched main. 17 of 17 deliberate breaks were caught. All 5,651 tests passed.
- Left or unclear: The three wording changes. I did not read the treaties with India, the Philippines, Italy or the UK, or Form T1A.

### 2026-12-26 13:10 - #251 - Claude Opus 5.6 - reviewer
- Did: Checked the three wording fixes and the corrected guides at 2513a92 and approved them.
- Tested: Read every change since 1861346. No calculation or expected amount changed. Both type checks and all 5,651 tests passed.
- Left or unclear: I did not read the treaties with India, the Philippines, Italy or the UK, or Form T1A. I did not test two taxed countries while minimum tax is owed.

### 2026-12-26 13:13 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for foreign pensions (#251).
- Tested: My own seed 777565 gave no differences on 593 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5651 tests passed.
- Left or unclear: Nothing.

### 2026-12-26 13:20 - #250 and #251 - Codex (gpt-6.3-astra, high) - builder
- Did: Merged main and kept both sides of the only conflict, in WORKLOG.md. Checked line 25400 and the treaty part of 25600 together for T1A, line 25700 and loss reminders. Clarified why regular foreign pensions stay off T936.
- Tested: Both type checks and all 5,706 tests passed. With a $100 farm gain and $100 of U.S. Social Security, an $85 rental loss passes and $85.01 stops. Checked the excess reminders and the last safe cent on 25700.
- Left or unclear: Review is in progress. No existing expected amounts changed.

### 2026-12-26 13:26 - #250 and #251 - Codex - reviewer
- Did: Joined the corrected engine at 95951960, kept both work logs, and verified the combined T1A loss boundary. Updated the paired Schedule 3 check for separate non-qualified land parcels.
- Tested: Seeds 777571 and 777572 exited zero in 55.40 and 52.16 seconds. Each checked 599 hand-worked returns, 12,000 random returns and 1,200 reconciled couples. They included 4,308 and 4,287 random returns with both a farm land sale and a foreign pension. Both type checks and all 5,706 tests passed.
- Left or unclear: The engine matches the supported cases. The Saskatchewan credit on T1237 remains outside the calculation.

### 2026-12-26 13:30 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for farm land sales (#250).
- Tested: My own seed 777581 gave no differences on 599 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5706 tests passed.
- Left or unclear: Nothing.
- Did at 13:25: Applied the three requested wording fixes to the farming years, the general test and the cost of gifted or inherited land. Updated the matching test and guide.
- Tested: Compared the wording directly with the review. Both type checks and all 5,706 tests passed again.
- Left or unclear: The wording needs a recheck. No amounts or minimum tax rules changed.

### 2026-12-26 13:23 - #250 - Claude Opus 5.6 - reviewer
- Did: Reviewed farm land sales and the capital gains deduction at ed9997d against the CRA forms and guides. Asked for three wording fixes: the years that count for the two-year test, the later test for land bought before June 18, 1987, and the cost of inherited land. The new sentence about a spouse who died is right.
- Tested: 3,200 returns against my own calculator through T1 row 167, 1,200 comparisons with unknown history amounts, 587 existing returns with a parcel added, 1,700 returns without a farm land sale against main, and 19 deliberate breaks, all caught. npm ci, type checks and all 5,665 tests passed. The 3,200 returns gave the same results at 95951960.
- Left or unclear: The three fixes need a short recheck. Many retired farmers with a large gain and little other income still get no number because of the existing negative basic federal tax stop. The Income Tax Act page could not be read.

### 2026-12-26 13:28 - #250 - Claude Opus 5.6 - reviewer re-check
- Did: Rechecked 462fd200 after the wording fixes and the shared Form T1A check for lines 25400 and 25600. Approved.
- Tested: Read the three texts in the questions, test and docs. Ran 180 boundary returns one cent either side of the T1A limit, with no misses. Returns with only 25400 match ed9997d and returns with only 25600 match main. Compared 1,040 new returns (28,502 amounts) with a separate calculator, with no wrong amounts. One extra stop is an existing farm loss rule and is right. npm ci and npm test pass (5,706 tests).
- Left or unclear: Final tax on returns with line 25600 was not checked by the separate calculator. Boundary returns did not use lines 24400, 24900 or 25000. Screens were not checked in a browser.

### 2026-12-26 13:48 CST - BrightTax preview (#30, PR #32) - Codex
- Merged 6666aff4 and kept both work logs. Added foreign pension and farm land entries, the capital gains deduction and four fixed walkthroughs. Split long forms into conditional steps with saved answers. Updated the coverage table and added 45 captures, refreshing 27 others.
- Ran npm test, the focused tests/design.test.ts and node --test ui/design/coverage.test.mjs side by side. Both type checks and all 5,707 tests passed, including eight design checks. Verified all 19 examples in offline Chromium at 390, 768 and 1280 pixels. Checked labels, keyboard navigation, text contrast, horizontal fit, step counts, Back, rental ownership, partner transfers, earlier deductions and both pension branches.
- The senior farmer sold two parcels and still reported farm income. No fully retired farmer appears in the six farm land fixtures. The browser uses fixed results and cannot infer a land loss from amounts. Choose the loss check on the sale step. The two-group rental sale example has 30 short steps. Raj can review the length in the walkthrough.

### 2026-12-26 13:56 CST — #30 optional screen names

Added optional first and last names and first names for partners and children. Labels stay outside the engine and snapshot. Refreshed captures and checked all 19 samples at 390, 768 and 1280 px, including separate blank, long, accented, HTML-like and one-word family names, Back, print and reset. npm test passed 5,707 tests, the design suite passed and all nine coverage checks passed. One T4 took nine screens and 13 actions from prefilled About you through the estimate. The approved page plan and device saving follow.

### 2026-12-26 13:57 CST — #30 browser drafts

Added opt-out local drafts including names, separate samples, inline clearing and incompatible-copy handling. Tested reload, sample isolation, untick, cancel, clear and an older copy at all three widths and passed nine coverage checks. Correction to the previous count after checking individual controls: there was also one standalone No, so the baseline is 14 taps on nine screens. Page changes follow.

### 2026-12-26 14:04 CST — #30 walkthrough and review

Added province-first About you, two Your year screens, suggested slips and the full picker, ordered topics with local progress, confirmation before excluding prior amounts, Skip for now, Last checks, review links, unfinished-topic blocking and What to do next. The CRA filing dates page was checked on 2026-12-26. The browser still shows fixed examples only. All 5,707 tests, the design suite and ten coverage checks passed in parallel. Tested a parent with a T4, child care and two rentals, a province stop, an older saved copy, clearing, Back, reload and edits at 390, 768 and 1280 px. Final captures and walkthrough notes follow.

### 2026-12-26 14:05 CST — #30 approved walkthrough captures

Refreshed 95 captures and added ten for Your year, province and saving choices, old drafts, confirmation, two properties, unfinished review and next steps. Updated the generated map and README. Walked all 19 fixed samples in offline Chromium at 390, 768 and 1280 px (57 outcomes). Checked keyboard navigation, labels, contrast, overflow, sample isolation, special characters, printing, changed selections, two rentals, child care, a skipped topic, reload and clear. From the prefilled About you page through the estimate the one-job sample went from nine screens and 14 taps to eleven screens and 16 taps. What to do next is one additional tap. The final parallel run passed npm test (5,707), tests/design.test.ts and the ten coverage checks. The preview still uses fixed results only. Browser draft persistence depends on local storage access.

### 2026-12-26 14:08 CST — #30 names and common claims

Made optional first and last names the first fields on About you for every province. Your year greets once and shows dues, first-home purchases, student loan interest and the disability tax credit in the main lists. Page two offers separate RRSP and FHSA ticks under one question. Renamed the sidebar and heading to Review, added regression coverage and refreshed 39 captures.

All 19 samples reached their expected outcomes at 390, 768 and 1280 px. Checked names before province selection, reload, Back, the province stop, HTML-like names, printing, family labels, skipping, two rentals, and RRSP alone, FHSA alone and both together. The parallel run passed npm test (5,707), tests/design.test.ts and all 11 coverage checks. A repeat of npm test passed without the parallel run’s port warning. No open items for this correction.

### 2026-12-26 13:34 - #12 - Opus 5.6 (coordinator)
- Did: Recorded Raj's approval of the engine report and his choice to split the long screens. Moved PLAN.md to step 3.
- Tested: No code changed.
- Left or unclear: The report describes main at 79a4aa5. Later parts have their own checks and need adding to the report.

### 2026-12-26 13:59 - #257 - Codex gpt-6.3-astra high - builder
- Did: Added farm buildings sold with land in Classes 1, 3 and 6. Shared the rental price calculation and used the farm land deduction forms. Recorded the CRA sources and the price and fee rules.
- Tested: Both type checks and 5,738 tests passed. Checked cents, pooled costs, both farm forms, refusals, refunds and minimum tax with and without a claim. All 92,666 rows on 599 earlier returns matched main. No crashes in 2,000 large-amount cases.
- Left or unclear: One coverage test awaits the hand-worked returns. Independent review is pending. Sales with fences or other unsupported structures and a price shift on land shared by several buildings need separate checks.
- Did at 14:28: Fixed the five review points on timing, transfers, inherited costs, structures and empty Class 6 rows. Clarified the stop messages and selling costs. Restored the original worksheet order for Class 6 additions without a sale.
- Tested: Both type checks and all 5,811 tests passed. All seven farm building returns matched bf4dc1ec with no new entries. The other 605 returns and 2,000 generated cases matched main exactly. New tests caught all three deliberate breaks in T936 and the income check.
- Did at 14:36: Added the necessary-land check from Folio S3-F4-C1 paragraph 1.93 when a building price moves. Named the class share in the special cost check.
- Tested: Both type checks and all 5,812 tests passed. A shop needed only the yard. The split left the other land gain on Schedule 3 and counted both parcels on line 9924.
- Left or unclear: The fixes need a recheck. Land sold alone is unchanged for #259.

### 2026-12-26 13:55 - #30 - Opus 5.6 (coordinator)
- Did: Wrote the page plan for the screens and recorded Raj's approval of it and his choice to ask for a name.
- Tested: No code changed.
- Left or unclear: Codex Astra is building the plan into the screens. Raj still gives the final OK on the design.

### 2026-12-26 13:52 - #257 - Codex (gpt-6.2-sol, high) - independent returns
- Did: Worked six Saskatchewan farm building sale returns from the 2025 CRA forms. Added the sale calculations, settlements and T691 exemption workings for every case.
- Tested: npm ci, both type checks and all 29 format tests passed. A separate exact-arithmetic script checked 1,040 tax amounts, six CPP month counts, 265 child benefit amounts and 137 minimum-tax amounts.
- Added 2026-12-26 14:05: Worked return 07 through T691 Part 8. The full deduction leads to $1,519.16 in additional federal tax and $759.58 in Saskatchewan minimum tax.
- Tested return 07: Both type checks and all 29 format tests passed. A second exact-arithmetic calculation matched the 279 listed amounts and the CPP month count. It also checked the published T691 workings and the same sale with a zero deduction.
- Left or unclear: The coordinator confirmed that returns 01–06 match. Engine comparison for return 07 remains for integration.

### 2026-12-26 13:49 - #254 - Codex gpt-6.3-astra - builder
- Did: Added T5013 slips for limited and non-active partners, including line 12200, rent, investment income, taxes and CPP. Used the shared loss check and Forms T936, T657 and T691. Checked the CRA forms and guides with 10 ordinary lookups. No new rates. After review, extended the missing box 220 check to gross rent and rental charges. Clarified which province codes are fine and why box 212 goes on T691 row 5.
- Tested: Both type checks and all 5,766 tests passed with the independent returns and review fixes. A $100 partnership loss tipped the example into minimum tax by one cent. A $99 loss did not. I tried 1,176 pairs of large entries without a crash. The new tests cover a $9,214.64 difference, a $4,271.93 claim on line 40427 and an unsure rental loss beside a known gain.
- Left or unclear: The fixes await review. The CRA wording also allows a reading that puts box 212 on T691 row 64 or 66. Earlier partnership loss claims still stop. If a CCA claim fits only before subtracting box 212, check with the CRA.

### 2026-12-26 13:38 - #254 - Codex (gpt-6.2-sol) - independent returns
- Did: Worked six 2025 Saskatchewan T5013 returns from the CRA forms through the refund or balance owing. Recorded the T691 exemption checks, both box 212 treatments and current-year T936 amounts in the README.
- Tested: npm ci, both type checks and all 29 format tests passed. A separate exact-arithmetic script checked 803 monetary rows, four CPP month counts and the README totals. T691 row 95 was zero in all six returns.
- Left or unclear: Comparison with the T5013 engine is pending integration.

### 2026-12-26 14:12 - #254 - Codex - reviewer
- Did: Merged e3c66898 before main and added the independent T5013 calculations, boundary returns and interleaved checks. The initial runs agreed on amounts. Corrected how the checker classifies overlapping stops and recorded the form working in REVIEW.md.
- Tested: Seeds 777591 and 777592 exited zero in 54.60 and 52.16 seconds. Each checked 605 hand-worked returns, 12,000 random returns including 7,060 with a T5013, and 1,200 reconciled couples. Both type checks and all 5,764 tests passed.
- Left or unclear: Prior limited partnership loss claims on line 25100, active partners and tax shelters remain outside the amount comparison. No engine discrepancy was found in the covered cases.

### 2026-12-26 13:55 - #30 - Opus 5.6 (coordinator)
- Did: Wrote the page plan for the screens and recorded Raj's approval of it and his choice to ask for a name.
- Tested: No code changed.
- Left or unclear: Codex Astra is building the plan into the screens. Raj still gives the final OK on the design.

### 2026-12-26 14:13 - #254 - Claude Opus 5.6 - reviewer
- Did: reviewed the T5013 engine at e3c66898 against the 2025 forms and asked for two changes. Minimum tax can be missed when a slip shows boxes 117 and 040 but not 107, 110 or 220. The other boxes question refuses people with a province code beside rent. Agreed with box 212 on T691 row 5.
- Tested: my own calculator matched 5,549 estimates through row 167, after I followed the engine and main in using zero for a negative line 42 on Schedule 8 Part 5. Tried 87,000 possible answers for the highest minimum tax rule. Compared 4,000 returns without a T5013 with main and found no differences. Tests caught 17 of 18 deliberate breaks. npm ci and all 5,764 tests passed.
- Left or unclear: a test is missing for an unsure rental loss in box 151. Both changes need a builder and a second check. The CRA text allows another reading of box 212, worth up to $3,075 in my example. No CRA example was found.

### 2026-12-26 14:19 - #254 - Claude Opus 5.6 - reviewer re-check
- Did: checked the review fixes at 414a4e33 and approved them. Only the agreed changes are in. Both texts are right, and the new tests fail when the rules they cover are removed.
- Tested: 3,000 returns near the minimum tax threshold against 66,925 possible answers, with every mix of boxes 040, 107, 110, 117, 212 and 220. No minimum tax was missed on a slip that shows rent. 1,500 ordinary returns were unchanged and none were stopped. 1,227 estimates matched my calculator through row 167. npm ci and all 5,766 tests passed.
- Left or unclear: a slip with box 040 but no sign of rent still gets an estimate, which fits T4068. No CRA example confirms where box 212 goes on T691.

### 2026-12-26 14:38 CST — #30 partnership slips and deferred screens

Added T5013 from #254 to Your year, Your slips and Last checks. The employee partnership-loss sample uses the hand-worked return. Slip codes and entered boxes drive the follow-ups and the shared confirmation. The engine supplies questions and refusal text. Added the empty noScreenYet catalog list and coverage checks. Temporarily removing taxInstalments made generation fail, explicitly deferring it made the notice and coverage checks pass, then I restored its screen and regenerated.

All 20 samples passed offline at 390, 768 and 1280 px. Also tested two slips, foreign entries, the treaty question, unsupported codes and unticked statements. The parallel run passed 5,767 npm tests, tests/design.test.ts and all 13 coverage checks. Refreshed captures and added the T5013 series. Farm buildings follow when #257 reaches main.

### 2026-12-26 14:38 - #257 and #254 - Codex - reviewer
- Did: Added the round 39 farm-building calculation, both farm forms and the split-quarter cases. Kept both work logs when joining #257. For the round 38 follow-up, proved that return 1640 independently needs T2209 country details and T1206 credit adjustments, and made the checker accept either valid stop there.
- Tested: Seeds 777595, 777601 and 777602 exited zero at 11a70454 in 91.48, 92.35 and 89.51 seconds. Each checked 612 hand-worked returns, 12,000 random returns and 1,200 couples. The directed rerun at 2e953a03 compared 965,292 tax rows in 10.24 seconds with zero discrepancies. Both type checks and all 5,812 npm tests passed at 2e953a03.
- Left or unclear: The Saskatchewan T1237 credit and combined T2125 and farm operations remain outside the estimate. The separate check uses confirmed inputs and does not audit question wording.

### 2026-12-26 14:42 - #257 - Codex gpt-6.3-astra high - builder recheck
- Did: Added the connected land sale and limited class cost checks from Folio S3-F4-C1 paragraphs 1.88 and 1.90. Clarified when to split a parcel. No calculation changed.
- Tested: Both type checks and all 5,815 tests passed. Covered both review examples, the cent on each side of the limits, a sole building, shared classes, ordinary purchases and missing or negative answers.
- Left or unclear: The two checks need review. The fence wording for extra land follows in #259.

### 2026-12-26 14:44 - #257 - Claude Opus 5.6 - coordinator fix
- Did: Made the one-line change from reviewer re-check 3. The class cost check (Folio S3-F4-C1, 1.90) now shows whenever something is left in the class and the price can matter, even if the sold building was an ordinary purchase.
- Tested: Added the reviewer's kept shed example. No calculation changed. Type checks and all 5,815 tests passed.
- Left or unclear: The reviewer looks at this line before the merge.

### 2026-12-26 14:52 - #259 - Codex gpt-6.3-astra high - builder
- Did: Added farm structures sold with land. Kept machines and fixed structures separate on the form and counted them together once per class. Only buildings can take part of the land price. Documented the old fence questions and CRA checks.
- Tested: Both type checks and 5,832 tests passed. Checked minimum tax with and without a deduction. All 94,878 rows on 612 existing returns matched 37f1512d, as did 2,000 more cases without a sale. No crashes in 3,000 large Class 8 cases.
- Left or unclear: One coverage test awaits the hand-worked returns. Independent review is pending. The guides leave placement open for fixed non-buildings. The checklist explains Area E and Class 8 additions in Area B.

### 2026-12-26 14:31 - #262 - Opus 5.6 (coordinator)
- Did: Recorded Raj's approval of the screen design. Split the real app into four tasks: the engine in the page, one T4 from start to estimate, the other slips and claims, and typing real returns into the page to compare.
- Tested: No code changed.
- Left or unclear: The first task has started. The design merges once its screens cover T5013 slips and farm buildings.

### 2026-12-26 14:23 - #257 - Claude Opus 5.6 - reviewer
- Did: Reviewed farm buildings sold with land at bd099733 against the CRA forms and guides. Asked for five fixes: sale timing asked when it cannot matter, inherited property refused, no question about an inheritance or gift, fences or dugouts not stopped, and an empty Class 6 row accepted. The CRA text supports taking selling costs off once after the deemed price.
- Tested: 5,200 returns against my own calculator, 4,053 with amounts through T1 row 167 and no differences. 2,000 more against main with the sale rewritten as income and land gains, including benefits. 2,000 returns without a building sale against main, with seven status differences on an empty Class 6 row. 18 deliberate breaks, 16 caught. npm ci and type checks passed, 5,744 tests passed and the expected coverage test failed.
- Left or unclear: The five fixes need a recheck. Screens, business equipment beside a building sale and the later T5013 join were not checked. Main has the same fence gap for land sold alone.

### 2026-12-26 14:30 - #257 - Claude Opus 5.6 - reviewer re-check
- Did: Rechecked 11a70454 after the five fixes and the join with main and T5013 slips. Approved.
- Tested: Read each new text as the daughter, the widow, the farmer with two sale dates, the fenced quarter and the ordinary farmer. 983 building sales and 690 with a T5013 matched my own calculator, including minimum tax and T936. 99 returns were checked one cent either side of the T1A limit. All seven hand-worked returns match. 2,006 returns without a building sale match main exactly. npm ci, type checks and all 5,811 tests passed.
- Left or unclear: Screens were not checked. T5013 slips with dividends, foreign income or a non-active partner were not tried with a building sale. Fences on land sold alone stay in #259.

### 2026-12-26 14:39 - #257 - Claude Opus 5.6 - reviewer re-check 2
- Did: Checked 2e953a03 against Folio S3-F4-C1, paragraphs 1.86 to 1.94. The land statement follows 1.93. Asked for two statement fixes: land sold by a connected person (1.88) and market value in the class share (1.90).
- Tested: The statement appears exactly when a price moves, one cent either side. 388 returns with one quarter split into two entries matched my own calculator, including T657, T936 and minimum tax. 4,213 earlier returns gave the same answers as 11a70454. Type checks and all 5,812 tests passed.
- Left or unclear: The two fixes need a recheck. Extra land with fences gets through until #259. Rental sales may need the same check for land a connected person sold. Screens were not checked.

### 2026-12-26 14:43 - #257 - Claude Opus 5.6 - reviewer re-check 3
- Did: Checked cbd00c86. Both statements use the agreed wording. Asked for one more fix: my suggested condition hid the class cost statement (1.90) when the limited building was one the farmer kept.
- Tested: When each statement appears, one cent either side for 1.88, and what a no and a blank do. 4,692 earlier returns gave the same answers. Type checks and all 5,815 tests passed. The one-line fix type-checks and only the test that expects the old condition fails.
- Left or unclear: The one-line fix needs a quick look. Fences stay in #259. Screens were not checked.

### 2026-12-26 14:44 - #257 - Claude Opus 5.6 - reviewer re-check 4
- Did: Checked 37f1512d. The class cost statement now also shows when a building kept in the class may be limited. Approved.
- Tested: The new test fails with the old condition. 4,692 earlier returns gave the same answers. Type checks and all 5,815 tests passed.
- Left or unclear: Fences on extra land stay in #259 and should be in before release. Rental sales may need the connected land check. Screens were not checked.

### 2026-12-26 14:48 CST — #30 farm buildings and preview coverage

Merged main through 38e179c5 and regenerated the preview. Added the shop and fixed grain bin returns, a parcel link and extra land option, acquisition questions before confirmations, and conditional class, timing, earlier gain, connected sale and necessary land checks. The preview asks for worksheet comparisons where a combined or allocated balance would require tax calculations. Updated captures and the table. Fences and other structures remain outside this change (#259).

All 22 samples reached the expected results offline in Chromium at 390, 768 and 1280 px. Checked keyboard navigation, labels, contrast, overflow, Back, two parcels, property retained and gift or inheritance follow-ups. The parallel checks passed 5,816 tests under npm test, the separate design test and all 14 manual coverage tests. The CI test previously compared the entire snapshot. It now checks missing sections and scope questions. Run node ui/design/generate.mjs --check separately to compare the exact snapshot. The explicit noScreenYet list is empty.

### 2026-12-26 14:47 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for T5013 slips and farm buildings (#257).
- Tested: My own seed 777605 gave no differences on 612 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5815 tests passed.
- Left or unclear: Nothing.

### 2026-12-26 14:49 - #30 - Claude Opus 5.6 - coordinator, design merge
- Did: Looked at the new farm building screens and merged the approved design. Raj approved the design on 2026-12-26.
- Tested: Type checks and all 5,816 tests passed after joining main. The preview matches the engine's current questions exactly (82 sections, 95 scope checks).
- Left or unclear: Fences and similar structures get their screens with #259. The preview does no tax math. The app is #262.

### 2026-12-26 14:56 CST - #262 - Codex GPT-6.3 Astra - builder
- Did: Joined main through c8db8491, built a single offline HTML test page and added the answer adapter, live engine questions, page and box links, draft storage and results for the screens. Documented how to open the file and connect the entry pages in ui/app/README.md.
- Tested: npm run app:check, npm run app:build and npm test passed. All 6,491 tests passed, including comparisons of entries and engine results for all 612 hand-worked returns. The tests caught all 26 isolated adapter mistakes. A lower farm building price reopened both pages and required each new statement. Chrome opened the local file at 375 px, showed the expected $7,004.09 balance owing for 04-middle and blocked connection, frame, script and image probes.
- Left or unclear: App 2 replaces the one invented example with the entry pages. It must supply all current controls, mark only statements seen and use the edit path to clear old results. Future engine sections and fields, including #259, need the same coverage checks.

### 2026-12-26 15:25 CST - #263 and #262 review - Codex GPT-6.3 Astra - builder
- Did: Replaced the sample with the offline Saskatchewan T4 flow, from Welcome through What to do next. Fixed the seven App 1 review findings. The adapter owns the T4 form, keeps confirmations tied to what was reviewed and protects saved copies. The full question and topic review is in ui/app/REPORT.md.
- Tested: All 6,521 tests and type checks passed, including 612 hand-worked returns. The tests caught all 31 deliberate mistakes. Chrome opened the local file at 390, 768 and 1280 px. Six typed returns matched the expected lines and totals. A seventh with box 10 changed to QC stopped without an amount. Checked keyboard entry, doubled text, Back, error links, edits, reload, reopening, clearing, two tabs and failed saves.
- Left or unclear: Double-click ui/app/dist/BrightTax.html. Only T4s can be entered. Other selected topics, including requests for separate benefits, stop the estimate. Chrome was tested with temporary profiles. Other browsers and a screen reader were not tested.

### 2026-12-26 15:55 CST - #263 App 1 and App 2 review - Codex GPT-6.3 Astra - builder
- Did: Rechecked all 95 questions and the T4 labels against the sources in ui/app/REPORT.md. Added the foreign property question for everyone, checks for CPP elections, options and GST370, a box 29 stop and the box 85 claim choice. Named excluded credits, locked and verified device writes, kept the marked CRA link, used neutral checklist bullets and added form names. The existing test job now checks Chrome without an extra package.
- Tested: The local job commands passed in about 20 seconds, including all 6,534 tests, 612 return comparisons and Chrome from the rebuilt ui/app/dist/BrightTax.html. Six typed returns matched. The Quebec variant stopped. The $18,000 wage example showed the expected $540.12 refund with the line 45200 exclusion. Tested a second tab holding the lock and caught all 31 original mistakes plus the eight missed in review.
- Left or unclear: Only the Saskatchewan T4 path is available. Without Web Locks, the app warns to use one tab and verifies the write but cannot make concurrent writes atomic. Tested locally on Chrome. Hosted CI and independent review are pending.

### 2026-12-26 15:02 - #258 - Codex GPT-6.3 Astra - builder
- Did: Applied rental selling costs once after Calculation A sets the building price. Shared the farm price checks and wording. Added checks for connected land sales, limited costs on sold or retained buildings, extra land and necessary land kept. Updated both guides and the README.
- Tested: Read T4036, T4037 and Folio S3-F4-C1 and visually checked the 2025 forms. Reproduced the four examples on c8db8491. All 4,885 unaffected comparisons matched. Both type checks and all 5,822 tests passed, including fee and price limits, missing confirmations, balance owing and minimum tax.
- Left or unclear: Keeping part of the necessary land needs CRA guidance. Independent returns, the join with #259 and review remain. The separate mixed check still expects the old refusal.

### 2026-12-26 15:06 - #258 - Codex - independent returns
- Did: Worked six Saskatchewan rental sale returns from the 2025 CRA forms through settlement. Documented why selling costs come off once after the deemed price, the yard-only calculation and the minimum-tax carryover.
- Tested: npm ci, both type checks and all 29 format tests passed. Separate exact arithmetic checked 874 listed amounts, six Schedule 3 answers and 190 T691 amounts. Cases 01–05 owe no minimum tax and case 06 has $9,539.96 of additional federal tax and $4,769.98 of Saskatchewan minimum tax.
- Left or unclear: Engine comparison remains for integration.

### 2026-12-26 14:40 - #259 - Codex - independent returns
- Did: Worked six Saskatchewan farm structure sale returns from the 2025 CRA forms through settlement. Documented the yard split, the T1175 equipment and structure proceeds, and the T691 exemption in the README.
- Tested: npm ci, both type checks and all 29 format tests passed. A separate exact-arithmetic calculation checked 1,026 listed amounts, six CPP month counts and 138 T691 amounts. T691 row 95 was zero in all six cases.
- Added 2026-12-26 14:57: Worked return 07 with a qualified Class 8 silo and farmland. The $283,637.00 capital gains deduction leaves $1,618.67 in additional federal tax and $809.34 in Saskatchewan minimum tax. Recorded the carryover available in 2026 and the $9,003.99 balance.
- Tested return 07: npm ci, both type checks and all 29 format tests passed. Separate exact arithmetic matched all 277 listed amounts, the CPP month count and the T691 workings through Part 8.
- Left or unclear: The coordinator confirmed that returns 01–06 match. Engine comparison for return 07 remains for integration.

### 2026-12-26 15:08 - #259 - Codex - reviewer
- Did: Added independent Class 6 and 8 farm structure checks, including the building share, equipment in the same pool and minimum tax. Kept the engine at 0b4dc061 and joined the seventh return from 5ee4423c. Scheduled separate case streams across up to eight workers while preserving report order.
- Tested: Seeds 777611 and 777612 exited zero in 59.30 and 46.80 seconds with Node 26.10.0. Each included 619 hand-worked returns, 12,000 random returns and 1,200 reconciled couples. The seed 777611 replay took 42.59 seconds versus 57.60 seconds on the original five-worker schedule. Every comparison field matched. Both type checks and all 5,841 npm tests passed.
- Left or unclear: The T1237 credit and unsupported property classifications remain outside the amount check. Timing varied with other workload on the computer.

### 2026-12-26 15:15 - #259 - Codex gpt-6.3-astra high - builder recheck
- Did: Applied the six review fixes for fence qualification, wells, grain bins, inherited costs, rented parcels and items kept. Ask about extra land whenever a building sells below both limits, even if the whole parcel shows no gain.
- Tested: Both type checks and all 5,847 tests passed. All 96,204 rows on 619 saved returns, including all seven structure returns, and 1,600 generated cases matched 5ee4423c. No calculation changed.
- Left or unclear: The guides leave the price of the drilled well itself open. The help sends that case to the CRA. The design preview still uses earlier building wording and the old land gain check. Independent recheck is pending.

### 2026-12-26 15:09 - #259 - Claude Opus 5.6 - reviewer
- Did: Reviewed farm structures sold with land at 0b4dc061 against the CRA forms, guides and folio. Asked for six text fixes: an unsure fence seller with no way forward, wells, grain bins, "original cost" for an inheritance, land rented out, and items kept from a parent. No calculation needs to change.
- Tested: 4,078 returns matched my own calculator through T1 row 167. 940 matched main with the sale rewritten as income and land gains, including benefits. 1,600 random and 612 hand-worked returns without a structure match main except for wording. All seven hand-worked structure returns match. 16 of 16 deliberate breaks were caught. npm ci and type checks passed, 5,839 tests passed and the expected coverage test failed.
- Left or unclear: The six fixes need a recheck. The guides do not say how to treat the part of the price for a drilled well whose cost was deducted. Screens and T5013 slips with a structure sale were not checked.

### 2026-12-26 15:17 - #259 - Claude Opus 5.6 - reviewer
- Did: Rechecked 5ee4423c to 8990c0c3 and approved it. All six text fixes are in. The well help and the wider "only the land needed" statement are right.
- Tested: 4,400 random returns, 618 hand-worked returns and 1,600 returns without a structure kept the same amounts, status and stop codes. The statement appeared exactly when it should in 25 cases, including one cent either side of each limit, one and two parcels and lone structures. Type checks and all 5,847 tests passed.
- Left or unclear: The guides do not say how to report the price of a drilled well. The design preview still has the old building wording and land gain check. T5013 slips with a structure sale were not checked.

### 2026-12-26 15:19 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for farm structures (#259).
- Tested: My own seed 777615 gave no differences on 619 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5847 tests passed.
- Left or unclear: Nothing.

### 2026-12-26 15:23 - #258 - Codex GPT-6.3 Astra - builder, join with #259
- Did: Joined main at 112837cb, including farm structures. Only a building starts Calculation A. Every item counts in the class share. The farm and rental checks now both say “No item in this class”. Kept both work logs.
- Tested: npm ci and npm test passed, including both type checks and all 5,859 tests. Compared 622 farm returns with main and 1,186 rental cases with 217d5349, including all six rental price returns. All results matched. The only question change was “building” to “item” for rentals.
- Updated 2026-12-26 15:24: Clarified the capital cost of inherited or gifted items kept in a rental class. Updated the refusal and guide. Added a full wording test. Both type checks and all 5,860 tests passed. Repeated both comparisons and found only the approved wording changes.
- Left or unclear: Independent review remains.

### 2026-12-26 15:31 - #258 - Codex - mixed check
- Did: Updated the independent rental-sale checker to deduct selling costs after Calculation A. Added cent boundaries, pooled and empty classes, co-owner sales, split land, equipment, farming, benefits and minimum tax.
- Tested: Seeds 777621 and 777622 at e2b407ce ran in 32.53 and 36.18 seconds with zero differences. Each checked 625 hand-worked returns, 12,000 random returns, 6,080 directed cases and 1,200 couples. Both type checks and all 5,860 npm tests passed.
- Left or unclear: The checker tests calculation and refusal codes. The wording and display of the sale statements are part of the separate #258 review.

### 2026-12-26 15:43 - #258 - Codex GPT-6.3 Astra - builder, review fixes
- Did: Used the same Calculation A prices for validation and the worksheet. An unchanged price keeps the original selling-cost message. For Calculation A, the land loss check appears only for a loss after the adjustment and selling costs. Clarified the owner’s share, costs of items kept and sold, separate structures and extra land.
- Tested: Reproduced all four review cases and checked the full wording. npm ci, both type checks and all 5,864 tests passed. Compared 625 hand-worked returns, 576 additional farm cases and 1,152 additional rental cases with e2b407ce. All amounts and farm questions matched.
- Left or unclear: Independent recheck remains. The farm wording is unchanged.

### 2026-12-26 15:36 - #258 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed the rental building sale change at e2b407ce against the 2025 forms, guides and folio. Requested changes to the no-movement selling-cost stop, adjusted land-loss question, shared class cost help and separate reporting of excess land and structures.
- Tested: 3,000 independent calculator cases, 1,770 controls against main including 214 farm cases, 417 benefit comparisons, all six fixtures and 12 deliberate breaks. npm ci, both type checks and all 5,860 tests passed.
- Left or unclear: Four fixes need recheck. Browser screens and independent benefit rates were outside the checks. The sources reviewed leave the partly retained necessary-land case and mortgage payoff penalty open.

### 2026-12-26 15:46 - #258 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked the four fixes from e2b407ce to a703d994 and approved. Confirmed both callers use the same Calculation A arithmetic.
- Tested: 74 directed cases, the original 3,000 returns and 1,770 controls including farm prompts, both type checks and all 5,864 tests.
- Left or unclear: Browser rendering was outside this recheck. The farm class wording is the separate follow-up recorded above.

### 2026-12-26 15:52 - #272 - Codex GPT-6.3 Astra - builder
- Did: Shared the rental class statement with farms. It now covers anyone the farmer did not deal with at arm’s length. The farm class cost help asks for the owner’s share and explains what to confirm for gifts and inheritances.
- Tested: npm ci, both type checks and all 5,865 tests passed. All 625 hand-worked results matched baccf1e4, including 97,132 lines. All 72 rental prompts matched. Only the class statement and class cost help changed across 222 farm prompts. The farm land check caught the first cent of loss after the price moved.
- Left or unclear: The acquisition question and its follow-up still name only relatives and connected businesses. Reported those and other wording to the coordinator for separate review.

### 2026-12-26 15:53 - #272 - Codex GPT-6.3 Astra - builder, acquisition wording
- Did: Updated the shared acquisition question and confirmation for farm buildings and structures. Both now include anyone the farmer did not deal with at arm’s length. Updated both guides and tests for the full wording.
- Tested: Both type checks and all 5,865 tests passed. All 625 hand-worked results matched 9c9c2b88 and baccf1e4, including 97,132 lines and one stop. Compared with 9c9c2b88, only the two approved texts changed across 222 farm prompts. All 72 rental prompts matched.
- Left or unclear: Independent recheck remains. Other wording is in a separate issue.

### 2026-12-26 15:49 - mixed check - Opus 5.6 (coordinator) - reviewer
- Did: Checked and merged the mixed check for rental price changes (#258).
- Tested: My own seed 777625 gave no differences on 625 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 5864 tests passed.
- Left or unclear: Nothing.

### 2026-12-26 16:03 CST - #263 after joining main - Codex GPT-6.3 Astra - builder
- Did: Rebuilt the last working file first. Added the farm structure choice and live farm and rental sale questions. Reviewed all 95 scope questions, amended the picker for the changed capitalGainsDeduction exception and documented the required checks in CONTRIBUTING.md.
- Tested: The three type checks, all 6,598 tests including 625 round trips, Chrome on the rebuilt local file and 33 plus eight isolated mistakes passed. With the #272 engine wording in a temporary copy, 734 app tests and Chrome passed too.
- Left or unclear: Only T4 slips can be entered. The new picker wording requires fresh confirmation. The coordinator handles the join with #272 and review.

### 2026-12-26 15:57 - #272 - Codex gpt-6.2-sol high - reviewer
- Did: Approved the farm-sale wording at f73968a9 against T4002, T4036 and Folio S3-F4-C1, with five seller scenarios.
- Tested: 625 hand-worked returns, 469 controls, the class-price and adjusted land-loss boundaries, farm and rental prompt comparisons, both type checks and all 5,865 tests.
- Left or unclear: Browser rendering was outside this review. The first-year purchase wording is tracked in #274.

### 2026-12-26 15:08 CST - #262 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed App 1 at 4fc1038459a6e42d1f7996a4856ed68c5602868d and requested changes for input completeness, hidden answers, confirmation provenance, draft preservation and coverage.
- Tested: 82 section probes, 612 independent round trips, changing farm/rental/dependant/benefit wording, build and file-origin CSP in Chrome, npm failure propagation and 12 isolated app mutations.
- Left or unclear: Fix and re-review the seven findings. App 2 entry and save screens were outside scope. Browser verification covered Chrome only.

### 2026-12-26 15:38 CST - #263 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed the combined App 1 and App 2 commit 54e4243197cbb83e117de54bc84405deaa037f41 and checked all 95 scope rows against the live engine and picker.
- Tested: Seven App 1 regression groups, 6,521 tests, 12 isolated mutations, five invented employee routes and 760 lines in Chrome, file CSP, history and device storage.
- Left or unclear: Fix and re-review the scope coverage, T4 code routing, result disclosure, concurrent writes, outside navigation and required-check gaps. Browser verification covered Chrome only.

### 2026-12-26 16:02 CST - #263 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked the six App 1 and App 2 findings at 9f863f0359f3121dbd5cbc274cd96505e3b8f59e and approved the pinned fixes.
- Tested: All 95 scope rows, the full picker, the T4 labels and Box 29 stop, Box 85, concurrent saving, government links and CSP, 6,534 tests, five Chrome routes and 760 displayed lines, all eight prior mutations, and required-job failure propagation.
- Left or unclear: Main alignment and a green hosted required check for the merge head. Local browser verification covered Chrome.

### 2026-12-26 16:03 - #274 - Codex GPT-6.3 Astra - builder
- Did: Updated the self-employment exception, purchase and earlier ownership checks, equipment sale price check and inventory help. Documented the stricter BrightTax limit and worked examples. Kept the inheritance and built-item wording.
- Tested: npm ci, both type checks and all 5,865 tests passed. All 625 hand-worked results, including 97,132 lines and one stop, matched c59dcf04. Checked all 95 scope questions, applicable section prompts and 24 extra cases with both an equipment purchase and a sale. Only approved wording changed.
- Left or unclear: Independent review remains. The app team needs the updated selfEmployment bullet for #263.

### 2026-12-26 16:06 CST - #263 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed the UI and CONTRIBUTING.md changes from 9f863f03 to 4c2329c92feaee02dbc6962fb3b0ba815b7a7b18 and approved the main-aligned commit.
- Tested: 657 focused tests, three independent probes for old saved answers and farm and rental confirmations, and the successful hosted test job on draft PR #275.
- Left or unclear: No blockers within the requested scope. Farm and rental entry screens remain outside this T4 release.

### 2026-12-26 17:42 - #274 - Codex GPT-6.3 Astra - builder, review fix
- Did: Joined main and clarified when a previous owner counts, including a partnership. Compared the selfEmployment question with the app topics, named the sellers in the help and updated the reviewed copy and report.
- Tested: npm test passed all three type checks and 6,600 tests. The app build and browser checks passed. All 625 hand-worked returns matched b1cb86a0 across 97,132 lines and one stop. Checked all 95 scope questions and 24 extra purchase and sale cases.
- Left or unclear: Independent review of the wording and app update remains.

### 2026-12-26 16:09 - #274 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed efc64fbf against the issue contract and CRA sources. Requested clarification so independent earlier partnership ownership does not fail the purchase confirmation.
- Tested: 625 hand-worked returns, 270 controls, 95 scope questions and applicable section prompts, both type checks and all 5,865 tests. Reproduced the app’s expected scope-copy mismatch on latest main.
- Left or unclear: Recheck the shared wording and the app’s reviewed selfEmployment question after the join. Browser rendering was outside this review.

### 2026-12-26 17:44 - #274 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked the shared purchase wording, app scope review and join at a10f8dbe. Approved.
- Tested: Three text variants, four purchase confirmation paths, 895 response comparisons, 6,600 tests, the app build and Chrome browser suite.
- Left or unclear: No open findings in the recheck.

### 2026-12-26 18:04 - #278 - Codex GPT-6.3 Astra - builder
- Did: Added foreign pension tax to T2209, T2036 and T691 by country. Kept tax withheld separate from the final tax that counts. Updated the app fields, prompts, scope review and guides. Checked the saved forms and used ten web lookups including a repeated folio request.
- Tested: npm ci, all three type checks, 6,619 tests, the app build and browser checks passed. All 625 existing returns matched cc41e47f, including 97,132 lines, 4,253 checklist items and one stop. Compared 95 scope questions and 805 existing prompts allowing the approved edits. Checked the new prompts and 72 blank and zero controls.
- Left or unclear: Independent hand-worked returns, review and mixed check remain. BrightTax stops regional pension tax and splits it cannot allocate. Only the CRA can settle the difference between T691 Part 4 row 2 and folio 1.71. The guide explains when it matters.

### 2026-12-26 18:00 CST - #278 - Codex - hand-worked returns
- Did: Worked all eight examples and the four requested variants from the 2025 CRA forms. T2209 notes 1 to 4 are checked for all twelve. Recorded the printed and online row references for 40500, the T691 Part 4 row 2 wording difference and the optional omission of T2036 when the federal credit uses all foreign tax.
- Tested: Validated 1,216 fixture rows for structure and checked credit limits, settlements and applicable minimum-tax carryover with a second exact calculation. Verified that test discovery selects none of the twelve pending files. All 6,600 npm tests passed.
- Left or unclear: After the build joins, remove the .pending suffix and compare the twelve returns with the engine. The printed T691 and folio descriptions could diverge if a taxed country also has untaxed income and the special credit income limit affects minimum tax.

### 2026-12-26 18:18 CST - #278 - Codex gpt-6.2-sol high - mixed check
- Did: Joined #278 at 54e0588c to cc41e47f on the round 42 branch. Extended the independent oracle from the printed 2025 CRA forms and the issue contract. Added pension withholding to one third of the random returns.
- Tested: Seeds 777631 and 777632 checked 42,300 cases between them, including 24,000 random returns, with 637 hand-worked fixtures checked per seed. All 6,643 npm tests and three type checks passed. The first pass found 121 cases per seed where two independent pension-split stops applied and the oracle and engine named different stops. The verified runs had zero amount, status, benefit, invariant or couple differences.
- Left or unclear: The approved calculation uses printed T691 Part 4 row 2. The CRA folio's wording could differ when a taxed country also has untaxed income. The review records the circumstances.

### 2026-12-26 18:30 CST - #278 - Codex GPT-6.3 Astra - builder, review fixes
- Did: Joined mixed round 42 at 4cd7c781. Limited the transfer stop to pensions on 43300. Clarified national tax, U.S. citizenship, rounding, different tax years and older answers. Errors now point to the visible box when a tax amount is left over. The app reads the changes from the engine. Its reviewed scope text did not change.
- Tested: npm ci, npm test (6,648), app build and browser checks passed. Chrome timed out once under parallel load and passed on retry. All 625 earlier returns matched cc41e47f across 97,132 lines, 4,253 checklist items and 805 prompts apart from approved text. Another 624 cases without pension tax and 72 blank or zero controls matched. Added split, withholding, refund, treaty and rounding tests.
- Left or unclear: The checker will update the mixed oracle for the narrower split stop. Independent re-review remains.

### 2026-12-26 17:50 CST - #264 - Codex - hand-worked app slips
- Did: Added three 2025 Saskatchewan returns for mixed slips, T4E only, and T5 with T3 only. Committed the form workings at b2b1d35f before running the engine. The first comparison exposed a missed dividend-credit add-back in T2209 note 4 and showed that unused T1 lines 25700 and 41600 are blank for the two no-T4 returns. Reworked the credit from the form and recorded the correction at 1f27df4a.
- Tested: Checked the slip amounts and settlements again with exact fractions. The final comparison found no engine amount differences. The mixed return owes $1,503.68, the T4E-only return gets $1,089.32 back, and the T5/T3 return owes $4,970.51. All 6,605 npm tests passed.
- Left or unclear: The fixtures cover the engine results. The new app entry screens are outside this task.

### 2026-12-26 17:59 CST - #264 App 3 batch A - Codex GPT-6.3 Astra - builder
- Did: Built one slip flow for T4, T5, T3 and T4E, plus RRSP contributions, live investment checks, a nil-return path and version 2 draft migration. Joined main at cc41e47f and the three hand-worked returns at 59507de7. Rebuilt ui/app/dist/BrightTax.html.
- Tested: All three type checks and 6,629 tests passed, including 628 round trips and 12 comparisons of parsed inputs through production controls. Chrome matched 18 returns, stopped without an amount for Quebec employment and royalties, and checked middle removal, migration, reload and keyboard use. The local job took 17 seconds. All 43 isolated mistakes were caught in 38 seconds.
- Left or unclear: Independent review remains. Other topics still block, including separate medical, donation, tuition, benefit and family entries. Chrome was checked at three widths. No separate screen reader audit.

### 2026-12-26 18:10 CST - #264 - Codex - hand-worked app claims
- Did: Added two Saskatchewan returns for the second app batch. The employee return combines payroll and receipt donations, medical premiums, tuition, the Canada training credit and student loan interest. The T5-only return exercises the ordinary age rule for someone turning 19. Committed the tax and benefit workings at 1e3821ca before running the engine.
- Tested: The employee gets a $1,897.55 tax refund and $679.00 in ordinary groceries benefits. The younger filer has a nil tax balance and $222.50 in ordinary groceries benefits. A separate exact-arithmetic pass checked the dates and amounts. All 6,604 npm tests passed and the comparison required no changes to expected numbers.
- Left or unclear: The fixtures cover the calculation and benefit results. App entry screens are outside this task.

### 2026-12-26 18:19 CST - #264 App 3 batch A review fixes - Codex
- Did: Reopened affected Last checks, required the numbered groups on each slip, added T3 and T5 report-code safeguards and showed joint help only after Yes. Added an unticked-statement warning, exact links and one copy of each reason.
- Tested: The three type checks and 6,630 tests passed. The parallel build and Chrome run passed the hand-worked cases and the new 390 px review routes, including the minor, amendments, cancellation and a saved tick after reload.
- Left or unclear: Independent recheck remains. The claims branch will take these changes too.

### 2026-12-26 18:28 CST - #264 App 3 batch A recheck - Codex
- Did: Moved drafts to version 4. Reopened all conditional Last checks on version 2 upgrades, kept version 3 copies untouched and made the four other-box exceptions visible before Yes and No.
- Tested: Built main at cc41e47f and upgraded a real draft after editing T4 box 44 from $5 to $15. The stale GST/HST rebate answer cleared, the entries stayed and the notice appeared. All three type checks, 6,630 tests, the build and Chrome passed in 25 seconds.
- Left or unclear: Independent recheck remains. Batch B will use the same upgrade.

### 2026-12-26 18:11 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed batch A at 7cd958e652f51e09bed867c7536c03a3230a69d2 against main, including the 95 scope questions, the slip instructions and the saved draft change.
- Tested: npm test (6,629 passed), the app build, the repository Chrome run, six additional hand-worked Chrome routes with direct-engine ledger comparisons, and independent confirmation, editing, storage and CSP probes.
- Left or unclear: Fix stale Last checks answers, the slip confirmation gate and report-code handling. No standalone reordering control was available to exercise.

### 2026-12-26 18:25 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked batch A at 77dc5515510c9e9d96996fb6eb7fd59a106e6423 against the previous review and the owner’s follow-up decisions.
- Tested: npm test (6,630 passed), the app build, the repository Chrome check, and independent click-and-key routes for scope edits, old T5 and RRSP drafts, 390 px slip review and two tabs.
- Left or unclear: Invalidate unverified topic answers in previous drafts and put the other-box exceptions beside Yes and No.

### 2026-12-26 18:31 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Verified the final migration and visible slip instructions.
- Tested: All 6,630 tests, the app build, the Chrome check and an independent typed 01-mixed run. All 191 hand-worked ledger entries matched, with $1,503.68 owing.
- Left or unclear: No blockers in this recheck.

### 2026-12-26 18:42 CST - #264 - Codex - hand-worked family returns
- Did: Added three 2025 Saskatchewan family returns with a partner amount, an eligible-dependant claim, family medical expenses and the dated benefit estimates. For the common-law case, the lower-taxable-income filer claims both children initially and can transfer $7,704.00 through SK(S2). The Saskatchewan guide permits one initial line 58210 claimant. Committed the workings at 73228842 before running the engine.
- Tested: Independently checked all three settlements and the benefit payments with exact arithmetic. The comparison agreed without changes to the expected numbers. Refunds were $3,138.92, $2,722.27 and $3,838.28. All 6,636 npm tests passed.
- Left or unclear: The partner's transfer is documented alongside the common-law fixture. The three fixtures cover the selected filers' returns and the requested benefits.

### 2026-12-26 18:50 CST - #264 - Codex - hand-worked family transfers
- Did: Added returns 04 and 05 and worked both spouses' transfer worksheets. Return 04 claims the spouse amount alongside the $15,408.00 transfer of the Saskatchewan child amount. Return 05 transfers $4,739.69 federally and $5,886.69 in Saskatchewan. Committed the expected amounts at 4ac305bb before running the engine.
- Tested: Independently checked 639 fixture entries, including the transfer calculations and the dated benefit amounts. The first comparison exposed uncapped EI inputs in return 05. Applied the T4 and T2204 annual caps at 7115c3e3 and listed every affected amount in the README. The final refunds are $4,219.64 and $1,491.60. All 6,640 npm tests passed.
- Left or unclear: No engine differences remain. The README shows the transferring spouses' calculations and the fixtures cover the receiving spouses' returns.

### 2026-12-26 18:38 CST - #278 - Codex gpt-6.2-sol high - mixed check recheck
- Did: Joined the review fixes at ee403d98 and limited the oracle transfer stop to pension income in the foreign credit calculation. Sampled withholding that does not qualify for the credit in the linked couples.
- Tested: Seeds 777633 and 777634 reconciled 1,200 couples apiece and checked 42,321 cases plus 637 hand-worked fixtures per seed. All three type checks and 6,648 npm tests passed. The verified runs had zero differences.
- Left or unclear: The initial differences were the visible gross pension error field and an unrelated oracle stop on case 1715. The CRA worksheet supports the candidate refund of $10,872.81 and a zero medical supplement. Both checker expectations were corrected and rerun.

### 2026-12-26 18:39 - #278 - Opus 5.6 (coordinator) - reviewer
- Did: Joined the foreign pension change, its twelve hand-worked returns, the app's first slip batch and mixed check round 42, and checked them together.
- Tested: My own seed 777635 gave no differences on 640 hand-worked returns, 12,000 random returns, the directed returns and the couples. All 6,678 tests and the browser check passed.
- Left or unclear: The app does not offer the foreign pension topic yet. It will need a way to clear a hidden amount. Only the CRA can settle T691 Part 4 row 2 against folio 1.71.

### 2026-12-26 18:22 - #278 - Claude Opus 5.6 - reviewer
- Did: reviewed foreign pension tax at 54e0588c against the printed T2209, T2036, T691, T1032, T1, 5000-D1 and SK428, folio S5-F2-C1, IT-506 and the Canada-U.S. treaty. Requested changes. The numbers are right. Four must-fixes: the statement that ignores Canadian tax, the U.S. 15% message that rejects correct withholding over cents, the wording that wrongly stops U.S. citizens, and the pension splitting stop when no foreign tax counts.
- Tested: 2,600 returns against my own calculator, with 2,389 equal to the cent, 181 predicted stops and 30 invalid RRSP inputs from my generator. 1,900 returns without pension tax equal main apart from approved text. 150 benefit pairs unchanged. 12 of 12 deliberate breaks caught. npm ci, npm test (6,643), app build and browser check pass.
- Left or unclear: The four fixes and a second look. Treaty limits outside the U.S. are not checked by the engine. Only the CRA can settle T691 Part 4 row 2 against folio 1.71. The foreign pension topic is not in the app yet.

### 2026-12-26 18:31 - #278 - Claude Opus 5.6 - reviewer
- Did: second look at ee403d98. All four must-fixes, the two pension split texts and the three optional points are in as written. Approved.
- Tested: 560 split returns with and without foreign tax taken off, 400 U.S. pensions with monthly rounding, 1,500 mixes of leftover answers, 600 returns without foreign pension tax against main and the earlier 2,600 returns against my own calculator. No wrong amount or stop. npm test passes (6,648).
- Left or unclear: only the CRA can settle T691 Part 4 row 2 against folio 1.71. Treaty limits outside the U.S. are not checked by the engine. When the app adds foreign pensions it needs a way to clear a hidden amount.

### 2026-12-26 19:06 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: added the five Canadian pension slips, the CPP work step and the T4A box 105 choice for one person. Recorded printed sources, engine limits and the facts behind each answer in ui/app/pension-review.md.
- Tested: npm test passed all 6,721 tests. The app built. Chrome checked 26 pension routes against hand-worked lines plus the earlier routes, keyboard, correction, removal and reload checks. All 43 isolated mistakes were caught.
- Left or unclear: this is a checkpoint. The shared answer reset table and new mixed returns await approval. T4RSP box 37 and OAS box 23 still stop in the engine. Foreign pensions follow separately.

### 2026-12-26 19:18 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: added foreign pensions, U.S. Social Security, tax and treaty questions and an explicit way to clear earlier amounts. Compared both wider topics with the live questions. Wrote down the facts behind each answer and tick.
- Tested: all 6,737 tests passed on their own after one existing slip test timed out alongside Chrome. The app built. Chrome checked nine more hand-worked returns, edits, Unsure, hidden amounts, reload and two pensions. The mutation run caught all 43 mistakes.
- Left or unclear: this is the P2 checkpoint. Wait for the shared reset table and new mixed returns to join P1, then join P1 here. No engine or expected return changed.

### 2026-12-26 19:28 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: added the RDSP check for positive T4RSP 28 and T4RIF 22, required one-copy confirmation on all five slips, moved OAS and CPP exceptions to their slips, removed the CPP placeholder, shortened the visible box labels and revised the answer checklist.
- Tested: npm test passed all 6,726 tests. The app build and Chrome checks passed, including 26 pension routes and the RDSP stops. The mutation script caught all 43 mistakes.
- Left or unclear: #281 owns the engine changes for T4RSP 35 and 37, T4RIF 35, OAS 23 and CPP with no pensionable pay. The shared answer table and new mixed returns still await approval.

### 2026-12-26 19:30 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: brought P1 review fixes at fb13bd88 into the foreign pension pages, keeping both sets of tests and worklog entries.
- Tested: the app built and Chrome passed. All 44 shared browser estimates matched P1, with nine more foreign pension estimates on P2. npm test passed all 6,742 tests on its own after one slip test timed out alongside Chrome. All 43 mutations were caught.
- Left or unclear: the shared answer table, mixed returns and #281 changes await approved commits for P1. The engine and expected returns are unchanged.

### 2026-12-26 19:29 CST - #281 - Codex gpt-6.3-astra high - builder
- Did: Updated the T4RSP and T4RIF questions to leave out boxes 35 and 37. Added optional T4A(OAS) box 23 to tax deducted on line 43700. Exported needsCppElection and let eligible CPP retirees skip election details when every T4 shows zero pensionable earnings, no CPP or CPP2 was deducted and there is no business. Schedule 8 omits the unknown months and limits.
- Tested: All three type checks and 6,690 tests passed, along with the app build and browser checks. All 640 complete return results matched main at 98924dc8 byte for byte. Compared all 95 scope questions, their Yes outcomes and the T4RSP other amounts question. Only the three reviewed prompts and the OAS and RRIF stop messages changed. Of 2,160 additional CPP cases, only the 16 qualifying omissions changed.
- Left or unclear: Positive T4RIF box 22 at 65 or older still stops because the CRA instructions disagree. The pension screens, independent returns, mixed check and review are separate work.

### 2026-12-26 18:33 CST - #264 App 3 batch B - Codex GPT-6.3 Astra - builder
- Did: Added donations, medical expenses, tuition, student loan interest and the separate groceries benefit for one person. Joined the two hand-worked returns at 0265eb55 unchanged and the batch A fixes through ece790c6. Updated the scope evidence and rebuilt ui/app/dist/BrightTax.html.
- Tested: All three type checks and 6,652 tests passed, including 630 round trips and 24 comparisons through the production controls. Chrome matched 29 settlements and the benefit lines, checked the Quebec stop, premium shortfall, unticked statements, Skip and Unsure. The parallel job took 30 seconds. All 54 isolated mistakes were caught in 53 seconds. A fresh build matched the file byte for byte.
- Left or unclear: Independent review remains. Partner and dependant claims, line 33199, wage-loss plan details and T3 box 48 still stop. Family and provincial benefits are outside this estimate. No separate screen reader audit.

### 2026-12-26 18:53 CST - #264 - Codex - batch B review
- Joined 98924dc8. Centralized answer dependencies, reopened the affected pages and added per-slip eligible premiums. Revised Medical, Donations, Tuition and benefit skip reasons.
- Tested npm test (6,705), the offline build and Chrome (29 settlements and one stop), including the five review regressions, plus 59 of 59 isolated mistakes. The built file matches a fresh build.
- Left for C1 are partner, children, partner transfers and family benefits.

### 2026-12-26 19:10 CST - #264 - Codex - batch B second review
- Separated the 95 scope answers from their display triggers. Added the reason for each row to REPORT.md and independent expected edits, including age changes, combined topics and unrelated withholding. Version 5 accepts shipped version 4 drafts and refuses claim drafts from the unreleased build.
- Tested two real Chrome drafts from 98924dc8 and 434fa642 using invented entries, npm test (6,707), build and Chrome (29 settlements and one stop), and caught 63 of 63 isolated mistakes.
- Family entries will use the same rules in C1.

### 2026-12-26 19:24 CST - #264 - Codex - batch B third review
- Used the engine's T5 interest list for both linked-note checks. Added T3 cost and foreign tax shares, T5 foreign tax, option shares and T4 boxes 69 and 88 to the applicable checks. Compared completed birth years across the age boundaries and put the occupational fee reminder before the tuition confirmation.
- A combined stop-box test exceeded five seconds under load. Split its 22 cases by box and reran 6,730 tests, three type checks, the offline build and Chrome including digit-by-digit changes across age 16. All 67 isolated mistakes were caught.
- Future dependencies are noted beside the table. Partner and child rows follow on the family branch.

### 2026-12-26 18:41 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed batch B at 434fa6421481347423f1057b5b0313b8437ffeb4 against f8c788ce, including claim inputs, optional groceries and version 4 drafts.
- Tested: npm test (6,652 passed), the app build, the repository Chrome check, eight independent tax routes, an independent groceries route, and targeted browser probes for editing, eligibility, premiums, migration and CSP.
- Left or unclear: Fix the stale medical, donation, benefit and tuition paths and allow the eligible portion of each box 85 amount.

### 2026-12-26 19:00 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked the five batch B fixes and audited the dependency table and live questions.
- Tested: 6,705 tests, the build, the repository Chrome check, two independent typed returns, real main and unreleased v4 drafts, 414 dependency changes and omitted-source mutations.
- Left or unclear: Fix age and combined-topic dependencies, avoid unrelated resets, and prevent stale unreleased answers on upgrade.

### 2026-12-26 19:17 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed Canadian pension batch P1 at 560113ff against main and the five printed 2025 slips. Requested changes to rollover screening, informational transfer stops, duplicate checks and the CPP election trigger.
- Tested: 6,721 npm tests, the app build, repository Chrome checks, six independent typed mixtures with 698 rows, three targeted browser routes, 95 scope questions and 372 routing combinations, 390 px double-text rendering and CSP.
- Left or unclear: The shared answer-clearing implementation is out of scope for this review. Engine and expected returns are unchanged.

### 2026-12-26 19:29 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked the batch B fixes and reviewed the changed dependencies against the live questions.
- Tested: Both independent Chrome routes, age edits by keyboard, 16 focused dependency probes, npm test (6,730 passing), app build and the browser suite.
- Left or unclear: No batch B blocker. Family, pension and later topics were outside this review.

### 2026-12-26 19:30 CST - #264 - Codex - hand-worked app pension returns
- Did: Worked four 2025 Saskatchewan returns with OAS recovery, the two T4A box 018 routes, an RRSP annuity, a June CPT30 election and foreign pension tax. Committed the expected amounts at 74cfaf7f before running the engine.
- Tested: Checked the pension and age amounts, recovery, foreign credits and settlements independently with exact fractions. The first comparison required explicit blank CPP and RRIF boxes, omission of informational OAS box 19, and omission of an unrelated spouse-death answer on the foreign-only case. No expected amounts changed. The final serial npm test passed all 6,686 tests after unrelated app-test timeouts in parallel runs.
- Left or unclear: No residual comparison differences. In order, the four tax settlements are $12,098.72 owing, an $8,703.15 refund, $1,660.38 owing and $5,512.89 owing.

### 2026-12-26 19:29 CST - #264 - Codex - batch C1 family
- Built one return at a time with partner income, support for the partner, dependent children, a single Saskatchewan child claimant, both partner transfer schedules, and separate child and groceries benefits. Included the five hand-worked cases unchanged from 6c1bee9b. Joined the batch B fixes through 33c5350a.
- Three type checks, 6,767 tests including 647 raw round trips, an offline build and Chrome took 40 seconds together. Chrome matched 52 settlements, including all five family cases, and stopped without a number on the unsupported case. Checked keyboard use, enlarged text, labels, correction links, separate July children and the declined transfer warning. The separate mutation run caught 80 of 80 mistakes in 149 seconds under load.
- See ui/app/REPORT.md for seven inactive no-claim flags and every comparison. No manual screen reader audit. C2 covers child care, Canada workers benefit and support payments. C3 covers child disability claims, other dependants and line 33199. Independent review remains.

### 2026-12-26 19:51 CST - #264 - Codex - C1 review
- Added a separate line 58210 decision per child under one claimant and checked the partner’s 58209 count and full 58210. Stopped part-year eligible-dependant claims for couples. Used the engine’s actual 26000 to reopen the comparison. Repaired duplicate fields and prior-release family routing. Nicknames stay labels. Added CTB9 and family limits.
- Ran the build, three type checks, 6,771 tests and Chrome together in 31 seconds. Chrome checked IDs and names after edits, opened a fresh draft made with main 3147686d at the same path, and matched 52 settlements and the unsupported stop. The CPP correction reproduced both reviewed incomes. The separate mutation run caught 85 of 85 in 121 seconds under load. The offline build matched byte for byte.
- No manual screen reader audit. The C2 pages are on the next branch. See ui/app/REPORT.md for sources, limits and test details.

### 2026-12-26 20:08 CST - #264 - Codex - C1 comparison recheck
- Bound Yes and No to the engine facts shown at the end of Last checks. Both taxable incomes and the marked children govern 58210. Positive claims by person govern the T1206 check. Kept the partner's line 26000 when declining a transfer. Removing an excluded sibling keeps the household claimant and remaining marks.
- Chrome replayed all four pay correction routes before Review, reloaded with each answer, matched 52 returns and stopped on the unsupported case. The build, npm test (6,775 passing, three type checks) and Chrome took 28 seconds together. All 90 mutations were caught separately in 89 seconds. The offline build matched byte for byte.
- See ui/app/REPORT.md for the 95-question audit, partner line assumption in older examples and limits. No manual screen reader audit. C2 follows on the family-2 branch.

### 2026-12-26 19:40 CST - #281 - Codex - hand-worked pension-stop returns
- Did: Worked five 2025 Saskatchewan returns and the paired age-65 stop from official forms. The four refunds are $478.97, $127.46, $2,416.15 and $1,379.78. The age-64 return has a nil settlement. The 2025 CRA line 11500 page and T4RIF page 2 still conflict on the age-65 non-death box 22 amount.
- Tested: Independently checked the key calculations, the five settlements and the structure of 458 form rows without using engine output. All 6,730 existing npm tests passed with one Vitest worker.
- Left or unclear: Engine comparison awaits the #281 build. Remove .pending from the fixture filenames after the changes join to activate them in the engine and app comparison suites.

### 2026-12-26 19:29 CST - #281 - Codex gpt-6.3-astra high - builder
- Did: Updated the T4RSP and T4RIF questions to leave out boxes 35 and 37. Added optional T4A(OAS) box 23 to tax deducted on line 43700. Exported needsCppElection and let eligible CPP retirees skip election details when every T4 shows zero pensionable earnings, no CPP or CPP2 was deducted and there is no business. Schedule 8 omits the unknown months and limits.
- Tested: All three type checks and 6,690 tests passed, along with the app build and browser checks. All 640 complete return results matched main at 98924dc8 byte for byte. Compared all 95 scope questions, their Yes outcomes and the T4RSP other amounts question. Only the three reviewed prompts and the OAS and RRIF stop messages changed. Of 2,160 additional CPP cases, only the 16 qualifying omissions changed.
- Left or unclear: Positive T4RIF box 22 at 65 or older still stops because the CRA instructions disagree. The pension screens, independent returns, mixed check and review are separate work.

### 2026-12-26 19:40 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: joined batch B at 3147686d, the four hand-worked returns at bbde994c and #281 unchanged at 1c0f28a9. Added Canadian pension answers to the shared tables, moved the death question after the slips it covers, updated OAS 23 and RRIF and RRSP guidance and used needsCppElection.
- Tested: npm test passed 6,806 tests. The app built, Chrome matched 368 lines on app-pensions 01 to 03 and all 69 mutations were caught. Checked both age boundaries, incomplete years, blank and zero pay, multiple T4s, withholding, rollover and LLP edits.
- Left or unclear: foreign pension rows and return 04 follow on P2. The independent #281 review is still pending.

### 2026-12-26 19:40 CST - #281 - Codex gpt-6.2-sol high - mixed check
- Did: Joined 1c0f28a9 to 3147686d, kept both worklogs and overlaid the two revised pension questions on the main app report. Updated the independent oracle and generated controls for OAS box 23, pension split withholding, CPP election omission and the retained T4RIF stop.
- Tested: Seeds 777641 and 777642 checked 42,388 cases between them, including 24,000 random returns and 2,400 reconciled couples. Each seed also checked 642 fixtures and 80,117 fixture values. Zero amount, status, benefit, invariant or couple differences. All 6,742 npm tests and three type checks passed.
- Left or unclear: The CRA line 11500 page and the T4RIF slip still give different instructions for positive box 22 for someone 65 or older when the payment did not follow a death. The approved stop remains.

### 2026-12-26 19:41 CST - #281 - Claude Opus 5.6 - reviewer
- Did: Reviewed 1c0f28a9 against the 2025 slips, Schedule 8, T1032, CPT30 and the CRA pages. The four rules are right and no amount is wrong. Asked for one change: the RRSP income question still refuses someone whose T4RSP shows only box 35 or 37.
- Tested: 1,500 invented returns against my own calculator, with all 1,247 estimates equal to the cent. 499 returns without an election equal main with one. All 642 saved returns equal main. 11 of 12 deliberate breaks noticed, and the other changes no number. npm ci, npm test (6,690), the app build and browser checks pass. A trial merge with main passes 6,742 tests.
- Left or unclear: The wording fix and a second look. Only the CRA can settle T4RIF box 22 at 65 or older. My calculator did not cover farm or partnership income. The pension pages in #264 still list boxes 35 and 37 as stops.

### 2026-12-26 19:45 CST - #281 - Claude Opus 5.6 - reviewer
- Did: Second look at 207df849. The RRSP and RRIF questions now leave out slips showing only box 35 or 37, as asked. The engine differs from 1c0f28a9 only in those two questions. Approved.
- Tested: npm test (6,754), the app build and browser checks pass. All 95 REPORT.md question rows match the reviewed text. The oracle agrees with all 648 hand-worked returns and still notices a missing, unexpected or wrong box 22 stop.
- Left or unclear: Did not rerun the random part of mixed check round 43. Only the CRA can settle T4RIF box 22 at 65 or older. The pension pages in #264 still need the box 35, 37 and OAS box 23 changes.

### 2026-12-26 19:52 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: Joined approved main at b355d926 into P1. Compared pensionIncome and rrspWithdrawals with the topics, added the exception for slips with only 35 or 37 to Your slips and exercised all six pension-stops files in Chrome.
- Tested: npm test passed 6,822 tests, the app built, Chrome matched 352 pension-stops lines and 368 app-pensions lines, and 69 of 69 mutations were caught. The engine and hand-worked files match the source commits.
- Left or unclear: Return 03 stops at Married until partner and splitting pages exist. The age 65 RRIF stops on the slip page as required. P2 follows separately.

### 2026-12-26 19:55 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: Joined P1 at 32d66dda into P2. Moved foreign pension, tax, history and treaty checks to the shared answer tables. Kept earlier typed money visible and stopped a treaty answer on the pension page from reopening a completed T3 or T5 page. Recorded the checks in ui/app/REPORT.md.
- Tested: npm test passed 6,843 tests, the app built and Chrome matched all 61 P1 estimates and 1,033 shared lines on ten additional returns, including 115 lines on app-pensions 04. Both expected stops held. All 70 mutations were caught. The engine and expected returns are unchanged from P1.
- Left or unclear: The partner and pension splitting pages are still outside this batch. P1 and P2 await a combined review.

### 2026-12-26 20:16 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: Settled typed entries in the shared answer table on blur, Continue or reload. Preserved confirmations for equal parsed values, blocked estimates during edits and clarified CPP and additional slip instructions.
- Tested: 6,824 npm tests passed. The app built, the Chrome runs passed including the second T4A at $514.20 and the mutation script caught 70 of 70 changes. A field walk restored every money, year, month and count entry.
- Left or unclear: P2 still needs the country-specific treaty checks and help disclosures.

### 2026-12-26 20:19 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: Joined P1 e35f9648. Kept treaty answers through temporary confirmation gaps, narrowed ownership and country edits, retired refunded checks and moved the example and assessment into disclosures with UK and US guidance.
- Tested: 6,848 npm tests passed. Built the app and passed Chrome after keeping the treaty controls in place on blur. The mutation script caught 71 of 71 changes. Tested German T3 and T5, US, UK, source changes and a refund.
- Left or unclear: Ready for combined review. No engine or fixture changes.

### 2026-12-26 20:20 CST - #264 - Codex - hand-worked everyday returns
- Did: Added four Saskatchewan app returns for workers' compensation, EI, joint no-slip investments, foreign tax, investment expenses, instalments and the OAS recovery threshold. Committed the CRA-form expectations at 1c43deb0 before running the engine. The four settlements are a $593.90 refund, nil, $3,627.83 owing and $700.30 owing.
- Tested: Independently verified the key workings and settlements with integer cents and exact fractions. All 6,762 npm tests passed on the first comparison. No expected figures changed.
- Left or unclear: No differences remain. Family returns 06 and 07 were finished and pushed first at f0ac3367 on the family branch.

### 2026-12-26 20:18 CST - #264 - Codex - C1 replacement child
- Saved a next-child number, validated it above all current keys and kept older drafts readable. Checked July children, slips, donations, child care, RC210 and support entries. See ui/app/REPORT.md.
- Chrome removed the eligible dependant, reloaded, added a replacement and verified that the previous No was gone and Yes stopped the estimate. The build matched byte for byte. Chrome also matched the 52 original estimates. Four tests timed out under concurrent load, then npm test passed all 6,800 on its own. Restoring the old numbering failed the new test at the replacement key.
- The full mutation suite will run on C2. Independent recheck remains.

### 2026-12-26 20:14 CST - #264 - Codex - hand-worked daycare and support returns
- Did: Joined current main and added app-family returns 06 and 07. Worked the lower-income spouse's child care claim, both RC210 advances, CCB and the groceries benefit. Worked the separated parent's child care, child and spousal support, eligible dependant and workers benefit. Committed the expected figures at 350d4d66 before using the engine.
- Tested: Independently checked the key calculations and exact benefit amounts. The first comparison found one transcription in return 06. T2204 row 16 is the least of rows 7, 9 and 12, so it was corrected from $391.56 to $391.46. The refunds of $3,610.87 and $5,627.70 and both benefit estimates stayed the same. All 6,768 npm tests passed.
- Left or unclear: No return differences remain. Return 07 assumes the common-law relationship ended before 2025 and the spousal support is from the former partner.

### 2026-12-26 19:42 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed App 3 C1 against the 2025 forms, the live questions, the dependency table and the merged app.
- Tested: 6,767 tests, build, browser suite, ten separately driven Chrome returns, benefit and claimant edits, a real draft from main, seven no-claim flags and the offline file.
- Left or unclear: Five fixes above. I checked keyboard and large-text routes, with no manual screen-reader audit.

### 2026-12-26 19:59 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Replayed the five C1 routes and reviewed the comparison, child inclusion, transfer, migration and wording changes.
- Tested: Real Chrome, two drafts from main, the app build, the browser suite with history, and all 6,771 npm tests. The first parallel npm run hit the five-second field-audit timeout and passed on rerun.
- Left or unclear: Three blockers above. Reviewed the exact branch commit without joining main.

### 2026-12-26 20:06 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed Canadian and foreign pension pages at 4d1363b0. Reproduced three answer-clearing defects and confirmed the earlier P1 fixes.
- Tested: 6,843 npm tests, both builds, repository Chrome suite, ten typed mixtures with 1,232 rows, 95 scope questions across 756 combinations, two main-app drafts, CSP and three 390 px double-text routes.
- Left or unclear: The answer-clearing fixes need a recheck. Browser coverage was Chrome. Pension splitting remains outside the shipped app pages.

### 2026-12-26 20:15 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked C1 on the exact merge commit and verified the #281 question-text join.
- Tested: Both directions of the original comparison routes, reloads, simultaneous and unavailable comparisons, child edits, all 95 question texts, 6,799 tests, app build and Chrome suite.
- Left or unclear: One blocker. A replacement child can reuse the deleted child’s scope evidence.

### 2026-12-26 20:21 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked the saved child counter, legacy drafts and the other lists.
- Tested: Replacement in Chrome with and without reload, two upgrade timings, nine storage checks, 6,800 tests, build and browser suite.
- Left or unclear: Reopen comparison answers when upgrading a draft whose counter is absent.

### 2026-12-26 20:23 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Verified the released-draft path at the merge candidate.
- Tested: Fresh builds of main and the candidate, two real Chrome drafts and child replacement after reload.
- Left or unclear: C2 will clear comparison state on upgrade from undistributed family builds.

### 2026-12-26 21:16 CST - #285 - Codex gpt-6.3-astra high - builder
- Did: Used T4A(P) box 21 for Schedule 8 with pay, business income or both. Documented the CRA rules, the approved zero-month row and stops. Registered the number field in the app.
- Changed one expected result with coordinator approval. The T929 case with $100 pay, zero in box 26 and no CPP or CPP2 now gives an estimate because missing months cannot affect contributions. Row 4 is $10,100 including tips. Kept the stop test with pensionable pay and deductions.
- Tested: npm test passed all 6,811 tests and type checks. The app build and Chrome suite passed. Against main 2637f8d7, all 654 returns without a positive box 16 and 288 extra cases matched byte for byte, including input checks, election visibility and complete results. All 95 scope questions matched.
- Left or unclear: Independent returns, review, mixed checks and the app screen are separate work. Payments for earlier years and disability with retirement remain outside this calculation.

### 2026-12-26 20:30 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked the P1 and P2 fixes at ab68774c and verified the final annotation-only change.
- Tested: npm test, build, repository Chrome check, the original three routes and independent Chrome edit, reload, refund and country changes.
- Left or unclear: Immediate reload can lose an unsaved edit. The full-refund and foreign pension country-change treaty paths still need fixes. The family join is a separate review.

### 2026-12-26 20:31 CST - #264 - Codex - App 3 C2
- Did: Added support paid and received, Schedule 6 and both RC210s, and child care with both incomes from the return and the supporting person. Joined main c20fd48b and the two hand-worked returns at f0ac3367. Older drafts without a child counter now discard the two comparison answers and keep the family entries.
- Tested: 6,840 tests, build and Chrome passed together in 54 seconds on the final run. Earlier parallel runs hit timeouts. Compared 655 raw returns, 72 production inputs and 74 browser estimates, including $3,610.87 and $5,627.70 for family 06 and 07. Replayed removal before upgrade from 5921a97d. All 107 isolated mistakes were caught separately. The offline HTML matched a fresh build.
- Left or unclear: Independent review and C3. No manual screen reader audit. See ui/app/REPORT.md for the T778 line 8 exception in child-care/05 and the unchanged examples with inactive answers.

### 2026-12-26 20:36 CST - #264 - Codex - hand-worked returns
- Did: Added three married Saskatchewan pension returns covering federal and provincial transfers, a midyear CPT30 and British pension withholding with OAS recovery. Committed the form-derived expectations at 9e66d79f before the engine comparison.
- Tested: Independent calculations checked 381 listed rows. All 6,806 npm tests passed with one Vitest worker.
- Left or unclear: The British withholding is recoverable under Article 17(1), so the fixture claims no Canadian credit for it. No expected amount changed after testing.

### 2026-12-26 20:41 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: Joined c20fd48b and the retired couples into the pension pages. Saved open edits across reloads and shared the family comparison with treaty answers, including full refunds and both sides of a country change.
- Tested: npm test passed 6,906 tests. Built the app, passed Chrome including both c20fd48b drafts and all 425 lines for the three couples, and caught all 97 mutations.
- Left or unclear: Family 06 and 07 await C2. T1032 is still a named stop. The combined pages need independent review.

### 2026-12-26 20:47 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed C2 against the 2025 CRA forms and the shipped app.
- Tested: 6,840 passing tests, build, browser suite, ten typed returns, both released-draft routes and targeted support, daycare and RC210 checks.
- Left or unclear: Fix the RC210-only gate and the missing-receipt confirmation. Child disability, other dependants, line 33199 and pensions were outside this review.

### 2026-12-26 20:49 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed the pension and family join at 781a7f94 against c20fd48b and repeated the three earlier pension fixes.
- Tested: 6,906 npm tests, both builds, the repository Chrome suite, eight new returns with 1,042 displayed rows, comparison changes, three main drafts, delayed reloads and two-tab saves.
- Left or unclear: Clear everything can leave a replayable backup in another tab. The RRSP and RRIF stops overstate when CRA Form T2205 is needed. Both findings were reproduced in Chrome.

### 2026-12-26 20:54 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: Made a clear advance the shared revision so an older backup or queued write cannot restore a return. Corrected both spousal withdrawal stops and their checklist.
- Tested: Passed npm test (6,907), app build, Chrome and 99 of 99 mutations. Covered two clears, a queued writer, reload across tabs, a new return, previous drafts without a revision and both spousal stops at zero, one cent and $2,500.
- Left or unclear: Independent review of these two fixes. Spousal withdrawals with a current partner still stop.

### 2026-12-26 20:58 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked the clear revision and spousal withdrawal wording at 8d50b461.
- Tested: npm test, build, repository Chrome check and two-tab, legacy draft and pending-edit routes.
- Left or unclear: Clear blocks stale recovery and writes. The other open tab still retains the stale session backup until reload.

### 2026-12-26 21:02 CST - #264 - Codex - App 3 C2 review fixes
- Did: Kept unused partner answers off the RC210-only route, asked who reports both box 10 totals, added a receipt statement and instructions, moved both support questions above the amounts and put T778 before reopened final comparisons.
- Tested: All 6,843 tests passed in 13 seconds after two timeouts on the first parallel run. Built the offline file and checked 74 Chrome settlements, the two extra review routes, a missing receipt and 112 isolated mistakes. All were caught. The rebuilt file matched a fresh build byte for byte.
- Left or unclear: A direct engine input with both partner eligibility and disability true adds one partner reminder without a claim. The test checks that difference separately and verifies all app outputs stay identical. No changes to the engine, rates or expected numbers.

### 2026-12-26 21:02 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: Discarded the stale tab backup, pending writes, screen and result when another tab clears. An ordinary same-revision conflict preserves the pending copy.
- Tested: 6,908 tests passed with three Vitest workers, app build and Chrome passed. Verified both stores with a background tab, a refused queued edit and a missed event before focus. The four isolated storage mutations were caught.
- Left or unclear: Independent recheck of the cross-tab clear.

### 2026-12-26 21:07 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked cross-tab clearing at 175d65f9 against 8d50b461.
- Tested: npm test, app build, Chrome suite and independent two-tab, queued-save, reload and single-tab routes.
- Left or unclear: Turning off saving now wipes the other tab’s live answers. Explicit Clear everything passed.

### 2026-12-26 21:10 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked the C2 fixes and the fields required in each route.
- Tested: npm test, build, Chrome suite, seven RC210 cases and a claim round trip, receipt stop and recovery, support edit after reload, two projection tests.
- Left or unclear: No C2 blockers at this commit. Review the pension join separately.

### 2026-12-26 21:16 CST - #285 - Codex - hand-worked CPP disability returns
- Did: Worked five Saskatchewan returns from 2025 Schedule 8 and the T1, including the previous app return with box 21, both CPP contributions withheld in error, the six-month CPP2 offset, and Parts 4 and 5 for business income. Schedule 8 page 5 row 29 and page 9 rows 48–50 give a refund only after the applicable offsets, so return 05 has $456.37 at line 42100.
- Tested: Separate exact arithmetic verified 166 amounts and counts, all five settlements and the pending fixture structure. All 6,800 npm tests passed. The current suite skipped the new pending fixtures.
- Left or unclear: Rename the five files from .json.pending to .json when box 21 support lands, then compare the listed working. The five paper settlements are a $1,705.81 refund and balances of $313.00, $343.93, $13,126.79 and $2,427.30.

### 2026-12-26 21:16 CST - #285 - Codex gpt-6.3-astra high - builder
- Did: Used T4A(P) box 21 for Schedule 8 with pay, business income or both. Documented the CRA rules, the approved zero-month row and stops. Registered the number field in the app.
- Changed one expected result with coordinator approval. The T929 case with $100 pay, zero in box 26 and no CPP or CPP2 now gives an estimate because missing months cannot affect contributions. Row 4 is $10,100 including tips. Kept the stop test with pensionable pay and deductions.
- Tested: npm test passed all 6,811 tests and type checks. The app build and Chrome suite passed. Against main 2637f8d7, all 654 returns without a positive box 16 and 288 extra cases matched byte for byte, including input checks, election visibility and complete results. All 95 scope questions matched.
- Left or unclear: Independent returns, review, mixed checks and the app screen are separate work. Payments for earlier years and disability with retirement remain outside this calculation.

### 2026-12-26 21:28 CST - #285 - Codex gpt-6.2-sol high - mixed check
- Did: Joined e9a2d010 to main 2637f8d7 and kept both worklogs. Extended the independent Python oracle from the printed 2025 Schedule 8 and the CRA T4A(P) instructions. Added a separate random stream and directed cases across all disability month counts, employment, business, farming, partnership, stops and related credits and benefits.
- Tested: Seeds 777651 and 777652 checked 42,711 base cases, including 24,000 random returns, 2,064 random disability cases and 2,400 reconciled couples. Each seed checked 655 fixtures and 83,015 fixture values. All 6,854 npm tests and three type checks passed. No unapproved amount, status, benefit, invariant or couple differences.
- Left or unclear: Each seed records the same ten approved CPP_QPP_DISABILITY stops with blank box 21 and rounding-only profits of $3,500.01 to $3,500.05 across two T4 profiles. Both profiles estimate at or below $3,500.00 and the oracle can distinguish possible amounts at $3,500.06. The engine was left unchanged. See tools/mixed-check/REVIEW.md.

### 2026-12-26 21:39 CST - #285 - Codex gpt-6.3-astra high - builder review fixes
- Did: Restored estimates when Schedule 8 gives zero CPP without T4 pay. Kept the retirement-start check for positive profit and made condition (g) override box 21 in the calculation and explanation. Shared the missing-slip message, explained overlapping pensions immediately and documented the project reading of box 21.
- Tested: All 6,869 tests and type checks passed, followed by the app build and Chrome suite. A separate 972-case no-pay comparison with main 2637f8d7 found 702 prior estimates. All 690 retained estimates matched on T1 amounts and outcomes. The 12 stops in this sample were all approved possible conversions before December at 65 with positive profit and both benefits.
- Left or unclear: Optional 1 still stops for pensionable pay with no CPP withheld and unknown months. Supporting it calls for a separate path for unknown Part 3 and mixed earnings. Independent recheck and mixed-check updates remain with the coordinator.

### 2026-12-26 21:52 CST - #285 - Codex - mixed check round 45
- Did: Used the printed Schedule 8 to check zero CPP with no pay, the age-70 and age-65 routes, and separate disability stops for a blank or filled box 21. The narrow rounding exception records an over-cautious engine stop, rather than a CRA rule.
- Tested: Seeds 777661 and 777662 against 4e99c9c3 in 42.79 and 41.37 seconds. Each covered 660 hand-worked fixtures and found zero unapproved differences. Each recorded 12 approved blank-box stops and two approved stops with both benefits and box 21. npm test passed all 6,869 tests.
- Left or unclear: At $3,500.05 with both benefits and a deductions-only T4, the form gives a $1.52 refund and the engine can stop. The approved exception preserves both results.

### 2026-12-26 21:12 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: Separated the two ways to remove a saved return. Turning saving off cancels pending writes, keeps both tabs open with their answers and warns the other tab. Only Clear everything resets every tab, even when a tab missed both actions.
- Tested: npm test (6,909), app build and Chrome browser check passed, including a background tab and a queued edit. A mutation treating both actions as a clear failed six tests.
- Left or unclear: Ready for recheck. No engine or hand-worked return changes.

### 2026-12-26 21:29 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: Joined main 2637f8d7 into the pension pages. Kept the T778 comparison before the final family checks, tracked pension and award changes, combined older draft upgrades and added a revision check 100 ms after saving and on the next edit. Updated the list of remaining pages and owners.
- Tested: All 6,953 npm tests passed on a separate rerun after one parallel timeout. App build, Chrome and 123 of 123 mutations passed. Checked family 06 and 07, pensions, the three retired couples, CPP disability with care or the workers benefit, OAS and CPP with support, the 2637f8d7 draft, a replacement child after an upgrade and a stale storage read.
- Left or unclear: Schedule 8 still stops CPP disability with pay. The delayed check is a safeguard for a missed event, not an atomic cross-tab guarantee. No engine or expected amounts changed. Independent review pending.

### 2026-12-26 21:33 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: Joined pension and C2 pages at e4ce022d into D1. Added T5007, Canadian interest and dividends without slips, investment expenses and instalments. Updated topic wording, draft reviews, the shared answer table, and the checks that depend on a change in net income. Kept the four app-everyday returns from 9cc5109f unchanged.
- Tested: All 6,972 npm tests, app build and Chrome passed. Compared 462 hand-worked lines and all 497 displayed lines for the four D1 returns. Six targeted mutations were caught after the join, including the T5007 report code, slip list and expense confirmations.
- Left or unclear: The engine stops social assistance received while living with a partner and cannot select the higher-income person. The app retains that stop. No changes to the engine or expected figures. D1 awaits review.

### 2026-12-26 21:20 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked both removal actions at fdd75510.
- Tested: npm test, app build, Chrome suite and independent queued-write, background and missed-event checks.
- Left or unclear: A queued Chrome writer can read stale storage after either removal and proceed as though it saved.

### 2026-12-26 21:39 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed the pension and C2 join against both parents.
- Tested: All 6,953 npm tests, app build, Chrome suite, six independent returns, immediate reload, three main drafts and ordinary cross-tab saves.
- Left or unclear: The upgraded T778 draft needs the changed topic list confirmed once. No release blocker.

### 2026-12-26 21:34 CST - #285 - Claude Opus 5.6 - reviewer
- Did: Reviewed e9a2d010 against Schedule 8 pages 3 to 11, the T4A(P) page, T929 and lines 11400, 22215, 30800, 31000 and 44800. Requested changes: people with a loss or small profit and no T4 pay are refused where main gives an estimate, two messages do not lead to box 21, and the docs state our box 21 reading as the CRA's rule.
- Tested: Own Schedule 8 calculator on 1,113 estimates with no differences. 1,552 returns without box 16 identical to main. 12 deliberate breaks, 11 noticed. All 6,811 tests, type checks, app build and Chrome suite pass. A trial patch for the refusals and messages also passes all tests.
- Left or unclear: The three must-fixes. No CRA page read links box 21 to line A or explains the count after a late approval. The CPP Act could not be opened.

### 2026-12-26 21:45 CST - #285 - Claude Opus 5.6 - reviewer
- Did: Rechecked the three review fixes at 4e99c9c3 and approved them. Corrected two faults in my own test scripts and the figures in my first review.
- Tested: Own Schedule 8 calculator on 1,182 distinct returns with no differences. 7,788 returns without pensionable pay and 2,016 with it, with no estimate that should have stopped. New stops against main are only the approved ones in the year of turning 65. 14 deliberate breaks, 11 noticed and 3 with no effect on amounts. All 6,869 tests, engine types, app build and Chrome suite pass.
- Left or unclear: Two optional items, a test for blank Part 2 rows and one docs sentence. The CPP Act and the box 21 count after a late approval remain unchecked.

### 2026-12-26 22:17 CST - #285 - Codex gpt-6.2-sol high - builder
- Did: Added T4A(P) box 21 to the CPP slip card with the CRA label and instructions for an empty box. Passed the count through the existing engine reader and kept the prior slip confirmation for drafts from main. The copy check reopens on a month edit, income comparisons reopen when their figures change, and the split-income check follows the people and positive lines.
- Tested: npm test passed all 6,984 tests, including direct comparisons for all five cpp-disability-pay returns. The app build and Chrome suite passed. Chrome matched 03 as written and all 184 rows for 01 without the separate disability amount. A draft made in 3f435709 resumed with the same $1,436.85 refund. Changing six months to twelve in a separate Chrome run reduced line 45200 from $13.07 to zero and reopened the split-income answer.
- Left or unclear: The full browser route for 01 needs the D5 page for the person’s own disability amount. The business examples use test-only forms until the business pages ship. Engine, rates and hand-worked amounts are unchanged.

### 2026-12-26 22:10 CST - #264 - Codex gpt-6.3-astra high - builder
- Did: Joined main 3f435709 into D1. Clarified the code 77 exclusion in the live question and topic list, directed foreign interest to its topic and preserved the exact earlier draft review. Only an earlier Yes about missing benefits reopens.
- Tested: All 6,974 npm tests and app build passed. Chrome passed on rerun after a select failed in investment-expenses 03. Checked all four everyday returns including the $2,054.19 deduction and $593.90 refund, unreported repayment stop and a finished draft from main.
- Left or unclear: Box 11 for payments received while living with a partner remains an engine limit. No tax math or expected returns changed.

### 2026-12-26 21:48 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed C3 against the 2025 forms and main 2637f8d7. Checked the claim paths, all 95 scope questions across four household configurations, evidence tied to each person, and the actual main-to-C3 draft upgrade.
- Tested: npm test (6,878), app build and repository browser check passed. Typed family 08–10 and six additional fixture-based variants in Chrome, matching 1,552 displayed lines to direct engine results. Adapted variants that need unsupported entries or duplicated the builder’s routes. Reproduced all four findings, exercised the T778-to-transfer-to-45200 chain after reload and replaced a dependant. Checked 390 px at 200% text, the built-file policy and hashes, and the unchanged engine, rates and existing expected amounts. The test setting changes from 5 to 20 seconds.
- Left or unclear: Four corrections above. The six additional runs cover supported variants of the source fixtures as described.

### 2026-12-26 21:55 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Compared D1 with e4ce022d and the 2025 CRA materials. Confirmed engine, rates and existing return fixtures are unchanged.
- Tested: All 6,972 npm tests, app build and Chrome suite passed. Entered four D1 returns and seven additional mixes, matching all 1,641 displayed rows. Checked the code 77 refusal, both comparison reload routes, large text and actual drafts from 2637f8d7 and e4ce022d.
- Left or unclear: Clarify the code 77 exclusion in the question and picker. The existing engine stop for box 11 received while living with a partner remains in scope for the separate engine task.

### 2026-12-26 22:12 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Compared the join with 91303e48 and 3f435709 and checked the four earlier findings against the 2025 forms.
- Tested: All 6,993 npm tests, the build and Chrome suite passed. Family 08–10 and five independent mixes matched all 1,758 displayed rows. Checked the pension edit with and without reload, old drafts and the folded page at 390 px with 200% text.
- Left or unclear: Removing T778 still needs to reopen the care amount for each affected transfer.

### 2026-12-26 22:22 CST - #264 - Claude Opus 5.6 - reviewer
- Did: Checked the last change to batch D1 at 52220616: the reworded benefits question, the foreign interest line, the carry-over of drafts from 3f435709 and the join with main. Approved.
- Tested: All 6,974 tests in two shards, type checks, app build and Chrome suite pass. Rates and existing returns are unchanged. The only engine change is the question's wording.
- Left or unclear: The builder saw one Chrome select fail once and pass on the second run. It did not happen in my run.

### 2026-12-26 20:31 CST - #264 - Codex - hand-worked disability and dependant returns
- Did: Added family returns 08 and 09 with the disability child-care limit, disability transfers, dependant medical expenses and the child disability benefit. The separate-home parent qualifies for 30450 and 58200. Committed the expected figures at b7b8c298 before using the engine.
- Tested: Checked the deductions, credits, settlements and benefit payments independently with exact arithmetic. Both returns matched at the first engine comparison and no expected amount changed. An existing app test timed out under parallel load. The serial npm test passed all 6,772 tests.
- Left or unclear: No return differences remain. The refunds are $5,825.02 and $3,501.73. Return 08 has $7,314.86 in combined annual CCB and CDB.

### 2026-12-26 20:41 CST - #264 - Codex - hand-worked child and adult transfers
- Did: Joined origin/main and worked family return 10 with separate federal and Saskatchewan disability worksheets for the child and adult. Committed the expected amounts at 1ef3fc51 before running the engine. The child transfers $16,052.00 federally and $27,972.00 in Saskatchewan. The adult transfers zero and gives a $4,358.42 medical claim on T1 line 33199.
- Tested: A separate exact calculation checked both worksheets, payroll, medical and settlement. The first comparison found a missed federal top-up. Federal Worksheet page 7, line 34990 rows 5 and 7 are $530.36 and $18.30, so T1 34990, the resulting credit and tax subtotals and the refund were corrected. After the correction, all 6,810 npm tests passed.
- Left or unclear: No differences remain. The corrected refund is $8,103.61.

### 2026-12-26 21:19 CST - #264 - Codex - App 3 C3
- Did: Added child caregiver and disability transfers, adult care, eligible dependants, signed tuition transfers and medical expenses on line 33199. T778 shows this return’s deduction separately. The T1206 question now tracks each person’s positive claim. Joined main through 2637f8d7 and preserved the hand-worked returns at bd298ad2. Raised the per-test Vitest limit to 20 seconds for parallel Chrome runs.
- Tested: All 6,878 tests, build and Chrome passed together in 62 seconds. Compared 658 raw returns, 94 production input cases and 96 Chrome settlements. Reopened four previous drafts. Family 08, 09 and 10 matched 822 shared lines and refunds of $5,825.02, $3,501.73 and $8,103.61. All 128 mutations were caught. The offline HTML matched a fresh build.
- Left or unclear: Independent C3 review. T1032 follows the pension pages in C4. No manual screen reader audit. The explicit line 33099 zero for 09 and 10 and inactive-answer differences are listed in ui/app/REPORT.md. No engine, rate or expected number changed.

### 2026-12-26 22:01 CST - #264 - Codex - C3 pension join and review fixes
- Did: Joined the pension pages on main 3f435709 to C3. Checked line 33199 against the dependant's net income using engine rates and operations. Checked the T778 children against 21400, with an explicit share for partial transfers. Removed the unconditional wage-loss refusal that was also on main. Preserved released T1206 answers for the same people and positive lines. Folded claim help while leaving the choices and corrections visible.
- Tested: npm test alone (6,993), app build and Chrome from file. Checked both pension-release drafts, unchanged and changed T1206 evidence, lines 33099 and 33199, the T778 transfer chain and the older relative with pension and wage-loss variants. No changes to engine, rates or expected amounts.
- Left: Independent recheck, then the disability join. Row 98 and SK428 row 35 permit zero without taxable income. A different person's total care claim is not proof of a claim for a particular child. See ui/app/REPORT.md.

### 2026-12-26 22:36 CST - #264 - Codex - C3 removal checks and D1
- Did: Joined main 97d8d436 (D1). Removing Child care now preserves each affected transfer total, explains how to correct it and requires fresh statements and confirmation. The wage-loss message explains why the app cannot use the payment details yet. The shared table now checks the old fields on a removal, even after another row moves into their place.
- Tested: Ran npm test alone (7,018), then the build and Chrome from file. Family 08 matched the reviewer's $5,039.70 after removing care and entering zero. Checked a remaining claim on another return, saved drafts, rows, claim switches and the parsed entries and full estimate after removing each supported topic.
- Left: Independent recheck. The other affected answers, including cases on main, are listed in ui/app/REPORT.md. No change to engine, rates or expected numbers beyond the main join.

### 2026-12-26 22:25 CST - #285 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed the app diff from 3c77dca8 and checked the 2025 slip and Schedule 8.
- Tested: All 6,984 npm tests, app build and Chrome suite passed. Checked slips, fixture stops, five mixes, six edit routes and actual main drafts.
- Left or unclear: No merge blocker. Production business entry and the separate disability amount remain outside this batch.

### 2026-12-26 22:45 CST - #285 - Claude Opus 5.6 - reviewer
- Did: Joined #285 and the box 21 entry with main 97d8d436 and checked the join.
- Tested: All 7,005 tests, type checks, app build and Chrome suite pass. Random check with seed 777675: no different amounts. One return is refused by both sides for different reasons. It has a partnership profit of $3,500.01 and no pensionable pay, which is inside the approved five-cent exception.
- Left or unclear: The random check does not yet count that exception when its own calculation also refuses the return. Round 46 should add this.

### 2026-12-26 22:32 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Reviewed D2 against main 97d8d436 and the 2025 CRA forms. Checked reconciliation, adjusted cost, the loss gates, both land categories, line 25300, dependency updates, and both released draft builds.
- Tested: All 6,993 tests passed when npm test ran alone after concurrent timeouts. Build and repository Chrome suite passed. Typed all four app-sales fixtures and eleven additional mixes. Compared 2,720 tax and benefit rows on the supported routes and saw the expected partial superficial-loss stop. Verified a one-cent excess claim, zero with No, sale editing and removal after reload, deselection, 30 sales at 390 px and 200% text, both released drafts, the offline policy and unchanged engine, rates and existing return fixtures.
- Left or unclear: Fix the loss trigger and the scope of the earlier-loss confirmation. The amount hints above would make the entry page easier to use.

### 2026-12-26 22:47:15 CST - #264 - Codex gpt-6.2-sol high - reviewer
- Did: Rechecked Family 08, removed entries, the wage-loss stop and the D1 join.
- Tested: npm test (7,018 passed), app build, full Chrome suite, independent removal and reload routes, D1 mixed return, both saved versions and two deliberate test failures.
- Left or unclear: Keep confirmations for unchanged facts, including a documented zero share of child care.

### 2026-12-26 22:55 CST - #264 - Claude Opus 5.6 - reviewer
- Did: Joined batch C3 at 0afc6f9c with main a59fdd8f. The last review finds no wrong amount. It asks for fewer repeated confirmations after removing an entry. I judged that not to block the merge, because the batch also fixes stale answers that main has today. The repeats are fixed in the next batch.
- Tested: All tests, type checks, app build and the Chrome suite on the joined commit.
- Left or unclear: Some answers are asked again although nothing about them changed.

### 2026-12-26 20:59 CST - #264 - Codex - hand-worked disability returns
- Did: Added a worker with an approved disability amount, T929 job coaching, separate medical expenses and the medical supplement. Added a full CPP-disability-and-work stop, with paper workings, and a companion that tests the workers benefit and RC210. Committed the form-derived figures at 9e48a466 before comparison.
- Tested: Independently verified T929, medical, Schedule 6, CPP and each settlement with exact arithmetic. The first comparison matched the amounts and the stop. The companion listed two unused medical totals as zero, so T1 33200 (page 6, row 112) and SK428 58769 (page 2, row 50) were left blank. All 6,806 npm tests passed on rerun.
- Left or unclear: The worker gets a $3,818.99 refund and the supported companion gets $1,403.16. The current engine stops the CPP disability pension with a job. Its paper refund is $1,705.81.

### 2026-12-26 21:31 CST - #264 - Codex - hand-worked disability and daycare return
- Did: Added app-disability return 03 for a single parent with an approved disability amount, daycare, workplace disability supports, separate medical bills and previously reported RDSP income repaid this year. Joined origin/main and committed the expected figures at c9d4af86 before the comparison.
- Tested: An exact-arithmetic pass checked T778, T929, the ordinary medical threshold, the RDSP add-back on the supplement worksheet and the settlement. All 6,851 npm tests passed. The fixture matched at its first comparison without an amount change.
- Left or unclear: The refund is $6,231.56, including $1,350.70 at line 45200. Informational T778 code 67954 is documented for paper filing.

### 2026-12-26 21:45 CST - #264 - Codex - App 3 D5 before the pension pages
- Did: Built the adult disability amount, T929 and a repayment of previously reported RDSP income without a current T4A. Kept the two disability statements tied to the engine's full approval and medical wording. Added a check for a No on Schedule 11 box 32005 alongside confirmed 2025 approval. Updated the README and report. Joined the hand-worked cases through aa6aa423 without changing any expected amount.
- Tested: All 6,909 tests passed, including 662 raw return comparisons. Rebuilt ui/app/dist/BrightTax.html and drove it in Chrome at 390, 768 and 1280 px. Compared 111 settlements and resumed five prior builds. Disability return 03 matched 188 listed lines, including $32,600.31 on line 23600, $1,350.70 on line 45200 and a $6,231.56 refund. All 137 isolated changes were caught. The mutation run took about seven minutes under concurrent load.
- Left or unclear: Main is still 2637f8d7. Current RDSP income and T4A(P) stop without an estimate until the pension pages arrive. Check box 131 and the CPP disability and work case after that join and #285. No manual screen reader audit. The engine alone accepts a No on Schedule 11 with an approved self claim, so the app checks for that conflict.

### 2026-12-26 22:45 CST - #264 - Codex - D5 with C3, D1 and pension slips
- Did: Joined C3 and D1 at 0afc6f9c with D5. Active T4A box 131 entries supply line 12500. The RDSP page shows those amounts and asks separately about repayments for line 23200, including earlier income. Missing slips and special situations still stop. The CPP disability case uses the real T4A(P) page and keeps the engine stop pending #285.
- Tested: npm test alone (7,055), app build, then Chrome from file with a temporary profile. Chrome compared 192 settlements. Three focused mutations in the removal checks failed as intended. All six RDSP returns passed the parsed input comparison and the browser check, including the repayment above current income. Checked settled and half-typed edits, reload, removal, withholding changes, prior drafts and the disability returns. No engine, rate or expected number changes.
- Left: Independent review. T4A(P) box 21 is with the #285 builder. T1032 is proposed separately. No manual screen reader audit.

### 2026-12-26 22:54 CST - #264 - Codex - Unfinished D5 checkpoint at shutdown
- Done: Joined the coordinator’s C3 branch at a0e820ba with main a59fdd8f (#285). Chrome types the whole CPP disability 01 claim. The two-tab check waits for storage delivery and verifies the alert before and after releasing the Web Lock. Rechecked the removal rules for confirmed zero care shares, paid-only support, sole interest, ordinary medical expenses and children with no claim.
- Not done: D5 is not ready for review. The previous 02 fixture still expects a stop despite zero pensionable earnings. The README and report still need updating. C4 has not started.
- Stopped at ui/app/dependencies.ts, invalidateAnswers, and ui/app/tests/browser.mjs, run and device.
- Tested: Focused Chrome passed CPP disability 01 and 03, missing box 21 with pensionable pay and the device checks. Both CPP unit cases passed. Six focused removal tests passed, and the seventh passed on rerun after excluding the inactive support direction. The full npm test, full browser suite, final build and mutations were not run on this checkpoint. The intermittent empty alert was reproduced while waiting on the lock, but the old run did not record enough to prove that was its cause.
- Next: Join rp6186030/codex-264-disability-returns at 5f0e35d1bdcc22b080f07cf905bf4a4e6faae7a6. Replace the old expected-stop file references in slips.test.ts and browser.mjs with the renamed estimate and separate stop. Check the documentation and run npm test, build and Chrome through the shared queue before D5 review. C4 follows.
