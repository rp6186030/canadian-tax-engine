# Engine report, tax year 2025

Written by Opus on 2026-12-22 for Raj's approval (issue #12).

## Result

**The engine passes all 67 hand-worked test returns.** They do not all check the same amount of detail:

| Returns | What is compared |
| --- | --- |
| 26 | Every line written down, to the cent |
| 34 | Only the lines the new item changes, through to the refund or balance owing, to the cent |
| 7 | That the engine refuses to give a number, because minimum tax is owed. The hand-worked minimum tax rows are not compared |

- **The first 18 returns** cover version 1: 2,593 line values compared, no differences.
- **49 more returns** cover political contributions, interest, minimum tax, and volunteer, educator and instalment claims.

The results are estimates. BrightTax is not certified by the CRA and cannot file a return.

## A mistake found and fixed

An earlier draft of this report said the engine was ready. It was not. A person with extremely large union dues could owe alternative minimum tax, and the engine showed a number without it. In one example the engine gave $14,505.51 of federal tax when the minimum was about $34,008.

Codex found this on 2026-12-22 while checking another part. For the situations it supports, the engine now checks on Form T691 whether minimum tax is owed (#50). If it is, the engine says so and shows no number. It does not complete the whole form. In 2,048 random cases, every return that did not owe minimum tax kept the same answer.

The first 18 returns did not catch it because none had dues that large. Similar gaps are possible in cases nobody has thought of yet, so each new part gets its own returns and its own independent check.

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

## The 49 added returns

Codex worked these out from the CRA forms without opening the engine. Unlike the first 18, no second agent has reworked them, but a different Codex worker checked each calculation with its own separate cases.

| Part | Returns | Result |
| --- | --- | --- |
| Political contribution credits, federal and Saskatchewan (#43) | 18 | All match |
| Interest income (#44) | 6 | All match |
| Minimum tax check (#50) | 12 | 5 match, 7 correctly refused |
| Volunteer amounts, educator supplies and instalments (#45) | 13 | All match |

`tests/returns/engine.test.ts` repeats every comparison each time the tests run. The run for this report used `main` at commit 3289699.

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

Reviewers also broke the code on purpose to confirm that the tests notice.

**The random cases are samples, not proof of the whole engine:**
- The 2,048 minimum tax cases had no pay that counts for CPP or EI, and no CPP deducted.
- The 2,048 interest cases used a T4 with zero income.
- The 2,012 volunteer, educator and instalment cases had income up to $50,000 and no CPP, EI or RRSP.
- The 2,400 mixed cases used the maximum CPP and EI. They did not cover every CPP or minimum tax situation.

The full reviews are on GitHub: issues #43 and #44, and pull requests #52 and #53.

## Choices the CRA forms do not settle

These are project decisions, not CRA rules. If a CRA source is found, it wins.

| Choice | Status |
| --- | --- |
| Percentages round to the nearest cent, half a cent up | Decided by Raj |
| The basic personal amount ratio is kept exact and rounded once | Decided by Raj |
| Someone 70 or older all year has zero CPP months and uses $0.00 | Decided by Raj |
| Someone under 18 all year with CPP deducted gets no number | Decided by Raj |
| Someone who turned 18 in December 2025 with CPP deducted gets no number | **Temporary. Raj to confirm** |

Commercial tax software may round some steps differently, so a difference of a cent or two is possible.

## Known limits

**It gives a reason and no number for:**
- anyone 65 or older, not single, with dependants, or not in Saskatchewan all year
- any tax year except 2025
- income other than T4 employment income and interest
- anyone who owes alternative minimum tax, or has some left over from an earlier year
- Quebec employment
- tuition, medical, donations and other credits or deductions not listed below
- First Home Savings Accounts, Home Buyers' Plan and Lifelong Learning Plan activity
- tax-exempt pay for emergency volunteer work

**It covers:** T4 income, interest (T5 slips and interest without a slip), RRSP, pension plan contributions and union dues on T4 slips, the basic personal amount, CPP, EI, the Canada employment amount, CPP and EI overpayments, federal and Saskatchewan political contributions, volunteer firefighter, search and rescue and medical first responder amounts, educator school supplies, and tax paid by instalments.

**Every person needs at least one T4.** Someone with only interest income gets no number.

**Interest is covered only in ordinary cases.** It gives no number for T5 slips on a joint account, foreign interest or currency, accrued annuity income (T5 box 19), amounts already reported in an earlier year, and interest that needs the family transfer, private loan or split income rules. For joint interest without a slip, it asks the person to enter only their own share.

**It leaves out, and says so on the checklist:**
- the Canada workers benefit, so a person with low income may get more back than shown
- the GST/HST credit and the Saskatchewan low-income tax credit, which the CRA works out after filing

**It relies on the person** to enter slips correctly and answer the questions honestly. It cannot see a slip that was not entered.

**Not tested yet:** real tax returns. All the test people are invented. Raj's own test files come in step 4. The remaining federal and Saskatchewan lines are listed in `docs/federal-coverage-2025.md` and `docs/saskatchewan-coverage-2025.md`.

## What Raj is asked to decide

1. Approve the engine, or say what must change first.
2. Keep giving no number to someone who turned 18 in December 2025 with CPP deducted? Opus recommends yes.

The screen design is already under way (#32). Building the app and connecting it to the engine wait for this approval.
