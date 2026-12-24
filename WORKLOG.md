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

### 2026-12-23 20:59 - #56 - Codex GPT-6.3 Astra - builder
- Did: added T4E and T5007 slips, the EI repayment and the deduction for workers' compensation and social assistance. Tax withheld on T4E slips now counts with or without a T4.
- Tested: checked the 2025 forms, repayment limits, rounding, invalid slips, large totals, minimum tax, refunds and balances. Type checks and 2,588 tests passed.
- Left or unclear: one coverage test awaits the separate hand-worked returns. Independent review is still needed. T4E code 35 has no printed explanation, so it stops the estimate.
### 2026-12-23 20:55 - #56 - Sonnet 5.6 - hand-worked returns
- Did: worked 8 returns for EI, workers' compensation and social assistance from the 2025 CRA forms, in tests/returns/ei-social-benefits/.
- Tested: a separate exact-arithmetic script matched all 1,179 money entries. The typecheck and the format test pass. The engine was not run on these returns.
- Left or unclear: the builder's engine still has to be compared with them. Only the T4E repayment chart rows are listed, not the line 23500 worksheet, as the coordinator decided.
