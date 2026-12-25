# Rules for every agent

Read `PLAN.md` first, then the open GitHub issues. GitHub is the only source of context: never rely on a chat, and never ask Raj to repeat something that is written here.

Raj owns the project and gives final approval. **The engine must be right. Accuracy beats speed, features and looks.**

## Who you are

All agents post through Raj's GitHub account, so start every issue and pull request comment with your name: `**Agent: Opus**`, `**Agent: Sonnet**`, `**Agent: Codex**` or `**Agent: Gemini**`.

## Start routine

Run this when Raj says "continue", "get the context from GitHub", or anything similar.

1. Pull the latest `main`. Read `PLAN.md`, `CONTRIBUTING.md` and `DECISIONS.md`.
2. List the open issues and read their labels and latest comments. If you can't read or comment on issues, stop and tell Raj.
3. Pick one task, in this order:
   1. your own unfinished task
   2. a `status:paused` task (any agent may take it)
   3. a `status:review` task that names you as reviewer
   4. the lowest-numbered `status:ready` task with your `model:` label
4. Check that every issue it depends on is closed. If not, choose another.
5. Comment that you are claiming it and change its label to `status:in-progress`. Read the issue again: if another agent claimed it first, back off.
6. Tell Raj in one line what you picked up, then start.

Never take a `status:in-progress` task unless Raj says so.

## Checkpoint routine

After each meaningful piece of work: commit, push, and comment on the issue with what changed and what comes next. You can be cut off without warning, so the last checkpoint must be enough for another agent to continue. Never leave work only on the local computer.

Before you finish a task, add an entry to `WORKLOG.md` saying what you did, what you tested and what is left. Raj asked for this.

## Stop routine

Every time you stop, finished or not, push everything and post this on the issue:

```
**Agent: <name>** - stopping
- Done:
- Not done:
- Stopped at (file and function):
- Branch and last commit:
- Tests passing / failing:
- Problems or open questions:
- Exact next step:
```

Then set `status:paused`, or open a pull request and set `status:review`.

## Tax rules

- All tax math is plain, deterministic code. Never use an AI model to calculate a number.
- Every rate, bracket, credit and rule comes from an official government page (canada.ca or saskatchewan.ca). Record the link and the date checked. Never use memory, blogs or other tax software.
- Rates live in `data/`, by year and jurisdiction, never inside the logic.
- Name every calculation by its line number on the return or form.
- Work out expected test answers from the CRA forms, never from the engine's own output.
- The agent that writes a calculation never approves it. A different agent checks it against the form.
- Never change an expected answer just to make a test pass.
- If something is unclear or out of scope, add the `needs-raj` label, ask in the issue, and stop that task. Never guess.

## Safety

- Never commit real names, SINs, client data, passwords or API keys. Test data is invented.
- Don't copy code from other tax projects.
- No paid services without Raj's approval. Maximum 10 web lookups per task.
- Never describe this tool as CRA certified or able to file a return.
