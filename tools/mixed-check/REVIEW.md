# Independent mixed-return review

## December 26, 2026 · #287 social assistance for couples

Round 46 checks engine `53005bfeeb2b3c81eae5f6b860912a066643092a`.
For the line 14500 comparison, start with net income and exclude the
social assistance, child care deduction and social benefits repayment.
When the two figures are equal, each spouse keeps the payments in their
name. Payments from before the marriage stay with the recipient. After
allocation, the oracle recomputes T1 lines 14500, 14700, 15000, 21400,
21500, 23400, 23500, 23600 and 25000 and the credits and benefits that
use those amounts. For T929 row 5, the project uses the comparison
income. A return stops if the ordinary T929 deduction would move a
reportable payment. Sources checked December 26, 2026.
[CRA line 14500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-145-social-assistance-payments.html) · [T5007 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5007/t5007-fill-25e.pdf#page=2) · [T1 (25), pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf#page=3) · [T929](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t929/t929-24e.pdf) · [#287 approved plan](https://github.com/rp6186030/canadian-tax-engine/issues/287)

Every seed checked all 670 hand-worked returns (85,053 values), 12,000
ordinary random returns, the existing 1,200 pension-split couples and
485 social assistance couples (480 random and five worked). Each
social assistance pair was generated from one set of payment records.
The checker derived both partner incomes, checked both public preview
stages and verified that the sum of the shared and retained payments
was reported once. Business profit and loss, EI repayment, OAS
recovery, RDSP income or repayment, support, child care and a joint
pension election ran alongside payments made before marriage, exempt
payments and slips in one or both names.

For example, seed 777671 household 10 has $584.42 of reportable
payments made while the couple lived together. The student has
$90,081.35 of wages and $8,720.27 of OAS. After $1,074.00 of enhanced
CPP, the project comparison uses $97,727.62 on T929 row 5. Row 12
deducts the full $97,727.62, leaving comparison income of $0.00 against
$0.99 for the spouse. The ordinary row 5 subtracts $641.04 of OAS
recovery calculated before the T929 deduction and gives $97,086.58 on
row 12. Carrying that deduction into the comparison would make the
student's figure $641.04. This would move the $584.42 to the student,
so that side correctly stops with `T5007_STUDENT_SUPPORTS`.

| Seed | Seconds under concurrent load | Shared tax rows | Shared benefit rows | Social assistance pairs reconciled | T929 allocation stops | T929 controls |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 777671 | 142.03 | 6,402,913 | 387,764 | 485 | 40 | 41 |
| 777672 | 232.53 | 6,456,403 | 390,479 | 485 | 40 | 41 |

Each seed had 445 households where both spouses could estimate. For
each seed the comparison gaps of -1, 0 and +1 cent were exercised
in 40, 41 and 40 households respectively. No social assistance amount,
status or preview differed. No invariant or pension-couple check failed.
The initial runs shared the machine with other random suites and app
checks and ran over the one-minute target. Rerunning through the shared
queue took 77.27 seconds for 777671 and 101.66 seconds for 777672.
The reports agreed after ignoring runtime and sorting the existing
threshold labels.

### Swapped partner figures

The engine estimated all the deliberately swapped inputs in the table
below. The report stores each household's correct figures, submitted
input, both preview responses and final lines in `assistance_probes`.
These trials test the result of a wrong answer using one person's
return, which only has the partner's reported figures.

| Seed | Wrong comparison accepted | Changed 14500 and 23600 | Wrong final accepted | Changed 30300 | Changed tax settlement |
| --- | ---: | ---: | ---: | ---: | ---: |
| 777671 | 64 | 6 | 64 | 9 | 4 |
| 777672 | 64 | 9 | 64 | 8 | 2 |

In seed 777671, household 14 starts with comparison incomes of $35,854.44
and $35,854.43. Using the second spouse's final income of $40,369.25 as
their comparison changed the first spouse's line 14500 from $832.91 to
$0.00. The CRA line 14500 comparison supports $832.91 for that spouse.
In household 231, supplying $16,328.34 as the partner's final income
instead of $13,021.72 took the line 30300 claim from $3,107.28 to $0.00
and the refund from $1,127.98 to $330.24. T1 line 30300 uses the
partner's final net income.

### Differences outside #287

In seed 777671, existing random return 8925 has $3,500.01 in T5013 net
earnings, a zero-pay T4 and no disability months on T4A(P) box 21.
Schedule 8 Parts 2 and 5 support $0.00 in CPP for every applicable
month count. The oracle estimates a $137,528.52 balance owing and a
$0.00 Canada Groceries and Essentials Benefit with a worksheet. It
also expects a T3 cost-base reminder. The engine returns the
approved round 45 over-cautious stop `CPP_QPP_DISABILITY`, with no tax
result. The missing benefit and reminder are still reported as two
comparisons that differ, both for this one return.
[2025 Schedule 8, pages 3 and 8–11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf#page=3)

In seed 777672, existing random return 8925 also has $3,500.01 in T5013
net earnings, no pensionable pay and no disability months on box 21.
Schedule 8 gives $0.00 CPP again. With $17,650.00 on T778 line 67950, the
disability limit gives $11,000.00 at T778 row 25 and T1 line 21400.
Federal Worksheet 31800 row 3 lists only $9,536.66 in care costs for the
same child, a $1,463.34 difference. The oracle stops according to the
project's consistency check on those two forms. The engine stops with
`CPP_QPP_DISABILITY` before reaching the child care amounts. The two
reasons differ and neither result has tax amounts.
[2025 T778, pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf#page=3) · [Federal Worksheet 5000-D1, line 31800](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf#page=6)

The round 45 stop allowance counted 15 cases on 777671 and 14 on 777672,
including two `CPP_DISABILITY_RETIREMENT` cases in each seed. The original
checks still report the differences above.

### App parity

`npm test` reported 6,902 passed and 10 failed. All ten failures
are the app parity cases listed below. The direct engine accepted
all ten hand-worked inputs.

The expected failures are under `ui/app/tests/returns.test.ts`.
Each fails its comparison against the direct engine call because the
app still needs the social assistance input page.

- `couples-social-assistance/01-wages-report-spouses-slip`
- `couples-social-assistance/02-slip-in-lower-earners-name`
- `couples-social-assistance/03-equal-income-first-slip`
- `couples-social-assistance/04-equal-income-second-slip`
- `couples-social-assistance/05-may-marriage-childcare`
- `couples-social-assistance/06-may-marriage-keeps-earlier-payments`
- `couples-social-assistance/07-aid-triggers-oas-recovery`
- `couples-social-assistance/08-part-time-worker-assesses-cwb`
- `couples-social-assistance/09-foster-and-relative-care`
- `couples-social-assistance/10-student-disability-supports`

## December 26, 2026 · #285 zero CPP with unknown disability months

Round 45 checks engine `4e99c9c3e821da6c5d25799e7fdaafc5ddf7474b`.
Schedule 8 Part 2(g) fixes the count at zero for a person who was 70
or older all year. With neither wages nor pensionable pay, a business
loss or a small enough profit gives zero CPP on Part 4 rows 10–14 at
every count. CPP and CPP2 deducted from a zero-pay T4 still enter the
overpayment calculation. The Part 2 note about prorating the basic
exemption applies when CPP retirement benefits start during the
year, including a conversion from CPP disability before December
when turning 65. The directed checks cover this and the two reasons
for stopping when both benefits appear. [2025 Schedule 8, pages 3 and 6–11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf#page=3)

The approved exception records a known over-cautious engine stop
for net self-employment earnings from $3,500.01 to $3,500.05 and no
pensionable pay. For example, the $3,500.05 case with both CPP
benefits, four excluded months and a deductions-only T4 comes to
$0.00 on 42100 and $1.52 on 44800. Schedule 8 Part 4 gives zero CPP
for every possible month count. Part 3 has zero pensionable earnings
and treats the $1.23 CPP and $0.29 CPP2 as excess contributions. The
oracle expects a $1.52 refund. The engine gives no estimate and
reports `CPP_DISABILITY_RETIREMENT`. The same input with box 21 blank
stops with `CPP_QPP_DISABILITY`. Both reasons are counted separately.
A returned estimate is compared to the cent as usual.

Each seed checked all 660 hand-worked fixtures (83,804 values),
12,000 random returns and 1,200 reconciled couples. Both had zero
unapproved amount, status, benefit, invariant or couple differences.

| Seed | Seconds | Cases outside the fixture pass | Random CPP disability | Shared tax rows | Shared benefit rows | Approved blank-box stops | Approved stops with both benefits and box 21 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 777661 | 42.79 | 21,472 | 1,110 | 6,279,869 | 389,456 | 12 | 2 |
| 777662 | 41.37 | 21,471 | 1,114 | 6,265,502 | 384,221 | 12 | 2 |

## December 26, 2026 · #285 CPP disability pension with work

Round 44 checks candidate `e9a2d0100bbbc4c51b34dacf6cb65cdd84ee83d8`
joined to main `2637f8d7acd30dcd4b092f7ef9db0da866493d50`. The oracle
uses the printed 2025 Schedule 8 and the CRA's T4A(P) slip description,
checked December 26, 2026. [#285 approved rules](https://github.com/rp6186030/canadian-tax-engine/issues/285#issuecomment-8110455368) · [Schedule 8 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf#page=3) · [CRA T4A(P) box 21](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4a-p-statement-canada-pension-plan-benefits.html)

- Part 2 uses 12 minus the excluded months and the table for B through E.
  Parts 4 and 5 prorate net business earnings, including farm and
  partnership income. Part 3 uses the earnings already on the T4. A
  blank box 26 falls back to box 14. With all 12 months excluded, the
  project uses the zero limits and all actual box 16 and 16A deductions
  are excess on Part 3 line 29 and T1 line 44800. Directed checks also
  cover age, conversion to a retirement pension, election and unknown
  months.
- The pension is on T1 line 11400 once, with box 16 shown separately on
  11410. The directed cases check its use on T778, the net-income and
  working-income distinction on Schedule 6 and the medical supplement,
  the T929 earnings and school limits, and separate benefit calculations
  using T1 line 23600. [2025 T778](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) · [2025 Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) · [T929](https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t929.html) · [2025 Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- The coordinated exception keeps a conservative `CPP_QPP_DISABILITY`
  stop visible when box 21 is blank, the filer has a disability
  benefit and employment and business entries, profit exceeds $3,500.00,
  and the independently rounded Schedule 8 T1 amounts are identical for
  every month count. The cent sweep gives $3,500.01 through $3,500.05
  for the two T4 profiles. At $3,500.06 a possible count gives
  $0.01 of business CPP, so that stop is required. At and below
  $3,500.00 both T4 profiles yield estimates without the count.
- At $3,500.01 profit and a $5,000.05 pension, the first test profile
  has a $17,000.00 T4 with a printed zero in box 26 and no CPP
  withholding. The oracle gives $0.00 on 42100 and 44800 and a
  $1,706.76 balance. The second has zero wages and $0.01 each withheld
  for CPP and CPP2. The oracle gives $0.00 on 42100 and $0.02 on
  44800 and refunds $0.02. The engine gives no amount in either
  case with box 21 blank. The approved exception leaves the engine
  unchanged and the reports keep each stop and the oracle amounts.

Each seed checks 12,000 random returns, 6,611 directed and other
non-couple cases, 1,200 reconciled couples, the setup stops for those
couples and 655 hand-worked fixtures (83,015 fixture values). Both seeds
recorded all 12 contributory-month counts from 0 to 11. Neither seed
found an estimate where the blank disability month count could change
the result. There were zero unapproved amount, status, benefit,
invariant or couple differences. All three type checks and 6,854 npm
tests passed. The two seeds used seven workers each on the shared
machine. The Vite build lock required staggered starts.

| Seed | Node | Seconds | Compared cases outside the fixture pass | Random CPP disability | Shared tax rows | Benefit rows | Approved rounding stops |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 777651 | 26.10.0 | 176.82 | 21,354 | 1,064 | 6,365,030 | 410,106 | 10 |
| 777652 | 22.22.2 | 224.84 | 21,357 | 1,000 | 6,344,362 | 406,077 | 10 |

The 20 observations represent the same 10 directed returns in both
seeds, one per cent from $3,500.01 to $3,500.05 in each T4 profile.
Each engine stop is recorded separately in
`approved_cpp_disability_rounding_stops` in the JSON report. It remains
distinct from estimates and from unapproved status discrepancies.

## December 26, 2026 · #281 Pension slip stops

Round 43 checks candidate `1c0f28a9a54406448ddb4e8e0dcdac963ecafc5a`
joined to main `3147686d`. The oracle uses the printed 2025 slips and
forms and the CRA pages checked December 26, 2026. [#281 approved rules](https://github.com/rp6186030/canadian-tax-engine/issues/281#issuecomment-8108555128)

- An OAS slip with $123.45 in box 23 and a blank box 22 gives a
  $123.45 refund. With a $120.07 box 22, line 43700 is $243.52.
  The prior recovery still goes to 23200 and supplements still go
  to 14600. A separate higher-income example has $5,903.25 of current
  OAS repayment. [CRA T4A(OAS) boxes 18–23](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4a-oas-statement-old-security.html) · [CRA line 43700](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-43700-total-income-tax-deducted.html)
- In the split example, $1,800.03 on T1032 row 35 comes from the
  eligible pension. The $250.00 OAS box 22 and $40.01 box 23 raise
  row 37 to $2,090.04. The $3,000.00 split of $12,000.00 in eligible
  pension income sends $450.01 to the other spouse. The giver retains
  $1,640.03 on line 43700. The receiver's $290.01 of own withholding
  increases to $740.02. [T1032 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf#page=4)
- Two T4s with $9,000.00 and $4,000.00 of wages give the same zero CPP
  amounts with or without an election when box 26 is explicitly zero
  and there is no CPP, CPP2 or business. The omitted election leaves
  Schedule 8 Part 2 blank. A blank box 26, a cent of CPP or CPP2, or a
  business, farm or partnership requires the existing election details
  in these employment cases. [Schedule 8 (25), Parts 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) · [CPT30 (25), pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/cpt30/cpt30-25e.pdf)
- T4RSP and T4RIF boxes 35 and 37 do not enter the amount calculation.
  The separately worked example reports $4,000.00 of RRSP withdrawals,
  $1,250.00 of RRIF income and a $475.00 refund. Positive T4RIF box 22
  unrelated to a death gives $500.00 on 13000 at age 64 and still stops
  at ages 65 and 67 under the approved rule. [T4RSP (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rsp/t4rsp-fill-25e.pdf#page=2) · [T4RIF (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rif/t4rif-fill-25e.pdf#page=2) · [CRA line 11500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-11500-other-pensions-superannuation.html)

Each seed used Node 26.10.0 and eight workers. Each checked 12,000
random returns, 6,155 directed cases, 1,200 reconciled couples and
642 hand-worked fixtures with 80,117 compared fixture values. There
were zero amount, status, benefit, invariant or couple differences.
All three type checks and 6,742 npm tests passed.

| Seed | Seconds | Cases outside fixture comparison | Random OAS box 23 | Random CPP election omitted | Estimates with OAS box 23 and a pension split |
| --- | ---: | ---: | ---: | ---: | ---: |
| 777641 | 63.77 | 21,193 | 2,947 | 222 | 1,003 |
| 777642 | 69.15 | 21,195 | 2,891 | 249 | 1,000 |

## December 26, 2026 · #278 Foreign pension tax

Round 42 checks candidate `54e0588c8fa1652860ad97e930d20862a2ef5454`
joined to main `cc41e47f`. The oracle was worked from the printed 2025
forms, the CRA guide and folio, and the approved contract. The sources
were checked December 26, 2026. [#278 contract](https://github.com/rp6186030/canadian-tax-engine/issues/278#issuecomment-8106817395) · [2025 T1 guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html) · [Folio S5-F2-C1, paragraphs 1.32–1.45 and 1.66–1.74](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-5-international-residency/folio-2-foreign-tax-credits-deductions/income-tax-folio-s5-f2-c1-foreign-tax-credit.html)

- After refunds the $200.00 case pools $120.00 from Germany and $80.00
  from Norway. Adding one cent to the German tax requires two country
  sheets and reduces T1 row 167 from $17,238.26 to $17,238.25. The
  U.S. case accepts $1,500.00 on a $10,000.00 gross regular pension
  with a Canadian exemption and stops at $1,500.01. A fully exempt
  pension and withholding on U.S. Social Security contribute no
  pension income or tax to the credit. [T2209 (25), pages 1 and 3–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf)
- A partially exempt pension shares a country with a T3, T5, T5013
  and direct investments. T2209 lines 43100 and 43300 are $4,360.02
  and $23,900.07. The return with no Canadian capital gain receives a
  $3,067.03 federal credit and a $1,292.99 Saskatchewan credit. The
  same case with a large capital gain owes $12,863.26 on T691 Part 5
  row 11. The oracle takes Part 4 row 2 from the printed form. The
  interpretation difference in folio paragraph 1.71 remains recorded
  in the pension-tax guide. [T2036 (25), pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf) · [T691 (25), pages 7–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [Foreign pension tax guide](../../docs/foreign-pension-2025.md)
- The first full pass had 121 refusal-reason differences per seed and
  zero amount differences. Each affected return had two independently
  valid stops for the same transfer. For example, seed `777631` return
  `162` attempts a $791.66 split with an attributed spousal RRIF and
  foreign pensions with $1,293.23 in eligible tax. The original oracle
  reported the spousal RRIF withholding stop and the engine reported
  the foreign pension stop. Both withheld an estimate. The oracle now
  checks each applicable restriction in this overlap. Directed
  controls with one or both triggers show which restrictions apply.
  T1032 rows 35–42 allocate Canadian withholding, and the contract
  defines which elections BrightTax can handle. [T1032 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf) · [#278 contract](https://github.com/rp6186030/canadian-tax-engine/issues/278#issuecomment-8106817395)

Each seed checked 12,000 random returns, including 4,000 with pension
withholding, 6,112 directed cases, 1,200 reconciled couples and 637
hand-worked fixtures with 79,253 compared fixture values. The 12 new
pension-tax fixtures all agree. Both completed seeds had zero amount,
status, benefit, invariant or couple differences. All three type checks
and 6,643 npm tests passed. The sequential timings below used Node
26.10.0 and eight workers. The five-worker parallel runs took 116.55
and 117.78 seconds, with identical comparison results.

| Seed | Seconds | Cases outside fixture comparison | Tax rows | T691 rows | Benefit rows | Withholding and OAS repayment | Withholding and minimum tax owed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 777631 | 74.45 | 21,151 | 6,324,080 | 219,646 | 406,819 | 501 | 370 |
| 777632 | 43.18 | 21,149 | 6,369,094 | 219,416 | 407,438 | 491 | 378 |

### Recheck after the pension-split review

Candidate `ee403d98982073f89a6c763b5f284981bc17fd16` narrows the
transferor stop to a pension included in the foreign credit calculation.
T2209 page 1 allows a couple to allocate eligible pension income and
related foreign tax on the same basis. Treaty exclusions and refunds
can leave zero qualifying tax. The updated BrightTax stop applies when
pension income belongs on line 43300, including when an investment in
the same country supplies the qualifying tax. [#278 review, must-fix 4](https://github.com/rp6186030/canadian-tax-engine/issues/278#issuecomment-8107400105) · [T2209 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf#page=1) · [Folio S5-F2-C1, paragraph 1.33](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-5-international-residency/folio-2-foreign-tax-credits-deductions/income-tax-folio-s5-f2-c1-foreign-tax-credit.html)

- Adding $900.00 of withholding to U.S. Social Security, to a pension
  exempt in the paying country, or to a pension with fully refunded
  withholding leaves all compared rows unchanged in each election.
  With $1,800.00 of Canadian pension withholding and a $3,600.00
  split, T1032 row 36 is $344.68 when eligible income is $18,800.00
  and $324.00 when it is $20,000.00. [T1032 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf#page=4)
- The refunded pension permits the election when eligible tax in its
  country is zero. One cent of qualifying tax on another pension or
  an investment in that country triggers the stop. An investment with
  one cent of qualifying tax permits the election when the pension
  is exempt in the paying country. The Canadian balance owing in that
  case drops from $17,747.97 to $17,747.96.

The initial runs exposed two checker differences. In both seeds, the
zero-gross pension with $3,250.00 withheld and $2,500.00 entered as
eligible was invalid on both sides. The candidate points to the visible
gross pension box and the old oracle pointed to withholding. T2209
requires reported foreign income. The updated checker expects the gross
field whether one or both tax fields contain a leftover amount.
[T2209 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf#page=1)

Seed `777633` return `1715` has no foreign pension. The old oracle
stopped on a partner's $450.01 RDSP repayment. The candidate returned
$0.00 on line 45200 and a $10,872.81 refund. Federal Worksheet row 5
floors the partner's adjusted income at zero. Even at that floor,
$54,477.55 of adjusted family income gives a $1,059.18 reduction on
row 15, which uses up the $150.00 calculated on row 14. The form
supports the candidate's zero supplement and the same refund at both
ends of the possible partner-income range. The oracle still stops
when the missing partner amount can leave a positive supplement.
Directed cases check the cent on each side of the rounded phaseout.
[Federal Worksheet (25), page 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf#page=9)

The final seeds each checked 12,000 random returns, 6,122 directed
cases, 1,200 reconciled couples and 637 hand-worked fixtures with
79,253 compared fixture values. There were zero amount, status,
benefit, invariant or couple differences. All three type checks and
6,648 npm tests passed. Each run used Node 26.10.0 and six workers.

| Seed | Seconds | Cases outside fixture comparison | Transferor with Social Security withholding | Transferor with source-exempt withholding | Transferor with fully refunded withholding |
| --- | ---: | ---: | ---: | ---: | ---: |
| 777633 | 44.87 | 21,161 | 200 | 220 | 185 |
| 777634 | 49.81 | 21,160 | 201 | 219 | 186 |

## December 26, 2026 · #258 Rental building selling costs

The checker and all six new hand-worked returns agree on the order of
the calculation. T4036 Calculation A rows 13 and 16 allocate the gross
price. The UCC rule in T4037 then subtracts the building's selling
costs from its deemed proceeds before applying the capital-cost cap.
That net amount goes to T776 Area E and Area A column 5. Area F line
9924 keeps the gross land proceeds. Schedule 3 line 13599 keeps the
combined gross proceeds, and line 13800 deducts the land's own selling
costs and basis. The existing conservation check covers sales with
equipment and separate land. [T4036, chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html) · [T4037, UCC definition](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) · [T776 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf) · [Schedule 3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf)

- One directed sale moves the building price from $8,500.00 to $21,000.00.
  Building costs of $20,999.99 and $21,000.00 leave Area E proceeds of
  $0.01 and $0.00 and terminal losses of $20,999.99 and $21,000.00.
  The estimate stops at $21,000.01, one cent above the deemed price.
  Costs of $8,499.99, $8,500.00 and $8,500.01 all permit estimates.
- The retained Class 3 pool tests $15,999.99, $16,000.00 and $16,000.01
  around its $16,000.00 allocated UCC. The one-cent move happens below
  the limit. Other cases test the capital-cost limit, zero land gain,
  and a move producing a one-cent gain or loss after land costs.
  One split parcel includes the yard in Calculation A and reports the
  excess rented farmland separately, with a co-owner, retained rental,
  equipment, farm income and benefits. [Folio S3-F4-C1, paragraphs 1.86–1.94](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html)
- A moved price goes through T691 rows 5–7 and Schedule 3 rows 19700
  and 19900. The minimum-tax fixture owes $9,539.96 on T691 Part 5
  row 11 and $112,284.34 on T1 row 167. Linked co-owners also test a
  moved price with each spouse's share of the proceeds and fees.
  [T691 (25), Part 1 note 3 and Parts 5–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [Minimum-tax fixture](../../tests/returns/rental-price/06-moved-price-minimum-tax.json)

Both seeds ran against `e2b407ce` with Node 26.10.0 and eight workers.
Each checked 625 hand-worked returns with 78,089 saved values
(including 880 from the six #258 returns), 6,080 directed cases,
12,000 random returns and 1,200 reconciled couples. There were zero
amount, status, benefit, invariant or couple differences. The counts
for moved-price estimates include directed cases, fixtures and couples.
[#258 contract](https://github.com/rp6186030/canadian-tax-engine/issues/258#issuecomment-8103042058)

| Seed | Seconds | Random rental sales | Moved price with building costs | Accepted above raw price | Shared rental-sale couples | Tax rows | T691 rows | Benefit rows |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 777621 | 32.53 | 5,077 of 7,149 rentals | 1,923 | 331 | 298 | 6,559,554 | 232,546 | 425,576 |
| 777622 | 36.18 | 5,088 of 7,155 rentals | 1,882 | 326 | 300 | 6,541,978 | 230,626 | 425,148 |

## December 26, 2026 · #259 Farm structures sold with land

The checker uses the Part A decisions on #259 and keeps the Calculation A
rules for buildings from #257. After the seventh structure return was added
at `5ee4423c`, the seven saved structure returns agreed across 1,310 amounts
and counts. The engine and rate data still match `0b4dc061`. The initial
focused comparison checked 34 returns, 6,746 shared rows and 87 T691 rows
with zero differences. [#259 contract and keys](https://github.com/rp6186030/canadian-tax-engine/issues/259#issuecomment-8102645299)

- In the Class 6 share case, the barn cost $60,000 and the fence cost
  $40,000. Their $50,000 opening pool assigns $30,000 to the barn. A
  $29,999.99 barn price moves one cent when the yard has a gain. At
  $30,000.00 or $30,000.01 no price moves. If the yard has no gain, a
  gain on the extra cropland cannot make up the shortfall. The fence
  keeps its own price and contributes its $7,000.00 net proceeds once.
  [T4002 Chapter 4, Calculation A](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) · [Folio S3-F4-C1, paragraphs 1.85–1.93](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html)
- The AgriStability fixture rounds $14,720.51 to $14,721.00 for
  the auger in Area D and $13,050.56 to $13,051.00 for the silo in
  Area E. The $27,772.00 sum goes into Area A column 5 once. The
  rounded $27,401.00 opening balance gives $371.00 of recapture on
  T1163 9575. The forms leave the grouping of fixed non-buildings
  unspecified. The approved Area E display keeps the same column 5
  and recapture that an Area D display would produce.
  [T2042 (25), Areas A–F](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) · [T1175 (25), Areas A–F](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf) · [T1163 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1163/t1163-25e.pdf)
- Schedule 3 keeps the separate net gains in cents. In the sixth
  fixture, the non-qualifying fence has a $2,000.00 gain. T936 adds
  $1,000.00 of other taxable gains, and T657 limits the deduction
  to the land's $13,500.00 taxable gain. The $7,000.00 claim enters
  T691 row 87 as $2,800.00. Mixed minimum-tax cases also check the
  settlement beyond Part 1 alongside T5013 slips and couples.
  [Schedule 3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) · [T936 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t936/t936-25e.pdf) · [T657 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t657/t657-25e.pdf) · [T691 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
- In the seventh fixture, the qualified silo gain of $14,774.00 joins
  the land's $552,500.00 gain. The $283,637.00 deduction gives $113,454.80
  on T691 row 87. Row 93 is $201,723.68 and Part 5 row 11 is $1,618.67.
  Saskatchewan row 68 adds $809.34. The balance owing is $9,003.99.
  [Qualified silo return](../../tests/returns/farm-structure/07-qualified-silo-minimum-tax.json)

Each full seed used engine `0b4dc061` and the seventh fixture from
`5ee4423c`. Each checked 619 hand-worked returns with 77,209 saved
values, 6,060 directed cases, eight separately worked structure
boundaries, 12,000 random returns and 1,200 reconciled couples. Both
seeds exited zero with no amount, status, benefit, invariant or
couple differences. Both type checks and all 5,841 npm tests passed.

| Seed | Seconds | Random farm returns with a structure sale | Couples with a structure sale | Shared tax rows | T691 rows | Benefit rows |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 777611 | 59.30 | 3,149 of 5,119 | 451 | 6,583,752 | 230,069 | 425,232 |
| 777612 | 46.80 | 3,150 of 5,094 | 449 | 6,549,673 | 235,765 | 430,080 |

These runs used Node 26.10.0 and eight worker processes. Cases with a
structure sale included 1,689 and 1,675 estimates with a T5013, and
440 and 451 estimates owing minimum tax. The existing T1237 credit
and unconfirmed class or capital cost remain outside the amount check.

### Scheduling check

The original scheduler is reproducible at `d8703368` with five workers
and seed `777611`. With Node 26.10.0 and all seven structure fixtures, it
took 57.60 seconds. The eight-worker scheduler took 59.30 seconds and
42.59 seconds on two runs of the same seed. Both reports matched every
original field except time and worker count, including discrepancy lists
and coverage examples. A separate Node 22 scheduling trial also matched
every comparison field. It was slower with eight workers while other
Node jobs were running. The quicker Node 26 replay was about 26% faster
than the five-worker baseline, with the same cases and comparisons.

The worker pool now keeps random and directed batches in flight together.
Couple batches join once random generation leaves the original RNG state.
An available worker can start the next batch while a previous batch
finishes. The report still consumes the original case order. Invariants
remain attached to their original cases and run across the same pool.

## December 26, 2026 · #257 Farm buildings sold with land

Round 39 keeps the #254 mixed check. The full seeds use `11a70454`
and the final directed rerun uses `2e953a03`.
The oracle was worked from the CRA forms and the approved Part A
decisions. The seven independent returns agree across 1,591 reported
amounts and counts. They include a T1175 terminal loss and a return
that owes federal and Saskatchewan minimum tax. The directed cases
also combine the building sale with OAS repayment and CPP.
[Issue #257](https://github.com/rp6186030/canadian-tax-engine/issues/257#issuecomment-8101600978)

- Calculation A allocates UCC to each building using the total
  capital cost of its pre-sale class. The cents cases with $80.00
  building proceeds, $100.00 UCC and $10.00 of selling costs give
  $70.00 on Area E when land sells at or below basis. If land sells
  a cent above basis, row 13 becomes $80.01 and Area E is $70.01.
  The $100.00 class then gives a $29.99 terminal loss. The land's
  gain is zero after the cent moves. The worksheet and Schedule 3
  preserve cents even when T1175 rounds the separate capped proceeds.
  [T4002 Chapter 4, Calculation A](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) · [T4037 UCC definition](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html)
- Area A column 7 subtracts each capped net sale once. A negative
  balance gives recapture on T2042 9600 or T1163 9575. A positive
  balance in an empty pool gives a terminal loss on T2042 9790 or
  T1163 9896. A continuing pool uses the CCA rate and fiscal period.
  The initial checker left columns 13 and 19 blank for an exactly
  exhausted building class. Both amounts are zero from printed
  column 7, so the engine's zero entries agree with the worksheet.
  [T2042 (25), pages 2–3 and 5–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) · [T1175 (25), pages 2–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf) · [T1163 (25), pages 3–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1163/t1163-25e.pdf)
- The seventh hand-worked return has a $558,000.00 qualified gain
  and a $279,000.00 deduction. T691 row 87 is $111,600.00 and row 103
  is $26,739.70. T691 Part 5 row 11 is $1,519.16 and SK428 row 68 is
  $759.58. The T936/T657 cases cover the current, cumulative and
  lifetime limits and distinguish qualified and other proceeds.
  [Schedule 3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) · [T936 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t936/t936-25e.pdf) · [T657 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t657/t657-25e.pdf) · [T691 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
- In the directed farm-building and T5013 loss cases, T1A Part 2
  counts $50.00 on line 25400 and $15.00 on 25600 against $150.00 of
  income in A. The $85.00 partnership loss passes. Increasing it to
  $85.01 leaves one cent on G and both calculators require a review.
  [T1A (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)
- In the split-quarter cases, only the smaller parcel necessary for
  the building enters Calculation A. The extra acreage keeps its
  $95,000.00 qualified gain and its $220,000.00 proceeds. If the linked
  parcel has no gain, row 13 stays at $30,000.00 and the terminal loss
  is $6,500.00. If the linked parcel has a $2,000.00 gain, row 13
  becomes $32,000.00 and the terminal loss becomes $4,500.00. These
  amounts are checked on both T2042 and T1175.
  [Folio S3-F4-C1, ¶1.93](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html)
- At the final revision, an empty Class 6 row with property left
  requires a balance, purchase or sale. A dormant row with no property
  left is ignored. The directed cases also check the stops for an
  unconfirmed linked sale and a Class 8 structure. Timing and
  inheritance question wording are outside the amount comparison.
  [Farm building scope and CRA sources](../../docs/farm-building-2025.md)

The first mixed run found two checker setup errors. The generator
now leaves class capital cost blank when a building sells at or
above cost. The couples check reads proceeds on both Schedule 3
10999 and 13599 because Calculation A can move proceeds between
qualified and other property. Both individual rows are still checked.
Separate T2125 and farm operations on one return, and the T1237 credit,
remain outside the estimate. The mixed cases include farm equipment
and limited-partner business income alongside the building sale.

Each full seed at `11a70454` checked 612 hand-worked returns and
75,899 recorded values, 6,040 directed cases, 12,000 random returns
and 1,200 reconciled couples. Each closed cleanly with zero amount,
status, benefit, invariant or couple differences. Four additional
split-quarter returns were checked separately after the full runs.

| Seed | Seconds | Random farms with a building sale | Couples with a building sale | Shared tax rows | T691 rows | Benefit rows |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 777595 | 91.48 | 3,008 of 5,125 | 460 | 6,491,120 | 226,505 | 422,270 |
| 777601 | 92.35 | 3,030 of 5,110 | 460 | 6,568,010 | 231,036 | 426,691 |
| 777602 | 89.51 | 3,045 of 5,121 | 460 | 6,523,231 | 231,052 | 420,921 |

The full runs used two worker processes and Node 26.10.0 to stay
within the process cap. The two type checks and all 5,811 npm tests
passed at `11a70454`.

The short rerun at `2e953a03` exited zero in 10.24 seconds. It repeated
all 612 hand-worked returns and 6,040 directed cases and included all
10 separately worked farm-building boundaries, including the four
split-quarter cases. It compared 965,292 tax rows, including 20,049
on T691, with no discrepancies. Both type checks and all 5,812 npm
tests passed at the same revision.

### Round 38 follow-up · #254 and overlapping stops

At `48bbe560`, the directed building sale with T5013 box 117 of
$2,000.01, box 040 of $100.03 and a blank box 220 returned an estimate.
The T691 Part 1 row 5 upper-bound test allows $100.03 of rental CCA.
With minimum tax due, Part A requires the issuer to confirm box 220.
The engine at `bf4dc1ec` stops for the missing box. With a confirmed
box 220 of $0.00 or $100.03, both calculators put that amount on rows
5 and 6, put zero on row 7, and agree on $32,921.46 of additional
minimum tax on Part 5 row 11.
[T691 (25), Part 1, notes 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [#254 Part A decisions](https://github.com/rp6186030/canadian-tax-engine/issues/254#issuecomment-8101344636)

In seed 777595 return 1640, the T5 reports $200.00 of tax with country
`VARIOUS` and the T5013 reports $200.01 from Ireland. The total
$400.01 exceeds T2209's $200 threshold, so the unresolved country
needs a separate amount. The return also has a positive $8,601.00
claim on T1 30450 ($28,798.00 less the dependant's $20,197.00) and
a $6,070.00 disability transfer on 31800. The Federal Worksheet
subtracts $4,068.00 ($20,197.00 less $16,129.00) from $10,138.00.
T1206 Chart A requires the dependant's adjusted net income, and Chart
B uses its 8A adjustment
for the transfer. Either reason independently justifies the stop.
[T2209 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) · [Schedule 5 (25), page 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) · [Federal Worksheet (25), line 31800](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [T1206 (25), Charts A and B](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf)

The same check applies to positive spouse, dependant and transfer
claims known when T2209 stops. The directed cases cover $200.00
and $200.01 of foreign tax, a zero and positive 30450, a federal
transfer and a Saskatchewan-only claim. A zero claim alone does
not make T1206 a valid reason. An unrelated refusal code still
fails. Schedule 6 already checked overlapping stops on these credits.
The medical supplement checks now also accept that same independently
positive T1206 claim where both reasons apply.

## December 26, 2026 · #254 T5013 slips

The checker reviewed `e3c66898` before merge. It uses the Part A
decisions in the issue and the printed CRA worksheets for 2025.
The T5013 slip is the CRA's (21) edition and the recipient and
issuer guides are Rev. 25. [Issue #254](https://github.com/rp6186030/canadian-tax-engine/issues/254) · [CRA recipient instructions](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t5013-inst/statement-partnership-income-instructions-recipient.html) · [Guide T4068](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4068/guide-partnership-information-return-t5013-forms.html)

- The issuer's signed business income goes to T1 12200. For the
  at-risk check the losses in boxes 104 and 107 count together.
  A profit does not reduce the other box's loss. Boxes 108 and
  109 remain information for the estimate. Schedule 8 Parts 4
  and 5 use signed 12200 plus row 27 before proration. In
  fixture 03, $1,800.00 of insurable wages beside positive
  partnership income still gives zero on T2204 row 7. Row 15
  is $29.52 and row 16 is zero, the same as when the wages on
  row 1 are set to zero.
  [Schedule 8 (25), Parts 4–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) · [T2204 (25), footnote 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf)
- T776 row 7 takes the issuer's net rental amount, and row 9946
  feeds line 12600. Fixture 04 has $7,000.00 of own net rent
  before CCA and $1,600.00 from the partnership. The actual own
  CCA of $2,400.00 fits both the $8,600.00 cap and the $8,300.00
  cap after box 212. Line 12600 is $6,200.00. In the first smoke
  run, the checker omitted $6,000.02 of separate slip rentals
  in pair 0. The engine's combined line 12600 of $14,977.04
  was correct. The revised reconciliation includes each returning
  partner's gross and net slip amounts, and Schedule 3 includes
  box 151 alongside T5 box 18.
  [T776 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf) · [Schedule 3 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf)
- The line 12100 worksheet takes 128, 135 and ordinary 146 on
  row 3. The dividend worksheets take 130 and 133 and the
  issuer's credit from 131 and 134. Box 210 joins other
  carrying charges on line 22100. T936 assigns a negative or
  positive 12200 to row 3 or 10 before T657 works the annual
  and cumulative limits. T2209 limits the eligible tax for
  each foreign investment before grouping the countries.
  The initial country-sheet differences were numbering only.
  [5000-D1 (25), pages 1–2 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [T936 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t936/t936-25e.pdf) · [T2209 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf)
- With $350,641.05 of ordinary gains and $10,000.00 interest,
  a $100.00 partnership rental loss and $100.00 on box 220
  produce $100.00 on T691 rows 5 and 7 and zero on row 6.
  Regular federal tax is $36,307.45 and minimum tax is
  $36,307.46. Decreasing the gain by one cent gives a tie.
  Rows 10 and 11 use only the excess of box 215 over the income
  confirmed for each slip. Row 68 excludes boxes 212 and 215.
  When box 151 can include rental gains and the split is unknown,
  the highest-tax check uses zero on row 6. The checker omits
  those provisional rows if the check rules out minimum tax
  and the filer claims no carryover.
  [T691 (25), pages 1 and 4, notes 1–6 and 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
- With $100.00 of Social Security and a $100.00 qualified farm
  land gain, T1A Part 2 amount A is $150.00. Amount B includes
  $15.00 from 25600, $50.00 from 25400 and the box 104 business
  loss. At $85.00 of loss, G is zero. At $85.01 it is one cent
  and both the oracle and engine stop for the carryover review.
  [T1A (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)

The first full runs agreed on all amounts. They flagged these cases
where two checks required a stop. The oracle now checks the conditions
for both reasons before accepting either, except where the Part A
check for missing issuer details takes precedence over the credit.

| Seed and random return | Form working |
| --- | --- |
| 777591: 3118, 4427. 777592: 10444. | T1A Part 2 counts both the T5013 business loss and line 21700 in B. G was $1,730.70, $5,035.98 and $6,334.63 respectively. The engine's business-loss stop and the original oracle's investment-loss stop describe the same unabsorbed amount. |
| 777591: 4510, 5289, 5412, 7585, 8118, 8979. 777592: 4100, 4510, 5289, 5412, 7585, 8118, 8979, 10291. | T1206 affects a positive credit, but T691 Part 1 also needs a missing rental share of box 151, the kind of expense in box 211, or partnership income for box 215. The engine correctly asks for the issuer's detail first. For example, return 7585 would put $100.00 on rows 10 and 11 if the related income were zero. That is an upper bound until the issuer confirms the income. |
| 777591: 7910, 10990. 777592: 1640, 10990. | T2209 requires the country breakdown and T691 Part 8 requires the missing rental share of box 151. Return 7910 claims $100.03 of carryover. The provisional T691 Part 1 row 7 is $211.05 with row 6 at zero. Actual row 6 needs the missing rental share. Both forms justify a stop. |
| 777592: 3881, 9118. | Schedule 8 Part 2 needs the retirement-pension start month to prorate the exemption on pensionable pay. The T776 box 212 review also applies. For return 3881, the $1,502.98 CCA fits the cap before box 212, and the cap falls to $1,452.95 if the $50.03 is subtracted. Either reason stops the same return. |

[T1A (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) · [T691 (25), Parts 1 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [T2209 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) · [Schedule 8 (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) · [T776 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf)

Each full seed checked 605 hand-worked returns with 74,308 recorded
values, including all six new T5013 returns. Each also checked six more
hand-worked T5013 boundary cases, 5,984 directed cases, 12,000 random
returns and 1,200 reconciled couples. Of the random returns, 7,060
included a T5013 on each seed. The six benefit fixtures were checked
along with the generated benefit requests and the unchanged-return check.

| Seed | Seconds | Shared rows | T691 rows | Benefit rows | Compared couple setup stops |
| --- | ---: | ---: | ---: | ---: | ---: |
| 777591 | 54.60 | 6,444,779 | 228,619 | 429,750 | 347 |
| 777592 | 52.16 | 6,445,408 | 232,990 | 422,554 | 343 |

Both runs exited zero with no amount, status, benefit, invariant or
couple discrepancies. They used Node 26.10.0 and four workers. The
T5013 estimates included 1,695 and 1,738 with a T657 deduction, 2,889 and
2,863 with a foreign pension and foreign tax credit, and 790 and 810
owing minimum tax. The two type checks and all 5,764 npm tests passed.

Earlier limited partnership loss claims on line 25100, active partners,
tax shelters and the other exclusions in the approved scope remain
outside the amount comparison. The runner still reports unshared rows
separately, including the existing Quebec-only T2204 row 11 and
identification fields. All compared T691 rows agreed.

## December 26, 2026 · #250 Farm land and the capital gains deduction

The join of round 36 with the farm-land branch is `0f39f1e`. Both work
logs were retained. The first oracle pass agrees with all 599 hand-worked
returns and 73,501 values. Both type checks and all 5,702 npm tests passed
on the join. The targeted smoke run exposed an integration problem
before the full seeds.

In the directed cross-feature return the U.S. Social Security pension
is $100.00, the qualified land gain is $100.00 ($50.00 taxable), and
the rental loss is $85.01. The engine shows $64.99 on line 23600,
$50.00 on 25400, $15.00 on 25600, $65.00 on 25700 and zero on 26000.
The last two amounts follow T1. Form T1A Part 2 amount A is $150.00.
Amount B is $150.01, including the rental loss and both deductions.
Amount G is therefore $0.01, which requires the rental non-capital
loss carryover stop. With a rental loss of $85.00, G is zero and
the estimate can proceed. The engine's 25400 claim check omits the
treaty deduction and its later loss-column calculation omits 25400.
[Form T1A (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)

The corrected engine at `95951960` now includes both deductions in
the T1A check. At an $84.99 rental loss, the engine and oracle show
$0.01 on 26000. At $85.00 they show zero. At $85.01 both require
a carryover review. The engine reports `FARM_LAND_LOSS_CARRY` because
reducing the land deduction by one cent is enough to clear the loss.
[Form T1A (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)

### Worked T936, T657 and T691 controls

Seven directed hand cases assert 181 worksheet and return values.
The following calculations use the 2025 printed rows checked
December 26, 2026.

- T936 Chart A starts with $13,000.00 of taxable capital gains.
  It leaves $3,000.00 on row 14 after the qualified gain, and
  $2,500.00 on row 20 after removing the $500.00 of taxable
  trust gain. The $2,000.00 line 25300 claim also enters Part 1
  row 7. With $1,000.00 of investment interest and a $400.00
  rental loss, current expenses are $3,400.00. Current income
  is $2,930.00, including $180.00 of other trust and Fund 2
  income. Earlier expenses of $700.00 and earlier income of
  $200.00 give a $970.00 cumulative net investment loss. The
  annual limit is $9,500.00 and the cumulative limit is
  $8,855.00. With earlier gain and investment income values left
  blank, the cumulative limit falls to $8,155.00.
  T4A box 024 can report different kinds of annuities. It does
  not identify the part, if any, taxable under paragraph
  56(1)(d) for line 68100.
  [T936 (25), Parts 1–3 and Chart A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t936/t936-25e.pdf) · [T657 (25), Steps 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t657/t657-25e.pdf) · [CRA T4A box 024](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/completing-filing-information-returns/t4a-information-payers/t4a-slip.html)
- The lifetime case has a $530,000.00 annual limit and a
  $670,000.00 cumulative limit. An earlier $260,000.00 deduction
  on Chart 2 leaves $365,000.00 on Chart 2025 Part 2 amount P.
  It binds the maximum on Q, while the chosen claim one cent
  below it remains valid.
  [T657 (25), Chart 2 and Chart 2025 Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t657/t657-25e.pdf)
- With $400,000.00 of interest and a $1,250,000.00 qualifying gain,
  a $625,000.00 deduction gives $250,000.00 on T691 Part 1 row 87.
  Row 93 is $775,000.00, the minimum tax is $121,355.18, and the
  additional tax on Part 5 row 11 is $16,689.96. Adding a $100.10
  U.S. Social Security pension gives $15.02 on line 25600. T691
  row 1 increases by $85.08 while row 87 stays at $250,000.00.
  T1 41700 becomes $121,366.45 and SK428 row 68 becomes $8,342.75.
  [T691 (25), Parts 1 and 5–7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [SK428 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)

A focused comparison against `0f39f1e` checked 60 returns, with
13,965 return rows and 706 T691 rows. The only difference in that
comparison was the one-cent T1A integration witness above. All
599 hand-worked fixtures agreed with the oracle on that run.

The initial mixed smoke also caught issues in the checker. Its T936
preview treated every T4A box 024 payment as a paragraph 56(1)(d)
annuity, and its rental and equipment reconciliation counted the
gain from a separate non-qualified parcel. T936 line 68100 requires
the applicable property-income component, and Schedule 3 combines
the non-qualified parcel with other real estate sales on 13800.
The generator also created odd-cent T1436 earlier deductions that
could not equal twice the same T657 Chart 2 amount. Those random
entries now use a consistent history. Dedicated cases retain the
blank-row and one-cent boundaries.
[T936 (25), pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t936/t936-25e.pdf) · [Schedule 3 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) · [T1436 (2025)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1436/t1436-25e.pdf)

Both first full runs on `95951960` agreed on every return amount,
refusal and benefit. The couples reconciliation omitted separate
non-qualified farm land proceeds on Schedule 3 line 13599 in
177 pairs on seed 777571 and 175 on 777572. For pair 0 it expected
$307,008.88 but the line showed $372,743.90. The $65,735.02
difference is the separate parcel correctly reported on 13599.
Each flagged pair reconciles exactly after adding the proceeds
from its separate parcels. The checker now uses the same list of
other dispositions in its single and paired sale checks.
[Schedule 3 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf)

Both final seeds exited zero against `95951960`. Each checked
599 hand-worked returns and 73,501 fixture values, 12,000 random
returns, 5,912 other directed returns, seven worked cases, and
1,200 reconciled couples. The runs included 1,345 and 1,377 land
sale estimates owing minimum tax. Node 26.10.0 used four workers
and ran one seed at a time.

| Seed | Seconds | Base returns | Return rows | T691 rows | Benefit rows | Random land sales | Random land sales with foreign pension | Matched couple setup stops |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 777571 | 55.40 | 20,855 | 6,539,549 | 271,222 | 429,058 | 6,765 | 4,308 | 312 |
| 777572 | 52.16 | 20,852 | 6,624,625 | 272,911 | 433,201 | 6,734 | 4,287 | 309 |

Both type checks and all 5,706 npm tests passed. The estimator
leaves the Saskatchewan farm and small business credit on T1237
for separate calculation.

## December 26, 2026 · #251 Foreign pensions

Reviewed `1861346` before integration. The oracle uses the agreed
issue contract and the 2025 printed forms checked December 26, 2026.
T1 line 11500 takes the gross in Canadian dollars. The treaty relief
goes to 25600 and through 25700. Line 23600 includes the gross pension
before treaty relief, so OAS repayment, the age amount, medical thresholds, the
workers benefit and the family benefits use income before the deduction.
[Issue #251](https://github.com/rp6186030/canadian-tax-engine/issues/251) · [T1 (25), pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf)

- Two U.S. payments of $0.01 and $0.09 give $0.02 of treaty relief
  on $0.10 at 15%. At 50%, two $0.01 payments give $0.01 of relief,
  and one $0.01 payment also gives $0.01. At 15%, $0.03 gives a
  displayed zero on line 25600. The worksheet checks both age groups
  and $1,000 and $2,000 of taxable pension one cent either side.
  [CRA line 25600](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25600-additional-deductions.html) · [5000-D1 (25), page 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- Foreign-pension fixture 03 gives $36,000.40 on line 11500 and
  $5,400.06 on line 25600. D1 row 8 is $30,600.34. A full-year half
  split is $15,300.17 on T1032. The giver retains the treaty deduction,
  while the spouses share eligible pension income and any eligible
  withholding shown on their returns.
  [T1032 (25), Part 3 and Part 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf)
- Fixture 06 gives $49,534.56 of net income and a $6,185.18 treaty
  deduction. The T2209 and T2036 denominator is $43,349.38, with
  $8,300.00 on T2209 line 43300. The resulting credits are $466.26
  federal and $321.98 Saskatchewan. Directed cases also combine a
  taxable U.K. pension with U.K. interest and U.S. dividends. At
  $200.00 of tax the combined numerator is $18,500.07 when the U.K.
  pension is taxable at source and $7,000.06 when exempt. At $200.01
  the U.K. and U.S. amounts go to their respective sheets. The new
  pension adds nothing to T691 Part 4 rows 2 and 7 because the tax
  was on investments.
  [T2209 (25), notes 2–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) · [T2036 (25), rows 2–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf)
- A fully exempt $100.00 pension with a $1.00 RRSP deduction leaves
  $99.00 on 23600 and zero on 26000. T691 Part 1 row 1 uses −$1.00,
  with no add-back on row 17. T1A Part 2 includes the pension in A
  and puts the treaty relief in B. A $100.00 U.S. pension with
  $15.00 of treaty relief absorbs $85.00 of rental losses. Another
  cent of rental loss makes the carryover stop applicable.
  [T691 (25), Part 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [T1A (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)

The first runs agreed on every amount. Three returns reached more
than one independently supported refusal:

| Seed and return | Engine reason | Oracle reason and form check |
| --- | --- | --- |
| 777561, 10455 | T1206 adjusted income | The federal spouse amount before adjustment is $14,538.00 at 30300, which calls for T1206 Chart A. Schedule 6 column 2 rows 7–10 also need the signed partner income when line 23600 is zero and the reported RDSP repayment is $450.01. |
| 777562, 1232 | T691 Part 1 row 41 | The $24,299.95 prior loss needs classification to compute the Part 8 carryover. The line 45200 worksheet, column 2 rows 1–5, also needs the partner's signed income for a $450.01 RDSP repayment when line 23600 is zero. |
| 777562, 4961 | T1206 adjusted income | SK428 58120 is $5,310.99 before adjustment and needs T1206 Chart A. The adult disability transfer also needs the adjusted taxable income. Schedule 6 has no personal working income for the basic CWB claim. |

The oracle keeps the original form-supported checks. It recognizes the
T1206 stop when a positive federal or Saskatchewan claim is already
established and recognizes the T691 stop when the Part 8 calculation
already needs information. Directed controls include a zero spouse
claim to check that the T1206 reason is only available on an affected
claim. [T1206 (25), pages 4–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf) · [Schedule 6 (25), pages 2–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) · [5000-D1 (25), line 45200](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)

Both final seeds exited zero. Each checked 593 hand-worked returns
and 71,890 fixture values. Each generated 12,000 random returns, with
7,637 carrying a foreign pension, and 5,866 directed returns. Both seeds
compared 1,200 paired elections. Each reconciled 877 couples with at
least one foreign pension, including 652 with foreign pensions on
both sides. The one unavailable pair on 777561 had a matching refusal
on its transferring return.

| Seed | Seconds | Base returns | Return rows | T691 rows | Benefit rows | Reconciled couples | Compared setup stops |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 777561 | 47.98 | 20,616 | 6,537,064 | 218,280 | 446,507 | 1,199 | 133 |
| 777562 | 68.34 | 20,615 | 6,495,972 | 215,227 | 447,040 | 1,200 | 132 |

The counts include 881 and 856 foreign-pension estimates owing
minimum tax, plus 181 and 186 using an earlier carryover. Splitting
the Social Security entries, adding a zero pension, and asking for
benefits left the return amounts unchanged. Node 26.10.0 used five
workers, one seed at a time. Both type checks and all 5,651 tests
passed. The comparison covers the agreed input scope and leaves
foreign tax paid on a pension and unsupported treaty situations for
separate review.

## December 25, 2026 · #244 Minimum tax and #241 Equipment sales

The two feature branches were joined at `94b0cd6` for this review.
The merge retained both work logs. The checklist merge retained the
equipment recapture reminder and minimum tax carryover note. The
oracle was worked from the printed forms and the official CRA
instructions checked December 25, 2026.

- T691 Part 2 row 7 uses basic tax before the ordinary foreign tax
  credit and political credit. Part 3 applies both and Part 5
  compares the result with minimum tax after the special foreign
  tax credit. Part 6 row 14 goes to T1 41700 without removing
  the political credit a second time. In minimum-tax fixture 01,
  regular tax is $75,795.82 and minimum tax is $80,999.55.
  SK428 row 68 takes half of the $5,203.73 difference, or $2,601.87.
  [T691 (25), pages 6–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [SK428 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)
- In the foreign tax fixture, Part 4 uses $800.00 of special
  foreign tax credit, compared with $668.85 of ordinary credit.
  Part 7 row 12 multiplies $131.15 by the exact fraction
  $800.00 ÷ $1,200.00, giving $87.43. T2036 uses the $800.00
  special credit and SK428 row 70 is $400.00.
  [T691 (25), pages 7 and 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [T2036 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf)
- Part 8 uses the earlier assessed balance and the room in row 11.
  The carryover fixture starts with $6,500.00, claims $1,000.00
  at 40427 and uses $500.00 at SK428 61540. The remaining $800.00
  from 2018 expires and $4,700.00 carries to 2026. The project
  applies the oldest amount first. It uses the 2018–2024 years on
  the printed form.
  [T691 (25), page 10](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [CRA line 40427](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-40427-minimum-tax-carryover.html)
- Every sale contributes gross proceeds to Schedule 3 line 13599.
  T2125, T2042 and T1175 use only the lower of cost and net proceeds
  to close or reduce the class. Gain above cost stays out of the
  business or farm statement and CPP earnings. T691 note 3 counts
  rental-only taxable gains in row 6. Equipment gains feed row 15
  through Schedule 3. On T1175 the oracle rounds each capped sale
  to whole dollars while keeping cents for Schedule 3.
  [Guide T4002, chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) · [T1175 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf) · [Schedule 3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf)

The first comparison found that the oracle filled T2125 Part 3D
for four equipment-sale fixtures with no inventory entries. The
short instruction on the printed form refers to business income.
T4002 chapter 2 specifies that Part 3D applies to a business that
buys goods for resale or makes goods for sale. The engine and the
hand-worked fixtures use the direct carry from 8299 to 4A. The
oracle was corrected to follow the guide. When there is a cost
of goods worksheet, 3P and 8519 are still compared.

| Equipment-sale fixture | Amount carried directly to 4A |
| --- | ---: |
| 01 Carpenter with two Class 8 sales | $55,200.00 |
| 02 Designer with a terminal loss | $13,700.00 |
| 03 Recapture, CPP and CWB | $34,100.00 |
| 06 Parent with an equipment gain and share loss | $65,000.00 |

[T2125 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) · [Guide T4002, Part 3D](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-4.html)

The integrated test suite has six stale assertions in
`tests/engine/equipment-sale.test.ts`. At a $1,200.01 sale price,
three assertions expect the former generic stop. T691 Part 1
row 97 is $1,172.95 and row 98 is $1,172.94, leaving $0.01 of
minimum tax. Part 2 row 7 is −$2,345.88 while T1 42900 is zero.
The explicit negative-basic-tax stop follows the #244 contract.
The other three assertions expect the rental section as the field
for an unknown carrying charge. The integrated engine names
`rentalIncome.minimumTaxCarryingCharges`, where the filer can enter
the amount required by T691 Part 1 row 5. Both type checks and 5,601
of 5,607 tests passed.
[T691 (25), pages 1 and 5–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [T1 (25), page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf)

The comparison checks every displayed nonzero T691 row and the
applicable subtotals, including zeros. It allows a blank for an
optional source row whose amount is zero. For a rental loss with
unknown carrying charges, it uses the full-loss upper bound to
rule out minimum tax. It requires the actual charges to print
Part 1 if that bound does not clear the return. When two entries
independently prevent an estimate, the comparison accepts either
form-supported stop. Early runs exposed this for incomplete
foreign tax details alongside an excessive carryover claim or a
missing Part 1 amount.

Both seeds exited 0 against `94b0cd6` with Node 26.10.0 and
five workers. Each checked all 587 hand-worked returns and 71,195
values, 12,000 random returns, 5,819 directed returns and 1,200
couples. There were no remaining calculation, status, benefit or
couple differences. Each covered every eligible equipment class
on T2125, T2042 and T1175.

| Check | Seed 777484 | Seed 777485 |
| --- | ---: | ---: |
| Shared tax rows / T691 rows | 6,465,343 / 218,761 | 6,487,141 / 220,408 |
| Shared benefit rows | 439,145 | 441,081 |
| Random returns with minimum tax payable | 1,455 | 1,471 |
| Estimates with minimum tax payable / a carryover claim | 1,709 / 142 | 1,727 / 140 |
| Random equipment sales / with a rental sale / with a home sale | 6,458 / 2,889 / 5,512 | 6,495 / 2,887 / 5,542 |
| Equipment and rental proceeds reconciliations | 6,517 | 6,542 |
| Couples with two reconciled estimates | 1,198 | 1,198 |
| Couple setup stops checked and redrawn | 137 | 143 |
| Elapsed time | 46.49 s | 51.91 s |

## December 25, 2026 · #234 Spousal plans and #237 RDSP

The oracle was worked from the printed 2025 forms and the CRA
instructions checked December 25, 2026. It keeps each person's
ordinary net income and recalculates adjusted income only for the
programs that use it.

- In spousal-plan fixture 05, the earlier $4,500.00 uses $2,600.00
  from 2022 and $1,900.00 from 2023. Only $1,900.00 enters T2205
  row 7 for 2025. The form's example refers to line 5, while the
  printed rows and the “Lines 7 and 18” heading identify the prior
  amount as line 7. In fixture 03, row 10 uses $2,700.00 of the
  $4,450.00 contribution. Row 18 removes that use from Part 2.
  Row 21 assigns $1,750.00 to the contributor and row 22 carries
  $12,250.00 to the slip holder's T1 11500, including the RRIF
  minimum. The holder claims the slip withholding.
  [T2205 (25), both pages](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2205/t2205-25e.pdf)
- A transferor aged 64 can split eligible employer pension income
  while also receiving an attributed RRIF. The RRIF amount goes to
  13000 at that age, outside T1032 row 17 and its tax calculation.
  At age 65 the RRIF enters 11500 and the project stops if the
  spousal RRIF is partly attributed and has withholding. T1032
  provides no allocation for withholding retained by a slip holder
  after T2205. The linked returns test both persons and reconcile
  their combined RRSP and RRIF income to the source slips.
  [Federal Worksheet (25), page 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [T1032 (25), pages 2 and 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf)
- RDSP fixture 02 opens the 23500 worksheet with $96,000.00 on
  23400. Its $8,100.00 receipt and $100.00 repayment bring row 15
  to $88,000.00. Row 19 is zero and the same adjustment preserves
  the full line 25000 deduction. Fixture 06 has $81,614.00 on
  23400. After removing $400.00 and adding $1,500.00, the T4E
  chart uses $82,714.00. It gives $176.70 of EI repayment and
  passes $82,537.30 to worksheet row 15. The printed worksheet
  opens on unadjusted income. The CRA instructions test adjusted
  income. The project opens it if either test passes.
  [Federal Worksheet (25), pages 2 and 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [CRA line 23500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/completing-a-tax-return/deductions-credits-expenses/line-23500-social-benefits-repayment.html)
- Schedule 6 and the medical supplement start with signed income
  and floor each column after adding the repayment and removing
  RDSP income. A partner's reported zero may conceal a signed loss.
  If the income is at least the repayment, the adjusted column
  must be zero, with the unknown signed income and subtotal left
  blank. One cent more in repayments can require a review. CCB
  and CGEB start with reported 23600 and apply both persons'
  RDSP adjustments. T691 takes the receipt and eligible repayment
  through signed taxable income with no separate adjustment.
  [Schedule 6 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) · [Federal Worksheet (25), page 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [CCB](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html) · [CGEB](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4210/canada-groceries-essentials-benefit.html)
- The initial mixed run found carryover refusals in the oracle
  because its older T1A calculation omitted line 12500. T1A Part 2
  expressly includes 12500 in “Income from other sources”, which
  feeds A and D. The RDSP repayment on 23200 belongs in E. The
  new cent-boundary control uses a $2.00 business investment loss,
  or $1.00 on T1 21700. With no other income or deductions,
  $0.99 on line 12500 leaves a $0.01 loss at T1A L. At $1.00,
  amount L is $0.00 and the estimate can proceed. The engine's
  treatment was correct.
  [T1A (25), Part 2, pages 1 and 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)

Before the T1A correction, the oracle refused the following inputs
that the engine estimated. They shared the same missing source row.

| Seed | Random return indices | Couple setup index |
| --- | --- | --- |
| 777482 | 954, 2506, 2949, 6699, 7140, 7469, 8120, 8652, 9604, 10258, 11034, 11144, 11489 | 1244 |
| 777483 | 422, 674, 730, 2387, 2849, 3474, 3978, 5544, 7534, 8092, 8680, 9289, 9954, 11123, 11676 | — |

Both final seeds exited 0 against `dab65e1` with Node 26.10.0 and
five workers. Each checked 575 hand-worked returns and 67,416
values, including all 12 new fixtures, and ran 12,000 random and
5,692 directed returns. Each compared 1,200 couples, with 1,198
pairs reconciling to two estimates and two pairs containing an
expected stop. All 5,504 tests and both type checks passed.

| Check | Seed 777482 | Seed 777483 |
| --- | ---: | ---: |
| Shared tax rows / benefit rows | 6,828,202 / 509,893 | 6,894,008 / 506,791 |
| Random returns with spousal plans / RDSP | 8,400 / 8,572 | 8,400 / 8,572 |
| Random returns with both | 6,168 | 6,168 |
| Spousal plans with home sale / rental sale | 7,200 / 4,451 | 7,200 / 4,465 |
| RDSP with home sale / rental sale | 8,572 / 3,568 | 8,572 / 3,552 |
| T2205 Part 1 only / Part 2 only / both | 910 / 743 / 726 | 908 / 769 / 718 |
| T2205 with prior amount at row 7 / a copied amount | 541 / 2,378 | 532 / 2,414 |
| RDSP meets only the printed / adjusted 23500 test | 133 / 97 | 140 / 86 |
| RDSP with positive CWB / medical supplement | 571 / 755 | 579 / 748 |
| Couples with reconciled spousal plans / RDSP amounts | 949 / 857 | 949 / 857 |
| Couple setup stops checked and redrawn | 68 | 69 |
| Elapsed time | 55.42 s | 58.16 s |

## December 25, 2026 · #231 Selling a rental property

The oracle follows the printed 2025 T776 Areas A, D, E and F,
Schedule 3, and T691 note 3. Guide T4036 chapter 4 and Calculation A
were checked December 25, 2026, before comparing with the engine.
The directed cases cross opening UCC and capital cost at the cent,
with and without sale costs, for Classes 1, 3, 6, 8 and 12.
[T776 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf) · [Guide T4036](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html) · [Schedule 3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf)

- In fixture 01, gross proceeds of $336,000.00 go to 13599. The
  $250,000.00 capped building proceeds go through Area E to Area A,
  with $20,000.00 of recapture at 9947. Schedule 3 line 13800 takes
  the $4,000.00 building gain and $24,100.00 land gain. T1 12600 is
  $28,400.00 and T1 12700 is $14,050.00. Across accepted cases, the
  public Areas D and E totals plus the rental-only result on 13800
  reconcile to gross proceeds less selling expenses and land basis.
- The Calculation A grid includes a $90,000.00 opening UCC and
  $10,000.00 of additions. Line 9 is $100,000.00. With gross prices
  of $80,000.00 for the building and $45,000.00 for the land,
  line 13 assigns $100,000.00 to the building and line 16 leaves
  $25,000.00 for the land. A $20,000.00 land basis leaves a
  $5,000.00 land gain. When the land price equals its basis, line 13
  keeps the original building price. The form contract sends a
  changed allocation with building selling costs for review. The
  guide provides no method for those costs in Calculation A.
- A pooled building gets its proportionate share of opening UCC plus
  additions, based on capital cost, for Calculation A. A retained
  class can take CCA subject to the combined amount 5. A closed class
  uses 9947 or 9948 when column 7 is negative or positive,
  respectively. The shared-rental checks reconcile each owner's
  post-sale rental income, property shares and combined sale proceeds.
- T691 note 3 brings the taxable gain from rental dispositions into
  row 6. The directed boundaries vary the signed rental-only gain
  beside a share gain and compare the public result at one cent
  below, at and above minimum tax payable. The checker calculates the
  worksheet internally because the estimate does not publish it.
  [T691 (25), Part 1 and note 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

Both seeds exited 0 against `a860efa` using Node 26.10.0 and five
workers. Each checked all 563 hand-worked returns and 65,026 values,
including all six rental-sale fixtures. There were no amount, status,
benefit or couple differences. Rental sales paired with every other
reported part in both seeds. The expected stops and entry errors for
this part covered missing sale conditions, a flipped property,
building or equipment costs above the price, building costs when
Calculation A moves proceeds, a missing property-left answer and a
missing rental-group number.
Both type checks and all 5,357 tests passed.

| Check | Seed 777479 | Seed 777480 |
| --- | ---: | ---: |
| Random / directed returns | 12,000 / 5,582 | 12,000 / 5,582 |
| Shared tax rows / benefit rows | 6,915,412 / 519,895 | 6,935,065 / 523,100 |
| Random returns with a rental sale | 5,071 | 4,985 |
| Estimates with sale in Class 1 / 3 / 6 / 8 / 12 | 2,187 / 1,028 / 333 / 466 / 310 | 2,181 / 1,070 / 298 / 449 / 309 |
| Estimates with recapture / terminal loss | 1,380 / 1,120 | 1,382 / 1,124 |
| Estimates with property left / additions in the sale class | 952 / 1,813 | 974 / 1,790 |
| Calculation A changed / unchanged building proceeds | 808 / 472 | 812 / 478 |
| Estimates with a rental sale and another rental / home or land sale | 2,556 / 3,595 | 2,573 / 3,575 |
| Rental sale with benefit request / OAS repayment | 1,212 / 635 | 1,257 / 611 |
| Sale proceeds reconciled between T776 and Schedule 3 | 4,042 | 4,031 |
| Couples reconciled / couples with a shared rental sale | 1,200 / 342 | 1,200 / 341 |
| Couple setup stops checked and redrawn | 65 | 69 |
| Elapsed time | 58.52 s | 56.19 s |

## December 25, 2026 · #230 Homes received from a spouse or partner

The oracle uses the printed 2025 T2091(IND) and Schedule 3 and
Folio S1-F3-C2 paragraphs 2.69–2.72, checked December 25, 2026.
The Folio carries the transferor's ownership years to the recipient.
For a rollover on death, it counts years the transferor could have
designated. During life it counts the years they designated. Both
depend on the recipient meeting the residence requirement. The
project puts the original year in 9955 and uses one T2091 for the
shares with a common history. The form gives no layout for a rollover.
[Folio S1-F3-C2](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c2-principal-residence.html) · [T2091(IND) (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2091ind/t2091ind-25e.pdf)

- The joint purchase control uses 2014–2021 before a 2022
  transfer and 2022–2025 after it. That gives 12 years, including
  2022 once. The all-years and all-but-one cases use box 1 and
  accept an omitted cost for either share. For a partial exemption,
  fixture 05 combines $104,000.00 and $90,000.00 at T2091 line 10,
  then takes $160,833.33 off the $193,000.00 gain. Its $32,166.67
  on line 54 gives $16,083.34 of taxable capital gains. The
  undesignated control combines $600.00 and $400.01 before applying
  the $1,000.00 basis floor once.
- Joint and sole purchases with the same original year and transfer
  year use the same start year at 9955. When the seller first took
  ownership in 2024 and held it less than 365 days, Schedule 3 17905
  is Yes and a qualifying event enters 17906. A joint purchase in
  2018 uses the earlier actual ownership and has 17905 No. T2091
  uses deemed ownership for the exemption. The actual date for a
  mix of old and new shares follows the project's common-history rule.
  [Schedule 3 (25), pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf)
- An original sole purchase in 1984 for a seller born in 1986
  stops under the project scope, for either rollover confirmation
  answer. Paragraph 2.71 still requires the individual to meet the
  residence condition for the earlier years. A joint 1984 purchase
  is an entry error for that seller. The control with a seller born
  in 1984 reaches an estimate.
- The living-transfer controls include a $0.02 gain rounded entirely
  into the exemption and a $0.03 gain leaving $0.01. A missing or
  negative attribution answer stops the latter, including when
  a separate share loss would offset the gain. A second home with
  different years checks box 3 and both property numbers. Reusing
  an earlier designation year for the second home is rejected.
  [Guide T4037, transfers to a spouse or common-law partner](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html)

### Comparison

Both seeds exited 0 against `82ab39c` using Node 26.10.0 and five
workers. Each checked all 557 hand-worked returns and 63,616 values.
There were no differences in amounts, stops, benefits or coupled
returns. The control with the same combined basis and ownership and
designation years produced the same amounts without a rollover.
The random rollovers paired with every other reported part in both
seeds. Both type checks and all 5,303 tests passed.

| Check | Seed 777477 | Seed 777478 |
| --- | ---: | ---: |
| Base returns | 20,149 | 20,150 |
| Random / directed returns | 12,000 / 5,502 | 12,000 / 5,502 |
| Shared tax rows / benefit rows | 6,787,892 / 519,753 | 6,817,216 / 522,242 |
| Random returns with a home rollover | 6,176 | 6,160 |
| Rollover after death / during life | 3,102 / 1,478 | 3,112 / 1,474 |
| Originally joint / sole purchase | 2,157 / 2,423 | 2,179 / 2,407 |
| Rollover designation boxes 1 / 2 / 3 | 1,555 / 1,549 / 673 | 1,558 / 1,543 / 682 |
| Rollover with both costs / short ownership | 3,025 / 809 | 3,028 / 806 |
| Rollover with benefit request / OAS repayment | 819 / 829 | 822 / 782 |
| Rollover within one cent of minimum tax | 3 | 3 |
| Couples reconciled / couples with a transferred home | 1,200 / 253 | 1,200 / 254 |
| Couple setup stops checked and redrawn | 67 | 68 |
| Elapsed time | 54.58 s | 66.49 s |

## December 25, 2026 · #227 Joint investments

The oracle uses the 2025 T5, T3, federal worksheet, Schedule 3,
T2209 and T2036 and the CRA reporting instructions checked December
25, 2026. T5 box 23 and T3 box 18 identify a joint recipient with
code 2. The project also accepts a manual marker when the slip code
is absent. It applies the worksheet rates and limits to the amounts
the owner enters. There is no further split. CRA line 12100 generally
allocates joint interest by contributions, and T4015 asks each holder
to report their fair share of the T5 amounts.
[T5 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf) · [T3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t3/t3-fill-25e.pdf) · [Guide T4015](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4015/t5-guide-return-investment-income.html) · [Guide T4013, box 18](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4013/t3-trust-guide.html) · [CRA line 12100](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12100-interest-other-investment-income.html)

- The project allows one cent for the separately rounded taxable
  and credit boxes on a joint slip. An actual amount of $0.00 can
  have $0.01 taxable with a $0.00 credit. If actual and taxable are
  both $0.02, the maximum credit is $0.01. The respective limits
  for a sole-owner slip are $0.00 taxable and $0.00 credit. The
  controls check the limit and the cent above it on both dividend
  groups of each slip. The allowance does not let the taxable
  amount fall below actual or let the credit exceed actual.
  [Issue #227](https://github.com/rp6186030/canadian-tax-engine/issues/227) · [5000-D1 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- With $60.01 in T5 box 13 and $30.01 of ordinary unslipped joint
  interest, line 12100 is $90.02 without the joint confirmation.
  A declined confirmation stops active joint interest. Joint marks
  on blank or zero shares leave the estimate available. Interest
  on a tax refund remains personal.
- Each linked owner reports a separate slip share. The sum of those
  boxes agrees with the issuer amounts even if an odd cent goes to
  only one owner. The check reconciles the federal dividend and
  credit worksheets and Schedule 3 rows 17400 and 17600. It also
  compares the final form lines and benefits with the same amounts
  entered without the joint markers where both entries are valid.
- The foreign controls test $149.99, $150.00 and $150.01 of tax on
  $1,000.00 of income, and $200.00 and $200.01 of tax around the
  country-detail threshold. T2209 line 43100 is $150.00 when the
  owner enters $200.00 from various countries. One cent more
  requires the country breakdown. Direct and T5 tax use the 15%
  limit, while T3 box 34 uses the reported share.
  [T2209 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) · [T2036 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf)

### Comparison

Both seeds exited 0 against `44c8d35` using Node 26.10.0 and five
workers. Each checked all 551 hand-worked returns and 62,342 values.
There were no differences. The random cases paired joint investments
with every other reported part in each seed. Both type checks and
all 5,277 tests passed.

| Check | Seed 777475 | Seed 777476 |
| --- | ---: | ---: |
| Base returns | 20,110 | 20,110 |
| Random / directed returns | 12,000 / 5,445 | 12,000 / 5,445 |
| Shared tax rows / benefit rows | 6,709,624 / 517,857 | 6,714,243 / 519,167 |
| Random returns with joint investments | 10,286 | 10,286 |
| Complete comparisons with the same amounts entered without markers | 7,803 | 7,775 |
| Joint T5 other than interest only / joint T3 | 8,221 / 5,343 | 8,236 / 5,296 |
| Joint direct foreign income / sales | 4,673 / 5,195 | 4,689 / 5,200 |
| Joint unslipped dividends / interest | 7,636 / 8,320 | 7,635 / 8,320 |
| Joint interest only with confirmation left out | 13 | 10 |
| Joint investments with benefit requests / OAS repayment | 1,869 / 1,208 | 1,880 / 1,152 |
| Couples reconciled / couples reconciling joint slips | 1,200 / 460 | 1,200 / 460 |
| Couple setup stops checked and redrawn | 92 | 92 |
| Elapsed time | 57.05 s | 50.73 s |

## December 25, 2026 · #224 Home, cottage and land sales

The oracle uses the printed 2025 T2091(IND) and Schedule 3 and
the 2025 Guide T4037, checked December 25, 2026. The year count
includes both the acquisition year and 2025 in the supported cases.
The designation confirmation covers the family and any December 31
acquisition. Line 17900 selects box 1 for one designation leaving
at most one year, box 2 for one leaving more years, and box 3 for
several designated properties. A second sale without a designation
leaves the first selection in place.
[T2091(IND) (25), pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2091ind/t2091ind-25e.pdf) · [Schedule 3 (25), pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf)

- Box 1 completes Section 1 of T2091 and omits a gain for that
  property on 15800. In fixture 02, the cottage's $50,000.00 gain
  and three designated years give $20,000.00 on line 23 after the
  extra year. The remaining $30,000.00 enters Schedule 3 via line 54.
  Fixture 03 works both property sheets separately before combining
  their lines 54.
- The $1,000.00 floors apply to proceeds and basis separately for
  undesignated personal-use sales. $1,000.01 of proceeds and $999.99
  of basis give a $0.01 gain before selling costs. A $0.01 selling
  cost leaves zero. A second personal loss cannot offset the gain.
  The investment land controls combine signed 13800 with 15800 and
  the gain or loss on shares before the 50% inclusion calculation.
  [Guide T4037, chapter 2](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html)
- The short-hold controls check each box on 17906 and combine the
  applicable events when more than one home was held for less than
  365 days. Without an exception, the flipped-property rule stops
  the estimate. A 2025 acquisition cannot be held for 365 days
  for a covered 2025 sale under the entry contract.
- The partial-exemption and other gains enter the T691 minimum-tax
  comparison through Schedule 3 19700 and T1 12700. The OAS controls
  include a $6,535.00 taxable gain. At net income before adjustments
  of $93,454.03, repayment rounds to $0.00. At $93,454.04, it rounds
  to $0.01 on T1 line 23500. The linked cases work both partners'
  benefits from their own and their partner's income after the gain.
  [T691 (25), Part 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### First comparison and corrections

Both first runs flagged `Schedule 3 box 3 with cottage basis 220001`.
The cottage's $1,800.01 proceeds less $2,200.01 basis give an economic
loss of $400.00. Folio S1-F3-C2 paragraph 2.31 deems that loss nil.
The engine's zero is correct before applying the extra year. The
first oracle carried the loss through the exemption formula and
invented a $133.33 gain. The table shows the original comparison.
[Folio S1-F3-C2, paragraph 2.31](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c2-principal-residence.html)

| Row | First oracle | Engine and corrected oracle |
| --- | ---: | ---: |
| Cottage T2091 lines 18 and 19 | −$400.00 | $0.00 |
| Cottage T2091 line 21 | −$1,600.00 | $0.00 |
| Cottage T2091 line 23 | −$533.33 | $0.00 |
| Cottage T2091 lines 24 and 54 | $133.33 | $0.00 |
| Combined Schedule 3 15800 | $7,915.36 | $7,782.03 |
| T1 12700 | $3,957.68 | $3,891.02 |
| T1 48500 | $8,524.52 | $8,500.02 |

The five OAS and benefits controls at −1, 0, +1, +3 and +4 cents
relative to the 23400 threshold initially omitted the two required
zero fields for interest credited but not received and interest on
a tax refund. The engine correctly returned entry errors before it
could produce an estimate. The controls now enter both zeros.

### Final comparison

Both seeds exited 0 against `d4e5a33` using Node 26.10.0 and five
workers. Each checked all 545 hand-worked returns and 61,056 values
with zero differences in amounts, stops, benefits or linked returns.
Both type checks and all 5,234 tests passed. The random sales mixed
with every other reported part in both seeds.

| Check | Seed 777473 | Seed 777474 |
| --- | ---: | ---: |
| Base returns | 19,870 | 19,875 |
| Random / directed returns | 12,000 / 5,270 | 12,000 / 5,270 |
| Shared tax rows / benefit rows | 6,708,994 / 522,935 | 6,678,679 / 524,722 |
| Random returns with sales | 10,286 | 10,286 |
| 17900 boxes 1 / 2 / 3 | 3,392 / 1,533 / 985 | 3,394 / 1,519 / 963 |
| 17905 yes / no | 1,403 / 5,495 | 1,415 / 5,449 |
| With OAS repayment / a benefit request | 1,248 / 1,942 | 1,259 / 1,926 |
| With investment land loss / positive 15800 | 1,334 / 4,829 | 1,328 / 4,779 |
| Within one cent of minimum tax | 3 | 3 |
| Couples reconciled / sharing a home sale | 1,200 / 492 | 1,200 / 491 |
| Couple setup stops checked and redrawn | 33 | 38 |
| Elapsed time | 35.44 s | 37.62 s |

## December 25, 2026 · #225 Co-owned rental property

The oracle uses the saved T776 E (25) and Guide T4036 Rev. 25,
checked December 25, 2026. Line 8299 and T1 line 12599 carry the
whole gross rent. Whole expenses after personal use and whole net
rent stay on amounts 1 and 9369. Multiply signed 9369 by the entered
ownership share and round once at amount 2. Subtract only the owner's
separate costs at 9945 before amounts 3 through 5.
[T776 (25), pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf) · [Guide T4036, chapter 2](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html)

- At 37.5%, whole net rent of −$1,000.04 gives an exact share of
  −$375.015 and amount 2 of −$375.02. At 50%, a $0.01 whole loss
  gives −$0.01 on each return, within one cent of the whole after
  adding them together. The controls also cover one-third shares
  and the smallest and largest percentages below 100% in the entry.
- $10.01 of whole profit gives $5.01 at 50%. A $5.02 own expense
  on 9945 produces a $0.01 loss. CCA cannot increase that loss.
- A loss of $8.01 in one group and profit of $100.02 in another
  leave $92.01 at combined amount 5. Adding a third loss of $0.02
  lowers the cap to $91.99. The directed controls check both exact
  caps and claims one cent either side. The entry already limits Area A
  to the owner's share. Endnote 10 carries that share to 9936.
  T1 line 12600 takes the combined amount 5 less that CCA.
  [T776 (25), page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf#page=7) · [Guide T4036, chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html)
- A separate directed case reaches a one-cent rental loss through
  interest on 9945. T691 Part 1 row 5 includes the owner's qualifying
  interest, row 6 floors net rent plus row 5 at zero, and row 7 adds
  back the loss where the interest covers it. The live comparison
  checks the minimum-tax decision under the existing full-loss bound.
  [T691 (25), Part 1 rows 5–7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
- The checker expects a stop when the person marks the rental
  exceptions question, including before they enter amounts. T776 page 1
  asks owners to resolve whether a partnership exists before Part 1.

The first two runs found five diagnostic differences per seed and no
amount differences. At 0.000001% ownership, Class 6 opening UCC and
additions each rounded to $0.00 in seed 777471 return 1207, but the
generator still chose a $13.01 claim. Area A columns 2 and 3 give a
zero base, so the correct class maximum is $0.00. The engine was right
to reject the claim. The generator now uses the owner's rounded basis
and the class maximum when choosing a claim.

### Comparison

Both seeds exited 0 against `76d7764` using Node 26.10.0 and five
workers. Each checked all 539 hand-worked returns and 59,785 values,
with no differences in amounts, stops, benefits or linked returns.
Both type checks and all 5,193 tests passed. The random cases paired
shared rentals with every other reported part in each seed.

| Check | Seed 777471 | Seed 777472 |
| --- | ---: | ---: |
| Base returns | 19,770 | 19,774 |
| Random / directed returns | 12,000 / 5,201 | 12,000 / 5,201 |
| Shared tax rows / benefit rows | 7,027,322 / 553,250 | 6,985,193 / 554,049 |
| Random returns with co-owned rent | 6,167 | 6,099 |
| Shared rent with profit and loss groups | 2,627 | 2,594 |
| Profit share turned into loss by own costs | 212 | 205 |
| Shared rent with CCA at the combined limit | 12 | 10 |
| Shared rent with a benefit request | 1,341 | 1,357 |
| Shared rent within one cent of minimum tax | 3 | 3 |
| Couples reconciled / sharing a rental | 1,200 / 481 | 1,200 / 482 |
| Couples with several shared rental groups | 320 | 322 |
| Couple setup stops checked and redrawn | 10 | 14 |
| Elapsed time | 35.96 s | 37.28 s |

## December 25, 2026 · #217 T4A fees reported in an earlier year

The oracle uses the saved 2025 T4A, T2125, T2042 and T1163 and the
CRA guides, checked December 25, 2026. With accrual accounting, the
fees belong to the year earned. The amount already reported changes
the slip comparison and triggers a reminder to explain the difference
to the CRA. T2125 gross sales and T2042 line 9601 still take the entered
current-year amount. T1163 uses its existing accrual question and letter
reminder.
[T4A (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf) · [T2125 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) · [T2042 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) · [Guide T4002, chapter 1](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-3.html) · [Guide RC4060, chapter 1](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4060/rc4060-03.html)

- Two matching slips with $120.00 and $80.01 leave $150.00 of
  current fees when $50.01 was reported earlier. The directed cases
  check this exact amount and one cent on each side. Entering $200.02
  or reporting an earlier amount without a matching slip stops the
  return, including when the only slip has the other fee box.
- Reporting the full $200.01 earlier with no current activity leaves
  $13.07 of slip withholding on T1 line 43700. There is no current
  business or farm income and no self-employment CPP on those fees.
- The comparisons include omitted, null and zero amounts, cash and
  accrual methods for commissions and farms, and a former business
  alongside a current farm and vice versa. An early probe found four
  cases with both an unconfirmed commission method and an amount above
  the slips. The checker now expects the method question first. Both
  answers independently prevent the estimate. No form amount changed.

### Comparison

Both seeds exited 0 against `611d0f3` using Node 26.10.0 and five
workers. Each checked all 533 hand-worked returns and their 58,493
values. Both type checks and all 5,173 tests passed. There were zero
differences in amounts, stops, reminders, benefits or coupled returns.

| Check | Seed 777451 | Seed 777452 |
| --- | ---: | ---: |
| Base returns | 19,647 | 19,645 |
| Random / directed returns | 12,000 / 5,083 | 12,000 / 5,083 |
| Shared tax rows / benefit rows | 6,909,442 / 555,122 | 6,882,752 / 553,116 |
| Random returns with an earlier amount | 3,743 | 3,843 |
| Accepted returns compared with the entry omitted | 1,814 | 1,855 |
| Accepted returns compared with fully earlier fees removed and withholding retained | 1,006 | 1,038 |
| Earlier-fee reminders / entry stops | 3,297 / 124 | 3,383 / 124 |
| Couples reconciled / with an earlier amount | 1,200 / 290 | 1,200 / 291 |
| Couples with an earlier amount on one return and T1163 on the other | 45 | 45 |
| Couple setup stops checked and redrawn | 12 | 10 |
| Elapsed time | 35.88 s | 35.42 s |

The random returns paired an earlier amount with every other part
available on the same return. The AgriStability combination was checked
as a stop for one filer and as an estimate with separate filers in a
couple. The checker verifies the CRA letter reminder's presence. The
letter itself is prepared outside the estimate.

## December 25, 2026 · #215 Child care while studying

The oracle uses the saved T778 E (25) and CRA Folio S1-F3-C1,
checked December 25, 2026. It calculates rows 15–25 using income
before 21400 and 23500 and carries the new deduction through the
return and the separate benefit estimates. The linked test prepares
the higher earner first, carries that person's total on 21400 to
the lower earner's row 8, and works both returns again for the
partner's credits, benefits and transfers.
[T778 (25), pages 2–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf)

Each limit can bind by itself. The following directed cases use one
child under seven and the $8,000.00 annual limit.

| Limiting row | Worked amount |
| --- | --- |
| 18 (67990) | Two full-time weeks at $200.00 give $400.00. |
| 19 | $8,000.00 annual limit less the $7,900.00 basic claim leaves $100.00. |
| 20 | $6,100.00 of costs less the $6,000.00 basic claim leaves $100.00. |
| 21 | $6,000.00 of pay less $5,850.00 of job costs gives $150.00 before child care and repayments. Two thirds gives $100.00. |
| 22 | Twenty-five Part C weeks at $200.00 give $5,000.00 on 67980. Subtracting $4,800.00 on line 6 leaves $200.00. |

- In fixture 04, line 13 is $1,300.00 and line 6 is $7,750.00.
  There is no excess, so row 22 is zero and row 25 preserves
  the $1,300.00 claim from Part C. Lower and equal earners stop
  at row 9 even if they enter 16 shared weeks and the Part C
  count is zero. A higher earner who reaches Part D still needs
  sufficient weeks on Part C.
  [Folio S1-F3-C1, paragraphs 1.37 and 1.46](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c1-child-care-expense-deduction.html)
- With $6,000.00 on row 6 and costs of $5,999.99, row 7 is lower
  and Part B supplies the claim. At $6,000.00 of costs, the rows
  tie but nothing remains on row 20. Blank counts can be accepted
  there. One cent more of eligible costs makes the counts matter
  and the blank entry stops. The separate controls cover 53 weeks,
  12 months and mixed periods at and beyond the calendar limits.
- The coupled workers-benefit control carries $4,800.00 on row 14
  and $200.00 on row 23 to $5,000.00 on row 25. The lower earner has
  $5,100.00 of income and their row 8 uses the full $5,000.00.
  Their row 9 is zero. The claimant's net income is $2,200.00 and
  their line 45300 is $2,511.00. The family benefit comparison uses
  the same two net incomes.
- The probe's reminder comparison initially treated any box 105
  amount as evidence of a study award. T778 requires qualifying
  enrolment and a slip alone does not establish it. The check now
  distinguishes a generic award from an entered full-time exemption
  or part-time award. Tuition months can also trigger the reminder.
  The reminder changes no amounts.
- T691 Part 1 row 52 carries line 21400. The live check observes
  its effect on the minimum-tax decision, including at zero and
  one cent either side. The six figures for row 52 in the
  hand-worked notes also agree with the oracle.
  [T691 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### Comparison

Both seeds exited 0 against `cb40559`. The 533 hand-worked returns
agreed on 58,493 values, including 1,480 in the six new fixtures.
Both type checks and all 5,159 tests passed.

| Check | Seed 777431 | Seed 777432 |
| --- | ---: | ---: |
| Base returns | 19,321 | 19,321 |
| Random / directed returns | 12,000 / 4,757 | 12,000 / 4,757 |
| Shared tax rows | 6,879,471 | 6,863,007 |
| Benefit rows | 553,845 | 553,834 |
| Random returns with a study answer | 2,400 | 2,400 |
| Part D returns with an additional deduction | 124 | 116 |
| Unique minimum at rows 18 / 19 / 20 / 21 / 22 | 34 / 17 / 53 / 10 / 88 | 31 / 12 / 56 / 11 / 77 |
| With a disabled child / taxable scholarship / tuition | 163 / 39 / 62 | 148 / 36 / 54 |
| With a partner / a benefits request | 105 / 25 | 103 / 13 |
| With CWB / disability supports | 42 / 31 | 27 / 31 |
| With farm program income / clergy deduction | 35 / 94 | 33 / 73 |
| With EI / OAS repayment | 13 / 6 | 10 / 1 |
| Within one cent of minimum tax | 3 | 3 |
| Study reminders | 379 | 378 |
| Stops because missing study counts could affect Part D | 8 | 10 |
| Couples reconciled | 1,200 | 1,200 |
| Couples checked with Part C and D / additional Part D claim | 63 / 22 | 67 / 29 |
| Couple setup stops compared | 12 | 12 |
| Slip order / empty / all-zero / split checks | 832 / 833 / 834 / 833 | 821 / 822 / 823 / 822 |
| Discrepancies | 0 | 0 |
| Node 26.10.0 with five workers | 29.64 s | 35.17 s |

Random returns paired the study input with every sampled part except
couple CWB. The directed couple with both Part D and couple CWB covers
that combination. The runner compared refused setup returns separately
and drew replacements for the full pair reconciliation.

The calendar and income checks apply to the data entered. Actual school
records, enrolment eligibility and the filing screens are outside this
comparison.

## December 25, 2026 · #211 AgriStability and AgriInvest farm income

The oracle uses the saved T1163 E (25), T1175 E (25), AGR-1 (25)
and Guide RC4060, checked December 25, 2026. The combined checks
include clergy housing, business investment losses, child care,
both returns from couples, and the separate family benefit estimates.

- Fixture 01 has $599.00 of profit before current home expenses.
  T1175 row 9 adds $1,293.00 to T1163 line 9896 and changes line
  9969 to a $694.00 loss. Line 9942 then adds $694.00 of purchased
  inventory. T2042 would still show the $599.00 profit before
  taking home expenses, so its mandatory adjustment would be zero.
  The $49,600.00 optional adjustment leaves final T1163 profit of
  $49,600.00, $694.00 more than the equivalent T2042.
  [T1163 (25), pages 4–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1163/t1163-25e.pdf) · [Guide RC4060, lines 9941–9942](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4060/rc4060-05.html#line9942)
- In fixture 03, $5,969.00 of loss on 9969 less $362.00 on
  9940 gives a $6,331.00 loss on amount A. The $2,981.00 mandatory
  adjustment leaves a $3,350.00 loss on 9944. The $1,581.00
  add-back on 9934 leaves $1,769.00 to deduct. T1175 carries the
  $1,581.00 of home expenses to a later year.
  [T1175 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf)
- Fixture 02 uses $2,250.00 of recapture on 9575 and $1,032.00 of
  terminal loss within 9896. T1175 endnote 3 and T1163's printed
  income line govern the recapture even though RC4060 chapter 4
  names 9600. In fixture 05 the running costs of $4,588.04 go to
  9819 as $4,588.00. The $2,354.92 of loan interest goes to 9829
  as $2,355.00. Positive Fund 2 of $1,783.47 goes to T1 line
  13000 in cents. The negative AGR-1 box 18 controls correctly
  stop with the scope reason for the separate deduction on 23200.
  [T1175 (25), endnote 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf) · [Guide RC4060, chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4060/rc4060-06.html) · [AGR-1 (25), box 18](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/agr-1/agr-1-fill-25e.pdf)
- Custom feeding belongs in Total A and its purchases in Total C.
  For the directed cash farm with $10,000.00 on 9950 and $2,175.00
  spread over the four other supported fee lines, the issue's
  rounding allowance gives a box 048 limit of $12,176.50.
  The return with $12,176.51 stops. The accrued-fee reminder applies
  to accrual farms because the slip can include fees already reported.
  The accrual stock controls exercise -$2.49, -$2.50 and -$2.51
  on 9950 and 9960. They print as -$2.00, -$3.00 and -$3.00.
  Negative cash entries are invalid.
  [Guide RC4060, chapter 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4060/rc4060-05.html)

### Differences found during development

- Couple 699 in both seeds exposed an oracle rounding error on 9829.
  Chart C allows $78.99 and the farm-use ratio is 9,000 ÷ 18,000.
  The share is exactly $39.495. T1163 rounds the amount on 9829
  to $39.00. The checker had rounded to cents first, producing
  $40.00. The $1.00 farm profit difference then flowed into
  Schedule 8, net income and the partner's entered amounts. The
  smallest directed version allocates half of $0.99 of truck interest.
  The exact $0.495 rounds to zero on 9829. Half of $1.00 rounds
  to $1.00. The engine is right. The initial probe also lacked the
  engine's supplemental Chart A financing entries. They provide the
  amounts underlying 9829 and do not enter the running-cost subtotal.
  [T1163 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1163/t1163-25e.pdf) · [Guide RC4060, line 9829](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4060/rc4060-05.html#line9829)
- Random return 6518 in seed 777411 and return 1586 in seed 777412
  each have two independent stops. On T1175 column 21, the Class 8
  basis of $4,072.00 allows $477.00 after 214 days. The entered
  $477.58 rounds to $478.00. The second return's Class 50 basis
  of $2,403.00 allows $655.00 after 181 days. Its $655.52 claim
  rounds to $656.00. Both filers also had pensionable wages and
  started receiving CPP in 2025. Schedule 8 Part 2 requires a
  prorated exemption whose month count is unresolved. The engine
  correctly stops for that reason and the oracle now checks both.
  [T1175 (25), Area A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1175/t1175-25e.pdf) · [Schedule 8 (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)

### Comparison

Both runs exited 0 against `f6ebe00`. The 527 hand-worked returns
agreed on 57,013 values, including 910 in the six new fixtures.
Both type checks and all 5,125 tests passed.

| Check | Seed 777411 | Seed 777412 |
| --- | ---: | ---: |
| Base returns | 19,232 | 19,232 |
| Random / directed returns | 12,000 / 4,675 | 12,000 / 4,675 |
| Shared tax rows | 6,761,075 | 6,800,003 |
| Benefit rows | 542,547 | 548,535 |
| Random returns with T1163 input | 3,819 | 3,826 |
| Cash / accrual T1163 calculations | 2,621 / 959 | 2,644 / 969 |
| Negative Total A / negative Total C | 423 / 471 | 425 / 483 |
| Mandatory inventory / optional inventory / home expense add-back | 1,073 / 1,402 / 462 | 1,050 / 1,424 / 477 |
| Mandatory inventory with current home expenses | 270 | 278 |
| Loan interest / lease costs on 9829 | 983 / 249 | 1,008 / 257 |
| CCA / recapture / terminal loss | 3,207 / 834 / 786 | 3,247 / 826 / 786 |
| Main loss / restricted loss with T1A Part 4 P / prior restricted loss | 780 / 677 / 252 | 779 / 691 / 260 |
| Fund 2 with T1163 / without T1163 | 765 / 1,623 | 767 / 1,641 |
| With T4A box 048 / accrued-fees reminders | 1,067 / 115 | 1,108 / 114 |
| With clergy deduction / allowable business investment loss | 1,704 / 1,137 | 1,719 / 1,137 |
| With child care / workers benefit / disability supports | 803 / 467 / 1,232 | 825 / 475 / 1,261 |
| With OAS / EI repayment / benefits request | 299 / 438 / 582 | 295 / 427 / 587 |
| Within a cent of minimum tax | 3 | 3 |
| Couples reconciled | 1,200 | 1,200 |
| Couples with one or both / both on T1163 | 461 / 327 | 461 / 327 |
| Couple setup stops compared | 11 | 11 |
| Slip order / empty / all-zero / split checks | 803 / 804 / 805 / 804 | 822 / 823 / 824 / 823 |
| Discrepancies | 0 | 0 |
| Node 26.10.0 with five workers | 30.51 s | 33.57 s |

Each seed paired T1163 with every other random part except a separate
self-employment business, which the directed T1163 and T2125 return
covers as a scope stop. Couple setup stops were separately compared
before replacements were drawn. They arose from excessive equipment
CCA claims, a business investment loss carryover or negative T1-M
net eligible income.

The check verifies income tax and the separate family benefit estimates.
Participation, commodity eligibility and the AgriStability and AgriInvest
payments are outside its scope. The fixtures verify the oracle's T691 rows.
The live comparison checks the resulting minimum-tax decision.

## December 25, 2026 · #207 clergy residence

Checked T1223 E (25), T1-M E (25), T777 E (25), T1A E (25), the
Federal Worksheet and the CRA reporting pages on December 25, 2026.
The two T1223 month entries are counts. A qualifying job with
$10,500.00 of income and $5,250.00 of rent gives $3,500.00 on
row 10 for three months and $4,000.00 for four. With a $7,000.00
provided home, the section C limit makes the claim $10,500.00
either way. Without the provided home, an unanswered part month
changes the deduction and requires the CRA's answer.
[T1223 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1223/t1223-25e.pdf)

- When row 6 and row 7 both show $1,200.00, row 8 and row 10
  are zero. The engine correctly shows section B because the
  filer entered an owned or rented home. The oracle initially
  omitted the worksheet at zero and treated the month counts
  as dollars in the live comparison. Neither changed tax.
- The CRA's reporting instruction for 10400 applies to the
  clergy housing in boxes 14 and 30 even when the deduction
  works out to zero. A single $45,000.00 T4 with $0.01 of
  confirmed clergy housing and equal rows 6 and 7 leaves
  $44,999.99 on 10100, $0.01 on 10400 and $0.00 on 23100.
  The initial oracle kept the penny on 10100. The engine
  routes it correctly. With no clergy entry, BrightTax has
  no identified clergy share of box 30 to move.
  [CRA line 10400, clergy housing instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-10400-other-employment-income.html)
- A $20,000.00 new-workplace T4 and a $6,000.01 share of line
  23100 give $13,999.99 on T1-M row 28 before any other applicable
  deductions. At $14,000.00 of costs, row 29 is $13,999.99 and
  row 30 is $0.01. A split return without the 23100 share cannot
  supply row 28. Where both the T777 home-office limit and moving
  costs were unresolved, the engine reported the moving stop first.
  [T1-M (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1-m/t1-m-25e.pdf)
- In the same-job control, T777 row 54 claims $1,000.01.
  At $16,000.00 on row 53 and $15,000.00 on 23100, only
  $1,000.00 would remain if the clergy deduction came first.
  The forms do not resolve that order. One more cent on row 53
  restores the full $1,000.01. The 23100 deduction is irrelevant
  to that job's limit when the office serves a separate job.
  The T2125 and T2042 controls instead carry the home-office
  deduction from 9945 to T1223 row 7 for the same home and period.
  [T777 (25), rows 51–55](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t777/t777-25e.pdf) · [Guide T4044, chapters 2 and 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html)
- The Federal Worksheet subtracts 23100 from earned employment
  income after excluding wage-loss payments. With $4,389.99 of
  resulting earnings the directed filer receives no supplement.
  At $4,390.00 and one cent above, the listed costs hit the
  $1,504.00 supplement cap. Adding $1,000.07 of wage-loss
  replacement to the same pay leaves all three results unchanged.
  [Federal Worksheet (25), page 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- In the T1A control, $20,000.00 of T4 income less the $6,000.00
  clergy deduction leaves $14,000.00 in Part 2 income. A $2,000.00
  farm loss and a $12,000.00 allowable business investment loss use it
  in full. Increasing the allowable loss by one cent produces $0.01
  on G, all attributable to the farming-loss balance on K, leaving
  $0.00 on L. The return stops for the unused farm loss.
  [T1A (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)
- The three minimum-tax controls carry $6,000.01, $13,000.03 and
  $19,000.04 to T691 row 60. They compare estimates one cent
  below and at zero to the stop one cent above, where Part 5
  rows 3 and 4 give $76,077.21 and $76,077.20.
  BrightTax does not publish a T691 ledger. The hand-worked
  checks cover its recorded values and the live check compares its
  effect on the estimate decision.
  [T691 (25), Parts 1 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### Comparison

Both seeds exited 0 against `9c180ce`. All 521 hand-worked returns
agreed on 56,103 values, including 946 values in the six clergy
fixtures. Both type checks and all 5,085 tests passed.

| Check | Seed 777381 | Seed 777382 |
| --- | ---: | ---: |
| Base returns | 19,112 | 19,114 |
| Random / directed returns | 12,000 / 4,566 | 12,000 / 4,566 |
| Shared tax rows | 6,736,435 | 6,669,607 |
| Benefit rows | 556,952 | 555,739 |
| Random returns with a clergy entry | 6,794 | 6,792 |
| Provided / owned or rented / both | 1,699 / 3,395 / 1,700 | 1,701 / 3,398 / 1,693 |
| With tips / commissions / stock options / wage-loss pay | 4,355 / 3,365 / 2,430 / 940 | 4,346 / 3,355 / 2,428 / 877 |
| With a moving deduction | 2,118 | 2,049 |
| With home office deduction on T777 / T2125 / T2042 | 2,006 / 311 / 359 | 1,952 / 304 / 344 |
| With medical supplement / workers benefit | 1,011 / 819 | 995 / 804 |
| With child care / T929 / northern deduction | 1,077 / 1,908 / 3,702 | 1,066 / 1,872 / 3,657 |
| With farm loss / business investment loss | 1,022 / 1,741 | 986 / 1,710 |
| With OAS / EI repayment | 480 / 712 | 510 / 728 |
| With a benefits request after a positive deduction | 991 | 973 |
| Within one cent of minimum tax | 9 | 9 |
| Couples reconciled | 1,200 | 1,200 |
| Couples with one or both / both deducting 23100 | 538 / 103 | 537 / 101 |
| Couple setup stops compared | 0 | 2 |
| Unchanged tax when benefits requested | 3,150 | 3,152 |
| Slip order / empty / all-zero / split checks | 840 / 841 / 842 / 841 | 836 / 837 / 838 / 837 |
| Discrepancies | 0 | 0 |
| Node 26.10.0 with five workers | 32.42 s | 28.38 s |

The two additional setup comparisons in seed 777382 both stopped
because T1-M row 28 would be negative. The engine gave the same
reason and the checker drew replacements.

Both runs confirmed the stops for an unconfirmed employment status,
qualifying function, pay and housing, or costs and claim order. They
also confirmed the entry errors for a missing section B, housing above
the slip amount and a missing or excessive new-workplace share. The
directed part-month and other-claim stops follow the T1223 calculations
above. The T777 stops reflect an unresolved limit when the office may
serve the qualifying job.

The checks use entered confirmations for qualifying work, housing costs
and which person claims first. They do not verify those facts or a
CRA decision about part months. For housing outside the T4, the check
compares the project's documented scope stop.

## December 25, 2026 · #208 allowable business investment loss

The oracle uses the saved 2025 T1436, Schedule 3 and T691, the
2025 T1A and Guide T4037 chapter 5, checked December 25, 2026.
The partial-reduction fixture gives $26,000.00 on T1436 row 7
and $21,000.00 on row 14, leaving $5,000.00 on rows 15 and
17. Subtracting the reduction from the $15,555.57 gross loss
leaves $10,555.57. The half-rate deduction goes to 21700 as
$5,277.79. The $5,000.00 goes to Schedule 3 line 17800 and
reduces $6,500.00 of gains to $1,500.00 before the inclusion rate.
[T1436 E (2025), pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1436/t1436-25e.pdf) · [Schedule 3 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf)

- In the mixed 25300 control, a $1,500.07 disposition gain,
  $500.07 of T3 gains and $200.03 of T5 gains give $2,200.17
  before the $500.03 reduction. Schedule 3 line 19900 and
  T1 line 12700 are $850.07, the limit on 25300. A claim of
  $850.08 is rejected.
- In the OAS control, a gross loss of $15,289.64 gives $7,644.82
  on 21700 and leaves $101,155.18 on 23400. The $1,155.18
  repayment brings net income to $100,000.00, the amount on
  25300. One more cent of gross loss adds one cent to T1A
  amount B and leaves a carryover. The EI control has
  $86,232.14 on 23400 and a $1,232.14 repayment. At a
  $14,535.72 gross loss, the $85,000.00 on 25300 still uses
  the full allowable loss. One cent more gives an unused
  amount. [T1A (25), Part 2 amounts B and E–L](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)
- In the commission and rental control, a gross loss of
  $59,419.68 gives $29,709.84 on 21700. Net income is
  $800.02, exactly the stock-option deduction in amount B.
  One cent more of gross loss gives $29,709.85 on 21700 and
  a one-cent non-capital carryover. The rental loss and ABIL
  both enter B, so either reason can describe the same T1A
  stop in this case. A deductible farm loss is also counted
  in H, where it can produce a distinct farming carryover.
- Seed 777361 case 8184 has two independent stops. The
  $1,150.01 prior restricted farm loss claim exceeds
  $1,089.48 of current farm profit. Separately, the
  $15,875.01 ABIL and the $4,517.01 rental loss contribute
  to $13,202.48 at T1A amount G. Removing the 25200 claim
  leaves G unchanged. The directed reproduction gives a
  $0.01 non-capital carryover on T1A Part 2 L and enters
  $0.02 of earlier restricted loss with $0.01 on line 14100.
  Both reasons apply under their own form tests. [T1A (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) · [Guide T4002, chapter 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html)
- In the reclassification minimum-tax control, $7,299.97
  on 21700 flows through taxable income to T691 row 1.
  Schedule 3 line 19700 instead feeds row 15 and line 12700
  feeds row 21. At the positive boundary those rows are
  $2,388,563.00 and $1,194,281.50, giving the $1,194,281.50
  adjustment on row 23. Part 5 rows 3 and 4 are $595,339.43
  and $595,339.42, so the estimate stops for one cent.
  [T691 (25), Parts 1 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### Comparison

Both seeds exited 0 against `f0abe0c8c0906772b10120c967f474ec390b33ac`.
All 515 hand-worked returns agreed on 55,157 values, including
658 values in the six new fixtures. Both type checks and all
5,040 tests passed.

| Check | Seed 777361 | Seed 777362 |
| --- | ---: | ---: |
| Base returns | 18,999 | 18,999 |
| Random returns | 12,000 | 12,000 |
| Directed returns | 4,453 | 4,453 |
| Shared tax rows | 6,954,013 | 6,978,476 |
| Benefit rows | 576,858 | 578,429 |
| Returns tagged with business investment loss | 6,258 | 6,258 |
| No prior deduction / partial reduction / full reduction | 1,928 / 1,572 / 2,261 | 1,935 / 1,565 / 2,270 |
| Odd cents on T1436 row 18 | 3,392 | 3,399 |
| With Schedule 3 dispositions / net capital loss | 2,972 / 2,602 | 2,957 / 2,571 |
| With T3 gains / T5 gains / line 25300 | 3,340 / 3,388 / 1,237 | 3,343 / 3,401 / 1,243 |
| With main / restricted / earlier farm loss | 489 / 541 / 191 | 494 / 545 / 195 |
| With business income / rental loss | 1,877 / 2,139 | 1,959 / 2,107 |
| With stock options / commissions and job expenses | 3,313 / 1,952 | 3,312 / 1,999 |
| With northern deduction / child care / CWB | 2,470 / 1,115 / 872 | 2,479 / 1,098 / 854 |
| With T929 row 4 / row 5 | 2,194 / 1,828 | 2,196 / 1,829 |
| With OAS repayment / EI repayment | 523 / 672 | 532 / 654 |
| Couples reconciled | 1,200 | 1,200 |
| Couples where both claimed an ABIL | 165 | 165 |
| Discrepancies | 0 | 0 |
| Node 26.10.0 with five workers | 29.78 s | 28.79 s |

The checker takes the filer’s calculated totals for earlier deductions
and reductions as inputs. It checks the carryover decision for an
unused ABIL. A request to apply that balance to another year is
outside the estimate.

### Linked-return setup regression

During preparation, each return supplies amounts that go on the other
person's return. A stop at that stage now becomes a separate engine
comparison. The checker verifies its reason and draws a replacement
so it can still reconcile 1,200 complete couples. This applies to both
initial ledgers and the recalculations for child care and credit claims.

Seeds 777371 and 777373 each stopped once while preparing a pension
recipient. The recipient had an allowable business investment loss
that left an unused loss under T1A Part 2, amounts B through L. Both
stops matched the engine's `BUSINESS_INVESTMENT_LOSS_CARRY` reason.
[T1A (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)

Each rerun used five workers and exited 0 against `f0abe0c`.
It checked all 515 hand-worked returns (55,157 values), 12,000 random
returns, 4,453 directed returns and 1,200 reconciled couples.
There were no status, amount, benefit or invariant differences.

| Seed | Setup stops compared | Shared tax rows | Benefit rows | Seconds |
| --- | ---: | ---: | ---: | ---: |
| 777371 | 1 | 6,938,926 | 570,851 | 28.76 |
| 777372 | 0 | 6,966,110 | 576,026 | 29.40 |
| 777373 | 1 | 6,959,014 | 578,525 | 30.00 |
| 777374 | 0 | 6,974,135 | 580,512 | 29.33 |
| 777375 | 0 | 6,997,149 | 570,441 | 29.07 |
| 777376 | 0 | 6,964,644 | 579,613 | 29.33 |
| 777361 | 0 | 6,954,013 | 576,858 | 37.08 |
| 777362 | 0 | 6,978,476 | 578,429 | 39.58 |

## December 25, 2026 · #204 farm losses

The oracle uses the saved T2042, Schedule 8 and T691, the 2025 T1A
and the CRA guide checked December 25, 2026. The restriction is
applied after the inventory and home office steps. A $2,500.01
restricted loss rounds to a $2,500.01 deduction with no T1A
amount P. A $2,500.02 loss gives the same deduction and a one-cent
remainder. At $32,500.01, T2042 line 9946 is −$32,500.01, T1
line 14100 is −$17,500.00 and T1A Part 4 P is $15,000.01.
[Guide T4002, chapter 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html) · [T2042 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) · [T1A (25), Parts 2 and 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)

- The T1A control has $990.00 of employment income after the
  unused plan contribution, $150.00 on T1 line 22900, $80.00 of
  interest, a $30.00 rental loss and a $5.00 stock-option
  deduction. An $885.00 main farm loss leaves amount G at zero.
  One cent more gives a one-cent farm loss at K and needs a
  separate carryback or carryforward calculation.
- With $81,200.00 of pensionable wages and a $2,500.00 deductible
  farm loss, Part 5 rows 4 and 22 both carry −$2,500.00. Row 30
  is zero. Row 33 is $78,700.00, which brings in rows 34–42.
  A loss leaves no earnings subject to second additional CPP,
  so row 42 is also zero and Part 3b determines the employment
  amounts. The trial comparison also found Part 5 working on
  active break-even businesses. Page 1 routes filers reporting
  both sources to Part 5 even when line 1 is zero.
  [Schedule 8 (25), pages 1 and 5–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)
- In the mixed farm case, line 9899 is −$6,060.03. Inventory
  rows 9941 and 9942 add $230.07 and $700.01, leaving a $5,129.95
  loss. Farm home office row 7O carries $490.03 and 9945 is blank.
  The commission deduction is $2,400.01 and box 77 adds $330.03
  to line 22900. GST370 rebates $66.19 on eligible deducted costs.
  The moving variant separately deducts $2,100.03. The alternate
  variant takes $870.01 of unused wage-loss contributions against
  plan payments. The senior variants check OAS repayment after
  the restricted loss.
- For current-loss minimum-tax controls, T691 row 69 is
  $4,430.12, row 70 is $3,150.04 and row 71 is $250.01.
  Row 77 leaves $1,030.07. The earlier-loss controls instead have
  $6,500.16 on line 25200 and T691 row 48. Only the $5,000.09
  restricted portion is uncertain, so row 41 is checked at zero
  and at $5,000.09, leaving $1,500.07 on row 50 at the upper
  bound. The public comparison observes the minimum-tax referral
  at the cent boundary.
  [T691 (25), Part 1 rows 41 and 48–50, rows 69–77, and Part 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### Comparison

Both seeds exited 0 against `8efacf48b179f1d37e76d305410ef90dc0c1b23b`.
All 509 hand-worked returns agreed on 54,499 values, including
1,071 across the six farm-loss fixtures. Both type checks and
all 5,010 tests passed.

| Check | Seed 777341 | Seed 777342 |
| --- | ---: | ---: |
| Base returns | 18,933 | 18,933 |
| Random returns | 12,000 | 12,000 |
| Directed returns | 4,393 | 4,393 |
| Shared tax rows | 6,901,405 | 6,912,370 |
| Benefit rows | 579,710 | 583,159 |
| Main-source / restricted loss with a worked ledger | 1,007 / 1,075 | 963 / 1,074 |
| Earlier restricted loss claimed on 25200 | 375 | 380 |
| Both kinds of earlier losses claimed on 25200 | 156 | 155 |
| Farm loss with wages and Part 5 | 2,058 | 2,020 |
| With inventory / machinery / farm home office | 1,019 / 2,053 / 591 | 1,004 / 2,008 / 568 |
| With interest / rental loss / stock option deduction | 2,049 / 895 / 634 | 2,004 / 856 / 614 |
| With northern deduction / T929 row 4 / T929 row 5 | 846 / 707 / 532 | 817 / 704 / 523 |
| With child care / workers benefit / OAS repayment | 622 / 359 / 185 | 589 / 372 / 182 |
| With box 77 / box 87 / wage-loss contributions | 242 / 892 / 280 | 235 / 891 / 263 |
| With moving deduction / GST rebate | 849 / 1,176 | 869 / 1,114 |
| With deductible commission expenses on T691 row 70 | 128 | 117 |
| Couples reconciled | 1,200 | 1,200 |
| Discrepancies | 0 | 0 |
| Node 26.10.0 with five workers | 31.71 s | 35.82 s |

The check takes the filer’s loss classification and prior-year balance
as inputs. It stops on a loss to carry under T1A Part 2. Requests for
carryback and the use of an earlier loss on a sale of farmland are
outside the estimate.

## December 25, 2026 · #200 remaining T4 amounts

The oracle uses the saved T1, T777, Schedule 6, T778, the federal
worksheet and T691, plus CRA guidance checked December 25, 2026.
Box 42 stays within box 14. Box 77 goes directly to 22900. The
commission cap applies after T777 row 17. In the one-cent-below
case, $600.01 of meals and $0.01 of entertainment give $300.01 on
row 4 and $400.01 on row 17 with $100.00 of advertising. A
$400.00 commission limit and a $1.01 repayment give $401.01
on line 22900. The salary control has no commission cap.
[T777 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t777/t777-25e.pdf) · [Guide T4044, chapter 2](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html)

- Two volunteer employers pay $1,660.04 in total. Keeping the
  exemption leaves that amount on line 10105. Electing to count it
  for CWB puts it on Schedule 6 rows 4 and 8 and sets line 38105 to
  1. Answering no sets it to 2. For the same inputs, T778 includes
  $1,660.04 in earned income and T929 row 4 stays at $4,200.00.
  A federal firefighter or rescue claim transfers the pay to 10100.
  The Saskatchewan medical first responder claim can coexist with
  the exemption. [Line 10100](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-10100-employment-income.html) · [Schedule 6 (25), pages 2–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf)
- In the medical supplement control, the plan pays $21,500.00 and
  $1,000.01 of unused contributions offset those payments. At the
  boundary, 10100 is $26,139.99. Excluding $20,499.99 of taxable
  plan payments and deducting $1,250.00 on 22900 leaves $4,390.00
  for the separate federal worksheet earnings test. One cent below
  produces no supplement. Excess unused contributions floor the
  taxable plan amount at zero. [Federal Worksheet (25), line 45200](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [CRA line 10130](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-10130-wage-loss-replacement-contributions.html) · [IT-428, paragraph 25](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/it428/archived-wage-loss-replacement-plans.html)
- T691 row 48 is $5,300.03 in both minimum-tax profiles. In the
  capped profile, row 69 is $4,200.04. Rows 70 and 71 exclude
  $1,650.00 of commission expenses and $250.01 of fees, leaving
  $2,300.03 on row 77. In the uncapped profile, rows 69 and 70 are
  $6,650.07 and $4,100.03, and row 77 stays at $2,300.03. In these
  cases, Part 5 row 11 is positive only when row 3 exceeds row 4. The public
  return comparison checks this decision. [T691 (25), Part 1 page 4 and Part 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### Comparison

Both seeds exited 0 against `f55e8b364e75bdbf9db5e9b4d6ff25a9b44739e7`.
All 503 hand-worked returns agreed on 53,428 values, including
907 values in the six new fixtures. Both type checks and all
4,965 tests passed.

| Check | Seed 777321 | Seed 777322 |
| --- | ---: | ---: |
| Base returns | 18,861 | 18,861 |
| Random returns | 12,000 | 12,000 |
| Directed returns | 4,327 | 4,327 |
| Shared tax rows | 6,822,964 | 6,778,410 |
| Benefit rows | 581,141 | 575,606 |
| Commission method / cap binds | 753 / 411 | 779 / 453 |
| Salaried method with commissions | 2,896 | 2,878 |
| Home office / job vehicle / meals or entertainment | 3,601 / 1,853 / 1,161 | 3,563 / 1,868 / 1,182 |
| Workers’ compensation repayments | 1,770 | 1,698 |
| Volunteer exemption / pay taxed for a federal volunteer credit | 3,201 / 1,862 | 3,192 / 1,837 |
| Provincial first responder credit with the exemption | 916 | 882 |
| Schedule 6 election yes / no | 984 / 1,013 | 980 / 994 |
| Wage-loss contributions / with medical supplement | 1,597 / 213 | 1,615 / 220 |
| With farm machinery / stock options | 3,790 / 2,789 | 3,743 / 2,751 |
| With northern deduction / child care | 3,769 / 1,725 | 3,745 / 1,722 |
| With T929 row 4 / row 5 | 3,499 / 2,912 | 3,485 / 2,917 |
| With workers benefit / OAS repayment | 1,080 / 861 | 1,117 / 866 |
| Couples reconciled | 1,200 | 1,200 |
| Discrepancies | 0 | 0 |
| Node 26.10.0 with five workers | 27.46 s | 27.81 s |

These comparisons cover one job’s commission expenses and one wage-loss
plan. The inputs identify individual T4 slips, so the checker cannot
identify several slips from the same volunteer employer.

## December 25, 2026 · #197 farm machinery, sales and trade-ins

The oracle uses the saved T2042 E (25) and Guide T4002 chapter 4,
checked December 25, 2026. Areas B and C carry the full eligible
equipment and building costs. Area D subtracts selling expenses and
totals the farm proceeds by class. The trade-in fixture puts $90,000.00
in Area B and $30,000.00 in Area D. Area A column 7 is $120,000.00.
Columns 14 and 16 each carry $30,000.00, leaving $60,000.00 of
qualifying additions for column 17. Its $30,000.00 adjustment brings
column 19 to $150,000.00. Column 21 is $45,000.00 and column 22 is
$75,000.00. T2042 line 9936 takes the $45,000.00 claim.
[T2042 (25), pages 3 and 5–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) · [Guide T4002, chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html)

- Two net sales total $450.01. When column 7 is −$0.01, recapture
  raises other line 9600 income from $70.03 to $70.04, including
  when another machine stays in the class. When column 7 is $0.01
  and no property stays, the terminal loss raises line 9790 from
  $30.01 to $30.02. Both outcomes give zero in columns 21 and 22.
- For a Class 12 claim of $1,020.00, line 9899 is −$520.01,
  −$520.00 or −$519.99 across the three receipts controls. With
  $520.00 of purchased stock, the mandatory adjustment on 9942
  gives a one-cent loss or breaks even. Only the one-cent loss
  needs the additional farm loss calculation.
- The directed refusals cover a chosen amount above Area A column
  21's ceiling, net proceeds a cent above original cost, selling
  costs a cent above proceeds, and a sale with unconfirmed facts
  even at a zero CCA claim. A Class 6 sale needs a building and land
  calculation outside the supported scope. Duplicate classes and
  mismatched fiscal periods would misstate Area A. A retained class
  with no amounts asks the filer to enter the missing amounts or
  omit the fully depreciated class.
- Active farm machinery flows through T1 line 14100 into T691 row 1.
  The directed minimum-tax cases compare Part 5 rows 3 and 4 at one
  cent below, at, and one cent above the limit. T691 rows 5 to 7
  cover rental property. They do not add back active farm machinery
  CCA. [T691 (25), Parts 1 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

The first full run of 777301 found four differences in which stop
appeared first. Both stops were valid. The directed reproduction
has $0.01 of farm receipts and $0.02 of Class 12 CCA. T2042 line
9899 is −$0.01 and the cash inventory information for line 9942
is missing. With $1.00 of pensionable pay and the start of CPP
retirement benefits at 60, Schedule 8 Part 2 also needs the CPP
start month to establish the exemption. The checker accepts either
stop only when both are independently required.
[T2042 (25), Part 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) · [Schedule 8 (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)

### Comparison

Both seeds exited 0 against `752f18629c41c4cc749dd2c719605f0a8553dda7`.
All 497 hand-worked returns agreed on 52,521 values, including
919 values in the six new machinery fixtures. Both type checks
and all 4,941 tests passed.

| Check | Seed 777301 | Seed 777302 |
| --- | ---: | ---: |
| Base returns | 18,816 | 18,816 |
| Random returns | 12,000 | 12,000 |
| Directed returns | 4,288 | 4,288 |
| Shared tax rows | 6,806,871 | 6,829,285 |
| Benefit rows | 585,411 | 588,897 |
| Machinery-tagged returns | 5,118 | 5,103 |
| Positive machinery CCA | 3,924 | 3,929 |
| Positive CCA in Classes 6 / 8 / 10 | 2,216 / 594 / 995 | 2,196 / 596 / 987 |
| Positive CCA in Classes 12 / 16 / 50 | 631 / 1,279 / 589 | 634 / 1,293 / 590 |
| Several machinery classes | 3,132 | 3,131 |
| Sale or trade-in | 3,338 | 3,374 |
| Recapture / terminal loss | 1,183 / 1,081 | 1,193 / 1,077 |
| Short year with positive CCA / positive chosen claim | 2,542 / 448 | 2,536 / 439 |
| With farm vehicle expense / home office expense | 2,407 / 1,210 | 2,396 / 1,194 |
| With inventory adjustment / rental loss | 2,044 / 1,802 | 2,042 / 1,814 |
| With stock options / northern deduction | 1,396 / 1,874 | 1,381 / 1,891 |
| With T929 row 4 / row 5 | 1,753 / 1,376 | 1,738 / 1,368 |
| With child care / workers benefit / OAS repayment | 1,198 / 484 / 443 | 1,205 / 510 / 457 |
| Couples reconciled | 1,200 | 1,200 |
| Couples where both claimed positive machinery CCA | 279 | 279 |
| Discrepancies | 0 | 0 |
| Node 26.10.0 with five workers | 27.44 s | 27.43 s |

The public result exposes the minimum-tax decision. The checker works
the T691 amounts independently. This pass covers the supported classes
and ordinary sales. It does not model replacement-property elections,
building sales or mixed personal-use classes.

## December 25, 2026 · #193 stock options and mission pay

The oracle uses the saved 2025 T1212, T1, T691 and payroll forms
and the CRA instructions checked December 25. T1212 adds the full
release to line 10100 and half to line 24900. T4 box 14 already
contains any options benefit shown in box 38 or 90. Line 24900
also adds the four printed T4 deduction amounts, and line 24400
takes box 43. Both reduce taxable income after line 23600. T2209
note 3 subtracts both deductions from net income for its credit
ratio.
[T1212 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1212/t1212-25e.pdf) · [CRA line 24900](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-24900-security-options-deductions.html) · [CRA line 24400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-24400-canadian-forces-personnel-police-deduction.html) · [T2209 (25), note 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf)

- The mixed farm case has $4,923.57 of mandatory inventory
  adjustment, $1,418.61 of vehicle expenses, $3,004.91 of CCA and
  $1,110.02 of business-use-of-home costs. T2042 line 9946 is
  $1,490.01. With a $2,500.05 deferred release, T929 row 4 is
  $25,490.06 and row 5 is $23,606.47. The filed line 23600 is
  $19,106.46, giving a $3,821.29 cap on T2222 row 12 before any
  travel deduction. [T2042 (25), pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) · [T929 E (24)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t929/t929-24e.pdf) · [T2222 (25), page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2222/t2222-25e.pdf)
- In the Form T1A control, $10,020.01 of employment income and
  $800.00 of farm profit give $10,820.01 at A. The $1,700.00
  rental loss and $610.01 options deduction give $2,310.01
  toward B. With $8,510.00 on line 24400, B equals A. One cent
  more gives a $0.01 loss to review. A separate control with no
  rental or business loss checks the reminder when the Step 4
  employment deductions exceed line 23600 by one cent.
  [T1A (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)
- At the positive minimum-tax boundary, T691 rows 28, 29 and 35
  are $1,750.00, $1,600.01 and $4,250.03. Their deductions are
  restored in full through rows 32 and 38. Row 61 takes $4,900.07
  of mission pay before the combined half add-back on row 80.
  Part 5 rows 3 and 4 are $77,904.51 and $77,904.50. At that one-cent
  difference the engine refers the filer for minimum tax. The
  adjacent cases with zero or negative difference give estimates.
  [T691 (25), Parts 1 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### Comparison

Both seeds exited 0 on engine `646c31635bc5fc4ffbd68d4d3bae1e5fac5fc694`.
All 491 hand-worked returns agreed on 51,602 values. The six new
fixtures contributed 895. Both type checks and all 4,904 tests
passed. The farm combinations below count cases that reached the
calculation with line 24400, 24900 or a T1212 entry.

| Check | Seed 777281 | Seed 777282 |
| --- | ---: | ---: |
| Base returns | 18,706 | 18,706 |
| Random returns | 12,000 | 12,000 |
| Random returns with security options | 4,364 | 4,364 |
| Random returns with Forces or police pay | 3,273 | 3,273 |
| Directed returns | 4,184 | 4,184 |
| Shared tax rows | 6,795,704 | 6,792,310 |
| Benefit rows | 588,835 | 589,235 |
| With a farm inventory adjustment | 873 | 893 |
| With farm home office / vehicle costs | 534 / 1,084 | 524 / 1,104 |
| With farm CCA | 1,767 | 1,783 |
| With northern deduction | 2,018 | 2,045 |
| With T929 row 4 / row 5 | 1,865 / 1,555 | 1,856 / 1,538 |
| With the workers benefit | 582 | 553 |
| With OAS repayment / EI repayment | 545 / 772 | 588 / 730 |
| With foreign tax credit / prior losses | 1,740 / 2,172 | 1,738 / 2,212 |
| T1212 release without T4 pay | 356 | 365 |
| Form T1A employment deduction reminders | 5 | 7 |
| Couples reconciled | 1,200 | 1,200 |
| Discrepancies | 0 | 0 |
| Node 26.10.0 with five workers | 30.09 s | 27.25 s |

## December 25, 2026 · #187 farming income

The oracle uses T2042 E (25), Schedule 8 and Guide T4002 checked
December 25. It carries line 9659 to T1 line 14099, and line 9946
to line 14100 and row 27. The T2042 vehicle, equipment and home
calculations reuse the existing worksheet arithmetic with the
farm form and printed line numbers. The six farm fixtures add
904 values to the fixture comparison.
[T2042 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) · [2025 T1, page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [Schedule 8, Parts 4 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)

- The inventory controls start at a $500.00 loss on 9899. At
  $499.99 of purchased stock with no optional adjustment, 4C is
  a $0.01 loss and the estimate stops. At $500.00 of stock,
  9942 is $500.00 and 4C is zero. A specified animal can be
  valued at its cash cost above market. When 9942 is $500.00 and
  market value is $490.00, 9941 has a zero ceiling. The accrual
  controls reject a second inventory adjustment, and a cash loss
  with missing stock values asks for the inventory entry.
  [Guide T4002, lines 9899, 9941 and 9942](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-5.html) · [Guide T4002, farm losses](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html)
- Two T4A slips carry $123.01 and $159.89 in box 048. At $282.90
  or $282.91 on line 9601 the work is already accounted for in
  farm receipts. At $282.89 the engine asks the filer to include
  the full total. The $8.07 of tax in box 022 goes to line 43700.
  [Guide T4002, line 9601](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-4.html) · [T4A (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf)
- With $54.00 of farm profit and $2.00 of interest, T929 rows 4
  and 5 are $54.00 and $56.00. A $1.00 supports deduction leaves
  $55.00 on filed line 23600. For one Zone A day, the $11.00
  residency amount meets the 20% cap on T2222 row 12. Deltas
  of $0.05 in farm profit place row 12 one cent to either side.
  [T929 E (24)](https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t929.html) · [T2222 (25), page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2222/t2222-25e.pdf)
- In the positive minimum-tax case, $7,000.01 of farm profit
  flows into T691 row 1 through taxable income. With $4,500.07 on
  row 55 and $8,030.00 on row 62, Part 5 rows 3 and 4 are
  $77,117.98 and $77,117.97. The $0.01 on row 11 gives the
  expected referral. The other two cases have row 11 equal to zero.
  [T691 (25), Parts 1 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

The first full runs exposed two checker assumptions. In seeds
777261 and 777262, 16 and 18 filers had both a farm loss and a new
CPP retirement pension with pensionable wages. The estimator
referred them for CPP first. With $0.01 of farm revenue, $0.02 of
expense and zero stock adjustments, T2042 row 4C is a $0.01 loss.
For a filer turning 60 with $4,000.00 of pensionable wages and a
first CPP retirement payment, Schedule 8 Part 2 independently
requires checking the basic exemption. The checker accepts either
referral when both conditions hold. [T2042 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf) · [Schedule 8 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)

Another two returns per seed broke even on T2042 without
pensionable wages and had an unknown CPP election. The checker
assumed the 12-month limits of $71,300.00 and $3,500.00 on
Schedule 8 Part 4 rows 5 and 8. Those limits depend on Part 2
columns B and E. For a 67-year-old with a pension and $0.01 each
of farm receipts and expenses, row 27 is zero and Part 4 CPP
is zero under every possible month count. The engine correctly
leaves the unknown limits blank. The checker now preserves the
known zero without assigning a month count. Directed cases cover
both of these situations. [Schedule 8 (25), pages 3 and 6–7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)

### Comparison

Both seeds exited 0 on engine `52d52afd20af97c6b27d16fdea641770fc002d09`.
All 485 hand-worked returns agreed on 50,707 values. Both type
checks and all 4,880 tests passed. The engine revision for this
comparison predates the [lookup change reviewed in #194](https://github.com/rp6186030/canadian-tax-engine/issues/194#issuecomment-8072986016).
Three separate controls checked that a second empty statement leaves
the active farm or business estimate available, and that vehicle
costs with both statements empty need a choice of statement.

| Check | Seed 777261 | Seed 777262 |
| --- | ---: | ---: |
| Base returns | 18,662 | 18,662 |
| Random returns with a farming entry | 5,120 | 5,104 |
| Directed returns | 4,146 | 4,146 |
| Shared tax rows | 6,784,391 | 6,776,732 |
| Benefit rows | 588,900 | 590,787 |
| Farm and job with self-employment CPP payable | 1,857 | 1,840 |
| Farm with a northern deduction / residency cap | 1,943 / 62 | 1,937 / 57 |
| Farm with T929 row 4 / row 5 | 1,819 / 1,426 | 1,818 / 1,430 |
| Farm with child care / CWB | 1,309 / 546 | 1,276 / 552 |
| Farm with OAS repayment / benefits requested | 478 / 849 | 494 / 830 |
| Farm with prior losses / rental loss | 2,198 / 1,875 | 2,207 / 1,834 |
| Farm with home expenses / vehicle expenses | 1,267 / 2,462 | 1,269 / 2,460 |
| Farm with CCA / T4A custom work | 4,183 / 1,278 | 4,150 / 1,258 |
| Farm loss before inventory / breaks even after inventory | 1,071 / 523 | 1,091 / 533 |
| Couples reconciled / with farm profit | 1,200 / 667 | 1,200 / 667 |
| Discrepancies | 0 | 0 |
| Node 26.10.0 with five workers | 125.96 s | 121.91 s |

## December 25, 2026 · #186 northern residents deductions

The oracle uses the T2222 E (25) form and instructions checked
December 25. Step 2 floors each zone after its board and lodging
reduction, then limits the combined amount to 20% of line 23600.
Step 3 takes the least of columns 3–5 per trip and halves the
Zone B total once. Chart A uses one $1,200 ceiling per traveller
across all claimants. The six new hand-worked returns contribute
731 values to the fixture comparison.
[T2222 (25), pages 1–3 and 7–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2222/t2222-25e.pdf) · [CRA line 25500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25500-northern-residents-deductions.html)

- A directed case takes $54.95, $55.00 or $55.05 of net income
  after taxable FHSA income and a $20.00 disability supports claim.
  For one Zone A day, row 11 is $11.00 and row 12 is $10.99,
  $11.00 or $11.01. Row 13 gives $10.99, $11.00 or $11.00.
  The other directed cases also check the EI and OAS calculations
  upstream of line 23600. Line 25500 goes in Step 4 after those
  calculations and does not reduce income for the workers benefit
  or separate benefit estimate. [T2222 (25), page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2222/t2222-25e.pdf) · [2025 T1, pages 4–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf)
- The minimum-tax series takes $12,500.01 on T691 row 55 and
  $8,030.00 on row 62. In the one-cent positive case, Part 1
  row 78 is $427,750.44 and row 80 is $213,875.22. Part 5 rows
  3 and 4 are $76,367.14 and $76,367.13, giving $0.01 on row 11
  and a minimum-tax referral. Removing the row 62 add-back in
  that calculation would bring row 3 to $75,544.06 and clear
  row 11. The other two cases leave row 11 at zero. The public
  estimate exposes the decision, and the fixture oracle checks
  the underlying T691 amounts. [T691 (25), Parts 1 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
- The board and travel cases verify the limits against both
  information slips. The payer's medical boxes 33 and 116 are
  already described in the respective travel totals. Boxes 31
  and 124 describe exempt benefits for the board reduction. The
  confirmed allocation supplies the eligible part of box 028.
  The input supplies the travel costs, airfare, zones and eligible
  dates. The checker does not establish those facts from the slips.
  [T2222 (25), pages 1 and 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2222/t2222-25e.pdf) · [CRA special work sites](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/benefits-allowances/housing-travel-assistance-benefits-paid-a-prescribed-zone/board-lodging-transportation-a-special-work-site.html)

### Comparison

Both seeds exited 0 against `9b6af4b75cf00eb13a9887b021e45fedb6fdf71a`.
All 479 hand-worked returns agreed on 49,803 values. The directed
entries checked all 13 northern-specific invalid or unsupported
outcomes and the reminder to claim later. A separate two-return
check assigned $700.01 and $499.99 of the same traveller's standard
amount to different Zone B trips. Chart A row C was $1,200.00 on
each return, and line 25500 was $350.01 and $250.00 respectively.
Both estimates agreed. Both type checks and all 4,829 tests passed.

| Check | Seed 777241 | Seed 777242 |
| --- | ---: | ---: |
| Base returns | 18,553 | 18,553 |
| Random returns with a northern entry | 5,144 | 5,144 |
| Directed cases | 4,044 | 4,044 |
| Shared tax rows | 6,752,278 | 6,752,261 |
| Benefit rows | 606,073 | 607,633 |
| Positive northern deductions | 5,021 | 5,067 |
| With FHSA withdrawals | 1,462 | 1,512 |
| With T929 | 2,148 | 2,152 |
| With FHSA withdrawals and T929 | 973 | 1,028 |
| With EI repayment / OAS repayment | 653 / 482 | 664 / 479 |
| With the workers benefit / tuition | 600 / 3,051 | 607 / 3,076 |
| With business loss / rental loss | 1,646 / 1,678 | 1,701 / 1,728 |
| With benefits requested | 982 | 989 |
| Couples reconciled | 1,200 | 1,200 |
| Couples where at least one claims line 25500 | 600 | 600 |
| Discrepancies | 0 | 0 |
| Elapsed time | 112.41 s | 125.99 s |

### Runtime

With Node 26.10.0 and five workers, seed 777241 took 119.83 seconds
when the runner generated the entire set up front and 112.41 seconds
when it generated later batches during earlier comparisons. Both
reports contain the same 18,553 base returns, 6,752,278 shared tax
rows, 606,073 benefit rows and invariant counts. The reports differed
only in elapsed time.

In the original run, the median 750-random-return batch spent
0.70 seconds preparing the Python oracle, 0.10 seconds encoding
the request and 26.43 seconds calling Node. A 120-return CPU profile
attributed 2.76 of 3.84 sampled seconds to the engine's `lineKey`
function, which creates JSON keys during form-line lookups. Two
Node and two Bun trials on a 400-return transport sample gave
identical replies. Bun was slower on both trials. The full check
still takes longer than a minute.

## December 25, 2026 · #189 student income and federal supplements

Reviewed engine `e4ad718380c78fccb7b2018baabf85f6a758ec3b` against
`ab5c2ca1f6d0c93caea93fbc000279ec51680e1b`. T929 row 5 takes T1
line 23600 figured without line 21500. The temporary calculation
still recomputes Step 3, including child care and EI and OAS
repayments. T1 Step 4 starts from line 23600 at row 57 and deducts
lines 58–67 to get taxable income on line 26000. Those deductions
cannot change row 5. The temporary line 25000 carries line 14700
for the loss check. The filed return still runs the full Step 4
calculations and can give an applicable referral.
[T929 E (24)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t929/t929-24e.pdf) · [2025 T1, pages 4–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf)

The regression test starts with $94,000.00 before the claim.
The $81.90 OAS repayment leaves $93,918.10 on T929 row 5.
Row 6 is $87,000.00 and row 7 is $6,918.10, so the $1,000.00
of eligible costs can be claimed on row 12. The filed return
has $93,000.00 on line 23400, zero repayment and $1,000.00 on
line 25000, leaving $92,000.00 on line 26000. At a $546.00 claim,
the line 25000 worksheet row 9 is exactly $93,454.00. At a
$545.99 claim, row 9 is $93,454.01 and the engine correctly refers
the filer for the additional calculation.
[2025 Federal Worksheet, pages 2–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)

The new test reproduced the premature `SUPPLEMENT_DEDUCTION` on
the parent and passed on the reviewed commit. Both type checks
and all 4,788 tests passed. Both mixed seeds exited 0 with the
checker unchanged. That covers the one-cent directed case, all
ten affected random returns and both T1206 referrals recorded
below. All 473 hand-worked returns agreed on 49,072 values.

| Check | Seed 777221 | Seed 777222 |
| --- | ---: | ---: |
| Base returns | 18,502 | 18,502 |
| Random returns | 12,000 | 12,000 |
| Directed cases | 4,000 | 4,000 |
| Couples reconciled | 1,200 | 1,200 |
| Shared tax rows | 6,617,864 | 6,603,918 |
| Benefit rows | 604,566 | 610,101 |
| Discrepancies | 0 | 0 |
| Elapsed with Node 26 and five workers | 111.75 s | 121.93 s |

## December 25, 2026 · #183 FHSA withdrawals and #184 disability supports

The oracle was worked from the saved 2025 forms and CRA pages
checked December 25. The CRA form page lists T929 E (24). The
oracle compared 49,072 amounts and counts in all 473 fixtures
against the independently worked returns.
[CRA T929 form page](https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t929.html) · [CRA line 21500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-21500-disability-supports-deduction.html)

Engine and rates were pinned to
`ab5c2ca1f6d0c93caea93fbc000279ec51680e1b`. Both seeds used five
workers on Node 26.10.0. The public comparison matched all twelve
new hand-worked returns. Both type checks and all 4,787 tests passed.

- Schedule 15 row 2 removes contributions after the first
  qualifying withdrawal. Rows 7 and 8 describe 2024 contributions.
  Step 4 row 59 takes box 20. Boxes 22 and the holder's own 26
  enter T1 12905. Positive box 28 enters 12906. Box 30 joins
  the holder's other withholding on T1 43700 and therefore
  belongs in T1032 rows 37 or 40 before its withholding transfer.
  [Schedule 15 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s15/5000-s15-25e.pdf) · [T4FHSA (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4fhsa/t4fhsa-fill-25e.pdf) · [CRA line 12905](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12905.html) · [CRA line 12906](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12906.html)
- T929 row 4 includes earnings, positive net business income
  and taxable awards. A taxable FHSA withdrawal counts in
  row 5 through net income. The student increment is the
  least of net income over earned income, $375 per week and
  $15,000. An unknown program amount can leave row 12 certain
  when the known limit already covers the claim.
  [T929 E (24)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t929/t929-24e.pdf) · [CRA folio S1-F1-C3, paragraphs 3.13–3.18](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-1-health-medical/income-tax-folio-s1-f1-c3-disability-supports-deduction.html)
- Line 21500 joins line 33200 in rows 9–11 of the supplement
  worksheet. T691 takes the full amount on row 55, passes it
  to rows 63 and 78, and applies the combined 50% add-back at
  row 80. Directed cases check the minimum-tax decision one
  cent below, at and above the threshold with $12,500.01
  on row 55.
  [5000-D1 (25), page 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [T691 (25), Parts 1 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### T929 row 5 can refuse a student receiving federal supplements

This finding was fixed by [#189](#december-25-2026--189-student-income-and-federal-supplements).

The engine refuses with `SUPPLEMENT_DEDUCTION` on a 70-year-old
student with $7,200.00 of OAS, $100.00 of supplements, $86,154.01
of interest, one school week and $0.01 of eligible support costs.
T929 row 5 uses line 23600 without the claim, which is $93,454.01.
The one-cent excess gives $0.00 of OAS repayment after rounding.
Rows 10 and 11 are $375.00, and row 12 gives the $0.01 claim.

On the filed return, line 23400 and the 5000-D1 line 25000
worksheet row 9 are both $93,454.00, allowing the $100.00 deduction.
The oracle gives a $21,430.34 balance owing. The engine's T929
calculation attempts to work out line 25000 on the counterfactual
return even though line 25000 is below the line 23600 required by
T929. The checker keeps the form-based expectation.
[T929 E (24), definition of net income](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t929/t929-24e.pdf) · [5000-D1 (25), worksheet for line 25000](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)

The random inputs below reach the same premature stop. The filed
line 23400 in every case is at or below $93,454.00. For cases
10906 and 6314, the filed figures below show the calculation before
the separate T1206 referral.

| Seed and case | 23400 without the claim | T929 row 5 | T929 row 12 | Filed 23400 | Filed 25000 | Expected result |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 777221, 8379 | $107,775.63 | $105,627.39 | $16,000.05 | $91,775.58 | $5,904.82 | $16,663.84 refund |
| 777221, 9674 | $93,964.58 | $93,887.99 | $10,000.01 | $83,964.57 | $1,021.52 | $15,399.79 refund |
| 777221, 10906 | $108,861.18 | $105,737.07 | $16,000.05 | $92,861.13 | $3,779.76 | T1206 referral |
| 777222, 4795 | $102,783.51 | $101,384.08 | $16,000.05 | $86,783.46 | $2,651.54 | $20,658.34 refund |
| 777222, 5362 | $95,952.23 | $95,577.50 | $10,000.01 | $85,952.22 | $221.47 | $13,605.76 refund |
| 777222, 6314 | $102,770.13 | $101,372.71 | $10,000.01 | $92,770.12 | $3,477.78 | T1206 referral |
| 777222, 8939 | $94,306.33 | $94,178.48 | $1,600.00 | $92,706.33 | $6,092.55 | $15,663.24 refund |
| 777222, 8995 | $96,706.69 | $95,987.47 | $16,000.05 | $80,706.64 | $1,180.72 | $13,599.32 refund |
| 777222, 9107 | $95,243.99 | $94,975.49 | $16,000.05 | $79,243.94 | $3,291.24 | $4,944.19 refund |
| 777222, 9562 | $97,292.61 | $95,300.98 | $10,000.01 | $87,292.60 | $2,451.43 | $5,709.12 refund |

### Mixed coverage

Both seeds exited 1 because of the T929 refusal described above.
Seed 777222 also records two absent benefit estimates and five
absent T3 cost-base reminders on the same refused inputs.
There are no displayed amount differences, couple discrepancies
or failed invariants.

| Check | Seed 777221 | Seed 777222 |
| --- | ---: | ---: |
| Base returns | 18,502 | 18,502 |
| Random returns | 12,000 | 12,000 |
| Random FHSA withdrawal entries | 2,283 | 2,236 |
| Random disability supports entries | 4,500 | 4,500 |
| Directed cases | 4,000 | 4,000 |
| Couples reconciled | 1,200 | 1,200 |
| Shared tax rows | 6,616,742 | 6,600,313 |
| Benefit rows | 604,566 | 610,101 |
| Equivalent T4FHSA split checks | 22 | 20 |
| FHSA withdrawals with T929 across calculated cases | 1,719 | 1,720 |
| T929 student calculations | 3,926 | 3,890 |
| T929 with an EI or OAS repayment | 919 | 837 |
| T929 with child care | 521 | 518 |
| T929 with medical expenses and a positive deduction | 3,759 | 3,726 |
| T929 with a workers benefit | 636 | 604 |
| T929 with a business loss | 1,244 | 1,230 |
| T929 with tuition | 2,538 | 2,497 |
| T929 with a partner | 2,718 | 2,706 |
| T929 with benefits requested | 918 | 908 |
| Return status or reason differences | 4 | 8 |
| Wall time in seconds | 117.47 | 112.22 |

### Runtime checks

A transport sample used the same 320 base returns, 123 invariant
variants and 64 benefit requests under all three configurations.
The replies were byte-for-byte identical. On the repeat trials,
the existing reader took 10.69 seconds, buffered input took 10.43
seconds, and the larger Node young generation took 10.50 seconds.
The first trial with the existing reader took 13.24 seconds,
compared with 10.53 seconds for either variation. The variation
between trials made a small transport change hard to justify.
The optional 1,050-return batch trial ran longer than the complete
750-return seed while the machine was under concurrent load. I
stopped that trial and kept the existing batch size. The two
complete seeds remain above the one-minute target.

## December 25, 2026 · #180 minimum-tax referral order

Reviewed engine `040462898ec112df762c5cddab1e2ce363520952` against
`3e45c7dc8454cc26f91dbf35bdfa49e36f21b160`. A positive federal claim
that uses another person's adjusted income now gives the T1206 referral
before the ordinary, rental and prior-loss minimum-tax reasons. The
other reasons remain in place for a zero claim or a claim affecting
only Saskatchewan tax or a refundable benefit. Those amounts do not
enter the federal credits on T691 Part 1 row 98 or Part 2 row 2.
[Form T1206 (25), pages 4–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf) · [Form T691 (25), Parts 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

The new engine test pairs each warning with a control where the
split-income answer is no. In the rental input, T691 Part 1 row 7
takes $0.10 and Part 5 row 11 is $0.01. Raising the dependant's
adjusted net income from $22,000.00 to $29,000.00 removes the
$6,798.00 claim on 30425 and clears row 11. In the prior-loss input,
row 11 is zero at row 41 equal to zero and positive at row 41 equal
to $250,000.00, so it exercises the prior-loss branch. With the
same income and a claim of $185,616.37, the upper-bound row 11 is
$0.01 with the credit and $0.00 without it.
[Form T691 (25), Part 1 rows 5–7 and 41 and Part 5 row 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

The checker now requires the T1206 reason when a positive affected
federal claim and a minimum-tax warning overlap. Nine directed cases
check all three minimum-tax reasons with a federal claim, a
Saskatchewan-only claim or a zero claim.

Each arm of the new regression test failed separately on the parent
with its old warning. Both arms pass on the reviewed commit. Both
mixed seeds exit 0, including case 5002 in each seed. The oracle
matched 47,542 values in 461 hand-worked returns. Both type checks
and all 4,699 tests passed.

| Check | Seed 777201 | Seed 777202 |
| --- | ---: | ---: |
| Base returns | 18,418 | 18,418 |
| Random returns | 12,000 | 12,000 |
| Couples reconciled | 1,200 | 1,200 |
| Shared tax rows | 6,487,521 | 6,463,362 |
| Benefit rows | 606,032 | 604,738 |
| Discrepancies | 0 | 0 |

## December 25, 2026 · #171 federal benefits after filing

Engine and rates checked at `3e45c7dc8454cc26f91dbf35bdfa49e36f21b160`.
The independent 2026–27 oracle uses 2025 line 23600 for each person.
CCB rows 7 and 11 use the lower and upper income reductions. Row 19
gives the disability amount and row 21 takes the monthly share after
combining them. A child stays in the younger band through their sixth
birthday month and stays eligible through their 18th birthday month.
Both the monthly share and the period estimate drop fractional cents
at their own final step.
[CRA CCB calculations](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html) · [Child disability benefit](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/child-disability-benefit.html)

The CGEB chart gives a $48.72 increase over $2,436 between the start
of the single supplement and $14,000, and a $178.40 decrease over
$3,568 above the phase-out threshold. These give 2% and 5%. The
checker rounds the CGEB calculations half up. It checks the rules
for a claimant turning 19 and for a child turning 19 on the first
day of a payable month. For a July lump whose calculation changes
later, it checks the period amount and the payment timing note.
[CGEB chart](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payments-chart.html) · [Guide RC4210](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4210/canada-groceries-essentials-benefit.html) · [CCB payment guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4114/canada-child-benefit.html) · [CRA payment dates](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/benefit-payment-dates.html)

All 47,542 values in 461 hand-worked returns agreed with the oracle,
including all 1,880 benefit rows in the six benefit fixtures. Those
six fixtures also enter the engine comparison. For every requested
estimate, the runner checks the annual amount and dated payments
as well as their displayed rows, and compares the whole tax ledger
with the same return after removing the benefit request.

### Runtime and equivalent coverage

A profile of 500 random base returns with their applicable invariants
spent 10,531 of 13,741 CPU samples in `lineKey`. The engine's draft
looks for an already written line by scanning the ledger and
serializing the candidate keys. Python generation and oracle
preparation for the sample took 0.57 seconds. The hot part was inside
the JavaScript calculation.

The runner accepts a different Node executable and invokes the same
engine bundle and comparisons. The before and after runs of seed 777201
had identical case counts, line counts, invariant results and findings.
Both used five workers and the default invariant stride. The newer
runtime shortened the run by 38.86 seconds. The full run still exceeds
one minute.

| Seed 777201 | Node 22.22.2 | Node 26.10.0 |
| --- | ---: | ---: |
| Base returns | 18,409 | 18,409 |
| Shared tax rows | 6,487,521 | 6,487,521 |
| Benefit rows | 606,032 | 606,032 |
| With/without-benefits tax comparisons | 3,134 | 3,134 |
| Wall time in seconds | 140.09 | 101.23 |

### Comparison on Node 26.10.0

Both type checks and all 4,698 tests passed. Both mixed runs exited 1
because of the tax refusal-reason differences below. Benefit amounts,
statuses, payment dates and tax-with/without comparisons all agreed.

| Check | Seed 777201 | Seed 777202 |
| --- | ---: | ---: |
| Random returns | 12,000 | 12,000 |
| Directed cases, including 248 for benefits | 3,928 | 3,928 |
| Couples reconciled | 1,200 | 1,200 |
| Tax row comparisons | 6,487,521 | 6,463,362 |
| Benefit rows | 606,032 | 604,738 |
| CCB estimates / eligibility stops with a separate outcome | 1,820 / 380 | 1,814 / 375 |
| CGEB estimates / eligibility stops with a separate outcome | 2,067 / 127 | 2,071 / 122 |
| Whole benefit result withheld after a tax refusal | 457 | 459 |
| Benefit requests with estimated amounts and EI or OAS repayment | 490 | 478 |
| Benefit requests with estimated amounts and a business loss | 620 | 585 |
| Benefit requests with estimated amounts and a rental loss | 1,025 | 983 |
| Benefit requests with estimated amounts and a prior loss claim | 1,020 | 1,024 |
| Benefit requests with estimated amounts and child care | 364 | 356 |
| Benefit requests with estimated amounts and a partner | 1,449 | 1,444 |
| Benefit and tax-with/without discrepancies | 0 | 0 |
| Tax refusal-reason differences | 1 | 1 |
| Wall time in seconds | 101.23 | 102.37 |

The CRA's actual cash reconciliation after a changing July lump sum
remains unverified. The checker verifies the held payment dates and the
estimated entitlement for those cases.

### Tax refusal reasons in both seeds

This finding was resolved by [#180](#december-25-2026--180-minimum-tax-referral-order).

Random return 5002 in each seed has no benefit request. It is an existing
interaction between the rental minimum-tax check and the T1206
adjustment for someone claimed as an infirm dependant. Both sides
properly stop the tax estimate. The engine gives the rental
minimum-tax warning before referring the filer to T1206.

In seed 777201, T1 line 30425 is $7,358.01 and T691 Part 5 row 11
is $469.21 at the rental bound. In seed 777202, T1 line 30400 is
$5,913.99 and row 11 is $364.52. A T1206 line 6 of $29,000.00
clears the affected credit and reduces row 11 to $0.00 in each
case, keeping T691 Part 1 row 7 at $14,500.00.

A reduced witness for line 30425 has $640,000.00 in T4 wages, $392,472.68 in eligible
job expenses, $100.00 in rent, $100.10 in rental interest, and an
eligible infirm adult with $22,000.00 on their line 23600. The filer
answers yes to the other-person split-income question. T1206 page 4
says the adult's adjusted line 6 applies to the caregiver amount.
If that line is $29,000.00, the caregiver amount clears. T691
Part 1 row 7 is $0.10 at the full-loss bound in both calculations.
The credit change reverses the positive result on Part 5 row 11
even at the same rental bound. The T1206 referral remains necessary.
[T1206 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf) · [T691 (25), Parts 1 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

| Row at the rental bound | Adult T1 23600 $22,000.00 | Adult T1206 line 6 $29,000.00 |
| --- | ---: | ---: |
| T1 30425 | $6,798.00 | $0.00 |
| T1 33800 | $3,971.14 | $2,985.43 |
| T691 Part 1 row 7 | $0.10 | $0.10 |
| T691 Part 5 row 3 | $52,410.09 | $52,902.94 |
| T691 Part 5 row 4 | $52,410.08 | $53,395.79 |
| T691 Part 5 row 11 | $0.01 | $0.00 |

For line 30400, keep the same wages, rent and interest. Change job
expenses to $392,753.23 and the eligible adult's net income to
$8,624.01, with no caregiver claim. Line 30400 is $6,066.52.
T691 Part 5 rows 3 and 4 are $52,433.93 and $52,433.92, so row
11 is $0.01. With T1206 line 6 at $29,000.00, line 30400 is
$0.00, the two tax figures become $52,873.75 and $53,313.57,
and row 11 is $0.00.

## December 25, 2026 · #166 business vehicles and #169 rental depreciation

The independent oracle uses the saved 2025 forms checked December 24
and CRA guides checked December 24–25. It was compared with engine and rates at
`6e0ddad88784e84e7a02a36391ae533911a7dc9c`. All 44,809 amounts, counts
and ratios across 455 hand-worked returns agree, including six business
vehicle returns and six rental depreciation returns.

- A $38,000.00 passenger purchase before tax stays in Class 10.
  One cent more puts it in its own Class 10.1 with a maximum
  addition of $42,180.00 when both taxes apply. A passenger Class 54
  vehicle caps at $67,710.00 with both taxes and uses a 7/3
  addition in column 17. Column 21 uses the rate and the fiscal
  days, limited to column 7. Column 22 carries the full balance
  forward. The business kilometre share goes to line 9936.
  A non-passenger Class 54 vehicle uses its eligible full cost.
  All 12 directed claims one cent over column 21 correctly reject
  the claim. A $45,000.01 opening balance and a one-day fiscal
  period give a $36.99 cap at 30%, so $37.00 is invalid.
  [T2125 (25), Area A and endnote 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) · [Guide T4002, Chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) · [CRA sales tax rates](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-which-rate/calculator.html)
- At Chart C row 26, a negative result means the supplied prior
  deductions exceed the cumulative lease ceiling. All four directed
  cases one cent above the cumulative ceiling correctly reject the
  previous deductions field. One cent below and equality reach
  current lease ceilings of $0.01 and $0.00 respectively.
  For a 2021 lease with 180 days, row 25 is $5,328.00 and
  $5,328.01 of prior deductions would leave row 26 at −$0.01.
  Chart C row 28 takes the lesser of rows 26 and 27. A 2024 lease
  can give $7,200.07 on $7,200.00 of charges because its price
  floor makes row 24 equal to $41,069.61 while the numerator
  uses $41,070.00. The allowance enters Chart A row 8 before
  the kilometre split.
  [T2125 (25), Charts A and C](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf)
- T776 Area A column 21 caps each rental class. Part 4 amount 5
  also caps the combined claim. The five directed class-limit
  overruns and the five combined-limit overruns by one cent
  correctly reject the chosen claim. Automatic claims can
  fill unused room after reserving the chosen claims.
  For Class 1 with opening $200.01 and additions of $300.01,
  column 21 caps at $26.00. A chosen $26.00 also needs at least
  $26.00 on Part 4 amount 5, so it fails at $25.99.
  Part 4 amount 6 subtracts the accepted CCA before T1 line 12600.
  [T776 (25), Part 4, Area A and note 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf) · [Guide T4036, Chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html)
- The minimum-tax cases work T691 Part 1 row 5 as $2,520.03
  ($1,520.03 of rental CCA and $1,000.00 carrying charges).
  Line 12600 is $1,479.97 after CCA, so row 6 is $4,000.00 and
  row 7 is $0.00. The business vehicle expense affects row 1
  through business income. A prior loss uses its own row 41
  test. The engine exposes the estimate or refusal at the
  minimum-tax cutoff. The oracle checks the working rows
  independently.
  [T691 (25), Part 1 rows 1, 5–7 and 41 and Part 5 row 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

The first comparison corrected two checker issues. CCA-only vehicles
also need the business and total distances from Chart A rows 1 and 2.
The smoke generator supplied passenger loan terms for 25 non-passenger
vehicles and more interest days than the fiscal period for five
vehicles. Those inputs were correctly rejected. The generator now
uses the matching vehicle type and limits interest days to fiscal days.
[T2125 (25), Charts A and B](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) · [Guide T4002, Chapter 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-5.html)

Both runs used five workers and invariant stride 10. All 18,155 base
returns per seed were compared. Both runs and all 4,616 tests passed.
The separate fixture replay matched 43,521 public rows and all 11
expected minimum-tax refusals. That includes all 1,815 listed rows on
the twelve new fixtures. The fixture oracle also checks ratios and
working rows that the public result omits.

| Check | Seed 777181 | Seed 777182 |
| --- | ---: | ---: |
| Random returns | 12,000 | 12,000 |
| Random estimates | 9,950 | 9,968 |
| Random scope refusals | 2,050 | 2,032 |
| Random returns with vehicle CCA | 4,374 | 4,341 |
| Random returns with a vehicle lease | 2,167 | 2,157 |
| Random returns with rental CCA | 5,664 | 5,600 |
| Directed cases, including 175 for these two items | 3,680 | 3,680 |
| Couples reconciled | 1,200 | 1,200 |
| Shared engine and oracle rows | 6,400,862 | 6,405,646 |
| Equivalent slip splits | 967 | 964 |
| Equivalent RRIF splits | 370 | 385 |
| Slip-order checks | 966 | 963 |
| Empty-part checks | 966 | 963 |
| All-zero-part checks | 967 | 964 |
| Amount, status, couple or invariant discrepancies | 0 | 0 |
| Wall time in seconds | 126.37 | 125.16 |

| Positive claims and interactions | Seed 777181 | Seed 777182 |
| --- | ---: | ---: |
| Vehicle CCA Classes 10, 10.1 and 54 | 779 / 760 / 1,473 | 766 / 754 / 1,444 |
| Leases limited by row 26 and row 27 | 1,208 / 724 | 1,174 / 753 |
| Rental CCA Classes 1, 3, 6, 8 and 12 | 900 / 367 / 846 / 841 / 412 | 840 / 383 / 857 / 810 / 431 |
| Vehicle CCA and rental CCA | 451 | 422 |
| Vehicle lease and rental CCA | 294 | 294 |
| Couples with vehicle CCA, a lease or rental CCA | 126 / 79 / 300 | 126 / 79 / 300 |
| Couples where both claim their own rental CCA | 60 | 60 |
| Vehicle CCA, lease and rental CCA with equipment CCA | 2,416 / 1,558 / 1,039 | 2,399 / 1,561 / 1,009 |
| Vehicle CCA, lease and rental CCA with business loss | 1,553 / 1,079 / 560 | 1,550 / 1,091 / 557 |
| Vehicle CCA, lease and rental CCA with line 25200 | 1,312 / 938 / 701 | 1,294 / 946 / 718 |
| Vehicle CCA, lease and rental CCA with support | 1,160 / 714 / 876 | 1,164 / 734 / 874 |
| Vehicle CCA, lease and rental CCA with workers benefit | 419 / 186 / 173 | 388 / 212 / 174 |
| Vehicle CCA, lease and rental CCA with OAS repayment | 404 / 302 / 241 | 450 / 270 / 247 |
| Vehicle CCA, lease and rental CCA with minimum tax within one cent | 3 / 6 / 12 | 3 / 6 / 12 |

The runner builds the engine bundle once. A 550-case transport
benchmark produced identical output and ran in 14.51 seconds bundled
versus 15.79 seconds with the per-batch development server. The full
runs still took just over two minutes with five workers. The oracle
checks the T691 working rows, and the public comparison checks the
minimum-tax decision.

## December 24, 2026 · #162 support payments and #164 non-capital losses

The oracle was worked from the 2025 forms before comparison with
engine `091f4f08095857aeb802b1ed3b98f4b38f964539`. The 443 hand-worked
returns agree on 42,994 values, including all 12 fixtures for the two items.

- T1 rows 15 and 45 record the actual totals on 12799 and 21999. After
  the child-support priority, 12800 enters total income and 22000 enters
  deductions. The current and earlier child amounts in the entry are
  already adjusted for prior payments and sums reported or deductible in
  earlier years. In the directed catch-up case, $10,800.00 received less
  $8,400.00 of priority amounts gives $2,400.00 on 12800. The CRA example
  with $1,800.00 received against $4,800.00 due for the children reports
  $600.00 on 12800. The folio formula gives zero. The checker expects a
  stop when the recipient was also due support in that situation.
  [T1 (25), pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [CRA priority example](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments/what-amount-claim-report.html) · [CRA Folio S1-F3-C3, paragraphs 3.16–3.18](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c3-support-payments.html)
- T778 compares incomes before 21400 and 23500, including the support
  amounts. The working-income and earned-income tests use earnings.
  The T1A current-year loss calculation includes 12800 among its other
  income and 22000 at amount E. Line 25200 reduces taxable income on
  T1 page 5, and T1A leaves it out of the current-year loss. T2209
  note 3 subtracts line 25300 from its income denominator.
  [T778 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) · [Schedule 6 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) · [T1A (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) · [T2209 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf)
- T691 Part 1 row 1 includes both support adjustments through net income
  and subtracts 25200 through 25700. Row 48 restores the claim to the
  deduction subtotal, and row 49 takes out any restricted portion from
  row 41. Row 50 therefore carries the eligible loss to rows 53, 63 and
  78. Each cent added to row 41 raises row 81 by one cent and reduces
  the rounded half add-back at row 80 by at most one cent. Row 82
  cannot fall. The check first uses zero at row 41, then the full claim
  when the first calculation passes and the answer is yes or unspecified.
  [T691 (25), Part 1 pages 3–5 and Part 5 page 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

One upper-bound example has $400,000.00 of interest and a $187,315.88
claim on 25200. At row 41 equal to zero, Part 5 row 3 stays below the
regular tax. At row 41 equal to $187,315.88, rows 49 and 48 are equal,
row 50 is zero, and Part 5 row 3 is $44,480.18. Row 4 is $44,480.17,
so row 11 is $0.01 and an unsure answer correctly stops. Claiming
$187,315.85 leaves the two amounts equal. [T691 (25), pages 3–5 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

The initial directed comparison exposed two checker input-guard differences.
In both, payments were $0.00 and child support due was $0.01. An entered
paid side requires the conditions answer because its amounts differ.
An entered received side requires the shortfall answer before the
conditions check. T1 rows 15 and 45 still have zero monetary effect.
The checker now enforces both input rules from #162. [Issue #162](https://github.com/rp6186030/canadian-tax-engine/issues/162) · [T1 (25), pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf)

Both full runs used eight worker processes and the default invariant
stride of 10. Both exited 0.

| Check | Seed 777171 | Seed 777172 |
| --- | ---: | ---: |
| Random returns | 12,000 | 12,000 |
| Random returns with a support entry | 9,204 | 9,221 |
| Random returns with a prior non-capital loss entry | 6,858 | 6,858 |
| Directed cases, including 185 for these two items | 3,505 | 3,505 |
| Couples reconciled | 1,200 | 1,200 |
| Shared engine and oracle rows | 6,258,892 | 6,268,804 |
| Equivalent slip splits | 968 | 967 |
| Amount, status, couple or invariant discrepancies | 0 | 0 |
| Wall time in seconds | 108.17 | 100.10 |

| Interactions in calculated cases | Seed 777171 | Seed 777172 |
| --- | ---: | ---: |
| Support with workers benefit | 1,026 | 1,042 |
| Support with child care deduction | 1,862 | 1,864 |
| Support with eligible dependant amount | 832 | 790 |
| Support with OAS repayment | 1,143 | 1,114 |
| Support with a partner | 5,609 | 5,617 |
| Positive 25200 and 25300 | 3,360 | 3,342 |
| Positive 25200 with support affecting net income | 1,904 | 1,910 |
| Positive 25200 with a current business loss | 1,103 | 1,069 |
| Positive 25200 with a current rental loss | 1,755 | 1,753 |
| Positive 25200 with workers benefit | 539 | 526 |
| Positive 25200 with OAS repayment | 530 | 525 |
| Positive 25200 with a partner | 3,036 | 3,035 |
| Positive 25200 with a federal foreign tax credit | 1,974 | 2,011 |
| Prior-loss worst-case minimum tax refusals | 27 | 27 |

All new refusals matched the issue conditions, including the recipient
shortfall, missing answers and a prior loss claim above the assessed
balance. The upper-bound refusals occurred only when row 41 at zero
passed and the maximum adjustment produced minimum tax. `npm test`
passed all 4,515 tests. The public comparison checks the resulting
minimum-tax decision. The T691 working rows are derived independently.

## December 24, 2026 · #159 business equipment CCA

The oracle was worked from the saved 2025 forms before comparison
with engine `fdab2b7248654a7aaf1f95b2ebdec83e90d6e2d2`. All
41,451 values in 431 hand-worked returns agree. The six equipment
CCA fixtures contain 906 monetary amounts and six month counts.

- T2125 Area A starts from adjusted opening UCC and the business
  portion of acquisitions. The 2025 form describes the RIIP
  factors as proposed. Under endnote 8, column 17 adds one half for
  Class 8, zero for Class 12 and 9/11 for Class 50. Class rates are
  20%, 100% and 55%. T4002 uses the 2024 ending amount from
  column 19 for the 2025 opening column 2, after the guide's
  investment tax credit adjustments.
  [T2125 (25), pages 5 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) · [T4002, Chapter 4](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html) · [CCA class chart](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html)
- Column 17 rounds to cents. Column 21 applies the rate and fiscal
  period fraction to column 19, rounds once, and caps the maximum
  at column 7. The definite claim can be lower. Column 22 subtracts
  the chosen amount. The short-year Class 50 example has $1,208.86
  on column 17, $2,686.35 on column 19 and $866.26 on column 21
  after 214 days. The directed cases test one cent above each
  maximum and the rounding of the 9/11 adjustment.
  [T2125 (25), page 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) · [T4002, short fiscal periods](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html)
- Area B line 9925 totals additions. Area A amount ii carries
  the claim to 9936, 9368, 9369 and 5D. The home-office fixture
  reaches $1,190.13 at the 7N ceiling and retains $685.16 on 7O.
  Another fixture leaves $3,500.25 of profit, with $0.25 on
  Schedule 8 Part 4 row 9 and $0.03 on row 14. The directed cases
  check both sides of the CPP exemption with and without job pay.
  [T2125 (25), pages 3–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) · [Schedule 8 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)
- Ordinary equipment CCA reaches T691 Part 1 row 1 through
  line 9946 and taxable income. Part 1 rows 2–4 cover certified film,
  and rows 5–7 cover rental and leasing property. CPP changes
  flow separately through rows 57–58. In the $6,000 employment
  profile with $768.40 of CCA, Part 5 rows 3 and 4 are $42,143.81
  and $42,143.80 in the one-cent case. Row 11 is $0.01 and the
  engine correctly stops.
  [T691 (25), pages 1, 4 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

The above-maximum selections are correctly rejected at Area A column 21.
The no-business claim is an entry error. When one class was set to zero
and another had a claim, the unconfirmed equipment conditions correctly
stopped the return. An unconfirmed zero everywhere gave an estimate.
With $1,000.00 of sales and $1,000.01 of CCA, line 9946 is −$0.01.
The case without other income correctly stopped, and adding $3,500.00
of employment income gave an estimate. [T2125 (25), pages 3–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) · [T1A (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)

Both full runs used eight worker processes, 12,000 random returns and
the default invariant stride of 10. Both exited 0.

| Check | Seed 777151 | Seed 777152 |
| --- | ---: | ---: |
| Random returns with a CCA entry | 6,229 | 6,179 |
| Random scope refusals | 1,959 | 1,927 |
| Directed cases, including 230 for #159 | 3,320 | 3,320 |
| Couples reconciled | 1,200 | 1,200 |
| Shared engine and oracle rows | 6,257,846 | 6,254,551 |
| CCA class reorderings | 408 | 400 |
| Equivalent slip splits | 982 | 980 |
| Amount, status, couple or invariant discrepancies | 0 | 0 |
| Wall time in seconds | 116.59 | 156.52 |

| Cases with positive CCA | Seed 777151 | Seed 777152 |
| --- | ---: | ---: |
| Class 8 | 2,725 | 2,719 |
| Class 12 | 3,182 | 3,086 |
| Class 50 | 3,377 | 3,334 |
| All three classes | 769 | 728 |
| Short fiscal period | 3,679 | 3,571 |
| Chosen positive amount | 4,592 | 4,524 |
| Business vehicle expenses | 3,798 | 3,730 |
| Business home-office expenses | 1,669 | 1,648 |
| Employment pay | 5,294 | 5,230 |
| Earnings near $3,500 | 17 | 17 |
| Business loss | 1,860 | 1,815 |
| Partner | 2,798 | 2,760 |
| Positive workers benefit | 606 | 597 |
| Positive OAS repayment | 895 | 841 |
| Minimum tax within one cent | 9 | 9 |
| T3 slips | 4,176 | 4,078 |

`npm test` passed all 4,452 tests. The mixed comparison checks the
public lines and the minimum-tax decision. The underlying T691 rows
are calculated independently from the form.

## December 24, 2026 · #154 T3 slips

The oracle was worked from the saved 2025 CRA forms before comparison
with engine `92fcb44eb07b2c2e63a52cfe55ded76b7e43e58d`. It matched
40,539 entries across 425 hand-worked returns, including 638 in the
six T3 fixtures.

- Federal Worksheet page 1 rows 1 and 6 use boxes 32 and 50 for
  taxable Canadian dividends. The line 40425 worksheet row 1 uses
  boxes 39 and 51. Saskatchewan applies its own rates to the same
  taxable amounts. Box 25 goes on the line 12100 worksheet row 1
  and box 26 on T1 line 13000. Box 42 only changes the unit cost.
  [Federal Worksheet (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [T3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t3/t3-fill-25e.pdf) · [Saskatchewan Worksheet (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)
- Schedule 3 adds box 21 in full on 17600 beside the signed sales
  and T5 amounts. The 50% inclusion applies once to the total.
  The loss fixture leaves a $517.51 current capital loss on 19900.
  A positive 12700 may be reduced by an assessed loss on 25300,
  which also reduces the T2209 note 3 denominator. It leaves OAS
  repayment and the age amount based on net income.
  [Schedule 3 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) · [T2209 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf)
- T2209 row 1 takes all of box 34. The 15% limit continues to apply
  to amounts held directly. Line 43300 takes box 25 and the taxable
  amount in the foreign-gain footnote from the claim countries.
  T2036 starts from the same eligible tax and subtracts T2209 row 3.
  [T4013, boxes 21 and 34](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4013/t3-trust-guide.html) · [T2209 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) · [T2036 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf)
- T691 Part 4 row 2 takes foreign income on the taxed entries.
  Row 3 takes the remaining gain up to Part 1 row 23 from
  countries that charged tax, excluding treaty-exempt gains.
  Directed cases put the foreign gain on a separate slip from
  the tax, then test it for the same country, another country and
  a treaty exemption. Each tests Part 5 at one cent below, exactly
  at and one cent above regular federal tax. The public comparison
  checks the resulting minimum-tax decision.
  [T691 (25), pages 7–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [CRA Folio S5-F2-C1, paragraphs 1.66–1.71](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-5-international-residency/folio-2-foreign-tax-credits-deductions/income-tax-folio-s5-f2-c1-foreign-tax-credit.html)

The smoke run initially reported one reason-order difference. Two T4s
with $3,500.49 at the new workplace and $0.01 at the other one yield
$0.01 of enhanced CPP on 22215. With $3,500.49 of moving costs,
T1-M rows 28–29 can be $3,500.48 or $3,500.49 depending on the
new-workplace share of the deduction. On the same return, $200.00 in T5 box 16
marked `VARIOUS` and $0.01 in US T3 box 34 independently require a
country breakdown. Removing the move leaves the T2209 stop. Removing
the T3 leaves the T1-M stop. The engine correctly stops at the
moving calculation first, and the oracle now checks country detail
when filling the credit worksheets. [T1-M (25), rows 28–29](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1-m/t1-m-25e.pdf) · [T2209 (25), pages 1 and 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf)

Both full runs used eight worker processes and the default invariant
stride of 10. Both exited 0.

| Check | Seed 777141 | Seed 777142 |
| --- | ---: | ---: |
| Random returns | 12,000 | 12,000 |
| Random returns with T3 slips | 7,200 | 7,200 |
| Random scope refusals | 1,983 | 1,966 |
| Directed cases, including 52 new T3 cases | 3,090 | 3,090 |
| Couples reconciled | 1,200 | 1,200 |
| Shared engine and oracle rows | 6,122,443 | 6,130,689 |
| Slip reorderings | 988 | 964 |
| Equivalent slip splits | 989 | 965 |
| T3 cost-base reminders | 7,313 | 7,338 |
| Amount, status, reminder, couple or invariant discrepancies | 0 | 0 |
| Wall time in seconds | 117.34 | 125.37 |

Each run included 480 couples with T3s on both returns and 480 with
T3s on one return. Across checked cases with a ledger, the two runs
covered T3s beside T5s in 7,228 and 7,254 cases, T5 or direct foreign
income in 5,118 and 5,134, sales losses in 1,612 and 1,688, positive
25300 in 2,496 and 2,509, OAS repayment in 949 and 909, positive
federal age amounts in 2,877 and 2,908 and donations in 5,881 and
5,901. All nine T3 minimum-tax boundaries agreed. In the one-cent
same-country case, T691 Part 4 rows 2 and 3 are $1,000.00 and $7,500.00
and row 6 is $1,742.50. Part 5 row 3 is $255.96 against $255.95 on
row 4, so the correct stop is $0.01 on row 11. [T691 (25), pages 7–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

The new scope stops matched the independent checks. T2209 pages 1 and 3
require the breakdown when the combined tax is $200.01 and a country
is unknown. The two excessive-footnote cases per run exceeded the
taxable half of box 21 by two cents. The one-cent tolerance accepted
the smaller excess. The other-box flag, unconfirmed T3 conditions and
under-18 Canadian dividends each stopped in the directed cases. A
17-year-old's T3 gain alone gave an estimate. [T2209 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) · [T3 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t3/t3-fill-25e.pdf) · [T1206 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf)

With seed 777141 and `--count 2000 --couples 200 --workers 8`, the same
workload took 37.04 seconds with threads and 29.15 seconds with
processes, about 21% less wall time. Both reports matched apart
from the timing and worker mode. The fixture suite, directed
counts and invariant stride were identical between the two runs.

`npm test` passed all 4,405 tests. The mixed comparison covers the public
lines, refusals and cost-base reminders. The T691 workings are derived
independently and compared through the minimum-tax decision.

## December 24, 2026 · #152 foreign interest, dividends and foreign tax credits

The Python calculation was worked from the saved 2025 CRA forms before
comparing with the public engine at `9c39d8b6da27b15fab4a96b1b4a49d5b4e7b513c`.
The six foreign-income fixtures and all earlier hand-worked returns agree,
with 39,901 values checked across 419 returns.

- Federal Worksheet page 1 puts foreign T5 income on row 2 and no-slip
  income on row 6. Canadian dividend amounts and credits stay on their
  own lines. Foreign withholding is not Canadian withholding on 43700.
  [Federal Worksheet (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [T5 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf)
- T2209 pages 1 and 3–5 use the original tax paid for the $200 filing
  threshold and the 15% per-property cap on 43100. Note 2 keeps income
  from a taxed country when it is eligible and excludes income exempt
  under a treaty. Note 3 deducts 25000 and 25300 from worldwide net
  income. Note 4 adds 40425 to 42900 when allocating basic federal tax
  on row 2. The row 3 limit still uses 42900. T1 page 7 deducts 40500
  before arriving at 40600.
  [T2209 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf) · [T1 (25), page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf)
- T2036 rows 1–3 start with eligible tax and subtract the federal
  credit from the corresponding worksheet. Row 4 uses the same income
  fraction and SK428 row 69. Row 5 takes the lower result, then SK428
  deducts the credit at row 70 before the political credit. The form
  permits leaving out a worksheet when federal row 3 uses all the
  eligible tax, so both acceptable presentations are checked.
  [T2036 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf) · [SK428 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)
- T691 Part 3 deducts 40500 on row 7. Part 4 row 2 uses income that
  actually bore tax. Rows 6 and 7 apply 20.5% and 66.6666%, then
  row 11 takes the larger of 40500 and row 10. Part 5 uses the special
  credit in the minimum-tax comparison. The public estimate exposes
  the refusal, so the mixed check compares the resulting status at
  the cent boundary. The six foreign-income fixtures also document
  a separate hand working of the T691 calculation.
  [T691 (25), pages 6–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [Fixture workings](../../tests/returns/foreign-income/README.md)

The two mixed runs used `--engine-ref 9c39d8b --workers 4` side by side
with the default 12,000 random returns, 1,200 couples and invariant stride
of 10. Both exited 0.

| Check | Seed 777131 | Seed 777132 |
| --- | ---: | ---: |
| Random returns | 12,000 | 12,000 |
| Random returns with foreign income | 8,572 | 8,572 |
| Random returns that correctly stopped | 1,730 | 1,695 |
| Directed cases in the mixed run | 3,035 | 3,035 |
| Couples reconciled | 1,200 | 1,200 |
| Shared engine and oracle rows | 6,105,613 | 6,137,457 |
| Amount, status or invariant discrepancies | 0 | 0 |
| Wall time in seconds | 165.0 | 165.3 |

Each run included 686 couples with foreign income on both returns and
343 with foreign income on one return. Across checked cases with a ledger,
the first and second seeds covered foreign income with T5 box 18 in
4,910 and 4,973 cases, positive 25300 in 2,476 and 2,539, OAS repayment
in 942 and 932, donations in 7,266 and 7,330, and positive partner
transfers in 1,867 and 1,892. Foreign tax with zero federal tax before
the credit occurred in 2,909 and 2,892 cases. The $200.00 boundary was
reached 2,257 and 2,270 times, the $200.01 boundary 2,260 and 2,243
times, and separate country sheets appeared 2,212 and 2,187 times.
The runs also checked 1,029 and 1,045 reorderings and 1,030 and 1,046
equivalent slip splits. All empty-part and zero-part checks passed.

The final directed run checked 3,038 cases, including 61 for #152, and
exited 0. Three added cases used $18,000.00 of Canadian interest and
$7,350.00 of foreign income taxed $1,050.00, with a T5 capital gain
fully offset on 25300. T2209 gives $399.88 on 40500 and T691 Part 4
row 11 gives $700.00. With box 18 at $332,650.09, $332,650.19 and
$332,650.20, Part 5 row 3 gives $979.28, $979.29 and $979.30 against
$979.29 on row 4. Only the last case correctly stops with $0.01 on
row 11. [T691 (25), pages 7–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

The four country-breakdown refusals per mixed run were right for
`VARIOUS` above $200.00 of tax paid. The three missing treaty answers
per run correctly required an answer because the person also entered
taxed income from that country. The unconfirmed tax conditions
correctly stopped the positive-tax case. An unconfirmed answer with
no tax did not stop. [T2209 (25), pages 1, 3 and 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf)

`npm test` passed all 4,352 tests. The scope is the supported
non-business interest and dividend credit. The mixed comparison checks
the public minimum-tax decision. The T691 working rows come from the
independent calculation.

## December 24, 2026 · #153 net capital losses of other years

The oracle was worked from the 2025 CRA forms and guide before comparing
with the public engine. It matched 39,304 values in 413 hand-worked
returns, including 626 values in the six #153 fixtures.

- T4037 chapter 5 applies the assessed half-rate amount to the current
  taxable gain up to the unused balance. Schedule 3 includes T5 box
  18 on line 17400 before applying the inclusion rate. Return 03 has
  $96,000.00 on that line, $48,000.00 on line 12700 and a
  $12,000.00 deduction on line 25300. The directed cases exercise
  exact claims and one cent either side of both limits.
  [T4037 (25), chapter 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html) · [Schedule 3 (25), pages 3–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf)
- T1 page 4 completes net income before 25300 enters the taxable-income
  calculation on page 5. Return 04 keeps the $681.90 OAS repayment and
  $1,258.58 federal age amount while the deduction lowers line 26000
  from $97,318.10 to $86,318.10. The donation limit still uses net
  income, and the 33% tier on Schedule 9 uses taxable income. Return
  05 reaches $3,819.44 of federal donation credit after the claim.
  [T1 (25), pages 4–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [Schedule 9 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf)
- T1A Part 2 adds 25300 to column B and carries it to amount C. When
  a $3,750.00 rental or business loss offsets a $5,000.00 taxable
  gain, a claim of $1,250.00 leaves amount L at zero. An extra cent
  makes it positive and stops the rental or business case. The
  investment-only case can still be estimated at zero taxable income.
  [T1A (25), pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)
- T691 Part 1 row 1 uses the taxable-income result after the claim.
  Row 42 (67922) is zero because the regular and AMT deductions
  agree for these losses. The worksheet retains the claim through
  row 44 and excludes it from the half add-back on row 80. The
  directed sweeps test Part 5 exactly at, one cent below and one
  cent above regular tax with both share sales and T5 distributions.
  [T691 (25), pages 3–5 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
- Both confirmation choices with a zero claim give the same amounts
  as leaving the entry out. The comparisons cover a net gain, no
  gain and a current-year loss. A positive unconfirmed claim stops.

Seeds 777101 and 777102 ran side by side against main
`2d9d055ef6868208a168e2615bcf8dc0e7836270`. Seed 777101 had already
been used for #148, so 777103 ran separately as the second new seed.
All three exited 0. Each ran 12,000 random returns, 3,052 directed
returns and 1,200 couples. All amounts, statuses, reminders checked
by the runner, slip invariants and paired results agreed. Both type
checks and all 4,303 tests passed.

| Seed | Random returns with the loss entry | Random estimates | Shared rows | Seconds |
| --- | ---: | ---: | ---: | ---: |
| 777101 | 6,858 | 10,330 | 6,031,681 | 154.34 |
| 777102 | 6,858 | 10,314 | 6,022,604 | 155.61 |
| 777103 | 6,858 | 10,333 | 6,047,002 | 136.25 |

| Coverage across random, directed and paired returns | 777101 | 777102 | 777103 |
| --- | ---: | ---: | ---: |
| Positive 25300 | 2,784 | 2,751 | 2,830 |
| 25300 equals the taxable gain | 1,574 | 1,544 | 1,602 |
| 25300 equals the assessed balance | 1,412 | 1,421 | 1,438 |
| Positive 25300 with gains only from T5 box 18 | 843 | 858 | 837 |
| Positive 25300 with OAS repayment | 231 | 239 | 252 |
| Positive 25300 with donations credit | 2,135 | 2,098 | 2,183 |
| Positive 25300 with a partner transfer | 672 | 717 | 672 |
| Zero 25300 with confirmed conditions | 1,820 | 1,840 | 1,803 |
| Zero 25300 with unconfirmed conditions | 1,912 | 1,882 | 1,890 |
| Couples with positive claims on both returns | 300 | 300 | 300 |

## December 24, 2026 · #148 infirm partners and adult eligible dependants

The amounts were derived from the saved 2025 forms before comparing with
the public engine. All 407 hand-worked returns matched 38,678 listed
values, including 670 in the six new fixtures.

- Schedule 5 uses actual T1 line 30000 and adds $2,687 on 51090 or
  51100. It then subtracts the other person's net income for line
  30300 or 30400. Page 4 derives 30425 from the capped $28,798
  difference and subtracts the ordinary amount on row 4. Return 02
  has $0.00 on line 30300 and $6,897.47 on 30425. Return 06 uses the
  reduced basic personal amount of $15,752.56, giving $1,439.37 on
  30300 and $7,161.63 on 30425.
  [Schedule 5 (25), pages 2–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) · [Federal Worksheet (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- Saskatchewan still uses the $21,440 base and $19,491 cap on rows
  11–16. The worksheet subtracts line 58160 only for the same
  adult. Return 03 has $8,539.75 on row 4 of the 58400 worksheet,
  reducing row 3 from $13,986.00 to $5,446.25 on row 5. Return 05
  has $12,089.35 on row 4 of the 58200 worksheet, leaving $484.00
  on row 5.
  [SK428 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) · [Worksheet SK428 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)
- The directed cases span one cent on both sides of $8,624, $10,215,
  $18,816, $21,440 and $28,798 with full, reduced and minimum line
  30000. They include a child who turned 18 retaining line 58210
  when their Saskatchewan eligible-dependant amount is zero, and
  four minimum-tax sweeps with and without an ordinary caregiver
  claim. T691 Part 1 row 98 takes half of 33800. Part 2 row 2 takes
  line 35000.
  [Schedule 5 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) · [T691 (25), pages 5–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
- T1206 chart A substitutes the other person's adjusted net income.
  Chart B adjusts taxable income for the specified transfers. The
  directed checks include positive federal-only and Saskatchewan-only
  disability and partner transfers, the zero-claim boundaries, and
  the supplement and workers benefit with and without an affected
  partner. A tuition designation and 33199 alone still give an
  estimate when `otherPersonSplitIncome` is true.
  [T1206 (25), pages 4–5 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf)

The final seeds ran sequentially against main
`0e3c1b63e31931cfb04a4485a21d642a10174b61` and both exited 0. Each ran
12,000 random returns, 2,988 directed returns and 1,200 couples.
Amounts, statuses, reminders, slip invariants and paired results
agreed. Both type checks and all 4,268 tests passed.

| Seed | Random returns with an infirm partner or adult eligible dependant claim | Random estimates | Shared rows | Seconds |
| --- | ---: | ---: | ---: | ---: |
| 777091 | 3,214 | 10,295 | 5,988,722 | 77.78 |
| 777092 | 3,214 | 10,358 | 6,038,959 | 89.78 |

| Coverage across random, directed and paired returns | 777091 | 777092 |
| --- | ---: | ---: |
| Positive 30425 with zero ordinary amount | 1,108 | 1,089 |
| Caregiver addition with a reduced line 30000 | 483 | 474 |
| Infirm spouse with a positive Schedule 2 transfer | 458 | 462 |
| Provincial row 4 reduces the same adult's claim | 591 | 563 |
| Estimate with an affirmative T1206 answer | 70 | 73 |
| Stop for another person's T1206 adjustment | 204 | 206 |

### When two reasons can stop the same return

The first run of each seed found case 5002 with a positive affected
claim and a minimum-tax reason. The checker now accepts the minimum-tax
reason when it remains valid after removing every affected federal
claim and recalculating 33800, 34990 and 35000. Restoring those credits
reduces regular tax by at least as much as minimum tax until regular
tax is zero. The rental check uses the same full-loss bound as the
existing rental warning.

- Seed 777091 has $0.01 on line 30425 and no other affected federal
  credit. Clearing the cent leaves T691 Part 5 row 11 at $199.05.
- Seed 777092 has $8,601.00 on line 30425 and a $14,500.00 rental loss
  with unknown carrying charges. At the full-loss bound, clearing
  the claim leaves $199.07 on T691 Part 5 row 11. At zero carrying charges
  that row is $0.00. The engine's rental minimum-tax warning is valid.
  [T691 (25), pages 1 and 5–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

### Separate finding when the minimum tax can change

Run the directed input named `Infirm adult with only 30425 and minimum
tax delta +1` from `infirm_adult_boundaries()` with
`questions.otherPersonSplitIncome` set to true. At the time of this review, the engine
reported minimum tax due before checking split income. The oracle expected
the T1206 reason because the engine had yet to establish a minimum tax
liability. Both stopped the return, but gave different reasons.

| Row | With $22,000.00 on T1 line 23600 of the adult's return | With $29,000.00 on T1206 line 6 |
| --- | ---: | ---: |
| T1 30425 | $6,798.00 | $0.00 |
| T1 33800 | $4,756.97 | $3,771.26 |
| T1 35000 | $4,785.97 | $3,800.26 |
| T691 Part 5 row 1 | $75,806.40 | $76,299.26 |
| T691 Part 5 row 4 | $75,806.39 | $76,792.10 |
| T691 Part 5 row 11 | $0.01 | $0.00 |

The adjusted column adds a possible $7,000.00 on T1206 line 4 to
the adult's $22,000.00 on line 23600, as required by T1206 chart A
and Part 1 row 6. At $29,000.00, Schedule 5 page 4 falls above the
caregiver limit. The engine cannot tell from the original input
which column applies.
[T1206 (25), pages 4 and 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf) · [Schedule 5 (25), page 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) · [T691 (25), page 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

## December 24, 2026 · #144 adult dependants

The oracle was worked from the saved 2025 forms before comparing with
the public engine. It matched 38,008 values in 401 hand-worked returns,
including 620 values in the six adult-dependant fixtures.

| Claim | Last income at the maximum | First income at zero | Worksheet |
| --- | ---: | ---: | --- |
| T1 30450 | $20,197.00 | $28,798.00 | Schedule 5 page 5 rows 1–3 |
| SK428 58200 | $7,938.00 | $21,924.00 | 5008-D page 1 rows 1–6 |
| SK428 58400 | $19,108.00 | $33,094.00 | 5008-D page 1 rows 1–6 |

Each boundary includes one cent on both sides. The oracle works the
selected chart through its zero floor. Only positive federal row 3
amounts count on box 51120. The provincial amounts occupy separate
worksheets and one adult's choice is applied once. Return 04 has one
federal claim for $8,601.00 and 51120 of 1. The Saskatchewan amounts
are $9,936.45 on 58200 for the sister and $4,295.99 on 58400 for the parent.
[Schedule 5 (25), page 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) · [Worksheet SK428 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)

For adult disability transfers, 5000-D1 row 7 and 5008-D row 6 are
$0.00. Each worksheet adds the dependant's earlier credits to the
base before subtracting their taxable income and limiting the
transfer to the base. Return 03 gives $1,366.75 on federal row 13 and
$8,576.75 on Saskatchewan row 12. In mixed returns, each adult and
child keeps their own worksheet before the amounts are added to
31800 and 58480. T1 lines 30450 and 31800 feed 33800 and 35000,
which enter T691 Part 1 row 98 and Part 2 row 2. The directed cases
check minimum tax one cent below, at and one cent above regular tax
with a caregiver amount, a disability transfer and both.
[Federal Worksheet (25), page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [Worksheet SK428 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf) · [T691 (25), pages 5–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

Both seeds ran sequentially against main
`d7ab7cde329bdf828b076d0556d6aa858b327b77` and exited 0. Each compared
12,000 random returns, 2,820 directed returns and 1,200 couples.
Amounts, statuses, existing reminder checks, slip invariants and
paired results agreed. Both type checks and all 4,168 tests passed.

| Seed | Random returns with adult care | Random estimates | Random scope stops | Shared rows | Seconds |
| --- | ---: | ---: | ---: | ---: | ---: |
| 777071 | 4,800 | 10,560 | 1,440 | 6,077,185 | 85.05 |
| 777072 | 4,800 | 10,482 | 1,518 | 6,042,442 | 70.01 |

| Coverage across random, directed and paired returns | 777071 | 777072 |
| --- | ---: | ---: |
| One adult care entry | 2,174 | 2,186 |
| Two adult care entries | 1,574 | 1,565 |
| Three adult care entries | 1,423 | 1,415 |
| Positive 30450 | 2,782 | 2,835 |
| Positive 58200 | 1,609 | 1,578 |
| Positive 58400 | 2,260 | 2,315 |
| Both provincial amounts for different adults | 526 | 515 |
| Adult and child disability transfers | 687 | 687 |
| Tuition, medical expenses and care for the same adult | 1,135 | 1,154 |
| Adult caregiver or disability claim with a partner | 2,602 | 2,574 |

## December 24, 2026 · #142 other dependants

The oracle was worked from the saved 2025 forms before running the public
engine comparison. All 395 hand-worked returns matched 37,388 values,
including 600 in the six #142 returns.

- Schedule 11 page 2 rows 21–24 limit each student's designation to
  $5,000 of current-year tuition less what they must use. Add the amounts
  actually designated on line 32700 at T1 row 104 (32400). Return 02
  adds $5,000.00 and $4,500.00 for two students. The recipient's own
  tuition at row 103 is calculated first. T2202 page 2 note 2 excludes
  Saskatchewan residents from the provincial designation.
  [Schedule 11 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf) · [T2202 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2202/t2202-fill-25e.pdf) · [T1 (25), page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf)
- Federal Worksheet page 7 subtracts each dependant's line 109 threshold
  from that person's costs and floors each column at zero before adding
  row 4. Return 04 floors $600.00 less $600.01 to zero in the first
  column, then carries the second column's $3,270.02 to T1 line 33199
  and SK428 line 58729. The directed cases check the $2,834 threshold
  cap and the one-cent boundaries in each column.
  [Federal Worksheet (25), page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [SK428 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)
- T1 line 33200 carries both medical amounts to Federal Worksheet page 9
  row 10. Return 05 has $0.00 of own costs and $4,600.03 from the dependant.
  The $1,150.01 on row 13 and $416.05 reduction on row 15 produce $733.96
  on row 16 (45200). The cases check when a wage-loss answer can affect
  that result, including an entry with a zero own claim.
  [Federal Worksheet (25), page 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- T691 Part 1 row 98 uses half of T1 line 33800, and Part 2 row 2 uses
  line 35000. The directed cases exercise minimum tax at one cent below,
  at and one cent above the regular federal tax with tuition, medical
  expenses and both.
  [T691 (25), pages 5–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

Both seeds ran sequentially against main
`8d50f654b9878794271bb32c1c53320bf1e46d74` and exited 0. Each checked
12,000 random returns, 2,775 directed returns and 1,200 couples. All
amounts, statuses, reminders, slip invariants and paired results agreed.
Both type checks and all 4,106 repository tests passed.

| Seed | Random returns with other dependants | Random estimates | Random scope stops | Shared rows | Seconds |
| --- | ---: | ---: | ---: | ---: | ---: |
| 777051 | 5,144 | 10,517 | 1,483 | 5,928,853 | 67.61 |
| 777052 | 5,144 | 10,473 | 1,527 | 5,908,392 | 78.22 |

| Coverage | 777051 | 777052 |
| --- | ---: | ---: |
| Transferred tuition with own Schedule 11 tuition | 2,123 | 2,094 |
| Transferred tuition with a positive Schedule 2 transfer | 969 | 1,008 |
| Other dependant medical expenses with own medical expenses | 2,511 | 2,421 |
| Other dependant medical expenses without own medical expenses | 861 | 871 |
| Other dependant medical expenses with a positive supplement | 559 | 587 |
| Other dependant claim with child care deduction | 1,077 | 1,064 |
| Other dependant claim with child disability transfer | 1,424 | 1,400 |
| Other dependant claim with donations credit | 4,277 | 4,254 |
| Couples where both claim for different other dependants | 266 | 279 |

## December 24, 2026 · #145 child disability care reminder

Issue #145 and PR #146 fixed the refusal reproduced below. Federal
Worksheet 5000-D1 page 6 row 3 includes care claimed by anyone for that
child. When all listed children have worksheets, their combined row 3
amounts must cover the filer's own T1 line 21400. T778 row 8 gives only
the other person's total line 21400, so the engine cannot determine
their share for these children from the form. Between the filer's
deduction and both deductions combined, the estimate uses the supplied
row 3 amounts and prompts the filer to check the other person's share.
[Federal Worksheet (25), page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [T778 (25), page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf)

| Worksheet row 3 | Filer's line 21400 | T778 row 8 | Expected and observed result |
| ---: | ---: | ---: | --- |
| $99.99 | $100.00 | $200.00 | Invalid, no reminder |
| $100.00 | $100.00 | $200.00 | Estimate with `CHILD_DISABILITY_CARE` |
| $299.99 | $100.00 | $200.00 | Estimate with `CHILD_DISABILITY_CARE` |
| $300.00 | $100.00 | $200.00 | Estimate, no reminder |
| $300.01 | $100.00 | $200.00 | Estimate, no reminder |
| $0.00 | $0.00 | $0.01 for another child | Estimate with `CHILD_DISABILITY_CARE` |

With no other claim, $99.99 still gives an invalid entry against the
filer's $100.00 deduction. Both $100.00 and $100.01 give an estimate
without the reminder. The nine directed comparisons check the outcome
and reminder separately from the amounts.

Both seeds ran side by side against main
`f465db020f6974644217d2fb6024d1286b538ca8` and exited 0. Each matched
36,788 values in 389 fixtures and covered 12,000 random returns, 2,734
directed returns and 1,200 couples. Each found three expected reminders.
Amounts, statuses, reminders, slip invariants and paired returns all
agreed. Both type checks and all 4,067 repository tests passed.

| Seed | Random estimates | Random scope stops | Shared rows | Seconds |
| --- | ---: | ---: | ---: | ---: |
| 777032 | 10,522 | 1,478 | 5,866,399 | 118.42 |
| 777033 | 10,466 | 1,534 | 5,857,439 | 119.72 |

## December 24, 2026 · business vehicles and child disability on main

Both checks default to enabled at engine
`644ccb9fd86f5da794b947c467a3d687d3180425`. The paired generator divides
the actual child care deductions among the children and works each
parent's credits independently. The new pairs include one parent
claiming T1 line 30500 and the other claiming T1 line 31800 and SK428
line 58480 for the same child. Schedule 5 page 6 limits the caregiver
amount to one claim per child. The disability worksheets establish
separate transfer eligibility and amounts. The paired calculation also
reconciles the 30500 entry on the other parent's Schedule 2 row 35300.
[Schedule 5 (25), page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) · [Federal Worksheet (25), page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [Worksheet SK428 (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)

In one one-child pair, the parents deduct $2,475.00 and $1,424.99
on line 21400. Their child's worksheet row 3 is $3,899.99. The first
parent claims $15,616.01 federally and $27,349.01 in Saskatchewan. The
second claims $2,687.00 on line 30500, which agrees with the first
parent's Schedule 2 row 35300. The first parent's line 32600 is $0.00
because the second parent uses the full amount.

Each main seed matched all 36,788 values in 389 fixtures and exercised
12,000 random returns, 2,732 directed returns and 1,200 couples. All
compared amounts and slip invariants agreed. Each seed reconciled 120
couples splitting the caregiver and disability claims for the same child.
Each command exited 1 for the single known row 8 refusal described below.
Both type checks and all 4,067 repository tests passed.

| Seed | Random estimates | Random scope stops | Random vehicle entries | Random child disability entries | Shared rows | Seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 777023 | 10,521 | 1,479 | 5,189 | 3,000 | 5,884,903 | 119.61 |
| 777024 | 10,497 | 1,503 | 5,099 | 3,000 | 5,876,677 | 66.63 |
| 777025 | 10,507 | 1,493 | 5,052 | 3,000 | 5,875,389 | 66.51 |

## December 24, 2026 · vehicle costs on main and child care allocation

Business vehicles (#136) run by default after main integrated them at
`d96e679`. Child disability (#139) still requires `--child-disability`.
The random generator calculates T778 before assigning care to individual
disability worksheets. The paired generator allocates each person's
line 21400 to the two children and reconciles the two worksheet row 3
amounts against the two deductions.

Main `d96e679c180bdfcbc9f9e429be4780f2cc260907` with seed `777022`
matched all 36,077 values in 383 fixtures and 5,776,987 shared rows in
12,000 random returns, 2,683 directed returns and 1,200 couples. All
slip invariants and statuses agreed. The run took 71.59 seconds.
Both type checks and all 4,010 repository tests passed.

The pre-merge #139 engine `ddb1b5bb63f21aaec25211bea7fce87eee1a735e`
with seed `777021` matched all 36,788 values in 389 fixtures, including
the corrected return 06. The earlier 421 random status differences
disappeared. All 12,000 random returns, 2,732 directed returns and
1,200 couples covered 5,876,293 shared rows, with no amount, slip or
couple differences. The run took 69.54 seconds and exited 1 for the one
directed refusal below. All 4,064 repository tests passed on that engine.

### What belongs on worksheet row 3

Federal Worksheet 5000-D1 page 6 row 3 takes the child care and attendant
care claimed by anyone **for that child**. Two one-cent boundary sweeps
covered a $100.00 claim on the current return and then the same $100.00
claim plus $200.00 on the other return for the same child. The #139
engine refused $99.99 and $299.99 respectively. The first refusal was
correct. Under #145 the second case gives an estimate with a reminder.
[5000-D1 (25), page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)

T778 row 8 takes the higher earner's full T1 line 21400. It gives no
allocation by child. The two parents of a child with an approved disability
transfer share a household without being partners. Neither claims care
for that child. The higher earner claims $0.01 under Part C for their
other child, who is eligible only on their return. The lower earner
pays $0.01 for their own child and includes it on T778 row 5. On that
return, T778 row 8 is $0.01, line 21400 is $0.00 and worksheet
row 3 is correctly $0.00. With no taxable income for the child, the
form gives $16,052.00 on T1 line 31800 and $27,972.00 on SK428 line
58480. The #139 engine stopped on `dependentChildren`, asking for
the full line 21400 claims from both returns. That wrongly blocked the
return because the higher earner's deduction covered a different child.
Issue #145 fixed the refusal.
The same refusal occurred with $300.00 of expenses for the lower earner's
child and $200.00 on row 8 for the other child. T778 row 9 and the
disability worksheet row 3 then both come to $100.00.
[T778 (25), pages 1, 3 and 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) · [5008-D (25), page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)

## December 24, 2026 · business vehicles and child disability

The default-off comparison used engine
`4f94e1c9b2acb37383076aef47ae9a39dbb36ef5` and seed `777012`. All
377 hand-worked returns and their 35,237 values agreed. The comparison
covered 12,000 random returns, 2,633 directed returns and 1,200 couples
in 68.83 seconds. All 5,684,698 shared rows agreed, along with the
estimate and refusal statuses, the slip invariants and both returns
for each couple. Both type checks and all 3,957 repository tests passed.

### Form and fixture checks

- **#136** · The six returns at `e4b9b886fb84e4c277df7751b99e644e9c4fd01f`
  agreed on all 840 values. T2125 Chart B caps loan interest before it
  enters Chart A row 4. Chart A allocates shared costs by kilometres on row
  13 and then adds parking and supplementary insurance on rows 14 and 15.
  In the home-office fixture, Chart A row 16 and line 9281 are $1,206.05.
  They reduce T2125 line 5D from $1,800.27 to $594.22, leaving $855.78 of
  home-office costs to carry forward. Schedule 8 uses the resulting business
  net income. The Schedule 8 Part 3 printed labels 50339, 50340 and 50341 in
  the fixture branch correspond to rows 1, 8 and 21.
  [T2125 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) · [Schedule 8 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)
- **#139** · Five of the six returns at
  `043ccaafe6eb1604659d0bb9e8c53cd21ca07b88` agreed on all 623 values.
  The sixth, `06-partner-caregiver-transfer.json`, omits
  `partnerTransfers.saskatchewan.dependentChildren`. Schedule SK(S2) row
  59010 takes the supporting partner's SK428 line 58210. This fixture has
  $0.00 on that row, and the existing child-transfer input check correctly
  requires the zero explicitly. A separate copy with the zero supplied
  agreed on all 711 values across the six returns. Schedule 2 row 35300
  was $2,687.00, row 36100 was $1,371.00 and row 13 was $1,316.00.
  [Schedule 2 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s2/5000-s2-25e.pdf) · [Schedule SK(S2) (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s2/5008-s2-25e.pdf)
- The federal and Saskatchewan worksheets reduce each child's under-18
  disability supplement by the applicable care costs before the transfer.
  T1 lines 30500 and 31800 and SK428 line 58480 come before the tuition
  calculation. T778 row 67960 counts children eligible for the $11,000
  annual limit. The checks use the saved 2025 forms reviewed December 24.
  [Federal Worksheet (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [Worksheet SK428 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf) · [T778 (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf)

### Coverage with both settings enabled

An oracle-only run of seed `777012` generated 4,429 vehicle estimates and
2,617 child-disability estimates. It reached 1,396 returns with both T2125
line 9281 and T777 vehicle costs, 2,617 with both T1 line 31800 and T778
row 67960, and 1,665 with line 31800 and a tuition entry. Of 1,200 pairs,
240 exercised both settings on both returns. All 1,200 pairs reconciled.
The draft pairs included 240 business losses, 240 home-office deductions
and 420 positive T778 row 67960 entries. There were 50 directed vehicle
cases and 42 directed disability cases. Eight in each group correctly
stopped with positive minimum tax under T691 Part 5 row 11. One tuition
boundary reduced current-year claims to $1,348.00 on T1 line 32300 and
$0.00 on SK428 line 58560.

The full engine comparison used the pre-integration revision above.
Main later integrated #136 at `d96e679`. The default-off branch and
the standalone fixture checks leave enabled engine comparisons pending.

## December 24, 2026 · child care and family CWB on main

Reviewed engine `13612cd3bde2d0ee960698c75e8142dc88bcf392` with both
features enabled by default. The oracle matched **35,237 values** across
all **377 hand-worked returns**. Both type checks and **3,957 repository
tests** passed. The final #132 and #134 issue comments approve wording
changes and confirm that the calculations stayed the same.

### Three-seed run

The seeds ran sequentially. Each checked 12,000 random returns, 2,633
directed returns and 2,400 returns from 1,200 couples. All three commands
exited 0. There were zero amount, status, slip-invariant or couple
reconciliation discrepancies.

| Seed | Random estimates | Random scope stops | Shared rows | Seconds |
| --- | ---: | ---: | ---: | ---: |
| 777004 | 10,504 | 1,496 | 5,681,269 | 61.50 |
| 777005 | 10,529 | 1,471 | 5,697,175 | 70.45 |
| 777006 | 10,544 | 1,456 | 5,697,514 | 94.50 |

Each random sample had 6,000 partnered returns, 4,000 with listed
children, 3,000 with a child care entry and 2,400 with a family CWB
entry. Across the three runs, 3,199 slip-order checks, 3,199 empty-part
checks, 3,202 all-zero part checks, 3,202 equivalent slip splits and
1,300 separate RRIF splits passed. The zero 30% T4E and disposition
controls passed on each seed.

| Random estimates with a positive child care deduction and … | 777004 | 777005 | 777006 |
| --- | ---: | ---: | ---: |
| All with a positive deduction | 1,994 | 1,987 | 1,987 |
| Positive Canada workers benefit | 339 | 381 | 336 |
| Elected pension split | 569 | 561 | 559 |
| Positive federal or Saskatchewan partner transfer | 226 | 198 | 217 |
| EI repayment | 308 | 266 | 273 |
| OAS repayment | 150 | 154 | 172 |
| Positive or negative self-employment income | 1,175 | 1,206 | 1,158 |
| Moving deduction | 857 | 852 | 842 |
| Rental loss | 1,141 | 1,161 | 1,125 |

### Paired-return method

There are 1,200 two-return couples per seed. In 240 of them the couple
shares a T778 annual limit and one pool of eligible costs. The checker
works both people's incomes before 21400 and 23500, calculates the
higher earner's Part C first, and enters that person's actual deduction
in the lower earner's row 8. At equal income one person is selected to
claim. The engine output is checked against the other return for the
comparison income and row 8, and against the annual limit and costs
for combined line 21400. Partner amounts, the CWB column 2, and donor
credit transfers use income after the child care deduction. The married
pair makes one basic CWB claim.
[T778, pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) · [Schedule 6, pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf)

All 3,600 couples reconciled. In each seed, 140 couples
had a positive Part C deduction and a positive row 8, 120 split a
positive deduction between both filers, and 60 had equal comparison
incomes. There were 31, 35 and 37 couples with positive child care
and Canada workers benefit in the respective seeds. No couple
exceeded the T778 annual limit or the eligible costs.

### Differences found before the full runs

- The oracle omitted T778 row 10 for a higher earner with zero eligible
  weeks and months. With one young child, row 4 is $8,000.00 and row 10
  is $200.00 at 2.5%. Rows 11–14 give $0.00. The engine displayed that
  worksheet basis and gave the correct zero deduction. The checker now
  compares the basis as well.
  [T778, Part C rows 10–14](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf)
- A trial supplied $1,000.01 as the other person's claim on a family
  bill of $1,000.00. The engine correctly rejects it. The other person's
  deduction is itself limited by row 5 through rows 7 and 14. A separate
  valid test puts $7,000.00 on row 8 against the lower earner's $6,666.67
  row 7 and $10,000.00 total costs. The printed subtraction gives
  −$333.33. The approved floor gives $0.00 on 21400, and both sides agree.
  [T778, Parts B and C](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) · [Issue #132 clarifications](https://github.com/rp6186030/canadian-tax-engine/issues/132)
- The merged scope also clarified two oracle inputs. A $0.90
  apprenticeship grant in T4A box 130 gives $0.60 on T778 row 6 and
  T1 21400 when costs are $0.90. An 18-year-old living with their listed
  child and with $18,000.00 of working income can qualify while answering
  No to 38100. This control receives $1,633.00. Separate engine probes
  agreed with both amounts.
  [T778, page 2 and row 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) · [Schedule 6, pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf)

The check takes the eligible costs, living arrangements, time periods and
identity of the CWB claimant as entered facts. It cannot verify receipts,
the family's residence history, actual dates of enrolment or whether
another parent qualifies. T778 Part D stays outside the amount
calculation. The public result exposes the minimum-tax decision without
the full T691 worksheet.

## December 24, 2026 · #132 and #134 fixture readiness

Worked both sets from the saved 2025 forms before comparing any
calculation. Neither feature was on main at the reviewed revision.
The `--child-care` and `--family-cwb` switches default to off.

| Part | Fixture revision | Returns | Recorded values | Differences |
| --- | --- | ---: | ---: | ---: |
| T778 child care | `320878a5205620eea758de1684e93e77a6050c26` | 7 | 752 | 0 |
| Schedule 6 family CWB | `612f9f9a8ff8fa12dd12008306a7d1972694861d` | 6 | 778 | 0 |

- T778 Parts A–C carry the least of rows 4, 5 and 6 through row 7.
  Compare income before 21400 and 23500. Row 8 subtracts the
  higher-income person's claim from the lower-income person's limit.
  In fixtures 05 and 06, the same $12,000.00 in expenses gives $4,225.00
  through rows 10–14 and $7,775.00 through rows 8–9. A higher-income
  filer without a Part C circumstance has a $0.00 deduction. The
  calculator follows the project's floor at row 9. T1A amount E
  includes 21400. T691 Part 1 rows 52–54 carry it through rows 63 and 78
  before the 50% adjustment at row 80.
  [T778, pages 2–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf) · [T1A, Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) · [T691, pages 3–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)
- Schedule 6 uses box 38100 to select the family amounts at rows 21,
  24 and 36. A parent without an eligible spouse uses column 1 and
  leaves row 14 blank. In the couple fixture, row 14 remains $16,386.00
  and line 45300 is $352.25. The full-time student fixture qualifies
  for $2,813.00. In the RC210 fixture, row 49 caps $1,106.41 of
  advances at the $572.60 current benefit. Neither line 45300 nor line
  41500 enters T691.
  [Schedule 6, pages 1–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) · [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

The draft cases cover the T778 caps, income comparison, mixed weeks and
months, OAS and EI repayment thresholds and minimum tax one cent either
side. Schedule 6 cases cover age 18, the full-time study exception, both
disability credits, CWB income boundaries, advance caps and a listed
child who does not qualify for CWB. The oracle-only boundaries covered
58 T778 returns, including seven positive minimum-tax results, and
41 family CWB returns, including one invalid eligible-dependant answer
without a listed child. Two further Part D controls verified that the
known enrolment facts stop the calculation only at the earned-income cap.
The default engine rerun with both switches off used seed 777004 and
matched 5,546,303 shared rows across 16,933 base returns, with zero
discrepancies.

The check uses the entered child care
and dependant facts. The engine calculations, questions and refusal or
checklist wording for these two features could not be checked against
main. T778 Part D, boarding costs and special eligibility circumstances
remain outside the implemented calculations.

## December 24, 2026 · seed 777004 follow-up

Checked engine and rates at `8ceb779c29e87f1eac4f276484d28b9ddb8775ff`.

- **6389, 8129 and 8295.** T1 line 11600 belongs in “Income from other
  sources” in T1A Part 2. It reaches amount A on page 1 and D on page 2.
  Line 21000 belongs in amount E. The oracle omitted both. The received
  amounts are $4,000.00, $1,999.99 and $2,000.01. After restoring them,
  amount L is $0.00 in all three returns. The engine correctly gave
  estimates. Their refunds are $11,671.64, $1,021.08 and $2,662.59.
  [T1A (25), Part 2, pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf)
- **2130.** The original T5 boxes 10, 11 and 12 are $0.07, $0.08
  and $0.01. Halving each box independently puts $0.04, $0.04 and
  $0.01 on the second slip. Box 12 should be $0.00 at $0.04 in box
  11 under either CRA method. For reported whole-cent actual amounts,
  the rounded 15% and 38% gross-ups bound both rounded credit methods.
  The percentage method uses the amount entered in box 11 or 25.
  The split now finds two independently rounded slips that preserve the
  reported totals. The corrected non-eligible triples are $0.01/$0.01/$0.00
  and $0.06/$0.07/$0.01. If no equivalent split is found near the midpoint,
  the checker keeps that dividend group together.
  [T4015 (25), chapter 4, boxes 10–12 and 24–26](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4015/t4015-25e.pdf)
- **2141.** T1 line 12600 is −$7,856.95 and line 15000 is −$958.38.
  CPP retirement benefits also started in the first eligible year, with
  pensionable pay on the return. The note below Schedule 8 Part 2 gives
  a separate basis for the engine's CPP pension-start refusal. The
  checker accepts either reason only when both conditions are established.
  [T1 (25), rows 21–34](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [Schedule 8 (25), Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)

Each seed covered 12,000 random returns, 2,533 directed returns and
1,200 two-return couples. The 364 hand-worked returns matched in each run.
All three commands exited 0. No amount, status, slip invariant or couple
reconciliation differences remained.

| Seed | Shared rows | Seconds |
| --- | ---: | ---: |
| 777004 | 5,546,303 | 97.37 |
| 777005 | 5,566,544 | 81.73 |
| 777006 | 5,563,744 | 62.56 |

## December 24, 2026 · pension splitting and children

Checked engine and rates at `8ceb779c29e87f1eac4f276484d28b9ddb8775ff`
with #125, #126 and #129 on main. The oracle matched **33,707 recorded
values** on all **364 hand-worked returns**, including the seven pension
split returns and seven children returns. Both type checks and **3,796
repository tests** passed. Before #129 merged, the separate check matched
**625 values** on its **seven returns** from `origin/codex/returns-129`
at `4af36df515e38a4a3feb96874dacdcbf3eb67094`. The pre-merge engine
check at `42809bcbbbfd4abe656713b7100afe8ff20bf437` also passed, with
5,593,116 shared rows across 16,889 returns and 1,200 reconciled couples.

### Random and directed coverage

The final run compared **16,933 base returns** and **5,548,247 shared
rows** in **67.07 seconds** with eight 750-return workers. It exited 0
with zero amount, status, slip invariant and couple reconciliation
differences.

The random sample used seed `777003`, with 12,000 returns, ages 17–90
and at least three parts per return. Exactly 6,000 had a partner. The 3,000
married returns gave 2,580 estimates and the 3,000 common-law returns
gave 2,563. Single, divorced, separated and widowed each had 1,500
returns, with 1,347, 1,340, 1,353 and 1,304 estimates respectively.

| Pension split role | Random | Estimates | Unsupported |
| --- | ---: | ---: | ---: |
| Transferring | 2,500 | 2,177 | 323 |
| Receiving | 2,500 | 2,102 | 398 |
| All random returns | 12,000 | 10,487 | 1,513 |

| Part entered | Random returns | With transferring split | With receiving split |
| --- | ---: | ---: | ---: |
| Moving | 7,233 | 1,534 | 1,484 |
| EI | 7,711 | 1,621 | 1,588 |
| T5007 | 7,569 | 1,545 | 1,591 |
| Tips | 7,663 | 1,611 | 1,612 |
| Capital gains | 7,187 | 1,461 | 1,501 |
| Student T4A | 7,095 | 1,421 | 1,488 |
| Employment expenses | 7,157 | 1,481 | 1,512 |
| RRSP withdrawals and retiring allowances | 7,169 | 1,487 | 1,533 |
| Rental | 7,168 | 1,491 | 1,497 |
| OAS | 3,827 | 777 | 828 |
| Self-employment | 7,687 | 1,584 | 1,598 |
| Private pensions | 8,586 | 2,500 | 1,615 |
| GST370 | 7,087 | 1,465 | 1,497 |
| Partner | 6,000 | 2,500 | 2,500 |
| Couple CWB entry | 3,529 | 1,451 | 1,528 |
| Partner transfer entry | 4,500 | 2,500 | 1,250 |
| Children | 4,000 | 875 | 750 |

The 2,533 directed cases included 136 pension split probes, of which 93
gave estimates, 18 were unsupported and 25 were invalid. The checks reached
T1032 row 21 at the limit and a cent either side for 1, 5, 6, 7, 11 and
12 months, and compared rows 31 and 34 around $2,000. They crossed
the OAS threshold on $93,454 and the federal age amount's income limit.
The split was excluded from working income and included in adjusted net
income on Schedule 6.

| Outcome across completed oracle ledgers | Transferring side | Receiving side |
| --- | ---: | ---: |
| Positive federal or SK partner credit transfer | 1,678 | 961 |
| Positive Canada workers benefit | 194 | 343 |
| Positive EI repayment | 471 | 341 |
| Positive OAS repayment | 381 | 287 |
| Minimum-tax comparison within one cent | 12 | 14 |

All **1,200 couples** made up of 2,400 separate estimates reconciled.
T1 21000 matched 11600, both T1032 row 36 amounts and rows 38 and 41
agreed, and combined withholding on 43700 matched the original tax
deducted. Both post-split incomes, the partner amounts on Schedule 6
and the inputs and outputs of the transfer schedules agreed. At least
one return had a positive federal transfer in 640 couples, a positive
Saskatchewan transfer in 714, positive CWB in 62 and OAS repayment in
25. In 240 couples the initial Saskatchewan child claim on 58210
matched the other partner's Schedule SK(S2) 59010.

All 1,062 slip-order checks, 1,062 empty-part checks, 1,063 all-zero part
checks, 1,063 equivalent splits and 433 separate RRIF splits passed.
The zero 30% T4E and zero disposition controls passed. The checker
accepted 5,752 differences between blank and explicit zero rows.

### Schedule 8 and preliminary checker differences

- Replayed cases 1309 and 6391 from the previous seed-777003 generator.
  They had no T4 pay, an election month entered for an employer and
  business results of $0.00 and −$907.05. Part 2 A and E and Part 4
  rows 1, 5 and 8 depend on the missing business months. Those rows stay
  blank. Rows 14–17 are $0.00 for every count from 0 to 12. The old
  oracle prorated on the employer's month. The revised oracle and engine
  agree, including on the separate penny-loss and break-even controls.
  [Schedule 8, Part 1 boxes 50372 and 50374, Part 2 A–E and Part 4 rows 1–17](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)
- In the first broad pass the oracle omitted T1032 row 20 on 3,438
  estimated returns. The form prints **50%**. The engine reports it as
  a count of 50, and the checker now compares that type and value.
  For the $3,999.99 pension and one-month control, row 18 is $333.33
  and row 21 is $166.67. An election of $166.68 is correctly rejected.
  [T1032, rows 18–22](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf)
- Four preliminary status disagreements had correct engine refusals.
  The checker needed the public reason codes for no partner, unconfirmed
  election conditions and two mixed non-pension withholding cases.
  Three preliminary paired discrepancies came from copying the donor's
  tuition used before applying their partner claim. With a partner claim
  applied, those donors' Schedule 11 row 13 was $0.00, so row 17 and
  T1 32300 were $0.00 instead of the $2,000.01 copied by the checker.
  The pair generator now applies the single permitted partner claim and
  works both donors' return lines before copying them to the other side.
  [T1032, pages 1 and 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf) · [Schedule 5, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) · [Schedule 11, rows 11–17](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf)
- The first run after enabling #129 had 1,740 input rejections because
  the checker left out an explicit partner child amount on 1,500 random
  and 240 paired returns. The form source is the partner's SK428 line
  58210, copied to SK(S2) 59010. A partner who claims none enters $0.00.
  The directed omission control uses two children with $15,408.00 on the
  partner's 58210. The engine correctly asks for that field in both cases.
  [SK428 row 18](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) · [Schedule SK(S2) row 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s2/5008-s2-25e.pdf)

### Refusals and limits

| Pension split probe | Judgment |
| --- | --- |
| Election exceeds the maximum (24) | Correct input rejection. T1032 rows 18–21 prorate the eligible pension, then apply 50%. |
| Reduced recipient pension amount of $2,000.01 (1) | Correct input rejection. Step 4 note 1 only reduces row 33 when the remaining eligible payments are below $4,000.00. After the 50% limit the most the reduced amount can be is $2,000.00. |
| Missing partner or unconfirmed joint conditions (1 each) | Correct T1032 Step 1 refusals. |
| Eligible pension plus non-pension income on a T4A with withholding (2) | Correct scope stop. One cent in box 042 or 105 with $10.00 of eligible pension and $0.01 withheld has no basis for allocating the tax under row 35's two-pension-income formula. The zero-withholding controls received estimates. |
| Minimum tax with a rental loss (14) | Correct under the estimator's rental bound. The smallest payable amount in each role was $0.01 at T691 Part 5 row 11. For the transferor, rows 1 and 4 of Part 5 were $82,772.55 and $82,772.54. For the recipient, they were $82,177.82 and $82,177.81. Lines 21000 and 11600 feed Part 1 row 1 through 26000, and 31400 feeds Part 1 row 98 through 33800. |

The child-specific stops also agreed. The eligible dependant claim with
a partner, an unconfirmed claim, two selected eligible dependants,
required child support and a disputed shared-custody claim were correctly
refused under Schedule 5 pages 2–3 and the project scope. Claiming the
CWB with children and reporting long-term infirmity correctly require
the separate Schedule 6, 30500 or 31800 calculations. The SK claim
exceptions were correctly refused under the 58210 guide. Missing child
transfer entries and claiming three children on 59010 when only two are
listed were correctly rejected. Each case was exercised once.
[Schedule 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) · [Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) · [5008-PC](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html)

The other refusals follow the same source and scope judgments as the
previous review. The engine still stops on the declared rental minimum-tax
bound when exact eligible carrying charges are unknown. The public result
exposes the T691 decision. Its full worksheet, actual signatures,
part-month election eligibility and underlying slips or receipts were
outside the available evidence.

The saved Schedule 5 page 4 and SK428 rows 14–18 explain the child
fixtures and mixed engine checks. The married couple's
$15,408.00 on the donor's SK428 58210 becomes Schedule SK(S2) 59010. With
$24,000.00 taxable income and $19,491.00 on SK(S2) row 8, row 12 is
$4,509.00 and row 13 is $10,899.00. The 44 directed child cases
included nine with positive minimum tax. The smallest excess was $0.01
at T691 Part 5 row 11, where rows 1 and 4 gave $74,397.84 and $74,397.83.
Across the completed oracle ledgers, 885 had positive 30400, 1,426 had
positive 58160, 1,301 had positive 58210 and 241 had positive 59010.
The calculation uses the entered claim choice and conditions. It does not
establish the children's ages from birth dates, validate an actual custody
agreement, or calculate child care, the Saskatchewan active families
benefit or the CWB with children. [Schedule 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf) · [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) · [Schedule SK(S2)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s2/5008-s2-25e.pdf) · [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

## December 24, 2026 · #125 and the sixteen-part couples check

Reviewed engine and rates at `9d80aa652d16eb9b444812fc895320c82517eb1e`
in a detached checkout. The checker branch includes main at `40c7c65`,
including #120 and #122. Both are on by default. All **350 hand-worked
returns** agreed across **32,319** recorded amounts, counts and ratios.
Both type checks and **3,697 repository tests** passed on the reviewed
engine revision.

The final run used seed `20251223`, eight workers and 750-return batches.
In **89.00 seconds**, it checked **12,000 random returns** and **2,351
directed returns**, with **5,059,791 shared rows**. It exited **0** with
zero amount, status or invariant discrepancies. The random sample produced
10,476 estimates and 1,524 unsupported results. The directed returns gave
1,764 estimates, 572 unsupported results and 15 invalid inputs.

The random cases covered all ages 17 to 90 and used at least three parts.
The 6,000 partnered returns split equally between married and common-law,
with 2,539 and 2,541 estimates respectively. Each other status had 1,500
returns. Single had 1,350 estimates, divorced 1,351, separated 1,372 and
widowed 1,323.

| Random part | Returns | Paired with couple CWB | Paired with partner transfers |
| --- | ---: | ---: | ---: |
| Moving | 7,208 | 3,327 | 2,726 |
| EI | 7,720 | 3,583 | 2,951 |
| T5007 | 7,657 | 3,564 | 2,889 |
| Tips | 7,654 | 3,540 | 2,861 |
| Capital gains | 7,258 | 3,319 | 2,708 |
| Student T4A | 7,334 | 3,413 | 2,785 |
| Employment expenses | 7,206 | 3,298 | 2,712 |
| RRSP withdrawals and retiring allowances | 7,184 | 3,268 | 2,678 |
| Rental | 7,268 | 3,326 | 2,718 |
| OAS | 3,900 | 1,972 | 1,474 |
| Self-employment | 7,678 | 3,524 | 2,871 |
| Private pensions | 7,657 | 3,525 | 2,855 |
| GST370 | 7,175 | 3,332 | 2,696 |
| Partner | 6,000 | 5,535 | 4,500 |
| Couple CWB entry | 5,535 | — | 4,158 |
| Partner transfers entry | 4,500 | 4,158 | — |

Across the completed oracle ledgers, 1,333 had positive couple CWB,
2,332 positive federal transfers and 2,340 positive Saskatchewan transfers.
652 had both CWB and a transfer, 462 had both the medical supplement and a
transfer, and 62 partnered cases put the minimum-tax comparison within one
cent. These outcome counts include directed cases.

All 1,062 slip-order checks, 1,061 empty-part checks, 1,062 all-zero part
checks, 1,063 equivalent split checks and 436 dedicated RRIF split checks
passed. The zero 30% T4E and zero disposition controls also passed. The
comparison accepted 5,564 blank-versus-zero row occurrences in 960
transformations. None changed a nonzero worksheet amount.

### #125 results

- A one-cent retiring allowance in either T4 box 66 or 67 with no employee
  pay or CPP now uses Part 4 alone. At $3,500.25 business profit, a full
  year gives $0.25 on row 9, $0.02 and $0.01 on rows 10 and 11, $0.03 on
  row 14 and $0.02 on row 17 and T1 line 22200. With $12,628.83 interest
  and $16,129.00 of partner net income, T1 row 167 and line 48500 now show
  the correct $0.04 owing. The same input at `40c7c65` shows $0.03.
  The one-cent loss and severance use Part 4 row 1 at −$0.01 and row 14
  at $0.00. [Schedule 8, page 1 and Part 4 rows 1–17](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)
- Adding $0.01 of CPP withholding to either severance-only slip keeps the
  Part 3 overpayment calculation. With $3,500.25 of profit, Part 3 row 24
  is $0.01 and Part 5 rows 48–50 apply the overpayment, leaving $0.01 on
  T1 line 42100. At $3,500.00 profit, a cent each of CPP and CPP2 gives
  $0.02 on Part 3a row 29 and T1 line 44800. Positive T4 pay with box 26
  explicitly zero has $0.00 on Part 3 row 1 and still uses Part 5.
  [Schedule 8, Parts 3 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)
- Five 101-case sweeps covered every cent from $3,500.00 to $3,501.00.
  Full-year and six-month returns all gave estimates. Each of the
  missing-election, business-only election-month and disability-pension
  sweeps gave six estimates and 95 appropriate refusals. At $3,500.05,
  Part 4 rows 10 and 11 both round to zero for all 13 possible counts.
  Row 14 is $0.00 and month-dependent rows can stay blank. At $3,500.06,
  row 14 is $0.01 for 11 and 12 months and $0.00 for all smaller counts.
  The three $3,500.05 controls reproduced the old refusals at `40c7c65`
  and now give estimates. The age controls covered 17, 18 and every age
  from 59 to 71. The employer's election-month control used six months.
  [Schedule 8, Part 1, Part 2 A–E and Part 4 rows 8–14](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)
- The $93,454.01 interest-only witness with a zero OAS slip now leaves the
  line 23500 worksheet blank. At `40c7c65`, it displayed five rows
  including a $0.01 excess on row 17. Without EI or OAS benefits the chart
  heading excludes the return. Line 23500 is $0.00 on both revisions.
  [Federal Worksheet line 23500, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)

### Combined couple results

The CWB and incoming pension-credit transfer control gives $2,813.00 on
Schedule 6 row 28 and $500.00 on row 13 of each transfer schedule. When both
people qualify for the DTC, row 40 gives this filer's $843.00 supplement,
T1 line 45300 is $3,656.00 and line 41500 is $80.00. The medical
supplement and transfer control gives $1,504.00 on T1 line 45200 and
$500.00 each on 32600 and SK428 line 58640. The updated Schedule 6 column
2 reports codes 38108 and 38110. Rows 7 and 10 are blank at zero partner
net income, following the ledger's treatment of a possible loss.
[Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) · [Schedule 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s2/5000-s2-25e.pdf) · [Schedule SK(S2)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s2/5008-s2-25e.pdf) · [Federal Worksheet line 45200](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)

### Refusals and preliminary checker differences

| Refusal or input rejection | Judgment |
| --- | --- |
| Missing business CPP election (95), separate business election month (95), CPP disability (96), pension start (317) | Correct on the reviewed inputs. Schedule 8 Part 2 A or E can change CPP. The low-profit controls give estimates when row 14 is certain. |
| RC210 claimant conflict (59), RC210 reporter choice (1), basic claimant without personal working income (8) | Correct. Schedule 6 page 1 requires the basic claimant to have working income. Rows 44–46 require both box 10 amounts to have one reporter. The control with an eligible partner who works and claims basic has $0.00 on row 46 and $0.40 on T1 41500 from the filer’s box 11. |
| Partner tuition room (1) | Correct. At $53,463.00 taxable income, Schedule 11 row 11 is $53,463.00. Row 12 is $18,129.00 from basic and pension amounts, making row 13 $35,334.00. An entry of $35,334.01 on 32300 exceeds that room. |
| Partner social assistance (240), partner medical adjustments (1), other partner scope stops and missing or unexpected partner entries | Correct for the supplied facts and scope. The partner rules in the previous review apply, including T5007 box 11 and Federal Worksheet line 45200 column 2 rows 2 and 4. |
| Workplace expense or CPP allocation (614), negative new-work income (10), rental or business carryover (34) | Correct with the information supplied. T1-M rows 28–30 and T1A Part 2 need the applicable amount or carryover calculation. |
| Minimum tax owed (68), rental minimum-tax upper bound (167), several 30% T4Es (119), high-income supplements (122) | Correct within the documented estimator scope. The existing rental bound can stop even when the proved exact carrying charges give zero AMT. The previous review records the T4E and supplement limits. |
| Other slip, expense, study, pension, eligibility and amount checks | The same source and scope judgments as the earlier reviews apply. The other 12 invalid results checked workplace entries, business and rental personal use, GST370, HBP and LLP withdrawal limits, and scholarship allocations. |

The first full pass had eight status disagreements from the checker.
Five had valid RC210 claimant conflicts before an independent moving or
supplement stop. The oracle now checks that conflict before calculation.
In the smallest RC210 control, a one-cent box 10 amount with zero working
income for the assumed basic claimant needs the page 1 eligibility check
before allocating rows 44–46. The other three disagreements were the
checker converting rounded bracket tax below $57,375 for Schedule 11
row 11. At $53,462.99 taxable income, row 11 is $53,462.99 and the
$18,129.00 of earlier credits leave $35,333.99 at row 13. The entered
$35,333.98 is valid. The engine correctly accepted those controls and
rejected the one-cent excess described above.
[Schedule 6, pages 1 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) · [Schedule 11, rows 11–17](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf)

The public result exposes the T691 decision without the complete worksheet.
The checker uses the entered eligibility and allocation facts. It does not
verify underlying receipts, actual donor tuition available at Schedule 11
row 23, or every input shape and source sentence.

## December 24, 2026 · couples after #113

Reviewed engine and rates at `3167d0d125c8d12711024fd5d21af3ed4dcbf996`.
The oracle matched all **30,787 recorded values** in **336 hand-worked
returns** on main. The separate fixture-only checks matched **821 values**
on seven #120 returns at `361c75c652997aadfc7dc7ea9d5f5c9ba3ed7fb5` and
**713 values** on seven #122 returns at `40fcf194b934bfff6968e4ee4fc1f1190e032a8e`.
The two follow-up switches were off for the engine comparison. The partner
calculation code and the two builder branches were outside the review.
Both type checks and all **3,509 repository tests** passed.

The expanded run used eight 750-return workers with seed `20251223`.
It compared **13,767 base returns** and **4,794,218 shared rows** in
**60.14 seconds**. There were **zero status disagreements**. The tool
exited **1** for four base cases with Schedule 8 differences and 228
all-zero OAS display changes. Two of the four base cases had a one-cent
deduction difference, and one also had a one-cent balance difference.

| Random year-end status | Returns | Estimates | Unsupported |
| --- | ---: | ---: | ---: |
| Married | 3,000 | 2,547 | 453 |
| Common-law | 3,000 | 2,504 | 496 |
| Single | 1,500 | 1,347 | 153 |
| Divorced | 1,500 | 1,319 | 181 |
| Separated | 1,500 | 1,368 | 132 |
| Widowed | 1,500 | 1,356 | 144 |
| **Total** | **12,000** | **10,441** | **1,559** |

The remaining 1,767 returns gave 1,470 estimates, 283 unsupported results
and 14 invalid inputs. All random returns used at least three parts.

| Part | Random returns | With partner |
| --- | ---: | ---: |
| Moving | 7,221 | 3,606 |
| EI | 7,744 | 3,868 |
| T5007 | 7,612 | 3,798 |
| Tips | 7,618 | 3,769 |
| Capital gains | 7,102 | 3,583 |
| Student T4A | 7,103 | 3,621 |
| Employment expenses | 7,151 | 3,593 |
| RRSP withdrawals and retiring allowances | 7,211 | 3,591 |
| Rental | 7,171 | 3,599 |
| OAS | 3,912 | 1,971 |
| Self-employment | 7,613 | 3,821 |
| Private pensions | 7,610 | 3,806 |
| GST370 | 7,153 | 3,586 |
| Partner | 6,000 | — |

The completed oracle ledgers had 2,280 positive federal partner amounts,
274 with a reduced basic personal amount. Saskatchewan had 3,462 positive
partner amounts, 1,107 at its cap and 1,182 after the federal partner amount
was zero. The separate controls crossed the filer's basic personal amount
and the Saskatchewan $1,949 and $21,440 endpoints one cent either side.
There were 861 cases with both the federal age and partner amounts, 4,531
with a federal medical expense credit and a partner, and 911 with a partner
and a positive medical supplement. Directed cases crossed $4,390 earned and
the family income limits at $33,294 and $63,374. The directed partner
minimum-tax sweeps put T691 Part 5 row 1 one cent below regular tax 14
times, at equality 13 times and one cent above 15 times.

### Differences and smallest examples

- **Severance-only T4 selects the wrong part of Schedule 8.** Four cases had
  a T4 with a retiring allowance and zero employment income. Page 1 directs
  these to Part 4. BrightTax uses the T4's presence to start Part 3 and for a
  positive business profit proceeds to Part 5. In the one-cent profit and
  loss controls, both with one cent of T4 box 66, Part 4 row 1 belongs at
  $0.01 or −$0.01 respectively. Part 4 row 14 is $0.00 in both. The
  engine's Part 5 or Part 3 display leaves the balance unchanged there.
  [Schedule 8, pages 1 and 6–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)
- **The wrong part can change the deduction.** At $3,500.25 of profit, with
  a full CPP year and one cent of T4 box 66, Part 4 row 9 is $0.25.
  Rows 10 and 11 are $0.02 and $0.01. Row 14 gives $0.03 payable. Row 15
  is $0.01 and row 17 gives **$0.02 on T1 22200**. Part 5 rounds half of
  the $0.01 first additional amount to $0.01 at row 71 and carries one
  cent into each of rows 81 and 83. With $12,628.83 of interest and
  $16,129.00 of partner net income, the correct T1 26000 is $16,129.07 and
  row 76 is $2,338.72. The engine's $0.03 deduction gives $16,129.06 and
  $2,338.71. After credits, the correct row 167 and 48500 are **$0.04
  owing**. BrightTax shows **$0.03 owing**. A widowed random filer with
  $3,500.56 of business profit hit the same error. Part 4 row 17 gave
  $0.04, the engine showed $0.05, and the resulting cent flowed through
  T1 23300, 23400, 23600, 26000 and the net-income and taxable-income
  worksheet bases. Their settlement was unchanged. [Schedule 8, Part 4
  rows 9–17 and Part 5 rows 70–88](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)
- **Adding an all-zero OAS slip still changes the repayment worksheet.**
  Of 228 display differences, 85 had no EI benefits, so the worksheet
  should have stayed blank. The smallest example uses $93,454.01 of
  interest. The worksheet spuriously shows $93,454.01 on rows 6, 11 and
  15, $93,454.00 on row 16 and $0.01 on row 17. Repayment is $0.00.
  The other 143 cases had EI benefits and used a different display path
  to the same repayment. The checker accepted 7,883 blank-versus-zero
  row occurrences. All 1,063 order checks, 1,062 empty checks, 1,064
  equivalent splits and 446 dedicated RRIF splits passed.
  [Federal Worksheet line 23500](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)

### Refusal judgments

| Refusal or invalid input | Judgment |
| --- | --- |
| Partner social assistance (228) | Appropriate scope stop. T5007 box 11 and T1 14500 need both incomes before adjustments to identify the claimant. The control with $0.01 paid before the couple lived together correctly reports $0.01 on 14500. |
| Partner CWB (179) and incoming transfers requested (1) | Correct for current main. Schedule 6 column 2 and Schedules 2 and SK(S2) need inputs from both people. The controls leave ordinary partner credits available when neither calculation is requested. |
| Partner medical adjustments (1) | Correct where 45200 could be payable. Worksheet column 2 needs the partner's UCCB or RDSP amounts at rows 2 and 4. The same flag with no qualifying expenses correctly permits an estimate. |
| Marital change, unconfirmed support, living apart, partner infirmity, nonresidence, deductible support and bankruptcy (1 each) | Correct for the supplied facts. Schedule 5 requires support, the applicable time period and the correct net income. The infirmity claim also needs the separate caregiver determination. |
| Pension splitting, partner plan contributions, spousal plan income, joint investments and duplicate receipts (1 each) | Correct scope stops for T1032, Schedule 7, T2205, attribution and claims already reported by the other partner. A joint-interest share with a known amount fits the existing interest entry. |
| Missing partner or supplied with a yearly status that excludes one (1 each) | Correct input rejection. |
| CPP pension start (329), disability (2), missing election (1), separate CPP month (4) | Matches scope. The previous review gives the exact small-profit exceptions where Part 4 row 14 is already $0.00. |
| Moving allocation (605), negative moving income (9), business or rental loss carryover (36) | Correct under T1-M rows 28–30 and T1A Part 2 given the inputs. |
| Minimum tax (60), rental AMT upper bound (159), EI with several 30% slips (66), high-income supplements (116) | Correct within the declared scope. The prior review records the cases where a known answer is still calculable, including the no-carrying-charge AMT witness, withholding-only T4E, and the extra line 25000 chart. |
| Remaining slip, business, pension, expense and eligibility controls | Correct under the same CRA forms and project limits documented in the thirteen-part review. The 12 other invalid outcomes were the directed field checks on new-work expense, tips and pay, business-home and rental personal use, GST370 expenses, two RRSP withdrawal limits and scholarship allocation. |

Seven random returns met two stop conditions. The engine reported both in
the instances with a different first reason. Each stop was supported by
the corresponding worksheet or scoped input condition.

### Deferred couple calculations

The fixture-only #120 check includes the $16,386 secondary earner cap,
each person as lower earner, both disability credits, an ineligible spouse
and both RC210 slips. A separate witness supplies the fact that the partner
claims basic CWB. With $0.01 on the filer's box 10 and $0.40 on box 11,
Schedule 6 row 46 is $0.00 and 41500 is $0.40. The issue's numeric fields
alone do not identify the other person's actual claim. The checker leaves
ambiguous disability-only advance allocations unresolved.
[Schedule 6, pages 3–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf)

The fixture-only #122 check includes both first-bracket conversions, an
unused carryforward where the full $5,000 current-year tuition transfer
is allowed, a Saskatchewan transfer of zero with a federal amount, and
credits larger than the recipient's payable tax. The oracle also found
partner-transfer cases one cent either side of minimum tax. T1 32600 is
included in 33500 and reaches T691 Part 1 row 98 through 33800. The
Saskatchewan transfer enters SK428 row 42 through 58640.
[Schedule 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s2/5000-s2-25e.pdf) · [Schedule SK(S2)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s2/5008-s2-25e.pdf) · [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf)

Engine outcomes for #120 and #122 remain unverified until their builds merge.
The public result exposes the AMT decision without the complete T691 working.
The comparison also leaves page 1 identity and marital-date text, actual
receipt allocation and joint account ownership outside scope.

## December 24, 2026 · thirteen parts after #104, #107 and #116

Engine and rates checked at `d75868c7c5b461e516161a635d40e0880a38657e`.
The oracle matched **29,989** recorded amounts, counts and ratios across
all **328 hand-worked returns**. The extended arithmetic was written from
the 2025 CRA sources and compared with both the fixtures and the public
calculation entry point before reading the engine calculation code. Both
type checks and all **3,422 repository tests** passed.

The seed `20251223` run used eight workers and 750-return batches. It
compared **13,634 base returns** and **4,944,466 shared values** in **56.90
seconds**. It returned **1** for five Schedule 8 display differences and
238 all-zero worksheet changes. All shared amounts, T1 balances and refusal
statuses agreed with the calculator.

| Cases | Estimates | Unsupported | Invalid |
| --- | ---: | ---: | ---: |
| Random | 10,759 | 1,241 | 0 |
| Directed boundaries | 1,367 | 215 | 9 |
| Refusal probes and controls | 3 | 22 | 3 |
| Known workplace allocations | 5 | 3 | 0 |
| Directed transformation bases | 5 | 1 | 0 |
| Rental carrying-charge bound | 0 | 1 | 0 |
| **Total** | **12,139** | **1,483** | **12** |

### Random counts and pairs

The 12,000 random returns each had at least three parts. Every year-end age
from 17 through 90 appeared, with 50 to 908 returns per age. The pair columns
count co-occurrence in the random inputs, including returns that stopped.

| Part | Returns | With self-employment | With private pensions | With GST370 |
| --- | ---: | ---: | ---: | ---: |
| Moving | 7,149 | 4,947 | 4,833 | 4,903 |
| EI | 7,697 | 5,498 | 5,366 | 4,891 |
| T5007 | 7,587 | 5,416 | 5,305 | 4,848 |
| Tips | 7,514 | 5,373 | 5,267 | 4,843 |
| Capital gains | 7,201 | 4,968 | 4,864 | 4,897 |
| Student T4A | 7,119 | 4,890 | 4,774 | 4,876 |
| Employment expenses | 7,171 | 4,969 | 4,834 | 4,921 |
| RRSP withdrawals and retiring allowances | 7,080 | 4,930 | 4,784 | 4,861 |
| Rental | 7,142 | 4,979 | 4,841 | 4,876 |
| OAS | 3,877 | 2,866 | 2,769 | 2,369 |
| Self-employment | 7,666 | — | 5,340 | 4,939 |
| Private pensions | 7,454 | 5,340 | — | 4,838 |
| GST370 | 7,124 | 4,939 | 4,838 | — |

Among the cases that reached the tax calculations, 6,015 combined a business
profit with T4 pay. There were 2,199 positive Part 5 contributions, 652 Part 5
overpayments and 1,432 returns with both CPP deductions on 22200 and 22215.
For ages 65–70 with business profit and job pay, the counts from zero to twelve
CPP months were 240, 121, 63, 55, 49, 38, 104, 40, 49, 45, 57, 71 and 910.

Business profits occurred with 1,104 positive EI repayments, 755 positive OAS
repayments and 330 returns with both. Across the completed oracle ledgers,
62 were within two cents of $82,125. There were 80 within four cents before EI
and 69 after EI at the $93,454 OAS base. Business profits and losses accompanied
positive CWB in 854 and 311 cases. The random minimum-tax cases landed one
cent below, at equality and one cent above regular federal tax 14, 17 and
17 times, respectively. The directed sweeps with business CPP payable reached
those three points 12, 51 and 33 times.

The pension amount appeared alongside the federal age amount 2,673 times
and alongside the Saskatchewan age amount 1,983 times. The federal and
Saskatchewan pension caps were met 4,232 and 6,117 times. The single-slip
control put $1,000.06 on T1 11500 and 31400, $123.45 on 13900 and $0.23 on
43700. Every amount matched, including the $0.23 refund. There were 4,267
positive GST370 claims with T777 deductions, 6,318 with dues and 3,282 with
a moving deduction. The run also covered all federal and Saskatchewan
brackets, the donation limit and the $1,504 medical supplement maximum.

### Amount and display differences

- Five returns with a **severance-only T4** produced 66 worksheet row
  differences. They used the employment CPP workflow
  even though 10100 and pensionable pay were zero. Three had a profit and
  displayed Part 5 before falling back to Part 3. Two had a business loss
  and displayed Part 3 alone. Schedule 8 page 1 calls for Part 4 when there
  is only self-employment income to consider for CPP. With $0.01 of business
  profit and $0.01 of T4 box 66, Part 4 rows 1, 3 and 4 should each be $0.01,
  row 9 is $0.00 and row 14 is $0.00. The engine prints the $0.01
  earnings in Part 5 rows 1 and 4 instead. With a one-cent business loss
  and the same retiring allowance, Part 4 row 1 should be −$0.01 and row 3
  $0.00. BrightTax leaves Part 4 blank. T1 42100, 22200, 31000 and row 167
  are $0.00 in both examples. None of the five differences changes a
  transfer amount or a balance. [Schedule 8, pages 1 and 6–9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf)
- The all-zero OAS display difference from the previous review appeared 238
  times. The transformation added 1,671 nonzero worksheet entries. In 88
  returns there was no EI benefit income, so the line 23500 worksheet should
  have stayed blank. The smallest example has $93,454.01 of interest and
  an all-zero OAS slip. Rows 6, 11 and 15 display $93,454.01, row 16 displays
  $93,454.00 and row 17 displays $0.01. Repayment is $0.00. The other 150
  had EI benefits and a different worksheet path to the same result. All
  1,086 order checks, 1,085 empty checks, 1,087 equivalent split checks and
  438 dedicated RRIF splits passed. There were 8,063 accepted blank-versus-zero
  row changes, representing a $0.00 contribution in each case.
  [Federal Worksheet line 23500](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- The preliminary comparison found two checker issues. T4044 situation 1
  puts dues-only amounts straight into Part B, so a $0.01 GST-inclusive
  qualifying due belongs on GST370 rows 1 and 3, with $0.00 on row 4 and
  no Chart 1 entry in that workflow. T2204 footnote (1) directs the zero
  on row 1 below $2,000 when there are no self-employment earnings. With
  $100.00 of EI-insurable pay, $1.64 in premiums and positive business
  earnings without a Schedule 13 agreement, row 1 is $100.00, rows 2 and 5
  are $0.00, and row 8 gives the $1.64 on 45000. The oracle now uses the
  correct form paths. [T4044 chapter 11](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html) · [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf)

### Refusal judgments

| Reason | Judgment |
| --- | --- |
| Separate CPP election or revocation month without an employer (4) | Correct scope stop for an unsupported 50372 or 50374 amount. It is avoidable in the three cases with small profits where the CPP is already certain. A one-cent profit with an election effective in March goes on 50372 as month 3. Part 2 A is 2, Part 4 row 1 rounds to $0.00 and rows 9 and 14 are $0.00. |
| Missing CPP disability months or election with $3,500.01 of business profit and no T4 pay (1 each) | Both stops follow the agreed cutoff and are unnecessary for the tax amount. Part 4 rows 9–14 give zero CPP for all 13 month counts at $3,500.01 through $3,500.05. At $3,500.06 the payable is $0.01 for 11 or 12 months and $0.00 for the others. The $3,500.00 controls received estimates with unknown months. |
| CPP pension started (320) or disability with employee pay (1) | Correct scope stops where the note below the Schedule 8 table or condition (b) can change the exemption or months. A zero-pensionable-pay retirement-start control received an estimate. |
| T4A 020 or 048 failure (2 each), unconfirmed business (1), potential business carryover (2) | Correct for a wrong kind or a slip total above T2125 line 8000, an unconfirmed claim, or a loss requiring T1A. $1.01 of applicable fees against $1.00 of sales stopped, and $1.00 was included once. |
| RRIF box 22 at age 65 (1), unknown T4A box 018 plan (12) | Correct scope stops. The guide and RRIF slip disagree on whether a one-cent non-death box 22 goes on 11500 or 13000. The difference can affect 31400. A known T4A plan resolves that box at 65, and the same unknown amount goes to 13000 before 65. |
| Negative T4A pension, negative RRIF withdrawal, pension following a partner's death, negative OAS and CPP death benefit (1 each) | Correct scope stops for a signed or special slip amount that needs a separate reporting rule or issuer review. |
| GST370 refusal (1) or invalid GST claim (4) | Correct. An unconfirmed claim stops. With $1.00 of deductible professional dues and $1.00 of deducted T777 supplies, $2.01 exceeds the deductions. At $2.00 the input is accepted. |
| Several 30% EI slips (106) and federal supplements deduction (143) | Both matched project scope. The withholding-only over-refusal and the additional CRA chart for high-income supplements still apply, as documented in the previous review below. |
| Workplace expense or CPP allocation (345 and 296), negative moving income (6), rental carryover (24) | Correct within the facts available. The moving cases use T1-M rows 28–30. The rental carryover stops follow negative total income or T1A Part 2. |
| Minimum tax (50) and rental minimum-tax bound (143) | Correct for positive T691 Part 5 row 11 using the applicable charges or the agreed rental upper bound. The one-cent rental loss case with no carrying charges still shows why the upper bound can stop a calculable return. |
| T4E, T5007, T4A and T4RSP flags (5) | Correct scope stops for unsupported boxes, an unresolved T5007 reporting decision or unconfirmed T4RSP conditions. |
| Other scope stops (12) | Correct in the cases for rental conditions, moving conditions, distance, purchase costs, tips, T777 conditions, excess T777 reimbursements, capital gains conditions, T4A box 028 business income, tax-deferred transfer of retiring allowances, part-time scholarship disability and the CWB full-time study conflict. |
| Other invalid inputs (8) | Correct for the excess personal business-home amount (T2125 7H–7I), excess new-workplace pay, expenses or tips, excess personal rental cost, scholarship allocation exceeding the slip and the two RRSP withdrawal limits. |

The separate-month and small-profit judgments follow Schedule 8 Part 1 and
Part 4, with cents rounded at the money rows under the project rule. The
source conflict for T4RIF box 22 remains open. [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) · [2025 tax guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html) · [T4RIF instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4rif-statement-income-a-registered-retirement-income-fund-slip-information-individuals.html)

The public estimate exposes the minimum-tax decision without the full T691
ledger. The review covers the available inputs and selected refusal cases.
Individual GST receipts and reimbursement allocations, Schedule 8 amounts
depending on unknown months or a newly started pension, and every possible
invalid or oversized slip combination remain outside this comparison.
The couple calculations for #113 and #120 are pending.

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
| Minimum tax due | 103 | The engine stopped these returns at the time of this review. The independent calculation gave a positive T691 Part 5 row 11. |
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
