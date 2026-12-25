# Mixed-return check for 2025 Saskatchewan

Run from the repository root with Python 3.10 or newer and the Node version in
`.nvmrc`.

```sh
npm ci
python3 tools/mixed-check/oracle.py
mixed_report_dir=$(mktemp -d)
python3 tools/mixed-check/run.py --engine-ref HEAD --report "$mixed_report_dir/report.json"
```

The first command for Python verifies the calculator against every recorded amount,
count and ratio in `tests/returns/`. The second checks those fixtures again and
then sends invented returns to the public BrightTax calculation entry point. It
compares shared monetary rows and counts, requires T1 row 167 and the applicable
refund or balance field, and checks refusals. It also requires nonzero T776,
Schedule 7 Part E, T2125, Schedule 8 Parts 4–5, GST370 and partner transfer
worksheet amounts, plus the applicable Schedule 6 column 2 rows and specified
T1 and provincial credits. The default sixteen parts are moving,
EI, T5007 workers' compensation and social
assistance, tips, gains, student T4As, employment expenses, RRSP withdrawals and
retiring allowances, rental income, OAS, self-employment, private pensions and
annuities, the employee GST/HST rebate, partner amounts, couple CWB and partner
transfers. CPP retirement benefits can appear
independently of OAS. Each random return has at least three parts. The default
run includes each year-end age from 17 to 90. The calculator and generator use
their own 2025 rates and amounts.

The defaults are 12,000 random returns, seed 20251223 and eight workers running
750-return batches side by side. Some random cases vary interest to reach the
age and social benefit thresholds, or job expenses to reach the minimum-tax
comparison by a few cents. Directed business cases also vary capital gains
across the minimum-tax boundary with CPP payable.
Half the random returns have a partner. The other half is split evenly across
single, divorced, separated and widowed filers. The checker uses each person's
year-end status and the partner's entered whole-year line 23600. It uses the
filer's own net income for the medical expense floor and family net income for
the refundable supplement.
`--invariant-stride 10` checks order, empty entries, zero entries and equivalent
slip splits on every tenth eligible random return. Use 1 to check every eligible
return. `--engine-ref` defaults to `origin/main` and verifies that the checkout's
engine and rates match that revision. The process exits with 0 when the checked
amounts, types and statuses agree, 1 for a discrepancy and 2 if the hand-worked
fixture check fails. The JSON report records coverage and includes the invented
inputs for reproducing discrepancies. `--count 0` runs the directed cases alone.
It includes a random age histogram, all part pairs, separate EI and OAS
repayment counts, and Schedule 8 month counts for workers aged 65 to 70 with
and without CPP retirement benefits. The report also counts joint outcomes,
including business CPP with T4 pay, business profits with EI or OAS repayment,
both pension and age credits, and GST370 with deductions. See [the review](REVIEW.md) for tested
commits and findings.

## Couple calculations

The default comparison includes #113, #120 and #122. When reviewing an older
checkout whose fixtures predate one of the follow-ups, use `--no-couple-cwb`
or `--no-partner-transfers` to disable that part independently.

Schedule 6 uses the lower working-income column for the secondary earner
exemption, using the partner's column when working incomes are equal. It keeps
the basic claim and the filer's disability supplement separate for RC210
allocation. Column 2 reports 38108 and 38110. Rows 7 and 10 stay blank when
the partner's reported line 23600 is zero and could represent a loss. The
two transfer schedules independently calculate the partner's
remaining federal and Saskatchewan amounts. The oracle uses the designated
current-year tuition transfer as supplied. Total tuition used does not
identify how much of it was from the current year.

## Reviewing an engine revision separately

Use a detached disposable worktree when the engine revision is separate
from the checker branch. For the #125 review, run from the checker checkout
with its dependencies already installed.

```sh
mixed_review_dir=$(mktemp -d)
git worktree add --detach "$mixed_review_dir/engine" 9d80aa652d16eb9b444812fc895320c82517eb1e
ln -s "$PWD/node_modules" "$mixed_review_dir/engine/node_modules"
cp tools/mixed-check/{2025-sk.json,cases.py,engine-batch.mjs,oracle.py,run.py} "$mixed_review_dir/engine/tools/mixed-check/"
(cd "$mixed_review_dir/engine" && python3 tools/mixed-check/run.py --engine-ref HEAD --report "$mixed_review_dir/report.json")
```

The Schedule 8 controls check the form part for severance-only T4s, withheld
CPP, explicit zero box 26 and a business loss. Five one-cent sweeps span
$3,500.00 through $3,501.00 with a full or partial year, or with a missing
election, a separate business election month or a disability pension.

## Workplace allocation and slip checks

The command above checks the committed engine on the current branch. The
checker applies the declared share of line 22900 to T1-M row 28, validates the
tip share against tips, and compares the allowable deduction across unresolved
workplace shares of 22215 and 22900. Form T1-M row 28 uses slip income, so
off-slip tips on 10400 never increase that row. The four known-workplace
examples run both before and after the expense share is supplied. In the
split-pay example the displayed lower bound is $900 without the share and
$1,000 with it. Both give the full $100 claim. [Workplace allocation rules](../../docs/moving-2025.md)

Adding an empty 30% T4E leaves the amounts unchanged. With two nonempty 30%
T4Es, the run checks the cases below, at and above $82,125 on T1 line 23400
after deductions. OAS and CPP slips each have one entry, so only the list-based
slips can be re-ordered or split. The split check includes two 30% T4Es at
low income. RRIF slips also have their own split check, and the all-zero
transformation covers the new business and GST370 sections. Blank and explicit zero
rows are equivalent when adding empty or all-zero sections, including a zero
disposition. The report counts affected checks under `blank_zero_cases` and
row occurrences under `blank_zero_rows`. Slip-order and equivalent split
checks still compare the displayed rows exactly. All transformations compare
the status. Added worksheet rows with nonzero values still appear in the
invariant findings even when they leave the tax and status unchanged.

## Sources and scope

The oracle uses integer cents and exact fractions with half-cent ties away
from zero. It uses the printed bracket constants. The original forms and guidance
were checked on December 23, 2026. The follow-up reviews through
self-employment, private pensions and GST370 used the 2025 CRA package and
the CRA pages below, checked on December 24, 2026.

- Self-employment, CPP and the workers benefit. [T2125](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf), [T4002 expenses](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-5.html), [Schedule 8 Parts 2–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf)
- Private pensions and annuities. [2025 retirement income summary table](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html#toc17), [Federal Worksheet, line 31400](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [T4RIF instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4rif-statement-income-a-registered-retirement-income-fund-slip-information-individuals.html)
- Employee GST/HST rebate. [GST370 Chart 1 and Part B](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/gst370/gst370-25e.pdf), [T4044 chapter 11](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html), [CRA calculation instructions](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/gst-hst-rebates/employees-partners/calculate.html)

- Income, deductions, payroll, credits and balance. [2025 T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf)
- RRSP income and retiring allowances. [T4RSP page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rsp/t4rsp-fill-25e.pdf), [Schedule 7 Parts B and E](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf), [T4 boxes 66 and 67](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4-statement-remuneration-paid.html), [HBP](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/what-home-buyers-plan.html), [LLP](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/lifelong-learning-plan/who-participate.html)
- Rental income and loss. [T776 Parts 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf), [T4036 chapters 2–3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html), [T1A Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf), [T691 Part 1 rows 5–7 and note (3)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
- Benefits, awards and tips. [T4E](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf), [T5007](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5007/t5007-fill-25e.pdf), [T4A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf), [Scholarship folio](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-2-students/income-tax-folio-s1-f2-c3-scholarships-research-grants-other-education-assistance.html), [Line 10400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-10400-other-employment-income.html)
- OAS and CPP slip boxes, recovery, repayment and deduction. [T4A(OAS)](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4a-oas-statement-old-security.html), [T4A(P)](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4a-p-statement-canada-pension-plan-benefits.html), [Line 23500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-23500-social-benefits-repayment.html), [Line 25000](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25000-other-payments-deduction.html)
- Moving, employment expenses, gains and minimum tax. [T1-M](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1-m/t1-m-25e.pdf), [T777](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t777/t777-25e.pdf), [T4044](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html), [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf), [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
- Saskatchewan tax and credits. [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), [Worksheet SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf), [SK(S12)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s12/5008-s12-25e.pdf), [SK479](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-tc/5008-tc-25e.pdf)
- Partner amounts, CWB and transfers. [Schedule 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), [Federal Worksheet for 45200](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf), [Schedule 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s2/5000-s2-25e.pdf), [Schedule SK(S2)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s2/5008-s2-25e.pdf)

The calculator assumes Saskatchewan residents with no dependants and
uses the claim confirmations supplied by the cases. The scope covers invented
inputs, selected refusals and separate checks with known workplace allocation
or rental carrying charges. T691 Part 1 row 7 is the lesser of deductible
carrying charges and the rental loss. The project compares minimum tax at
the upper bound when the exact charges are unknown. The check uses the resulting
refusal boundary because the public ledger has no T691 rows. The fixture check
includes exact worksheet ratios. Slip invariants cover status and displayed
line values. Wording, source references, reminders, eligibility facts and the
full set of input shapes are outside this check.

The oracle builds the T1 income rows before deductions, applies EI and OAS
repayment between 23400 and 23600, then calculates taxable income and credits.
T2125 and pension income populate income before Schedule 8 and the net income
calculation. The partner's income enters the partner credit and benefit
worksheets. GST370 stays in Step 6.
