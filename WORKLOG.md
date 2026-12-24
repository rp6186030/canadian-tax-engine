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
- Left or unclear: One coverage test awaits the independent return for line 12700. A separate review is still needed.
### 2026-12-23 21:02 - #90 - Codex GPT-6.3 Astra - hand-worked returns
- Did: worked eight Saskatchewan returns from the 2025 CRA forms. Showed why none owes minimum tax.
- Tested: a separate calculation checked all 816 amounts and the exact ratio. npm ci, the typecheck and all 29 format tests passed.
- Left or unclear: the coordinator still needs to compare these returns with the engine. GitHub showed no comments on #90, so I used the issue body.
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
