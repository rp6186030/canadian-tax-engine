# BrightTax Engine Design

BrightTax is a Canadian T1 tax **prep and estimate** tool. It is **not CRA certified** and **cannot file returns** (no NETFILE or EFILE). Today this repository holds only the engine foundation (`engine/` arithmetic, rate-file validation, and result format); real 2025 rate files, tax calculations, and the UI do not exist yet.

## Folders

- `engine/` — Deterministic tax math and core types (`money.ts`, `rate.ts`, `rate-file.ts`, `result.ts`). Pure ES2022 (`engine/tsconfig.json` sets `"types": []`) so it runs in a browser: no Node APIs, filesystem, clock, network, or runtime dependencies, and no hardcoded tax rates.
- `data/` — Official rate files at `data/<year>/<jurisdiction>.json` (`federal` or `saskatchewan`), plus `data/README.md`. Empty of real tax-year files today.
- `tests/` — Vitest tests (`tests/engine/*.test.ts`, `tests/data/rate-files.test.ts`, `tests/scaffold.test.ts`) and future invented test returns. File discovery belongs here, never in `engine/`.
- `docs/` — This design (`engine-design.md`) and CRA research (`line-map-2025-sk.md`).
- `ui/` — Empty placeholder (`ui/README.md`) until Raj approves the engine.

## How Data Flows

`parseRateFile` parses and deeply freezes rate files only, not taxpayer inputs. Both will feed future calculations in the order from `docs/line-map-2025-sk.md`:

`S8` (CPP/CPP2) → `T2204` (EI) → `S7` (RRSP) → `T1` Total income (`10100`–`15000`) → `T1` Net income (`20700`–`23600`) → `T1` Taxable income (`26000`) → `T1` Federal tax (Part A) → `5000-D1` (`30000` BPA; `34990` top-up after `33800`) → `T1` Federal credits (`30000`–`35000`) → `T1` Net federal tax (`42000`) → `SK428` Saskatchewan tax (`42800`) → `T1` Refund or balance owing (`48400` / `48500`).

Calculations will pass ordered `ResultLine` entries to `createResult` (`engine/result.ts`), producing a deeply frozen `Result` read with `getLine`, `moneyAt`, and `formatResult`.

## Money, Rates, and Rounding

Never use floating-point numbers for money or rates.

| Need | Helper (`file`) | Rule |
| --- | --- | --- |
| Whole-cent money | `cents`, `ZERO`, `parseDollars`, `formatDollars` (`engine/money.ts`) | Safe integers in cents (all money helpers validate both inputs and results); input strings use exact two decimals (`"57375.00"`). |
| Add, subtract, cap, floor | `add`, `subtract`, `minCents`, `maxCents`, `floorAtZero` (`engine/money.ts`) | Exact integer cents; use `floorAtZero` where CRA says `"if negative, enter 0"`, and keep signed `Cents` where CRA allows negatives. |
| Percentage of money | `parseRate`, `applyRate` (`engine/rate.ts`) | Exact `BigInt` ratio (`"14.5%"`, `0%`–`100%`), rounded half-up (0.5 cent away from zero). |
| Multiply then divide | `multiplyDivide` (`engine/money.ts`) | Keeps full `BigInt` precision until one final half-up round (e.g. `5000-D1` line `30000`). |
| Bracket constants & monthly tables | Copy verbatim in `data/` (`brackets`, `monthTable`) | Never sum previously rounded brackets or divide annual limits by 12. |

## How Lines Are Named

Every calculated output uses a `LineRef` (`{ form, part?, line }`) keyed uniquely by `lineKey` (`engine/result.ts`), with `form` from `FormId`: `'T1' | 'S7' | 'S8' | 'T2204' | '5000-D1' | 'SK428'`. Use the CRA form's exact line or row number for `line`, and include `part` as the full part or worksheet name when a form reuses line numbers (for example `{ form: 'S8', part: 'Part 3', line: '8' }` or `{ form: '5000-D1', part: 'Line 30000 worksheet', line: '7' }`; `formatResult` prints `S8, Part 3, line 8`). Each `ResultLine` records a plain `label`, typed `value` (`money` or `count`), readable `working`, and non-empty `basis` entries citing `'input'`, `'rate'` (4-digit `year`, `jurisdiction`, `id`), or an earlier `'line'`.

## Adding a Rate or a Calculated Line

- **Add a rate:** Add a key under `values` in `data/<year>/<jurisdiction>.json` using one of the five `RateValue` kinds (`amount`, `rate`, `date`, `brackets`, `monthTable`) with exact string amounts/rates and a `source` (`url`, `form`, `location`, `dateChecked`). See `data/README.md` for examples.
- **Add a calculated line (in future stages):** Write a pure function in `engine/` using `engine/money.ts`, `engine/rate.ts`, and a parsed `RateFile` (never hardcoded rates). Emit its `ResultLine` into `createResult` in dependency order, and add tests in `tests/` whose expected answers are worked out from the CRA form, never from engine output.

## What Automatic Checks Catch — and Do Not Catch

- **Caught automatically:** Type errors and normal Node/browser use in `engine/`, not every deliberate bypass (`npm run typecheck`); rounding, input and result safe-integer checks, and cent math (`tests/engine/money.test.ts`, `tests/engine/rate.test.ts`); duplicate `lineKey`, forward/self/missing line references, empty text or `basis`, invalid values or non-4-digit rate `year`, and mutation (`tests/engine/result.test.ts`); stray paths in `data/`, year/jurisdiction path mismatches, duplicate JSON keys, missing/unknown fields, non-`https` or non-`canada.ca`/`saskatchewan.ca` URLs, invalid or future `dateChecked`, malformed money/rates, non-contiguous brackets, and incomplete `0..12` month tables (`tests/engine/rate-file.test.ts`, `tests/data/rate-files.test.ts`).
- **NOT caught automatically:** Whether a number, constant, date, or formula actually matches the CRA form. A wrong value with a valid `canada.ca` link and today's `dateChecked` still passes every test. A second agent (never the author) must independently open the official source and check every value and formula against the CRA form before Raj approves.

## Running the Tests

Requires Node `>=22.12` (`.nvmrc` pins `22.22.2`). CI (`.github/workflows/test.yml`) runs the same install and test commands:

```sh
npm ci && npm test                            # install, typecheck (root + engine/), run all Vitest tests
npm run typecheck                             # TypeScript checks only
npx vitest run tests/data/rate-files.test.ts  # data/ rate-file gate only
```
