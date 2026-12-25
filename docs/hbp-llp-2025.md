# HBP and LLP repayments for 2025

Checked December 23, 2026. Issue #78. This implementation still needs independent review
and the separately prepared hand-worked returns.

Sources inspected: all four pages of the saved [2025 Schedule 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf),
pages 3 and 5–7 of the saved [2025 T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf),
and all ten pages of saved [2025 T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
were rendered and viewed. For integration tests, also viewed all three pages of [2025 SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) and pages 2–3 of [2025 Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf). Also checked CRA's [HBP repayment instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/what-home-buyers-plan/repay-funds-withdrawn-rrsp-s-under-home-buyers-plan.html)
and [LLP repayment instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/lifelong-learning-plan/repayments-your-rrsp-under.html).
Four web lookups: two searches and two page opens. The live HBP page already refers to
later withdrawal years: its extended relief date and later-year examples are not used.
No new monetary rate or fixed repayment limit is used. Required repayments come from the
person's 2025 CRA statement. The three contribution dates are recorded in `data/2025/federal.json`.

## Entries and calculations

`rrspRepayments` is required, and is `null` when there is none. Otherwise it contains exactly
`hbpRequired`, `hbpDesignated`, `llpRequired`, `llpDesignated`, as dollar strings. Each required
amount is the 2025 minimum on the latest notice of assessment/reassessment or T1028.

Schedule 7 Part B rows 7/8 use codes 24600/24620 and their full printed labels. Row 9 sums
designations; row 10 subtracts them from row 6. Rows 17–23 and T1 20800 use that reduced amount.
The shortcut that omits Schedule 7 is allowed only with no designations. Overpayments and
voluntary early repayments are allowed: both CRA repayment pages expressly permit them,
despite the form's general instruction to enter zero when no repayment is required.
They cannot exceed the plan's balance; the required scope question checks this because the
fixed entry contract does not collect balances.

T1 12900 sums each plan's required amount minus its designation, floored separately at zero.
One plan's overpayment cannot cover the other's shortfall. A missing RRSP contribution section
does not remove this income. Add [taxable T4RSP amounts](rrsp-income-2025.md) on the same line. The existing Step 2 total requests 12900, so no total-row changes are needed.

## Contribution dates and refusal

Part B permits January 1, 2025–March 2, 2026, while Part A row 2 starts March 4, 2025 and rows
7/8 say the designation is included in row 24500 (Part A row 4). The opened CRA pages confirm
the repayment-year window, but do not resolve the placement of January 1–March 3 contributions
in these rows. This version therefore refuses that case, as the issue directs, rather than
silently placing it in unused contributions or changing the existing RRSP fields. Accepted
designations use only Part A rows 2/3. Older unused amounts remain deductible but cannot fund
a supported designation. A yes to the details question yields reasons and no number.

Still refused: 2025 withdrawals missing from entered slips; ended/cancelled participation (ordinary payoff alone
is not a refusal); taking over a deceased participant's balance; ineligible designations;
unconfirmed required amounts or balances; employer PRPP contributions; transfers; unsupported T4RSP
amounts; and the existing negative deduction-limit/manual-review case. Zero entries with
false scope answers are harmless. Cross-section validation rejects amounts beyond available
contributions, excess chosen deductions, and totals beyond safe integer cents without echoing
typed values. These machine limits are not CRA monetary limits.

## Question-to-source check

The displayed instructions are a short list, with a required stop question for uncertainty.

| Instruction | CRA text checked |
| --- | --- |
| Use the 2025 minimum from the latest notice/reassessment/T1028 | Schedule 7 page 3, Part B opening paragraph |
| Own plan; no spouse-funded or spousal plan contributions | Part B own-plan wording; both repayment pages, excluded contributions |
| More than the minimum; remaining balance | Both pages, early repayments, additional repayments and remaining balance |
| No employer PRPP, direct registered-plan transfers or deductible PSPA recontribution | Part A exclusions and both pages' excluded contributions |
| No prior-year deduction/designation, refund, current deduction or transfer | Part B exclusions; both pages' excluded contributions |
| No double designation between HBP and LLP | Both pages' excluded contributions |
| Supported March 4, 2025–March 2, 2026 dates | Part A rows 2/3; explicit implementation restriction above |
| Withdrawals, cancellation, ended participation, inherited balance | Schedule 7 Part E; both pages' special situations; issue's scope |
| Answer yes when unsure | Conservative product instruction, not a CRA condition |

## Income effects and minimum tax

T691 does not separately name T1 12900, T1 20800, Schedule 7 or codes 24600/24620.
The new income and changed deduction reach Part 1 row 1 through T1 23400/23600/26000,
already marked `used`. Their effects on income-sensitive credits reach row 98 through 33800
and Part 2 through 35000 and 40400, also already used. No `stops` row needs implementation.
There is no new add-back for an RRSP deduction or an HBP/LLP shortfall.

Schedule 6 includes the shortfall in adjusted net income, not working income. Medical expense
thresholds use the changed 23600, and other net-income consumers use the same existing totals.
The tests check these paths, the final balance/refund, and a return that owes minimum tax:
that return must still be unsupported, with no numbers.

## Review corrections, December 23, 2026

The independent review identified the contribution exclusion on Schedule 7 page 2 for
contributions made less than 90 days before a plan withdrawal. A mandatory question now
covers every RRSP contributor, including those without repayments, early-2026 withdrawals,
and contributions to a spouse or common-law partner’s RRSP. Affected or uncertain entries
are refused. A confirmed unaffected contribution remains supported when sufficient value
remains in the account after withdrawal. The question delegates the per-withdrawal CRA check
rather than implementing a new calculation. The PSPA exclusion now says money for which
the person can claim a deduction, whether or not already claimed.

One additional web lookup: [CRA HBP withdrawal deduction calculation](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/what-home-buyers-plan/withdraw-funds-rrsp-s-under-home-buyers-plan.html), checked December 23, 2026, deduction calculation lines 1–6 and footnotes.
No calculation amount or rate changed. Regression tests cover complete wording, the
reviewer’s emptied-account example, mandatory answers without repayments, and the
sufficient-remaining-value case. All 2,341 tests pass.
