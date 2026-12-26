# Engine report, tax year 2025

Written by Opus for Raj's approval (issue #12). First written on 2026-12-22, updated on 2026-12-25.

**Approved by Raj on 2026-12-26.** The approval covers the parts in this report.

This report describes `main` at commit 79a4aa5. Anything merged later is not covered here.

## Result

**The engine passes all 533 hand-worked test returns.** They do not all check the same amount of detail:

| Returns | What is compared |
| --- | --- |
| 32 | All recorded amounts and counts, to the cent. A line only one side wrote down must be zero |
| 490 | The lines chosen by the agent that worked the return out, always including the final refund or balance, to the cent. Tax lines left out of the saved answers are not checked. Where the return has benefit answers, all benefit lines are compared. |
| 11 | Only that the engine refuses to give a number, because minimum tax is owed. The hand-worked minimum tax rows are not compared |

**A second calculator agrees.** Codex wrote a separate calculator in Python from the CRA forms (`tools/mixed-check`). It shares no code with the engine. Opus ran it with its own seed (777461) on the latest version of the engine:

| Check | Result |
| --- | --- |
| Python calculator compared with the saved answers for all 533 returns | All 58,493 recorded amounts, counts and ratios matched |
| 12,000 random returns that mix several parts each | The refund or balance, the lines compared and the checked refusal reasons agreed |
| 1,200 couples, with both returns worked together | The checks also agreed on amounts that have to match across the partners' returns, such as the pension split |

Each part since December 24 was added to this calculator after it was merged, and the whole check was run again with new random returns.

Random returns are made up, not real. The section on limits says what this check cannot show.

All 5,173 tests pass. The results are estimates. BrightTax is not certified by the CRA and cannot file a return.

## A mistake found and fixed

An earlier draft of this report said the engine was ready. It was not. A person with extremely large union dues could owe alternative minimum tax, and the engine showed a number without it. In one example the engine gave $14,505.51 of federal tax when the minimum was about $34,008.

Codex found this on 2026-12-22 while checking another part. For the situations it supports, the engine now checks on Form T691 whether minimum tax is owed (#50). If it is, the engine says so and shows no number. It does not complete the whole form. In 2,048 random cases, every return that did not owe minimum tax kept the same answer.

The first 18 returns did not catch it because none had dues that large. Similar gaps are possible in cases nobody has thought of yet, so each new part gets an independent check. Some changes, such as the late T4A checks, use focused tests instead of their own hand-worked returns.

## Mistakes the reviews caught

Reviews and mixed checks found these mistakes. The fixes are included in this report's engine version.
- **Canada workers benefit, disability:** in a test, two answers that contradict each other gave $843 too much. Contradicting answers now get no number.
- **Canada workers benefit, students:** in a test, a full-time student could be shown up to $2,476 they may not qualify for. The question asks about more than 13 weeks of full-time study, but the tuition slip counts months. When someone confirms they meet the conditions and claims the benefit without an eligible child for that claim, 4 to 7 reported full-time months prompt a reminder and 8 or more stop the estimate. This is a project safeguard, not a CRA rule. It also stops the rare person whose short courses total 13 weeks or less.
- **RRSP contributions before a withdrawal:** nothing asked about money put into an RRSP less than 90 days before a home buyer or lifelong learning withdrawal. In a test this showed a $915.54 refund instead of $558.06 owing. There is now a question.
- **Investment expenses:** the question let someone claim interest on borrowed money they had taken back out and spent on themselves.
- **Returns without a T4:** some claims stopped the program instead of giving an answer.
- **Medical expenses:** the explanation blamed income for a zero that came from rounding.
- **Moving expenses with costs from the old job:** the mixed check found that these were subtracted from the new job's pay, which could change the repayment of employment insurance by a cent.
- **Moving expenses and tips:** tips counted as pay from the new job, so some claims were too large and some valid ones were refused.
- **A T4 with only severance, beside a business:** the wrong part of Schedule 8 was used, which could change the balance by one cent.
- **Two parents who are not a couple:** both could truthfully say the same child counted for them. In a test, the second parent saw a workers benefit of $2,813.00 instead of $1,633.00.
- **Child care with shared custody:** a parent was not told to leave out the other parent's costs. In a test this showed a refund of $2,770.98 instead of $1,450.98.
- **Late T4A slips:** a message could lead a farmer to report a fee twice when it was already taxed in an earlier year.
- **AgriStability farms:** some farmers who feed cattle for others, or who rent out land for a crop share, were turned away.
- **Child care of a student couple:** a new reminder led the lower earner to a refusal.
- **Wrong refusals:** several questions turned away ordinary people, such as couples apart only for work or school, parents who receive ordinary child support, and children with a short illness.

Most mistakes in the later parts were in the questions, not the math. A truthful person could read a question the wrong way and enter the wrong thing. Testing the screens with real people can show which questions are still easy to misunderstand.

## The first 18 returns

Codex worked these out from the CRA forms without opening the engine. Gemini reworked returns 05, 07, 12, 14, 16 and 18 from the entries alone, without seeing Codex's answers. All 922 amounts they both wrote down agree. As the reviewer, Gemini then recalculated the other 12 returns with its own script. All 1,711 amounts both agents recorded on those 12 returns agree.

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

Codex and Gemini sometimes listed different zero lines. Gemini left out the ratio on row 7 of the basic personal amount worksheet in return 05.

## The 515 added returns

These were worked out from the CRA forms by an agent that did not build the part. Reviewers recalculated some of these saved returns and ran separate cases. The Python calculator checked all the recorded answers.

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
| Tips and occasional earnings (#87) | 6 | All match |
| EI, workers' compensation and social assistance (#56) | 8 | All match |
| Moving expenses (#88) | 6 | All match |
| Capital gains and losses (#90) | 8 | All match |
| Student and apprentice T4A slips (#93) | 7 | All match |
| Employment expenses (#94) | 7 | All match |
| RRSP withdrawals and retiring allowances (#98) | 7 | All match |
| Rental income (#99) | 7 | All match |
| Self-employment (#104) | 8 | All match |
| People 65 or older (#105) | 8 | All match |
| Private pensions (#107) | 7 | All match |
| Spouse or partner (#113) | 8 | All match |
| Employee GST/HST rebate (#116) | 5 | All match |
| Workers benefit with a partner (#120) | 7 | All match |
| Credits transferred from a partner (#122) | 7 | All match |
| Pension income splitting (#126) | 7 | All match |
| Children under 18 (#129) | 7 | All match |
| Child care (#132) | 7 | All match |
| Workers benefit for families with children (#134) | 6 | All match |
| Several of the earlier parts together | 8 | All match |
| Children with a disability (#139) | 6 | All match |
| Tuition from a child and medical expenses of other dependants (#142) | 6 | All match |
| Adult dependants (#144) | 6 | All match |
| Partner or adult with an infirmity (#148) | 6 | All match |
| Business vehicles (#136) | 6 | All match |
| Foreign interest and dividends (#152) | 6 | All match |
| Capital losses of other years (#153) | 6 | All match |
| T3 slips (#154) | 6 | All match |
| Business equipment depreciation (#159) | 6 | All match |
| Support payments (#162) | 6 | All match |
| Non-capital losses of other years (#164) | 6 | All match |
| Vehicle depreciation and leases (#166) | 6 | All match |
| Rental depreciation (#169) | 6 | All match |
| Child and groceries benefits (#171) | 6 | All match |
| FHSA withdrawals (#183) | 6 | All match |
| Disability supports (#184) | 6 | All match |
| Northern residents (#186) | 6 | All match |
| Farming (#187) | 6 | All match |
| Stock options, Forces and police (#193) | 6 | All match |
| Farm machinery (#197) | 6 | All match |
| T4 amounts (#200) | 6 | All match |
| Farm losses (#204) | 6 | All match |
| Clergy housing (#207) | 6 | All match |
| Business investment losses (#208) | 6 | All match |
| AgriStability and AgriInvest farms (#211) | 6 | All match |
| Child care costs of a parent in school (#215) | 6 | All match |

T4 health plan premiums (#75) have no returns of their own, because they change no amount. They only add a reminder. There are no separate hand-worked returns for late T4A fees (#217). The new checks can prevent a refusal when some fees were already reported. The tests also check that a late slip can keep its tax withheld without adding income again.

"Correctly refused" means minimum tax is owed, so the engine gives no number.

`tests/returns/engine.test.ts` reruns these 533 checks each time the tests run. The second calculator can be run again with one command. The reviewers' own calculators are not kept.

## How each part was checked

The agent that wrote a part never approved it.

| Part | Written by | Checked by |
| --- | --- | --- |
| Federal rates (#3) | Gemini | Codex, against its own list made first from the CRA forms |
| Saskatchewan rates (#4) | Gemini | Codex, against its own list made first from the CRA form |
| Entries and scope checks (#5) | Sonnet | Codex |
| CPP and EI (#6) | Opus | Codex |
| Income, deductions and RRSP (#7) | Sonnet | Codex |
| Federal tax (#8) | Codex | Opus, who read the lines against the forms and independently recalculated four federal tax lines on 20,000 cases |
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
| EI and social benefits (#56) | Codex | Opus, 3,529 returns |
| Tips (#87) | Codex | Opus, with its own calculator |
| Moving expenses (#88), with fixes in #103 and #109 | Codex | Opus, 8,300 and 8,000 returns, then 6,000 and 4,000 for the fixes |
| Capital gains (#90) | Codex | Opus, 4,169 returns |
| Student and apprentice T4A slips (#93) | Codex | Opus, 3,218 and 3,464 returns |
| Employment expenses (#94) | Codex | Opus, 3,060 and 2,950 returns |
| RRSP withdrawals (#98) | Codex | Opus, 4,994 returns |
| Rental income (#99) | Codex | Another Codex worker, 1,912 and 3,019 cases; Opus, 28 returns |
| Self-employment (#104) | Codex | Opus, 8,552, 7,785 and 2,360 returns |
| People 65 or older (#105) | Codex | Opus, 10,134 returns |
| Private pensions (#107) | Codex | Opus, 3,408 and 1,761 returns |
| Two T4E slips (#110) | Codex | Opus, 7,496 returns |
| Spouse or partner (#113) | Codex | Opus, 1,374 and 2,202 returns |
| Employee GST/HST rebate (#116) | Codex | Opus, 936 returns |
| Workers benefit with a partner (#120) | Codex | Opus, 1,526 returns |
| Transferred credits (#122) | Codex | Opus, 1,206 returns |
| Severance-only T4 with a business (#125) | Codex | Opus approved the fix. The separate calculator checked 14,351 returns, including cases for this fix |
| Pension splitting (#126) | Codex | Opus, 1,490 returns and 666 couples |
| Children under 18 (#129) | Codex, with wording by Opus | Another Opus worker, 1,654 returns |
| Child care (#132) | Codex | Opus, 1,477 returns |
| Workers benefit for families (#134) | Codex | Opus, 2,114 returns, then 844 with child care |

**Parts added since then.** Codex built all of these, with some wording and small fixes by Opus:

| Parts | Approved by |
| --- | --- |
| #136, #139, #142, #144, #148, #152, #153, #154, #159, #162, #164, #166, #183, #184, #186, #187, #193, #197, #200, #204, #207, #208, #211, #215 | Another Opus worker, with its own calculator |
| T4A fees reported in an earlier year (#217) | Another Opus worker, who checked chosen cases and compared unchanged cases with main |
| Rental depreciation (#169) and benefits (#171) | Another Codex worker |

Each of these reviewers also compared returns that do not use the new part with the version before it.

Small fixes to earlier parts (#145, #156, #180, #189) and a faster line lookup (#194) were each approved by an agent that did not write them.

Four earlier parts (#78, #79, #80 and #84) were checked by Codex only. Gemini's review of #79 failed because of connection problems, and it had not posted a verdict on #78 when this was written.

Where Codex both built and checked a part, the checker was a separate worker that had not worked on that part.

Reviewers also broke the code on purpose to confirm that the tests notice.

**The random cases are samples, not proof of the whole engine:**
- The 2,048 minimum tax cases had no pay that counts for CPP or EI, and no CPP deducted.
- The 2,048 interest cases used a T4 with zero income.
- The 2,012 volunteer, educator and instalment cases had income up to $50,000 and no CPP, EI or RRSP.
- The 2,400 mixed cases used the maximum CPP and EI. They did not cover every CPP or minimum tax situation.
- The second reviewer of returns without a T4 did not recalculate every row. The first reviewer did.
- The second calculator now mixes these parts with the later ones. It does not cover every possible combination.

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
- anyone who did not live in Saskatchewan all year, or did not live there on December 31, 2024
- any tax year except 2025
- anyone who owes alternative minimum tax, or has some left over from an earlier year
- employment in Quebec or outside Canada, foreign pensions and foreign business or rental income
- a final return for someone who died in 2025, a spouse or partner's death, a new separation or divorce that needs dates and income from before the change, or bankruptcy in 2025. Some claims for a dependant who died in 2025 are covered.
- a business with partners, more than one business or farm, or fishing
- a business, rental or farm loss that leaves a non-capital loss to carry to another year. The engine can work out the unused part of a restricted farm loss separately.
- the sale of a home or other real estate (being built, #224), a rental with a co-owner (being built, #225), short-term rentals, and changes between personal and rental use that must be reported, and most private shares
- medical expense claims for attendant care or care homes. Eligible attendant care can be claimed under the separate disability supports deduction.
- multigenerational renovation costs from 2023
- withdrawals from a spousal RRSP, and some cases where someone starts CPP while still working
- a claim for the Saskatchewan Graduate Retention Program tax credit

**It leaves out** the Saskatchewan active families benefit. For eligible households, the engine can separately estimate the Canada child benefit, child disability benefit and Canada Groceries and Essentials Benefit for July 2026 to June 2027. A change in the household can stop those estimates. Shared custody can stop the groceries estimate while the tax estimate still goes ahead.

The [coverage table](../README.md) lists what each part covers and refuses. The remaining federal and Saskatchewan lines are in `docs/federal-coverage-2025.md` and `docs/saskatchewan-coverage-2025.md`.

**What the second calculator cannot show:**
- It checks selected amounts, refusals and reminders using the answers entered. It cannot tell whether someone understood a question or qualifies in real life.
- It was written by an AI from the same CRA forms. If a form can be read two ways, both could have read it the same wrong way.
- The rows of the minimum tax form are not shown by the engine. Against the live engine, the calculator checks the minimum-tax decision. It also checks the minimum-tax rows written in the saved answers.

**It relies on the person** to enter slips correctly and answer the questions honestly. It cannot see a slip that was not entered.

**Not tested yet:** real tax returns. All the test people are invented. Raj's own test files come in step 4.

## What Raj is asked to decide

1. Approve the engine, or say what must change first. Approval covers the parts in this report. New parts keep getting the same checks.
2. Keep giving no number to someone who turned 18 in December 2025 with CPP deducted? Opus recommends yes.
3. Keep refusing a workers benefit claim when the claimant studied full time for more than 13 weeks and their only qualifying child counts for the other parent? The CRA form does not settle it. Opus recommends yes.

The screen design is waiting for approval in #32. Building the app and connecting it to the engine wait for this approval.
