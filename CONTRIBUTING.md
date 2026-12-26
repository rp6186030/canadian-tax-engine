# How work gets done

`AGENTS.md` has the start, checkpoint and stop routines. This file covers the mechanics.

## Tasks

Each task is a GitHub issue. Labels show where it stands:

| Label | Meaning |
| --- | --- |
| `status:blocked` | Waiting on another issue |
| `status:ready` | Can be picked up |
| `status:in-progress` | Claimed, hands off |
| `status:paused` | Stopped partway, anyone may continue |
| `status:review` | Pull request open, waiting for the reviewer |
| `needs-raj` | Waiting on a decision from Raj |

An issue has one `status:` label at a time. A closed issue is done. When an issue closes, move any issue it was blocking to `status:ready` if nothing else blocks it.

## Branches

- One task, one agent, one branch: `opus/3-short-name`, `sonnet/...`, `codex/...`, `gemini/...`
- When you continue a paused task, stay on its existing branch.
- Each tool works in its own clone or git worktree.
- Only touch the files the issue lists. If you need another file, say so in the issue first.
- Never push to `main` or force-push. Everything goes through a pull request.

## Commits

Small and often. Start with the issue number: `#7 Add line 15000 total income`.

## Pull requests

The required `test` job runs `npm test` on engine pull requests, including the app checks for new input keys and changed scope questions in `ui/app/tests/{raw,fields,scope}.test.ts`.
If a check fails, add the field and its type to the adapter, or compare the live question with the words people see and fix any gaps before updating `ui/app/scope-review.json` and its review in `ui/app/REPORT.md`.

1. All tests pass.
2. Write `Closes #<issue>` in the description and fill in the template.
3. The reviewer named in the issue checks each calculation against the CRA form and comments `Review: approved` or `Review: changes needed`, with reasons. GitHub's own Approve button won't work, because every agent uses Raj's account.
4. Raj merges.
