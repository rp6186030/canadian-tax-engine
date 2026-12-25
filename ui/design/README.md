# BrightTax · Canadian design preview

Open [index.html](index.html) directly. Choose **View samples** and try the couple with three children. Continue through their entries and open the benefit workings below the tax estimate. **Get started** opens a blank walkthrough. Use invented data only. Reload to clear it.

The browser reads only the local snapshot. Changes demonstrate the screens and never alter a fixed result. The picker follows the 2025 Saskatchewan coverage on main. Other provinces stop before entry. Engine integration awaits #12.

See the [screenshots](screenshots/) for one capture per distinct view, using a mix of phone and desktop layouts. The eight examples and their fixture paths are listed in [catalog.mjs](catalog.mjs). The refusal example uses the minimum-tax reason and shows no amount.

## Coverage

From the repository root after npm ci, run `node ui/design/generate.mjs` to refresh the snapshot and map. Run `node --test ui/design/coverage.test.mjs` to test both against the current exports, input types and hand-worked returns. No return calculation runs during generation. The design test runs separately because the repository test script discovers only TypeScript tests under tests/.

The table includes the registered sections, personal details, exported wording (including aliases), and all scope questions. Field labels without an exported prompt use the input type or slip box number. Open **Read and check each point** for longer lists. These checkmarks are reading aids. The answer is separate. Fixed walkthroughs use the example’s original conditions. Blank entries demonstrate available groups and may show instructions for several alternatives together. The preview demonstrates selected errors and refusals. It does not run the complete validation rules or update the example’s tax or benefit amounts.

<!-- coverage -->

| Entry or question | Screen | When |
| --- | --- | --- |
| `benefits` | Child and groceries benefits | Government benefits selection |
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
| `fhsa` | FHSA opening and contributions | Savings and investments selection |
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
| `FHSA_ENTRY_QUESTIONS.openedFirstIn2025` | FHSA opening and contributions | Savings and investments selection |
| `FHSA_ENTRY_QUESTIONS.contributions2025` | FHSA opening and contributions | Savings and investments selection |
| `FHSA_ENTRY_QUESTIONS.statement` | FHSA opening and contributions | Savings and investments selection |
| `FHSA_ENTRY_QUESTIONS.amountToDeduct` | FHSA opening and contributions | Savings and investments selection |
| `FHSA_ACTIVITY_QUESTION` | FHSA opening and contributions | Savings and investments selection |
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
| `questions.childInfirmity` | Remaining questions · children | After entries, expand group |
| `questions.childSupportPayable` | Remaining questions · children | After entries, expand group |
| `questions.sharedCustodyDisagreement` | Remaining questions · children | After entries, expand group |
| `questions.childAmountExceptions` | Remaining questions · children | After entries, expand group |
| `questions.rrspContributionsBeforeWithdrawal` | Remaining questions · deductions | After entries, expand group |
| `questions.hbpOrLlpActivity` | Remaining questions · deductions | After entries, expand group |
| `questions.hbpLlpRepaymentDetails` | Remaining questions · deductions | After entries, expand group |
| `questions.rrspTransfer` | Remaining questions · deductions | After entries, expand group |
| `questions.employerPrpp` | Remaining questions · deductions | After entries, expand group |
| `questions.fhsaActivity` | Remaining questions · deductions | After entries, expand group |
| `questions.pensionContributionsNotInBox20` | Remaining questions · deductions | After entries, expand group |
| `questions.childCareOvernight` | Remaining questions · deductions | After entries, expand group |
| `questions.childCareDisability` | Remaining questions · deductions | After entries, expand group |
| `questions.childCareAbroad` | Remaining questions · deductions | After entries, expand group |
| `questions.childCareStudy` | Remaining questions · deductions | After entries, expand group |
| `questions.disabilitySupports` | Remaining questions · deductions | After entries, expand group |
| `questions.businessInvestmentLoss` | Remaining questions · deductions | After entries, expand group |
| `questions.supportPaid` | Remaining questions · deductions | After entries, expand group |
| `questions.explorationExpenses` | Remaining questions · deductions | After entries, expand group |
| `questions.employmentExpenses` | Remaining questions · deductions | After entries, expand group |
| `questions.clergyResidence` | Remaining questions · deductions | After entries, expand group |
| `questions.securityOptions` | Remaining questions · deductions | After entries, expand group |
| `questions.lossesOfOtherYears` | Remaining questions · deductions | After entries, expand group |
| `questions.capitalGainsDeduction` | Remaining questions · deductions | After entries, expand group |
| `questions.northernResidents` | Remaining questions · deductions | After entries, expand group |
| `questions.otherDeductions` | Remaining questions · deductions | After entries, expand group |
| `questions.cwbPartnerDied` | Remaining questions · federal-credits | After entries, expand group |
| `questions.cwbPartnerExemptIncome` | Remaining questions · federal-credits | After entries, expand group |
| `questions.cwbBox10Choice` | Remaining questions · federal-credits | After entries, expand group |
| `questions.disabilityAmount` | Remaining questions · federal-credits | After entries, expand group |
| `questions.tuitionTransferredToYou` | Remaining questions · federal-credits | After entries, expand group |
| `questions.medicalExpensesForOthers` | Remaining questions · federal-credits | After entries, expand group |
| `questions.donations` | Remaining questions · federal-credits | After entries, expand group |
| `questions.splitIncome` | Remaining questions · federal-credits | After entries, expand group |
| `questions.splitIncomeReserve` | Remaining questions · federal-credits | After entries, expand group |
| `questions.minimumTax` | Remaining questions · federal-credits | After entries, expand group |
| `questions.foreignIncomeTax` | Remaining questions · federal-credits | After entries, expand group |
| `questions.investmentTaxCredit` | Remaining questions · federal-credits | After entries, expand group |
| `questions.labourSponsoredFunds` | Remaining questions · federal-credits | After entries, expand group |
| `questions.excessRrspContributions` | Remaining questions · federal-credits | After entries, expand group |
| `questions.specialTaxes` | Remaining questions · federal-credits | After entries, expand group |
| `questions.partXii2Credit` | Remaining questions · federal-credits | After entries, expand group |
| `questions.gstHstRebate` | Remaining questions · federal-credits | After entries, expand group |
| `questions.journalismLabour` | Remaining questions · federal-credits | After entries, expand group |
| `questions.farmersFuelCharge` | Remaining questions · federal-credits | After entries, expand group |
| `questions.otherFederalCredits` | Remaining questions · federal-credits | After entries, expand group |
| `questions.selfEmployment` | Remaining questions · income | After entries, expand group |
| `questions.employmentIncomeNotOnT4` | Remaining questions · income | After entries, expand group |
| `questions.wageLossReplacement` | Remaining questions · income | After entries, expand group |
| `questions.otherLine10400Income` | Remaining questions · income | After entries, expand group |
| `questions.oldAgeSecurity` | Remaining questions · income | After entries, expand group |
| `questions.cppBenefits` | Remaining questions · income | After entries, expand group |
| `questions.pensionIncome` | Remaining questions · income | After entries, expand group |
| `questions.rrifExceptions` | Remaining questions · income | After entries, expand group |
| `questions.universalChildCareBenefit` | Remaining questions · income | After entries, expand group |
| `questions.benefitsOutsideSlips` | Remaining questions · income | After entries, expand group |
| `questions.dividends` | Remaining questions · income | After entries, expand group |
| `questions.dividendType` | Remaining questions · income | After entries, expand group |
| `questions.familyDividendTransfers` | Remaining questions · income | After entries, expand group |
| `questions.relatedBusinessDividends` | Remaining questions · income | After entries, expand group |
| `questions.sharedDividends` | Remaining questions · income | After entries, expand group |
| `questions.minorT5Dividends` | Remaining questions · income | After entries, expand group |
| `questions.otherInvestmentIncome` | Remaining questions · income | After entries, expand group |
| `questions.interestFromPrivateDebtor` | Remaining questions · income | After entries, expand group |
| `questions.familyTransferInterest` | Remaining questions · income | After entries, expand group |
| `questions.limitedPartnership` | Remaining questions · income | After entries, expand group |
| `questions.rdspIncome` | Remaining questions · income | After entries, expand group |
| `questions.rentalExceptions` | Remaining questions · income | After entries, expand group |
| `questions.capitalGains` | Remaining questions · income | After entries, expand group |
| `questions.capitalGainsSplitIncome` | Remaining questions · income | After entries, expand group |
| `questions.supportReceived` | Remaining questions · income | After entries, expand group |
| `questions.rrspWithdrawals` | Remaining questions · income | After entries, expand group |
| `questions.scholarships` | Remaining questions · income | After entries, expand group |
| `questions.otherIncome` | Remaining questions · income | After entries, expand group |
| `questions.indianActExemptIncome` | Remaining questions · income | After entries, expand group |
| `questions.bankruptcy` | Remaining questions · partner | After entries, expand group |
| `questions.partnerApart` | Remaining questions · partner | After entries, expand group |
| `questions.partnerNonResident` | Remaining questions · partner | After entries, expand group |
| `questions.partnerInfirmity` | Remaining questions · partner | After entries, expand group |
| `questions.partnerTransferProvince` | Remaining questions · partner | After entries, expand group |
| `questions.otherPersonSplitIncome` | Remaining questions · partner | After entries, expand group |
| `questions.partnerTransferChildren` | Remaining questions · partner | After entries, expand group |
| `questions.partnerMedicalAdjustments` | Remaining questions · partner | After entries, expand group |
| `questions.partnerSocialAssistance` | Remaining questions · partner | After entries, expand group |
| `questions.partnerPlanContributions` | Remaining questions · partner | After entries, expand group |
| `questions.spousalPlanIncome` | Remaining questions · partner | After entries, expand group |
| `questions.partnerInvestments` | Remaining questions · partner | After entries, expand group |
| `questions.partnerReceipts` | Remaining questions · partner | After entries, expand group |
| `questions.skMineralExploration` | Remaining questions · saskatchewan | After entries, expand group |
| `questions.skGraduateRetention` | Remaining questions · saskatchewan | After entries, expand group |
| `questions.saskatchewanCredits` | Remaining questions · saskatchewan | After entries, expand group |
| `questions.livedOutsideSaskatchewanAtEndOf2024` | About you | Before the picker |
| `questions.tuitionEligibilityUncertain` | Remaining questions · situation | After entries, expand group |
| `questions.foreignPropertyReporting` | Remaining questions · situation | After entries, expand group |
| `questions.cppPensionStarted` | Remaining questions · situation | After entries, expand group |
| `questions.cppDisabilityPension` | Remaining questions · situation | After entries, expand group |
| `questions.cpt30ElectionOrRevocation` | Remaining questions · situation | After entries, expand group |
| `questions.cpt20Election` | Remaining questions · situation | After entries, expand group |
| `questions.diedIn2025` | Remaining questions · situation | After entries, expand group |
| `#183 FHSA withdrawals` | Entry screen to follow | After #183 lands on main |
| `#184 Disability supports` | Entry screen to follow | After #184 lands on main |
