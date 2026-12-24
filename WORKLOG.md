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
