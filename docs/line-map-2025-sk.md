# 2025 Federal and Saskatchewan Line Map (Version 1)

**Author:** Agent: Gemini  
**Reviewer:** Codex (Issue #14 audit corrections; original Issue #2 reviewed by Opus)  
**Issues:** #2, #14  
**Date checked:** `2026-12-22`

---

## 1. Overview & Scope Confirmation

- **Tax year:** `2025` (confirmed live on `canada.ca` on `2026-12-22` — all forms verified as the `25` edition, **not** 2024 or 2026).
- **Jurisdiction & profile (Version 1):**
  - Full-year Saskatchewan resident on December 31, 2025
  - Single, no dependants
  - Employment income only, from one or more T4 slips
  - RRSP deduction, registered pension plan (RPP) deduction, and union/professional dues
  - Federal and Saskatchewan Basic Personal Amount, CPP/CPP2, EI, and Canada employment amount
  - CPP and EI overpayments
- **Disclaimer:** BrightTax is a personal tax **prep and estimate** tool only. It is **not** certified by the CRA and does **not** support NETFILE or EFILE. Every out-of-scope situation must trigger a clear warning instead of presenting a final-looking number.
- **Deterministic math:** All tax calculations are plain, deterministic code. Rates and thresholds belong in `data/` by year and jurisdiction (Issues #3 and #4), never hardcoded in logic.

---

## 2. Official 2025 CRA Primary Sources (Checked `2026-12-22`)

| Form / Guide | Edition / Scope Note | Direct Official URL |
| --- | --- | --- |
| Saskatchewan 2025 Income Tax Package | 2025 (page date `2026-01-20`) | https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan.html |
| T1 Income Tax and Benefit Return | `5000-R E (25)` | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf |
| Federal Worksheet | `5000-D1 E (25)` | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf |
| Schedule 7 – RRSP, PRPP, and SPP Contributions and Transfers, and HBP and LLP Activities | `5000-S7 E (25)` | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf |
| Schedule 8 – Canada Pension Plan Contributions and Overpayment | `5000-S8 E (25)` | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf |
| Form SK428 – Saskatchewan Tax | `5008-C E (25)` | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf |
| Form T2204 – Employee Overpayment of Employment Insurance Premiums | `T2204 E (25)` | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf |
| Federal Income Tax and Benefit Information | `5000-G` (2025, page date `2026-01-20`) | https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html |
| Saskatchewan Tax Information | `5008-PC` (2025, page date `2026-01-20`) | https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html |
| T4 Slip – Statement of Remuneration Paid | Evergreen CRA guide (page date `2026-02-02`; cross-checked against 2025 forms) | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4-statement-remuneration-paid.html |
| Employers' Guide – Filing the T4 Slip and Summary (`RC4120`) | **Employer/payroll guide (not T1 return)** (page date `2026-01-06`) | https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4120/employers-guide-filing-t4-slip-summary.html |
| Line 30800 – Base CPP or QPP contributions through employment income | 2025 T1 line guide (page date `2026-01-20`) | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-30800-cpp-qpp-contributions-through-employment.html |
| Line 44800 – CPP or QPP overpayment | 2025 T1 line guide (page date `2026-01-20`) | https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-44800-cpp-overpayment.html |
| General Information for GST/HST Registrants (`RC4022`) | **GST/HST guide (not T1 return)** — checked only for CRA's published fractional-cent rounding convention (page date `2026-01-07`) | https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4022/general-information-gst-hst-registrants.html |

---

## 3. What's New for 2025

### Federal changes (`5000-R`, `5000-D1`, `5000-G`, `5000-S7`, `5000-S8`, `T2204`)

- **Lowest federal tax bracket rate is `14.5%` for 2025:**
  - `5000-R` Part A line 73: first bracket `$57,375.00` taxed at `14.5%` (cumulative constant `$8,319.38`).
  - `5000-R` Part B line 114: federal non-refundable tax credit rate is `14.5%`.
- **NEW! Line `34990` – Top-up tax credit:**
  - Flagged `NEW!` in `5000-G`, added on `5000-R` page 6 row 117, calculated on `5000-D1` page 7.
  - Formula: `3.45% × max(0, (line 33800 + Schedule 9 line 22) - $8,319.38)`.
  - **Derived (not printed by CRA):** Under Version 1 inputs, maximum `line 33500` is `$16,129.00 + $3,356.10 + $1,077.48 + $1,471.00 = $22,033.58` (derived), so maximum `line 33800` is `$3,194.87` (derived, under half-up cent rounding, `< $8,319.38`). Therefore `34990` evaluates to `$0.00` (derived) in Version 1, and is mapped here for accuracy and future scope.
- **Canada Carbon Rebate removed:**
  - No Schedule 14 appears in the 2025 Saskatchewan tax package, and no rural supplement tick-box appears on `5000-R` page 2.
- **2025 Federal indexed amounts and limits (summary; authoritative data files will be created in Issue #3):**
  - Federal tax brackets: `$57,375` (`14.5%`), `$114,750` (`20.5%`), `$177,882` (`26%`), `$253,414` (`29%`), over `$253,414` (`33%`).
  - Federal Basic Personal Amount (`30000`): `$16,129` at net income `<= $177,882`; phased out linearly over `$75,532` to `$14,538` at net income `>= $253,414` (supplement `$1,591`).
  - Canada employment amount (`31260`): maximum `$1,471`.
  - CPP / CPP2 (`5000-S8`): YMPE `$71,300`, basic exemption `$3,500`, max contributory earnings `$67,800`, YAMPE `$81,200`, max CPP2 earnings `$9,900`; base rate `4.95%` (max `$3,356.10`), first additional `1%` (max `$678.00`), second additional `4%` (max `$396.00`); combined max enhanced deduction (`22215`) `$1,074.00`; base/total split ratio printed as `83.1933%`.
  - EI (`T2204`): max insurable earnings `$65,700`, non-Quebec rate `1.64%`, max premium `$1,077.48`.
  - RRSP contribution window (`5000-S7` p. 2): March 4, 2025 to December 31, 2025, plus January 1, 2026 to March 2, 2026.
  - Return filing and balance-owing due date: **April 30, 2026** (payment deadline on `5000-R` page 8; ordinary filing deadline in `5000-G`).

### Saskatchewan changes (`5008-C`, `5008-PC`)

- **Updated tax brackets and cumulative constants:** `$53,463` (`10.5%`), `$152,750` (`12.5%`), over `$152,750` (`14.5%`); printed cumulative constants `$5,613.62` and `$18,024.49`.
- **Increased provincial non-refundable credit amounts**, including Saskatchewan Basic Personal Amount (`58040`) = `$19,491`.
- **NEW! Saskatchewan Home Renovation Tax Credit (`58340`, Schedule SK(S12)):** Non-refundable `10.5%` on eligible expenses between `$1,000` and `$5,000` (max `$4,000` claim; `+$1,000` for seniors 65+). Out of scope in Version 1 — warn taxpayer.
- **NEW! Saskatchewan Fertility Treatment Tax Credit (`SK479` line `61268`):** Refundable `50%` of up to `$20,000` in eligible expenses (max `$10,000` credit). Out of scope in Version 1 — warn taxpayer.
- **Saskatchewan Graduate Retention Program (`63640`, Form RC360):** Lifetime maximum increased from `$20,000` to `$24,000` for graduates on or after October 1, 2024. Out of scope in Version 1 — warn taxpayer.
- **Active Families Benefit (`SK479`):** Increased maximum benefit (`$300` per child, `$400` if DTC-eligible) and adjusted family income threshold (`$120,000`). Out of scope in Version 1 (dependants).

---

## 4. Global Arithmetic & Rounding Rules

- **Whole cents:** Per `DECISIONS.md` (project design choice), store and compute all monetary values as whole cents (integers representing dollars and cents). Schedule 8 explicitly requires `(in dollars and cents)` on lines `25`, `28`, `29`, `36`, and `48` (and `Line 30800` page states to enter the result in dollars and cents).
- **Percentage multiplications (`DECISION NEEDED (Raj)` — see Section 8.2 #1):**
  - **CRA silence on universal T1 rounding:** None of the opened 2025 T1/SK forms or guides (`5000-R`, `5000-D1`, `5000-S7`, `5000-S8`, `5008-C`, `T2204`, `5000-G`, `5008-PC`, `Line 30800`, `Line 44800`) states a universal intermediate cent-rounding rule for T1 percentage multiplications. CRA's GST/HST guide (`RC4022`, section *"Rounding off fractional amounts"* — **GST/HST, not T1**) states half-up to the nearest cent, and CRA's own printed half-cent bracket constants match half-up rounding:
    - Federal bracket 1: `$57,375.00 × 14.5% = $8,319.375` *(derived)* → CRA printed `$8,319.38` (`5000-R` row 75).
    - Saskatchewan bracket 1: `$53,463.00 × 10.5% = $5,613.615` *(derived)* → CRA printed `$5,613.62` (`5008-C` line 7).
  - **Proposed project rule (pending Raj's decision):** Round percentage multiplications to the nearest cent **half-up** (`0.5` cent rounds away from zero / up for positive amounts). Not a printed CRA T1 rule.
- **Use CRA-printed cumulative bracket constants (CRITICAL):**
  - Never compute cumulative bracket constants by summing previously rounded bracket taxes. Always use the values printed directly on the forms:
    - `5000-R` row 75: `$0.00`, `$8,319.38`, `$20,081.25`, `$36,495.57`, `$58,399.85`.
    - `5008-C` line 7: `$0.00`, `$5,613.62`, `$18,024.49`.
  - **Derived arithmetic illustration (not printed by CRA; only `$8,319.38`, `$20,081.25`, `$5,613.62`, and `$18,024.49` are printed constants):**
    - Federal bracket 2 exact sum *(derived)*: `$57,375.00 × 14.5% + ($114,750.00 - $57,375.00) × 20.5% = $8,319.375 + $11,761.875 = $20,081.25` (whereas summing rounded `$8,319.38 + $11,761.875 = $20,081.255` would round half-up to `$20,081.26` — off by `$0.01`, derived).
    - Saskatchewan bracket 2 exact sum *(derived)*: `$53,463.00 × 10.5% + ($152,750.00 - $53,463.00) × 12.5% = $5,613.615 + $12,410.875 = $18,024.49` (whereas summing rounded `$5,613.62 + $12,410.875 = $18,024.495` would round half-up to `$18,024.50` — off by `$0.01`, derived).
- **Intermediate division on `5000-D1` Line `30000` (`DECISION NEEDED (Raj)` — see Section 8.2 #2):**
  - `5000-D1` p. 3 prints line 7 (`line 5 ÷ $75,532.00`) then line 9 (`line 7 × $1,591.00`) with **no printed precision or rounding instruction**.
  - **Proposed project rule (pending Raj's decision):** Keep full precision on line 7 (do **not** round line 7 to 2 decimal places) before multiplying by `$1,591.00` on line 9, then round line 9 to the nearest cent (half-up).
  - Equivalent derived integer-cent expression (`159100` and `7553200` are derived cent unit conversions, not printed CRA constants): `round_half_up((line5_cents × 159100) / 7553200)`.
- **Schedule 8 Part 3 split (Lines 9 & 10):**
  - Compute `Line 9 = round_half_up(Line 8 × 83.1933%)` using the CRA-printed ratio `83.1933%` (`5000-S8` p. 4; half-up rounding pending Section 8.2 #1).
  - Compute `Line 10 = Line 8 - Line 9` (exact subtraction), guaranteeing `Line 9 + Line 10 === Line 8`.
- **Schedule 8 Part 2 monthly proration:**
  - Use the exact CRA-printed monthly proration table (`5000-S8` page 3) for `1..12` months rather than dividing annual maximums by `12`. For `0` months (no 0-month row is printed on `5000-S8` p. 3), see **`DECISION NEEDED (Raj)`** in Section 8.2 #3.
- **Clamping & signed lines:**
  - Wherever a form specifies `(if negative, enter "0")` or `(cannot be negative)`, floor the result at `$0.00`.
  - Wherever a form specifies `(if negative, show in brackets)`, preserve the signed value:
    - T1 Line `23400` (Net income before adjustments)
    - Schedule 8 Part 3 Lines `16`, `19`, `20`, `23`, `24`
    - T1 row `167` (determines `48400` refund vs `48500` balance owing)

---

## 5. T4 Slip Box-to-Line Mapping

Source: CRA T4 Slip guide (`t4-statement-remuneration-paid.html`), `RC4120` (*Employers' Guide – Filing the T4 Slip and Summary*, **employer/payroll guide — not T1 return**), `5000-R`, `5000-S8`, `T2204`.

### 5.1 In-scope T4 boxes

| T4 Box | Description | Destination / Usage | Notes |
| --- | --- | --- | --- |
| `Box 10` | Province of employment (`RC4120`, section *"Box 10 – Province of employment"*) | Scope / validation check | Provincial/territorial code (`SK`, `QC`, etc.). If `QC`, check for QPP (`17`/`17A`) and PPIP (`55`); QPP requires Form RC381 (out of scope in v1). |
| `Box 14` | Employment income | Sum → T1 Line `10100` (row 1) | Also printed fallback for Schedule 8 line 1 when Box 26 is blank (`5000-S8` p. 4) and for T2204 line 1 when Box 24 is blank (`T2204` p. 1). |
| `Box 16` | Employee's CPP contributions | Sum → Schedule 8 Part 3 line 8 (`50340`) | Drives T1 Lines `30800`, `22215`, `44800`, and SK428 Line `58240`. |
| `Box 16A` | Employee's second CPP contributions (CPP2) | Sum → Schedule 8 Part 3 line 21 (`50341`) | Drives T1 Lines `22215`, `44800` (and Part 3b reallocation). |
| `Box 18` | Employee's EI premiums | Sum → Form T2204 line 4 | Drives T1 Lines `31200`, `45000`, and SK428 Line `58300`. |
| `Box 20` | RPP contributions (incl. past service) | Sum → T1 Line `20700` (row 35) | Includes past service contributions reported in Box 20; Boxes 74/75 require warning. |
| `Box 22` | Income tax deducted | Sum → T1 Line `43700` (row 150) | Total tax withheld across all T4 slips. |
| `Box 24` | EI insurable earnings | Per slip (printed fallback: Box 14 if blank) → Sum to T2204 line 1 | See T2204 Footnote (1): if total `< $2,000.00` (and no self-employment EI), line 1 is `$0.00`. Per `RC4120` (*Box 24*, employer/payroll guide), employers must enter `0` rather than blank when there are no insurable earnings; if blank, CRA uses Box 14. Warn/flag if Box 28 EI-exempt is ticked while Box 24 is blank (see Section 8.2 #4). |
| `Box 26` | CPP/QPP pensionable earnings | Per slip (printed fallback: Box 14 if blank), **capped at `$81,200.00` per slip** → Sum to Schedule 8 line 1 (`50339`) | Per-slip cap applies **before** summing across multiple T4s. Per `RC4120` (*Box 26*, employer/payroll guide), employers must enter `0` rather than blank when there are no pensionable earnings; if blank, CRA uses Box 14. Warn/flag if Box 28 CPP-exempt is ticked while Box 26 is blank (see Section 8.2 #4). |
| `Box 28` | Exempt – CPP/QPP, EI, and PPIP (`RC4120`, section *"Box 28 – Exempt (CPP/QPP, EI, and PPIP)"*) | Scope warning & Box 55 eligibility | Employer marks `"X"` if exempt from CPP/QPP, EI, or PPIP for the entire reporting period. Governs Box 55 exclusion under T2204 Footnote (2). Neither `5000-S8` nor `T2204` prints a Box 28 override for blank Box 26/24 — follow printed form instructions and warn/flag if Box 28 is ticked with blank Box 26/24 (see Section 8.2 #4). |
| `Box 44` | Union dues | Sum → T1 Line `21200` (row 39) | Plus optional non-T4 receipts if approved (see Scope Question #3). |
| `Box 52` | Pension adjustment | Sum → T1 Line `20600` | Informational only — **not** deducted and **not** included in `23300`. Affects 2026 RRSP room. |
| `Box 55` | Employee's PPIP premiums | T2204 line 4 (only if non-QC resident and **not** EI-exempt per Footnote 2) | Note: slips with Box 55 usually indicate Quebec employment with QPP (`17`/`17A`), which is out of scope in v1 (see Scope Question #4). |

### 5.2 Informational / already included in Box 14 (do not report separately)

| T4 Box | Description | Handling |
| --- | --- | --- |
| `Box 30` | Board and lodging | Already included in Box 14; do not report separately. |
| `Box 31` | Special work site | Do not report on return. |
| `Box 32` | Travel in a prescribed zone | Already included in Box 14; **checklist note:** may indicate Northern Residents deduction (`25500`) eligibility. |
| `Box 33` | Medical travel assistance | Do not report separately; **checklist note:** may indicate Northern Residents deduction (`25500`) eligibility. |
| `Box 34` | Personal use of employer's automobile | Already included in Box 14. |
| `Box 36` | Interest-free and low-interest loans | Already included in Box 14. |
| `Box 38` | Security options benefits | Already included in Box 14. |
| `Box 40` | Other taxable allowances and benefits | Already included in Box 14. |
| `Box 45` | Employer-offered dental benefits | CDCP administrative code; do not report on return. |
| `Box 56` | PPIP insurable earnings | Informational (Quebec PPIP). |
| `Box 86` | Security options election | Already included in Box 14. |

### 5.3 Out-of-scope T4 boxes (must emit clear scope warning if present / non-zero)

| T4 Box | Description | Target Form / Line (Out of Scope) |
| --- | --- | --- |
| `17`, `17A` | QPP / QPP2 contributions | Requires Form RC381 (cannot use Schedule 8) |
| `39`, `41`, `91`, `92` | Security options deductions | T1 Line `24900` (Form T1212 if needed) |
| `42` | Employment commissions | T1 Line `10120` (may imply employment expenses on Line `22900`) |
| `43` | Canadian Armed Forces personnel & police deduction | T1 Line `24400` |
| `46` | Charitable donations | Schedule 9 / T1 Line `34900` |
| `66`, `67` | Eligible / non-eligible retiring allowances | T1 Line `13000` (possible RRSP transfer `24640`) |
| `69`, `71`, `88` | Indian Act (exempt income) | Form T90 |
| `74`, `75` | Past service RPP contributions (1989 or earlier) | Special T1 Line `20700` rules |
| `77` | Workers' compensation benefits repaid to employer | T1 Line `22900` |
| `78`–`83` | Fishers / agency / taxi / barber gross or net income | Form T2121 / Form T2125 (self-employment) |
| `85` | Employee-paid private health services plan premiums | Medical expenses T1 Lines `33099` / `33199` |
| `87` | Emergency services volunteer exempt amount | T1 Lines `10105` / `31220` / `31240` |

---

## 6. Ordered Line-by-Line Calculation Map

The stages below are listed in **exact calculation dependency order**.

---

### Stage 1 — Schedule 8 (`5000-S8 E (25)`): CPP & CPP2 Contributions and Overpayment

**Guard:** Non-Quebec resident on Dec 31, 2025, **no** QPP contributions (no T4 Box `17`/`17A`), and employment income only (no self-employment income, no Form CPT20 election).

**Source:** https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf

#### Part 2 — Number of months (`5000-S8` page 3)

| Line | Official Name | Formula / Rule | Rounding / Clamping | Source |
| --- | --- | --- | --- | --- |
| `A` | Number of months CPP applied in 2025 | Default `12`. Turned 18 in 2025 (a): `12 - birthMonth`. Turned 70 in 2025 with no CPT30 (f): `birthMonth`. 70+ all of 2025 (g): `0`. Conditions (b) CPP/QPP disability, (c/d/e) age 65–70 CPT30 election/revocation, (h) deceased → **unsupported; flag out of scope.** Under 18 all of 2025: not printed in `5000-S8` Part 2 (`RC4120` *Box 26*, employer/payroll guide, excludes earnings before and during the month the employee turns 18) — see **`DECISION NEEDED (Raj)`** in Section 8.2 #3. | Integer `0..12` | `5000-S8` p. 3; `RC4120` |
| `B` | Maximum pensionable earnings for 2025 | Lookup `A` (`1..12`) in printed table below (max `$71,300.00`); for `A = 0` (no 0-month row printed), see Section 8.2 #3 | Exact table value | `5000-S8` p. 3 |
| `C` | Maximum amount subject to second additional contributions | Lookup `A` (`1..12`) in printed table below (max `$9,900.00`); for `A = 0`, see Section 8.2 #3 | Exact table value | `5000-S8` p. 3 |
| `D` | Additional maximum pensionable earnings | Lookup `A` (`1..12`) in printed table below (max `$81,200.00`); for `A = 0`, see Section 8.2 #3 | Exact table value | `5000-S8` p. 3 |
| `E` | Maximum basic exemption for 2025 | Lookup `A` (`1..12`) in printed table below (max `$3,500.00`); for `A = 0`, see Section 8.2 #3 | Exact table value | `5000-S8` p. 3 |

**CRA 2025 Monthly Proration Table (`5000-S8` page 3 — printed rows `1`–`12` only):**

| Months (`A`) | Line `B` (YMPE) | Line `C` (Max CPP2 Earnings) | Line `D` (YAMPE) | Line `E` (Basic Exemption) |
| ---: | ---: | ---: | ---: | ---: |
| `1` | `$5,941.67` | `$825.00` | `$6,766.67` | `$291.67` |
| `2` | `$11,883.33` | `$1,650.00` | `$13,533.33` | `$583.33` |
| `3` | `$17,825.00` | `$2,475.00` | `$20,300.00` | `$875.00` |
| `4` | `$23,766.67` | `$3,300.00` | `$27,066.67` | `$1,166.67` |
| `5` | `$29,708.33` | `$4,125.00` | `$33,833.33` | `$1,458.33` |
| `6` | `$35,650.00` | `$4,950.00` | `$40,600.00` | `$1,750.00` |
| `7` | `$41,591.67` | `$5,775.00` | `$47,366.67` | `$2,041.67` |
| `8` | `$47,533.33` | `$6,600.00` | `$54,133.33` | `$2,333.33` |
| `9` | `$53,475.00` | `$7,425.00` | `$60,900.00` | `$2,625.00` |
| `10` | `$59,416.67` | `$8,250.00` | `$67,666.67` | `$2,916.67` |
| `11` | `$65,358.33` | `$9,075.00` | `$74,433.33` | `$3,208.33` |
| `12` | `$71,300.00` | `$9,900.00` | `$81,200.00` | `$3,500.00` |

> Note: If the taxpayer started receiving CPP retirement benefits in 2025, CRA may prorate the basic exemption (`5000-S8` p. 3 note). Flag for manual review if applicable.

#### Part 3 — Contributions and overpayment on employment income (`5000-S8` page 4)

| Line (Field) | Official Name | Formula | Inputs | Rounding / Clamping |
| --- | --- | --- | --- | --- |
| `1` (`50339`) | Total CPP pensionable earnings | `sum(min(slip.box26 ?? slip.box14, $81,200.00))` *(printed `5000-S8` p. 4 rule; warn/flag if `Box 28` CPP-exempt is ticked while `Box 26` is blank — see Section 8.2 #4)* | T4 Boxes `26`, `14`, `28` | Cap `$81,200.00` **per slip** |
| `2` | Capped pensionable earnings | `min(Part2.D, Line 1)` | `Part2.D`, `Line 1` | Exact cents |
| `3` | Maximum pensionable earnings | `Part2.B` | `Part2.B` | Exact cents |
| `4` | Earnings subject to second additional contributions | `max(0, Line 2 - Line 3)` | `Line 2`, `Line 3` | Floor `$0.00` |
| `5` | Earnings up to YMPE | `max(0, Line 2 - Line 4)` | `Line 2`, `Line 4` | Floor `$0.00` |
| `6` | Basic exemption | `Part2.E` | `Part2.E` | Exact cents |
| `7` | Earnings subject to base and first additional contributions | `min($67,800.00, max(0, Line 5 - Line 6))` | `Line 5`, `Line 6` | Floor `$0.00`, cap `$67,800.00` |
| `8` (`50340`) | Total actual base and first additional contributions | `sum(T4 Box 16)` | T4 Box `16` | Exact cents |
| `9` | Actual base contributions on CPP pensionable earnings | `round_half_up(Line 8 × 83.1933%)` | `Line 8` | Round half-up to nearest cent |
| `10` | Actual first additional contributions on CPP pensionable earnings | `Line 8 - Line 9` | `Line 8`, `Line 9` | Exact subtraction (`9 + 10 === 8`) |
| `11` | Required base contributions | `min($3,356.10, round_half_up(Line 7 × 4.95%))` | `Line 7` | Round half-up, cap `$3,356.10` |
| `12` | Required first additional contributions | `min($678.00, round_half_up(Line 7 × 1%))` | `Line 7` | Round half-up, cap `$678.00` |
| `13` | Required base and first additional contributions | `Line 11 + Line 12` | `Line 11`, `Line 12` | Exact cents |
| `14` | Actual base contributions (carry) | `Line 9` | `Line 9` | Exact cents |
| `15` | Required base contributions (carry) | `Line 11` | `Line 11` | Exact cents |
| `16` | Base contribution difference | `Line 14 - Line 15` | `Line 14`, `Line 15` | **Signed** (can be negative) |
| `17` | Actual first additional contributions (carry) | `Line 10` | `Line 10` | Exact cents |
| `18` | Required first additional contributions (carry) | `Line 12` | `Line 12` | Exact cents |
| `19` | First additional contribution difference | `Line 17 - Line 18` | `Line 17`, `Line 18` | **Signed** (can be negative) |
| `20` | Combined base + first additional difference | `Line 16 + Line 19` | `Line 16`, `Line 19` | **Signed** (can be negative) |
| `21` (`50341`) | Total actual second additional contributions | `sum(T4 Box 16A)` | T4 Box `16A` | Exact cents |
| `22` | Required second additional contributions | `min($396.00, round_half_up(Line 4 × 4%))` | `Line 4` | Round half-up, cap `$396.00` |
| `23` | Second additional contribution difference | `Line 21 - Line 22` | `Line 21`, `Line 22` | **Signed** (can be negative) |
| `24` | Total CPP contribution difference | `Line 20 + Line 23` | `Line 20`, `Line 23` | **Signed** (can be negative) |

#### Part 3a — When `Line 24 > 0` (`5000-S8` page 5)

| Line | Official Name | Formula | Destination |
| --- | --- | --- | --- |
| `25` | Base CPP contributions through employment income | `Line 15` | T1 Line `30800` & SK428 Line `58240` (dollars and cents) |
| `26` | Required first additional contributions | `Line 18` | Feeds Line `28` |
| `27` | Required second additional contributions | `Line 22` | Feeds Line `28` |
| `28` | Deduction for CPP enhanced contributions on employment income | `Line 26 + Line 27` | T1 Line `22215` (max `$1,074.00` printed on `5000-R` p. 4 row 48, dollars and cents) |
| `29` | CPP overpayment | `Line 24` | T1 Line `44800` (dollars and cents) |

#### Part 3b — When `Line 24 <= 0` (`5000-S8` pages 5–6)

> If `Line 24 < 0`, warn that an optional Form CPT20 election to pay additional CPP contributions is out of scope, and proceed with Part 3b. `CPP overpayment (44800) = $0.00`.

| Line | Official Name / Step | Formula | Destination / Notes |
| --- | --- | --- | --- |
| `30` | Base CPP starting amount | If `Line 16 >= 0`: `Line 15` (skip to `36 = 30`, then `37`). Else: `Line 14`. | — |
| `31` | Base shortfall | If `Line 16 < 0`: `abs(Line 16)`. Else: `0`. | — |
| `32` | Reallocated from first additional excess | If `Line 16 < 0 && Line 19 > 0`: `min(Line 19, Line 31)`. Else: `0`. | — |
| `33` | Remaining base shortfall | `Line 31 - Line 32` | — |
| `34` | Base after first additional reallocation | `Line 30 + Line 32` | — |
| `35` | Reallocated from second additional excess | If `Line 23 > 0 && Line 33 > 0`: `min(Line 23, Line 33)`. Else: `0`. | — |
| `36` | Base CPP contributions through employment income | If `Line 16 >= 0`: `Line 30`. Else: `Line 34 + Line 35`. | T1 Line `30800` & SK428 Line `58240` (dollars and cents) |
| `37` | First additional starting amount | If `Line 19 >= 0`: `Line 18` (skip to `43 = 37`, then `44`). Else: `Line 17`. | — |
| `38` | First additional shortfall | If `Line 19 < 0`: `abs(Line 19)`. Else: `0`. | — |
| `39` | Reallocated from base excess | If `Line 19 < 0 && Line 16 > 0`: `min(Line 16, Line 38)`. Else: `0`. | — |
| `40` | Remaining first additional shortfall | `Line 38 - Line 39` | — |
| `41` | First additional after base reallocation | `Line 37 + Line 39` | — |
| `42` | Reallocated from remaining second additional excess | If `Line 23 > 0 && Line 40 > 0`: `min(Line 40, max(0, Line 23 - Line 35))`. Else: `0`. | — |
| `43` | First additional final amount | If `Line 19 >= 0`: `Line 37`. Else: `Line 41 + Line 42`. | Feeds Line `48` |
| `44` | Second additional starting amount | If `Line 23 >= 0`: `Line 22` (skip to `47 = 44`, then `48`). Else: `Line 21`. | — |
| `45` | Second additional shortfall | If `Line 23 < 0`: `abs(Line 23)`. Else: `0`. | — |
| `46` | Reallocated from base + first additional excess | If `Line 23 < 0 && Line 20 > 0`: `min(Line 20, Line 45)`. Else: `0`. | — |
| `47` | Second additional final amount | If `Line 23 >= 0`: `Line 44`. Else: `Line 44 + Line 46`. | Feeds Line `48` |
| `48` | Deduction for CPP enhanced contributions on employment income | `Line 43 + Line 47` | T1 Line `22215` (max `$1,074.00` printed on `5000-R` p. 4 row 48, dollars and cents) |

---

### Stage 2 — Form T2204 (`T2204 E (25)`): EI Overpayment & Credit

**Guard:** Non-Quebec resident on Dec 31, 2025; employment income only (Schedule 13 = `$0.00`).

**Source:** https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf

| Line | Official Name | Formula | Inputs | Rounding / Clamping |
| --- | --- | --- | --- | --- |
| `1` | Total EI insurable earnings | Let `rawEI = sum(slip.box24 ?? slip.box14)` *(printed `T2204` p. 1 rule; warn/flag if `Box 28` EI-exempt is ticked while `Box 24` is blank — see Section 8.2 #4)*. Per Footnote (1): if `rawEI < $2,000.00` (and no self-employment EI), enter **`$0.00`**; else `rawEI`. | T4 Boxes `24`, `14`, `28` | Cliff to `$0.00` if `< $2,000.00` |
| `2` | Self-employment EI-eligible earnings | `$0.00` (out of scope) | — | Fixed `$0.00` |
| `3` | Total insurable earnings (capped) | `min($65,700.00, Line 1 + Line 2)` | `Line 1`, `Line 2` | Cap `$65,700.00` |
| `4` | Total premiums deducted | `sum(T4 Box 18)` + eligible `Box 55` only if non-EI-exempt per Footnote (2) | T4 Boxes `18`, `55`, `28` | Exact cents |
| `5` | Total premiums payable (Schedule 13) | `$0.00` (out of scope) | — | Fixed `$0.00` |
| `6` | Total premiums | `Line 4 + Line 5` | `Line 4`, `Line 5` | Exact cents |
| `7` | Insurable earnings above `$2,000` | `max(0, Line 3 - $2,000.00)` | `Line 3` | Floor `$0.00` |
| `8` | Excess over `(Line 3 - $2,000)` | `max(0, Line 6 - Line 7)` | `Line 6`, `Line 7` | Floor `$0.00` |
| `9` | Total premiums deducted (carry) | `Line 4` | `Line 4` | Exact cents |
| `10` | Required premiums (non-Quebec) | `min($1,077.48, round_half_up(Line 1 × 1.64%))` | `Line 1` | Round half-up, cap `$1,077.48` |
| `11` | Required premiums (Quebec) | N/A (Quebec residents only) | — | — |
| `12` | Applicable required premiums | `Line 10` | `Line 10` | Exact cents |
| `13` | Excess over required premiums | `max(0, Line 9 - Line 12)` | `Line 9`, `Line 12` | Floor `$0.00` |
| `14` | Tentative overpayment | `max(Line 8, Line 13)` | `Line 8`, `Line 13` | Exact cents |
| `15` | Employment insurance overpayment | `min(Line 9, Line 14)`. **Enter on T1 Line `45000` only if strictly `> $1.00` (`> 100` cents); otherwise `45000 = $0.00`.** | `Line 9`, `Line 14` | Strict `> $1.00` threshold |
| `16` | Non-refundable tax credit for EI premiums through employment | `min(Line 7, Line 9, Line 12)` | `Line 7`, `Line 9`, `Line 12` | Enter on T1 Line `31200` and SK428 Line `58300` |

---

### Stage 3 — Schedule 7 (`5000-S7 E (25)`): RRSP Contributions and Deduction

**Source:** https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf

| Part / Line (Field) | Official Name | Formula | Inputs | Rounding / Clamping |
| --- | --- | --- | --- | --- |
| Part A `1` | Unused RRSP contributions from prior years | Taxpayer input (from latest notice of assessment or reassessment, or Form T1028 for 2025) | User input | Exact cents, `>= 0` (project input validation) |
| Part A `2` | Contributions March 4, 2025 – December 31, 2025 | Taxpayer input | User input | Exact cents, `>= 0` |
| Part A `3` | Contributions January 1, 2026 – March 2, 2026 | Taxpayer input | User input | Exact cents, `>= 0` |
| Part A `4` (`24500`) | Contributions for 2025 | `Line 2 + Line 3` | `Line 2`, `Line 3` | Exact cents |
| Part A `5` | Total contributions | `Line 1 + Line 4` | `Line 1`, `Line 4` | Exact cents |
| Part B `6` | Total contributions (carry) | `Line 5` | `Line 5` | Exact cents |
| Part B `7` (`24600`) | Designated HBP repayment | `$0.00` (out of scope in v1; see Scope Question #2) | — | Fixed `$0.00` |
| Part B `8` (`24620`) | Designated LLP repayment | `$0.00` (out of scope in v1; see Scope Question #2) | — | Fixed `$0.00` |
| Part B `9` | Total HBP and LLP repayments | `Line 7 + Line 8` | `Line 7`, `Line 8` | `$0.00` in v1 |
| Part B `10` | Contributions available to deduct | `Line 6 - Line 9` | `Line 6`, `Line 9` | Exact cents |
| Part C `11` | 2025 RRSP deduction limit | Taxpayer input (from latest notice of assessment or reassessment, or Form T1028 for 2025) | User input | Exact cents; **no `>= 0` restriction is printed on `5000-S7`** (if negative limit entered, flag out of scope / manual review rather than silently clamping) |
| Part C `12` | Employer PRPP contributions (`20810`) | `$0.00` (out of scope in v1; see Scope Question #2) | — | Fixed `$0.00` |
| Part C `13` | Effective RRSP deduction limit | Printed formula: `Line 11 - Line 12` *(form prints **no** "if negative, enter 0" floor; any floor at `$0.00` is a project choice, not printed on `5000-S7` — redundant in v1 when `Line 12 = $0.00` and `Line 11 >= 0`)* | `Line 11`, `Line 12` | No printed floor |
| Part C `14` | Contributions available to deduct (carry) | `Line 10` | `Line 10` | Exact cents |
| Part C `15` (`24640`) | Transfers | `$0.00` (out of scope in v1; see Scope Question #2) | — | Fixed `$0.00` |
| Part C `16` | Non-transfer contributions available | `Line 14 - Line 15` | `Line 14`, `Line 15` | Exact cents |
| Part C `17` | Maximum deductible contributions | `min(Line 13, Line 16)` | `Line 13`, `Line 16` | Exact cents |
| Part C `18` | RRSP contributions you are deducting for 2025 | User choice (`0 <= Line 18 <= Line 17`; defaults to `Line 17` if deducting maximum — see Scope Question #2) | User input / `Line 17` | Clamp/validate `0..Line 17` |
| Part C `19` | Transfers plus deduction claimed | `Line 15 + Line 18` | `Line 15`, `Line 18` | Exact cents |
| Part C `20` | RRSP deduction | `min(Line 10, Line 19)` → **T1 Line `20800`** | `Line 10`, `Line 19` | Exact cents |
| Part D `21` | Contributions available (carry) | `Line 10` | `Line 10` | Exact cents |
| Part D `22` | RRSP deduction claimed (carry) | `Line 20` | `Line 20` | Exact cents |
| Part D `23` | Unused contributions available to carry forward to 2026 | `Line 21 - Line 22` | `Line 21`, `Line 22` | Exact cents |

---

### Stage 4 — T1 Step 2: Total Income (`5000-R` page 3)

**Source:** https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf

| T1 Line (Row) | Official Name | Formula | Inputs | Rounding / Clamping |
| --- | --- | --- | --- | --- |
| `10100` (row `1`) | Employment income | `sum(T4 Box 14)` | T4 Box `14` | Exact cents |
| `10120` | Commissions included on line 10100 | Informational only; warn out of scope if T4 Box `42 > 0` | T4 Box `42` | Do not add to `10100` |
| row `21` | Add lines 1 to 20 | `Line 10100` (rows 2–20 are `$0.00` in v1) | `10100` | Exact cents |
| row `28` | Line 21 plus line 27 | `row 21` (self-employment row 27 is `$0.00` in v1) | row `21` | Exact cents |
| `15000` (row `33`) | Total income | `row 28` (row 32 / `14700` is `$0.00` in v1) | row `28` | Exact cents |

---

### Stage 5 — T1 Step 3: Net Income (`5000-R` page 4)

**Source:** https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf

| T1 Line (Row) | Official Name | Formula | Inputs | Rounding / Clamping |
| --- | --- | --- | --- | --- |
| row `34` | Total income (carry) | `Line 15000` | `15000` | Exact cents |
| `20600` | Pension adjustment | `sum(T4 Box 52)` — **informational only; NOT deducted** | T4 Box `52` | Do not include in `23300` |
| `20700` (row `35`) | Registered pension plan (RPP) deduction | `sum(T4 Box 20)` | T4 Box `20` | Exact cents |
| `20800` (row `36`) | RRSP deduction | `Schedule 7 Part C Line 20` | Stage 3 | Exact cents |
| `21200` (row `39`) | Annual union, professional, or like dues | `sum(T4 Box 44)` (+ optional receipts if approved in Scope Question #3) | T4 Box `44` | Exact cents |
| `22215` (row `48`) | Deduction for CPP or QPP enhanced contributions on employment income | `Schedule 8 Part 3a Line 28` or `Part 3b Line 48` | Stage 1 | Cap `$1,074.00` |
| `23300` (row `53`) | Add lines 35 to 52 | `20700 + 20800 + 21200 + 22215` (other rows are `$0.00` in v1) | `20700`, `20800`, `21200`, `22215` | Exact cents |
| `23400` (row `54`) | Net income before adjustments | `row 34 - row 53` | `15000`, `23300` | **Signed** (show negative in brackets) |
| `23500` (row `55`) | Social benefits repayment | `$0.00` (no EI/OAS/GIS benefits in v1) | — | Fixed `$0.00` |
| `23600` (row `56`) | Net income | `max(0, 23400 - 23500)`. If `23400 < 0`, warn about potential non-capital loss (Form T1A). | `23400`, `23500` | Floor `$0.00` |

---

### Stage 6 — T1 Step 4: Taxable Income (`5000-R` page 5)

**Source:** https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf

| T1 Line (Row) | Official Name | Formula | Inputs | Rounding / Clamping |
| --- | --- | --- | --- | --- |
| row `57` | Net income (carry) | `Line 23600` | `23600` | Exact cents |
| `25700` (row `68`) | Add lines 58 to 67 | `$0.00` in v1 | — | Fixed `$0.00` |
| `26000` (row `69`) | Taxable income | `max(0, row 57 - row 68)` = `Line 23600` | row `57`, row `68` | Floor `$0.00` |

---

### Stage 7 — T1 Step 5 Part A: Federal Tax on Taxable Income (`5000-R` page 5)

**Source:** https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf

Use `Line 26000` (row `70`) to select the column:

| Bracket (`Line 26000`) | Row `71` Base Threshold | Row `73` Rate | Row `75` Printed Constant | Formula (Row `76`) |
| --- | ---: | ---: | ---: | --- |
| `$57,375.00` or less | `$0.00` | **`14.5%` (NEW 2025)** | `$0.00` | `round_half_up((26000 - $0.00) × 14.5%) + $0.00` |
| More than `$57,375.00` to `$114,750.00` | `$57,375.00` | `20.5%` | `$8,319.38` | `round_half_up((26000 - $57,375.00) × 20.5%) + $8,319.38` |
| More than `$114,750.00` to `$177,882.00` | `$114,750.00` | `26%` | `$20,081.25` | `round_half_up((26000 - $114,750.00) × 26%) + $20,081.25` |
| More than `$177,882.00` to `$253,414.00` | `$177,882.00` | `29%` | `$36,495.57` | `round_half_up((26000 - $177,882.00) × 29%) + $36,495.57` |
| More than `$253,414.00` | `$253,414.00` | `33%` | `$58,399.85` | `round_half_up((26000 - $253,414.00) × 33%) + $58,399.85` |

- `row 72`: `max(0, 26000 - row 71)`
- `row 74`: `round_half_up(row 72 × row 73)`
- `row 76` (Federal tax on taxable income): `row 74 + row 75`

---

### Stage 8 — Federal Worksheet (`5000-D1 E (25)`): Line `30000` (BPA) & Line `34990` (Top-Up Tax Credit)

**Source:** https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf

#### Line `30000` — Basic personal amount (`5000-D1` page 3)

- If `Line 23600 <= $177,882.00`: enter **`$16,129.00`**.
- If `Line 23600 >= $253,414.00`: enter **`$14,538.00`**.
- Otherwise, complete lines 1–11:

| Worksheet Line | Formula | Rounding / Clamping |
| --- | --- | --- |
| `1` | Base amount = `$14,538.00` | Exact cents |
| `2` | Supplement amount = `$1,591.00` | Exact cents |
| `3` | `Line 23600` | Exact cents |
| `4` | Income threshold = `$177,882.00` | Exact cents |
| `5` | `Line 3 - Line 4` | Exact cents |
| `6` | Phase-out span = `$75,532.00` | Exact cents |
| `7` | `Line 5 ÷ Line 6` | **Proposed project rule (`DECISION NEEDED (Raj)` — Section 8.2 #2):** keep full precision (do not round to 2 decimals); `5000-D1` prints no precision rule |
| `8` | `$1,591.00` | Exact cents |
| `9` | `round_half_up(Line 7 × Line 8)` | Round half-up to nearest cent (pending Section 8.2 #1) |
| `10` | `max(0, Line 2 - Line 9)` | Floor `$0.00` |
| `11` | `min($16,129.00, Line 1 + Line 10)` → **T1 Line `30000`** | Cap `$16,129.00` |

#### Line `34990` — Top-up tax credit (`5000-D1` page 7) — **NEW FOR 2025**

> Calculated **after** T1 Line `33800` in Stage 9. **Derived (not printed by CRA):** evaluates to `$0.00` under Version 1 inputs because derived max `33800 = $3,194.87 < $8,319.38` and Schedule 9 is `$0.00`.

| Worksheet Line | Formula | Rounding / Clamping |
| --- | --- | --- |
| `1` | `T1 Line 33800` | Exact cents |
| `2` | `Schedule 9 Line 22` (`$0.00` in v1) | Exact cents |
| `3` | `Line 1 + Line 2` | Exact cents |
| `4` | `$8,319.38` | Exact cents |
| `5` | `max(0, Line 3 - Line 4)` | Floor `$0.00` |
| `6` | `3.45%` | Exact rate |
| `7` | `round_half_up(Line 5 × 3.45%)` → **T1 Line `34990`** | Round half-up to nearest cent |

---

### Stage 9 — T1 Step 5 Part B: Federal Non-Refundable Tax Credits (`5000-R` pages 5–6)

**Source:** https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf

| T1 Line (Row) | Official Name | Formula | Inputs | Rounding / Clamping |
| --- | --- | --- | --- | --- |
| `30000` (row `77`) | Basic personal amount | From Stage 8 (`5000-D1` p. 3) | `23600` | `$14,538.00` to `$16,129.00` |
| row `84` / `85` | Add lines 77 to 83 | `Line 30000` (rows 78–83 are `$0.00` in v1; see Scope Question #1 on Age amount `30100`) | `30000` | Exact cents |
| `30800` (row `86`) | Base CPP contributions through employment income | `Schedule 8 Part 3a Line 25` or `Part 3b Line 36` | Stage 1 | Cap `$3,356.10` |
| `31200` (row `88`) | Employment insurance premiums through employment | `Form T2204 Line 16` | Stage 2 | Cap `$1,077.48` |
| `31260` (row `92`) | Canada employment amount | `min($1,471.00, Line 10100 + Line 10400)` (`10400 = $0.00` in v1) | `10100` | Cap `$1,471.00` |
| row `96` | Add lines 86 to 95 | `30800 + 31200 + 31260` | `30800`, `31200`, `31260` | Exact cents |
| row `98` / `101` / `106` | Subtotals | `row 85 + row 96` (other lines `$0.00` in v1) | row `85`, row `96` | Exact cents |
| `33500` (row `113`) | `Add lines 106 and 112` *(editorial label: Total base credit amount — not printed on form)* | `30000 + 30800 + 31200 + 31260` | row `106` | Exact cents |
| row `114` | Federal non-refundable tax credit rate | **`14.5%` (NEW 2025)** | Data constant | Exact rate |
| `33800` (row `115`) | `Line 113 multiplied by the percentage from line 114` *(editorial label: Federal non-refundable credit amount — not printed on form)* | `round_half_up(33500 × 14.5%)` | `33500`, row `114` | Round half-up to nearest cent (pending Section 8.2 #1) |
| `34900` (row `116`) | Donations and gifts | `$0.00` (out of scope in v1) | — | Fixed `$0.00` |
| `34990` (row `117`) | Top-up tax credit (**NEW 2025**) | From Stage 8 (`5000-D1` p. 7; `$0.00` in v1) | `33800` | Round half-up to nearest cent |
| `35000` (row `118`) | Total federal non-refundable tax credits | `33800 + 34900 + 34990` | `33800`, `34900`, `34990` | Exact cents |

---

### Stage 10 — T1 Step 5 Part C: Net Federal Tax (`5000-R` page 7)

**Source:** https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf

| T1 Line (Row) | Official Name | Formula | Inputs | Rounding / Clamping |
| --- | --- | --- | --- | --- |
| row `119` | Federal tax on taxable income (carry) | `row 76` | Stage 7 | Exact cents |
| `40400` (row `121`) | Line 119 plus line 120 | `row 119 + 40424` (`40424 = $0.00` in v1) | row `119` | Exact cents |
| row `122` / `125` | Total non-refundable credits (carry) | `Line 35000` (`40425`, `40427 = $0.00` in v1) | `35000` | Exact cents |
| `42900` (row `126`) | Basic federal tax | `max(0, 40400 - row 125)` | `40400`, row `125` | Floor `$0.00` |
| `40600` (row `134`) | Federal tax | `max(0, 42900)` (excluded input rows `127`, `129`, `131`, `133` are `$0.00` in v1; subtotal/carry rows `128`, `130`, `132` carry basic federal tax forward) | `42900` | Floor `$0.00` |
| `41700` (row `139`) | Line 134 minus line 138 | `max(0, 40600 - 41600)` (`41600 = $0.00` in v1) | `40600` | Floor `$0.00` |
| `42000` (row `142`) | Net federal tax | `41700 + 41500 + 41800` (`41500`, `41800 = $0.00` in v1) | `41700` | Exact cents |

---

### Stage 11 — Form SK428 (`5008-C E (25)`): Saskatchewan Tax

**Source:** https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf

#### Part A — Saskatchewan tax on taxable income (`5008-C` page 1)

Use `Line 26000` (lines `1` and `2`) to select the column:

| Bracket (`Line 26000`) | Line `3` Base Threshold | Line `5` Rate | Line `7` Printed Constant | Formula (Line `8`) |
| --- | ---: | ---: | ---: | --- |
| `$53,463.00` or less | `$0.00` | `10.5%` | `$0.00` | `round_half_up((26000 - $0.00) × 10.5%) + $0.00` |
| More than `$53,463.00` to `$152,750.00` | `$53,463.00` | `12.5%` | `$5,613.62` | `round_half_up((26000 - $53,463.00) × 12.5%) + $5,613.62` |
| More than `$152,750.00` | `$152,750.00` | `14.5%` | `$18,024.49` | `round_half_up((26000 - $152,750.00) × 14.5%) + $18,024.49` |

#### Part B — Saskatchewan non-refundable tax credits (`5008-C` pages 1–2)

| Line (Field) | Official Name | Formula | Inputs | Rounding / Clamping |
| --- | --- | --- | --- | --- |
| `9` (`58040`) | Basic personal amount | `$19,491.00` (not income-tested) | Data constant | Exact cents |
| `20` / `21` | Subtotal | `58040` (see Scope Question #1 on SK Age `58080` and Senior supplementary `58220`) | `58040` | Exact cents |
| `22` (`58240`) | CPP contributions through employment | `T1 Line 30800` | Stage 1 / Stage 9 | Exact cents |
| `24` (`58300`) | Employment insurance premiums through employment | `T1 Line 31200` | Stage 2 / Stage 9 | Exact cents |
| `31` | Add lines 22 to 30 | `58240 + 58300` | `58240`, `58300` | Exact cents |
| `32` / `35` / `38` / `42` | Subtotals | `line 21 + line 31` | `21`, `31` | Exact cents |
| `51` (`58800`) | `Add lines 42 and 50` *(editorial label: Total SK base credit amount — not printed on form)* | `58040 + 58240 + 58300` | `42` | Exact cents |
| `52` | Saskatchewan non-refundable tax credit rate | `10.5%` | Data constant | Exact rate |
| `53` (`58840`) | `Line 51 multiplied by the percentage from line 52` *(editorial label: SK non-refundable credit amount — not printed on form)* | `round_half_up(58800 × 10.5%)` | `58800`, `52` | Round half-up to nearest cent (pending Section 8.2 #1) |
| `56` (`58969`) | Donations and gifts | `$0.00` (out of scope in v1) | — | Fixed `$0.00` |
| `57` (`61500`) | Saskatchewan non-refundable tax credits | `58840 + 58969` | `58840`, `58969` | Exact cents |

#### Part C — Saskatchewan tax (`5008-C` page 3)

| Line | Official Name | Formula | Inputs | Rounding / Clamping |
| --- | --- | --- | --- | --- |
| `58` / `60` / `62` | SK tax on taxable income (carry) | `SK428 Line 8` (`61499`, `61510 = $0.00` in v1) | Part A `8` | Exact cents |
| `63` / `66` | SK non-refundable credits (carry) | `SK428 Line 61500` (`61520`, `61540 = $0.00` in v1) | Part B `57` | Exact cents |
| `67` | Line 62 minus line 66 | `max(0, line 62 - line 66)` | `62`, `66` | Floor `$0.00` (credits cannot push tax below zero) |
| `82` | **Saskatchewan tax** | `line 67` (excluded input lines `68`, `70`, `72`–`73`, `75`–`77`, `79`, `81` are `$0.00` in v1; subtotal/carry lines `69`, `71`, `74`, `78`, `80` carry tax forward) → **T1 Line `42800`** | `67` | Floor `$0.00` |

---

### Stage 12 — T1 Step 6: Refund or Balance Owing (`5000-R` pages 7–8)

**Source:** https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf

| T1 Line (Row) | Official Name | Formula | Inputs | Rounding / Clamping |
| --- | --- | --- | --- | --- |
| row `143` | Net federal tax (carry) | `Line 42000` | Stage 10 | Exact cents |
| `42800` (row `147`) | Provincial or territorial tax | `SK428 Line 82` | Stage 11 | Exact cents |
| `43500` (row `148` / `149`) | Total payable | `42000 + 42800` (`42100`, `42120`, `42200 = $0.00` in v1) | `42000`, `42800` | Exact cents |
| `43700` (row `150`) | Total income tax deducted | `sum(T4 Box 22)` | T4 Box `22` | Exact cents |
| `44800` (row `152`) | CPP or QPP overpayment | `Schedule 8 Part 3a Line 29` (or `$0.00` when Part 3b applies) | Stage 1 | Exact cents |
| `45000` (row `153`) | Employment insurance (EI) overpayment | `Form T2204 Line 15` if strictly `> $1.00`, else `$0.00` | Stage 2 | Exact cents |
| `48200` (row `166`) | Total credits | `43700 + 44800 + 45000` (rows `151`, `154`–`165` are `$0.00` in v1) | `43700`, `44800`, `45000` | Exact cents |
| row `167` | Refund or balance owing | `43500 - 48200` | `43500`, `48200` | **Signed** |
| `48400` | **Refund** | If `row 167 < 0`: `abs(row 167)`. Else: `$0.00`. | row `167` | Non-negative cents |
| `48500` | **Balance owing** | If `row 167 > 0`: `row 167`. Else: `$0.00`. | row `167` | Non-negative cents |

> **Payment due date:** BrightTax reports the exact cent figure on lines `48400` and `48500` as calculated from `5000-R`. Balance owing is due **April 30, 2026** (`5000-R` p. 8).

---

## 7. Out-of-Scope Credits, Deductions & Benefits for a Single SK T4 Earner

Issues #5 (input scope checks) and #10 (checklist) should surface clear warnings whenever any of the following may apply, so users are never misled by an estimate that omits them.

### 7.1 Federal

| Item | Line / Form | Trigger / When to Warn |
| --- | --- | --- |
| GST/HST credit | Automatic on filing | Calculated by CRA from return (not on `5000-R`). Remind low/modest-income earners to file by April 30, 2026. |
| Canada Workers Benefit (CWB) & ACWB | `45300` / `41500` / Schedule 6 | Lower-income working individual (see CRA eligibility rules for Schedule 6). |
| First Home Savings Account (FHSA) | `20805` / `12905` / `12906` / Schedule 15 | Opened or contributed to an FHSA in 2025. |
| Age amount | `30100` / `5000-D1` p. 4 | Born in 1960 or earlier (see Scope Question #1). |
| Federal tuition amount | `32300` / Schedule 11 | Paid eligible tuition in 2025 or carrying forward unused amounts. |
| Canada Training Credit (CTC) | `45350` / Schedule 11 | Eligible tuition and available Canada Training Credit limit (see latest CRA notice of assessment or reassessment and Schedule 11). |
| Student loan interest | `31900` | Paid interest on qualifying government student loans. |
| Medical expenses | `33099` / `33200` (and T4 Box `85`) | Paid qualifying medical expenses exceeding `min($2,834, 3% of line 23600)`. |
| Refundable medical expense supplement | `45200` / `5000-D1` p. 9 | Has `21500` or `33200`, net income `< $63,374`, eligible employment income `>= $4,390`. |
| Charitable donations | `34900` / Schedule 9 (and T4 Box `46`) | Made charitable donations (receipts or payroll deductions). |
| Disability amount (self) | `31600` / `5000-D1` p. 5 | Approved Form T2201 (DTC). |
| Disability supports deduction | `21500` / Form T929 | Paid disability supports needed to work. |
| Home buyers' amount | `31270` | Bought a qualifying first home in 2025. |
| Home accessibility expenses | `31285` / `5000-D1` p. 4 | Qualifying home accessibility renovation (see CRA eligibility rules for line `31285`). |
| Multigenerational home renovation tax credit | `45355` / Schedule 12 | Qualifying secondary unit renovation. |
| Moving expenses | `21900` / Form T1-M | Moved for a new job, business, or post-secondary study (see Form T1-M eligibility rules). |
| Other employment expenses | `22900` / Guide T4044 (T2200) | Work-from-home, travel, tools, or commission expenses (T4 Box `42`). |
| Employee & partner GST/HST rebate | `45700` / Form GST370 | Claimed qualifying expenses on `22900`. |
| Eligible educator school supply tax credit | `46800` / `46900` | Eligible teacher/educator bought teaching supplies (`25%` up to `$1,000`). |
| Volunteer firefighters' / Search & rescue amount | `31220` / `31240` (T4 Box `87`) | Eligible volunteer firefighter or search and rescue volunteer (see CRA eligibility rules for lines `31220` / `31240`). |
| Northern residents deductions | `25500` / Form T2222 (T4 Boxes `32`/`33`) | Lived in a prescribed northern or intermediate zone (northern SK). |
| Federal political contributions | `40900` / `41000` / `5000-D1` p. 8 | Contributed to a registered federal political party/candidate. |
| Labour-sponsored funds tax credit | `41300` / `41400` | Purchased eligible labour-sponsored shares. |
| Canadian Armed Forces / police deduction | `24400` (T4 Box `43`) | Non-zero T4 Box `43`. |
| Security options deductions | `24900` (T4 Boxes `39`/`41`/`91`/`92`) | Non-zero T4 Boxes `39`, `41`, `91`, or `92`. |
| Non-capital losses (prior / current year) | `25200` / Form T1A | Carryforward losses, or `line 23400 < 0`. |
| Specified foreign property `> $100,000` | `26600` / Form T1135 | Held specified foreign property costing over CAN`$100,000` in 2025. |
| Indian Act exempt income | Page 2 box / Form T90 (Boxes `69`/`71`/`88`) | Any exempt income under the Indian Act. |
| QPP / Interprovincial CPP-QPP | Form RC381 (T4 Boxes `17`/`17A`) | Any T4 slip with QPP/QPP2 contributions or Quebec employment. |
| Part-year Canadian residency | Newcomer / emigrant proration | Became or ceased to be a Canadian resident during 2025. |

### 7.2 Saskatchewan

| Item | Line / Form | Trigger / When to Warn |
| --- | --- | --- |
| Saskatchewan low-income tax credit | Automatic with GST/HST credit | Paid quarterly with federal GST/HST credit (`5008-PC`). |
| SK Age amount | `58080` / Worksheet SK428 | Born in 1960 or earlier (see Scope Question #1). |
| SK Senior supplementary amount | `58220` (`$2,028`, not income-tested) | Born in 1960 or earlier and SK resident at year end (see Scope Question #1). |
| SK Graduate Retention Program | `63640` / Form RC360 | Graduated from eligible program (`$24,000` max lifetime for grads on/after Oct 1, 2024; `$20,000` before). |
| **NEW 2025** SK Home Renovation Tax Credit | `58340` / Schedule SK(S12) | Homeowner incurred qualifying SK principal-residence renovation expenses Oct 1, 2024 – Dec 31, 2025. |
| **NEW 2025** SK Fertility Treatment Tax Credit | `SK479` line `61268` | Qualifying fertility/surrogacy expenses paid in SK (50% up to `$20,000`, max `$10,000`). |
| SK First-time home buyers' amount | `58357` (max `$15,000`) | Bought qualifying first home in SK (and did not use GRP First Home Plan loan). |
| SK unused tuition & education carryforward | `58560` / Schedule SK(S11) | Has unused SK tuition carryforward from prior years. |
| SK volunteer firefighters / SAR / EMFR | `58315` / `58316` / `58317` | `$3,000` **claim amount** (feeds the `10.5%` non-refundable credit calculation — a derived maximum `$315.00` tax reduction before tax limitation, not a `$3,000` tax reduction) for `200+` eligible volunteer hours in SK (`5008-PC`). |
| SK political contributions | `63554` / Worksheet SK428 | Contributed to a registered SK party/candidate (receipts `>= $25`). |
| SK labour-sponsored venture capital credit | `63557` / T2C Slip (Sask.) | Eligible investment in registered labour-sponsored VCC (max `$875`). |
| SK mineral exploration tax credit | Form T1279 (T101/T5013) | Purchased qualifying SK flow-through mining shares (`30%`). |

---

## 8. Open Scope Questions & Calculation Decisions for Raj (`needs-raj`)

### 8.1 Existing Version 1 Scope Questions

1. **Age 65+ credits (`30100`, `58080`, `58220`) vs Issue #6 turning-70 test:** Issue #6 requires testing taxpayers who turn 70 in 2025 for Schedule 8 CPP proration, while `PLAN.md` v1 scope omits the federal Age amount (`30100`), SK Age amount (`58080`), and SK Senior supplementary amount (`58220` = `$2,028`, not income-tested). Should Version 1 keep those 3 lines out of scope (showing a clear warning for taxpayers born in 1960 or earlier), or add them to Version 1?
2. **Schedule 7 (RRSP) boundaries:** Please confirm that HBP/LLP repayments (`24600`/`24620`), RRSP transfers (`24640`), and employer PRPP contributions (`20810`) are out of scope in Version 1 (warn if present). Also confirm whether Version 1 should support a user-chosen partial deduction (`Line 18 <= Line 17`) with unused carryforward (`Part D Line 23`), or always deduct the maximum available up to the deduction limit.
3. **Line `21200` (Union, professional, or like dues):** Confirm whether Version 1 should accept optional non-T4 receipts in addition to T4 Box `44`, or T4 Box `44` only.
4. **Quebec employment on a T4 slip (`Box 10 = QC`, `Box 17/17A` QPP, `Box 55` PPIP):** Confirm that any T4 slip with QPP (`17`/`17A`) or Quebec employment triggers an out-of-scope flag in Version 1 (Schedule 8 explicitly prohibits QPP and requires Form RC381).

### 8.2 `DECISION NEEDED (Raj)` — Calculation Rules Where Opened CRA T1 Sources Are Silent

1. **`DECISION NEEDED (Raj)` — Rounding percentage results to the nearest cent (Audit #327):**
   - **What CRA does say (and sources opened):** Opened `5000-R`, `5000-D1`, `5000-S7`, `5000-S8`, `5008-C`, `T2204`, `5000-G`, `5008-PC`, `Line 30800`, `Line 44800`, `RC4120`, `ITAM Ch. 11`, and `RC4022`. `5000-S8` and `Line 30800` require entering CPP results "in dollars and cents," and CRA's own printed half-cent bracket constants match half-up rounding (`$57,375.00 × 14.5% = $8,319.375` → printed `$8,319.38` on `5000-R` row 75; `$53,463.00 × 10.5% = $5,613.615` → printed `$5,613.62` on `5008-C` line 7). `RC4022` (*Rounding off fractional amounts*, **GST/HST guide — not T1 return**) explicitly specifies half-up (`< 0.5` cent rounds down; `>= 0.5` cent rounds up). **However, CRA's opened 2025 T1 forms and guides are silent on a universal cent-rounding rule for T1 percentage multiplications.**
   - **Options:**
     - **(A) Round half-up to nearest cent** (`0.5` cent rounds away from zero / up for positive amounts).
     - **(B) Round half-to-even (banker's rounding)** to nearest cent.
     - **(C) Truncate (round down)** fractional cents.
   - **Effect (invented example):** For `Line 26000 = $50,001.00`, `$50,001.00 × 14.5% = $7,250.145`. Option (A) gives `$7,250.15`; Options (B) and (C) give `$7,250.14` (`$0.01` difference). At the federal bracket boundary `$57,375.00 × 14.5% = $8,319.375`, Option (A) gives `$8,319.38` (matching `5000-R` row 75), whereas Option (C) gives `$8,319.37` (`$0.01` off CRA's printed constant).
   - **Recommendation:** **Option (A) — half-up to nearest cent.** Closest to CRA's own printed half-cent bracket constants (`$8,319.38`, `$5,613.62`) and consistent with `RC4022`.

2. **`DECISION NEEDED (Raj)` — Intermediate precision on `5000-D1` Line `30000` ratio, line 7 (Audit #328):**
   - **What CRA does say (and sources opened):** `5000-D1` p. 3 prints line 7 (`Line 5 ÷ Line 6`, i.e., `(Line 23600 - $177,882.00) ÷ $75,532.00`) and line 9 (`Line 7 × $1,591.00`), with **no printed decimal-precision or rounding instruction** on line 7 or line 9. No other opened 2025 T1 source specifies a line 7 precision rule.
   - **Options:**
     - **(A) Keep full exact precision on line 7** (unrounded rational `line5 / 75532`), rounding once at line 9 to the nearest cent (half-up).
     - **(B) Round line 7 to 4 decimal places** before multiplying by `$1,591.00`.
     - **(C) Round line 7 to 2 decimal places** before multiplying by `$1,591.00`.
   - **Effect (invented example):** For `Line 23600 = $200,000.00`, `Line 5 = $22,118.00`, exact ratio `= 0.2928295292...`.
     - Option (A): Line 9 = `$465.89`, BPA = `$15,663.11`.
     - Option (B) (`0.2928`): Line 9 = `$465.84`, BPA = `$15,663.16` (`$0.05` higher BPA; `$0.01` lower federal tax at `14.5%`).
     - Option (C) (`0.29`): Line 9 = `$461.39`, BPA = `$15,667.61` (`$4.50` higher BPA; `$0.65` lower federal tax at `14.5%`).
   - **Recommendation:** **Option (A) — keep full precision on line 7**, rounding once at line 9 half-up. It matches the exact mathematical formula without introducing arbitrary intermediate rounding error.

3. **`DECISION NEEDED (Raj)` — CPP months when under 18 all year, and the unprinted 0-month row (Audit #93 & #329):**
   - **What CRA does say (and sources opened):** `RC4120` (*Box 26 – CPP/QPP pensionable earnings → CPP*, **employer/payroll guide — not T1 return**) states employers must not report remuneration paid *"before and during the month the employee turned 18"* or *"after the month the employee turned 70"* in Box 26. On `5000-S8` p. 3 (Part 2), condition `(a)` covers turning 18 during 2025 (`12 - birthMonth`), condition `(f)` covers turning 70 during 2025 (`birthMonth`), and condition `(g)` covers being 70+ for all of 2025 (`enter "0"` on line A). **However, `5000-S8` p. 3 does not print an under-18-all-year condition in Part 2 and does not print a `0`-month row in the monthly proration table** (only rows `1`–`12` are printed). `Line 30800` and `Line 44800` guides (`2026-01-20`) are also silent on a 0-month table row.
   - **Options:**
     - **(A) Derive `B = C = D = E = $0.00` whenever `A = 0`** (covering printed condition `(g)` for 70+ all year) **and flag under-18-all-year taxpayers with non-zero Box 16/16A as out of scope / manual review** (preferring a scope warning over inventing an unprinted Part 2 bullet).
     - **(B) Apply `A = 0` and derived `B = C = D = E = $0.00` to both 70+ all year AND under-18 all year**, refunding 100% of any erroneously withheld Box 16/16A on Line `44800`.
     - **(C) Flag all `A = 0` cases (both under-18 all year and 70+ all year) as out of scope** with a warning whenever Box 16/16A > `$0.00`.
   - **Effect (invented example):** A 17-year-old all year (or 71-year-old all year) with `Box 14 = $10,000.00`, `Box 26 = $10,000.00`, and erroneously withheld `Box 16 = $386.75`: with `B = C = D = E = $0.00`, required CPP is `$0.00` and `Line 44800` refunds **`$386.75`**; if `A = 12` were mistakenly used, required CPP would be `$386.75` and `Line 44800` would be `$0.00` (a **`$386.75`** error).
   - **Recommendation:** **Option (A)** (or **(B)** if Raj wants under-18-all-year refunds handled automatically) — specifically: for printed condition `(g)` (`A = 0`), `B = C = D = E = $0.00` is the only arithmetic extension consistent with `5000-S8` p. 3's instruction to enter `"0"`, and flagging under-18-all-year with Box 16/16A > `$0.00` avoids inventing an unprinted Schedule 8 rule.

4. **`DECISION NEEDED (Raj)` — Blank Box 26 or Box 24 when Box 28 marks CPP or EI exempt (Audit #330 & #331):**
   - **What CRA does say (and sources opened):** `5000-S8` p. 4 line 1 literally instructs: if Box 26 is blank, use Box 14 (no Box 28 exception printed). `T2204` p. 1 line 1 literally instructs: if Box 24 is blank, use Box 14 (no Box 28 exception printed; Footnote 2 only excludes Box 55 PPIP when EI-exempt). `RC4120` (*Boxes 24 and 26*, **employer/payroll guide — not T1 return**) explicitly confirms both: employers must enter `"0"` (never leave blank) when there are no pensionable/insurable earnings, and *"where this is the case [blank], the amount in box 14 will be used for calculation of any CPP or EI deficiencies or overpayment."*
   - **Options:**
     - **(A) Follow the printed form instructions verbatim (`blank → Box 14`) AND emit a clear warning / out-of-scope check** whenever `Box 28` exempt is ticked while `Box 26` or `Box 24` is blank, prompting the user to verify the slip or enter `0`.
     - **(B) Block / flag as out of scope** until the user explicitly enters `0` or an earnings amount in Box 26/24 when Box 28 is ticked.
     - **(C) Silently override blank Box 26/24 to `$0.00` when Box 28 is ticked** (not printed on `5000-S8` or `T2204`, and contradicts `RC4120`'s stated blank-box processing rule).
   - **Effect (invented example):** An EI-exempt T4 slip (`Box 28` EI ticked) with `Box 14 = $20,000.00`, `Box 24` left blank, and erroneous `Box 18 = $328.00`: Option (A) (`blank → Box 14`) computes T2204 Line 10 required EI = `$328.00` → **`$0.00` overpayment** (and emits a warning); Option (C) (`0`) computes required EI = `$0.00` → **`$328.00` overpayment** (a **`$328.00`** difference).
   - **Recommendation:** **Option (A)** (or **(B)**) — follow the printed CRA form instruction verbatim without adding an unprinted exception, and surface a clear warning so the user enters `0` if their employer left the box blank in error.

---

## 9. Notes for Opus (Suggested `PLAN.md` Updates — Not Edited Here)

Per `PLAN.md`, only Opus edits `PLAN.md` with Raj's approval. Suggested updates to consider:
- Record the confirmed 2025 direct PDF URLs (`5000-R`, `5000-D1`, `5000-S7`, `5000-S8`, `5008-C`, `T2204`) alongside the package landing pages.
- Note the 2025 federal changes (`14.5%` lowest rate, `NEW` Line `34990` Top-up tax credit, removal of Schedule 14 / Canada Carbon Rebate) and SK 2025 additions (Home Renovation Tax Credit, Fertility Treatment Tax Credit, higher GRP max).
- Raj also noted a longer-term goal of pairing the deterministic T1 engine with an AI assistant layer. Consider noting where that agent layer fits in Step 3 / Step 5 while preserving the core `AGENTS.md` rule that **all tax math remains plain, deterministic code**.

---

## 10. Audit Change Log (Issue #14)

Every mismatched, unverified, and derived item from the independent CRA audit (Issue #3 comment `7973080554`, checked `2026-12-22`):

| Audit Item # | What Changed | Disposition / Source |
| --- | --- | --- |
| `93` | Removed unprinted `0`-month row from the CRA monthly table in Stage 1; moved `A = 0` handling to Section 8.2 #3. | decision needed (`5000-S8` p. 3 prints rows `1`–`12` only) |
| `178` | Corrected Schedule 7 line 1 input source to latest notice of assessment or reassessment, or Form T1028 for 2025. | `5000-S7` p. 2 |
| `188` | Corrected Schedule 7 line 11 input source to latest notice of assessment or reassessment, or Form T1028 for 2025; noted no `>= 0` restriction is printed on form (flag negative limit as out of scope). | `5000-S7` p. 3 |
| `190` | Changed Schedule 7 line 13 to printed formula `Line 11 - Line 12`; marked any floor at zero as ours, not printed. | `5000-S7` p. 3 |
| `323` | Corrected T1 Stage 10 row `134` (`40600`) subtotal note: excluded input rows `127`, `129`, `131`, `133` are `$0.00`; rows `128`, `130`, `132` carry basic federal tax forward. | `5000-R` p. 7 |
| `324` | Corrected SK428 Stage 11 line `82` subtotal note: excluded input lines `68`, `70`, `72`–`73`, `75`–`77`, `79`, `81` are `$0.00`; lines `69`, `71`, `74`, `78`, `80` carry tax forward. | `5008-C` p. 3 |
| `325` | Corrected SK volunteer description (`58315`/`58316`/`58317`) to `$3,000` claim amount (feeding `10.5%` credit; derived max `$315.00` reduction). | `5008-PC`; `5008-C` p. 2 |
| `326` | Showed printed arithmetic-instruction labels for `33500`, `33800`, `58800`, `58840` and marked our four descriptive names as editorial. | `5000-R` p. 6; `5008-C` p. 2 |
| `327` | Documented CRA T1 silence on universal percentage cent-rounding; cited `RC4022` (GST/HST, not T1) and printed bracket constants; marked `DECISION NEEDED (Raj)` in Section 8.2 #1. | decision needed (`5000-R` p. 5; `5008-C` p. 1; `RC4022`) |
| `328` | Documented CRA silence on `5000-D1` line 7 ratio precision; labelled `159100`/`7553200` as derived unit conversions; marked `DECISION NEEDED (Raj)` in Section 8.2 #2. | decision needed (`5000-D1` p. 3) |
| `329` | Removed claim that `5000-S8` Part 2 prints under-18-all-year = `0`; cited `RC4120` (*Box 26*, employer/payroll guide) and marked `DECISION NEEDED (Raj)` in Section 8.2 #3. | decision needed (`5000-S8` p. 3; `RC4120`) |
| `330` | Removed unprinted Box 28 CPP-exempt override from Schedule 8 line 1; restored printed `blank Box 26 → Box 14` with warning; cited `RC4120` (*Boxes 24 and 26*, employer/payroll guide) and marked `DECISION NEEDED (Raj)` in Section 8.2 #4. | decision needed (`5000-S8` p. 4; `RC4120`) |
| `331` | Removed unprinted Box 28 EI-exempt override from T2204 line 1; restored printed `blank Box 24 → Box 14` with warning; cited `RC4120` (*Boxes 24 and 26*, employer/payroll guide) and marked `DECISION NEEDED (Raj)` in Section 8.2 #4. | decision needed (`T2204` p. 1; `RC4120`) |
| `332` | Cited `RC4120` (*Box 10 – Province of employment* and *Box 28 – Exempt (CPP/QPP, EI, and PPIP)*, employer/payroll guide) for T4 Boxes 10 and 28. | `RC4120` (employer/payroll guide) |
| `333` | Removed unsupported `(from 15%)` prior-rate claim in Section 3. | removed |
| `334` | Removed unsupported `first 60 days of 2026` wording in Section 3; kept verified `5000-S7` p. 2 dates. | removed |
| `335` | Removed unsupported `$2.00` CRA administrative threshold note under Stage 12. | removed |
| `336` | Removed unsupported `age 19+` CWB trigger in Section 7.1; kept general warning. | removed |
| `337` | Removed unsupported `40+ km closer` moving trigger in Section 7.1; kept general warning. | removed |
| `338` | Removed unsupported `200+` federal volunteer hours detail in Section 7.1; kept general warning. | removed |
| `339` | Removed unsupported `65+ or DTC-eligible` home accessibility trigger in Section 7.1; kept general warning. | removed |
| `340` | Removed unsupported `on 2024 NOA` CTC detail in Section 7.1; kept general warning. | removed |
| `342` | Removed unopened landing-page link `5000-r.html` from Section 2 (verified direct PDF link retained). | removed |
| `343` | Removed unopened landing-page link `5000-d1.html` from Section 2 (verified direct PDF link retained). | removed |
| `344` | Removed unopened landing-page link `5000-s7.html` from Section 2 (verified direct PDF link retained). | removed |
| `345` | Removed unopened landing-page link `5000-s8.html` from Section 2 (verified direct PDF link retained). | removed |
| `346` | Removed unopened landing-page link `5008-c.html` from Section 2 (verified direct PDF link retained). | removed |
| `347` | Labelled `$22,033.58` v1 total base credit in Section 3 as derived (not printed by CRA). | derived (`5000-R` pp. 5–6; `5000-S8` p. 4) |
| `348` | Labelled `$3,194.87` v1 federal credit maximum in Section 3 and Stage 8 as derived (not printed by CRA). | derived (`5000-R` p. 6 row 115) |
| `349` | Labelled `$0.00` v1 top-up credit outcome in Section 3 and Stage 8 as derived (not printed by CRA). | derived (`5000-D1` p. 7) |
| `350` | Labelled federal rounding demonstration (`$8,319.375`, `$11,761.875`, `$20,081.255`, `$20,081.26`, `$0.01`) in Section 4 as derived arithmetic (only `$8,319.38` and `$20,081.25` are printed). | derived (`5000-R` p. 5) |
| `351` | Labelled SK rounding demonstration (`$5,613.615`, `$12,410.875`, `$18,024.495`, `$18,024.50`, `$0.01`) in Section 4 as derived arithmetic (only `$5,613.62` and `$18,024.49` are printed). | derived (`5008-C` p. 1) |
