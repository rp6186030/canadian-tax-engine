# BrightTax engine design

BrightTax estimates a 2025 T1 return. It is **not CRA certified** and **cannot file returns**. Read this before adding a slip, claim, credit or form.

## How a return is worked out

`calculateReturn(entries, rateFiles)` in `engine/return.ts`:

1. **Check the entries** (`engine/input/check-input.ts`). The answer is invalid (a mistake to fix), unsupported (with reasons and no number) or supported.
2. **Work through the forms in printed order.** Schedule 8, T2204, Schedule 7, then T1 Steps 2 to 5, SK428 and T1 Step 6.
3. **Return the lines, the refund or balance owing, and a checklist.**

The federal calculation checks [Form T691](minimum-tax-2025.md) before line 41700.
An earlier balance also needs the check before a claim reaches line 40427.

Each form line is written once with its printed label, its amount, a readable working and its sources: an entry, a rate, or an earlier line.

## The draft return

`engine/draft.ts` holds the return while it is worked out. When the form code reaches a printed total, it **asks** for each line that belongs in it. A line comes from one of these:

| Where from | Use it for | Where to add it |
| --- | --- | --- |
| Entered amounts | A box that goes straight onto a T1 line, such as tax deducted | `feeds` in the slip's file, and the line's printed label in `engine/federal/fed-lines.ts` |
| Its own calculation | Anything with a worksheet, limit or choice | A new file in `engine/federal/` or `engine/saskatchewan/`, and one line in `engine/added-lines.ts` |
| Nothing | The line stays blank | |

A calculation reads earlier lines and writes its own, ending with the line it was asked for, or returns `null` to leave it blank.

| Use | For | What stops the return |
| --- | --- | --- |
| `draft.get(form, line, part)` | A line that must exist, on any form | It has not been worked out |
| `draft.find(form, line)` | A T1 or SK428 line that may be blank | Its form has not reached it yet, so blank is not known |
| `draft.fed(line)` | The amounts entered for a line, one by one | |

**What the draft catches:** an entered amount above zero whose own line is blank or never read it, a calculation that is never used, a calculation that writes a T1 or SK428 line that is not its own, and a line read too early. Printed lines that only support another line, such as 40900 for 41000, are listed in `engine/supporting-lines.ts`.

**What it cannot catch:** wrong arithmetic inside a calculation, such as counting one entered amount twice. That needs hand-worked returns and a reviewer.

### Lines that need more than one calculation

The forms do not ask for these lines yet, or a single added line would give a wrong answer. Change the form code and its tests in the same pull request.

| Item | What it also needs |
| --- | --- |
| Donations, T1 34900 | Row 2 of the line 34990 worksheet |
| Split income, T1 40424, and rows 127, 131 and 133 | Their own rows in Part C, and the other lines Form T1206 changes |
| Minimum tax and carryover | T1 40427 before 42900 and T2209, T1 41700, SK428 rows 65 and 68, and T2036 before row 70 |
| Employer PRPP contributions, T1 20810; transfers, HBP and LLP | Schedule 7, before the RRSP deduction is worked out |
| EI, OAS and other benefits | T1 23500 and 25000. The return stops if a benefit needs them and they are missing |
| Self-employment | Schedule 8, before lines 22200, 22215, 30800, 31000 and 42100 |
| SK479 credits | `SK479` in `FORM_IDS`, then T1 47900 |
| Quebec abatement, T1 44000 | Asking for it in Step 6 |
| Gross amounts and "included on" lines, such as 12599 or 11410 | Nothing in the form code: the calculation of the net line writes them |

## The minimum tax check

Keep the check and the printed rows in step. `minimum-tax-lines.ts` writes Part 1,
`minimum-tax-return.ts` handles Parts 2 and 8 and the choice of tax, and
`minimum-tax-payable.ts` writes Parts 3 to 7 when minimum tax is due. A bound
that rules out minimum tax cannot supply a printed amount. Get the exact amount
or return a reason when the form must be shown.

`T691_T1_LINES` in `engine/federal/minimum-tax.ts` lists the T1 lines that change the answer. **A new
item must update this list** and build the T691 rows for its lines:

- A `used` line is already read as the form says. Check that the item writes it under that line number.
- A `stops` line throws as soon as it is written. Build its T691 rows, then mark it `used`.
- A line not on the list is skipped without notice. Read Form T691 for rows that the item changes
  without a T1 line, such as gifts of securities (row 26, Form T1170), employment expenses that are
  not added back (rows 70 to 75) and carrying charges that are added back in full (rows 2, 10 and 14).

## Adding a slip or claim

1. **Entries:** add `engine/input/sections/<name>.ts` (see `rrsp.ts` for a claim and `t4.ts` for slips) and one line in `sections/index.ts`. It says how to read the entry, what "none" looks like, what is not covered, what to warn about, and what it feeds. A missing entry is a mistake to fix, never the same as none. A box the item cannot handle must give a reason, never be ignored. For a slip with many boxes, `reader.optionalMoney` treats a box left out as blank. Never accept a SIN, account or transit number.
2. **Question:** remove the item's question from `engine/input/questions/`, or narrow it to what is still not covered. Never leave a gap: `tests/engine/input/coverage.test.ts` lists every printed line as worked out or blocked, and compares the list with the added calculations and the hand-worked returns. It cannot tell whether a question is worded well enough: the reviewer checks that. Move the item's lines to `WORKED_OUT` there, and update the list of question names in `check-input.test.ts`.
3. **Rates:** add them to `data/2025/` with their source. See `data/README.md`. Compare each one with its form in a new file, `tests/data/<name>-2025.test.ts`. Never put a rate in the code.
4. **Calculation:** add its file and its line in `engine/added-lines.ts`. Name each line as the form prints it. A row with no printed label is `Line 2`, with the explanation in the working. Add a new form to `FORM_IDS` in `engine/result.ts`. Only the line that is asked for goes in `added-lines.ts`.
5. **Zero assumptions:** the item's issue lists what the engine treated as zero because the item was missing. Build each one or block it.
6. **Tests:** hand-worked returns come from a different agent. Until they are added to the branch, one test in `coverage.test.ts` fails and names the lines that still need a return. See `tests/returns/README.md`. A third agent checks the code against the form.

A supported person is single, has no dependants, lived in Saskatchewan all year and may have an empty T4 list. Employment income without a T4 is still refused. Spouses and dependants are separate items.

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

## Building several items at once

Items meet only in short lists: `sections/index.ts`, `added-lines.ts`, the question files, the rate files, `WORKED_OUT` and the list of question names. When two items both add a line there, keep both. Put everything else in the item's own files. Test helpers fill in `NO_ENTRIES`, so a new entry does not break the other tests.

## What the tests do and do not catch

- **Caught:** type errors, rounding, duplicate or missing line sources, malformed rate files, lines with no owner, unused entries, and any difference from the hand-worked returns.
- **Not caught:** a wrong rate, rule or date copied from a form. A second agent must open the official source and check it.

## Running the tests

Requires Node 22.12 or later.

```sh
npm ci && npm test       # typecheck, then every test
npx vitest run tests/returns
```
