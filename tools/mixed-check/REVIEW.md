# Independent mixed-return review

## December 24, 2026 · ten parts after #105, #109 and #110

Reviewed the engine and rates at `4c3c9a8f0c7feeed19e6bdaaae46ed1737014cbb`.
The calculator matched all **27,583** amounts, counts and ratios on **308**
hand-worked returns. The new arithmetic and directed cases were written from
the 2025 CRA forms and compared before reading the engine calculation code.
Both type checks and all **3,164** repository tests passed.

The mixed run used seed `20251223`, eight workers and 750-return batches. It
checked **12,911 base returns** in **60.54 seconds**, with **4,310,582** shared
row comparisons in the first complete run. The expanded run added 480
randomized senior boundary cases and 48 randomized minimum tax boundary
cases within the same 12,911 base returns. It checked **4,275,763** shared
values in **116.78 seconds** under concurrent host load. The expanded run
matched all base amounts and refusal statuses. The checker exited **1**
because **213** all-zero transformations changed the displayed worksheet.
An additional run with seed `423` checked 500 random returns and the same
911 directed and control returns. It matched 346,694 shared values and all
statuses, with ten more instances of the same display change.

| Cases | Estimates | Unsupported | Invalid |
| --- | ---: | ---: | ---: |
| Random mixes | 10,760 | 1,240 | 0 |
| Directed boundaries | 708 | 156 | 4 |
| Refusal probes and controls | 3 | 22 | 3 |
| Known workplace allocations | 5 | 3 | 0 |
| Directed transformation bases | 5 | 1 | 0 |
| Rental carrying-charge bound | 0 | 1 | 0 |
| **Total** | **11,481** | **1,423** | **7** |

### Random coverage

Each of the 12,000 random returns used at least three parts. All 74 ages
from 17 to 90 appeared, with 50 to 994 returns per age.

| Part | Returns | With OAS |
| --- | ---: | ---: |
| Moving | 7,678 | 2,582 |
| EI | 8,095 | 3,028 |
| T5007 | 8,186 | 3,048 |
| Tips | 8,182 | 3,060 |
| Capital gains | 7,598 | 2,568 |
| Student T4A | 7,628 | 2,510 |
| Employment expenses | 7,619 | 2,553 |
| RRSP withdrawals and retiring allowances | 7,688 | 2,575 |
| Rental | 7,665 | 2,543 |
| OAS | 4,125 | — |

Across the completed oracle ledgers, there were 2,068 EI repayment charts,
2,048 positive EI repayments, 1,010 positive OAS repayments and 445 with both.
The OAS ceiling bound 725 cases. Box 20 reduced line 23400 in 1,334 cases, and
575 deducted federal supplements at 25000. There were 63 completed ledgers
within two cents of $82,125, 92 within four cents of $93,454 before EI, and
73 within four cents after EI. The directed cases crossed $82,125 with
several 30% slips and line 23400 reduced by a deduction, and crossed $93,454
with and without EI reducing worksheet row 15 below the base.

Federal age amounts were full, partial and zero in 2,124, 2,712 and 1,275
senior ledgers. Saskatchewan counts were 1,928, 1,666 and 2,517. There were
79 and 83 cases within four cents of the federal phase-out start and end,
and 71 and 91 cases for the Saskatchewan endpoints. Schedule 8
covered every count from zero through twelve months at ages 65–70, both in
the full group and in the CPP retirement pension subset. The pension counts
from zero to twelve months were 487, 160, 119, 116, 101, 118, 119, 106, 124,
118, 113, 137 and 953.

There were 2,420 positive workers benefits, 889 donation claims above the
limit and 2,999 positive medical supplements, 690 at $1,504. All five federal
and all three Saskatchewan brackets were reached. The first CPP band, second
CPP band and EI earnings reached their applicable maximums 3,471, 3,224 and
5,042 times. The directed minimum tax sweeps reached one cent below regular federal tax
81 times, equality 74 times and one cent above 80 times. Of those, 20, 14 and
20 included OAS, respectively. The random cases reached those minimum tax
points 19, 13 and 16 times. Cases with stated new-workplace expense and
tip shares reached completed oracle ledgers 3,097 and 3,432 times, respectively.

### Display and order differences

- All 1,089 order, 1,088 empty-part and 1,090 equivalent split checks passed.
  The directed cases included reversing two nonempty 30% T4Es above the limit
  and splitting a 30% T4E below the limit with OAS. The single all-zero 30%
  T4E and zero-proceeds disposition checks also passed. The checker accepted
  7,712 blank-versus-zero row changes across 984 all-zero returns and one zero
  disposition. The correct monetary contribution of every such row is $0.00.
- Adding an all-zero T4A(OAS) changed 1,491 nonzero worksheet row occurrences
  across 213 of the 1,089 all-zero-part checks. In 78, there was no EI income
  either and the worksheet should be blank. The smallest OAS-only threshold
  example is $93,454.01 of interest and $0.00 on the OAS slip. The engine
  displays $93,454.01 on worksheet rows 6, 11 and 15, $93,454.00 on row 16,
  and $0.01 on row 17. These entries should be omitted because neither
  worksheet trigger applies. Row 19 and T1 23500 contribute $0.00, T1 42200 is
  blank and the balance is unchanged. The engine treats records for zero
  benefit lines as an instruction to calculate the worksheet. [Federal Worksheet, line 23500](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- The other 135 worksheet changes had positive EI income and line 23400
  above the EI threshold. The Federal Worksheet calls for the calculation
  under its EI trigger and the
  T4E instructions also allow transferring the slip result directly when no
  OAS is payable. With $82,125.00 of interest and $0.01 of EI at 30%, adding
  a zero OAS slip makes the engine display $82,125.01 on rows 6, 11 and 15,
  and $93,454.00 on row 16. The correct EI chart row 4 and T1 23500 are $0.00,
  with $17,478.35 owing either way. In 64 of the 135 cases, one or more of
  rows 7, 10, 20 and 21 additionally showed the positive EI repayment already
  included in the estimate. This is a difference in the displayed calculation
  path. [T4E chart](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf) · [CRA line 23500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-23500-social-benefits-repayment.html)
- The initial comparison incorrectly predicted rental loss carryovers in 42
  cases. The oracle's T1A calculation omitted 11300 and 11400 from other income
  and omitted the OAS recovery on 23200 from amount E. A one-cent rental
  loss and one cent of taxable OAS or CPP give $0.01 at both C and F, and
  $0.00 at G. The engine correctly gave an estimate. If a one-cent OAS
  recovery absorbs the pension income, E is $0.01 and G can be $0.01. The
  directed case also supplies one cent of workers' compensation, which
  enters both income and loss columns through 14700 and 25000. The engine
  correctly refuses that carryover. The initial run also exposed generator
  omissions for required slip fields and under-18 dividend and disability
  scope. The generator now exercises age 17 with eligible entries and the
  oracle screens the Schedule 8 exemption for a retirement start at age 60.
  [T1A, Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)

### Refusal judgments

| Engine outcome | Count | Judgment |
| --- | ---: | --- |
| Several nonempty T4Es at 30% | 88 | Correct under #110 above $82,125 on line 23400. The chart is inactive at and below the limit. The scope rule also stops known answers, as described below. |
| Federal supplements deduction | 141 | Correct scope stop. The additional CRA line 25000 chart can calculate a deduction above the threshold. |
| CPP pension started | 300 | Correct scope stop under the Schedule 8 Part 2 note where the CRA may prorate the exemption. The directed case with explicit zero pensionable earnings gets an estimate. |
| CPP disability with pay, CPP death benefit, negative OAS pension | 1 each | Correct scope stops for, respectively, Schedule 8 Part 2 condition (b), T4A(P) box 18 reporting, and a negative taxable OAS slip requiring review. |
| Moving expense and CPP allocation | 324 and 332 | Correct scope stops where T1-M row 29 changes across possible row 28 amounts or row 28 could be negative. Supplying the right expense share resolves all four known workplace cases. |
| Negative moving income | 8 | Correct scope stop. Even the best supported allocation leaves T1-M row 28 below $0.00 in these cases. |
| T691 minimum tax owed, rental minimum tax bound | 20 and 139 | Correct under scope. T691 Part 5 row 11 is positive using the applicable calculation or the rental carrying-charge upper bound. A directed rental loss of $0.01 involves no carrying charges, so the real row 7 add-back is $0.00 and Part 5 row 11 is $0.00. The conservative upper bound makes row 11 $0.01 and stops an otherwise calculable estimate. |
| Rental loss carryover | 51 | Correct scope stop. Total income is negative in 21 cases and T1A Part 2 indicates a potential loss to carry in 30. |
| T4E, T5007, T4A and T4RSP flags | 5 | Correct scope stops for unsupported boxes, a T5007 reporting decision, or unconfirmed T4RSP conditions. |
| Other scope stops | 11 | Correct for the cases flagged for rental conditions, the moving conditions, distance and purchase costs, tips, T777 conditions and vehicle reimbursements, gains, business income, a retiring allowance transfer and the part-time scholarship disability exception. |
| Invalid inputs | 7 | Correct for excess new-job pay, expenses and tips, excessive personal rental expenses, scholarship allocation, and HBP and LLP withdrawal limits. |
| CWB full-time study conflict | 1 | Correct scope stop for eight full-time months and no eligible dependant. Schedule 6 uses the 13-week test. |

The high-income supplements control puts $0.01 on 14600 and $93,454.01 on
23400. EI repayment of $0.30 brings worksheet 23500 row 15 to $93,453.71.
Line 25000 uses its own worksheet row 9 of $93,454.01, so BrightTax correctly
applies the agreed scope stop. CRA's second chart gives **$0.01 on 25000**
in this case. [CRA line 25000 calculation chart, rows 1–10](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25000-other-payments-deduction.html)

With two $0.01 regular benefits at 30% and $82,125.01 on 23400, chart row
4 rounds to **$0.00** for either slip. BrightTax still refuses by policy.
In the withholding-only example, line 23400 is $82,125.02, one slip has
$0.02 in box 15 and the second has only $0.01 of withholding, both at 30%.
The second slip has no box 15 amount to repay. The first chart row 4 and
T1 23500 and 42200 should each be **$0.01**, T1 43700 is **$0.01** and the
balance is **$17,478.35**. The current refusal is broader than the CRA
condition. The control with the withholding-only slip at 0% gave those
amounts. The checker applies the agreed scope for multiple 30% slips.
[CRA line 23500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-23500-social-benefits-repayment.html) · [T4E chart](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf)

The four workplace answers restored the exact T1-M rows 28–30 and balances
for the known facts. For a one-cent old-workplace legal fee with $10,000.00
of new-workplace pay and $65.00 of enhanced CPP, supplying zero on the new
workplace expense field gives $9,935.00 on both rows 28 and 29. The EI chart
then rounds its one-cent excess to zero and the correct balance is $17,869.51.
With no new-workplace T4 pay, rows 28 and 29 are $0.00 and $1.00 of
eligible costs carries forward in the directed cases. Row 28 uses only pay
from slips under the printed instruction. The CRA folio
describes the statutory limit more broadly as employment income at the new
location. The run follows the printed form and documented project scope.
[T1-M, page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1-m/t1-m-25e.pdf) · [CRA Moving Expenses folio](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c4-moving-expenses.html)

Exact pension proration for recent starters or disability-with-pay and CPP
allocation between workplaces depend on facts outside these entries. Coverage
is limited to the sampled slip shapes and calculations. Wording and reminders
were outside the review. For rental AMT the checker uses the project's upper
bound where exact qualifying carrying charges are unavailable. The public
entry point exposes the AMT decision without the individual T691 amounts.
Self-employment, private pensions and partner calculations are upcoming.

## December 24, 2026 · nine parts after #98, #99 and #103

Engine and rate files checked at `2314a61d2bef344b1bbe2c6b8a599deebb082ea6`,
the join of main with the #103 fix. The new oracle and generated cases were
written from the 2025 CRA forms and run before opening the engine calculation
code. All **26,663** recorded amounts, counts and ratios on **300 hand-worked
returns** matched, including all seven rental returns. A separate comparison
with known carrying charges also matched the **140** T691 amounts in the rental
fixtures' notes. Both type checks and all **3,050** existing tests passed.

The seeded run (`20251223`, eight parallel batches at a time) compared **12,435
base returns** and **4,013,139 shared line values** in **51.05 seconds**. It exited **0** with zero
checked amount, status or invariant differences.
Changing only the expected T1 row 167 by one cent in a separate runner check
produced one discrepancy and exit 1.

| Cases | Estimates | Unsupported | Invalid |
| --- | ---: | ---: | ---: |
| 12,000 random mixes | 10,027 | 1,973 | 0 |
| 405 directed boundaries | 290 | 113 | 2 |
| 22 refusal probes | 0 | 19 | 3 |
| 4 known workplace cases | 1 | 3 | 0 |
| 3 directed transformation cases | 3 | 0 | 0 |
| 1 known carrying-charge case | 0 | 1 | 0 |
| **Total** | **10,321** | **2,109** | **5** |

### Random part and pair counts

Each random return has at least three parts. The last two columns count
co-occurrence with #98 and #99.

| Part | Returns | With #98 | With #99 |
| --- | ---: | ---: | ---: |
| Moving | 8,067 | 5,718 | 5,685 |
| EI | 7,997 | 5,672 | 5,638 |
| T5007 | 8,034 | 5,699 | 5,654 |
| Tips | 7,875 | 5,606 | 5,608 |
| Capital gains | 8,010 | 5,678 | 5,682 |
| Student T4A | 8,068 | 5,690 | 5,704 |
| Employment expenses | 8,045 | 5,708 | 5,676 |
| RRSP withdrawals and retiring allowances (#98) | 8,010 | — | 5,661 |
| Rental income (#99) | 7,989 | 5,661 | — |

Across cases that reached the calculations, 5,021 had a rental loss absorbed
by other income after deductions. There were 3,182 taxable RRSP withdrawals
with an HBP or LLP shortfall, 1,428 EI repayment charts, 1,427 positive EI
repayments and 5 cases within two cents of $82,125. There were 2,919 positive
workers benefits, 975 cases over the donation limit and 3,273 positive medical
supplements, 940 at the $1,504 maximum. Moving costs carried forward in 2,033
cases and home office costs in 1,148. Every federal and Saskatchewan bracket
was used. CPP reached the first and second earnings caps in 4,192 and 3,769
cases, and EI reached its earnings cap in 4,708. The directed minimum-tax
sweeps included 61 cases one cent below regular federal tax, 60 at equality,
and 60 one cent above. The sweeps included rental losses with enough eligible
interest to reach the full add-back, a rental profit, and a return without rent.

### Slip and worksheet checks

The 1,018 slip-order, 1,018 empty-part, 1,018 all-zero-part and 1,019 split-slip
checks preserved amounts and status. The directed split includes two slips
whose sum is exactly $60,000 on Schedule 7 line 24700 and $10,000 on line 26300.
The directed zero-dollar 30% T4E retained the estimate. Blank and zero differed
in 442 all-zero-part checks and one zero-disposition check. There were 2,008
affected rows across T1 13000, 14400, 14500, 14700, 25000, 25700, 43700 and
Schedule 3. The right monetary contribution in each case is $0.00.

The engine prints T776 amounts 3–5 as carry-throughs of 9369 for a sole owner.
The hand-worked returns carry that figure through to amount 6 directly. With
$0.01 of rent and no expenses, the carried amount, 9946 and T1 12600 are all
$0.01. The CRA directs co-owners to use amount 2 and line 9945. The oracle compares
the displayed sole-owner carry-throughs. [T776 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf) · [T4036, Chapter 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html)

The report also lists optional worksheet rows present only in the oracle.
T2204 row 11 is the Quebec premium calculation and should be blank in this
scope. Schedule 11 rows 2 and 21–23 apply only when claiming the training
credit or transferring tuition, respectively. Schedule 15 Steps 2–3 can be
skipped on the zero-contribution returns in this run. With no medical expenses
the public result also leaves the federal medical calculation on T1 rows
108–109 and the Saskatchewan calculation on SK428 rows 44, 46 and 47 blank.
The medical claim in these cases is $0.00. The initial oracle also filled
Schedule 6 Step 2 at exactly $37,742 of net income. The form stops at equality
and the correct basic CWB is $0.00. The oracle now leaves those rows blank.
[T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf) · [Schedule 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf) · [Schedule 15](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s15/5000-s15-25e.pdf) · [Schedule 6, page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf)

### Refusals and exact form results

**One conservative rental minimum-tax refusal.** With $12,000.00 of rent and
$12,000.01 of qualifying repairs, T776 9946 and T1 12600 are −$0.01. In the
directed case `one-cent rental loss with no carrying charges`, there is no
CCA or carrying charge, so T691 Part 1 row 7 is **$0.00**. Minimum and regular
federal tax are both **$61,357.76**, Part 5 row 11 is **$0.00** and the balance
from the regular calculation is **$93,814.14**. The project uses the full loss
for row 7, which here makes Part 5 row 11 **$0.01**. The engine correctly
follows the issue #99 policy to stop with “may apply”. The known form facts
would allow the estimate. The other 93 rental minimum-tax refusals and all 17
ordinary minimum-tax refusals had a positive Part 5 row 11 with the specified
charges. [T691 Part 1 row 7 and Part 5 row 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [Issue #99](https://github.com/rp6186030/canadian-tax-engine/issues/99)

**One T4E over-refusal.** Two nonempty 30% T4Es, each with $0.01 in boxes 14 and
15, give T1 23400 of **$0.02** with no other entries. The repayment chart starts
above $82,125. T1 23500, 42200 and the balance are
**$0.00**. The refusal follows the documented multiple-slip gate. A second
slip with zero amounts leaves the estimate available. [T4E repayment chart](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf)

| Remaining reason | Returns | Judgment |
| --- | ---: | --- |
| Moving expense or CPP allocation | 1,902 | Correct given the available entries (1,766 expense, 136 CPP). T1-M rows 28–29 can change with the workplace allocation, or a possible amount on row 28 is negative. The two former-job fee witnesses still have exact balances of $17,869.51 and $2,830.01 when the workplace fact is supplied independently. The same public input as the $2,830.01 case gives $2,855.01 if the fee belongs to the new workplace. |
| Rental loss and negative total income | 34 | Correct scope stop. With $1.00 of T4RSP income, $1.00 of gross rental income and $2.01 of insurance, T776 9946 is −$1.01 and T1 15000 is −$0.01. |
| Rental loss and positive T1A non-capital loss | 44 | Correct scope stop. Add $0.91 of T5007 assistance to the preceding inputs. T1 15000 becomes $0.90 and 25000 becomes $0.91, leaving $0.01 on T1A Part 2 amount L. A separate case with $1.00 of T4RSP income, a $0.99 rental loss and a $0.02 RRSP deduction also leaves $0.01 on amount L. |
| HBP or LLP withdrawal above the limit | 2 | Correct slip rejection. The two-slip Schedule 7 Part E totals were $60,000.01 at line 24700 and $10,000.01 at line 26300. The issuer reports excess in T4RSP box 22. |
| Rental personal portion | 1 | Correct input rejection. T776 line 9949 was $0.02 against $0.01 on amount A. |
| T4RSP stopping box or unconfirmed conditions, T4A box 028 self-employment, retiring allowance transfer, rental conditions | 5 | Correct project scope stops. The probes leave the T4RSP p. 2 treatment, T4A self-employment lines, Schedule 7 transfer treatment or T776 eligibility outside the confirmed coverage. |
| Other flagged slips or unconfirmed conditions | 6 | Correct scope stops, one each for T4E, T5007 and T4A slip flags and the moving, tips and employment expense confirmations. |
| Moving distance, purchase and excess new-workplace pay | 3 | Correct. T1-M row 3 was 39.9 km. A purchase expense lacked a sale because of the move. New-workplace T4 pay exceeded T1 10100 by $0.01 in the pay probe. |
| Unconfirmed capital-gains eligibility and over-allocated scholarships | 2 | Correct. The Schedule 3 facts were unconfirmed. The allocation exceeded T4A box 105 by $0.01 in the scholarship probe. |
| Vehicle reimbursements, full-time study and part-time disability exception | 3 | Correct. T777 reimbursements exceeded the allocable amount by $0.01. Eight full-time study months and no eligible dependant exclude CWB. The special part-time disability scholarship calculation lies outside the supported scope. |

The first run's status flags came from missing required fields in 11 synthetic
directed inputs and the runner's mapping for two withdrawal-limit field errors,
75 rental-loss stops and 93 rental minimum-tax stops. The final run supplies
the fields and verifies the public codes or fields for those expected results.

### Limits of this check

The engine comparison checks the public T691 refusal boundary. The independent
calculator also checks the intermediate rows
from known carrying charges. Workplace attribution, exact carrying charges,
prior-year HBP and LLP facts, and the T4RSP address or spouse checkboxes require
facts beyond these entries. Validation and overflow branches, slip boxes and
unsupported tax situations were sampled. Checklist wording and sources were
outside the comparison. The runtime report lists coverage and reproducible discrepancies.
[Runner README](README.md)

## December 23, 2026 · original seven-part review

Engine reviewed at `d54e634bb510a6573fad0c3a57d266cac6f2fe58` on December 23, 2026.
The random seed was `20251223`. The checked-out engine and rate files matched
that revision exactly.

- All 25,032 amounts, counts and ratios on 286 hand-worked returns matched the
  independent Python calculator before the engine comparison.
- Of 12,000 random returns, 10,964 produced estimates and 1,036 correctly
  stopped for an unknown moving-deduction allocation. All estimates matched
  across shared rows through T1 row 167 and the refund or balance.
- Of 340 targeted threshold returns, 237 produced matching estimates and 103
  correctly stopped for minimum tax. Twelve minimum-tax profiles included
  53 cases one cent below owing, 50 at zero and 55 one cent above owing.
- Sixteen refusal probes, four known workplace-allocation cases and two
  additional property checks brought the total to 12,362 base returns and
  **4,266,045 shared line comparisons**. The three monetary
  discrepancies were all in the known workplace cases below.
- The run took 40.4 seconds with eight workers. Both type
  checks and all 2,894 existing tests passed.

## Random part coverage

The diagonal shows returns containing each part. The upper triangle shows
returns containing both parts.

| Part | Moving | EI | T5007 | Tips | Gains | T4A | Employment |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Moving | 8,533 | 6,313 | 6,327 | 6,335 | 6,272 | 6,294 | 6,273 |
| EI |  | 8,611 | 6,335 | 6,376 | 6,351 | 6,312 | 6,329 |
| T5007 |  |  | 8,640 | 6,371 | 6,354 | 6,350 | 6,360 |
| Tips |  |  |  | 8,612 | 6,295 | 6,316 | 6,371 |
| Gains |  |  |  |  | 8,555 | 6,259 | 6,317 |
| T4A |  |  |  |  |  | 8,596 | 6,365 |
| Employment |  |  |  |  |  |  | 8,640 |

Across independently calculated cases, 1,461 reached the EI repayment chart,
1,843 reduced the basic personal amount, and 1,042 submitted donations above
their limit. There were 3,793 positive workers benefits and 3,725 positive
medical supplements, including 1,072 at the $1,504 maximum. Moving costs carried
forward in 3,119 cases and home office costs in 1,468. EI insurable earnings
reached the cap in 4,701 cases. The first and second CPP earnings bands reached
their caps in 4,191 and 3,743 cases. Every regular federal and Saskatchewan
bracket was used.

## Monetary differences

**Line 22900 can be allocated to the wrong workplace on T1-M row 28.**
The form subtracts only deductions related to income at the new workplace.
BrightTax treats all expenses on T1 22900 as new-workplace expenses whenever all
T4 pay is from that workplace. The input can represent legal fees incurred in
2025 to collect wages from a former employer even if that employer paid nothing
in 2025. The fees remain deductible on T777 row 1 and T1 22900. They do not belong
in T1-M row 28. [T1-M (25), page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1-m/t1-m-25e.pdf) · [T4044, chapter 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html)

The smallest monetary witness uses $10,000.00 of new-workplace T4 pay, $65.00
of enhanced CPP, $9,935.00 of moving expenses, a $0.01 old-workplace legal fee,
$81,825.02 of interest and $300.00 of regular EI at a 30% repayment rate.
T1-M rows 28 and 29 should both be **$9,935.00**. BrightTax reports
**$9,934.99**. T1 23400 should be **$82,125.01**, so the $0.01 excess on the T4E
chart produces **$0.00** repayment after rounding. BrightTax produces
**$82,125.02** on T1 23400 and **$0.01** on chart row 4, T1 23500 and 42200.
Net income after repayment is the same. The correct balance is **$17,869.51**
and BrightTax shows **$17,869.52**. [T4E (25), repayment chart](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf)

With a $100.00 old-workplace legal fee, $10,000.00 of moving costs and $30,000.00
of interest, T1-M rows 28 and 29 should still be $9,935.00. BrightTax reports
$9,835.00, moving the carryforward from the correct $65.00 to $165.00 and the
balance from the correct **$2,830.01** to **$2,855.01**. The same inputs with the
$100.00 fee actually incurred for the new workplace agree with BrightTax. The
distinction is a fact about the fee that the entry does not capture.

A related worksheet error occurs when T4 pay is split and the deduction is
insensitive to the allocation. The engine chooses the maximum possible deduction
for row 28 and prints that endpoint as net income. With $1,000.00 T4 pay at each
location, $100.00 of office supplies for the old workplace, no enhanced CPP and
$100.00 of moving costs, row 28 should be **$1,000.00**. BrightTax shows
**$900.00**. Row 29 is $100.00 under either allocation. Both balances are zero.
This behavior follows the project decision in issue #94, but the worksheet value
is incorrect when the expense belongs to the old workplace.
[T1-M (25), rows 28–30](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1-m/t1-m-25e.pdf) · [Issue #94](https://github.com/rp6186030/canadian-tax-engine/issues/94)

## Slip order, empty entries and splitting

All 1,087 sampled eligible returns kept the same result under the slip-order,
empty-part and aggregate-preserving split transformations. Canonical zero
entries preserved the tax amounts and estimate status in all 1,087 cases.
In **654**, the ledger added explicit zero rows where the return previously
left those fields blank. The affected rows were T1 11900, 11905, 13000, 14400,
14500, 14700, 25000 and 25700. A separate zero-proceeds, zero-basis disposition
added 11 zero Schedule 3 rows. The correct contribution in every case was $0.00
and the balance or refund was unchanged.

**A zero-dollar T4E with a 30% code can suppress a valid estimate.** With
T1 23400 of $10,003.03, one actual 30% T4E and one zero-dollar 30% T4E, the
repayment chart does not apply. T1 23500 and 42200 should both remain $0.00 and
the refund should remain **$2,996.87**. BrightTax instead refuses with
`T4E_MULTIPLE_REPAYMENTS`. That is the documented unconditional project gate
and an over-refusal for the form facts in this case.
[T4E (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf) · [Issue #56](https://github.com/rp6186030/canadian-tax-engine/issues/56)

## Refusals

| Reason | Count | Judgment for the cases exercised |
| --- | ---: | --- |
| `MOVING_EXPENSE_ALLOCATION` | 910 | Correct refusal given the inputs. The allowable deduction differs across possible workplace shares of CPP and T777 expenses. |
| `MOVING_CPP_ALLOCATION` | 126 | Correct refusal given the inputs. The allowable deduction depends on the enhanced CPP share. |
| `MINIMUM_TAX_OWED` | 103 | Correct. Independent T691 Part 5 row 11 is positive. |
| `T4E_MULTIPLE_REPAYMENTS` | 2 | Both appeared below $82,125, one with two positive regular-benefit slips and one with an added zero-dollar slip in the invariant check. Project policy explains both refusals. The CRA chart is inactive and the correct repayment is $0.00 in both. |
| `T4E_STOPPING_BOXES` | 1 | Correct scope refusal. The flag identifies an unsupported or unexplained slip box or code. |
| `T5007_BOX11_REVIEW` | 1 | Correct scope refusal. The supplied answer leaves the person who must report box 11 unresolved. |
| `T4A_OTHER_BOXES` | 1 | Correct scope refusal. The supplied slip flag identifies an amount outside the four supported boxes. |
| `MOVING_CONDITIONS` | 1 | Correct scope refusal. The applicable conditions were unconfirmed. |
| `MOVING_DISTANCE` | 1 | Correct. T1-M row 3 was 39.9 km and the minimum is 40 km. |
| `MOVING_PURCHASE` | 1 | Correct. The old home was not sold because of the move, so the purchase cost was ineligible. |
| New workplace pay exceeds T4 pay | 1 | Correct input rejection. The unsupported excess was $0.01 and only T4 pay was supplied for this workplace. |
| `MOVING_NEGATIVE_INCOME` | 1 | Appropriate review stop under the documented scope. T1-M row 28 computed to -$0.01 with the indicated deductions. |
| `TIPS_CONDITIONS_NOT_MET` | 1 | Correct scope refusal. The supplied answer did not confirm the applicable wage and election facts. |
| `EMPLOYMENT_EXPENSE_CONDITIONS` | 1 | Correct scope refusal. The supplied answer did not confirm the expense conditions. |
| `CAPITAL_GAINS_CONDITIONS_NOT_MET` | 1 | Correct scope refusal. The supply of disposition amounts does not confirm eligible property and circumstances. |
| Scholarship allocation exceeds box 105 total | 1 | Correct input rejection. Allocated awards exceeded the slips by $0.01. |
| `NEGATIVE_VEHICLE_EXPENSES` | 1 | Appropriate review stop for inconsistent amounts. T777 row 31 exceeded row 30 by $0.01. |
| `CWB_STUDY_CONFLICT` | 1 return, 2 fields | Correct for the case of eight full-time months and no eligible dependant. Schedule 6 applies a 13-week test. |
| `PART_TIME_DISABILITY` | 1 | Correct scope refusal. The CRA folio exempts eligible individuals from the ordinary part-time costs cap, which BrightTax does not implement. |

The flagged T4E/T5007/T4A probes check the effect of the aggregate flags. They
do not establish that each possible slip box is correctly screened by the
questions. Statuses that matched the scripted expectations include the two
over-refusals caused by the documented T4E gate. The remaining cases and limits
are described in the [runner README](README.md).
