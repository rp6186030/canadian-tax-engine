# 2025 Federal Personal Tax Return (T1) Coverage Inventory

**Author:** Agent: Gemini  
**Reviewer:** Codex  
**Issue:** #33  
**Date checked:** `2026-12-22`  
**Engine snapshot:** `origin/main` commit `b31554f` (`b31554feeb74298d5845d22ed7b3468fe246f115`)  
**Scope of this document:** Inventory only — no tax rates, thresholds, dollar maximums, or calculation formulas. All items come from official 2025 CRA sources on `canada.ca` (saved local copies in `/tmp/cra-audit-2025-CkpIWK/` plus 10 `canada.ca` web lookups). Anything not verified from an opened official source is marked as **Not confirmed**.

> **Disclaimer:** BrightTax is a personal tax prep and estimate tool only. It is **not** CRA certified and does **not** file returns (no NETFILE or EFILE).

---

## 1. Summary of Current Engine Coverage (`engine/` & `engine/input/scope.ts` at `b31554f`)

Current engine coverage reflects what is implemented in `engine/` at `origin/main` commit `b31554f` and allowed by `engine/input/scope.ts`:

- **Implemented calculation modules (`engine/`):**
  - `engine/input/types.ts`, `engine/input/scope.ts`, `engine/input/check-input.ts` — Input validation and scope gating for 2025 single full-year Saskatchewan residents with T4 employment income and basic RRSP inputs.
  - `engine/federal/cpp.ts` — Schedule 8 Parts 2, 3, 3a, 3b (non-Quebec employment CPP/CPP2 only; produces base CPP for line `30800`, enhanced CPP deduction for line `22215`, and CPP overpayment for line `44800`).
  - `engine/federal/ei.ts` — Form T2204 (non-Quebec employment EI only; produces EI credit for line `31200` and EI overpayment for line `45000`).
  - `engine/federal/rrsp.ts` — Schedule 7 Parts A–D (basic RRSP/PRPP/SPP deduction for line `20800` and unused carryforward on Part D line `23`; skips Schedule 7 when all contributions are deducted within limit; HBP, LLP, transfers, and employer PRPP assumed zero).
  - `engine/federal/income.ts` — T1 Steps 2, 3, and 4 (`10100`, rows `21`, `28`, `15000`, row `34`, `20600`, `20700`, `20800`, `21200`, `22215`, `23300`, `23400`, `23500` hardcoded zero, `23600`, row `57`, `26000`).
  - `engine/federal/credits.ts` — T1 Step 5 Part B (`30000`, rows `84`–`85`, `30800`, `31200`, `31260`, rows `96`, `98`, `101`, `106`, `33500`, `33800`, `34990`, `35000`) and `5000-D1` worksheets for lines `30000` and `34990`.
  - `engine/federal/tax.ts` — T1 Step 5 Part A (rows `70`–`76`) and Part C (row `119`, `40400`, rows `122`, `125`, `42900`, rows `128`, `130`, `132`, `40600`, `41700`, `42000`).
  - `engine/saskatchewan/tax.ts` — Form SK428 (single full-year Saskatchewan resident, v1 credits only; feeds line `42800`).
  - `engine/return.ts` — End-to-end 2025 return assembly and T1 Step 6 (row `143`, `42800`, `43500`, row `149`, `43700`, `44800`, `45000`, `48200`, row `167`, `48400`, `48500`).
  - `engine/checklist.ts` — Non-calculating checklist items (missing T4/tax warnings, RRSP carryforward reminder, possible non-capital loss, CWB and post-filing GST/HST credit notices, payment due date).

**Coverage labels used in tables below:**
- **`yes`** — Fully calculated in `engine/` for all federal situations on that line.
- **`partly`** — Calculated in `engine/` for Version 1 scope (non-Quebec single full-year SK resident, T4 employment income and basic RRSP only), while other inputs/schedules/lines feeding it are assumed zero or refused by `engine/input/scope.ts`.
- **`no`** — Not calculated in `engine/` today (including lines emitted only as a hardcoded zero placeholder such as `23500`).

---

## 2. 2025 Federal T1 (`5000-R E (25)`) Line-by-Line Inventory

Source: `5000-R E (25)` (pages 1–8), cross-checked with `5000-D1 E (25)`, `5000-G` (2025), `5000-S7 E (25)`, `5000-S8 E (25)`, `5000-S11 E (25)`, and `T2204 E (25)`.

### Step 1 – Identification and other information (`5000-R` pages 1–2)

| Line / Field | Printed name | Form or schedule | Slips and boxes | Covered today | Notes |
| --- | --- | --- | --- | --- | --- |
| Page 1 — Identification | First name, Last name, Mailing address, PO Box, RR, City, Prov./Terr., Postal code, Email address, SIN/TTN/ITN, Language of correspondence | `5000-R` p. 1 | — | no | Intentionally excluded from `engine/input/types.ts` (no PII stored in engine). |
| Page 1 — Date of birth | Date of birth (Year Month Day) | `5000-R` p. 1 | — | partly | `birthYear` and `birthMonth` accepted in `engine/input/types.ts` (used for Schedule 8 Part 2 months and age-65 scope check). Day not collected. Drives age-based credits (`30100`, `31400`, `31600`, `45200`, `45300`, `45350`). |
| Page 1 — Date of death | If this return is for a deceased person, enter the date of death | `5000-R` p. 1 | — | no | Blocked as unsupported in `scope.ts` (`DEATH_IN_YEAR`). Special rules in `5000-G` (Guide T4011 / Form RC552). |
| Page 1 — Marital status | Marital status on December 31, 2025 (1 Married, 2 Living common-law, 3 Widowed, 4 Divorced, 5 Separated, 6 Single); date of change if changed in 2025 | `5000-R` p. 1 | — | partly | Accepted in `engine/input/types.ts`; only `single` is supported in `scope.ts`. Affects `30300`, `30400`, `32600`, `45200`, `45300`, provincial credits, and post-filing benefits (CCB, CGEB/GST/HST credit, GIS). |
| Page 1 — Residence information | Province or territory of residence on December 31, 2025; current province/territory if different; provinces/territories of business permanent establishments if self-employed; date of entry / date of departure | `5000-R` p. 1; Form T2203 (if multi-jurisdiction business); Form T1248 (factual resident) | — | partly | `residentOfSaskatchewanAllYear` boolean in `engine/input/types.ts`; only full-year SK supported. Determines which provincial Form 428/479 applies (or Quebec `5005-R` + Revenu Québec `TP-1`). Entry/departure dates affect prorated non-refundable credits (`5000-G`). |
| Page 1 — Spouse's or common-law partner's information | Their first name; Their SIN/TTN/ITN; Tick box if self-employed; Net income from line `23600` of their return; Amount of UCCB from line `11700` of their return; Amount of UCCB repayment from line `21300` of their return | `5000-R` p. 1; Schedule 5; Schedule 2; Schedule 6; `5000-D1` | — | no | Out of scope (`NOT_SINGLE`). Spouse's `23600`, `11700`, `21300` feed `30300`, `30425`, `32600`, `45200`, `45300`, provincial credits, and post-filing benefits. |
| `17200`, `17100` | Do not use this area | `5000-R` p. 1 (CRA internal) | — | no | Printed CRA-only administrative fields on page 1; taxpayer leaves blank. |
| Page 2 — Elections Canada | A) Do you have Canadian citizenship? B) Authorization to share info with Elections Canada (National Register of Electors / Register of Future Electors) | `5000-R` p. 2 | — | no | Administrative election only; no tax calculation effect. |
| Page 2 — Indian Act – Exempt income | Tick this box if you have income that is exempt under the Indian Act | `5000-R` p. 2; Form T90 | T4 boxes `69`, `71`, `88`, `94`, `95` (and T4A — Not confirmed) | no | Blocked in `scope.ts` (`INDIAN_ACT_EXEMPT_INCOME`). Form T90 feeds CWB (`45300`), Canada training credit limit, and provincial/territorial benefits. |
| `26600` | Foreign property — Did you own or hold specified foreign property where the total cost amount at any time in 2025 was more than the reporting threshold? | `5000-R` p. 2; Form T1135 | — | no | Blocked in `scope.ts` (`FOREIGN_PROPERTY`). Reporting compliance question only; triggers Form T1135. |

---

### Step 2 – Total income (`5000-R` page 3)

| Line (Row) | Printed name | Form or schedule | Slips and boxes | Covered today | Notes |
| --- | --- | --- | --- | --- | --- |
| `10100` (row `1`) | Employment income | `5000-R` p. 3 | T4 box `14` | yes | Calculated in `engine/federal/income.ts` (`sum(t4Slips[].box14)`). Feeds `31260`, `45200`, `45300`, and provincial returns via `23600`/`26000`. |
| `10105` | Tax-exempt income for emergency services volunteers | `5000-R` p. 3 | T4 box `87` | no | Informational sub-line (not added into row `21`). Blocked in `scope.ts` (`EMERGENCY_VOLUNTEER`). Interacts with `31220` / `31240`. |
| `10120` | Commissions included on line 10100 | `5000-R` p. 3 | T4 box `42` | no | Informational sub-line (already in `10100`). Blocked in `scope.ts` (`COMMISSIONS`). |
| `10130` | Wage-loss replacement contributions | `5000-R` p. 3 | — (employer/plan records; slip boxes Not confirmed) | no | Informational sub-line used to reduce taxable wage-loss replacement plan benefits included in `10100`. |
| `10400` (row `2`) | Other employment income | `5000-R` p. 3 | T4A (specific boxes Not confirmed), foreign employment, tips, research grants | no | Blocked in `scope.ts` (`EMPLOYMENT_INCOME_NOT_ON_T4`). Feeds `31260` (Canada employment amount) and `45200`. |
| `11300` (row `3`) | Old age security (OAS) pension | `5000-R` p. 3 | T4A(OAS) box `18` | no | Blocked in `scope.ts` (`OTHER_INCOME`). Feeds OAS recovery tax calculation on `5000-D1` line `23500`. |
| `11400` (row `4`) | CPP or QPP benefits | `5000-R` p. 3 | T4A(P) box `20` | no | Blocked in `scope.ts` (`OTHER_INCOME`). Quebec residents also receive QPP benefits on T4A(P) / RL-2. |
| `11410` | Disability benefits included on line 11400 | `5000-R` p. 3 | T4A(P) box `16` | no | Informational sub-line (already in `11400`). Receiving CPP/QPP disability affects Schedule 8 Part 2 months (`scope.ts`: `CPP_QPP_DISABILITY`). |
| `11500` (row `5`) | Other pensions and superannuation | `5000-R` p. 3 | T4A boxes `016`, `024`, `133`, `194` (and `018` lump-sum SPP/RPP if 65+ or death of spouse); T4RIF boxes `16`, `22` (if 65+ or death of spouse); T3 box `31`; T5 box `19` (if 65+ or death of spouse) (`5000-G` Retirement income summary table) | no | Blocked in `scope.ts`. Feeds pension income splitting (`11600`/`21000`, Form T1032) and pension income amount (`31400`, `5000-D1`), and provincial pension income credit. |
| `11600` (row `6`) | Elected split-pension amount | Form T1032 | — (transferred from spouse's `11500` / eligible `12900`) | no | Out of scope (`NOT_SINGLE`, `OTHER_INCOME`). Also feeds `31400` and provincial pension credit. |
| `11700` (row `7`) | Universal child care benefit (UCCB) | `5000-R` p. 3 | RC62 (exact box Not confirmed; `5000-R` says "see the RC62 slip") | no | Blocked in `scope.ts`. Excluded from adjusted net income on `5000-D1` lines `23500`, `25000`, `45200`. |
| `11701` | UCCB amount designated to a dependant | `5000-R` p. 3 | RC62 | no | Informational sub-line for single parents designating UCCB to an eligible dependant. |
| `11900` (row `8`) | Employment insurance (EI) and other benefits | `5000-R` p. 3 | T4E box `14` | no | Blocked in `scope.ts`. Triggers EI clawback check on `5000-D1` line `23500` (using T4E repayment chart). |
| `11905` | Employment insurance maternity and parental benefits, and provincial parental insurance plan (PPIP) benefits | `5000-R` p. 3 | T4E / Quebec PPIP slip (exact boxes Not confirmed) | no | Informational sub-line (Quebec residents report PPIP maternity/parental benefits here as well). |
| `12000` (row `9`) | Taxable amount of dividends from taxable Canadian corporations — Amount of dividends (eligible and other than eligible) | `5000-D1` p. 1 | T3 boxes `32`, `50`; T4PS boxes `25`, `31`; T5 boxes `11`, `25`; T5013 boxes `130`, `133` (`5000-D1` p. 1) | no | Blocked in `scope.ts`. Drives federal dividend tax credit (`40425`) and provincial dividend tax credit on Form 428; can interact with AMT (`T691`) and TOSI (`T1206`). |
| `12010` | Taxable amount of dividends (other than eligible) | `5000-D1` p. 1 | T3 box `32`; T4PS box `25`; T5 box `11`; T5013 box `130` (`5000-D1` p. 1) | no | Sub-line of `12000` (not added separately). Separates non-eligible from eligible dividends for `40425` and provincial Form 428 dividend tax credit. |
| `12100` (row `10`) | Interest and other investment income | `5000-D1` p. 1 | T3 box `25`; T5 boxes `13`, `14`, `15`, `30` (and `19` if under 65 / non-spousal-death); T5013 boxes `128`, `135`, `146`; CRA NOA refund interest; foreign investment income (`5000-D1` p. 1, `5000-G`) | no | Blocked in `scope.ts`. Can interact with TOSI (`T1206`) for minors/specified individuals. |
| `12200` (row `11`) | Net partnership income (limited or non-active partners only) | `5000-R` p. 3 | T5013 (exact boxes Not confirmed) | no | Blocked in `scope.ts`. |
| `12500` (row `12`) | Registered disability savings plan (RDSP) income | `5000-R` p. 3 | T4A box `131` | no | Blocked in `scope.ts`. Excluded from adjusted net income on `5000-D1` lines `23500`, `25000`, `45200`. |
| `12599` | Rental income — Gross | Form T776 | — (rental records; T5013 if partnership, Not confirmed) | no | Gross informational line; not summed into `15000`. |
| `12600` (row `13`) | Rental income — Net | Form T776 | — | no | Blocked in `scope.ts`. |
| `12700` (row `14`) | Taxable capital gains | Schedule 3 (`5000-S3`) | T5008, T3, T5, T5013 (exact capital gains boxes Not confirmed) | no | Blocked in `scope.ts`. Interacts with `25300`, `25395`, `25400`, minimum tax (`Form T691`), and TOSI (`Form T1206`). |
| `12799` | Support payments received — Total | `5000-R` p. 3 | — (court order / written agreement) | no | Gross informational line; not summed into `15000`. |
| `12800` (row `15`) | Support payments received — Taxable amount | `5000-R` p. 3 | — (court order / written agreement) | no | Blocked in `scope.ts`. |
| `12900` (row `16`) | Registered retirement savings plan (RRSP) income | `5000-R` p. 3; Schedule 7 (if HBP/LLP shortfall) | T4RSP boxes `16`, `18`, `20`, `22`, `26`, `28`, `34` (`5000-G` Retirement income summary table) | no | Blocked in `scope.ts`. Box `16` annuity payments can qualify for `31400` and pension splitting if 65+ or on death of spouse (`5000-D1` p. 5). |
| `12905` (row `17`) | Taxable first home savings account (FHSA) income | Schedule 15 (`5000-S15`) | T4FHSA (exact boxes Not confirmed) | no | Blocked in `scope.ts` (`FHSA_ACTIVITY`). |
| `12906` (row `18`) | Taxable FHSA income – other | Schedule 15 (`5000-S15`) | T4FHSA (exact boxes Not confirmed) | no | Blocked in `scope.ts` (`FHSA_ACTIVITY`). |
| `13000` (row `19`) | Other income (specify) | `5000-R` p. 3 | T4 boxes `66`, `67`; T4A boxes `018`, `024`, `106`, `133`, `194` (when not on `11500`); T4A-RCA boxes `14`, `16`, `18`, `20`; T4RIF boxes `16`, `18`, `22` (when not on `11500`); T3 boxes `22`, `26` (`5000-G` Retirement income summary table; other T4A boxes Not confirmed) | no | Blocked in `scope.ts`. Catch-all income line (retiring allowances, RESP EAPs, lump sums, death benefits, etc.). |
| `13010` (row `20`) | Taxable scholarships, fellowships, bursaries and artists' project grants | `5000-R` p. 3 | T4A (exact box Not confirmed) | no | Blocked in `scope.ts`. Interacts with enrolment months on Schedule 11 (`32010`/`32020`). |
| row `21` | Add lines 1 to 20 | `5000-R` p. 3 | — | partly | Calculated in `engine/federal/income.ts` (carries `10100` only; lines 2–20 assumed zero). |
| `13499` | Self-employment income — Business income — Gross | Form T2125 (Guide T4002) | T4A, T5018, T1204, T4 boxes `81`–`83` (exact mapping Not confirmed) | no | Gross informational line. Blocked in `scope.ts` (`SELF_EMPLOYMENT`). |
| `13500` (row `22`) | Self-employment income — Business income — Net | Form T2125 (Guide T4002) | Same as `13499` | no | Blocked in `scope.ts`. Feeds Schedule 8 (CPP on self-employment), Schedule 13 (EI), `45200`, `45300`, and Form T2203 if multi-province. Quebec: also feeds Schedule 10 / line `22300` PPIP. |
| `13699` | Self-employment income — Professional income — Gross | Form T2125 (Guide T4002) | — | no | Gross informational line. Blocked in `scope.ts`. |
| `13700` (row `23`) | Self-employment income — Professional income — Net | Form T2125 (Guide T4002) | — | no | Blocked in `scope.ts`. Feeds Schedule 8, Schedule 13, `45200`, `45300`. |
| `13899` | Self-employment income — Commission income — Gross | Form T2125 (Guide T4002) | T4A (exact box Not confirmed) | no | Gross informational line. Blocked in `scope.ts`. |
| `13900` (row `24`) | Self-employment income — Commission income — Net | Form T2125 (Guide T4002) | Same as `13899` | no | Blocked in `scope.ts`. Feeds Schedule 8, Schedule 13, `45200`, `45300`. |
| `14099` | Self-employment income — Farming income — Gross | Form T2042 / AgriStability/AgriInvest (Guide T4002) | T4A / T5013 (Not confirmed) | no | Gross informational line. Blocked in `scope.ts`. |
| `14100` (row `25`) | Self-employment income — Farming income — Net | Form T2042 (Guide T4002) | Same as `14099` | no | Blocked in `scope.ts`. Feeds Schedule 8, Schedule 13, `45200`, `45300`, `47556`. |
| `14299` | Self-employment income — Fishing income — Gross | Form T2121 (Guide T4002) | T4 boxes `78`–`80` (`scope.ts`) | no | Gross informational line. Blocked in `scope.ts`. |
| `14300` (row `26`) | Self-employment income — Fishing income — Net | Form T2121 (Guide T4002) | T4 boxes `78`–`80` (`scope.ts`) | no | Blocked in `scope.ts`. Feeds Schedule 8, Schedule 13, `45200`, `45300`. |
| row `27` | Add lines 22 to 26 (Net self-employment income) | `5000-R` p. 3 | — | no | Subtotal row; assumed zero in `engine/federal/income.ts`. |
| row `28` | Line 21 plus line 27 | `5000-R` p. 3 | — | partly | Calculated in `engine/federal/income.ts` (carries row `21` only; row `27` assumed zero). |
| `14400` (row `29`) | Workers' compensation benefits | `5000-R` p. 3 | T5007 box `10` | no | Blocked in `scope.ts`. Included in `15000`/`23600` (affects income-tested credits & benefits) then deducted on `25000` so not taxed. |
| `14500` (row `30`) | Social assistance payments | `5000-R` p. 3 | T5007 (exact box Not confirmed; `5000-R` does not print box number for `14500`) | no | Blocked in `scope.ts`. Included in `15000`/`23600`, deducted on `25000`. |
| `14600` (row `31`) | Net federal supplements paid | `5000-R` p. 3 | T4A(OAS) box `21` | no | Blocked in `scope.ts`. GIS/Allowance; triggers `5000-D1` worksheet for `23500` and `25000`. |
| `14700` (row `32`) | Add lines 29 to 31 (see line 25000 in Step 4) | `5000-R` p. 3 | — | no | Subtotal of non-taxable social benefits included in net income; assumed zero in `engine/federal/income.ts`. |
| `15000` (row `33`) | Total income (Line 28 plus line 32) | `5000-R` p. 3 | — | partly | Calculated in `engine/federal/income.ts` (carries row `28` only; row `32` assumed zero). |

---

### Step 3 – Net income (`5000-R` page 4)

| Line (Row) | Printed name | Form or schedule | Slips and boxes | Covered today | Notes |
| --- | --- | --- | --- | --- | --- |
| row `34` | Enter the amount from line 33 of the previous page | `5000-R` p. 4 | — | yes | Calculated in `engine/federal/income.ts` (carries `15000`). |
| `20600` | Pension adjustment | `5000-R` p. 4 | T4 box `52`; T4A box `034` | partly | Calculated in `engine/federal/income.ts` from T4 box `52` (informational; NOT subtracted in `23300`). T4A box `034` not covered. Reduces next year's RRSP room. |
| `20700` (row `35`) | Registered pension plan (RPP) deduction | `5000-R` p. 4 | T4 box `20` (and past service boxes `74`, `75`); T4A box `032` | partly | Calculated in `engine/federal/income.ts` from T4 box `20` only (boxes `74`/`75`, T4A box `032`, and non-T4 RPP blocked in `scope.ts`). Reduces `23600` (provincial impact). |
| `20800` (row `36`) | RRSP deduction | Schedule 7 (`5000-S7`) | RRSP / PRPP / SPP contribution receipts | partly | Calculated in `engine/federal/rrsp.ts` + `income.ts` for basic contributions and carryforward; HBP (`24600`), LLP (`24620`), transfers (`24640`), and employer PRPP (`20810`) assumed zero / blocked in `scope.ts`. Reduces `23600` (provincial impact). |
| `20805` (row `37`) | FHSA deduction | Schedule 15 (`5000-S15`) | T4FHSA (exact boxes Not confirmed) | no | Blocked in `scope.ts` (`FHSA_ACTIVITY`). Schedule 15 is also required even with zero deduction if an FHSA was opened/active (`scope.ts`). Reduces `23600` (provincial impact). |
| `20810` | Pooled registered pension plan (PRPP) employer contributions | `5000-R` p. 4; Schedule 7 line `12` | PRPP contribution receipts | no | Informational on T1 (NOT summed into `23300`); reduces RRSP deduction limit on Schedule 7. Blocked in `scope.ts` (`EMPLOYER_PRPP`). |
| `21000` (row `38`) | Deduction for elected split-pension amount | Form T1032 | — | no | Out of scope (`NOT_SINGLE`). Reduces `23600` (provincial impact and OAS clawback/age amount). |
| `21200` (row `39`) | Annual union, professional, or like dues | `5000-R` p. 4 | T4 box `44`; union/professional dues receipts | partly | Calculated in `engine/federal/income.ts` from T4 box `44` only (dues outside T4 blocked in `scope.ts`). Reduces `23600` (provincial impact). |
| `21300` (row `40`) | Universal child care benefit (UCCB) repayment | `5000-R` p. 4 | RC62 box `12` | no | Blocked in `scope.ts`. Added back in adjusted net income on `5000-D1` lines `23500`, `25000`, `45200`. |
| `21400` (row `41`) | Child care expenses | Form T778 | — (child care receipts) | no | Out of scope (`DEPENDANTS`, `OTHER_DEDUCTIONS`). Reduces `23600` (provincial impact and CCB/CGEB). |
| `21500` (row `42`) | Disability supports deduction | Form T929 | — (receipts) | no | Blocked in `scope.ts`. Also feeds Refundable medical expense supplement (`45200`). |
| `21699` | Business investment loss — Gross | Guide T4037 | — | no | Gross informational line. |
| `21700` (row `43`) | Business investment loss — Allowable deduction | Guide T4037 | — | no | Blocked in `scope.ts`. |
| `21900` (row `44`) | Moving expenses | Form T1-M | — (receipts) | no | Blocked in `scope.ts`. |
| `21999` | Support payments made — Total | `5000-R` p. 4 | — (court order / written agreement) | no | Gross informational line. |
| `22000` (row `45`) | Support payments made — Allowable deduction | `5000-R` p. 4 | — (court order / written agreement) | no | Blocked in `scope.ts`. |
| `22100` (row `46`) | Carrying charges, interest expenses and other expenses | `5000-D1` p. 2 | T5013 (exact boxes Not confirmed); investment statements | no | Blocked in `scope.ts`. |
| `22200` (row `47`) | Deduction for CPP or QPP contributions on self-employment income and other earnings | Schedule 8 (`5000-S8` / QC `5005-S8`) or Form RC381 | — (computed from self-employment income / CPT20) | no | Blocked in `scope.ts` (`SELF_EMPLOYMENT`, `CPT20_ELECTION`, `QUEBEC_QPP`). |
| `22215` (row `48`) | Deduction for CPP or QPP enhanced contributions on employment income | Schedule 8 (`5000-S8` / QC `5005-S8`) or Form RC381 | T4 boxes `16`, `16A` (and `17`, `17A` for QPP) | partly | Calculated in `engine/federal/cpp.ts` + `income.ts` for non-QC CPP employment income only; QPP/RC381, CPT20/CPT30, disability, deceased, under-18/Dec-18 with CPP are out of scope. Reduces `23600` (provincial impact). |
| *`22300` (Quebec only — not on `5000-R`)* | *Deduction for PPIP premiums on self-employment income (for residents of Quebec only)* | *`5005-R`; Schedule 10 (`5005-S10`)* | *—* | *no* | *Documented in `5000-G` for Quebec federal return (`5005-R`) only; does not appear on `5000-R`.* |
| `22400` (row `49`) | Exploration and development expenses | Form T1229 | T5013 / T101 / T5003 (exact boxes Not confirmed) | no | Blocked in `scope.ts`. |
| `22900` (row `50`) | Other employment expenses | Form T777 / T777S / TL2 (Guide T4044); Form T2200 | T4 box `77` (workers' comp repaid); employer Form T2200 | no | Blocked in `scope.ts` (`OTHER_DEDUCTIONS`, `WORKERS_COMPENSATION_REPAID`). |
| `23100` (row `51`) | Clergy residence deduction | Form T1223 | — | no | Blocked in `scope.ts`. |
| `23200` (row `52`) | Other deductions (specify) | `5000-R` p. 4 | T4RIF box `22` (if negative), T4RSP box `28` (if negative) (`5000-G`); T4E repayment; RDSP repayment; legal fees | no | Blocked in `scope.ts`. RDSP repayment included here is added back on `5000-D1` lines `23500`, `25000`, `45200`. |
| `23300` (row `53`) | Add lines 35 to 52 | `5000-R` p. 4 | — | partly | Calculated in `engine/federal/income.ts` (`20700 + 20800 + 21200 + 22215` only; other deductions assumed zero). |
| `23400` (row `54`) | Net income before adjustments (Line 34 minus line 53; if negative, show in brackets) | `5000-R` p. 4 | — | yes | Calculated in `engine/federal/income.ts` (signed difference; feeds `23600` and `checklist.ts` loss note). |
| `23500` (row `55`) | Social benefits repayment | `5000-D1` p. 2 | T4A(OAS) box `20`; T4E repayment chart | no | Emitted as hardcoded `ZERO` in `engine/federal/income.ts` because EI/OAS are not covered; actual `5000-D1` calculation not implemented. Also feeds line `42200` in Step 6. |
| `23600` (row `56`) | Net income (Line 54 minus line 55; if negative, enter "0"; see Form T1A if negative) | `5000-R` p. 4 | — | partly | Calculated in `engine/federal/income.ts` (`max(0, 23400 - 23500)` with `23500` hardcoded zero; Form T1A not calculated). **Key cross-return driver:** feeds federal `30000`, `30100`, `33099` threshold, `45200`, Schedule 6 (CWB), provincial Form 428/479 income-tested credits, and post-filing benefits (CCB, CGEB/GST/HST credit, GIS, CDCP, CDB). |

---

### Step 4 – Taxable income (`5000-R` page 5)

| Line (Row) | Printed name | Form or schedule | Slips and boxes | Covered today | Notes |
| --- | --- | --- | --- | --- | --- |
| row `57` | Enter the amount from line 56 of the previous page | `5000-R` p. 5 | — | yes | Calculated in `engine/federal/income.ts` (carries `23600`). |
| `24400` (row `58`) | Canadian Armed Forces personnel and police deduction | `5000-R` p. 5 | T4 box `43` | no | Blocked in `scope.ts` (`FORCES_POLICE_DEDUCTION`). |
| `24900` (row `59`) | Security options deductions | Form T1212 (if applicable) | T4 boxes `39`, `41`, `91`, `92` | no | Blocked in `scope.ts` (`SECURITY_OPTIONS`). Can trigger AMT (`Form T691`). |
| `25000` (row `60`) | Other payments deduction | `5000-D1` p. 3 (if `14600 > 0`) | Derived from `14700` (T5007, T4A(OAS) box `21`) | no | Removes non-taxable `14400`/`14500`/`14600` from taxable income. |
| `25100` (row `61`) | Limited partnership losses of other years | `5000-R` p. 5 | — (prior NOA / tracking) | no | Blocked in `scope.ts`. |
| `25200` (row `62`) | Non-capital losses of other years | `5000-R` p. 5 | — (prior NOA / Form T1A) | no | Blocked in `scope.ts`. |
| `25300` (row `63`) | Net capital losses of other years | `5000-R` p. 5 | — (prior NOA / Schedule 3) | no | Blocked in `scope.ts`. |
| `25395` (row `64`) | Capital gains deduction for qualifying business transfers or qualifying cooperative conversions | Form T2048 | — | no | Blocked in `scope.ts`. Can trigger AMT (`Form T691`). |
| `25400` (row `65`) | Capital gains deduction | Form T657 | — (Schedule 3 / T3 / T5013) | no | Blocked in `scope.ts`. Can trigger AMT (`Form T691`). |
| `25500` (row `66`) | Northern residents deductions | Form T2222 | T4 boxes `32`, `33` (checklist indicators) | no | Blocked in `scope.ts`. `engine/input/scope.ts` flags T4 boxes `32`/`33` as non-blocking checklist notes. |
| `25600` (row `67`) | Additional deductions (specify) | `5000-R` p. 5 | T4A / foreign pension treaty-exempt / vow of perpetual poverty / adult basic education (details Not confirmed) | no | Blocked in `scope.ts`. Foreign pension deducted here is subtracted on `5000-D1` line `31400`. |
| `25700` (row `68`) | Add lines 58 to 67 | `5000-R` p. 5 | — | no | Omitted / assumed zero in `engine/federal/income.ts`. |
| `26000` (row `69`) | Taxable income (Line 57 minus line 68; if negative, enter "0") | `5000-R` p. 5 | — | partly | Calculated in `engine/federal/income.ts` (`max(0, row 57)` only; Step 4 deductions `24400`–`25700` assumed zero). **Key provincial driver:** feeds federal Step 5 Part A (`70`), every non-Quebec provincial/territorial Form 428 Part A tax bracket table, and Schedule 11 tuition cap. |

---

### Step 5, Part A – Federal tax on taxable income (`5000-R` page 5)

| Line (Row) | Printed name | Form or schedule | Slips and boxes | Covered today | Notes |
| --- | --- | --- | --- | --- | --- |
| row `70` | Amount from line 26000 | `5000-R` p. 5 | — | yes | Calculated in `engine/federal/tax.ts`. |
| row `71` | Bracket base threshold subtracted from line 70 | `5000-R` p. 5 | — | yes | Calculated in `engine/federal/tax.ts` using federal rate file. |
| row `72` | Line 70 minus line 71 (cannot be negative) | `5000-R` p. 5 | — | yes | Calculated in `engine/federal/tax.ts`. |
| row `73` | Applicable federal tax rate | `5000-R` p. 5 | — | yes | Rate looked up from `data/` in `engine/federal/tax.ts`. |
| row `74` | Line 72 multiplied by the percentage from line 73 | `5000-R` p. 5 | — | yes | Calculated in `engine/federal/tax.ts`. |
| row `75` | Cumulative tax constant added to line 74 | `5000-R` p. 5 | — | yes | Printed bracket constant from `data/` in `engine/federal/tax.ts`. |
| row `76` | Federal tax on taxable income (Line 74 plus line 75) | `5000-R` p. 5 | — | yes | Calculated in `engine/federal/tax.ts`; carried to row `119` (and used on Schedule 11 line `11`). |

---

### Step 5, Part B – Federal non-refundable tax credits (`5000-R` pages 5–6)

| Line (Row) | Printed name | Form or schedule | Slips and boxes | Covered today | Notes |
| --- | --- | --- | --- | --- | --- |
| `30000` (row `77`) | Basic personal amount | `5000-D1` p. 3 | — | yes | Full calculation (including phase-out worksheet) in `engine/federal/credits.ts`. Note: newcomers/emigrants proration (`5000-G`) is out of scope via `NOT_SASKATCHEWAN_ALL_YEAR`. |
| `30100` (row `78`) | Age amount (if you were born in 1960 or earlier) | `5000-D1` p. 4 | — | no | Blocked in `scope.ts` (`AGE_65_OR_OLDER`). Parallel provincial age amount on Form 428 (`58080`). Unused portion transferable on Schedule 2. |
| `30300` (row `79`) | Spouse or common-law partner amount | Schedule 5 (`5000-S5`) | — (uses spouse's `23600`) | no | Out of scope (`NOT_SINGLE`). Parallel provincial credit on Form 428. |
| `30400` (row `80`) | Amount for an eligible dependant | Schedule 5 (`5000-S5`) | — | no | Out of scope (`DEPENDANTS`). Parallel provincial credit on Form 428. |
| `30425` (row `81`) | Canada caregiver amount for spouse or common-law partner, or eligible dependant age 18 or older | Schedule 5 (`5000-S5`) | — | no | Out of scope (`NOT_SINGLE`, `DEPENDANTS`). |
| `30450` (row `82`) | Canada caregiver amount for other infirm dependants age 18 or older | Schedule 5 (`5000-S5`) | — | no | Out of scope (`DEPENDANTS`). |
| `30499` | Number of children you are claiming this amount for | Schedule 5 (`5000-S5`) | — | no | Count field feeding `30500`. |
| `30500` (row `83`) | Canada caregiver amount for infirm children under 18 years of age | Schedule 5 (`5000-S5`) | — | no | Out of scope (`DEPENDANTS`). |
| row `84` | Add lines 77 to 83 | `5000-R` p. 5 | — | partly | Calculated in `engine/federal/credits.ts` (carries `30000` only; rows `78`–`83` out of scope). |
| row `85` | Enter the amount from line 84 of the previous page | `5000-R` p. 6 | — | partly | Calculated in `engine/federal/credits.ts`. |
| `30800` (row `86`) | Base CPP or QPP contributions through employment income | Schedule 8 (`5000-S8` / QC `5005-S8`) or Form RC381 | T4 box `16` (QPP: box `17`) | partly | Calculated in `engine/federal/cpp.ts` + `credits.ts` for non-QC employment CPP only. Directly feeds provincial Form 428 (`58240`). |
| `31000` (row `87`) | Base CPP or QPP contributions on self-employment income and other earnings | Schedule 8 (`5000-S8` / QC `5005-S8`) or Form RC381 | — | no | Blocked in `scope.ts` (`SELF_EMPLOYMENT`, `CPT20_ELECTION`, `QUEBEC_QPP`). Feeds provincial Form 428 (`58280`). |
| `31200` (row `88`) | Employment insurance premiums through employment | Form T2204 (or QC Schedule 10 `5005-S10`) | T4 boxes `18`, `55` | partly | Calculated in `engine/federal/ei.ts` + `credits.ts` for non-QC T4 box `18` only (QC rates and box `55` out of scope). Feeds provincial Form 428 (`58300`). |
| *`31205` (Quebec only — not on `5000-R`)* | *Provincial parental insurance plan (PPIP) premiums paid (for residents of Quebec only)* | *`5005-R`; Schedule 10 (`5005-S10`)* | *T4 box `55`* | *no* | *Documented in `5000-G` for Quebec federal return (`5005-R`) only; does not appear on `5000-R`.* |
| *`31210` (Quebec only — not on `5000-R`)* | *PPIP premiums payable on employment income (for residents of Quebec only)* | *`5005-R`; Schedule 10 (`5005-S10`)* | *T4 box `56` (Not confirmed)* | *no* | *Documented in `5000-G` for Quebec federal return (`5005-R`) only; does not appear on `5000-R`.* |
| `31217` (row `89`) | Employment insurance premiums on self-employment and other eligible earnings | Schedule 13 (`5000-S13`) | — | no | Blocked in `scope.ts` (`SELF_EMPLOYMENT`). Feeds provincial Form 428. |
| `31220` (row `90`) | Volunteer firefighters' amount (VFA) | `5000-R` p. 6 | T4 box `87` (interacts with `10105`) | no | Blocked in `scope.ts` (`EMERGENCY_VOLUNTEER`, `OTHER_FEDERAL_CREDITS`). |
| `31240` (row `91`) | Search and rescue volunteers' amount (SRVA) | `5000-R` p. 6 | T4 box `87` (interacts with `10105`) | no | Blocked in `scope.ts` (`EMERGENCY_VOLUNTEER`, `OTHER_FEDERAL_CREDITS`). |
| `31260` (row `92`) | Canada employment amount | `5000-R` p. 6 | Derived from `10100` + `10400` | partly | Calculated in `engine/federal/credits.ts` using `10100` only (`10400` out of scope). |
| `31270` (row `93`) | Home buyers' amount | `5000-R` p. 6 | — (home purchase records) | no | Blocked in `scope.ts` (`OTHER_FEDERAL_CREDITS`). Some provinces have parallel credits (e.g. SK428). |
| `31285` (row `94`) | Home accessibility expenses | `5000-D1` p. 4 | — (receipts / invoices) | no | Blocked in `scope.ts`. |
| `31300` (row `95`) | Adoption expenses | `5000-R` p. 6 | — (receipts) | no | Blocked in `scope.ts`. |
| row `96` | Add lines 86 to 95 | `5000-R` p. 6 | — | partly | Calculated in `engine/federal/credits.ts` (`30800 + 31200 + 31260` only). |
| `31400` (row `97`) | Pension income amount | `5000-D1` p. 5; Form T1032 (if splitting) | Derived from `11500`, `11600`, T4RSP box `16` (`12900`) | no | Blocked in `scope.ts`. Parallel provincial pension credit on Form 428. Unused portion transferable on Schedule 2. |
| row `98` | Add lines 85, 96, and 97 | `5000-R` p. 6 | — | partly | Calculated in `engine/federal/credits.ts`. Referenced by `5000-D1` line `31800` (Quebec equivalent is `5005-R` line 102). |
| `31600` (row `99`) | Disability amount for self | `5000-D1` p. 5 (if under 18); Form T2201 (CRA approval) | — (approved T2201) | no | Blocked in `scope.ts`. Parallel provincial disability amount on Form 428. Also required for Canada Disability Benefit and Child Disability Benefit. |
| `31800` (row `100`) | Disability amount transferred from a dependant | `5000-D1` p. 6; Form T2201 | — | no | Blocked in `scope.ts` (`DEPENDANTS`). Parallel provincial credit on Form 428. |
| row `101` | Add lines 98 to 100 | `5000-R` p. 6 | — | partly | Calculated in `engine/federal/credits.ts`. Used on Schedule 11 line `12` to compute federal tuition claim. |
| `31900` (row `102`) | Interest paid on your student loans | `5000-R` p. 6 | — (government student loan interest statement) | no | Blocked in `scope.ts`. Parallel provincial credit on Form 428. |
| `32300` (row `103`) | Your federal tuition amount | Schedule 11 (`5000-S11` / QC `5005-S11`) | T2202, TL11A, TL11C, prior NOA unused federal tuition | no | Blocked in `scope.ts` (`TUITION`). Interacts with Canada training credit (`45350`). Provincial tuition uses separate Schedule `(S11)`. |
| `32400` (row `104`) | Tuition amount transferred from a child or grandchild | `5000-R` p. 6 (student's Schedule 11 line `32700`) | Student's signed T2202 / TL11A / TL11C | no | Blocked in `scope.ts`. |
| `32600` (row `105`) | Amounts transferred from your spouse or common-law partner | Schedule 2 (`5000-S2` / QC `5005-S2`) | — (spouse's unused `30100`, `30500`, `31400`, `31600`, `32300`) | no | Out of scope (`NOT_SINGLE`). Parallel provincial Schedule `(S2)`. |
| row `106` | Add lines 101 to 105 | `5000-R` p. 6 | — | partly | Calculated in `engine/federal/credits.ts`. |
| `33099` (row `107`) | Medical expenses for self, spouse or common-law partner and your dependent children under 18 years of age | `5000-R` p. 6 (Guide RC4065) | T4 box `85` (private health services plan premiums); medical receipts | no | Blocked in `scope.ts` (`MEDICAL_PREMIUMS`, `OTHER_FEDERAL_CREDITS`). Feeds `33200`, `45200`, and provincial Form 428 medical expenses. |
| row `108` | Amount from line 23600 × income percentage | `5000-R` p. 6 | — | no | Medical expense income threshold calculation. |
| row `109` | Lesser of fixed dollar cap or line 108 | `5000-R` p. 6 | — | no | Referenced by `5000-D1` line `33199` (Quebec equivalent is `5005-R` line 113). |
| row `110` | Line 107 minus line 109 (if negative, enter "0") | `5000-R` p. 6 | — | no | Allowable medical expenses for self/spouse/children under 18. |
| `33199` (row `111`) | Allowable amount of medical expenses for other dependants | `5000-D1` p. 7 (Guide RC4065) | — (medical receipts) | no | Blocked in `scope.ts` (`DEPENDANTS`). |
| `33200` (row `112`) | Line 110 plus line 111 | `5000-R` p. 6 | — | no | Total allowable medical expenses; also feeds `45200`. |
| `33500` (row `113`) | Line 106 plus line 112 | `5000-R` p. 6 | — | partly | Calculated in `engine/federal/credits.ts` for v1 credits only. |
| row `114` | Federal non-refundable tax credit rate | `5000-R` p. 6 | — | yes | Rate looked up from `data/` in `engine/federal/credits.ts`. |
| `33800` (row `115`) | Line 113 multiplied by the percentage from line 114 | `5000-R` p. 6 | — | partly | Calculated in `engine/federal/credits.ts` for v1 credits only. Feeds `34990` worksheet. |
| `34900` (row `116`) | Donations and gifts | Schedule 9 (`5000-S9`) | T4 box `46`, T3, T5013 (exact T3/T5013 boxes Not confirmed), official donation receipts | no | Blocked in `scope.ts` (`DONATIONS`). Schedule 9 line `22` also feeds `34990` (`5000-D1` p. 7). Parallel provincial donation credit on Form 428. |
| `34990` (row `117`) | Top-up tax credit (**NEW 2025**) | `5000-D1` p. 7 | Derived from `33800` + Schedule 9 line `22` | partly | Calculated in `engine/federal/credits.ts` using `33800` only (Schedule 9 line `22` out of scope). |
| `35000` (row `118`) | Total federal non-refundable tax credits (Add lines 115 to 117) | `5000-R` p. 6 | — | partly | Calculated in `engine/federal/credits.ts` for v1 credits only. Carried to Part C row `122`. |

---

### Step 5, Part C – Net federal tax (`5000-R` page 7)

| Line (Row) | Printed name | Form or schedule | Slips and boxes | Covered today | Notes |
| --- | --- | --- | --- | --- | --- |
| row `119` | Enter the amount from line 76 | `5000-R` p. 7 | — | yes | Calculated in `engine/federal/tax.ts`. |
| `40424` (row `120`) | Federal tax on split income (TOSI) | Form T1206 | — | no | Out of scope in `engine/federal/tax.ts`. Also affects provincial Form 428 TOSI. |
| `40400` (row `121`) | Line 119 plus line 120 | `5000-R` p. 7 | — | partly | Calculated in `engine/federal/tax.ts` (`40424` omitted). |
| row `122` | Amount from line 35000 | `5000-R` p. 7 | — | partly | Carried in `engine/federal/tax.ts`. |
| `40425` (row `123`) | Federal dividend tax credit | `5000-D1` p. 8 | T3 boxes `39`, `51`; T4PS boxes `26`, `32`; T5 boxes `12`, `26`; T5013 boxes `131`, `134` (`5000-D1` p. 8) | no | Blocked in `scope.ts` (`OTHER_FEDERAL_CREDITS`). |
| `40427` (row `124`) | Minimum tax carryover | Form T691 | — (prior years' alternative minimum tax) | no | Blocked in `scope.ts`. Parallel provincial carryover on Form 428. |
| row `125` | Add lines 122 to 124 | `5000-R` p. 7 | — | partly | Calculated in `engine/federal/tax.ts` (`40425`, `40427` omitted). |
| `42900` (row `126`) | Basic federal tax (Line 121 minus line 125; if negative, enter "0") | `5000-R` p. 7 | — | partly | Calculated in `engine/federal/tax.ts`. **Quebec difference:** `42900` is the base for the Refundable Quebec abatement (`44000`). Also feeds federal foreign tax credit (`40500`) and surtax (row `127`). |
| row `127` | Federal surtax on income earned outside Canada | Form T2203 | — | no | No 5-digit field code printed on `5000-R`. Applies to non-residents/deemed residents or business income outside any province. |
| row `128` | Line 126 plus line 127 | `5000-R` p. 7 | — | partly | Carried in `engine/federal/tax.ts` (row `127` omitted). |
| `40500` (row `129`) | Federal foreign tax credit | Form T2209 | T3, T5, T5013 foreign tax paid boxes (exact boxes Not confirmed); foreign statements | no | Blocked in `scope.ts`. Excess non-business foreign tax credit may carry to provincial Form 428 (Form T2036). |
| row `130` | Line 128 minus line 129 | `5000-R` p. 7 | — | partly | Carried in `engine/federal/tax.ts` (`40500` omitted). |
| row `131` | Recapture of investment tax credit | Form T2038(IND) | — | no | No 5-digit field code printed on `5000-R` (`5000-G` confirms SR&ED recapture). |
| row `132` | Line 130 plus line 131 | `5000-R` p. 7 | — | partly | Carried in `engine/federal/tax.ts` (row `131` omitted). |
| row `133` | Federal logging tax credit | `5000-G` formula | — (provincial logging tax paid) | no | No 5-digit field code printed on `5000-R`. |
| `40600` (row `134`) | Federal tax (Line 132 minus line 133; if negative, enter "0") | `5000-R` p. 7 | — | partly | Calculated in `engine/federal/tax.ts` (omitted Part C rows assumed zero). |
| `40900` | Total federal political contributions (attach receipts) | `5000-D1` p. 8 | — (official federal political contribution receipts) | no | Input line feeding `41000`. |
| `41000` (row `135`) | Federal political contribution tax credit | `5000-D1` p. 8 | Derived from `40900` | no | Blocked in `scope.ts` (`OTHER_FEDERAL_CREDITS`). Separate provincial political contribution credit on Form 428. |
| `41200` (row `136`) | Investment tax credit | Form T2038(IND) | T5013 / T3 (exact boxes Not confirmed) | no | Blocked in `scope.ts`. |
| `41300` | Labour-sponsored funds tax credit — Net cost of shares of a provincially registered fund | `5000-R` p. 7 | T5006 (Not confirmed — slip page not opened) | no | Input line feeding `41400`. |
| `41400` (row `137`) | Labour-sponsored funds tax credit — Allowable credit | `5000-R` p. 7 | Same as `41300` | no | Blocked in `scope.ts`. Parallel provincial credit on Form 428. |
| `41600` (row `138`) | Add lines 135 to 137 | `5000-R` p. 7 | — | no | Subtotal of Part C non-refundable tax credits. |
| `41700` (row `139`) | Line 134 minus line 138 (if negative, enter "0") (also Minimum Tax adjustments per `5000-G` / Form T691) | `5000-R` p. 7; Form T691 (if AMT applies) | — | partly | Calculated in `engine/federal/tax.ts` (`41600` and Form T691 AMT omitted). |
| `41500` (row `140`) | Advanced Canada workers benefit (ACWB) | Schedule 6 (`5000-S6` / QC `5005-S6`) | RC210 (exact box Not confirmed) | no | Blocked in `scope.ts` (`ADVANCED_CWB_PAYMENTS`). Reconciles advance CWB payments against final CWB (`45300`). |
| `41800` (row `141`) | Special taxes | `5000-R` p. 7; Form T1172 (RESP AIP, Not confirmed) | — | no | Out of scope in `engine/federal/tax.ts`. |
| `42000` (row `142`) | Net federal tax (Add lines 139 to 141) | `5000-R` p. 7 | — | partly | Calculated in `engine/federal/tax.ts` (`41500`, `41800` omitted). Carried to Step 6 row `143`. |

---

### Step 6 – Refund or balance owing (`5000-R` pages 7–8)

| Line (Row) | Printed name | Form or schedule | Slips and boxes | Covered today | Notes |
| --- | --- | --- | --- | --- | --- |
| row `143` | Amount from line 42000 | `5000-R` p. 7 | — | yes | Calculated in `engine/return.ts` (carries `42000`). |
| `42100` (row `144`) | CPP contributions payable on self-employment income and other earnings | Schedule 8 (`5000-S8`) or Form RC381 | — | no | Blocked in `scope.ts` (`SELF_EMPLOYMENT`, `CPT20_ELECTION`). **Quebec difference:** QPP self-employment contributions are paid on the Revenu Québec return, not federal `42100` (Not confirmed — `5005-R` PDF not opened). |
| `42120` (row `145`) | Employment insurance premiums payable on self-employment and other eligible earnings | Schedule 13 (`5000-S13`) | — | no | Blocked in `scope.ts` (`SELF_EMPLOYMENT`). |
| `42200` (row `146`) | Social benefits repayment (amount from line 23500) | `5000-D1` p. 2 | Derived from `23500` | no | Omitted / assumed zero in `engine/return.ts`. Adds EI/OAS/GIS clawback to total payable. |
| `42800` (row `147`) | Provincial or territorial tax (complete and attach your provincial or territorial Form 428, even if the result is "0") | Provincial/territorial Form `428` (e.g. `5008-C` SK428) or Form T2203 | — | partly | Calculated in `engine/saskatchewan/tax.ts` + `engine/return.ts` for v1 single full-year SK residents only; other SK credits and other provinces/territories out of scope. **Quebec difference:** Quebec residents do not complete Form 428 (`42800` does not apply; they file Revenu Québec `TP-1`). |
| *`43200` (Yukon only — not on `5000-R`)* | *Yukon First Nations tax (for residents of Yukon only)* | *Yukon Form YT432 (`5000-G`)* | *—* | *no* | *Documented in `5000-G` for Yukon residents only; does not appear on `5000-R`.* |
| `43500` (row `148`) | Total payable (Add lines 143 to 147) | `5000-R` p. 7 | — | partly | Calculated in `engine/return.ts` (`row 143 + 42800` only; `42100`, `42120`, `42200` assumed zero). |
| row `149` | Enter the amount from line 148 of the previous page | `5000-R` p. 8 | — | yes | Calculated in `engine/return.ts` (carries `43500`). |
| `43700` (row `150`) | Total income tax deducted (amounts from all Canadian slips) | `5000-R` p. 8 | T4 box `22`; plus tax deducted boxes on T4A, T4A(OAS), T4A(P), T4E, T4FHSA, T4RIF, T4RSP, T3, T5, T5013 (non-T4 box numbers Not confirmed) | partly | Calculated in `engine/return.ts` from T4 box `22` only; tax deducted on non-T4 slips not covered. |
| *`43800` (Quebec only — not on `5000-R`)* | *Tax transfer for residents of Quebec (for residents of Quebec only)* | *`5005-R` (`5000-G`)* | *T4 box `22` from outside-Quebec employment* | *no* | *Documented in `5000-G` for Quebec federal return (`5005-R`) only; transfers part of federal tax withheld outside Quebec to Revenu Québec.* |
| `44000` (row `151`) | Refundable Quebec abatement | `5000-R` p. 8 / `5005-R`; Form T2203 (if business income outside Quebec) | — (derived from `42900`) | no | **Quebec difference:** applies to Quebec residents (and non-Quebec residents with business income allocated to Quebec via T2203). Out of scope (`NOT_SASKATCHEWAN_ALL_YEAR`). |
| `44800` (row `152`) | CPP or QPP overpayment | Schedule 8 (`5000-S8`) or Form RC381 | T4 boxes `16`, `16A` (QPP: `17`, `17A`) | partly | Calculated in `engine/federal/cpp.ts` + `engine/return.ts` for non-QC employment CPP only; QPP/RC381 out of scope. **Quebec difference:** QPP overpayment is claimed on the Revenu Québec return unless Form RC381 applies (Not confirmed). |
| `45000` (row `153`) | Employment insurance (EI) overpayment | Form T2204 (or QC Schedule 10 `5005-S10`) | T4 boxes `18`, `24`, `55` | partly | Calculated in `engine/federal/ei.ts` + `engine/return.ts` for non-QC employment EI only; QC/PPIP/Schedule 13 out of scope. |
| `45200` (row `154`) | Refundable medical expense supplement | `5000-D1` p. 9 | Derived from `21500`, `33200`, `23600`, employment/self-employment income | no | Blocked in `scope.ts` (`OTHER_FEDERAL_CREDITS`). |
| `45300` (row `155`) | Canada workers benefit (CWB) | Schedule 6 (`5000-S6` / QC `5005-S6`) | Form T90 (if Indian Act exempt income); working income & adjusted family net income | no | Blocked in `scope.ts` (`OTHER_FEDERAL_CREDITS`). `engine/checklist.ts` emits a reminder that CWB is not included. **Quebec difference:** Quebec has its own federal Schedule 6 (`5005-S6`). |
| `45350` (row `156`) | Canada training credit (CTC) | Schedule 11 (`5000-S11` / QC `5005-S11`) | T2202 (`32000`) + Canada training credit limit from prior NOA | no | Blocked in `scope.ts` (`TUITION`). Reduces Canadian tuition fees available for `32300` on Schedule 11. |
| `45355` (row `157`) | Multigenerational home renovation tax credit (MHRTC) | Schedule 12 (`5000-S12`) | — (renovation receipts) | no | Blocked in `scope.ts` (`OTHER_FEDERAL_CREDITS`). |
| `45400` (row `158`) | Refund of investment tax credit | Form T2038(IND) | — | no | Blocked in `scope.ts`. |
| `45600` (row `159`) | Part XII.2 tax credit | `5000-R` p. 8 | T3 box `38`; T5013 box `209` | no | Blocked in `scope.ts`. |
| `45700` (row `160`) | Employee and partner GST/HST rebate | Form GST370 | — (employment/partnership expenses) | no | Blocked in `scope.ts` (`OTHER_FEDERAL_CREDITS`). |
| `46800` | Eligible educator school supply tax credit — Supplies expenses | `5000-R` p. 8 | — (receipts & employer certification) | no | Input line feeding `46900`. |
| `46900` (row `161`) | Eligible educator school supply tax credit | `5000-R` p. 8 | Derived from `46800` | no | Blocked in `scope.ts` (`OTHER_FEDERAL_CREDITS`). |
| `47555` (row `162`) | Canadian journalism labour tax credit | `5000-R` p. 8 | T5013 box `236` | no | Blocked in `scope.ts` (`OTHER_FEDERAL_CREDITS`). |
| `47556` (row `163`) | Return of fuel charge proceeds to farmers tax credit | Form T2043 | — (farming expenses; T5013 if partnership, Not confirmed) | no | Blocked in `scope.ts` (`SELF_EMPLOYMENT`). |
| `47600` (row `164`) | Tax paid by instalments | `5000-R` p. 8 | — (CRA instalment account / INNS3) | no | Blocked in `scope.ts` (`TAX_INSTALMENTS`). |
| `47900` (row `165`) | Provincial or territorial credits (complete Form 479, if it applies) | Provincial/territorial Form `479` (e.g. `SK479`) | — | no | Blocked in `scope.ts` (`SASKATCHEWAN_CREDITS`). **Quebec difference:** does not apply to Quebec residents (claimed on Revenu Québec `TP-1`). |
| `48200` (row `166`) | Total credits (Add lines 150 to 165) | `5000-R` p. 8 | — | partly | Calculated in `engine/return.ts` (`43700` + optional `44800` + optional `45000`; lines 151 and 154–165 assumed zero). |
| row `167` | Refund or balance owing (Line 149 minus line 166) | `5000-R` p. 8 | — | yes | Calculated in `engine/return.ts` (signed difference splitting into `48400` or `48500`). |
| `48400` | Refund | `5000-R` p. 8 | — | yes | Calculated in `engine/return.ts` when row `167` is negative. |
| `48500` | Balance owing | `5000-R` p. 8 | — | yes | Calculated in `engine/return.ts` when row `167` is positive. |
| `49000`, `48900` | Tax preparer section — Was a fee charged? (`49000`: 1 Yes / 2 No); EFILE number (`48900`) | `5000-R` p. 8 | — | no | Administrative preparer metadata; BrightTax is not an EFILE/NETFILE tool. |
| `48600`, `48700`, `48800` | Do not use this area | `5000-R` p. 8 (CRA internal) | — | no | Printed CRA-only administrative fields at bottom of page 8; taxpayer leaves blank. |

---

## 3. Federal Information Slips Inventory

Sources: CRA *Tax slips – Personal income tax* (`tax-slips.html`, 20 listed entries, checked `2026-12-22`), plus additional federal slips explicitly named in `5000-R`, `5000-D1`, `5000-G`, `5000-S11`, and `t4-statement-remuneration-paid.txt`. Provincial slips (such as Quebec `RL-1` / `Relevé 1` mentioned in `5000-G`) are excluded from this federal table.

### 3.1 The 20 federal slips listed on CRA's *Tax slips* page (`tax-slips.html`)

| # | Slip | Official CRA name | T1 lines & forms/schedules fed (verified from opened sources) | Covered today | Unconfirmed / notes |
| ---: | --- | --- | --- | --- | --- |
| 1 | **T4** | Statement of Remuneration Paid | `10100` (box `14`), `10105` (box `87`), `10120` (box `42`), `13000` (boxes `66`, `67`), `13499`–`14300` (boxes `78`–`83`), `20600` (box `52`), `20700` (boxes `20`, `74`, `75`), `21200` (box `44`), `22215` (Schedule 8 / RC381: boxes `16`, `16A`, `17`, `17A`, `26`), `22900` (box `77`), `24400` (box `43`), `24900` (boxes `39`, `41`, `91`, `92`), `30800` (boxes `16`, `17`, `26`), `31200` (boxes `18`, `24`, `55`), `31205` (QC box `55`), `33099` (box `85`), `34900` (box `46`), `43700` (box `22`), `44800` (boxes `16`, `16A`), `45000` (boxes `18`, `24`, `55`), Form T90 (boxes `69`, `71`, `88`, `94`, `95`). Info/checklist boxes: `10`, `28`, `30`–`34`, `36`, `38`, `40`, `45`, `56`, `86`, `90`. | partly | v1 boxes (`14`, `16`, `16A`, `18`, `20`, `22`, `24`, `26`, `44`, `52`) calculated end-to-end in `engine/`; all other boxes audited in `docs/line-map-2025-sk.md` and `engine/input/scope.ts`. |
| 2 | **T4A** | Statement of Pension, Retirement, Annuity, and Other Income | `11500` (boxes `016`, `024`, `133`, `194`, conditional `018`), `12500` (box `131`), `13000` (boxes `018`, `024`, `106`, `133`, `194`), `13010` (scholarships/bursaries), `13499`–`14300` (self-employed commissions/fees), `20600` (box `034`), `20700` (box `032`), `43700` (tax deducted). | no | **Not confirmed:** full list of T4A footnote/other-information codes (e.g., box `022`, `028`, `048`, `105`, `015` CDCP, etc.) — `t4a-slip.html` not opened within 10-lookup limit. |
| 3 | **T4A(OAS)** | Statement of Old Age Security | `11300` (box `18`), `14600` (box `21`), `23500` (`5000-D1` OAS recovery: box `20`), `43700` (tax deducted). | no | **Not confirmed:** remaining T4A(OAS) boxes (e.g., tax deducted box number, recovery tax withheld) — slip page not opened. |
| 4 | **T4A(P)** | Statement of Canada Pension Plan Benefits | `11400` (box `20`), `11410` (box `16`), `43700` (tax deducted). | no | **Not confirmed:** remaining T4A(P) boxes (retirement, survivor, death benefit, months of disability, tax deducted box number) — slip page not opened. |
| 5 | **T4E** | Statement of Employment Insurance and Other Benefits | `11900` (box `14`), `11905` (maternity/parental benefits), `23200` (EI repayments), `23500` (`5000-D1` repayment chart), `43700` (tax deducted). | no | **Not confirmed:** full T4E box numbers (tax deducted, repayment rate/amount, tuition/training assistance) — slip page not opened. |
| 6 | **T4FHSA** | First Home Savings Account Statement | `12905`, `12906`, `20805` (Schedule 15 `5000-S15`), `43700` (tax deducted). | no | **Not confirmed:** exact T4FHSA box numbers — slip page not opened. |
| 7 | **T4RIF** | Statement of income from a Registered Retirement Income Fund | `11500` (boxes `16`, `22` if 65+ or death of spouse), `13000` (boxes `16`, `18`, `22` in other cases), `23200` (box `22` if negative), `43700` (tax deducted). | no | **Not confirmed:** remaining T4RIF boxes (e.g., excess amount, tax deducted box number) — slip page not opened. |
| 8 | **T4RSP** | Statement of RRSP Income | `12900` (boxes `16`, `18`, `20`, `22`, `26`, `28`, `34`), `23200` (box `28` if negative), `31400` (box `16` annuity if 65+ or death of spouse), `43700` (tax deducted). | no | **Not confirmed:** remaining T4RSP boxes (e.g., HBP/LLP withdrawal boxes, tax deducted box number) — slip page not opened. |
| 9 | **T5** | Statement of Investment Income | `12000` (boxes `11`, `25`), `12010` (box `11`), `12100` (boxes `13`, `14`, `15`, `30`, and `19` if under 65 / non-spousal-death), `11500` (box `19` if 65+ or death of spouse), `12700` (capital gains dividends via Schedule 3), `40425` (boxes `12`, `26`), `40500` (foreign tax paid). | no | **Not confirmed:** exact T5 box numbers for capital gains dividends, foreign income, foreign tax paid, and tax deducted — slip page not opened. |
| 10 | **T5007** | Statement of Benefits | `14400` (box `10`), `14500` (social assistance). Both carry into `14700` and `25000`. | no | **Not confirmed:** exact T5007 box number for social assistance (`14500`) — slip page not opened. |
| 11 | **T5008** | Statement of Securities Transactions | `12700` (Schedule 3 capital gains/losses) or `13500` (if on income account). | no | **Not confirmed:** exact T5008 box numbers (proceeds, ACB/book value, currency) — slip page not opened. |
| 12 | **T5013** | Statement of Partnership Income | `12000` (boxes `130`, `133`), `12010` (box `130`), `12100` (boxes `128`, `135`, `146`), `12200`, `12600`, `12700` (Schedule 3), `13499`–`14300`, `22100`, `22400`, `34900` (Schedule 9), `40425` (boxes `131`, `134`), `40500`, `41200`, `45600` (box `209`), `47555` (box `236`), Form T5004 (if tax shelter). | no | **Not confirmed:** full T5013 box catalogue beyond the boxes printed on `5000-R` and `5000-D1` — slip page not opened. |
| 13 | **T5018** | Statement of Contract Payments | `13499` / `13500` (construction subcontractor business income, Form T2125). | no | **Not confirmed:** exact T5018 box numbers — slip page not opened. |
| 14 | **T3** | Statement of Trust Income Allocations and Designations | `11500` (box `31`), `12000` (boxes `32`, `50`), `12010` (box `32`), `12100` (box `25`), `12700` (Schedule 3), `13000` (boxes `22`, `26`), `40425` (boxes `39`, `51`), `40500` (foreign tax paid), `45600` (box `38`). | no | **Not confirmed:** exact T3 box numbers for capital gains, foreign income/tax, return of capital, and tax deducted — slip page not opened. |
| 15 | **T2202** | Tuition and Enrolment Certificate | Schedule 11 (`5000-S11`): `32000`, `32010` (box `24` part-time months), `32020` (box `25` full-time months), `32300`, `32400` (if transferred), `45350` (CTC); provincial Schedule `(S11)`. | no | Verified from `5000-S11 E (25)`. Exact box number for eligible tuition fees on T2202 not printed on `5000-S11` (**Not confirmed**). |
| 16 | **T1204** | Government Services Contract Payments | `13499` / `13500` (or `13699` / `13700`) — federal government service contract income (Form T2125). | no | **Not confirmed:** exact T1204 box numbers — slip page not opened. |
| 17 | **RC210** | Advanced Canada workers benefit (ACWB) statement | `41500` (Schedule 6 `5000-S6` / QC `5005-S6`). | no | **Not confirmed:** exact RC210 box numbers — slip page not opened. |
| 18 | **RC62** | Universal Child Care Benefit statement | `11700`, `11701`, `21300` (box `12`). | no | Box `12` (`21300`) verified on `5000-R` p. 4; exact box number for `11700` **Not confirmed**. |
| 19 | **RRSP contribution receipt** | RRSP contribution receipt | `20800` (Schedule 7 `5000-S7`, lines `2` and `3`). | partly | Basic contributions and carryforward calculated in `engine/federal/rrsp.ts`; HBP, LLP, transfers, and spousal RRSP out of scope. |
| 20 | **PRPP contribution receipt** | PRPP contribution receipt | `20800` (employee contributions, Schedule 7), `20810` (employer contributions, Schedule 7 line `12`). | partly | Employee PRPP contributions share Schedule 7 lines `2`–`3` in `engine/federal/rrsp.ts`; employer PRPP (`20810`) blocked in `scope.ts` (`EMPLOYER_PRPP`). |

### 3.2 Additional federal slips & certificates named in 2025 CRA sources (`5000-G`, `5000-D1`, `5000-S11`, `tax-slips.html`)

| # | Slip / Certificate | Official name | T1 lines & forms/schedules fed | Covered today | Unconfirmed / notes |
| ---: | --- | --- | --- | --- | --- |
| 21 | **T4PS** | Statement of Employees Profit Sharing Plan Allocations and Payments | `12000` (boxes `25`, `31`), `12010` (box `25`), `40425` (boxes `26`, `32`) (`5000-D1` pp. 1, 8). | no | **Not confirmed:** other T4PS boxes (e.g., capital gains, other income, foreign income) — slip page not opened. |
| 22 | **T4A-RCA** | Statement of Distributions from a Retirement Compensation Arrangement | `13000` (boxes `14`, `16`, `18`, `20`; box `17` included in box `16` and eligible for pension splitting — `5000-G`). | no | **Not confirmed:** tax deducted box and any other T4A-RCA boxes. |
| 23 | **T5003** | Statement of Tax Shelter Information | Form T5004 (*Claim for Tax Shelter Loss or Deduction*) — feeds applicable loss/deduction/credit lines (`5000-G`). | no | **Not confirmed:** exact T5003 box mapping. |
| 24 | **NR4** | Statement of Amounts Paid or Credited to Non-Residents of Canada | Non-resident / part-year resident reporting (named on `tax-slips.html` under issuing deadlines). | no | **Not confirmed:** exact NR4 box mapping and section 216/217 interaction. |
| 25 | **TL11A / TL11C** | Tuition and Enrolment Certificate (University Outside Canada / Commuter to the US) | Schedule 11 (`5000-S11`): `32001`, `32010` (column B), `32020` (column C), `32300`, `32400`. | no | Verified from `5000-S11 E (25)`. |
| 26 | **T1198** | Statement of Qualifying Retroactive Lump-Sum Payment | Reported on the applicable income line (e.g., `10100`, `11500`, `13000`); CRA applies special prior-year tax calculation on assessment (`5000-G`). | no | Engine cannot replicate CRA's multi-year reassessment calculation without prior-year returns. |

> **Other specialized federal slips not listed on `tax-slips.html` and not opened (see Section 10):** slips such as `T5006` (labour-sponsored funds for line `41300`/`41400`), `T101` (flow-through shares for line `22400`), `T4A-NR`, and `T2200` (employer declaration for line `22900`) were not opened and are listed under **Not confirmed**.

---

## 4. Federal Deductions and Credits Claimed on the Return

This table summarizes every federal deduction and tax credit claimed directly on the 2025 T1 (`5000-R` + `5000-G`), separated from provincial credits and post-filing benefits.

| Category | T1 Line(s) | Name | Form / Schedule | Covered today |
| --- | --- | --- | --- | --- |
| **Step 3 – Net income deductions** | `20700` | Registered pension plan (RPP) deduction | `5000-R` | partly |
| Step 3 deduction | `20800` | RRSP deduction | Schedule 7 (`5000-S7`) | partly |
| Step 3 deduction | `20805` | FHSA deduction | Schedule 15 (`5000-S15`) | no |
| Step 3 deduction | `21000` | Deduction for elected split-pension amount | Form T1032 | no |
| Step 3 deduction | `21200` | Annual union, professional, or like dues | `5000-R` | partly |
| Step 3 deduction | `21300` | Universal child care benefit (UCCB) repayment | `5000-R` | no |
| Step 3 deduction | `21400` | Child care expenses | Form T778 | no |
| Step 3 deduction | `21500` | Disability supports deduction | Form T929 | no |
| Step 3 deduction | `21700` (`21699`) | Allowable business investment loss | Guide T4037 | no |
| Step 3 deduction | `21900` | Moving expenses | Form T1-M | no |
| Step 3 deduction | `22000` (`21999`) | Support payments made | `5000-R` | no |
| Step 3 deduction | `22100` | Carrying charges, interest expenses and other expenses | `5000-D1` p. 2 | no |
| Step 3 deduction | `22200` | Deduction for CPP or QPP contributions on self-employment income and other earnings | Schedule 8 / Form RC381 | no |
| Step 3 deduction | `22215` | Deduction for CPP or QPP enhanced contributions on employment income | Schedule 8 / Form RC381 | partly |
| Step 3 deduction (QC only) | `22300` | Deduction for PPIP premiums on self-employment income (Quebec only) | `5005-R` / Schedule 10 (`5005-S10`) | no |
| Step 3 deduction | `22400` | Exploration and development expenses | Form T1229 | no |
| Step 3 deduction | `22900` | Other employment expenses | Form T777 / TL2 (Guide T4044) | no |
| Step 3 deduction | `23100` | Clergy residence deduction | Form T1223 | no |
| Step 3 deduction | `23200` | Other deductions | `5000-R` | no |
| **Step 4 – Taxable income deductions** | `24400` | Canadian Armed Forces personnel and police deduction | `5000-R` | no |
| Step 4 deduction | `24900` | Security options deductions | Form T1212 | no |
| Step 4 deduction | `25000` | Other payments deduction | `5000-D1` p. 3 | no |
| Step 4 deduction | `25100` | Limited partnership losses of other years | `5000-R` | no |
| Step 4 deduction | `25200` | Non-capital losses of other years | `5000-R` | no |
| Step 4 deduction | `25300` | Net capital losses of other years | `5000-R` | no |
| Step 4 deduction | `25395` | Capital gains deduction for qualifying business transfers or qualifying cooperative conversions | Form T2048 | no |
| Step 4 deduction | `25400` | Capital gains deduction | Form T657 | no |
| Step 4 deduction | `25500` | Northern residents deductions | Form T2222 | no |
| Step 4 deduction | `25600` | Additional deductions | `5000-R` | no |
| **Step 5, Part B – Non-refundable tax credits** | `30000` | Basic personal amount | `5000-D1` p. 3 | yes |
| Part B credit | `30100` | Age amount | `5000-D1` p. 4 | no |
| Part B credit | `30300` | Spouse or common-law partner amount | Schedule 5 | no |
| Part B credit | `30400` | Amount for an eligible dependant | Schedule 5 | no |
| Part B credit | `30425` | Canada caregiver amount for spouse/common-law partner or eligible dependant 18+ | Schedule 5 | no |
| Part B credit | `30450` | Canada caregiver amount for other infirm dependants 18+ | Schedule 5 | no |
| Part B credit | `30500` (`30499`) | Canada caregiver amount for infirm children under 18 | Schedule 5 | no |
| Part B credit | `30800` | Base CPP or QPP contributions through employment income | Schedule 8 / Form RC381 | partly |
| Part B credit | `31000` | Base CPP or QPP contributions on self-employment income and other earnings | Schedule 8 / Form RC381 | no |
| Part B credit | `31200` | Employment insurance premiums through employment | Form T2204 / QC Schedule 10 | partly |
| Part B credit (QC only) | `31205`, `31210` | PPIP premiums paid / PPIP premiums payable on employment income (Quebec only) | `5005-R` / Schedule 10 (`5005-S10`) | no |
| Part B credit | `31217` | Employment insurance premiums on self-employment and other eligible earnings | Schedule 13 | no |
| Part B credit | `31220` | Volunteer firefighters' amount (VFA) | `5000-R` | no |
| Part B credit | `31240` | Search and rescue volunteers' amount (SRVA) | `5000-R` | no |
| Part B credit | `31260` | Canada employment amount | `5000-R` | partly |
| Part B credit | `31270` | Home buyers' amount | `5000-R` | no |
| Part B credit | `31285` | Home accessibility expenses | `5000-D1` p. 4 | no |
| Part B credit | `31300` | Adoption expenses | `5000-R` | no |
| Part B credit | `31400` | Pension income amount | `5000-D1` p. 5 / Form T1032 | no |
| Part B credit | `31600` | Disability amount for self | `5000-D1` p. 5 / Form T2201 | no |
| Part B credit | `31800` | Disability amount transferred from a dependant | `5000-D1` p. 6 / Form T2201 | no |
| Part B credit | `31900` | Interest paid on your student loans | `5000-R` | no |
| Part B credit | `32300` | Your federal tuition amount | Schedule 11 (`5000-S11` / `5005-S11`) | no |
| Part B credit | `32400` | Tuition amount transferred from a child or grandchild | `5000-R` / student Schedule 11 | no |
| Part B credit | `32600` | Amounts transferred from your spouse or common-law partner | Schedule 2 (`5000-S2` / `5005-S2`) | no |
| Part B credit | `33200` (`33099`, `33199`) | Allowable medical expenses | `5000-R` / `5000-D1` p. 7 | no |
| Part B credit | `34900` | Donations and gifts | Schedule 9 (`5000-S9`) | no |
| Part B credit | `34990` | Top-up tax credit (**NEW 2025**) | `5000-D1` p. 7 | partly |
| **Step 5, Part C – Tax credits against federal tax** | `40425` | Federal dividend tax credit | `5000-D1` p. 8 | no |
| Part C credit | `40427` | Minimum tax carryover | Form T691 | no |
| Part C credit | `40500` | Federal foreign tax credit | Form T2209 | no |
| Part C credit | row `133` | Federal logging tax credit | `5000-G` | no |
| Part C credit | `41000` (`40900`) | Federal political contribution tax credit | `5000-D1` p. 8 | no |
| Part C credit | `41200` | Investment tax credit | Form T2038(IND) | no |
| Part C credit | `41400` (`41300`) | Labour-sponsored funds tax credit | `5000-R` | no |
| **Step 6 – Refundable credits & overpayments** | `44000` | Refundable Quebec abatement | `5000-R` / `5005-R` / Form T2203 | no |
| Step 6 overpayment | `44800` | CPP or QPP overpayment | Schedule 8 / Form RC381 | partly |
| Step 6 overpayment | `45000` | Employment insurance (EI) overpayment | Form T2204 / QC Schedule 10 | partly |
| Step 6 refundable credit | `45200` | Refundable medical expense supplement | `5000-D1` p. 9 | no |
| Step 6 refundable credit | `45300` (and `41500` ACWB) | Canada workers benefit (CWB) | Schedule 6 (`5000-S6` / `5005-S6`) | no |
| Step 6 refundable credit | `45350` | Canada training credit (CTC) | Schedule 11 (`5000-S11` / `5005-S11`) | no |
| Step 6 refundable credit | `45355` | Multigenerational home renovation tax credit (MHRTC) | Schedule 12 (`5000-S12`) | no |
| Step 6 refundable credit | `45400` | Refund of investment tax credit | Form T2038(IND) | no |
| Step 6 refundable credit | `45600` | Part XII.2 tax credit | `5000-R` | no |
| Step 6 refundable credit | `45700` | Employee and partner GST/HST rebate | Form GST370 | no |
| Step 6 refundable credit | `46900` (`46800`) | Eligible educator school supply tax credit | `5000-R` | no |
| Step 6 refundable credit | `47555` | Canadian journalism labour tax credit | `5000-R` | no |
| Step 6 refundable credit | `47556` | Return of fuel charge proceeds to farmers tax credit | Form T2043 | no |

---

## 5. Federal Benefits Worked Out from the Return After Filing

Sources: `5000-G` (*Who has to file a return*, *Notice of assessment*), CRA *Overview of child and family benefits* (`child-family-benefits.html`, modified `2026-11-30`), and Service Canada *Public pensions* (`publicpensions.html`, modified `2026-12-02`).

These are **not** paid as part of line `48400` on the T1, but are calculated by CRA or Service Canada from the assessed 2025 T1 return (mainly adjusted family net income from line `23600` and family/residency details). Per Raj's direction, federal benefits and grants are in scope and scheduled at the end of the federal phase.

| Program | Administering agency | How it uses the 2025 T1 return | Could BrightTax calculate/estimate it? | Notes |
| --- | --- | --- | --- | --- |
| **Canada child benefit (CCB)** | CRA | Uses adjusted family net income (from line `23600` of both spouses/partners, adjusted for UCCB/RDSP), marital status, and number/ages of children under 18 (`child-family-benefits.html`, `5000-G`). | **Yes (as an estimate)** | Deterministic statutory formula once family net income and children's ages/custody are known. Requires separate benefit-year rate tables (July 2026–June 2027) and family/shared-custody inputs. |
| **Child disability benefit (CDB)** | CRA | Supplement to CCB for families caring for a child under 18 who is DTC-eligible; uses adjusted family net income from the return (`child-family-benefits.html`). | **Yes (as an estimate)** | Deterministic formula alongside CCB once child DTC approval is entered. |
| **Canada Groceries and Essentials Benefit (formerly the GST/HST credit)** (and 2027 Supplement) | CRA | Uses adjusted family net income (from line `23600`), marital status, and number of eligible children (`child-family-benefits.html`, `5000-G`). Note: `child-family-benefits.html` (modified `2026-11-30`) renames the GST/HST credit to the *Canada Groceries and Essentials Benefit* and notes a 2027 supplement. | **Yes (as an estimate)** | Deterministic statutory formula using benefit-year rate tables and family inputs. (Exact 2026–27 CGEB calculation page not opened — **Not confirmed**.) |
| **Advanced Canada workers benefit (ACWB)** (next-year advance payments) | CRA | Eligibility and automatic advance payments for the next year are determined from the assessed Schedule 6 (`45300`) on the 2025 return (`5000-G`). | **Yes (as an estimate)** | Directly derived from Schedule 6 CWB entitlement. |
| **Guaranteed Income Supplement (GIS)** | Service Canada / ESDC | Income-tested monthly non-taxable benefit for low-income OAS recipients; renewed automatically from the 2025 T1 return (`publicpensions.html`, `5000-G`). | **Partly (estimate only)** | Uses T1 income (excluding OAS/GIS and with specific employment/self-employment exemptions), marital status, and spouse's OAS/GIS status. Requires Service Canada quarterly GIS tables (not opened — **Not confirmed**) and OAS residency years. |
| **Allowance & Allowance for the Survivor** | Service Canada / ESDC | Income-tested monthly benefits for ages 60–64 whose spouse receives GIS (Allowance) or who are widowed (Allowance for the Survivor); renewed from the T1 return (`publicpensions.html`). | **Partly (estimate only)** | Same caveats as GIS (Service Canada tables and residency history required). |
| **Notice of Assessment (NOA) carryforward & room updates** (RRSP deduction limit, FHSA participation room, Canada training credit limit, unused tuition/losses) | CRA | CRA updates next year's RRSP deduction limit (using earned income and `20600`), FHSA room (Schedule 15), and Canada training credit limit (using working income / Form T90) on the NOA (`5000-G`). | **Partly (estimate only)** | BrightTax already computes unused RRSP carryforward (Schedule 7 line `23`), can compute unused tuition carryforward (Schedule 11 line `25`), and can estimate next-year RRSP earned-income room, but CRA's official NOA is authoritative for prior-year balances and pension adjustments/PARs. |

---

## 6. Federal Programs People May Expect That Are Not Part of the T1

Sources: `dental-care-plan.html` (modified `2026-12-17`), `canada-disability-benefit.html` (modified `2026-10-19`), `publicpensions.html` (modified `2026-12-02`), `child-family-benefits.html` (modified `2026-11-30`), `5000-G`, and `docs/line-map-2025-sk.md`.

| Program | Administering agency | Relationship to the 2025 T1 | Could BrightTax calculate/estimate it? |
| --- | --- | --- | --- |
| **Canadian Dental Care Plan (CDCP)** | Service Canada / Health Canada | Separate application and renewal program (not on the T1). Uses adjusted family net income from the tax return (below the program's income threshold per `dental-care-plan.html`) and employer dental-access codes on T4 box `45` / T4A box `015` to verify eligibility. | **No calculation** (could show an informational eligibility/copay checklist note only; detailed copay tiers not opened — **Not confirmed**). |
| **Canada Disability Benefit (CDB)** | Service Canada / ESDC | Separate application program for ages 18–64 with an approved DTC (`Form T2201`) and low income; eligibility began June 2025 and payments began July 2025 (`canada-disability-benefit.html`). Not claimed on the T1, though filing a T1 is required. | **Not confirmed** (exact income-reduction formula page not opened; not part of T1). |
| **Old Age Security (OAS) pension application & payment calculation** | Service Canada / ESDC | Separate application based on age 65+ and years of Canadian residence (`publicpensions.html`). Only the *received* OAS (`T4A(OAS)` box `18` → line `11300`) and *recovery tax* (`23500` / `42200`) appear on the T1. | **No** (for pension entitlement, which depends on residence history; **Yes** for OAS recovery tax on `23500` once OAS is received). |
| **Canada Pension Plan (CPP) benefits** (retirement, PRB, disability, survivor, children's, death benefit) | Service Canada / ESDC | Separate application based on lifetime CPP contribution history (`publicpensions.html`). Only *received* CPP (`T4A(P)` → `11400`/`11410`) and current-year *contributions* (Schedule 8) appear on the T1. | **No** (requires lifetime earnings/contributions record held by Service Canada). |
| **Employment Insurance (EI) benefit claims** | Service Canada / ESDC | Separate claim based on insurable hours and regional unemployment rate. Only *received* EI (`T4E` → `11900`/`11905`), EI *premiums/overpayment* (T2204 / Schedule 13), and EI *repayment* (`23500`) appear on the T1. | **No** (only T1 premiums, overpayment, and repayment are in T1 scope). |
| **Children's special allowances** | CRA | Paid to federal/provincial agencies and institutions (e.g., children's aid societies), not to individual taxpayers (`child-family-benefits.html`). | **No** (not an individual T1 item). |
| **Canada Carbon Rebate (formerly Climate Action Incentive)** | CRA | **Removed for 2025** — no Schedule 14 and no rural supplement tick-box exist on 2025 `5000-R` (`docs/line-map-2025-sk.md`, `saskatchewan.txt`). People may still look for it from 2024 returns. | **No** (discontinued for 2025). |
| **TFSA, RESP, and RDSP account administration** (contribution room, CESG/CLB, CDSG/CDSB) | CRA / ESDC | TFSA contributions/withdrawals are not reported on the T1. RESP/RDSP contributions are not deductible on the T1 (only taxable withdrawals appear on `13000` / `12500`). | **No** (outside the T1 return; CRA My Account tracks TFSA room). |

---

## 7. Cross-Jurisdiction Notes: Provincial Impact & Quebec Differences

### 7.1 Federal lines that directly change provincial/territorial returns (non-Quebec Form 428 / Form 479)

- **Step 1 residency (`5000-R` p. 1):** Province/territory of residence on December 31, 2025 determines which provincial Form `428` and Form `479` apply (or Form `T2203` if self-employed with permanent establishments in multiple jurisdictions).
- **Line `23600` (Net income):** Drives income-tested provincial credits on Form `428` (e.g., provincial age amount, spouse/dependant amounts, medical expense threshold) and refundable provincial credits on Form `479`, as well as CRA-administered provincial/territorial child and family benefits.
- **Line `26000` (Taxable income):** Feeds directly into Part A of every non-Quebec provincial/territorial Form `428` tax bracket table.
- **Shared federal → provincial credit bases:**
  - `11500` / `11600` / `12900` (eligible pension income) → provincial pension income credit on Form `428`
  - `12000` / `12010` (eligible and non-eligible Canadian dividends) → provincial dividend tax credit on Form `428`
  - `30800` / `31000` (base CPP) → provincial Form `428` CPP credit (`58240` / `58280`)
  - `31200` / `31217` (EI premiums) → provincial Form `428` EI credit (`58300` / `58305`)
  - `31600` / `31800` (disability), `31900` (student loan interest), `33099` / `33199` (medical expenses), `34900` (donations) → parallel provincial credits on Form `428`
  - `40424` (TOSI), `40427` (minimum tax carryover), `40500` (excess foreign tax credit via Form `T2036`) → provincial Form `428` adjustments
  - Schedule 11 (`T2202`) & Schedule 2 → parallel provincial Schedule `(S11)` and Schedule `(S2)` where offered by the province.

### 7.2 Where Quebec residents differ (verified from `quebec.html` & `5000-G`, checked `2026-12-22`)

> **Schedule note:** Quebec's federal differences wait for the Quebec province phase.

- **Separate provincial return:** Quebec administers its own provincial income tax (`Revenu Québec TP-1-V`). Quebec residents do **not** file a provincial Form `428` (`42800`) or Form `479` (`47900`) with the CRA.
- **Different federal return form & schedules (`quebec.html`):**
  - Main federal return is **`5005-R`** (not `5000-R`), paired with **`5005-PC`** (*Quebec Tax Information*).
  - Quebec-specific federal schedules: **`5005-S2`** (Schedule 2), **`5005-S6`** (Schedule 6 – Canada Workers Benefit), **`5005-S8`** (Schedule 8 – *Quebec Pension Plan Contributions*), **`5005-S10`** (Schedule 10 – *Employment Insurance (EI) and Provincial Parental Insurance Plan (PPIP) Premiums*), and **`5005-S11`** (Schedule 11 – *Federal Tuition Amount and Canada Training Credit*).
- **Quebec-only lines on the federal return (`5000-G`):**
  - `22300` — Deduction for PPIP premiums on self-employment income
  - `31205` — PPIP premiums paid (employment, T4 box `55`)
  - `31210` — PPIP premiums payable on employment income (Schedule 10)
  - `43800` — Tax transfer for residents of Quebec (transferring federal tax deducted outside Quebec to Revenu Québec)
  - `44000` — Refundable Quebec abatement (reduces federal tax based on `42900`; printed on both `5000-R` and `5005-R`)
- **QPP / PPIP / EI differences:** Quebec residents contribute to QPP (`5005-S8`, or Form `RC381` if both CPP and QPP contributions exist), pay PPIP (`5005-S10`), and have a lower Quebec EI rate on Form `T2204` line `11` / Schedule 10.
- **Row-number offset:** Because `5005-R` includes lines `31205` and `31210` in Step 5 Part B, later row numbers shift (for example, `5000-D1` pp. 6–7 notes that non-Quebec rows `98` and `109` correspond to Quebec rows `102` and `113`).

---

## 8. Suggested Federal Build Order (PR-Sized Items)

> **Notes:**
> - **Baseline:** Version 1 (`10100`, `15000`, `20600`, `20700`, `20800` basic, `21200`, `22215`, `23300`, `23400`, `23600`, `26000`, Step 5 Part A, `30000`, `30800`, `31200`, `31260`, `33500`, `33800`, `34990` basic, `35000`, `40400`, `42900`, `40600`, `41700`, `42000`, `42800` SK v1, `43500`, `43700` T4, `44800`, `45000`, `48200`, `48400`/`48500`) is already merged on `origin/main` (`b31554f`). Federal work continues directly on top of `b31554f` without waiting for issue #12.
> - **CRA frequency:** CRA T1 return line-by-line filing statistics were **not** opened within the 10-lookup limit, so every item notes *CRA frequency data not checked* rather than guessing usage numbers.
> - **Granularity:** Each item is sized for one agent and one pull request (one form or a small cluster of closely linked lines). Rare/specialist federal lines and post-filing benefit estimators come last in the federal phase; Quebec federal differences wait for the Quebec phase.

| # | Build item | T1 lines | Forms / schedules | Slips & boxes used | Lines / items needed first | Other forms its result feeds | Existing `"not covered, so zero"` assumption in `engine/` it breaks | Single vs spouse/dependant | Difficulty & why (CRA frequency data not checked) |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **1** | **Schedule 7 full (HBP, LLP, transfers, employer PRPP)** | `20800` (full), `20810`, `12900` (HBP/LLP shortfall) | `5000-S7` (Parts B & C full) | RRSP/PRPP receipts, `T4RSP` (HBP/LLP boxes Not confirmed) | Baseline (`rrsp.ts`, `income.ts`) | `23300` → `23600` → `26000`, Form `428` | `rrsp.ts` Part B line `9` (`ZERO`), Part C line `13` (line `12` employer PRPP omitted), Part C lines `16` & `19` (line `15` transfers omitted); `income.ts` `row 21` (`12900` omitted) | Single (spousal RRSP contributions follow once spouse inputs exist) | **Medium** — HBP/LLP minimum repayment shortfall routing to `12900` and transfer bypass of deduction limit. |
| **2** | **FHSA contributions, deductions & withdrawals** | `12905`, `12906`, `20805` | `5000-S15` | `T4FHSA` (boxes Not confirmed) | Baseline (`income.ts`) | `15000`, `23300` → `23600` → `26000`, Form `428`, NOA FHSA room | `income.ts` `row 21` (`12905`/`12906` omitted) and `23300` (`20805` omitted); `scope.ts` `FHSA_ACTIVITY` | Single | **Medium** — Must run Schedule 15 even when deduction is zero (opened/active FHSA tracking). |
| **3** | **Other employment income, outside-T4 dues, volunteer credits, educator supplies & instalments** | `10105`, `10120`, `10130`, `10400`, `21200` (receipts), `31220`, `31240`, `46800`, `46900`, `47600` | `5000-R` | T4 boxes `42`, `87`; `T4A` (Not confirmed); receipts; instalment record | Baseline (`income.ts`, `credits.ts`, `return.ts`) | `31260` (uses `10100 + 10400`), `45200` (uses `10400`), `45300`, `48200` | `income.ts` `row 21` (`10400` omitted), `21200` (T4 box `44` only); `credits.ts` `31260` (`10400` omitted) and `row 96` (`31220`/`31240` omitted); `return.ts` `48200` (`46900`/`47600` omitted) | Single | **Low** — Simple additions/caps; mutual-exclusion check between `10105` and `31220`/`31240`. |
| **4** | **Home buyers', home accessibility & adoption credits** | `31270`, `31285`, `31300` | `5000-R`, `5000-D1` (`31285`) | Receipts / purchase records | Baseline (`credits.ts`) | `33500` → `33800` → `34990` → `35000`; parallel provincial credits (e.g., SK428) | `credits.ts` `row 96` (`31270`, `31285`, `31300` omitted) | Single (co-owner/spouse split added with Item 20) | **Low** — Capped expense/flat credits; `31285` subtracts other qualifying individuals' claims. |
| **5** | **Moving expenses** | `21900` | `Form T1-M` | Receipts | Baseline (`income.ts`) | `23300` → `23600` → `26000`, Form `428` | `income.ts` `23300` (`21900` omitted) | Single | **Medium** — Eligible moving expenses capped at net eligible income at new work/school location; unused carryforward. |
| **6** | **Other employment expenses & employee/partner GST/HST rebate** | `22900`, `45700` | `Form T777` / `T777S` / `TL2`, `Form T2200`, `Form GST370` | T4 box `77`, `T2200`, receipts | Baseline (`income.ts`, `return.ts`) | `23300` → `23600`, `45200` (subtracts `22900`), `48200`, Form `428` | `income.ts` `23300` (`22900` omitted); `return.ts` `48200` (`45700` omitted) | Single | **Medium–High** — Multiple expense categories (home office, vehicle CCA, commission cap) plus GST/HST rebate recovery. |
| **7** | **Donations & gifts (with Schedule 9 → Top-up tax credit `34990`)** | `34900`, `34990` (Schedule 9 line `22`) | `5000-S9`, `5000-D1` (`34990`) | T4 box `46`, `T3`/`T5013` (Not confirmed), official receipts | Baseline (`credits.ts`, `income.ts` `23600`, `26000`) | `34990` (`5000-D1` p. 7 line `2`), `35000`, Form `428` donations, `Form T691` (AMT) | `credits.ts` `Line 34990 worksheet` (`line 2` Schedule 9 omitted so `line 3 = line 1`) and `35000` (`34900` omitted); `tax.ts` `41700` (high donations can interact with AMT `T691`) | Single (spousal pooling optional after Item 20) | **Medium** — Tiered donation credit rates (including top-bracket rate on donations over threshold) and direct feed into `34990` line `2`. |
| **8** | **Federal political contribution tax credit** | `40900`, `41000`, `41600` (partial) | `5000-D1` (`41000`) | Political contribution receipts | Baseline (`tax.ts`) | `41600` → `41700` → `42000` | `tax.ts` `41700` (`41600` omitted) | Single | **Low** — Three-tier worksheet on `5000-D1` p. 8. |
| **9** | **Students: tuition, Canada training credit, student loan interest & scholarships** | `13010`, `31900`, `32300`, `45350` | `5000-S11` | `T2202` (boxes `24`, `25`; tuition box Not confirmed), `TL11A`, `TL11C`, `T4A` (Not confirmed), loan interest statement | Baseline (`income.ts`, `tax.ts` row `76`, `credits.ts` row `101`) | `33500` → `35000`, `48200`, provincial Schedule `(S11)`, `32400` (transfer out `32700`), `45300` (enrolment months) | `income.ts` `row 21` (`13010` omitted); `credits.ts` `row 106` (`31900`, `32300` omitted); `return.ts` `48200` (`45350` omitted) | Single (transfer-in `32400` in Item 20) | **Medium** — Schedule 11 mandatory claim order (prior unused before current year), `45350` reduces `32000`, uses row `76` and row `101`. |
| **10** | **Interest, carrying charges & other investment income (plus multi-slip `43700`)** | `12100`, `22100`, `43700` (non-T4 slips) | `5000-D1` (`12100`, `22100`) | `T5` boxes `13`, `14`, `15`, `30`; `T3` box `25`; `T5013` boxes `128`, `135`, `146`; CRA NOA interest; foreign interest | Baseline (`income.ts`, `return.ts`) | `15000`, `23300` → `23600` → `26000`, Form `428`, `Form T1206` (if minor/split investment income), `Form T2209` | `income.ts` `row 21` (`12100` omitted), `23300` (`22100` omitted); `return.ts` `43700` (T4 box `22` only); `tax.ts` `40400` (`40424` T1206 TOSI if minor's/split investment income) | Single | **Low–Medium** — Clean worksheets on `5000-D1` pp. 1–2; must guard/warn on minor's split income (`T1206`) until Item 31 is built. |
| **11** | **Canadian dividends & federal dividend tax credit** | `12000`, `12010`, `40425` | `5000-D1` (`12000`/`12010`, `40425`) | `T3` boxes `32`, `50`, `39`, `51`; `T4PS` boxes `25`, `31`, `26`, `32`; `T5` boxes `11`, `25`, `12`, `26`; `T5013` boxes `130`, `133`, `131`, `134` | Item 10 (or Baseline) | `15000` → `23600` → `26000`, `42900`, Form `428` dividend credit, `Form T691` (AMT), `Form T1206` (TOSI) | `income.ts` `row 21` (`12000` omitted); `tax.ts` `row 125` (`40425` omitted), `41700` (grossed-up dividends can trigger AMT `T691`), and `40400` (split dividends can trigger TOSI `T1206`) | Single (spousal dividend transfer election is optional later) | **Medium** — Eligible vs non-eligible gross-up and credit rates; must guard/warn on AMT (`T691`) and TOSI (`T1206`) until Items 31–32 are built. |
| **12** | **Capital gains, losses & net capital loss carryforwards** | `12700`, `25300` | `5000-S3` | `T5008`, `T3`, `T5`, `T5013` (capital gains boxes Not confirmed) | Baseline (`income.ts`) | `15000` → `23600` → `26000`, Form `428`, `Form T691` (AMT), `Form T1206` (TOSI), `Form T657` / `T2048` | `income.ts` `row 21` (`12700` omitted) and `26000` (`25300` omitted); `tax.ts` `41700` (capital gains can trigger AMT `T691`) and `40400` (split capital gains can trigger TOSI `T1206`) | Single | **High** — Principal residence designation, asset categories, inclusion rate, net capital loss carryforward (`25300`), and AMT/TOSI guards. |
| **13** | **Federal foreign tax credit** | `40500` | `Form T2209` | `T3`, `T5`, `T5013` foreign income & tax boxes (Not confirmed) | Items 10, 11, 12 | `40600` → `42000`, provincial Form `T2036` / Form `428` | `tax.ts` `row 130` (`40500` omitted) | Single | **Medium–High** — Per-country business vs non-business calculation, net foreign income ratio against `42900`. |
| **14** | **EI benefits, workers' comp, social assistance & EI clawback** | `11900`, `11905`, `14400`, `14500`, `14700`, `23200` (repayments), `23500` (EI), `25000` (basic), `42200` | `5000-D1` (`23500`, `25000`) | `T4E` box `14` & repayment chart; `T5007` box `10` & social assistance box | Baseline (`income.ts`, `return.ts`) | `15000` → `23400` → `23500` → `23600` → `25000` → `26000`, `42200` → `43500`, Form `428` | `income.ts` `row 21` (`11900` omitted), `15000` (`14700` omitted), `23300` (`23200` omitted), **`23500` hardcoded `ZERO`**, `26000` (`25000` omitted); `return.ts` `43500` (`42200` omitted) | Single | **Medium** — Breaks the hardcoded `23500 = ZERO` assumption in `income.ts` and wires `42200` in `return.ts`. |
| **15** | **OAS, GIS/supplements, CPP/QPP benefits, OAS clawback & Age amount** | `11300`, `11400`, `11410`, `14600`, `23500` (OAS/GIS), `25000` (with `14600`), `30100`, `42200` | `5000-D1` (`23500`, `25000`, `30100`) | `T4A(OAS)` boxes `18`, `20`, `21`; `T4A(P)` boxes `16`, `20` | Item 14 (`23500`/`25000`/`42200` wiring) | `15000` → `23500` → `23600` → `25000` → `26000`, `33500` → `35000`, `42200` → `43500`, Form `428` (`58080`), Schedule `2` | `income.ts` `row 21` (`11300`/`11400` omitted), `15000` (`14600` omitted), `23500` (`ZERO`); `credits.ts` `row 84` (`30100` omitted); `scope.ts` `AGE_65_OR_OLDER` and `CPP_QPP_DISABILITY` (`11410` affects Schedule 8 Part 2 months) | Single | **Medium–High** — Full `5000-D1` `23500` OAS/EI interaction, `25000` high-income `14600` adjustment, and `30100` phase-out. |
| **16** | **Other pensions, RRSP/RRIF/RDSP/other income & Pension income amount** | `11500`, `12500`, `12900`, `13000`, `20600` (T4A `034`), `20700` (T4A `032` & past service `74`/`75`), `31400` | `5000-D1` (`31400`) | `T4A` boxes `016`, `018`, `024`, `032`, `034`, `106`, `131`, `133`, `194`; `T4RIF` boxes `16`, `18`, `22`; `T4RSP` boxes `16`, `18`, `20`, `22`, `26`, `28`, `34`; `T3` boxes `22`, `26`, `31`; `T5` box `19`; `T4` boxes `66`, `67`, `74`, `75`; `T4A-RCA` boxes `14`, `16`, `17`, `18`, `20` | Items 14 & 15 (`23500`/`25000` RDSP adjustment) | `15000` → `23600`, `33500` → `35000`, Form `428` pension credit, `Form T1032`, Schedule `2` | `income.ts` `row 21` (`11500`/`12500`/`12900`/`13000` omitted), `20600` (T4 only), `20700` (T4 box `20` only); `credits.ts` `row 98` (`31400` omitted) | Single (pension splitting in Item 22) | **Medium** — Age-65 / spousal-death routing rules in `5000-G` Retirement income summary table; RDSP excluded from `23500`/`25000`/`45200` adjusted net income. |
| **17** | **Medical expenses, disability supports & refundable medical supplement (single)** | `21500`, `33099`, `33200`, `45200` (single) | `5000-R`, `5000-D1` (`45200`), `Form T929` | T4 box `85`, medical/attendant receipts | Baseline (`income.ts`, `credits.ts`, `return.ts`) | `23300` → `23600`, `33500` → `35000`, `48200`, Form `428` medical expenses | `income.ts` `23300` (`21500` omitted); `credits.ts` `33500` (`33200` omitted); `return.ts` `48200` (`45200` omitted) | Single (couple/dependant `33199` & family `45200` in Item 21) | **Medium** — 12-month period, income-based floor on rows `108`–`110`, and `45200` working-income & adjusted-net-income phase-out. |
| **18** | **Disability amount for self & Multigenerational home renovation credit** | `31600`, `45355` | `5000-D1` (`31600`), `Form T2201`, `5000-S12` | Approved `T2201`, renovation receipts | Baseline (`credits.ts`, `return.ts`) | `33500` → `35000`, `48200`, Form `428` disability, Schedule `2`, `45300` (CWB disability supplement) | `credits.ts` `row 101` (`31600` omitted); `return.ts` `48200` (`45355` omitted) | Single (under-18 supplement interacts with child care; transferred `31800` in Item 21) | **Low–Medium** — Flat credit for 18+ (`31600`), child/attendant care supplement for under 18, and Schedule 12 cap. |
| **19** | **Canada workers benefit (CWB) & Advanced CWB (ACWB) — single first** | `41500`, `45300` | `5000-S6` | `RC210` (box Not confirmed) | Baseline (`income.ts`, `tax.ts`, `return.ts`), Item 9 (`32020` full-time student check), Item 18 (`31600` disability supplement) | `42000` (adds `41500`), `48200` (adds `45300`), next-year ACWB | `tax.ts` `42000` (`41500` omitted); `return.ts` `48200` (`45300` omitted); `checklist.ts` `CANADA_WORKERS_BENEFIT` reminder | Single first (spouse/dependant family rules & secondary-earner exemption added in Item 20) | **Medium** — Working income, adjusted net income phase-in/phase-out, disability supplement, student/prisoner exclusions. |
| **20** | **Spouse & dependant credits, transfers, UCCB & support payments** | Step 1 marital/spouse fields, `11700`, `11701`, `12799`/`12800`, `21300`, `21999`/`22000`, `30300`, `30400`, `30425`, `30450`, `30499`/`30500`, `32400`, `32600`, `45300` (family) | `5000-S5`, `5000-S2`, `5000-S6` (family) | `RC62` (box `12`; `11700` box Not confirmed), student `T2202`, court order/agreement | Items 9, 15, 16, 18, 19 | `15000`, `23300`, `row 84`, `row 106` → `35000`, Form `428`, provincial `S2` | `income.ts` `row 21` (`11700`/`12800` omitted) and `23300` (`21300`/`22000` omitted); `credits.ts` `row 84` (`30300`–`30500` omitted) and `row 106` (`32400`/`32600` omitted); `scope.ts` `NOT_SINGLE` & `DEPENDANTS` | **Needs spouse or dependant** | **High** — Introduces household/spouse inputs, Schedule 5 eligibility/caregiver stacking, and Schedule 2 unused credit transfers. |
| **21** | **Child care expenses, dependant disability & dependant medical** | `21400`, `31800`, `33199`, `45200` (family) | `Form T778`, `5000-D1` (`31800`, `33199`, `45200`) | Receipts, dependant `T2201` | Items 17, 18, 20 | `23300` → `23600`, `row 101`, `33200` → `33500`, `48200`, Form `428`, post-filing CCB/CGEB | `income.ts` `23300` (`21400` omitted); `credits.ts` `row 101` (`31800` omitted) and `33500` (`33199` omitted) | **Needs spouse or dependant** | **High** — Lower-income spouse rule (`T778`), dependant taxable-income/row-`98` clawback (`31800`), per-dependant row-`109` floor (`33199`). |
| **22** | **Pension income splitting** | `11600`, `21000`, `31400` (T1032) | `Form T1032` | Derived from `11500` / eligible `12900` | Items 16 & 20 | Both spouses' `15000`, `23300`, `23600`, `23500`, `30100`, `31400`, `43700` (tax withheld split), Form `428` | `income.ts` `row 21` (`11600` omitted) and `23300` (`21000` omitted) | **Needs spouse** | **High** — Coupled two-return election splitting eligible pension income and corresponding tax withheld (`43700`). |
| **23** | **Rental income** | `12599`, `12600` | `Form T776` | Rental statements | Baseline (`income.ts`) | `15000` → `23600` → `26000`, Form `428` | `income.ts` `row 21` (`12600` omitted) | Single (co-ownership split optional) | **Medium–High** — Co-ownership percentages, current vs capital expenses, and Capital Cost Allowance (CCA) classes. |
| **24** | **Self-employment income (business, professional, commission, farming, fishing)** | `13499`–`14300`, `47556` | `Form T2125`, `T2042`, `T2121`, `T2043` | T4 boxes `78`–`83`, `T4A`, `T5018`, `T1204` (boxes Not confirmed) | Baseline (`income.ts`, `return.ts`) | `row 27` → `row 28` → `15000`, Schedule `8` Parts 4–5, Schedule `13`, `45200`, `45300`, `48200`, Form `T2203` | `income.ts` `row 28` (`row 27` self-employment omitted); `return.ts` `48200` (`47556` omitted); `scope.ts` `SELF_EMPLOYMENT` | Single | **High** — Business-use-of-home, motor vehicle, CCA, inventory, farming/fishing special rules, and fuel charge credit (`T2043`). |
| **25** | **Self-employment CPP/CPP2, optional EI & Schedule 8 Part 2 full conditions** | `22200`, `31000`, `31217`, `42100`, `42120` | `5000-S8` (Parts 2 full, 4–5), `5000-S13`, `Form CPT20`, `Form CPT30` | Derived from `13500`–`14300` & T4 | Item 24 (and Item 15 for `11410` disability) | `23300` → `23600`, `row 96` → `33500`, `43500`, Form `428` (`58280`/`58305`) | `income.ts` `23300` (`22200` omitted); `credits.ts` `row 96` (`31000`/`31217` omitted); `ei.ts` `T2204` lines `2` & `5` (`ZERO`); `return.ts` `43500` (`42100`/`42120` omitted); `cpp.ts` Part 2 blocked conditions | Single | **High** — Schedule 8 Parts 4 & 5 combine employment + self-employment CPP/CPP2 (base + enhanced splits); Schedule 13 interacts with `T2204` lines `2` & `5`. |
| **26** | **Northern residents deductions** | `25500` | `Form T2222` | T4 boxes `32`, `33` (checklist indicators) | Baseline (`income.ts`) | `25700` → `26000`, Form `428` | `income.ts` `26000` (`25500` omitted) | Single (household residency/travel sharing if spouse/dependant) | **Medium** — Prescribed Zone A/B daily residency rates and travel deduction limits. |
| **27** | **Forces/police, security options, clergy & additional deductions** | `23100`, `24400`, `24900`, `25600` | `Form T1212`, `Form T1223`, `5000-R` | T4 boxes `39`, `41`, `43`, `91`, `92` | Baseline (`income.ts`), Item 16 (`31400` subtracts foreign pension in `25600`) | `23300` → `23600`, `25700` → `26000`, `31400`, `45200` (subtracts `23100`), `Form T691` (AMT on `24900`) | `income.ts` `23300` (`23100` omitted) and `26000` (`24400`/`24900`/`25600` omitted); `tax.ts` `41700` (`24900` can trigger AMT `T691`) | Single | **Medium** — `24400` is a direct box carry; `24900` (`T1212`), `23100` (`T1223`), and `25600` have specific eligibility/caps. |
| **28** | **Limited partnerships, ABIL & prior-year non-capital / LP losses** | `12200`, `21699`/`21700`, `25100`, `25200` | `Guide T4037`, `Form T1A` | `T5013` (boxes Not confirmed), prior NOA | Baseline (`income.ts`) | `15000`, `23300` → `23600`, `25700` → `26000`, Form `428`, `Form T691` (AMT) | `income.ts` `row 21` (`12200` omitted), `23300` (`21700` omitted), `23600` (`T1A` not calculated), `26000` (`25100`/`25200` omitted) | Single | **Medium–High** — At-risk amount rules for limited partnerships, ABIL reduction for prior capital gains deductions, loss carryback/carryforward tracking. |
| **29** | **Capital gains deductions (LCGE & qualifying business/coop transfers)** | `25395`, `25400` | `Form T2048`, `Form T657` | Derived from Schedule `3`, `T3`, `T5013` | Item 12 (`12700`) | `25700` → `26000`, Form `428`, `Form T691` (AMT) | `income.ts` `26000` (`25395`/`25400` omitted); `tax.ts` `41700` (strongly triggers AMT `T691`) | Single | **Very High** — Cumulative net investment loss (CNIL), historical capital gains deduction limits, qualified farm/fishing/small-business share rules. |
| **30** | **Exploration/development expenses & tax shelters** | `22400` | `Form T1229`, `Form T5004` | `T5003`, `T5013`, `T101` (boxes Not confirmed) | Baseline (`income.ts`) | `23300` → `23600`, `Form T691` (AMT) | `income.ts` `23300` (`22400` omitted); `tax.ts` `41700` (resource deductions can trigger AMT `T691`) | Single | **High** — CEE/CDE/COGPE pools and tax shelter identification numbers. |
| **31** | **Tax on split income (TOSI)** | `40424` | `Form T1206` | Derived from split dividends/interest/business/capital gains | Items 10, 11, 12, 24 | `40400` → `42900` → `42000`, provincial Form `428` TOSI | `tax.ts` `40400` (`40424` omitted) | Single (frequently involves minors/related family members) | **Very High** — Statutory top-rate tax on split income (including minors' investment/trust/private-corp income) with restricted credits. |
| **32** | **Alternative Minimum Tax (AMT) & carryover** | `40427`, `41700` (AMT) | `Form T691` | Derived from taxable income, capital gains, dividends, deductions, credits | Items 7, 11, 12, 27, 29, 30 | `42900` (`40427`), `41700` → `42000`, provincial Form `428` minimum tax & carryover | `tax.ts` `row 125` (`40427` omitted) and `41700` (Form T691 AMT omitted) | Single | **Very High** — Parallel tax base recalculation (adjusted taxable income, non-refundable credit disallowances, 7-year carryover tracking). |
| **33** | **Investment tax credit, recapture & refund** | `41200`, row `131`, `45400` | `Form T2038(IND)` | `T5013` / `T3` (boxes Not confirmed) | Baseline (`tax.ts`, `return.ts`) | `row 132` → `40600`, `41600` → `41700`, `48200` | `tax.ts` `row 132` (row `131` omitted), `41700` (`41200` omitted); `return.ts` `48200` (`45400` omitted) | Single | **High** — Clean-economy/mineral/SR&ED ITC categories, carryback/carryforward, and refundable vs non-refundable splits. |
| **34** | **Labour-sponsored funds, logging, Part XII.2, journalism & special taxes** | `41300`/`41400`, row `133`, `41800`, `45600`, `47555` | `5000-R`, `5000-G`, `Form T1172` (Not confirmed) | `T3` box `38`, `T5013` boxes `209`, `236`, `T5006` (Not confirmed) | Baseline (`tax.ts`, `return.ts`) | `40600`, `41600` → `41700`, `42000`, `48200`, Form `428` (labour credit) | `tax.ts` `40600` (row `133` omitted), `41700` (`41400` omitted), `42000` (`41800` omitted); `return.ts` `48200` (`45600`/`47555` omitted) | Single | **Medium** — Mostly independent credits/taxes; `45600` and `47555` are direct slip carries. |
| **35** | **Multi-jurisdiction surtax, foreign property (`26600`) & Indian Act exempt income (`T90`)** | row `127`, `26600`, Step 1 Indian Act tick-box | `Form T2203`, `Form T1135`, `Form T90` | T4 boxes `69`, `71`, `88`, `94`, `95` | Items 19, 24 | `row 128` → `40600`, `42800` (multi-province allocation), `45300` (`T90` working income), Canada training credit limit | `tax.ts` `row 128` (row `127` omitted); `scope.ts` `FOREIGN_PROPERTY` & `INDIAN_ACT_EXEMPT_INCOME` | Single | **High** — `T2203` allocates business income across multiple provinces/outside Canada; `T90` feeds CWB and provincial benefits. |
| **36** | **Post-filing federal benefit estimators (built last in federal phase)** | Outside T1 (uses assessed `23600` & family profile) | CRA benefit-year tables (CCB, CDB, CGEB/GST/HST credit) & Service Canada GIS/Allowance tables | Derived from assessed `23600` (both spouses), `11300`, `11700`, `12500`, `14600`, `21300`, `23200` | Items 15, 16, 19, 20, 21 | Post-filing benefit estimate report (separate from `48400`) | `checklist.ts` `CREDITS_AFTER_FILING` ("not in this estimate") | Single (CGEB, GIS) **and** spouse/dependant (CCB, CDB, Allowance) | **Medium** — Separate benefit-year (July–June) rate files and eligibility rules; does not alter T1 lines. |
| **37** | **Quebec federal return (`5005-R`) & cross-province CPP/QPP (`RC381`)** *(deferred to Quebec phase; Yukon `43200` deferred to Yukon phase)* | `22300`, `31205`, `31210`, `43800`, `44000` (and Yukon `43200`) | `5005-R`, `5005-S2`, `5005-S6`, `5005-S8`, `5005-S10`, `5005-S11`, `RC381`, `T2204` line `11`, `YT432` | T4 boxes `17`, `17A`, `55`, `56` | All non-Quebec federal items above | Separate Revenu Québec `TP-1` provincial return | `cpp.ts` (QPP/RC381 refused), `ei.ts` (QC line `11` & box `55` refused), `return.ts` (`44000` omitted), `scope.ts` `QUEBEC_EMPLOYMENT`/`QPP`/`PPIP` | Single (and spouse/dependant for `5005-S2`/`S6`) | **High** — Separate federal form (`5005-R`), five Quebec-specific federal schedules, shifted row numbers, QPP/PPIP/RC381. |

---

## 9. Open Questions for Raj

1. **Non-T1 program awareness notes (Section 6):** For federal programs outside the T1 that check T1 net income or slip codes — specifically the **Canadian Dental Care Plan (CDCP)** (uses adjusted family net income and T4 box `45` / T4A box `015`) and the **Canada Disability Benefit (CDB)** (requires approved DTC + filed T1) — should BrightTax show non-calculating eligibility/awareness notes on the checklist, or omit them?
2. **Retroactive lump-sum payments (`Form T1198`):** CRA calculates the special multi-year tax averaging for `T1198` on assessment using prior-year returns that BrightTax does not hold. Should BrightTax report the full payment on the 2025 line and show a checklist warning that CRA may reduce the tax on assessment, or treat `T1198` as out of scope?

---

## 10. Not Confirmed

Because of the 10-web-lookup limit in `AGENTS.md`, the following items were **not** opened directly on `canada.ca` and must be verified from official CRA pages/PDFs before creating rate files or implementing calculations for them:

1. **Full box-by-box mappings for non-T4 federal slips:** Individual slip guide pages for `T4A`, `T4A(OAS)`, `T4A(P)`, `T4E`, `T4FHSA`, `T4RIF`, `T4RSP`, `T5`, `T5007`, `T5008`, `T5013`, `T5018`, `T3`, `T2202` (tuition fee box number), `T1204`, `RC210`, `RC62` (line `11700` box number), `T4PS` (non-dividend boxes), `T4A-RCA` (non-income boxes), `T5003`, `NR4`, and specialized slips not listed on `tax-slips.html` (`T5006`, `T101`, `T4A-NR`, `T2200`).
2. **2025 federal schedules not saved locally:** Full PDFs of Schedule 2 (`5000-S2`), Schedule 3 (`5000-S3`), Schedule 5 (`5000-S5`), Schedule 6 (`5000-S6`), Schedule 9 (`5000-S9`), Schedule 12 (`5000-S12`), Schedule 13 (`5000-S13`), Schedule 15 (`5000-S15`), and standalone T1 forms (`T776`, `T777`, `T778`, `T929`, `T1032`, `T1135`, `T1206`, `T1212`, `T1223`, `T1229`, `T2038(IND)`, `T2043`, `T2048`, `T2121`, `T2125`, `T2201`, `T2203`, `T2209`, `T2222`, `T657`, `T691`, `T90`, `RC381`, `GST370`, `T1-M`).
3. **2025 Quebec federal return (`5005-R`) and schedules (`5005-S2`, `5005-S6`, `5005-S8`, `5005-S10`, `5005-S11`):** Exact line numbers and row-number shifts on `5005-R` (e.g., exact treatment of `42100` and `44800` for QPP-only vs CPP+QPP Quebec residents).
4. **Post-filing benefit calculation rules:** Detailed 2026–27 calculation pages for the **Canada Groceries and Essentials Benefit (formerly GST/HST credit)**, **Canada child benefit**, **GIS / Allowance**, **Canada Disability Benefit** income-reduction rules, and **CDCP** copay/eligibility rules.
5. **CRA T1 filing frequency statistics:** Official CRA Individual Income Tax Return Statistics (final T1 table counts) were not opened, so no usage frequencies are cited in Section 8.
6. **Line `41800` (Special taxes):** Exact list of forms feeding `41800` (such as Form `T1172` for RESP accumulated income payments) was not opened.

---

## 11. Official Sources (`canada.ca` only — checked `2026-12-22`)

### Saved local CRA files used (0 web lookups)

| Document | Local file (`/tmp/cra-audit-2025-CkpIWK/`) | Official `canada.ca` URL |
| --- | --- | --- |
| T1 Income Tax and Benefit Return (`5000-R E (25)`) | `5000-r-25e.pdf`, `5000-r-25e-p1.txt`–`p8.txt` | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf |
| Federal Worksheet (`5000-D1 E (25)`) | `5000-d1-25e.pdf`, `5000-d1-25e-p1.txt`–`p9.txt` | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf |
| Federal Income Tax and Benefit Information (`5000-G`, 2025, page date `2026-01-20`) | `5000-g.html`, `5000-g.txt` | https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html |
| Schedule 7 (`5000-S7 E (25)`) | `5000-s7-25e.pdf`, `5000-s7-25e-p1.txt`–`p4.txt` | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf |
| Schedule 8 (`5000-S8 E (25)`) | `5000-s8-25e.pdf`, `5000-s8-25e-p1.txt`–`p11.txt` | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf |
| Schedule 11 (`5000-S11 E (25)`) | `5000-s11-25e.pdf` | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf |
| Form T2204 (`T2204 E (25)`) | `t2204-25e.pdf`, `t2204-25e-p1.txt` | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf |
| Saskatchewan 2025 Income Tax Package (page date `2026-01-20`) | `saskatchewan.html`, `saskatchewan.txt` | https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan.html |
| T4 Statement of Remuneration Paid (page date `2026-02-02`) | `t4-statement-remuneration-paid.txt` | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4-statement-remuneration-paid.html |

### Live `canada.ca` web lookups used (10 of 10 maximum)

| # | Page / Query | Page modified date | Official `canada.ca` URL | Date checked |
| ---: | --- | --- | --- | --- |
| 1 | Tax slips – Personal income tax (20 slip types) | `2026-11-30` | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips.html | `2026-12-22` |
| 2 | Overview of child and family benefits | `2026-11-30` | https://www.canada.ca/en/revenue-agency/services/child-family-benefits.html | `2026-12-22` |
| 3 | Public pensions (CPP, OAS, GIS, Allowance) | `2026-12-02` | https://www.canada.ca/en/services/benefits/publicpensions.html | `2026-12-22` |
| 4 | Canadian Dental Care Plan (CDCP) | `2026-12-17` | https://www.canada.ca/en/services/benefits/dental/dental-care-plan.html | `2026-12-22` |
| 5 | Canada Disability Benefit (CDB) | `2026-10-19` | https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit.html | `2026-12-22` |
| 6 | Quebec – 2025 Income tax package | `2026-01-20` | https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/quebec.html | `2026-12-22` |
| 7–10 | Initial discovery searches on `canada.ca` for tax slips, child/family benefits, and Quebec 2025 federal lines (3 web searches + 1 failed scrape of `understand-your-tax-slips.html` before scraping `tax-slips.html`) | — | `canada.ca` | `2026-12-22` |

---

## 12. Verification of `5000-R` Line Coverage

Every 5-digit line number and every numbered row printed on `5000-R E (25)` pages 1–8 was cross-checked programmatically against Section 2 of this document:

- **Method:** Extracted all 5-digit numbers from `/tmp/cra-audit-2025-CkpIWK/5000-r-25e-p1.txt` through `p8.txt` (accounting for two PDF text-extraction merges: `11133200` → row `111` + line `33200` on page 6, and `490001` → line `49000` + checkbox `1` on page 8), yielding **165 unique 5-digit line numbers**, plus all **167 numbered rows** (`1`–`167`) across Steps 2–6.
- **Check:** Verified via Python script that all 165 unique 5-digit line numbers and all 167 row numbers appear in Section 2 of `docs/federal-coverage-2025.md`, plus the 5 jurisdiction-specific lines documented in `5000-G` (`22300`, `31205`, `31210`, `43200`, `43800`), and confirmed zero dollar amounts or percentage rates appear anywhere in the document.
