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
### 2026-12-23 20:52 - #87 - Sonnet 5.6 - hand-worked returns
- Did: added 6 hand-worked returns with tips in `tests/returns/tips/`, worked from the 2025 CRA forms. I did not look at the builder's work or the engine's answers.
- Tested: a second script matched all 648 amounts. The typecheck and the return format test pass. The new returns have not been run against the engine.
- Left or unclear: someone still has to run these against the engine. The format test does not look inside the new folder.
