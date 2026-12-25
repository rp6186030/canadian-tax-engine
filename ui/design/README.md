# BrightTax · Canadian design preview

Open [index.html](index.html) directly. Choose **View samples** and try **Grain farmer · Wheat and canola → Walk through**. Check the notes at 9542, 9797 and 9811. Change one amount to zero to see its note disappear. **Get started** opens a blank walkthrough. Use invented data only. Reload to clear it.

The browser reads only the local snapshot. Changes demonstrate the screens and never alter a fixed result. The picker follows the 2025 Saskatchewan coverage on main. Other provinces stop before entry. Engine integration awaits #12.

See the [screenshots](screenshots/) for one capture per distinct view, using a mix of phone and desktop layouts. The ten examples and their fixture paths are listed in [catalog.mjs](catalog.mjs). The refusal example uses the minimum-tax reason and shows no amount.

## New walkthroughs

- **Grain farmer** uses the wheat, canola and crop insurance return. Choose **More** in a populated group to see unused lines. The farm confirmation covers the statements beside the entries. The engine supplies the statements when the snapshot is built. The fixed balance owing is $27,439.79.
- **Northern teacher** claims Zone A days with no trips. Continue directly for the fixed $1,924.37 refund, or choose **Add traveller** and **Add trip** to explore travel claims. Board and lodging entries depend on T4 box 31 or T4A box 124.
- In **Savings and investments**, choose **FHSA opening, contributions and withdrawals**. Answer Yes to withdrawals to add T4FHSA slips. Earlier withdrawals can be entered without a 2025 slip.
- In **Health**, choose **Disability supports** for Form T929. The picker and the first entry explain how to split expenses with a medical claim.

## One T4

Choose **View samples → One T4 → Walk through**. Confirm your selection in the picker. The single adult in this example has one T4, no dependants, no other topics selected and no payroll gifts. **Remaining questions** shows **10 questions in five groups**.

| Group | What the person checks | Engine questions |
| --- | --- | --- |
| Pay missing from slips | Regular or emergency volunteer pay missing from the T4 | `employmentIncomeNotOnT4` |
| Other income | Income left out and income exempt under the Indian Act | `otherIncome`, `indianActExemptIncome` |
| Other claims | Other deductions, federal credits or taxes and Saskatchewan credits | `otherDeductions`, `otherFederalCredits`, `saskatchewanCredits` |
| Changes during the year | Bankruptcy and a return for someone who died | `bankruptcy`, `diedIn2025` |
| Your employer | Employer contributions to a pooled plan and pension deductions outside box 20 | `employerPrpp`, `pensionContributionsNotInBox20` |

The December 31, 2024 residence question appears earlier in **About you**. Each remaining question requires Yes or No. **None of these apply to me** sets every answer in that group to No. Unanswered groups stop Continue. The picker’s additional topics open checks for situations without their own entry screens. The table below lists the triggers for all 97 scope questions.

## Coverage and verification

Run `npm ci` and `npm test` at the repository root. [The design test](../../tests/design.test.ts) runs the same check as `node --test ui/design/coverage.test.mjs`. To update the snapshot and table run `node ui/design/generate.mjs`. You can also invoke either script by absolute path from another directory.

During generation only, the engine runs once per example. A mismatch stops generation before either file is written. The line checks follow [the return tests](../../tests/returns/engine.test.ts), including their rules for listed lines, omitted zero amounts and hand-only worksheet ratios. The amounts and workings on screen come from the hand-worked files. The checklist and refusal reason come directly from the engine’s answer. The browser runs no tax calculations.

The table includes sections, personal details, exported wording and aliases. The preview uses form labels and box numbers where the engine exports no question. For a list of required statements, checking every statement answers Yes. Any unchecked statement answers No. The fixed samples start with the ticks for their answers. In the farming walkthrough, uncheck a statement and follow its link above Continue to return to it. Questions asking whether *any* item applies keep their Yes and No choices. Instructions and examples appear as text. Use the child buttons to check each child individually. An empty **More** group starts closed and opens automatically on a return visit if populated, including a printed zero.

[The generator’s rules](confirmations.mjs) mark the statements in each question. [The reviewed test cases](statement-roles.json) use `S` for a statement and `-` for help, in reading order after the question. Review any changed roles against the engine wording. Other prompts and scope questions have no statement ticks.

Fixed walkthroughs retain the example’s original conditions. Blank entries can show instructions for several alternatives together. The preview illustrates selected errors and refusals. Full validation and recalculation remain outside the design.

<!-- coverage -->

| Entry or question | Screen | When |
| --- | --- | --- |
| `benefits` | Child and groceries benefits | Government benefits selection |
| `northernResidents` | Northern residents · T2222 | Home selection |
| `partner` | Spouse or common-law partner | Married or common-law |
| `statusChangedIn2025` | About you | Before the picker |
| `partnerTransfers` | Transfers from your partner | Family selection |
| `pensionSplit` | Pension splitting · T1032 | Family selection |
| `dependentChildren` | Dependent children | Family selection |
| `childCare` | Child care expenses | Family selection |
| `otherDependants` | Other dependants | Family selection |
| `otherDependantsConditions` | Other dependants | Family selection |
| `eligibleDependantConditions` | Dependent children | Eligible dependant selected for a child |
| `t4aOas` | T4A(OAS) · Old age security | Government benefits selection |
| `t4aP` | T4A(P) · CPP benefits | Government benefits selection |
| `cppElection` | CPP election | Savings and investments selection |
| `t4rifSlips` | T4RIF · Retirement income | Savings and investments selection |
| `pensionFromSpouseDeath` | T4A, T4RIF or T4RSP | First selected pension slip |
| `businessCca` | Equipment depreciation | Business and rental selection |
| `selfEmployment` | Sole owner · T2125 | Business and rental selection |
| `farming` | Farming · T2042 | Business and rental selection |
| `businessVehicle` | Business vehicle | Business and rental selection |
| `rentalIncome` | Rental income and depreciation · T776 | Business and rental selection |
| `rrspRepayments` | HBP and LLP repayments | Savings and investments selection |
| `t4Slips` | T4 · Employment income | Work selection |
| `t4aSlips` | T4A · Pension, awards and other income | Savings and investments selection |
| `scholarships` | Scholarships and bursaries · T4A box 105 | School selection |
| `t4rspSlips` | T4RSP · RRSP income | Savings and investments selection |
| `t4eSlips` | T4E · Employment insurance | Government benefits selection |
| `t5007Slips` | T5007 · Workers’ compensation and social assistance | Government benefits selection |
| `rrsp` | RRSP contributions | Savings and investments selection |
| `t3Slips` | T3 · Trust income | Savings and investments selection |
| `t3Conditions` | T3 · Trust income | Savings and investments selection |
| `t5Slips` | T5 · Investment income | Savings and investments selection |
| `foreignIncome` | Foreign income and tax | Savings and investments selection |
| `foreignIncomeConditions` | Foreign income or T5 | Foreign income selected or foreign boxes on T5 |
| `foreignTaxConditions` | Foreign income or T5 | Foreign income selected or foreign boxes on T5 |
| `otherInterest` | Interest without a slip | Savings and investments selection |
| `dividendsWithoutSlip` | Dividends without a slip | Savings and investments selection |
| `politicalContributions` | Political contributions | Giving selection |
| `volunteer` | Volunteer service | Work selection |
| `fhsa` | FHSA opening, contributions and withdrawals · T4FHSA | Savings and investments selection |
| `tuition` | Tuition and Canada training credit · T2202 | School selection |
| `studentLoanInterest` | Student loan interest | School selection |
| `educatorSupplies` | Educator supplies | Work selection |
| `employeeGstRebate` | Employee GST/HST rebate | Work selection |
| `taxInstalments` | Tax instalments for 2025 | Past years selection |
| `homeBuyers` | Home buyers’ amounts | Home selection |
| `homeAccessibility` | Home accessibility | Home selection |
| `adoptions` | Adoption expenses | Family selection |
| `skHomeRenovation` | Saskatchewan home renovation | Home selection |
| `skFertility` | Saskatchewan fertility credit | Health selection |
| `disabilityAmount` | Disability amount for yourself | Health selection |
| `disabilitySupports` | Disability supports · T929 | Health selection |
| `donations` | Donations and gifts | Giving selection |
| `multigenerationalRenovations` | Multigenerational renovations | Home selection |
| `canadaWorkersBenefit` | Canada workers benefit · RC210 | Government benefits selection |
| `medicalExpenses` | Medical expenses | Health selection |
| `otherDues` | Dues outside a T4 | Work selection |
| `investmentExpenses` | Investment expenses | Savings and investments selection |
| `movingExpenses` | Moving for work | Work selection |
| `otherEmploymentIncome` | Tips and occasional earnings | Work selection |
| `employmentExpenses` | Employment expenses · T777 | Work selection |
| `capitalGains` | Capital gains and losses | Savings and investments selection |
| `nonCapitalLosses` | Non-capital losses of other years | Past years selection |
| `netCapitalLosses` | Net capital losses of other years | Past years selection |
| `supportPayments` | Support paid or received | Family selection |
| `taxYear` | About you | Fixed at 2025 |
| `birthYear` | About you | Before the picker |
| `birthMonth` | About you | Before the picker |
| `maritalStatus` | About you | Before the picker |
| `hasDependants` | About you | Before the picker |
| `residentOfSaskatchewanAllYear` | About you | Before the picker |
| `ADOPTION_EXPENSES_QUESTION` | Adoption expenses | Family selection |
| `ADOPTION_REIMBURSED_QUESTION` | Adoption expenses | Family selection |
| `ADOPTION_CLAIMED_BY_OTHER_PARENT_QUESTION` | Adoption expenses | Family selection |
| `ADOPTION_CONDITIONS_QUESTION` | Adoption expenses | Family selection |
| `TURNED_18` | Other dependants | Family selection |
| `ADULT_CARE_QUESTIONS.care` | Other dependants | Family selection |
| `ADULT_CARE_QUESTIONS.netIncome` | Other dependants | Family selection |
| `ADULT_CARE_QUESTIONS.eligibleDependant` | Other dependants | Family selection |
| `ADULT_CARE_QUESTIONS.caregiver` | Other dependants | Family selection |
| `ADULT_CARE_QUESTIONS.eligibleDependantConditions` | Other dependants | Family selection |
| `ADULT_CARE_QUESTIONS.federalCaregiver` | Other dependants | Family selection |
| `ADULT_CARE_QUESTIONS.saskatchewanAmount` | Other dependants | Family selection |
| `ADULT_CARE_QUESTIONS.transfer` | Other dependants | Family selection |
| `ADULT_CARE_QUESTIONS.line98` | Other dependants | Family selection |
| `ADULT_CARE_QUESTIONS.saskatchewanRow35` | Other dependants | Family selection |
| `ADULT_CARE_QUESTIONS.taxableIncome` | Other dependants | Family selection |
| `ADULT_CARE_QUESTIONS.meetsConditions` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.care.care` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.care.netIncome` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.care.eligibleDependant` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.care.caregiver` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.care.eligibleDependantConditions` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.care.federalCaregiver` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.care.saskatchewanAmount` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.care.transfer` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.care.line98` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.care.saskatchewanRow35` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.care.taxableIncome` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.care.meetsConditions` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.otherDependants` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.tuitionTransferred` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.medicalExpenses` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.line109` | Other dependants | Family selection |
| `OTHER_DEPENDANT_QUESTIONS.otherDependantsConditions` | Other dependants | Family selection |
| `BENEFIT_QUESTIONS.stable` | Child and groceries benefits | First benefit question |
| `BENEFIT_QUESTIONS.partnerSplitIncome` | Child and groceries benefits | Partner and either benefit |
| `BENEFIT_QUESTIONS.cgebPartner` | Child and groceries benefits | Partner and groceries benefit |
| `BENEFIT_QUESTIONS.newcomerInfo` | Child and groceries benefits | Groceries benefit requested |
| `BENEFIT_QUESTIONS.children` | Child and groceries benefits | Either benefit requested |
| `BENEFIT_QUESTIONS.birthYear` | Child and groceries benefits | For each listed child |
| `BENEFIT_QUESTIONS.birthMonth` | Child and groceries benefits | For each listed child |
| `BENEFIT_QUESTIONS.sharedCustody` | Child and groceries benefits | For each listed child |
| `BENEFIT_QUESTIONS.disabilityTaxCredit` | Child and groceries benefits | Child included for child benefit |
| `BENEFIT_QUESTIONS.birthdayOnFirst` | Child and groceries benefits | Child turning 19 in a payment month |
| `BENEFIT_QUESTIONS.under19Exception` | Child and groceries benefits | Single, groceries benefit, age exception |
| `ccbConditions.couple` | Child and groceries benefits | Stable household with partner |
| `cgebConditions.couple` | Child and groceries benefits | Stable household with partner |
| `ccbChildConditions.couple` | Child and groceries benefits | Stable household with partner |
| `cgebChildConditions.couple` | Child and groceries benefits | Stable household with partner |
| `ccbConditions.single` | Child and groceries benefits | Stable household without partner |
| `cgebConditions.single` | Child and groceries benefits | Stable household without partner |
| `ccbChildConditions.single` | Child and groceries benefits | Stable household without partner |
| `cgebChildConditions.single` | Child and groceries benefits | Stable household without partner |
| `CWB_DEPENDANT_QUESTION` | Canada workers benefit · RC210 | Government benefits selection |
| `CWB_CONDITIONS_QUESTION` | Canada workers benefit · RC210 | Government benefits selection |
| `CWB_PARTNER_QUESTIONS.isEligibleSpouse` | Canada workers benefit · RC210 | Workers benefit with a partner |
| `CWB_PARTNER_QUESTIONS.workingIncome` | Canada workers benefit · RC210 | Workers benefit with a partner |
| `CWB_PARTNER_QUESTIONS.hasDisabilityTaxCredit` | Canada workers benefit · RC210 | Workers benefit with a partner |
| `CWB_PARTNER_QUESTIONS.claimDisabilitySupplement` | Canada workers benefit · RC210 | Workers benefit with a partner |
| `CWB_PARTNER_QUESTIONS.advancedBasic` | Canada workers benefit · RC210 | Workers benefit with a partner |
| `CWB_PARTNER_QUESTIONS.claimBasic` | Canada workers benefit · RC210 | Workers benefit with a partner |
| `CWB_ADVANCES_QUESTION` | Canada workers benefit · RC210 | Government benefits selection |
| `CAPITAL_GAINS_QUESTION` | Capital gains and losses | Savings and investments selection |
| `CHILD_CARE_QUESTIONS.children` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.otherPerson` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.expenses` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.netIncome` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.claimed` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.situation` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.program` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.meetsConditions` | Child care expenses | Family selection |
| `CHILD_DISABILITY_QUESTIONS.disability` | Dependent children | Family selection |
| `CHILD_DISABILITY_QUESTIONS.caregiverAmount` | Dependent children | Family selection |
| `CHILD_DISABILITY_QUESTIONS.transfer` | Dependent children | Family selection |
| `CHILD_DISABILITY_QUESTIONS.careExpenses` | Dependent children | Family selection |
| `CHILD_DISABILITY_QUESTIONS.line98` | Dependent children | Family selection |
| `CHILD_DISABILITY_QUESTIONS.saskatchewanRow35` | Dependent children | Family selection |
| `CHILD_DISABILITY_QUESTIONS.taxableIncome` | Dependent children | Family selection |
| `CHILD_DISABILITY_QUESTIONS.meetsConditions` | Dependent children | Family selection |
| `CHILD_QUESTIONS.disability.disability` | Dependent children | Family selection |
| `CHILD_QUESTIONS.disability.caregiverAmount` | Dependent children | Family selection |
| `CHILD_QUESTIONS.disability.transfer` | Dependent children | Family selection |
| `CHILD_QUESTIONS.disability.careExpenses` | Dependent children | Family selection |
| `CHILD_QUESTIONS.disability.line98` | Dependent children | Family selection |
| `CHILD_QUESTIONS.disability.saskatchewanRow35` | Dependent children | Family selection |
| `CHILD_QUESTIONS.disability.taxableIncome` | Dependent children | Family selection |
| `CHILD_QUESTIONS.disability.meetsConditions` | Dependent children | Family selection |
| `CHILD_QUESTIONS.dependentChildren` | Dependent children | Family selection |
| `CHILD_QUESTIONS.netIncome` | Dependent children | Family selection |
| `CHILD_QUESTIONS.claim` | Dependent children | Family selection |
| `CHILD_QUESTIONS.eligibleDependantConditions` | Dependent children | Family selection |
| `DISABILITY_CONDITIONS_QUESTION` | Disability amount for yourself | Health selection |
| `DISABILITY_SUPPORTS_HELP` | Disability supports · T929 | Health selection |
| `DISABILITY_SUPPORTS_QUESTIONS.paid` | Disability supports · T929 | Health selection |
| `DISABILITY_SUPPORTS_QUESTIONS.reimbursed` | Disability supports · T929 | Health selection |
| `DISABILITY_SUPPORTS_QUESTIONS.schoolWeeks` | Disability supports · T929 | Health selection |
| `DISABILITY_SUPPORTS_QUESTIONS.meetsConditions` | Disability supports · T929 | Health selection |
| `DISABILITY_SUPPORTS_QUESTIONS.otherEarnedIncome` | Disability supports · T929 | Health selection |
| `DIVIDENDS_WITHOUT_SLIP_QUESTION` | Dividends without a slip | Savings and investments selection |
| `DONATION_RECIPIENTS_QUESTION` | Donations and gifts | Giving selection |
| `DONATIONS_QUESTION` | Donations and gifts | Giving selection |
| `ECOLOGICAL_AND_CULTURAL_QUESTION` | Donations and gifts | Giving selection |
| `ECOLOGICAL_FEB_2014_TO_2015_QUESTION` | Donations and gifts | Giving selection |
| `EDUCATOR_CONDITIONS_QUESTION` | Educator supplies | Work selection |
| `T4E_STOPPING_BOXES_QUESTION` | T4E · Employment insurance | Government benefits selection |
| `T5007_BOX11_QUESTION` | T5007 · Workers’ compensation and social assistance | Government benefits selection |
| `EMPLOYEE_GST_AMOUNTS` | Employee GST/HST rebate | Work selection |
| `EMPLOYEE_GST_CONDITIONS` | Employee GST/HST rebate | Work selection |
| `EMPLOYMENT_EXPENSES_QUESTION` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Everyone` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Contract and T2200` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Legal or accounting fees` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Work travel` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Lodging` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Vehicle` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Parking` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Office supplies` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Other expenses` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Home office eligibility` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Home office amounts` | Employment expenses · T777 | Work selection |
| `FHSA_ENTRY_QUESTIONS.openedFirstIn2025` | FHSA opening, contributions and withdrawals · T4FHSA | Savings and investments selection |
| `FHSA_ENTRY_QUESTIONS.contributions2025` | FHSA opening, contributions and withdrawals · T4FHSA | Savings and investments selection |
| `FHSA_ENTRY_QUESTIONS.statement` | FHSA opening, contributions and withdrawals · T4FHSA | Earlier opening |
| `FHSA_ENTRY_QUESTIONS.amountToDeduct` | FHSA opening, contributions and withdrawals · T4FHSA | Savings and investments selection |
| `FHSA_WITHDRAWAL_QUESTIONS.slips` | FHSA opening, contributions and withdrawals · T4FHSA | Savings and investments selection |
| `FHSA_WITHDRAWAL_QUESTIONS.firstQualifyingIn2024` | FHSA opening, contributions and withdrawals · T4FHSA | Earlier opening and withdrawals with contributions |
| `FHSA_WITHDRAWAL_QUESTIONS.priorTaxableWithdrawal` | FHSA opening, contributions and withdrawals · T4FHSA | Earlier opening and withdrawals |
| `FHSA_WITHDRAWAL_QUESTIONS.contributionsAfterFirstQualifying` | FHSA opening, contributions and withdrawals · T4FHSA | Qualifying withdrawal and contributions |
| `FHSA_WITHDRAWAL_QUESTIONS.sameAddress` | FHSA opening, contributions and withdrawals · T4FHSA | Box 20 |
| `FHSA_WITHDRAWAL_QUESTIONS.contributions2024` | FHSA opening, contributions and withdrawals · T4FHSA | First qualifying withdrawal in 2024 |
| `FHSA_WITHDRAWAL_QUESTIONS.contributionsBeforeFirstQualifying2024` | FHSA opening, contributions and withdrawals · T4FHSA | First qualifying withdrawal in 2024 |
| `FHSA_WITHDRAWAL_QUESTIONS.participationRoom2025` | FHSA opening, contributions and withdrawals · T4FHSA | Prior taxable withdrawal and contributions |
| `FHSA_WITHDRAWAL_QUESTIONS.unsure` | FHSA opening, contributions and withdrawals · T4FHSA | Withdrawal guidance |
| `FHSA_ACTIVITY_QUESTION` | FHSA opening, contributions and withdrawals · T4FHSA | Remaining questions after FHSA or other plan selection |
| `FOREIGN_INCOME_QUESTION` | Foreign income and tax | Savings and investments selection |
| `FOREIGN_TAX_QUESTION` | Foreign income and tax | Savings and investments selection |
| `TREATY_EXEMPT_QUESTION` | Foreign income and tax | Savings and investments selection |
| `HOME_ACCESSIBILITY_EXPENSES_QUESTION` | Home accessibility | Home selection |
| `HOME_ACCESSIBILITY_CLAIMED_BY_OTHERS_QUESTION` | Home accessibility | Home selection |
| `HOME_ACCESSIBILITY_CONDITIONS_QUESTION` | Home accessibility | Home selection |
| `HOME_BUYERS_FEDERAL_AMOUNT_QUESTION` | Home buyers’ amounts | Home selection |
| `HOME_BUYERS_SK_AMOUNT_QUESTION` | Home buyers’ amounts | Home selection |
| `HOME_BUYERS_FEDERAL_CONDITIONS_QUESTION` | Home buyers’ amounts | Home selection |
| `HOME_BUYERS_SK_CONDITIONS_QUESTION` | Home buyers’ amounts | Home selection |
| `INVESTMENT_EXPENSES_QUESTION` | Investment expenses | Savings and investments selection |
| `MEDICAL_EXPENSES_QUESTION` | Medical expenses | Health selection |
| `MEDICAL_CONDITIONS_QUESTION` | Medical expenses | Health selection |
| `MEDICAL_CARE_QUESTION` | Medical expenses | Health selection |
| `MEDICAL_WAGE_LOSS_QUESTION` | Medical expenses | Health selection |
| `MOVING_QUESTION` | Moving for work | Work selection |
| `MOVING_SALE_QUESTION` | Moving for work | Work selection |
| `movingWorkQuestion` | Moving for work | Work selection |
| `MULTIGENERATIONAL_EXPENSES_QUESTION` | Multigenerational renovations | Home selection |
| `MULTIGENERATIONAL_REIMBURSED_QUESTION` | Multigenerational renovations | Home selection |
| `MULTIGENERATIONAL_OTHERS_QUESTION` | Multigenerational renovations | Home selection |
| `MULTIGENERATIONAL_CONDITIONS_QUESTION` | Multigenerational renovations | Home selection |
| `NET_CAPITAL_LOSS_QUESTIONS.available` | Net capital losses of other years | Past years selection |
| `NET_CAPITAL_LOSS_QUESTIONS.claimed` | Net capital losses of other years | Past years selection |
| `NET_CAPITAL_LOSS_QUESTIONS.meetsConditions` | Net capital losses of other years | Past years selection |
| `NON_CAPITAL_LOSS_QUESTIONS.available` | Non-capital losses of other years | Past years selection |
| `NON_CAPITAL_LOSS_QUESTIONS.claimed` | Non-capital losses of other years | Past years selection |
| `NON_CAPITAL_LOSS_QUESTIONS.meetsConditions` | Non-capital losses of other years | Past years selection |
| `NON_CAPITAL_LOSS_QUESTIONS.rentalOrResource` | Non-capital losses of other years | Past years selection |
| `NORTHERN_QUESTIONS.qualifies` | Northern residents · T2222 | Before claiming days or travel |
| `NORTHERN_QUESTIONS.days` | Northern residents · T2222 | Qualifying period |
| `NORTHERN_QUESTIONS.additionalEligible` | Northern residents · T2222 | Additional days |
| `NORTHERN_QUESTIONS.board` | Northern residents · T2222 | Days with T4 box 31 or T4A box 124 |
| `NORTHERN_QUESTIONS.person` | Northern residents · T2222 | Adding a traveller |
| `NORTHERN_QUESTIONS.method` | Northern residents · T2222 | Each traveller |
| `NORTHERN_QUESTIONS.trip` | Northern residents · T2222 | Each trip |
| `NORTHERN_QUESTIONS.attendant` | Northern residents · T2222 | Medical trip |
| `NORTHERN_QUESTIONS.travelEligible` | Northern residents · T2222 | Trips claimed |
| `NORTHERN_QUESTIONS.benefitsEligible` | Northern residents · T2222 | Taxable travel benefits |
| `NORTHERN_QUESTIONS.noMedicalOverlap` | Northern residents · T2222 | Medical trips |
| `OTHER_DUES_AMOUNT_QUESTION` | Dues outside a T4 | Work selection |
| `OTHER_DUES_CONDITIONS_QUESTION` | Dues outside a T4 | Work selection |
| `TIPS_CONDITIONS_QUESTION` | Tips and occasional earnings | Work selection |
| `PARTNER_QUESTIONS.maritalStatus` | About you | Before the picker |
| `PARTNER_QUESTIONS.statusChangedIn2025` | About you | Before the picker |
| `PARTNER_QUESTIONS.hasDependants` | About you | Before the picker |
| `PARTNER_QUESTIONS.netIncome` | Spouse or common-law partner | Married or common-law |
| `PARTNER_QUESTIONS.claimPartnerAmount` | Spouse or common-law partner | Married or common-law |
| `PARTNER_QUESTIONS.caregiver` | Spouse or common-law partner | Married or common-law |
| `PARTNER_QUESTIONS.meetsConditions` | Spouse or common-law partner | Married or common-law |
| `PARTNER_TRANSFER_QUESTIONS.claim` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.taxableIncome` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.federal.childCaregiver` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.federal.ageAmount` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.federal.pensionIncomeAmount` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.federal.disabilityAmount` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.federal.tuitionTransferred` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.federal.basicPersonalAmount` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.federal.line96` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.federal.tuitionUsed` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.saskatchewan.dependentChildren` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.saskatchewan.ageAmount` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.saskatchewan.seniorSupplementary` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.saskatchewan.pensionIncomeAmount` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.saskatchewan.disabilityAmount` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.saskatchewan.basicPersonalAmount` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.saskatchewan.line31` | Transfers from your partner | Family selection |
| `PARTNER_TRANSFER_QUESTIONS.saskatchewan.tuitionUsed` | Transfers from your partner | Family selection |
| `PENSION_SPLIT_QUESTIONS.role` | Pension splitting · T1032 | Family selection |
| `PENSION_SPLIT_QUESTIONS.splitAmount` | Pension splitting · T1032 | Family selection |
| `PENSION_SPLIT_QUESTIONS.monthsTogether` | Pension splitting · T1032 | Transferring partner |
| `PENSION_SPLIT_QUESTIONS.taxDeducted` | Pension splitting · T1032 | Receiving partner |
| `PENSION_SPLIT_QUESTIONS.pensionAmountFromSplit` | Pension splitting · T1032 | Receiving partner |
| `PENSION_SPLIT_QUESTIONS.meetsConditions` | Pension splitting · T1032 | Family selection |
| `SPOUSE_DEATH_QUESTION` | T4A, T4RIF or T4RSP | First selected pension slip |
| `OTHER_BOXES` | T4A · Pension, awards and other income | Savings and investments selection |
| `BOX018_QUESTION` | T4A · Pension, awards and other income | Savings and investments selection |
| `omitRentalCca` | Rental income and depreciation · T776 | Business and rental selection |
| `rentalConditionsQuestion` | Rental income and depreciation · T776 | Business and rental selection |
| `rentalCcaFieldHelp.1.calendarYear` | Rental income and depreciation · T776 | Rental instructions, class 1 |
| `rentalCcaFieldHelp.1.ordinaryRate` | Rental income and depreciation · T776 | Rental instructions, class 1 |
| `rentalCcaFieldHelp.1.class` | Rental income and depreciation · T776 | Rental instructions, class 1 |
| `rentalCcaFieldHelp.1.openingUcc` | Rental income and depreciation · T776 | Rental instructions, class 1 |
| `rentalCcaFieldHelp.1.additions` | Rental income and depreciation · T776 | Rental instructions, class 1 |
| `rentalCcaFieldHelp.12.calendarYear` | Rental income and depreciation · T776 | Rental instructions, class 12 |
| `rentalCcaFieldHelp.12.class` | Rental income and depreciation · T776 | Rental instructions, class 12 |
| `rentalCcaFieldHelp.12.openingUcc` | Rental income and depreciation · T776 | Rental instructions, class 12 |
| `rentalCcaFieldHelp.12.additions` | Rental income and depreciation · T776 | Rental instructions, class 12 |
| `rentalCcaFieldHelp.3.calendarYear` | Rental income and depreciation · T776 | Rental instructions, class 3 |
| `rentalCcaFieldHelp.3.ordinaryRate` | Rental income and depreciation · T776 | Rental instructions, class 3 |
| `rentalCcaFieldHelp.3.class` | Rental income and depreciation · T776 | Rental instructions, class 3 |
| `rentalCcaFieldHelp.3.openingUcc` | Rental income and depreciation · T776 | Rental instructions, class 3 |
| `rentalCcaFieldHelp.3.additions` | Rental income and depreciation · T776 | Rental instructions, class 3 |
| `rentalCcaFieldHelp.6.calendarYear` | Rental income and depreciation · T776 | Rental instructions, class 6 |
| `rentalCcaFieldHelp.6.ordinaryRate` | Rental income and depreciation · T776 | Rental instructions, class 6 |
| `rentalCcaFieldHelp.6.class` | Rental income and depreciation · T776 | Rental instructions, class 6 |
| `rentalCcaFieldHelp.6.openingUcc` | Rental income and depreciation · T776 | Rental instructions, class 6 |
| `rentalCcaFieldHelp.6.additions` | Rental income and depreciation · T776 | Rental instructions, class 6 |
| `rentalCcaFieldHelp.8.calendarYear` | Rental income and depreciation · T776 | Rental instructions, class 8 |
| `rentalCcaFieldHelp.8.class` | Rental income and depreciation · T776 | Rental instructions, class 8 |
| `rentalCcaFieldHelp.8.openingUcc` | Rental income and depreciation · T776 | Rental instructions, class 8 |
| `rentalCcaFieldHelp.8.additions` | Rental income and depreciation · T776 | Rental instructions, class 8 |
| `rentalCcaConditionsQuestion` | Rental income and depreciation · T776 | Business and rental selection |
| `rentalCcaConditionsQuestion.opening` | Rental income and depreciation · T776 | Business and rental selection |
| `rentalConditionsQuestion.example` | Rental income and depreciation · T776 | Fixed example with these costs |
| `RRSP_REPAYMENTS_QUESTION` | HBP and LLP repayments | Savings and investments selection |
| `SELF_CPP_MONTH_HELP` | CPP election | Savings and investments selection |
| `CPP_ELECTION_QUESTION` | CPP election | Savings and investments selection |
| `SK_FERTILITY_CONDITIONS_QUESTION` | Saskatchewan fertility credit | Health selection |
| `SK_HOME_RENOVATION_CONDITIONS_QUESTION` | Saskatchewan home renovation | Home selection |
| `SK_HOME_RENOVATION_SENIOR_QUESTION` | Saskatchewan home renovation | Home selection |
| `STUDENT_LOAN_INTEREST_QUESTION` | Student loan interest | School selection |
| `SUPPORT_QUESTIONS.total` | Support paid or received | Family selection |
| `SUPPORT_QUESTIONS.childSupport` | Support paid or received | Family selection |
| `SUPPORT_QUESTIONS.earlierYears` | Support paid or received | Family selection |
| `SUPPORT_QUESTIONS.ownSupportDue` | Support paid or received | Family selection |
| `supportConditionsQuestion` | Support paid or received | Family selection |
| `T3_OTHER_BOX_QUESTION` | T3 · Trust income | Savings and investments selection |
| `t3ConditionsQuestion` | T3 · Trust income | Savings and investments selection |
| `OTHER_BOX_QUESTION` | T4 · Employment income | Work selection |
| `AWARD_CONDITIONS` | Scholarships and bursaries · T4A box 105 | School selection |
| `OTHER_AMOUNTS` | T4RSP · RRSP income | Savings and investments selection |
| `WITHDRAWAL_CONDITIONS` | T4RSP · RRSP income | Savings and investments selection |
| `T5_OTHER_BOX_QUESTION` | T5 · Investment income | Savings and investments selection |
| `INSTALMENTS_QUESTION` | Tax instalments for 2025 | Past years selection |
| `TUITION_QUESTION` | Tuition and Canada training credit · T2202 | School selection |
| `TUITION_AMOUNT_QUESTIONS.canadianFees` | Tuition and Canada training credit · T2202 | School selection |
| `TUITION_AMOUNT_QUESTIONS.foreignFees` | Tuition and Canada training credit · T2202 | School selection |
| `TUITION_AMOUNT_QUESTIONS.unusedFederal` | Tuition and Canada training credit · T2202 | School selection |
| `TUITION_AMOUNT_QUESTIONS.unusedSaskatchewan` | Tuition and Canada training credit · T2202 | School selection |
| `TUITION_AMOUNT_QUESTIONS.trainingCreditLimit` | Tuition and Canada training credit · T2202 | School selection |
| `TUITION_AMOUNT_QUESTIONS.trainingCreditClaimed` | Tuition and Canada training credit · T2202 | School selection |
| `TUITION_AMOUNT_QUESTIONS.transferredOut` | Tuition and Canada training credit · T2202 | School selection |
| `TUITION_ENROLMENT_QUESTIONS.monthsPartTime` | Tuition and Canada training credit · T2202 | School selection |
| `TUITION_ENROLMENT_QUESTIONS.monthsFullTime` | Tuition and Canada training credit · T2202 | School selection |
| `TUITION_ENROLMENT_QUESTIONS.disabilityOrImpairment` | Tuition and Canada training credit · T2202 | School selection |
| `TUITION_ENROLMENT_QUESTIONS.livedInSaskatchewanAtEndOf2024` | Tuition and Canada training credit · T2202 | School selection |
| `VOLUNTEER_HOURS_QUESTIONS.firefighter` | Volunteer service | For firefighter |
| `VOLUNTEER_HOURS_QUESTIONS.searchAndRescue` | Volunteer service | For searchAndRescue |
| `VOLUNTEER_HOURS_QUESTIONS.medicalFirstResponder` | Volunteer service | For medicalFirstResponder |
| `VOLUNTEER_EXEMPT_PAY_QUESTION` | Volunteer service | Work selection |
| `selfEmploymentConditionsQuestion.business` | Sole owner · T2125 | For business |
| `selfEmploymentConditionsQuestion.commission` | Sole owner · T2125 | For commission |
| `selfEmploymentConditionsQuestion.professional` | Sole owner · T2125 | For professional |
| `selfEmploymentConditionsQuestion.example` | Sole owner · T2125 | Fixed example with these costs |
| `businessCcaConditionsQuestion.full` | Equipment depreciation | For full |
| `businessCcaConditionsQuestion.partial` | Equipment depreciation | For partial |
| `businessVehicleConditionsQuestion.running` | Business vehicle | For running |
| `businessVehicleConditionsQuestion.lease` | Business vehicle | For lease |
| `businessVehicleConditionsQuestion.notPassenger` | Business vehicle | For notPassenger |
| `businessVehicleConditionsQuestion.passenger2001To2023` | Business vehicle | For passenger2001To2023 |
| `businessVehicleConditionsQuestion.passengerAfter2023` | Business vehicle | For passengerAfter2023 |
| `businessVehicleConditionsQuestion.Class 10 passenger opening` | Business vehicle | For Class 10 passenger opening |
| `businessVehicleConditionsQuestion.Class 10 passenger purchase` | Business vehicle | For Class 10 passenger purchase |
| `businessVehicleConditionsQuestion.Class 10 other opening` | Business vehicle | For Class 10 other opening |
| `businessVehicleConditionsQuestion.Class 10 other purchase` | Business vehicle | For Class 10 other purchase |
| `businessVehicleConditionsQuestion.Class 10.1 passenger opening` | Business vehicle | For Class 10.1 passenger opening |
| `businessVehicleConditionsQuestion.Class 10.1 passenger purchase` | Business vehicle | For Class 10.1 passenger purchase |
| `businessVehicleConditionsQuestion.Class 54 passenger opening` | Business vehicle | For Class 54 passenger opening |
| `businessVehicleConditionsQuestion.Class 54 passenger purchase` | Business vehicle | For Class 54 passenger purchase |
| `businessVehicleConditionsQuestion.Class 54 other opening` | Business vehicle | For Class 54 other opening |
| `businessVehicleConditionsQuestion.Class 54 other purchase` | Business vehicle | For Class 54 other purchase |
| `businessVehicleConditionsQuestion.example` | Business vehicle | Fixed example with these costs |
| `farmProgramsQuestion` | Farming · T2042 | Before farm entry |
| `farmIncomeHelp` | Farming · T2042 | Picker and income lines |
| `grainHelp` | Farming · T2042 | Crops |
| `farmInventoryHelp` | Farming · T2042 | Cash method |
| `farmingConditionsQuestion.confirm` | Farming · T2042 | Farm outside AgriStability and AgriInvest |
| `farmingConditionsQuestion.farm` | Farming · T2042 | Farm outside AgriStability and AgriInvest |
| `farmingConditionsQuestion.accrual` | Farming · T2042 | Accrual method |
| `farmingConditionsQuestion.cash` | Farming · T2042 | Cash method |
| `farmingConditionsQuestion.sales` | Farming · T2042 | Farm outside AgriStability and AgriInvest |
| `farmingConditionsQuestion.payments` | Farming · T2042 | Farm outside AgriStability and AgriInvest |
| `farmingConditionsQuestion.costs` | Farming · T2042 | Farm or home costs |
| `farmingConditionsQuestion.inventory` | Farming · T2042 | Inventory entered |
| `farmingConditionsQuestion.box048` | Farming · T2042 | T4A box 048 |
| `farmingConditionsQuestion.homeOffice` | Farming · T2042 | Farmhouse costs |
| `farmingConditionsQuestion.current` | Farming · T2042 | Current farmhouse costs |
| `farmingConditionsQuestion.carriedForward` | Farming · T2042 | Unused costs from 2024 |
| `farmingConditionsQuestion.mortgageInterest` | Farming · T2042 | Mortgage interest |
| `farmingConditionsQuestion.other` | Farming · T2042 | Other home costs |
| `farmingConditionsQuestion.9470` | Farming · T2042 | Amount on line 9470 |
| `farmingConditionsQuestion.9542` | Farming · T2042 | Amount on line 9542 |
| `farmingConditionsQuestion.9540` | Farming · T2042 | Amount on line 9540 |
| `farmingConditionsQuestion.9601` | Farming · T2042 | Amount on line 9601 |
| `farmingConditionsQuestion.9604` | Farming · T2042 | Amount on line 9604 |
| `farmingConditionsQuestion.9605` | Farming · T2042 | Amount on line 9605 |
| `farmingConditionsQuestion.9600` | Farming · T2042 | Amount on line 9600 |
| `farmingConditionsQuestion.9711` | Farming · T2042 | Amount on line 9711 |
| `farmingConditionsQuestion.9795` | Farming · T2042 | Amount on line 9795 |
| `farmingConditionsQuestion.9796` | Farming · T2042 | Amount on line 9796 |
| `farmingConditionsQuestion.9797` | Farming · T2042 | Amount on line 9797 |
| `farmingConditionsQuestion.9803` | Farming · T2042 | Amount on line 9803 |
| `farmingConditionsQuestion.9804` | Farming · T2042 | Amount on line 9804 |
| `farmingConditionsQuestion.9805` | Farming · T2042 | Amount on line 9805 |
| `farmingConditionsQuestion.9808` | Farming · T2042 | Amount on line 9808 |
| `farmingConditionsQuestion.9809` | Farming · T2042 | Amount on line 9809 |
| `farmingConditionsQuestion.9810` | Farming · T2042 | Amount on line 9810 |
| `farmingConditionsQuestion.9811` | Farming · T2042 | Amount on line 9811 |
| `farmingConditionsQuestion.9814` | Farming · T2042 | Amount on line 9814 |
| `farmingConditionsQuestion.9820` | Farming · T2042 | Amount on line 9820 |
| `farmingConditionsQuestion.9790` | Farming · T2042 | Amount on line 9790 |
| `farming.agriPrograms` | Farming · T2042 | Before farm entry |
| `farming.method` | Farming · T2042 | Farm outside AgriStability and AgriInvest |
| `farming.income.9370` | Farming · T2042 | Crops |
| `farming.income.9371` | Farming · T2042 | Crops |
| `farming.income.9372` | Farming · T2042 | Crops |
| `farming.income.9373` | Farming · T2042 | Crops |
| `farming.income.9374` | Farming · T2042 | Crops |
| `farming.income.9375` | Farming · T2042 | Crops |
| `farming.income.9376` | Farming · T2042 | Crops |
| `farming.income.9377` | Farming · T2042 | Crops |
| `farming.income.9378` | Farming · T2042 | Crops |
| `farming.income.9420` | Farming · T2042 | Crops |
| `farming.income.9421` | Farming · T2042 | Crops |
| `farming.income.9422` | Farming · T2042 | Crops |
| `farming.income.9423` | Farming · T2042 | Crops |
| `farming.income.9424` | Farming · T2042 | Crops |
| `farming.income.9425` | Farming · T2042 | Crops |
| `farming.income.9426` | Farming · T2042 | Crops |
| `farming.income.9470` | Farming · T2042 | Livestock |
| `farming.income.9471` | Farming · T2042 | Livestock |
| `farming.income.9472` | Farming · T2042 | Livestock |
| `farming.income.9473` | Farming · T2042 | Livestock |
| `farming.income.9474` | Farming · T2042 | Livestock |
| `farming.income.9476` | Farming · T2042 | Livestock |
| `farming.income.9477` | Farming · T2042 | Livestock |
| `farming.income.9520` | Farming · T2042 | Livestock |
| `farming.income.9540` | Farming · T2042 | Program payments |
| `farming.income.9541` | Farming · T2042 | Program payments |
| `farming.income.9542` | Farming · T2042 | Program payments |
| `farming.income.9570` | Farming · T2042 | Other |
| `farming.income.9600` | Farming · T2042 | Other |
| `farming.income.9601` | Farming · T2042 | Other |
| `farming.income.9604` | Farming · T2042 | Other |
| `farming.income.9605` | Farming · T2042 | Other |
| `farming.expenses.9661` | Farming · T2042 | Crops |
| `farming.expenses.9662` | Farming · T2042 | Crops |
| `farming.expenses.9663` | Farming · T2042 | Crops |
| `farming.expenses.9664` | Farming · T2042 | Crops |
| `farming.expenses.9711` | Farming · T2042 | Livestock |
| `farming.expenses.9712` | Farming · T2042 | Livestock |
| `farming.expenses.9713` | Farming · T2042 | Livestock |
| `farming.expenses.9760` | Farming · T2042 | Machinery |
| `farming.expenses.9764` | Farming · T2042 | Machinery |
| `farming.expenses.9790` | Farming · T2042 | Other expenses |
| `farming.expenses.9795` | Farming · T2042 | Buildings, land and insurance |
| `farming.expenses.9796` | Farming · T2042 | Buildings, land and insurance |
| `farming.expenses.9797` | Farming · T2042 | Buildings, land and insurance |
| `farming.expenses.9798` | Farming · T2042 | Buildings, land and insurance |
| `farming.expenses.9799` | Farming · T2042 | Buildings, land and insurance |
| `farming.expenses.9802` | Farming · T2042 | Buildings, land and insurance |
| `farming.expenses.9803` | Farming · T2042 | Buildings, land and insurance |
| `farming.expenses.9804` | Farming · T2042 | Interest, office and other costs |
| `farming.expenses.9805` | Farming · T2042 | Interest, office and other costs |
| `farming.expenses.9808` | Farming · T2042 | Interest, office and other costs |
| `farming.expenses.9809` | Farming · T2042 | Interest, office and other costs |
| `farming.expenses.9810` | Farming · T2042 | Interest, office and other costs |
| `farming.expenses.9811` | Farming · T2042 | Interest, office and other costs |
| `farming.expenses.9814` | Farming · T2042 | Interest, office and other costs |
| `farming.expenses.9820` | Farming · T2042 | Interest, office and other costs |
| `farming.expenses.9937` | Farming · T2042 | Previous inventory adjustments · cash only |
| `farming.expenses.9938` | Farming · T2042 | Previous inventory adjustments · cash only |
| `farming.inventory.fairMarketValue` | Farming · T2042 | Cash method |
| `farming.inventory.optional` | Farming · T2042 | Cash method |
| `farming.inventory.purchasedValue` | Farming · T2042 | Cash method |
| `farming.homeOffice.carriedForward` | Farming · T2042 | Farmhouse costs |
| `farming.homeOffice.electricity` | Farming · T2042 | Farmhouse costs |
| `farming.homeOffice.heat` | Farming · T2042 | Farmhouse costs |
| `farming.homeOffice.insurance` | Farming · T2042 | Farmhouse costs |
| `farming.homeOffice.maintenance` | Farming · T2042 | Farmhouse costs |
| `farming.homeOffice.mortgageInterest` | Farming · T2042 | Farmhouse costs |
| `farming.homeOffice.other` | Farming · T2042 | Farmhouse costs |
| `farming.homeOffice.personalPart` | Farming · T2042 | Farmhouse costs |
| `farming.homeOffice.propertyTaxes` | Farming · T2042 | Farmhouse costs |
| `farming.meetsConditions` | Farming · T2042 | Farm outside AgriStability and AgriInvest |
| `northernResidents.qualifies` | Northern residents · T2222 | Before claiming days or travel |
| `northernResidents.daysA` | Northern residents · T2222 | Qualifying period |
| `northernResidents.daysB` | Northern residents · T2222 | Qualifying period |
| `northernResidents.additionalDaysA` | Northern residents · T2222 | Qualifying period |
| `northernResidents.additionalDaysB` | Northern residents · T2222 | Qualifying period |
| `northernResidents.board.zoneA` | Northern residents · T2222 | Days with T4 box 31 or T4A box 124 |
| `northernResidents.board.zoneB` | Northern residents · T2222 | Days with T4 box 31 or T4A box 124 |
| `northernResidents.travellers.person` | Northern residents · T2222 | Adding a traveller |
| `northernResidents.travellers.method` | Northern residents · T2222 | Adding a traveller |
| `northernResidents.travellers.othersStandard` | Northern residents · T2222 | Adding a traveller |
| `northernResidents.travellers.othersUsedBenefit` | Northern residents · T2222 | Adding a traveller |
| `northernResidents.travellers.othersNonMedicalTrips` | Northern residents · T2222 | Adding a traveller |
| `northernResidents.travellers.trips.zone` | Northern residents · T2222 | Each trip |
| `northernResidents.travellers.trips.medical` | Northern residents · T2222 | Each trip |
| `northernResidents.travellers.trips.amount` | Northern residents · T2222 | Each trip |
| `northernResidents.travellers.trips.expenses` | Northern residents · T2222 | Each trip |
| `northernResidents.travellers.trips.airfare` | Northern residents · T2222 | Each trip |
| `northernResidents.additionalEligible` | Northern residents · T2222 | Additional days |
| `northernResidents.travelEligible` | Northern residents · T2222 | Trips claimed |
| `northernResidents.benefitsEligible` | Northern residents · T2222 | Taxable travel benefits |
| `northernResidents.noMedicalOverlap` | Northern residents · T2222 | Medical trips |
| `disabilitySupports.paid` | Disability supports · T929 | Health selection |
| `disabilitySupports.reimbursed` | Disability supports · T929 | Health selection |
| `disabilitySupports.schoolWeeks` | Disability supports · T929 | Health selection |
| `disabilitySupports.meetsConditions` | Disability supports · T929 | Health selection |
| `disabilitySupports.otherEarnedIncome` | Disability supports · T929 | Health selection |
| `fhsa.openedFirstIn2025` | FHSA opening, contributions and withdrawals · T4FHSA | Savings and investments selection |
| `fhsa.contributions2025` | FHSA opening, contributions and withdrawals · T4FHSA | Savings and investments selection |
| `fhsa.withdrawals.slips.box20` | FHSA opening, contributions and withdrawals · T4FHSA | Each 2025 T4FHSA after Yes to withdrawals |
| `fhsa.withdrawals.slips.box22` | FHSA opening, contributions and withdrawals · T4FHSA | Each 2025 T4FHSA after Yes to withdrawals |
| `fhsa.withdrawals.slips.box24` | FHSA opening, contributions and withdrawals · T4FHSA | Each 2025 T4FHSA after Yes to withdrawals |
| `fhsa.withdrawals.slips.box26` | FHSA opening, contributions and withdrawals · T4FHSA | Each 2025 T4FHSA after Yes to withdrawals |
| `fhsa.withdrawals.slips.box28` | FHSA opening, contributions and withdrawals · T4FHSA | Each 2025 T4FHSA after Yes to withdrawals |
| `fhsa.withdrawals.slips.box30` | FHSA opening, contributions and withdrawals · T4FHSA | Each 2025 T4FHSA after Yes to withdrawals |
| `fhsa.withdrawals.slips.box32` | FHSA opening, contributions and withdrawals · T4FHSA | Each 2025 T4FHSA after Yes to withdrawals |
| `fhsa.withdrawals.slips.box34` | FHSA opening, contributions and withdrawals · T4FHSA | Each 2025 T4FHSA after Yes to withdrawals |
| `fhsa.withdrawals.slips.box36` | FHSA opening, contributions and withdrawals · T4FHSA | Each 2025 T4FHSA after Yes to withdrawals |
| `fhsa.withdrawals.slips.box38` | FHSA opening, contributions and withdrawals · T4FHSA | Each 2025 T4FHSA after Yes to withdrawals |
| `fhsa.withdrawals.firstQualifyingIn2024` | FHSA opening, contributions and withdrawals · T4FHSA | Earlier opening and withdrawals with contributions |
| `fhsa.withdrawals.priorTaxableWithdrawal` | FHSA opening, contributions and withdrawals · T4FHSA | Earlier opening and withdrawals |
| `fhsa.withdrawals.contributionsAfterFirstQualifying` | FHSA opening, contributions and withdrawals · T4FHSA | Qualifying withdrawal and contributions |
| `fhsa.withdrawals.sameAddress` | FHSA opening, contributions and withdrawals · T4FHSA | Box 20 |
| `fhsa.statement.variableB2024` | FHSA opening, contributions and withdrawals · T4FHSA | Earlier opening |
| `fhsa.statement.carryforward2025` | FHSA opening, contributions and withdrawals · T4FHSA | Earlier opening |
| `fhsa.statement.annualLimitsPriorYears` | FHSA opening, contributions and withdrawals · T4FHSA | Earlier opening |
| `fhsa.statement.deductionsPriorYears` | FHSA opening, contributions and withdrawals · T4FHSA | Earlier opening |
| `fhsa.statement.unusedContributions` | FHSA opening, contributions and withdrawals · T4FHSA | Earlier opening |
| `fhsa.statement.contributions2024` | FHSA opening, contributions and withdrawals · T4FHSA | First qualifying withdrawal in 2024 |
| `fhsa.statement.contributionsBeforeFirstQualifying2024` | FHSA opening, contributions and withdrawals · T4FHSA | First qualifying withdrawal in 2024 |
| `fhsa.statement.participationRoom2025` | FHSA opening, contributions and withdrawals · T4FHSA | Prior taxable withdrawal and contributions |
| `fhsa.amountToDeduct` | FHSA opening, contributions and withdrawals · T4FHSA | Savings and investments selection |
| `medicalExpenses.wageLossPlanIncome` | Disability supports · T929 | T4 pay without a separate medical expenses screen |
| `medicalExpenses.expenses` | Disability supports · T929 | T4 pay without a separate medical expenses screen |
| `questions.livedOutsideSaskatchewanAtEndOf2024` | About you | Before the picker |
| `questions.employmentIncomeNotOnT4` | Remaining questions · Pay missing from slips | Everyone |
| `questions.otherIncome` | Remaining questions · Other income | Everyone |
| `questions.indianActExemptIncome` | Remaining questions · Other income | Everyone |
| `questions.otherDeductions` | Remaining questions · Other claims | Everyone |
| `questions.otherFederalCredits` | Remaining questions · Other claims | Everyone |
| `questions.saskatchewanCredits` | Remaining questions · Other claims | Everyone |
| `questions.bankruptcy` | Remaining questions · Changes during the year | Everyone |
| `questions.diedIn2025` | Remaining questions · Changes during the year | Everyone |
| `questions.employerPrpp` | Remaining questions · Your employer | T4 · Employment income or Other work payments, wage replacement or special deductions |
| `questions.pensionContributionsNotInBox20` | Remaining questions · Your employer | T4 · Employment income or Other work payments, wage replacement or special deductions |
| `questions.wageLossReplacement` | Remaining questions · Work payments | Other work payments, wage replacement or special deductions or Tips and occasional earnings |
| `questions.otherLine10400Income` | Remaining questions · Work payments | Other work payments, wage replacement or special deductions or Tips and occasional earnings |
| `questions.clergyResidence` | Remaining questions · Work deductions | Other work payments, wage replacement or special deductions or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.securityOptions` | Remaining questions · Work deductions | Other work payments, wage replacement or special deductions or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.employmentExpenses` | Remaining questions · Expenses for your job | Employment expenses · T777 |
| `questions.gstHstRebate` | Remaining questions · GST/HST rebate | Employee GST/HST rebate |
| `questions.selfEmployment` | Remaining questions · Business income | Sole owner · T2125 or Farming · T2042 |
| `questions.rentalExceptions` | Remaining questions · Rental income | Rental income and depreciation · T776 |
| `questions.oldAgeSecurity` | Remaining questions · Old age security | T4A(OAS) · Old age security or Other pensions, retirement plans, transfers or withdrawals |
| `questions.cppBenefits` | Remaining questions · Canada Pension Plan | T4A(P) · CPP benefits or Other pensions, retirement plans, transfers or withdrawals |
| `questions.pensionIncome` | Remaining questions · Pension payments | T4A · Pension, awards and other income or T4RIF · Retirement income or Pension splitting · T1032 or Other pensions, retirement plans, transfers or withdrawals |
| `questions.rrifExceptions` | Remaining questions · Retirement funds | T4RIF · Retirement income or Other pensions, retirement plans, transfers or withdrawals |
| `questions.cppPensionStarted` | Remaining questions · CPP and work | work income and T4A(P) · CPP benefits or work income and Other pensions, retirement plans, transfers or withdrawals |
| `questions.cppDisabilityPension` | Remaining questions · CPP and work | work income and T4A(P) · CPP benefits or work income and Other pensions, retirement plans, transfers or withdrawals |
| `questions.cpt30ElectionOrRevocation` | Remaining questions · CPP choices | CPP election or work income and Other pensions, retirement plans, transfers or withdrawals |
| `questions.cpt20Election` | Remaining questions · CPP choices | CPP election or work income and Other pensions, retirement plans, transfers or withdrawals |
| `questions.fhsaActivity` | Remaining questions · First home savings account | FHSA opening, contributions and withdrawals · T4FHSA or Other pensions, retirement plans, transfers or withdrawals |
| `questions.rrspTransfer` | Remaining questions · Retirement savings | RRSP contributions or Other pensions, retirement plans, transfers or withdrawals |
| `questions.excessRrspContributions` | Remaining questions · Retirement savings | RRSP contributions or Other pensions, retirement plans, transfers or withdrawals |
| `questions.rrspWithdrawals` | Remaining questions · RRSP withdrawals | T4RSP · RRSP income or RRSP contributions or Other pensions, retirement plans, transfers or withdrawals |
| `questions.rrspContributionsBeforeWithdrawal` | Remaining questions · RRSP withdrawals | T4RSP · RRSP income or RRSP contributions or Other pensions, retirement plans, transfers or withdrawals |
| `questions.hbpOrLlpActivity` | Remaining questions · Home or education plans | HBP and LLP repayments or T4RSP · RRSP income or Other pensions, retirement plans, transfers or withdrawals |
| `questions.hbpLlpRepaymentDetails` | Remaining questions · Plan repayments | HBP and LLP repayments |
| `questions.otherInvestmentIncome` | Remaining questions · Investment income | investments |
| `questions.interestFromPrivateDebtor` | Remaining questions · Investment income | investments |
| `questions.familyTransferInterest` | Remaining questions · Investment income | investments |
| `questions.limitedPartnership` | Remaining questions · Partnerships | Other investments, partnerships, foreign income or property |
| `questions.foreignIncomeTax` | Remaining questions · Foreign amounts | Foreign income and tax or foreign investment boxes or Other investments, partnerships, foreign income or property |
| `questions.foreignPropertyReporting` | Remaining questions · Foreign amounts | Foreign income and tax or foreign investment boxes or Other investments, partnerships, foreign income or property |
| `questions.dividends` | Remaining questions · Dividends | dividends or Other investments, partnerships, foreign income or property |
| `questions.dividendType` | Remaining questions · Dividends | dividends or Other investments, partnerships, foreign income or property |
| `questions.sharedDividends` | Remaining questions · Dividends | dividends or Other investments, partnerships, foreign income or property |
| `questions.familyDividendTransfers` | Remaining questions · Dividends from family or business | dividends or Other investments, partnerships, foreign income or property |
| `questions.relatedBusinessDividends` | Remaining questions · Dividends from family or business | dividends or Other investments, partnerships, foreign income or property |
| `questions.minorT5Dividends` | Remaining questions · Dividends for a minor | under 18 and T5 dividends |
| `questions.capitalGains` | Remaining questions · Sales of investments | Capital gains and losses or T3 · Trust income or T5 box 18 or Other investments, partnerships, foreign income or property |
| `questions.capitalGainsSplitIncome` | Remaining questions · Sales of investments | Capital gains and losses or T3 · Trust income or T5 box 18 or Other investments, partnerships, foreign income or property |
| `questions.capitalGainsDeduction` | Remaining questions · Sales of investments | Capital gains and losses or T3 · Trust income or T5 box 18 or Other investments, partnerships, foreign income or property |
| `questions.lossesOfOtherYears` | Remaining questions · Losses from other years | Net capital losses of other years or Non-capital losses of other years or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.businessInvestmentLoss` | Remaining questions · Investment deductions | Other investments, partnerships, foreign income or property or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.explorationExpenses` | Remaining questions · Investment deductions | Other investments, partnerships, foreign income or property or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.investmentTaxCredit` | Remaining questions · Investment credits | Other investments, partnerships, foreign income or property or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.labourSponsoredFunds` | Remaining questions · Investment credits | Other investments, partnerships, foreign income or property or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.skMineralExploration` | Remaining questions · Investment credits | Other investments, partnerships, foreign income or property or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.partXii2Credit` | Remaining questions · Trust credits | T3 · Trust income or Special taxes, prior minimum tax or split income |
| `questions.splitIncome` | Remaining questions · Split income | Special taxes, prior minimum tax or split income or dividends or Capital gains and losses |
| `questions.splitIncomeReserve` | Remaining questions · Split income | Special taxes, prior minimum tax or split income or dividends or Capital gains and losses |
| `questions.minimumTax` | Remaining questions · Other taxes | Special taxes, prior minimum tax or split income |
| `questions.specialTaxes` | Remaining questions · Other taxes | Special taxes, prior minimum tax or split income |
| `questions.journalismLabour` | Remaining questions · Other credits | Other deductions, losses or credits, including Saskatchewan credits |
| `questions.farmersFuelCharge` | Remaining questions · Farm fuel charges | Farming · T2042 or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.benefitsOutsideSlips` | Remaining questions · Other benefit income | Other government payments or repayments or T4E · Employment insurance or T5007 · Workers’ compensation and social assistance |
| `questions.rdspIncome` | Remaining questions · Disability savings | Other government payments or repayments or Other investments, partnerships, foreign income or property |
| `questions.universalChildCareBenefit` | Remaining questions · Child payments | Dependent children |
| `questions.childInfirmity` | Remaining questions · Child disability and age | eligible dependant claim for a child or child disability claim |
| `questions.sharedCustodyDisagreement` | Remaining questions · Child claims | Saskatchewan child claim or eligible dependant claim for a child or eligible dependant for the workers benefit |
| `questions.childSupportPayable` | Remaining questions · Support for a child | eligible dependant claim for a child |
| `questions.childAmountExceptions` | Remaining questions · Saskatchewan child amount | Saskatchewan child claim |
| `questions.childCareOvernight` | Remaining questions · Child care | Child care expenses |
| `questions.childCareDisability` | Remaining questions · Child care | Child care expenses |
| `questions.childCareAbroad` | Remaining questions · Child care | Child care expenses |
| `questions.childCareStudy` | Remaining questions · Child care and school | Child care expenses |
| `questions.supportPaid` | Remaining questions · Support payments | Support paid or received |
| `questions.supportReceived` | Remaining questions · Support payments | Support paid or received |
| `questions.disabilityAmount` | Remaining questions · Claims for dependants | Other dependants or Dependent children |
| `questions.medicalExpensesForOthers` | Remaining questions · Claims for dependants | Other dependants or Dependent children |
| `questions.tuitionTransferredToYou` | Remaining questions · Tuition from a dependant | Other dependants |
| `questions.tuitionEligibilityUncertain` | Remaining questions · School fees | Tuition and Canada training credit · T2202 |
| `questions.skGraduateRetention` | Remaining questions · Saskatchewan graduates | Tuition and Canada training credit · T2202 or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.scholarships` | Remaining questions · Student awards | Scholarships and bursaries · T4A box 105 or T4A box 105 or Other work payments, wage replacement or special deductions |
| `questions.donations` | Remaining questions · Gifts | Donations and gifts or T4 box 46 |
| `questions.partnerApart` | Remaining questions · Your relationship | Spouse or common-law partner |
| `questions.partnerNonResident` | Remaining questions · Your relationship | Spouse or common-law partner |
| `questions.partnerInfirmity` | Remaining questions · Care for your partner | partner caregiver claim |
| `questions.partnerTransferProvince` | Remaining questions · Transfers from your partner | Transfers from your partner |
| `questions.partnerTransferChildren` | Remaining questions · Children and transfers | Transfers from your partner and Dependent children |
| `questions.otherPersonSplitIncome` | Remaining questions · Income of someone you support | partner claim or Dependent children or Other dependants |
| `questions.partnerMedicalAdjustments` | Remaining questions · Your partner’s income | Spouse or common-law partner and Medical expenses or Spouse or common-law partner and Child and groceries benefits |
| `questions.partnerSocialAssistance` | Remaining questions · Social assistance | Spouse or common-law partner and T5007 · Workers’ compensation and social assistance or Spouse or common-law partner and Other government payments or repayments |
| `questions.partnerPlanContributions` | Remaining questions · Your partner’s plans | Spouse or common-law partner and RRSP contributions or Spouse or common-law partner and Other pensions, retirement plans, transfers or withdrawals |
| `questions.spousalPlanIncome` | Remaining questions · Spousal plans | Spouse or common-law partner and T4RSP · RRSP income or Spouse or common-law partner and T4RIF · Retirement income or Spouse or common-law partner and Other pensions, retirement plans, transfers or withdrawals |
| `questions.partnerInvestments` | Remaining questions · Your partner’s investments | Spouse or common-law partner and investments |
| `questions.partnerReceipts` | Remaining questions · Shared receipts | Spouse or common-law partner and Donations and gifts or Spouse or common-law partner and T4 box 46 or Spouse or common-law partner and Political contributions |
| `questions.cwbPartnerDied` | Remaining questions · Workers benefit for couples | Spouse or common-law partner and Canada workers benefit · RC210 |
| `questions.cwbPartnerExemptIncome` | Remaining questions · Workers benefit for couples | Spouse or common-law partner and Canada workers benefit · RC210 |
| `questions.cwbBox10Choice` | Remaining questions · Workers benefit for couples | Spouse or common-law partner and Canada workers benefit · RC210 |
| `#193 Stock options, Forces and police` | In review | After #193 lands on main |
