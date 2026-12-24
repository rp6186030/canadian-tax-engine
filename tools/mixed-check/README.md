# Mixed-return check for 2025 Saskatchewan

Run from the repository root with Python 3.10 or newer and the Node version in
`.nvmrc`.

```sh
npm ci
python3 tools/mixed-check/oracle.py
python3 tools/mixed-check/run.py --engine-ref HEAD --report /tmp/brighttax-mixed.json
```

The first command for Python verifies the calculator against every recorded amount,
count and ratio in `tests/returns/`. The second checks those fixtures again and
then sends invented returns to the public BrightTax calculation entry point. It
compares shared monetary rows and counts, requires T1 row 167 and the applicable
refund or balance field, and checks refusals. The seven parts are moving,
EI, T5007 workers' compensation and social assistance, tips, gains, student T4As
and employment expenses. Each random return has at least three parts plus older
entries. The calculator and generator run without the engine or its rate files.
The Node script only invokes the engine and compares its answers.

The defaults are 12,000 random returns, seed 20251223 and eight workers.
`--invariant-stride 10` checks order, empty entries, zero entries and equivalent
slip splits on every tenth eligible random return. Use 1 to check every eligible
return. `--engine-ref` defaults to `origin/main` and verifies that the checkout's
engine and rates match that revision. The process exits with 1 when differences
are observed and with 2 when the independent fixture check fails. The JSON
report contains the invented inputs for reproducing differences. See
[the original review](REVIEW.md) for the findings at `d54e634`.

## After issue #103

The command above checks the committed engine on the current branch. The
checker now uses the [workplace allocation rules](../../docs/moving-2025.md)
for the entries available to BrightTax. It also calculates the four cases in
the original review separately with their known workplace facts and checks
their balances against the forms. The public entries cannot establish which
job incurred the fees, so three cases should stop for allocation. In the
split-pay example the displayed lower bound is $900 and the claim is $100
throughout the $900 to $1,000 range. The engine tests check the wording.

Adding an empty 30% T4E should leave every row unchanged. The separate
all-zero and zero-disposition checks still flag blank versus zero differences
on other forms. These count toward exit code 1 even when every amount and
status agrees. Check the `zero rows only` counts alongside `invariant_failures`
in the report.

## Sources and scope

The oracle uses integer cents and exact fractions with half-cent ties away
from zero. It uses the printed bracket constants. The forms and guidance were
checked on December 23, 2026, using the saved 2025 CRA package.

- Income, deductions, payroll, credits and balance. [2025 T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf)
- The seven #98 fixtures added since the first review use [T4RSP page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rsp/t4rsp-fill-25e.pdf), [Schedule 7 Part E](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf), [T4 boxes 66 and 67](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4-statement-remuneration-paid.html) and T4A box 028. These slip amounts enter the fixture check only. The random generator still covers the original seven parts.
- Benefits, awards and tips. [T4E](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf), [T5007](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5007/t5007-fill-25e.pdf), [T4A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf), [Scholarship folio](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-2-students/income-tax-folio-s1-f2-c3-scholarships-research-grants-other-education-assistance.html), [Line 10400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-10400-other-employment-income.html)
- Moving, employment expenses, gains and minimum tax. [T1-M](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1-m/t1-m-25e.pdf), [T777](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t777/t777-25e.pdf), [T4044](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html), [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf), [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
- Saskatchewan tax and credits. [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), [Worksheet SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), [SK479](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-tc/5008-tc-25e.pdf)

The calculator assumes single Saskatchewan residents with no dependants and
the claim confirmations supplied by the cases. It checks supported combinations,
selected refusals and separately specified workplace allocation facts. It does
not validate every entry shape, read real slips, determine factual eligibility
or calculate tax on unsupported returns. Minimum tax is compared by the refusal
and its exact boundary because BrightTax's public result does not list its T691
rows. The displayed result also omits some worksheet rows, including exact
fractions used inside products. The independent fixture check includes those
fractions. Slip invariants compare the status and displayed line values. They
do not compare wording, checklist reminders or source references, which can
identify the input slips individually.
