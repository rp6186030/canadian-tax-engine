# Engine report, tax year 2025

Written by Opus on 2026-12-22 for Raj's approval (issue #12). Updated on 2026-12-23.

This report describes `main` at commit 4daef0f. Anything merged later is not covered here.

## Result

**The engine passes all 244 hand-worked test returns.** They do not all check the same amount of detail:

| Returns | What is compared |
| --- | --- |
| 32 | All recorded amounts and counts, to the cent. A line only one side wrote down must be zero |
| 201 | The lines chosen by the agent that worked the return out, always including the final refund or balance, to the cent. A line left out of the return is not checked |
| 11 | Only that the engine refuses to give a number, because minimum tax is owed. The hand-worked minimum tax rows are not compared |

- **The first 18 returns** cover version 1: 2,593 line values compared, no differences.
- **226 more returns** cover the parts added since then, listed below.

The results are estimates. BrightTax is not certified by the CRA and cannot file a return.

## A mistake found and fixed

An earlier draft of this report said the engine was ready. It was not. A person with extremely large union dues could owe alternative minimum tax, and the engine showed a number without it. In one example the engine gave $14,505.51 of federal tax when the minimum was about $34,008.

Codex found this on 2026-12-22 while checking another part. For the situations it supports, the engine now checks on Form T691 whether minimum tax is owed (#50). If it is, the engine says so and shows no number. It does not complete the whole form. In 2,048 random cases, every return that did not owe minimum tax kept the same answer.

The first 18 returns did not catch it because none had dues that large. Similar gaps are possible in cases nobody has thought of yet, so each new part gets its own returns and its own independent check.

## Mistakes the reviews caught

These were fixed before the part was merged:
- **Canada workers benefit, disability:** in a test, two answers that contradict each other gave $843 too much. Contradicting answers now get no number.
- **Canada workers benefit, students:** in a test, a full-time student could be shown up to $2,476 they may not qualify for. The question asks about more than 13 weeks of full-time study, but the tuition slip counts months. So someone who confirms they qualify but enters 4 to 7 full-time months now gets a reminder, and someone with 8 or more months gets no number. This is a project safeguard, not a CRA rule. It also stops the rare person whose short courses total 13 weeks or less.
- **RRSP contributions before a withdrawal:** nothing asked about money put into an RRSP less than 90 days before a home buyer or lifelong learning withdrawal. In a test this showed a $915.54 refund instead of $558.06 owing. There is now a question.
- **Investment expenses:** the question let someone claim interest on borrowed money they had taken back out and spent on themselves.
- **Returns without a T4:** some claims stopped the program instead of giving an answer.
- **Medical expenses:** the explanation blamed income for a zero that came from rounding.

## The first 18 returns

Codex worked these out from the CRA forms without opening the engine. Gemini reworked returns 05, 07, 12, 14, 16 and 18 from the entries alone, without seeing Codex's answers. All 922 amounts they both wrote down agree. As the reviewer, Gemini then recalculated the other 12 returns with its own script. All 1,711 amounts agree, so every amount has been worked out by two agents.

| Return | What it tests | Answer | Engine |
| --- | --- | --- | --- |
| 01 | Low income, no tax | Refund $250.00 | Same |
| 02 | Low income and cent rounding | Owing $2,384.57 | Same |
| 03 | Exactly on a federal bracket edge | Refund $87.46 | Same |
| 04 | Middle income | Owing $7,004.09 | Same |
| 05 | Reduced basic personal amount | Owing $16,110.28 | Same |
| 06 | Top federal bracket | Owing $17,221.21 | Same |
| 07 | Two jobs, too much CPP and EI deducted | Refund $652.35 | Same |
| 08 | Too little CPP deducted | Refund $803.36 | Same |
| 09 | Too little second CPP deducted | Owing $1,287.57 | Same |
| 10 | EI earnings under $2,000 | Refund $32.80 | Same |
| 11 | EI overpaid by exactly $1.00 | Zero | Same |
| 12 | RRSP held back by the deduction limit | Refund $1,375.47 | Same |
| 13 | RRSP, pension plan and union dues | Refund $1,891.44 | Same |
| 14 | Only part of the RRSP deducted | Refund $1,351.63 | Same |
| 15 | Deductions above income | Refund $30.00 | Same |
| 16 | Turned 18 in June | Refund $137.83 | Same |
| 17 | Extra CPP moved to second CPP | Owing $1,265.82 | Same |
| 18 | Extra second CPP moved to first CPP | Owing $1,224.56 | Same |

Some lines appear in only one of the two, because one side wrote a zero and the other left the line out. All of them are zero, except one ratio in return 05 (5000-D1, line 30000 worksheet, row 7). The engine uses that ratio inside row 9, which matches.

## The 226 added returns

These were worked out from the CRA forms by an agent that did not build the part. Unlike the first 18, no second agent has reworked them. Instead, the reviewer of each part checked the calculation with its own separate cases.

| Part | Returns | Result |
| --- | --- | --- |
| Political contribution credits, federal and Saskatchewan (#43) | 18 | All match |
| Interest income (#44) | 6 | All match |
| Minimum tax check (#50) | 12 | 5 match, 7 correctly refused |
| Volunteer amounts, educator supplies and instalments (#45) | 13 | All match |
| Home buyers, home accessibility and adoption (#46) | 14 | All match |
| Donations (#47) | 17 | All match |
| Tuition, training credit and student loan interest (#48) | 15 | All match |
| Saskatchewan renovation and fertility (#49) | 19 | All match |
| Canadian dividends (#55) | 28 | 25 match, 3 correctly refused |
| Disability amount (#57) | 6 | 5 match, 1 correctly refused |
| Canada workers benefit (#65) | 14 | All match |
| Multigenerational home renovation (#66) | 10 | All match |
| Returns without a T4 (#67) | 8 | All match |
| Medical expenses (#72) | 10 | All match |
| Home Buyers' Plan and Lifelong Learning Plan repayments (#78) | 8 | All match |
| First home savings account (#79) | 8 | All match |
| Union and professional dues not on a T4 (#80) | 6 | All match |
| Investment expenses (#84) | 6 | All match |
| Several of the earlier parts together | 8 | All match |

T4 health plan premiums (#75) have no returns of their own, because they change no amount. They only add a reminder.

"Correctly refused" means minimum tax is owed, so the engine gives no number.

`tests/returns/engine.test.ts` reruns these 244 checks each time the tests run. The reviewers' own separate calculations are not rerun. The run for this report used `main` at commit 4daef0f, where all 2,539 tests pass.

## How each part was checked

The agent that wrote a part never approved it.

| Part | Written by | Checked by |
| --- | --- | --- |
| Federal rates (#3) | Gemini | Codex, against its own list made first from the CRA forms |
| Saskatchewan rates (#4) | Gemini | Codex, against its own list made first from the CRA form |
| Entries and scope checks (#5) | Sonnet | Codex |
| CPP and EI (#6) | Opus | Codex |
| Income, deductions and RRSP (#7) | Sonnet | Codex |
| Federal tax (#8) | Codex | Opus, with a separate calculation of 20,000 cases |
| Saskatchewan tax (#9) | Sonnet | Codex |
| Full return and checklist (#10) | Opus | Codex |
| Test returns (#11) | Codex | Gemini |
| Political credits (#43) | Sonnet | Codex, 2,725 cases |
| Interest (#44) | Sonnet | Codex, 2,048 cases |
| Minimum tax check (#50) | Sonnet, with changes by Opus | Codex, 2,048 cases |
| Volunteer, educator and instalments (#45) | Sonnet, with changes by Opus | Codex, 2,012 cases, then 2,400 mixed with the other parts |
| Home buyers, accessibility and adoption (#46) | Gemini | Codex, 2,048 cases |
| Donations (#47) | Codex | Two other Codex workers; the second used 2,412 cases |
| Tuition and student loan interest (#48) | Codex | Another Codex worker, 3,008 cases; Gemini, 3,249 cases |
| Saskatchewan renovation and fertility (#49) | Gemini | Codex, 2,400 cases |
| Canadian dividends (#55) | Codex | Another Codex worker; Gemini, 1,200 cases |
| Disability amount (#57) | Gemini | Codex, 2,400 cases |
| Canada workers benefit (#65) | Codex | Another Codex worker, 3,276 cases; Gemini, 2,283 cases |
| Multigenerational renovation (#66) | Codex | Another Codex worker, 2,400 cases; Gemini |
| Returns without a T4 (#67) | Codex | Two other Codex workers, 1,250 and 1,100 cases |
| Medical expenses (#72) | Codex | Two other Codex workers, 2,244 and 1,200 cases; Gemini, 1,623 cases |
| T4 health plan premiums (#75) | Codex | Two other Codex workers, 1,200 and 1,500 cases |
| Home Buyers' Plan and Lifelong Learning Plan repayments (#78) | Codex | Another Codex worker, 1,500 cases |
| First home savings account (#79) | Codex | Another Codex worker, 1,200 cases |
| Dues not on a T4 (#80) | Codex | Another Codex worker, 1,500 cases |
| #78, #79 and #80 together | Codex | A Codex worker that built none of them, 1,500 cases |
| Investment expenses (#84) | Codex | Another Codex worker, 1,200 cases |

The last four parts were checked by Codex only. Gemini's review of #79 failed because of connection problems, and it had not posted a verdict on #78 when this was written.

Where Codex both built and checked a part, the checker was a separate worker that had not worked on that part.

Reviewers also broke the code on purpose to confirm that the tests notice.

**The random cases are samples, not proof of the whole engine:**
- The 2,048 minimum tax cases had no pay that counts for CPP or EI, and no CPP deducted.
- The 2,048 interest cases used a T4 with zero income.
- The 2,012 volunteer, educator and instalment cases had income up to $50,000 and no CPP, EI or RRSP.
- The 2,400 mixed cases used the maximum CPP and EI. They did not cover every CPP or minimum tax situation.
- The second reviewer of returns without a T4 did not recalculate every row. The first reviewer did.
- No check mixed every part with every other part.

The full reviews are on GitHub, in the issue for each part and in pull requests #52 and #53.

## Choices the CRA forms do not settle

These are project decisions, not CRA rules. If a CRA source is found, it wins.

| Choice | Status |
| --- | --- |
| Percentages round to the nearest cent, half a cent up | Decided by Raj |
| The basic personal amount ratio is kept exact and rounded once | Decided by Raj |
| Someone 70 or older all year has zero CPP months and uses $0.00 | Decided by Raj |
| Someone under 18 all year with CPP deducted gets no number | Decided by Raj |
| Student rules follow CRA Folio S1-F2-C2, the 2025 line pages and Schedule 11, because the 2025 guide P105 was not available | For now |
| Multigenerational renovation costs from 2023 get no number, because CRA sources disagree on whether they count | **Unresolved. Raj can ask the CRA to clarify** |
| A Home Buyers' Plan or Lifelong Learning Plan repayment can be made early. Schedule 7 says to enter 0 when none is required, but both CRA plan pages allow it | For now |
| Someone who turned 18 in December 2025 with CPP deducted gets no number | **Temporary. Raj to confirm** |

Commercial tax software may round some steps differently, so a difference of a cent or two is possible.

## Known limits

**It gives a reason and no number for:**
- anyone 65 or older, not single, with dependants, or not in Saskatchewan all year
- any tax year except 2025
- income other than the types listed below. This includes EI benefits, workers' compensation, social assistance (#56) and other RRSP income
- anyone who owes alternative minimum tax, or has some left over from an earlier year
- employment in Quebec or outside Canada
- first home savings account withdrawals, transfers and contributions above the room
- Home Buyers' Plan and Lifelong Learning Plan withdrawals in 2025, and contributions from January 1 to March 3, 2025 used as a repayment
- investment expenses for policy loans, financing costs or life insurance used as loan collateral
- moving, child care, employment expenses and other deductions not listed below
- tax-exempt pay for emergency volunteer work
- medical expenses for someone else, and transfers such as another person's disability amount
- attendant care and care home costs
- a claim for the Canada workers benefit with 8 or more months of full-time study
- 2025 donations of property, such as shares
- anyone who lived outside Saskatchewan on December 31, 2024

**It covers:**
- **Income:** T4 slips, or no T4 at all; interest and Canadian dividends, on a T5 slip or without one
- **Deductions:** RRSP, first home savings account, pension plan contributions on T4 slips, union and professional dues, and investment expenses
- **Repayments:** Home Buyers' Plan and Lifelong Learning Plan. If someone repays less than the required amount, the unpaid part counts as income on line 12900. The two plans are checked separately
- **Usual credits:** the basic personal amount, CPP, EI, the Canada employment amount, and CPP and EI overpayments
- **Personal credits:** disability amount, medical expenses, tuition, training credit, student loan interest, donations, political contributions, volunteer amounts and educator supplies
- **Home and family:** home buyers, home accessibility, multigenerational renovation and adoption
- **Benefit:** the Canada workers benefit
- **Saskatchewan:** home renovation, fertility, volunteer and political credits
- **Payments:** tax paid by instalments

The disability amount and dividends need the person to be 18 or older at the end of 2025. Eligible buyers can split a home buyers' claim, and some renovation claims can be shared.

Each of these has its own limits. Special cases it cannot handle get a reason and no number.

**Interest is covered only in ordinary cases.** It gives no number for T5 slips on a joint account, foreign interest or currency, accrued annuity income (T5 box 19), amounts already reported in an earlier year, and interest that needs the family transfer, private loan or split income rules. For joint interest without a slip, it asks the person to enter only their own share.

**It leaves out** the GST/HST credit and the Saskatchewan low-income tax credit, which the CRA works out after filing. The checklist says so.

**It may still show a number that leaves something out, with a reminder:**
- **Canada workers benefit:** if the person claims neither part of it, the estimate leaves it out and reminds them to check.
- **Losses:** if deductions are more than income, it warns about a possible loss but does not calculate the loss.

**It relies on the person** to enter slips correctly and answer the questions honestly. It cannot see a slip that was not entered.

**Not tested yet:** real tax returns. All the test people are invented. Raj's own test files come in step 4. The remaining federal and Saskatchewan lines are listed in `docs/federal-coverage-2025.md` and `docs/saskatchewan-coverage-2025.md`.

## What Raj is asked to decide

1. Approve the engine, or say what must change first.
2. Keep giving no number to someone who turned 18 in December 2025 with CPP deducted? Opus recommends yes.

The screen design is already under way (#32). Building the app and connecting it to the engine wait for this approval.
