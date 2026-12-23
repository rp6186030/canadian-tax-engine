# BrightTax engine design

BrightTax estimates a 2025 T1 return. It is **not CRA certified** and **cannot file returns**. Read this before adding a slip, claim, credit or form.

## How a return is worked out

`calculateReturn(entries, rateFiles)` in `engine/return.ts`:

1. **Check the entries** (`engine/input/check-input.ts`). The answer is invalid (a mistake to fix), unsupported (with reasons and no number) or supported.
2. **Work through the forms in printed order.** Schedule 8, T2204, Schedule 7, then T1 Steps 2 to 5, SK428 and T1 Step 6.
3. **Return the lines, the refund or balance owing, and a checklist.**

Each form line is written once with its printed label, its amount, a readable working and its sources: an entry, a rate, or an earlier line.

## The draft return

`engine/draft.ts` holds the return while it is worked out. When the form code reaches a printed total, it **asks** for each line that belongs in it. A line comes from one of these:

| Where from | Use it for | Where to add it |
| --- | --- | --- |
| Entered amounts | A box that goes straight onto a T1 line, such as tax deducted | `feeds` in the slip's file, and the line's printed label in `engine/federal/fed-lines.ts` |
| Its own calculation | Anything with a worksheet, limit or choice | A new file in `engine/federal/` or `engine/saskatchewan/`, and one line in `engine/added-lines.ts` |
| Nothing | The line stays blank | |

A calculation can read any earlier line (`draft.get`, `draft.find`) and the entered amounts for a line (`draft.fed`). It writes its own lines, ending with the line it was asked for, or returns `null` to leave it blank.

`draft.finish()` stops the return if an entered amount or a calculation was never used. Nothing is dropped without notice.

**Some lines are not asked for on purpose**, because they change more than one total: T1 34900, 40424 and rows 127, 131 and 133, and minimum tax. Lines 23500 and 25000 stop the return if a benefit needs them and they are missing. To add one of these, change the form code and its tests in the same pull request.

## Adding a slip or claim

1. **Entries:** add `engine/input/sections/<name>.ts` (see `rrsp.ts` for a claim and `t4.ts` for slips) and one line in `sections/index.ts`. It says how to read the entry, what "none" looks like, what is not covered, what to warn about, and what it feeds. A missing entry is a mistake to fix, never the same as none. A box the item cannot handle must give a reason, never be ignored.
2. **Question:** remove the item's question from `engine/input/questions/`, or narrow it to what is still not covered. Never leave a gap: `tests/engine/input/coverage.test.ts` checks that every printed line is either worked out or blocked.
3. **Rates:** add them to `data/2025/` with their source. See `data/README.md`. Never put a rate in the code.
4. **Calculation:** add its file and its line in `engine/added-lines.ts`. Name each line as the form prints it. Form names are in `FORM_IDS` in `engine/result.ts`.
5. **Zero assumptions:** the item's issue lists what the engine treated as zero because the item was missing. Build each one or block it.
6. **Tests:** hand-worked returns come from a different agent. See `tests/returns/README.md`. A third agent checks the code against the form.

A supported person is single, has no dependants, lived in Saskatchewan all year and has at least one T4. Spouses, dependants and returns without a T4 are separate items.

## Money, rates and rounding

Never use floating-point numbers for money or rates.

| Need | Helper | Rule |
| --- | --- | --- |
| Money | `cents`, `parseDollars`, `formatDollars` (`engine/money.ts`) | Whole cents. Entries are text such as `"57375.00"` |
| Add, subtract, limit | `add`, `subtract`, `minCents`, `maxCents`, `floorAtZero` | Use `floorAtZero` only where the form says to enter 0 if negative |
| Percentage | `parseRate`, `applyRate` (`engine/rate.ts`) | Exact, rounded once to the nearest cent, half a cent away from zero |
| Multiply then divide | `multiplyDivide` | Exact until one final rounding |
| A printed "Add lines" row | `addLines` (`engine/federal/worksheet.ts`) | Shows every line it added |
| Bracket constants and monthly tables | Copied from the form into `data/` | Never worked out again |

## What the tests do and do not catch

- **Caught:** type errors, rounding, duplicate or missing line sources, malformed rate files, lines with no owner, unused entries, and any difference from the hand-worked returns.
- **Not caught:** a wrong rate, rule or date copied from a form. A second agent must open the official source and check it.

## Running the tests

Requires Node 22.12 or later.

```sh
npm ci && npm test       # typecheck, then every test
npx vitest run tests/returns
```
