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
worksheet amounts, plus the applicable Schedule 6 column 2 rows, T1032
and specified T1 and provincial credits. The default parts are moving,
EI, T5007 workers' compensation and social
assistance, tips, gains, student T4As, employment expenses, RRSP withdrawals and
retiring allowances, rental income, OAS, self-employment, private pensions and
annuities, spousal-plan withdrawals, RDSP income and repayments,
the employee GST/HST rebate, partner amounts, couple CWB,
partner transfers, pension splitting and dependent children. The report lists the two pension
split roles separately. CPP retirement benefits can appear
independently of OAS. Each random return has at least three parts. The default
run includes each year-end age from 17 to 90. The calculator and generator use
their own 2025 rates and amounts.

The defaults are 12,000 random returns, seed 20251223 and up to eight worker
processes running 750-return batches side by side. Each worker prepares oracle
rows and runs the same public comparison, including any invariant checks for
the return. The hand-worked check starts while Vite bundles the public entry
point. Random and directed batches share the pool, and couples join the queue
once the random generator reaches the state used to draw the pairs. Results
still reach the report in case order. Use `--workers` to set a lower limit or
`--worker-mode thread` to benchmark thread scheduling with the same checks.
Some random cases vary interest to reach the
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
inputs for reproducing discrepancies. Use `--count 0 --couples 0
--assistance-couples 0` to skip the random streams. The hand-worked
social assistance pairs still run.
Use `--engine-node /path/to/node` to select another installed Node
executable for the bundle and its batches. The report records the
version. An engine ref, seed and worker count can be reused to compare
two executables on the same inputs.
It includes a random age histogram, all part pairs, separate EI and OAS
repayment counts, and Schedule 8 month counts for workers aged 65 to 70 with
and without CPP retirement benefits. The report also counts joint outcomes,
including business CPP with T4 pay, business profits with EI or OAS repayment,
both pension and age credits, and GST370 with deductions. See [the review](REVIEW.md) for tested
commits and findings.

## Couple calculations

The default comparison includes #113, #120, #122, #126 and #129. When reviewing an older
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

### T5007 social assistance

Round 46 checks 480 random T5007 households and the five hand-worked
households alongside the existing 1,200 paired pension elections. The
random T5007 generator uses its own seed stream. It records each slip,
exempt part and part paid while living together. It includes comparisons
at equality and one cent to each side. One threshold check combines
child care with an agreed pension split. The report records when EI,
OAS, a business profit or loss, RDSP or support also affects a spouse's
return. Use `--assistance-couples` to set the number of random
households separately from the five fixture pairs.

The oracle computes each comparison before placing the payments, omitting
14500, 21400 and 23500. It then checks both public preview stages, the
final line 23600 on both sides and the sum of the allocated 14500
amounts. Exempt amounts are left out, earlier payments stay with the
named recipient, and ties use the slip names for the shared amounts.
The applicable deduction on 25000 is checked on each estimated return.
The T929 comparison uses the project's reading of row 5. If using the
ordinary deduction on the comparison would change the placement of a
reportable payment, the relevant return must stop with
`T5007_STUDENT_SUPPORTS`. [CRA line 14500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-145-social-assistance-payments.html) · [T5007 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5007/t5007-fill-25e.pdf#page=2) · [T1 (25), pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf#page=3) · [Form T929](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t929/t929-24e.pdf)

The JSON report records deliberate swaps of the partner's comparison and
final income in `assistance_probes`, including the valid baseline,
submitted inputs and observed changes. These are separate from the
reconciliation of correctly supplied pairs.

### Pension splitting and two-return reconciliation

For a transferor, the checker works T1032 from the eligible pension slips,
rounds the withholding allocation once per slip on row 35 and applies the
election ratio on row 36. For a recipient, it uses the entered rows 22,
33 and 36. Both roles feed the ordinary T1 income lines, pension credits,
benefit repayment and minimum-tax calculation.
T4A(OAS) box 23 adds to the Saskatchewan filer's total income tax
deducted on T1 43700 or T1032 row 37 or 40. The pension split excludes
both OAS withholding boxes from T1032 row 35. Round 43 samples box 23
in random returns and linked elections. [2025 T1032, Step 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf#page=4)

The default also works both returns of 1,200 separate couples from the same
election. It reconciles 21000 with 11600, T1032 row 36 on both returns, and
their combined 43700 to original withholding. It compares each person's
entered partner information with the other's post-split lines, including the
donor values on the credit transfer schedules and Schedule 6. Use `--couples`
to set the number of linked couples. If either return stops during setup,
the checker compares that refusal with the engine, counts the reason and
draws a replacement couple. The report also counts any stops after the
linked entries have been filled in.

### Children

The default comparison includes the child fixtures on main and mixed
cases with and without a partner. Use `--no-children` on a checkout
whose engine and fixtures predate #129. The separate original fixture
set can also be checked directly.

```sh
mixed_fixture_dir=$(mktemp -d)
git archive origin/codex/returns-129 tests/returns/children | tar -x -C "$mixed_fixture_dir"
python3 tools/mixed-check/oracle.py --children --fixtures "$mixed_fixture_dir/tests/returns/children"
```

The calculations cover T1 30400, SK428 58160 and 58210, and Schedule SK(S2)
59010. The federal eligible dependant amount follows the filer's own basic
personal amount. Saskatchewan counts each child once. The Saskatchewan
guide assigns the initial claim to the eligible partner with lower taxable
income and allows a transfer of the unused amount. If children are listed,
an active partner transfer includes the partner's full 58210, including
zero when they made no claim. The paired returns reconcile that entry even
when only some or none of the amount reaches the other person's 58640.

### Child care and family CWB

The default comparison includes #132, #134 and #215. Use `--no-child-care`
or `--no-family-cwb` on a checkout whose engine and fixtures predate
the corresponding feature. The standalone oracle can also check the
original fixture branches.

```sh
mixed_fixture_dir=$(mktemp -d)
git archive origin/codex/returns-132 tests/returns/child-care | tar -x -C "$mixed_fixture_dir"
git archive origin/codex/returns-134 tests/returns/family-workers-benefit | tar -x -C "$mixed_fixture_dir"
python3 tools/mixed-check/oracle.py --child-care --fixtures "$mixed_fixture_dir/tests/returns/child-care"
python3 tools/mixed-check/oracle.py --family-cwb --fixtures "$mixed_fixture_dir/tests/returns/family-workers-benefit"
```

T778 compares income before 21400 and 23500, limits the basic claim under
Parts A–C and adds Part D when row 7 equals row 6 and the filer qualifies.
Line 21400 then feeds net income, social-benefit repayment,
T1A Part 2 amount E and T691 Part 1 row 52. The oracle rounds the
two-thirds earned-income limit and the 2.5% Part C amount on their printed
rows. The paired-return check compares the higher claimant's own line
21400 with the lower claimant's row 8, checks the inputs against both
pre-deduction incomes, and bounds the two claims by the annual maximum
and the shared costs. For Part D, the check also reconciles line 14 with
line 24, and the final line 25 with both returns. The directed cases
make each of rows 18–22 the smallest, probe study periods at the calendar
limits and check that an unresolved count stops only if it could add
to the deduction. Tuition months and scholarships identified as study
awards can trigger a reminder. Form T778 needs the actual school periods
and any dates shared with the other person.

Schedule 6 box 38100 selects family rates for an eligible dependant, and
the family rates still apply through an eligible spouse. Column 2 and
the secondary-earner exemption require an eligible spouse. The eligible
child also supplies the full-time study exception when the conditions
are met. RC210 still flows through rows 43–49. Mixed and paired returns
check the family benefit after deducting child care.
[T778 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) · [Folio S1-F3-C1, paragraphs 1.37 and 1.45–1.46](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c1-child-care-expense-deduction.html) · [Schedule 6 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf)

### Business vehicles and child disability fixture checks

The #136 business vehicle and #139 child disability checks run by default.
Use `--no-business-vehicle` or `--no-child-disability` on an engine revision
that predates the corresponding feature. The standalone oracle can also
check only these fixture folders.

```sh
mixed_fixture_dir=$(mktemp -d)
git archive origin/main tests/returns/business-vehicle tests/returns/child-disability | tar -x -C "$mixed_fixture_dir"
python3 tools/mixed-check/oracle.py --fixtures "$mixed_fixture_dir/tests/returns/business-vehicle"
python3 tools/mixed-check/oracle.py --fixtures "$mixed_fixture_dir/tests/returns/child-disability"
```

T2125 Chart A uses the exact kilometre ratio on shared costs and adds
business parking and supplementary insurance after allocation. Chart B
sets the passenger vehicle interest expense for Chart A. Line 9281
then feeds business profit, the home-office limit and Schedule 8. The
federal and Saskatchewan child disability worksheets calculate each
child's transfer separately. Those transfers affect the parent's
tuition limits. The child caregiver amount can also enter Schedule 2,
and the $11,000 child-care limit feeds T778 row 67960. The paired cases
reconcile each child's share of the costs. They include the same parent
taking both disability-related claims and parents splitting the
caregiver amount and disability transfer for the same child.
[T2125](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) · [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [Worksheet SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf) · [T778](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf)

When every listed child has a disability transfer worksheet, the #145
check requires their combined row 3 care costs to cover the filer's own
line 21400. T778 row 8 carries the other person's full deduction and
gives no amount per child. The checker compares the
`CHILD_DISABILITY_CARE` reminder separately from the dollar amounts.
From the filer's own claim up to one cent below both claims combined,
the result is an estimate with the reminder. At or above the combined
claims, the estimate has no reminder.
[Federal Worksheet (25), page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [T778 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf)

### Other dependants

The #142 check runs by default. It covers tuition transferred from a
child or grandchild on T1 line 32400, other dependant medical expenses
on T1 line 33199 and SK428 line 58729, and their effects on the medical
supplement and minimum tax. Use `--no-other-dependants` on a revision
before #142.

The oracle checks the $5,000 tuition ceiling for each student before
adding their designated amounts. It subtracts each dependant's own
line 109 threshold, or Quebec line 113, from their expenses and floors
each result at zero before adding them. The paired generator assigns
each student or expense to one return. The worksheet, main return and
provincial rows are compared with the public engine for every estimate.
`--invariant-stride` samples only the slip and empty-part checks.
[Schedule 11 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf) · [Federal Worksheet (25), pages 7 and 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [SK428 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)

### Adult dependants

The #144 check runs by default. Use `--no-adult-dependants` on a revision
before #144. The oracle works each adult's T1 line 30450 and chosen SK428
line 58200 or 58400 separately. Schedule 5 box 51120 counts the adults
with a positive 30450 amount. The adult disability worksheets use zero
supplements and add their results to any child transfers on lines 31800
and 58480.

The generated cases cover the start of each reduction and the income
where the amount reaches zero. They include tuition, medical expenses
and care for the same person, claims on both returns of a couple and
the minimum-tax boundary.
[Schedule 5 (25), page 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) · [Federal Worksheet (25), page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [Worksheet SK428 (25), pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)

### Infirm partners and adult eligible dependants

The #148 check runs by default. Use `--no-infirm-adults` on an engine
revision before #148. It covers Schedule 5 lines 51090 and 51100,
the ordinary partner or eligible-dependant amount using the actual
line 30000, and the separate caregiver amount on line 30425.
On the Saskatchewan worksheets for lines 58200 and 58400, row 4
reduces the selected amount only by line 58160 for that same adult.
[Schedule 5 (25), pages 2–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) · [SK428 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) · [Worksheet SK428 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)

The checker compares stops from `otherPersonSplitIncome` against
positive claims that use the other person's income or transfers in
T1206 charts A and B. A tuition designation or medical expenses
for a dependant can still be claimed when those are the only
amounts. A positive medical supplement or workers benefit uses the
partner test only when the corresponding calculation uses the
partner's income.
[T1206 (25), pages 4–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf)

### Net capital losses of other years

The #153 check runs by default. Use `--no-net-capital-losses` before
#153. Line 25300 uses the chosen assessed loss amount, limited by
the unused balance and line 12700. T5 box 18 reaches that limit
through Schedule 3. A zero claim is compared with no loss entry
with both confirmation answers.

The checker carries the deduction into 25700 and 26000, tests T1A
Part 2 when a rental or business loss is present, and carries the
deduction through minimum tax without an add-back for covered losses.
Mixed cases include OAS repayment, donations and partners claiming
their own assessed balances.
[T4037 (25), chapter 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) · [T1A (25), pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) · [T691 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### Foreign interest, dividends and tax credits

The #152 check runs by default. Use `--no-foreign-income` on a revision
before #152. T5 box 15 and foreign income without a slip go on rows 2
and 6 of the line 12100 worksheet. The credit uses the tax capped
per investment and the income of the countries that charged tax,
excluding treaty-exempt amounts. The $200 test uses tax paid before
the cap. T2209 note 3 deducts line 25000 and line 25300 from net income.
T2036 uses each country sheet's T2209 row 3 and limits the combined
credit to SK428 row 69. T691 Part 4 uses only income that bore foreign
tax. Part 5 uses the special credit when testing whether to stop for
minimum tax.

The mixed cases include Canadian T5 amounts, other-year capital losses,
OAS repayment, donations, low income and both returns of couples using
pension splitting and transfers. The slip checks preserve rounded
property caps and allow country worksheets to be renumbered together.
[T2209 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) · [T2036 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf) · [T691 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### T3 slips

The #154 check runs by default. Use `--no-t3-slips` when running on a
revision before #154. The Canadian dividend worksheets use the taxable
amounts and credits printed on the slip. Box 21 goes on Schedule 3
line 17600, box 25 on the line 12100 worksheet, and box 26 on line 13000.
Box 42 gives a cost-base reminder. T2209 takes the taxable foreign
gain from the footnote and the full allocated tax from box 34. T691
Part 4 row 3 adds the remaining eligible foreign gain up to the total
gain adjustment on Part 1 row 23.

The mixed cases include multiple T3s with T5s, other foreign investments,
sales and losses, 25300, OAS and age credits, donations and both returns
of couples. Directed cases cover the $200 foreign-tax threshold with
T5 and T3 tax together, a loss offset by T3 box 21 and the cent at
which minimum tax becomes payable.
[T3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t3/t3-fill-25e.pdf) · [T4013, box 21](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4013/t3-trust-guide.html) · [T691 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### Business and farm equipment CCA and sales

The #159 check runs by default. Use `--no-business-cca` on a revision
before #159. The checker works T2125 Area A for Classes 8, 12 and 50
using the proposed reaccelerated investment incentive property (RIIP)
rules printed on the 2025 form. Area A columns 2 and 3 use the
adjusted opening balance and the business portion of additions.
Column 17 rounds before entering column 19. Column 21 uses the rate
and fiscal days in one calculation, capped at column 7, and column 22
uses the chosen deduction.

Line 9936 feeds business expenses and the business home-office limit.
The mixed cases include vehicle expenses, employment, losses, workers
benefit, OAS, minimum tax, and both returns of couples. The directed
cases check chosen claims and fiscal periods of 1, 214, 364 and 365
days. The invariant check also reorders the classes and tests empty
and zero CCA entries.
[T2125 (25), pages 3–6 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) · [Guide T4002, Chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html)

The #241 check covers sales in Classes 8, 12 and 50 on T2125 and
Classes 8, 10, 12, 16 and 50 on T2042 and T1175. Area D caps each
item's price after fees at its capital cost. The excess is a gain
on Schedule 3. The capped amount goes to Area A column 5, so only
the change in the class balance can produce recapture or a terminal
loss. The T1175 entries use whole dollars. The proceeds check
reconciles the combined equipment, rental and investment-land amounts.
[T2042 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) · [T1175 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf) · [Schedule 3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf)

### Farm structures sold with land

The #259 check covers fixed Class 6 and 8 structures sold alone or with
a building. Only a building can move the price on Calculation A. When
it does, the class share includes the other property in the same pool
and the land calculation uses the linked parcel. The fixed structures
go through Area E under the approved display convention. Machines
in the same Class 8 pool go through Area D. The check reconciles their
capped net amounts to a single Area A column 5 and follows recapture,
terminal loss, capital gains, the deduction and minimum tax through the
return. For T1175, each capped price rounds before the two areas are added.
[Farm structure scope and CRA sources](../../docs/farm-structures-2025.md)

### Farm buildings sold with land

The default #257 check uses Calculation A to divide gross proceeds
between the building and its land. Schedule 3 takes each adjusted
price and its own selling expenses. Area E uses the adjusted building
price after selling costs, capped at capital cost. The checker
reconciles those amounts with equipment sales and land gains to catch
any proceeds counted twice. If a quarter includes extra acreage, the
building is linked only to the land it needs. The extra land remains
a separate entry on Schedule 3.

The check covers Classes 1, 3 and 6 on T2042 and T1175, empty and
continuing pools, additions, sales of several buildings and changes
to recapture, terminal loss and farm CPP. T1175 rounds each capped
building sale to dollars after Calculation A. T657, T936 and T691
use the resulting gains and the deduction on line 25400. The mixed
cases include partnership slips, OAS repayment, benefits and couples.
[Approved farm building scope and CRA sources](../../docs/farm-building-2025.md)

### T5013 partnership slips

The default #254 check keeps the issuer's signed amounts in Canadian
dollars. It tests each supplied at-risk cap without netting a profit from
another box against the loss. Limited and non-active partnership income
goes to line 12200. The CPP base combines it with row 27, while the
workers benefit, child-care and medical supplement earnings tests keep
their existing bases. The T2204 checks include low insurable earnings
beside both positive and negative combined business income.

Each slip's rental share appears in its own T776 part. Line 12600 combines
the shares with own rentals and the CCA cap uses that combined result.
Other boxes feed the dividend and interest worksheets, Schedule 3,
22100 and the Canadian withholding and foreign tax lines. T936 uses
line 12200 for the relevant income or loss row, which can change the
T657 claim. The T691 check covers known carrying charges and the
highest possible minimum tax when issuer details are missing. The
directed checks include a one-cent minimum tax bill and a one-cent
T1A carryover boundary with both the farm land and treaty deductions.
Pension-split couples also carry their own T5013 amounts through the
shared rental and investment reconciliations.
[Approved T5013 scope and CRA sources](../../docs/t5013-slips-2025.md)

### Farm land sales

The default #250 check routes qualified farm parcels to Schedule 3
lines 10999 and 11000, and other parcels to lines 13599 and 13800.
It verifies T936 Chart A and the cumulative net investment loss,
the three T657 limits, the chosen claim on 25400, and the effect
on T691 from Part 1 row 87 onward. It also verifies Area F line
9924 when a relevant farm or rental statement exists. The T1175
line rounds the combined proceeds to whole dollars.

Use a revision supporting both #250 and #251 for mixed runs. With a
foreign pension and a farm land deduction on the same return, T1A
Part 2 includes both deductions when checking for a loss carryover.
Form T936 line 68100 includes identifiable other trust and AgriInvest
Fund 2 income. A T4A box 024 amount alone does not identify the
income taxable under paragraph 56(1)(d).
[Farm-land contract and sources](../../docs/farm-land-2025.md) · [T936 (25), pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t936/t936-25e.pdf) · [CRA T4A box 024](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/completing-filing-information-returns/t4a-information-payers/t4a-slip.html)

### Foreign pensions

The default #251 check reports gross pensions on T1 11500 and treaty relief
on 25600, after net income. It applies 15% or 50% once to annual U.S.
Social Security and uses the confirmed Canadian exemption for other
pensions. The line 31400 worksheet and T1032 use the taxable portion,
including for a filer under 65. The two-return checks reconcile the split
and tax withheld, with the treaty deduction kept by the filer who received
the foreign pension.

T2209 line 43300 includes any supported taxable pension from a country
with eligible pension or investment tax when the pension is taxable in
both countries. T2209 line 43100 includes the confirmed eligible pension
tax in full. The $200 test uses eligible pension tax and qualifying
investment tax before the investment property cap. T2209 note 3 and
T2036 row 4 reduce worldwide income by the Canadian treaty deduction.
T691 includes the deduction through Part 1 row 1. Its Part 4 row 2 uses
income on which eligible tax was paid. Foreign withholding stays out of
T1032's tax split.

Round 42 adds a pension with withholding to every third random return.
The directed cases check country grouping at $200.00 and $200.01,
the 15% U.S. regular pension limit, same-country investments, treaty
exemptions, zero eligible tax, unclear answers and splitting stops.
They also exercise pension withholding with benefits, OAS repayment
and federal and Saskatchewan minimum tax. [Foreign-pension rules and CRA sources](../../docs/foreign-pension-2025.md) · [T2209 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) · [T691 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

The post-review run adds withholding to the transferor in about half
of the linked couples. The added withholding is on U.S. Social
Security, on pension income exempt in the paying country, or fully
refunded. Directed comparisons check the same election with and
without that withholding. A separate boundary adds one cent of
qualifying tax from a pension or investment in the same country and
checks when taxable pension income enters the foreign credit.
The paired checks reconcile T1032 and both T1 withholding amounts.
[T1032 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf#page=4)

### Minimum tax and carryover

The #244 check covers displayed T691 amounts through Part 8. The
oracle compares regular net federal tax with net minimum tax, assigns
Part 6 row 14 to T1 41700 and computes the additional Saskatchewan
tax from Part 7. It also checks the special foreign tax credit in
T2036 and the carryover at 40427 and SK428 61540. The cases cover
zero, the Part 8 limit and one cent over. Random cases include
large gains with ordinary income, deductions, sales and benefits.
Use the `minimumTaxExceptions` scope answer for unsupported cases.
[T691 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [SK428 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)

### Support payments and prior non-capital losses

The #162 and #164 checks run by default. Use `--no-support-payments`
or `--no-non-capital-losses` on revisions before the corresponding
change. T1 lines 12799 and 21999 record support totals. Taxable
receipts on 12800 and deductions on 22000 apply the child support
priority and feed net income. A recipient short of child support
who was also due their own support needs review because the CRA
example and folio give different results.

The chosen 25200 claim adds to 25700. The oracle keeps 25200 out of
T2209 note 3 and the T1A current-year loss calculation. It checks
T691 with row 41 at zero, then with row 41 equal to the claim when
`rentalOrResource` is yes or blank and the first check passes.
The mixed cases include child care, eligible dependants, workers
benefit, both returns of couples, OAS, foreign tax and current losses.
[T1 (25), pages 3–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [CRA support-payment priority](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments/what-amount-claim-report.html) · [T691 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### Business vehicle and rental depreciation

The #166, #169 and #231 checks run by default. Use `--no-vehicle-cca-lease`
to disable business vehicle CCA and leasing, or `--no-rental-depreciation`
to disable rental CCA and sales.
T2125 Area A keeps the full Class 10, 10.1 or 54 claim in column 21.
Line 9936 takes its business kilometre share plus the equipment claim.
For a leased vehicle, Chart C uses the limits for the lease's starting
year and feeds row 28 to Chart A row 8 before the kilometre split.
The directed checks cross both passenger cost limits and the lease
limits, and use short fiscal periods and chosen claims.
[T2125 (25), Areas A and B and Charts A to C](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) · [Guide T4002, Chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html)

T776 uses the combined net rental income before CCA on amount 5 as
the deduction ceiling. Chosen claims reserve room first. Automatic
claims use the remaining room in entry order. Cases cover Classes 1,
3, 6, 8 and 12, separate buildings in the same class, a land addition,
and net rental income just below, at and above zero. The T776 amount
6 after CCA supplies T1 line 12600.
[T776 (25), Part 4, Areas A to C and F](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf) · [Guide T4036, Chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html)

The co-ownership check keeps the whole-property figures through 9369.
It rounds the signed share at amount 2 and deducts each owner's costs
once at 9945. With several groups, it combines gross 8299 for T1 12599
and signed amount 5 for the owner's CCA limit. Area A already holds
the owner's share. The checker also compares explicit 100% ownership
with the sole-owner entry.

Linked returns for two owners reconcile the whole gross and net figures
for each group and the signed shares within one cent per group. They
then reconcile the combined T1 12600 after both owners' expenses and
chosen CCA. The benefit checks use each owner's resulting net income.
[T776 (25), pages 1, 2 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf) · [Guide T4036, chapters 2 and 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html)

The default rental-sale check includes #258. Calculation A reallocates
gross proceeds between the building and the land needed to use it.
Area E subtracts building selling costs from the adjusted price before
applying the capital-cost cap. Costs can exceed the actual building
price up to and including the adjusted price. Area A column 5 takes
the capped proceeds, and column 7 determines recapture on 9947 or
a terminal loss on 9948 for an empty class. Area F carries the gross
adjusted land proceeds. Schedule 3 deducts each property's selling
costs from its own proceeds. The checker reconciles the CCA proceeds
and Schedule 3 result to net sale proceeds less the land basis.
Linked co-owners also reconcile their shares of the sale and T1 12600.
[T776 (25), Areas A, D, E and F](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf) · [Guide T4036, Calculation A](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html) · [Guide T4037, UCC definition](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) · [Schedule 3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf)

The oracle works T691 Part 1 rows 5 to 7 with rental CCA and the
rental-only taxable capital gain included.
A permitted positive rental CCA claim leaves row 7 at zero because
post-CCA net rent is nonnegative. The public comparison checks the
minimum-tax estimate or refusal within one cent, including with
business vehicle CCA or a lease, support and a prior non-capital loss.
The random and couple cases mix depreciation with equipment, income
and losses, prior losses, support, the workers benefit and OAS.
[T691 (25), Part 1 rows 5 to 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### Spousal-plan withdrawals and disability savings plans

T2205 Part 1 assigns the lesser of eligible RRSP withdrawals and
unused contributions to the contributor. Earlier attribution uses
contributions oldest first within each year's window. Part 2 uses
the room left after Part 1, limits the assignment to the RRIF excess,
and carries the remaining whole payment to line 11500 at age 65 or
line 13000 below age 65. Linked couples reconcile the copied amounts,
the two shares of each slip and total withholding through T1032.
[T2205 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2205/t2205-25e.pdf) · [T1032 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf)

RDSP box 131 enters T1 12500 and an eligible repayment enters 23200.
The checker removes the income and adds back the repayment on the
social benefits worksheets, Schedule 6 and the medical supplement
worksheet. It checks both tests for opening the 23500 worksheet and
adjusts each person's income for the two family benefits. Partner
amounts and the regular medical expense floor still use the full
reported net income.
[Federal Worksheet (25), pages 2, 3 and 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [Schedule 6 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) · [CRA line 23500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-23500-social-benefits-repayment.html)

### Federal benefits after filing

The #171 check runs by default. Use `--no-benefits` when comparing a
revision before #171. The separate July 2026 to June 2027 calculator
starts with the two 2025 line 23600 amounts. Its rates and payment dates
are in [2026-27-benefits.json](2026-27-benefits.json).

For CCB and its disability amount, the checker determines age and DTC
eligibility month by month, applies the two income thresholds, and
truncates fractional cents at the CRA example steps. The CGEB uses its
own child and claimant rules and rounds half up. The calculator
checks July lump sums, and keeps only the annual estimate when a
later change leaves a July lump payment uncertain.
[CCB calculations](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html) · [Child disability benefit](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/child-disability-benefit.html) · [CGEB chart](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payments-chart.html) · [Guide RC4210](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4210/canada-groceries-essentials-benefit.html)

The comparison covers every row, yearly amount, dated payment and
benefit status for these inputs. It also runs each request again with
the benefit entry omitted and compares the complete tax lines. A
tax refusal must leave the benefit result absent. The six benefit
fixtures run in both the fixture oracle and the engine comparison.
[CRA payment dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/benefit-payment-dates.html) · [CCB payment guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4114/canada-child-benefit.html)

### FHSA withdrawals and disability supports

The default run compares T4FHSA boxes 22 and 26 on T1 12905,
positive box 28 on 12906 and box 30 withholding on 43700. It
checks Schedule 15's deduction without counting a qualifying
withdrawal as income. Current taxable withdrawals can reduce an
excess contribution without changing the deduction limit. The
slip tests include reordering and splitting T4FHSA slips.
[Schedule 15 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s15/5000-s15-25e.pdf) · [CRA line 12905](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12905.html) · [CRA line 12906](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12906.html)

T929 E (24) is the edition listed by the CRA for the 2025
deduction. For a student, the oracle works line 23600 again
without the disability supports deduction, recalculating this
person's child care and social benefits repayments. It checks
T929's income, week and annual limits, the medical supplement
worksheet's row 9, and the effect of T691 row 55 on the minimum-tax
decision. The cases also combine both new entries with benefits,
business income and losses, and both returns of couples.
[CRA T929 form page](https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t929.html) · [5000-D1 (25), page 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [T691 (25), Part 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### Northern residents deductions

The default run checks T2222, T1 line 25500 and the minimum-tax
decision that uses T691 row 62. It checks the two zones, the cap
based on line 23600, the board and lodging reduction, the shared
travel limits and the least of the three amounts for each trip.
Taxable travel paid through T4 box 32 or T4A box 028 enters income
once. The cases check T4 boxes 31 and 33 and T4A boxes 116 and 124
without including those information amounts again. All six
northern residents fixtures run through both calculators.
[T2222 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2222/t2222-25e.pdf) · [CRA line 25500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25500-northern-residents-deductions.html)

Random and directed returns mix northern deductions with FHSA
withdrawals, disability supports, repayments, the workers benefit,
couples, losses, tuition and the separate benefit estimate. Directed
cases place the residency cap and minimum-tax result within one
cent of their limits. The checker also verifies the reminder for
someone who does not yet qualify and that deferring the claim
leaves every tax line unchanged.
[T2222 (25), pages 1 and 7–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2222/t2222-25e.pdf) · [T691 (25), Part 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### Farming income

The default run checks one sole-owner farm on T2042. It works the
receipt and expense lines, vehicle and equipment claims, both cash
inventory adjustments and the limit on business use of the home.
It carries gross income to T1 line 14099 and net income to line
14100 and T1 row 27. T4A box 048 for incidental custom work is
included once on T2042 line 9601, with any withholding on T1
line 43700. All six farming fixtures run through both calculators.
[T2042 (25), pages 2–7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) · [Guide T4002, income and expenses](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-4.html)

Farm cases mix wages and farm CPP with T2222, disability supports,
child care, the workers benefit, OAS repayment, prior losses, couples
and benefits. Directed cases check the optional inventory ceiling,
the break-even point and the minimum-tax decision. Cases also verify
the refusal for a loss remaining after inventory adjustments and
the request for missing inventory on a cash-method loss.
[Guide T4002, expenses and inventory](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-5.html) · [Guide T4002, farm losses](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html) · [Schedule 8, Parts 4 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)

### Stock options and mission pay

The default run compares T1212, the release included in T1 line
10100, box 43 on line 24400 and the option deductions on line
24900. The T4 benefit is already in box 14. The deferred release
counts as employment income for the workers benefit and T929.
The CPP and EI calculations still use slip earnings. Directed
cases check the non-capital-loss referral or reminder at the Form T1A
boundary and the minimum-tax decision from T691 rows 28–38 and 61.
[T1212 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1212/t1212-25e.pdf) · [CRA line 24900](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-24900-security-options-deductions.html) · [CRA line 24400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-24400-canadian-forces-personnel-police-deduction.html)

The six security-option and mission-pay fixtures run through both
calculators. Mixed returns include farm inventory and home costs,
vehicle expenses and depreciation, as well as northern residents,
OAS and EI repayments, foreign tax and prior losses.

## Farm machinery

The default run covers Classes 6, 8, 10, 12, 16 and 50 on
T2042 Areas A–D. It checks the full new cost and net sale proceeds
separately for a trade-in, combines multiple sales in a class,
and checks the short-year ceiling, chosen claim and closing UCC.
Recapture and terminal losses enter lines 9600 and 9790 before
inventory adjustments. Amount ii includes machinery, equipment and
vehicle claims, and line 9936 removes the personal vehicle share.

All six machinery fixtures run through both calculators. The random
and directed returns mix machinery with farm vehicles, home office
costs, inventory, rental losses, stock options, northern residents,
disability supports, child care, the workers benefit, OAS repayment
and couples. The minimum-tax check carries the farm result through
T1 line 14100 and checks the T691 decision at the cent boundary.
[T2042 (25), pages 3 and 5–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) · [Guide T4002, chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) · [T691 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

## Commissions, repayments, volunteers and wage-loss plans

The default run checks T4 boxes 42, 77 and 87 and the line 10130
wage-loss contribution entry. Box 42 stays in the original box 14
total. Box 77 goes to line 22900 separately from Form T777 and
GST370. The volunteer cases keep eligible pay on line 10105 or
move it to line 10100 for a federal volunteer claim. They check
the Saskatchewan first responder amount and both Schedule 6
election answers. The T778 earned-income calculation includes
line 10105. T929 uses taxable employment income.

The salary and commission cases check travel meals, commission
advertising and entertainment, home office and vehicle costs, the
uncapped sum on T777 row 17, and the commission cap on line 22900.
The GST rebate uses eligible costs actually deducted. Minimum-tax
cases exercise T691 rows 69–71 with a prior non-capital loss,
including one cent either side of positive minimum tax. Wage-loss
cases check the unused contributions against payments under the
plan and the separate earnings test for the medical supplement.

All six new hand-worked returns run through both calculators.
Random and directed cases also mix the T4 items with farm
machinery, stock options, northern residents, T929, child care,
the workers benefit, OAS repayment and couples.
[T777 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t777/t777-25e.pdf) · [Guide T4044](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html) · [CRA line 10100](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-10100-employment-income.html) · [CRA line 10130](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-10130-wage-loss-replacement-contributions.html)

## Current and earlier farm losses

The default run checks main-source and restricted farm losses after
the inventory adjustments and farm home office limit. T2042 line 9946
keeps the actual loss. T1 line 14100 takes the allowable loss, and
T1A Part 4 amount P records any restricted remainder. The checker
distinguishes that remainder from a separate loss to carry under
T1A Part 2.

Schedule 8 Part 5 uses the signed deductible business result when
the filer also reports employment income. The checks cover CPP
proration, zero earnings subject to self-employment contributions,
and the return to Part 3 for the employee amounts. A claim for an
earlier restricted loss goes to 25200, within both the available
balance and the current farm profit. The T691 check includes both
kinds of earlier losses and tests how much might be disallowed
for minimum-tax purposes.

All six farm-loss fixtures run through both calculators. Mixed
cases include machinery, inventory, interest, rental losses,
stock options, northern residents, disability supports, child
care, the workers benefit, OAS repayment and couples. They also
combine farm losses with box 77, box 87, wage-loss contributions,
moving expenses, GST370 and the commission amounts on T691
rows 69–77.
[Guide T4002, chapter 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html) · [T2042 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) · [T1A (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) · [Schedule 8 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)

## Allowable business investment loss

The default run checks the 2025 T1436 worksheet for line 21700.
It compares the gross loss on 21699, the unused prior deduction
on row 15, the reduction on row 17 and the half-rate deduction
on 21700, including a calculated zero for a full reduction.
The row 17 amount goes to Schedule 3 line 17800 before the
inclusion rate. Only taxable gains remaining on 12700 can
support an earlier net capital loss claim on 25300.

All six business investment loss fixtures run through both
calculators. The mixed cases cover gains and losses from
dispositions and T3 and T5 slips, current and earlier farm
losses, business and rental income, stock options, commissions,
northern residents, disability supports, child care, CWB and
couples. The cent-boundary cases include OAS and EI repayments
in T1A Part 2 and check T691 with and without a reclassified
capital loss.
[T1436 E (2025), pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1436/t1436-25e.pdf) · [Schedule 3 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) · [Guide T4037, chapter 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) · [T1A (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)

## Clergy residence deduction

The default check includes all six clergy fixtures and checks every
printed T1223 calculation row, the two month counts and T1 line 23100.
The entered clergy housing already included in T4 box 14 moves from
line 10100 to line 10400, including when a completed section B yields
a zero deduction. The checker keeps that amount with T4 pay for workplace
allocation and keeps the original Schedule 8 inputs. When row 7 equals
row 6, section B reaches zero on row 10.

Directed cases cover provided, owned or rented, and combined homes,
all part-month answers, the $10,000 cap on row 4 and the T777 limit
with and without another job. They also check line 28 of T1-M,
the earnings threshold for line 45200, the T1A employment source
and the minimum-tax decision after the add-back from T691 row 60.
Mixed cases combine the claim with business and farm home offices,
commissions, options, losses, northern residency, disability supports,
child care, benefit repayments, the workers benefit and the separate
family benefit estimates in both single and coupled returns.
[T1223 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1223/t1223-25e.pdf) · [CRA line 10400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-10400-other-employment-income.html) · [CRA line 23100](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-23100-clergy-residence-deduction.html)

## AgriStability and AgriInvest farm income

The default check covers T1163 and the T1175 tax worksheets for a
Saskatchewan sole owner. It includes cash and accrual entries, including
negative accrual Totals A and C, and checks both income and expense groups.
It rounds each printed amount to whole dollars. The vehicle charts retain
cents until running costs go to 9819 and financing goes to 9829.

T1175 current home expenses enter 9896 before the cash inventory adjustment.
Carried-in expenses enter 9940. If 9944 still shows a loss, the applicable
home expenses carry forward through 9934. Machinery recapture goes to 9575
and terminal loss to 9896. The ordinary farm loss restrictions then apply
to T1 line 14100. Fund 2 is checked separately on line 13000, with and without
a farm. The directed cases cover the cash box 048 bound and the accrual
reminder for fees reported in an earlier year. The program pages and payment
calculations are outside this check.
[T1163 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1163/t1163-25e.pdf) · [T1175 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf) · [AGR-1 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/agr-1/agr-1-fill-25e.pdf) · [Guide RC4060, chapter 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4060/rc4060-05.html)

## T4A fees reported in an earlier year

The default check covers box 020 on a commission business and box 048
on a business, profession or ordinary farm. A positive earlier amount
requires accrual accounting and matching slips. The fees still to be
accounted for are checked against T2125 sales or T2042 line 9601. The
separate T1163 accrual reminder is checked too.

When the same entries are accepted with and without the earlier amount,
the checker compares the complete set of form lines and benefit estimates.
It also checks when the CRA letter reminder appears. When all fees on a
slip were reported earlier, a separate comparison removes those fees
while keeping box 022 withholding and the other boxes.
[T4A (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf) · [Guide T4002, chapter 1](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-3.html) · [Guide RC4060, chapter 1](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4060/rc4060-03.html)

## Home, cottage and land sales

The checker covers Schedule 3 line 17900 boxes 1, 2 and 3 and the
365-day question and life events on lines 17905 and 17906. It checks
Section 1 of T2091(IND) for each designation. For boxes 2 and 3 it
also works the gain and exemption in Section 2, rounding line 23 once.
Each seller reports their own share. The linked cases reconcile the
two sellers' proceeds and designation for the same home.

The checks include the separate $1,000 proceeds and basis floors on
undesignated personal sales, personal losses that contribute zero,
and investment land losses that offset other gains. Only the gain
left after the exemption enters Schedule 3. The existing comparisons
carry it through tax, OAS repayment and family benefits.
[T2091(IND) (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2091ind/t2091ind-25e.pdf) · [Schedule 3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) · [Guide T4037, chapters 2 and 6](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html)

## Joint investments

The checker uses the owner's entered share of each slip box and
transaction. Code 2 on a T5 or T3 and the manual joint marker give
the same amounts. The marker also covers foreign income, Canadian
dividends and interest without a slip, and sales. Joint Canadian
interest can be reported without the joint investment confirmation.

For shares that also pass as sole-owner entries, the checker removes
the joint markers and compares the complete form lines and benefits.
The one-cent rounding controls distinguish joint slip boxes from
sole-owner boxes. Linked couples allocate each issuer's odd cents
once and reconcile all slip boxes and the worksheet amounts they
feed.
[T5 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf) · [T3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t3/t3-fill-25e.pdf) · [Guide T4015](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4015/t5-guide-return-investment-income.html) · [CRA line 12100](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12100-interest-other-investment-income.html)

## Homes received from a spouse or partner

The rollover checks combine the transferor's qualifying or designated
years before the transfer with the seller's designations from the
transfer year onward. T2091 uses the original purchase year. For
boxes 2 and 3, line 10 uses the sum of the carried cost and the
seller's own basis. Box 1 can be checked with both costs omitted.

Schedule 3 line 17905 instead uses the seller's first actual
ownership. The controls cover short holds, a second designation in
the sale year, a transferor's purchase before the seller was born,
and a living transfer with an unresolved attribution question.
Linked couple returns include a sale received from a prior partner.
[Folio S1-F3-C2, paragraphs 2.69–2.72](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c2-principal-residence.html) · [T2091(IND) (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2091ind/t2091ind-25e.pdf) · [Schedule 3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf)

## Reviewing an engine revision separately

Use a detached disposable worktree when the engine revision is separate
from the checker branch. Choose a revision that supports the enabled parts
and run from the checker checkout with dependencies installed.

```sh
mixed_review_dir=$(mktemp -d)
git worktree add --detach "$mixed_review_dir/engine" origin/main
ln -s "$PWD/node_modules" "$mixed_review_dir/engine/node_modules"
cp tools/mixed-check/{2025-sk.json,2026-27-benefits.json,benefits.py,cases.py,engine-batch.mjs,oracle.py,run.py} "$mixed_review_dir/engine/tools/mixed-check/"
(cd "$mixed_review_dir/engine" && python3 tools/mixed-check/run.py --engine-ref HEAD --report "$mixed_review_dir/report.json")
```

The Schedule 8 controls check the form part for severance-only T4s, withheld
CPP, explicit zero box 26 and a business loss. Five one-cent sweeps span
$3,500.00 through $3,501.00 with a full or partial year, or with a missing
election, a separate business election month or a disability pension.
An employer election month without pay leaves the month-dependent rows
blank when the business has a loss or breaks even and the CPP is certain.
Round 43 checks that a transferor or other working CPP pensioner can
leave the employment election blank when every T4 shows zero in box 26,
CPP and CPP2 deducted are zero, and there are no business sources. Those
cases leave Schedule 8 Part 2 blank. Directed controls keep the existing
requirements at a blank box 26, a one-cent contribution, or an active
sole business, farm or partnership. [2025 Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)

## CPP disability pension and work

Round 44 adds a separate random stream for T4A(P) box 21. The oracle
uses Schedule 8 Part 2(b) for the months and the printed table for the
limits. Parts 4 and 5 prorate the net business income, including farm
and partnership amounts. Part 3 uses the pensionable earnings already
printed in box 26, with box 14 as a fallback only for a blank box 26.
The directed cases cover all 12 counts, actual CPP and CPP2 refunded,
age 18 and 65, retirement and QPP or earlier-year uncertainty, and blank
box 21 above and below the point where contributions can change. They
also check the separate effects of pension income and CPP deductions
on child care, disability supports, the workers benefit, the medical
supplement and the separate benefit estimate.

Round 45 adds losses, small profits, both CPP benefits on one slip and
T4s with deductions but no wages. With no wages or pensionable pay, the
oracle can give an estimate with the count omitted when every possible
count gives zero CPP payable. Condition (g) fixes the count at zero for
someone already 70 at the start of the year. A positive profit with both
benefits in the year someone turns 65 before December can require a
separate basic exemption calculation. The checker recognizes an
independent CPP stop on pay when another form also requires a stop.

The report lists the approved exception for a conservative engine
stop on $3,500.01 through $3,500.05 of net self-employment earnings,
with no pensionable pay and the same amounts at every plausible month
count. It counts `CPP_QPP_DISABILITY` with box 21 blank and
`CPP_DISABILITY_RETIREMENT` with box 21 filled and both benefits
separately. The report preserves each return, the oracle's T1 amounts
and the engine's stop reason. Estimates still have every applicable
amount compared, and a stop at or below $3,500.00 still fails when CPP
is certain. [Schedule 8 (25), Parts 2–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf#page=3) · [T4A(P) box 21](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4a-p-statement-canada-pension-plan-benefits.html)

## Workplace allocation and slip checks

The checker applies the declared share of line 22900 to T1-M row 28, validates the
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
low income. RRIF slips also have their own split check. A split of a mixed
pension slip is equivalent only if its separately rounded T1032 row 35
withholding is unchanged. The all-zero transformation also covers business,
GST370 and pension splitting. Blank and explicit zero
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
- Pension splitting and children, checked December 24, 2026 from the saved 2025 forms and Saskatchewan guide. [T1032](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf), [Schedule 5, pages 2–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf), [SK428 and 5008-PC](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan.html), [Schedule SK(S2)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s2/5008-s2-25e.pdf)

The default run covers Saskatchewan residents with listed children or
with no dependants, including child care and Canada workers benefit
claims with children. It uses the supplied claim confirmations. The
Saskatchewan active families benefit remains outside the estimate. The scope covers invented
inputs, selected refusals and separate checks with known workplace allocation
or rental carrying charges. T691 Part 1 row 7 is the lesser of rental CCA
plus deductible carrying charges and the rental loss after any rental-only
taxable gains. The checker uses an upper bound when the exact charges are
unknown. If the bound cannot rule out minimum tax, the person needs to enter
the charges before the worksheet can be shown. The fixture check
includes exact worksheet ratios. Slip invariants cover status and displayed
line values. Wording, source references, reminders, eligibility facts and the
full set of input shapes are outside this check.

The oracle builds the T1 income rows before deductions, applies EI and OAS
repayment between 23400 and 23600, then calculates taxable income and credits.
T2125 and pension income populate income before Schedule 8 and the net income
calculation. The partner's income enters the partner credit and benefit
worksheets. GST370 stays in Step 6.
