# 2025 HBP and LLP repayments

These eight invented Saskatchewan returns use `compare: listed`. Each worker is
single, has no dependants and has CPP- and EI-exempt employment with printed
zeros in boxes 24 and 26. All contributions are to the worker's own RRSP in
the two periods on Schedule 7 rows 2 and 3. There are no prior unused
contributions, transfers, employer PRPP contributions or new withdrawals.
The plans are in their repayment periods, with outstanding balances sufficient
for the designations. The required amounts come from invented notices.

| Return | What to check |
| --- | --- |
| 01 | The full HBP minimum is designated. Schedule 7 still applies when all remaining contributions are deducted. |
| 02 | The HBP shortfall is $975.35. Only $600.14 remains deductible. |
| 03 | Both minimums go to 12900. With no contributions or designations, Schedule 7 is skipped. |
| 04 | LLP only. The $2,500.00 limit leaves $750.00 to carry forward after the repayment. |
| 05 | A $600.00 HBP excess cannot offset the $400.00 LLP shortfall. |
| 06 | The chosen $1,275.00 deduction leaves $1,925.00 for later years. |
| 07 | Holding 20800 fixed, the $600.00 shortfall moves taxable income from $57,000.00 to $57,600.00 across the $57,375.00 federal threshold. |
| 08 | Schedule 6 uses $29,300.10 of working income and $29,900.10 of adjusted family net income. The worker meets the basic CWB conditions. |

Schedule 7 uses the existing `S7` form name and Parts A to D. The printed
codes 24600 and 24620 identify rows 7 and 8. Row 4 (24500) is named 4, as in the older
returns. Row 25700 is left out because rows 58 to 67 are blank. Opus made these two label
changes when adding the returns; no amount changed. A fully
covered minimum creates no entry on 12900. An unused plan's designation is
blank. Calculated zeros such as row 23 remain. Schedule 6 uses column 1.

The first pass used decimal arithmetic with half-up cent rounding per
DECISIONS.md. A separate scratch script recomputed the amounts from each
input using integer cents and basis points, checked the row identities and
working text presence, and matched all 846 amounts. Neither pass used the
engine. The repository format test scans only the top-level returns.

## CRA sources checked December 23, 2026

- [Schedule 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf), pages 1–4, for when to complete the schedule, contributions, repayments, the deduction and carryforward.
- [HBP repayments](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/what-home-buyers-plan/repay-funds-withdrawn-rrsp-s-under-home-buyers-plan.html) and [LLP repayments](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/lifelong-learning-plan/repayments-your-rrsp-under.html) for designations and shortfalls.
- [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8, and [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 7, for income, tax, credits, top-up and settlement.
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3, for Saskatchewan tax and credits.
- [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), pages 2–5, for working income, adjusted net income, basic benefit and advances.
