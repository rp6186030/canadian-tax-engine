# Independent mixed-return review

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
