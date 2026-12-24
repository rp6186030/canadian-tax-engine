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
refund or balance field, and checks refusals. It also requires nonzero T776
and Schedule 7 Part E amounts and the nonzero T1 amounts for rent, RRSP income,
other income and withholding. The nine parts are moving, EI, T5007 workers'
compensation and social assistance, tips, gains, student T4As, employment expenses,
RRSP withdrawals and retiring allowances (including T4A box 028), and rental
income. Each random return has three to nine of these parts plus older entries.
The calculator and generator run independently of the engine and its rate files.

The defaults are 12,000 random returns, seed 20251223 and eight workers.
`--invariant-stride 10` checks order, empty entries, zero entries and equivalent
slip splits on every tenth eligible random return. Use 1 to check every eligible
return. `--engine-ref` defaults to `origin/main` and verifies that the checkout's
engine and rates match that revision. The process exits with 0 when the checked
amounts, types and statuses agree, 1 for a discrepancy and 2 if the hand-worked
fixture check fails. The JSON report records coverage and includes the invented
inputs for reproducing discrepancies. `--count 0` runs the directed cases alone.
See [the review](REVIEW.md) for tested commits and findings.

## After issue #103

The command above checks the committed engine on the current branch. The
checker now uses the [workplace allocation rules](../../docs/moving-2025.md)
for the entries available to BrightTax. It also calculates the four cases in
the original review separately with their known workplace facts and checks
their balances against the forms. The public entries cannot establish which
job incurred the fees, so three cases should stop for allocation. In the
split-pay example the displayed lower bound is $900 and the claim is $100
throughout the $900 to $1,000 range. The engine tests check the wording.

Adding an empty 30% T4E leaves the amounts unchanged. Blank and explicit zero
rows are equivalent when adding empty or all-zero sections, including a zero
disposition. The report counts affected checks under `blank_zero_cases` and
row occurrences under `blank_zero_rows`. Slip-order and equivalent split
checks still compare the displayed rows exactly. All transformations compare
the status.

## Sources and scope

The oracle uses integer cents and exact fractions with half-cent ties away
from zero. It uses the printed bracket constants. The original forms and guidance
were checked on December 23, 2026. The RRSP income and rental additions were
checked on December 24, 2026, using the saved 2025 CRA package and the CRA pages below.

- Income, deductions, payroll, credits and balance. [2025 T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf)
- RRSP income and retiring allowances. [T4RSP page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rsp/t4rsp-fill-25e.pdf), [Schedule 7 Parts B and E](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf), [T4 boxes 66 and 67](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4-statement-remuneration-paid.html), [HBP](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/what-home-buyers-plan.html), [LLP](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/lifelong-learning-plan/who-participate.html)
- Rental income and loss. [T776 Parts 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf), [T4036 chapters 2–3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html), [T1A Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf), [T691 Part 1 rows 5–7 and note (3)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
- Benefits, awards and tips. [T4E](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf), [T5007](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5007/t5007-fill-25e.pdf), [T4A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf), [Scholarship folio](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-2-students/income-tax-folio-s1-f2-c3-scholarships-research-grants-other-education-assistance.html), [Line 10400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-10400-other-employment-income.html)
- Moving, employment expenses, gains and minimum tax. [T1-M](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1-m/t1-m-25e.pdf), [T777](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t777/t777-25e.pdf), [T4044](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html), [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf), [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
- Saskatchewan tax and credits. [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), [Worksheet SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), [SK479](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-tc/5008-tc-25e.pdf)

The calculator assumes single Saskatchewan residents with no dependants and
uses the claim confirmations supplied by the cases. The scope covers invented
inputs, selected refusals and separate checks with known workplace allocation
or rental carrying charges. T691 Part 1 row 7 is the lesser of deductible
carrying charges and the rental loss. The project compares minimum tax at
the upper bound when the exact charges are unknown. The check uses the resulting
refusal boundary because the public ledger has no T691 rows. The fixture check
includes exact worksheet ratios. Slip invariants cover status and displayed
line values. Wording, source references, reminders, eligibility facts and the
full set of input shapes are outside this check.
