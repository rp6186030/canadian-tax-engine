# Canadian pension pages · #264 P1

I compared the printed 2025 slips and the engine on December 26, 2026.
All five slips show (25). None has a report code. Ask once for the type,
even with several slips. Require a separate confirmation that each valid
slip was entered once, including paper and online duplicates. Keep the
latest valid copy of each. Equal amounts may come from separate slips. No identifier
goes into the draft. Box lists and names are in [pensions.ts](pensions.ts).
The screens display the live engine questions, including their exceptions.

## Papers and engine limits

- [T4A(OAS)](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4a-oas-statement-old-security.html).
  Use 18, 20, 21, 22 and 23. Copy the sign. Box 19 is information. The CRA
  directs a resident outside Quebec to include box 23 on line 43700.
  Keep 23 separate from 22. BrightTax stops on negative 18, earlier years,
  a missing amount or more than one valid slip.
- [T4A(P)](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4a-p-statement-canada-pension-plan-benefits.html).
  Copy 20 separately from the breakdown. Check 23 for a full year.
  Child and death benefits need separate reporting decisions. QPP,
  earlier years, missing details and multiple valid slips are outside this
  page. See [CPP limits](../../docs/seniors-2025.md) for work, disability,
  starts and election months.
- [T4A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf),
  pages 1–2. The code index is for finding amounts. The live question
  governs included amounts, exceptions and unknown codes. In particular
  102, 109, 110, 128, 133 and 194 still stop even if included elsewhere.
  A 020 or 048 amount needs business pages. A 135 claim needs medical
  pages. Box 131 supplies line 12500. Use RDSP income and repayments for
  line 23200. Do not claim northern deductions here.
  For 105, only an explicit No selects the basic exemption. The full
  and part-time entries cover all slips together. The award and Last
  checks questions exclude unsupported awards even with a No.
- [T4RIF](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rif/t4rif-fill-25e.pdf),
  pages 1–2. Enter 16 as printed. It includes 24. Leave out direct transfers in 35 and
  annuity purchases in 37. A positive
  22 at age 65 or older still stops because the guide and slip disagree.
  See [the conflicting instructions](../../docs/pensions-2025.md).
  Bracketed deductions, death, deregistration and other transfers need review.
- [T4RSP](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rsp/t4rsp-fill-25e.pdf),
  page 2. Leave out direct transfers after a relationship ended in 35
  and advanced life deferred annuity purchases in 37. Do not deduct 37.
  The stops include a deduction in 28, refunds, other transfers, death
  and tax-paid amounts. Ask the withdrawal conditions for the actual
  amounts in 16, 22, 25 and 27. See [RRSP income](../../docs/rrsp-income-2025.md).
- [T4RSP box 28](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rsp/t4rsp-fill-25e.pdf#page=2)
  and [T4RIF box 22](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4rif/t4rif-fill-25e.pdf#page=2),
  page 2 of each, checked December 26, 2026. An eligible recipient reports
  the RDSP rollover on 13000 and the amount transferred on 23200. For
  positive amounts, identify each slip beside the live RDSP question.
  A blank needs an answer. Yes or Unsure stops. No keeps the ordinary
  income route, subject to all the other checks.
- A former partner can have contributed to a marked plan. Read the
  printed indicators without collecting a SIN. For a spousal T4RSP box 22
  or T4RIF box 24 withdrawal, the app explains its limit in these words.
  “BrightTax cannot estimate this withdrawal from a spousal plan with a current spouse or common-law partner. Check Form T2205 if your current partner contributed to your plans in 2023, 2024 or 2025.”
  A transfer of unused pension credits can go through the
  partner pages. A split on T1032 or a spouse-death payment still stops.
  These are limits of the estimate. The app adds no tax calculation.

## What can change an answer

The shared [answer table](dependencies.ts) and [scope rows](scope-dependencies.ts) use these facts. A trigger
only puts a question on the screen. Reopen an answer when the facts in
its row change, including when an edit removes a trigger. In every row
include the actual subject and question text. A list change includes
selection, removal, addition and replacement of a copy. Moving a surviving
slip up after deletion preserves its own entries. Never erase typed money
because an answer became hidden. Leave inactive amounts out of the estimate.

| Answer or tick | Facts to check again |
| --- | --- |
| Your slips confirmation | Topics chosen, labels, explanations, exceptions and full list. Adding the automatic award or CPP follow-up does not add a new slip. |
| Each slip reviewed | That copy’s money boxes including blanks and printed zeros, plan and other-box answers, withdrawal answer, labels and the two numbered groups. A change on another copy alone does not affect it. |
| Amended or cancelled | Which slips of that type are in the list, and whether any are marked amended or cancelled. |
| Each valid slip once | The list, any duplicate paper or electronic copy, cancellations and which amendment is current. A correction to tax withheld alone changes neither copy answer. |
| One valid OAS or CPP slip | Which OAS or CPP copies are valid and how many remain. |
| T4A 018 plan | This copy’s 018 and whether all, some or none came from the specified plans. Birth year changes the instruction about uncertainty. |
| T4A other boxes | Presence and kind of extra codes, included amounts, whether 030 was already reported on 9605 and the decision to deduct 032. A box 135 claim affects Medical expenses alone. |
| T4RIF or T4RSP spousal | Same copy and contributor, RRIF 26 or presence of 32, RRSP 24 or presence of 36, current partner status and whose plan supplied the money. |
| T4RSP other amounts | That copy, boxes 18, 20, 34, 40 and whether 28 is in brackets. |
| T4RSP withdrawal conditions | That slip's 16, 22, 25 and 27, death payment, unused contribution refund, HBP and LLP eligibility and participation. Recheck every LLP copy if any box 25 or participating slip changes. |
| Pension because a partner died | Who died, relationship and why the payment was made. Check the source of T4A 016, 018, 024, RRIF 16, 22, 24 and RRSP 16, and death indicators on T4RSP 18, 34, 40 and T4RIF 18, 30, 36. CPP survivor benefits and changes to withholding do not count. Ask once on the last applicable slip page, after entering all these amounts. |
| CPP all year | T4A(P) retirement benefit 14 and period in 23, including start or recovery. |
| CPP status and month | Work subject to CPP (T4 14, 26, 16, 16A and exemption 28), eligible months, birth year/month, retirement and disability (T4A(P) 14, 16), full year, earlier election, change of employer after a self-employment election, any Schedule 8 election or revocation and whether and when CPT30 was given to the employer. A status change reopens the month. |
| Award choice | All T4A 105 awards, program and enrolment, disability or impairment status. |
| Award conditions | Same facts, award choice and full-time exempt, part-time awards and part-time costs. Include tuition, qualifying months, prior use of costs and the support period. |

### Checks on the slip and in Last checks

The reviewed topic list stays in force. The two work-and-CPP questions
expressly require work. With no work on the confirmed list, a T4A(P) alone
cannot satisfy either condition. A 75-year-old with OAS, CPP, an employer
pension and RRIF answers the first two checks on the slips. The next two
are in Last checks. A manually selected CPP election with no work needs a
correction in Your slips. The engine's `needsCppElection` decides whether to show
the election page. A blank T4 box 26 differs from printed zero. Check
every T4 including deductions in boxes 16 and 16A. See the
[engine review](../../docs/seniors-2025.md). Other workers who select it still get the missing-details
question.

| Engine id | Facts that can change the answer |
| --- | --- |
| oldAgeSecurity | Missing slip or unentered OAS, supplement, repayment or withholding, including a missing 23, or an earlier-year payment. |
| cppBenefits | Missing slip or unentered CPP, repayment or withholding, QPP, child or death benefit (17, 18) or earlier-year payment. |
| pensionIncome | Missing slip or income, unentered tax, negative amount, plan type, IRA conversion, payment transfer and destination, death and relationship, past-service deduction. A correction from one positive reported withholding to another leaves this answer alone. |
| rrifExceptions | RRIF copies, 18, 20, bracketed 22, 30 and 36. Leave out 35 and 37. |
| cppPensionStarted | Employment or self-employment, T4 14 and 26, retirement pension 14, start or full-year status including a January start. |
| cppDisabilityPension | Same work facts, CPP disability 16 or a QPP disability month. |
| cpt30ElectionOrRevocation | Work, eligible months, birth month/year, T4 CPP exemption, CPP retirement, status and month entered, an earlier election and missing Schedule 8 changes. |
| cpt20Election | Additional CPP election for the work in question. A CPT30 month alone cannot change it. |
| rrspWithdrawals | Whether any RRSP income or T4RSP was left out. A separately entered repayment shortfall is excluded. |
| rrspContributionsBeforeWithdrawal | Contributions in each RRSP period and whose plan, 25, 27, withdrawal dates including early 2026 and value remaining. |
| hbpOrLlpActivity | RRSP copies, 25 and 27, missing withdrawals, cancellation, end or takeover of participation. |
| spousalPlanIncome | Both plan lists and markings, RRSP 22 and 26, RRIF 16 and 24, current/former partner, residency, separation, direct transfers, contributions and T2205 or T746 facts. |
| scholarships | Every 105, omitted awards, nature of award, schooling, disability, impairment and enrolment. |
| rdspIncome | Missing T4A, year and beneficiary of 131, death and who the slip names, deregistration or voluntary closure. Check the source and destination of T4RSP 28 and T4RIF 22, who died and any rollover from a parent’s or grandparent’s RRSP, RRIF or pension into the beneficiary’s RDSP. |
| selfEmployment | T4A 028 if it represents work for oneself, 020, 048 and unreported business activity. The last two boxes already block this batch. |
| otherIncome | Unreported income or missing copies. In particular check T4A 028, 040 and death benefits. Income already in 028 is excluded. |
| indianActExemptIncome | Exempt income, including T4A codes 144, 146, 148 and 195. A change in ordinary taxable income alone cannot change that fact. |
| pensionContributionsNotInBox20 | T4 box 20, T4A 032 and the decision to deduct other pension contributions. |
| rrspTransfer | Transfers of a pension or other income into a registered plan, T4 66 or 67, T4A 016, 018 or 024, RRIF payments, RRSP withdrawal and contribution entries. |
| partnerPlanContributions | Whose contributions were included, dates, either partner’s age and status, refunds and Schedule 7 amounts. A spousal slip alone does not establish a contribution. |

## Long questions for a future engine review

Keep the live text in full. These shorter openings could introduce the
same complete lists of exceptions and examples.

- T4A other boxes — “Is there another amount on this T4A? Check the exceptions below. If unsure, answer Yes.”
- Spousal — “Did someone contribute to this plan for you? Check the spousal boxes below, even if you no longer have a partner.”
- CPP — “Did you get a CPP retirement pension all year? Check box 23. Then choose what happened with your CPP contributions at work.”
- RRSP and award conditions — “Are all the points that apply to you true? If unsure, answer No.”
- Private pension income — “Check your private pensions, lump sums, RRIFs and annuities. Does any point below apply? If unsure, answer Yes.”
- Spousal plan income — “Check both people’s withdrawals, even without a slip. Does any point below apply? If unsure, answer Yes.”

## Foreign pensions · #264 P2

The [2025 pension guide](../../docs/foreign-pension-2025.md) records the
CRA links, forms, dates, tax limits and open questions. I used the live
question reader and the pension, tax and investment helpers from the
engine on December 26, 2026. No additional tax lookup or rate is needed
in the app. Enter each payment group once, in Canadian dollars. Leave
a blank tax-paid amount distinct from a printed zero. The pension
confirmation covers the blank. An empty exemption or credit amount is
incomplete. Only an explicit Unsure passes an unknown amount for a live
question. The engine explains why it cannot give a number.

The page uses the active T3 and T5 entries and readable pension rows.
An incomplete earlier pension keeps its place. It cannot take another
pension’s questions. The last investment page still owns any treaty
question it already asked. New same-country T3 or T5 questions appear on
the pension page. A pension alone adds no investment checklist. A change
that hides a typed exemption or eligible tax, including a typed zero, shows
the earlier entry. The person can restore the question or clear the amount.
The estimate waits for that decision.

### Answer dependencies for the shared table

These are the facts behind each answer. A question appearing or disappearing
is a separate matter. Keep other pensions independent, except for the
country and U.S. history checks below. The shared answer table covers these rows.

| Answer or tick | Facts to check again |
| --- | --- |
| Country, kind, gross and tax paid | Each amount belongs only to its own pension and year. Keep what the person typed across edits. Confirm the payer, pension kind, currency and payment dates again when replacing a pension. |
| Regular pension statement | The payer, pension kind and payments included in the gross, including survivor payments, transfers and U.S. plan type. |
| Tax paid statement | The payments in the gross and the tax-paid box, including a change between blank and zero. |
| Transfer and excluded U.S. plan statements | This pension’s country, type, payment and destination. |
| U.S. Social Security history | All U.S. Social Security entries, the payer and kind, Canadian residence and survivor history. One confirmed rule must apply across the entries. |
| Tax-free in Canada | Country, pension kind, gross and treaty. Preserve the typed number when unavailable and require the person to resolve it. |
| Paying-country exemption | Payer, kind, gross and Canadian exemption, treaty and tax paid. Also review changes to the set of taxed sources for this country. |
| Tax that counts | Same pension and taxable part, gross, tax paid, source exemption, final assessment, refund or refundable tax and treaty ceiling. A typed amount can never substitute for the tax confirmation. |
| Tax statements | Payer, kind, gross, tax paid, U.S. history or Canadian exemption, source exemption and eligible tax. Recheck government level, treaty limits, payment groups, deductions and sales in the country as the live statements require. |
| T3 or T5 treaty answer | Slip owner, source country, income and tax (T3 25, foreign gains and 34, T5 15 and 16), and the old and new country when a source moves. Ownership changes reopen only that slip. Pending confirmations hide questions without erasing answers. Retire them when the country loses its last eligible tax. A refunded pension with no eligible tax cannot bring in a new country. |
| Investment confirmations | Keep them on the investment page. Recheck affected country, ownership, income, gains, tax, deductions and exemption facts. Do not clear an unrelated pension because a T5 changed. |
| pensionIncome and foreignIncomeTax | The full set of foreign payments, including missed payments, transfers, U.S. plans, other income, foreign tax, treaty amounts and deductions. Also recheck the domestic pension facts above. |
| foreignPropertyReporting | Ownership and cost of specified property, including a foreign account. Receiving a pension by itself does not determine that answer. Ask it directly. |

For future wording review, the tax help could open with “Use your final
foreign assessment and proof of payment. If withholding was final, use the
pension slip.” The history question could open with “Did you or your late
partner meet either rule below?” Keep the complete rules and example below
each. The app displays the full live wording.

Compare the parsed entry on leaving the field or continuing. Restoring the
same value preserves every answer, tick and completed page. While typing,
the estimate is unavailable. A saved draft retains both the initial entry
and the edit so that reopening it performs the same comparison.

## Family and pension review · December 26, 2026

- Keep the partner’s line 23600, the transfer worksheet and both sets of
  age and pension credits separate from this person’s OAS, CPP and work
  pensions. Use the partner’s own age and pension amounts on the transfer
  page. The engine applies this person’s age rules and OAS repayment.
  A change to widowed in 2025 stops in About you. CPP survivor benefits
  still belong on T4A(P). A foreign pension is entered for its recipient.
- A settled edit reopens its own confirmations. While the edit or a required
  review is incomplete, keep the family evidence. Once complete, use the
  engine to compare the two taxable incomes and affected claims. Keep the
  existing identity of each child when rows move. Never reuse a deleted key.
- Family and treaty answers share the saved evidence comparison. A treaty
  answer covers one slip’s country, owner and foreign income and tax boxes,
  or one untaxed pension’s country, type, amount and exemptions. Compare
  whether the country has eligible tax. A change of country for a taxed
  source also changes the source count in both countries. Recheck both
  groups even if both remain taxed. Positive withholding alone, including
  U.S. Social Security withholding, cannot keep the last credit alive.
  A pending tick alone cannot take the credit away. After a full refund,
  restoring the tax requires a new answer.
