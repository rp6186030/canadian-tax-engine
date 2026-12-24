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
