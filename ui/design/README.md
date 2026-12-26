# BrightTax · Canadian design preview

Open [index.html](index.html) directly. Choose **View samples → Senior farmer who sold two parcels → Walk through**. Then try **Retiree with U.S. Social Security, OAS and CPP**. **Get started** opens a blank walkthrough. Use invented data only. Saving is on by default. Untick **Save my answers on this device** on shared computers or choose **Clear my answers** to remove the saved draft. Returning to this browser restores your place. Samples never replace a personal draft.

First and last names are optional. A single name in either field works. Partner and child first names label the family steps. Use the same child order for dependants and benefits. Names appear on the review and the printed estimate. They follow the device saving choice and stay out of engine answers, snapshots, links and the page address. Samples use invented names.

The browser reads only the local snapshot. Changes demonstrate the screens and never alter a fixed result. The picker follows the 2025 Saskatchewan coverage on main. Other provinces stop before entry. Engine integration awaits #12.

See the [screenshots](screenshots/) for one capture per distinct view, using a mix of phone and desktop layouts. The twenty-two examples and their fixture paths are listed in [catalog.mjs](catalog.mjs). The refusal example uses the minimum-tax reason and shows no amount.

## Walkthrough

| Page | What to try | Captures |
| --- | --- | --- |
| Welcome | Choose a fixed example, start a new draft or resume the saved one. | `start.png`, `samples.png` |
| About you | Enter either optional name before choosing the province. Only Saskatchewan continues. Make a separate estimate for each partner. | `saveHere.png`, `province.png`, `about.png` |
| Your year | Tick what happened on two pages. Choose RRSP, FHSA or both separately on the second page. Open More for less common topics. Choose T5013 under work and income. Last checks asks about missing partnership amounts and older losses. | `year.png`, `yearClaims.png` |
| Your slips | Review the suggested list. Search under **Add something else**. Leaving out a topic with entries asks first and keeps those entries available if you add it back. | `pick.png`, `changeSelection.png` |
| Enter amounts | Follow work, pensions and savings, business, farm and rental, sales, family, then claims. The sidebar shows Not started, In progress or Done. Try **Skip for now**. | `t4Slips.png`, `twoRentals.png`, `childCare.png` |
| Last checks | Answer the remaining engine questions. A broad topic selection cannot replace a precise eligibility check. An explicit No to the full partnership question skips its repeat here. | `scope.png` |
| Review | Edit returns to review. A skipped topic stays unfinished and blocks the estimate. Personal drafts can only open the sample list. | `unfinished.png`, `review.png` |
| Your estimate | See the fixed outcome, checklist, workings and print controls. A refusal gives the engine reason without an amount. | `result.png`, `workings.png`, `refusal.png` |
| What to do next | Read how to use the printed lines and check the [CRA filing and payment dates for 2025](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/important-dates-individuals/filing-dates-tax-return.html) (checked December 26, 2026). The link opens only on request. | `nextSteps.png` |

The personal draft is stored in this browser’s local storage. Other people with access to the same browser profile may be able to read it. Local file storage depends on the browser, profile and location of the preview. An unavailable store gives a warning. A draft with an incompatible format offers a fresh start. **Clear my answers** asks once before removing the draft and current answers. See `olderDraft.png` and `clearAnswers.png`.

## Farm buildings sold with land

Try **Farmer who sold a shop with land** and **Retiring farmer who sold a fixed grain bin** from [the hand-worked returns](../../tests/returns/farm-building). Choose Farm depreciation and sales, select class 1, 3 or 6 and add a building. One parcel links automatically. Choose **Add extra land as parcel 2** to separate any additional land. Check qualification for the building separately from the land.

The gift or inheritance answer comes before confirmations. Sale timing, earlier gains, necessary land and total class cost depend on the entries. Where a comparison needs a combined balance or a share of a class, the preview asks for the worksheet comparison directly. It does not calculate an allocation. Try `buildingParcel.png`, `extraLand.png`, `buildingPrice.png`, `buildingTest.png`, `buildingKept.png`, `buildingAcquisition.png`, `buildingChecks4.png`, `linkedLand.png` and `farmBuildingResult.png`.

## Partnership slips

Try **View samples → Employee with a T5013 partnership loss → Walk through**. The amounts, including the $4,300.00 loss in box 104, come from [the hand-worked return](../../tests/returns/partnership-slip/01-employee-limited-business-loss.json). Choose code 0 for a limited partner or 1 for a non-active partner. Add another country for boxes 135 and 171 or another slip after the other-box question. The applicable statements appear once across all slips. An empty or zero-only slip adds no conditions.

See `t5013Slips.png`, `t5013Totals.png`, `t5013Rent.png`, `t5013Dividends.png`, `t5013Foreign.png`, `t5013Gains.png`, `t5013Charges.png`, `t5013Other.png`, `t5013Conditions.png`, `t5013Expenses.png`, `t5013Checks.png` and `t5013Result.png`.

## Sales and minimum tax

The hand-worked examples cover a home sale and minimum tax owing on investment land separately. No hand-worked home sale in this snapshot has minimum tax owing. The preview keeps each return intact. The minimum-tax example shows the $5,203.73 federal addition and $2,601.87 Saskatchewan addition already included in the balance. See Form T691 Part 5 line 11, SK428 line 68 and T1 lines 41700, 42000, 42800 and 43500.

| Walkthrough or picker selection | Captures in screenshots/ |
| --- | --- |
| Home and cottage sales, home received from a spouse | `homeSales.png`, `homeTransfer.png` |
| Investment land, minimum tax owing and unused minimum tax | `landSale.png`, `minimumTax.png`, `minimumTaxCarryover.png` |
| Carpenter with two equipment sales, landlord who sold a shared rental | `businessCca.png`, `rentalSale.png` |
| T4 stock options and Forces or police deduction, deferred options | `t4Options.png`, `deferredSecurityOptions.png` |
| Wage-loss plan, commission expenses, clergy housing | `wageLossReplacement.png`, `employmentExpenses.png`, `clergyResidence.png` |
| Joint investments and business investment loss | `jointSlip.png`, `jointInvestmentConditions.png`, `businessInvestmentLoss.png` |
| Farm programs, Fund 2, farm equipment, losses | `agriPrograms.png`, `agriInvest.png`, `farmCca.png`, `restrictedFarmLosses.png` |
| Prior-year T4A fees and child care | `earlierFees.png`, `childCare.png` |
| Spousal plans and RDSP repayments | `spousalPlan.png`, `rdspRepayment.png` |

## Farm land, foreign pensions and shorter steps

- The senior farmer sold two parcels and still had crop income in 2025. The example preserves the hand-worked facts. For each parcel, review the sale, conditions and use. **Add the check for a sale at a loss** shows the loss rules without calculating a gain in the browser. A qualified parcel with a gain opens earlier deductions and the claim. Choose **Farmer with earlier deductions** to see the T936 and T657 amounts. Changing the history answer to No removes three steps.
- **Retiree with U.S. Social Security, OAS and CPP** shows the long-term treaty question. Another pension uses the Canadian treaty exemption instead. The source-country question appears for a taxable portion and foreign tax on other income from the same country.
- **Co-owner with separate rental expenses** demonstrates ownership and personal costs. **Landlord who sold a shared rental** has two ownership groups, a building sale with land and a second rental. **Home received from a spouse** adds transfer and residence questions. Try Back after editing a tick. The step count follows the applicable questions.
- A local step counter restarts for each property, parcel or group. All applicable ticks for a question count together across its steps. The one-T4 example skips property, business and pension steps. The minimum tax carryover entry already fits on a short page.

| Screen | Captures in screenshots/ |
| --- | --- |
| Farm land sale, conditions and use | `farmLandSale.png`, `farmLandConditions.png`, `farmLandUse.png` |
| Earlier deductions, investments, gains and losses | `farmLandHistory.png`, `farmLandInvestments.png`, `farmLandGains.png`, `farmLandLosses.png` |
| Farm land claim and estimate | `farmLandClaim.png`, `farmLandResult.png` |
| Foreign pension, conditions and treaty choices | `foreignPensions.png`, `foreignPensionConditions.png`, `usSocialSecurity.png`, `foreignTreaty.png`, `foreignPensionResult.png` |
| Rent, co-ownership, costs and confirmations | `rentalIncome.png`, `rentalCoOwner.png`, `rentalExpenses.png`, `rentalOtherCosts.png`, `rentalConditions.png` |
| Rental depreciation and sale | `rentalDepreciation.png`, `rentalClass.png`, `rentalSale.png`, `rentalLand.png`, `rentalSaleConditions.png`, `rentalYearEnd.png`, `rentalCcaConditions.png` |
| Home and partner transfer | `homeSales.png`, `homeTransfer.png`, `homeTransferDate.png`, `homeTransferConditions.png`, `homeEarlierYears.png`, `homePrice.png`, `homeYears.png`, `homeDesignation.png`, `homeConditions.png` |
| Business, vehicle and equipment | `selfEmployment.png`, `businessExpenses.png`, `businessConditions.png`, `businessVehicle.png`, `businessCca.png`, `equipmentSale.png`, `equipmentConditions.png` |
| Farm entries and review | `farming.png`, `farmIncome.png`, `farmCrops.png`, `farmExpenses.png`, `farmReview.png` |
| Other conditional steps | `scope.png`, `minimumTaxQuestions.png`, `benefitChild.png`, `northernDays.png`, `investmentExpenses.png`, `t4aP.png`, `t5Slips.png` |

## Other walkthroughs

- **Grain farmer** uses the wheat, canola and crop insurance return. Choose **More** in a populated group to see unused lines. The farm confirmation covers the statements beside the entries. The engine supplies the statements when the snapshot is built. The fixed balance owing is $27,439.79.
- **Northern teacher** claims Zone A days with no trips. Continue directly for the fixed $1,924.37 refund, or choose **Add traveller** and **Add trip** to explore travel claims. Board and lodging entries depend on T4 box 31 or T4A box 124.
- In **Savings and investments**, choose **FHSA opening, contributions and withdrawals**. Answer Yes to withdrawals to add T4FHSA slips. Earlier withdrawals can be entered without a 2025 slip.
- In **Health**, choose **Disability supports** for Form T929. The picker and the first entry explain how to split expenses with a medical claim.

## One T4

From prefilled **About you** through the estimate, the old sample took nine screens and 14 taps. The new sample takes eleven screens and 16 taps. The two extra Continue taps are the two **Your year** pages. The count includes the slip confirmation, four group answers and one separate No. It excludes scrolling, the sample chooser and optional details. **What to do next** adds one screen and one tap after the estimate.

Choose **View samples → One T4 → Walk through**. Confirm your selection in the picker. The single adult in this example has one T4, no dependants, no other topics selected and no payroll gifts. **Last checks** shows **10 questions in five groups**.

| Group | What the person checks | Engine questions |
| --- | --- | --- |
| Pay missing from slips | Regular or emergency volunteer pay missing from the T4 | `employmentIncomeNotOnT4` |
| Other income | Income left out and income exempt under the Indian Act | `otherIncome`, `indianActExemptIncome` |
| Other claims | Other deductions, federal credits or taxes and Saskatchewan credits | `otherDeductions`, `otherFederalCredits`, `saskatchewanCredits` |
| Changes during the year | Bankruptcy and a return for someone who died | `bankruptcy`, `diedIn2025` |
| Your employer | Employer contributions to a pooled plan and pension deductions outside box 20 | `employerPrpp`, `pensionContributionsNotInBox20` |

The December 31, 2024 residence question appears earlier in **About you**. Each remaining question requires Yes or No. **None of these apply to me** sets every answer in that group to No. Unanswered groups stop Continue. The picker’s additional topics open checks for situations without their own entry screens. The table below lists the triggers for all 95 scope questions.

## Coverage and verification

**No screen yet.** The `noScreenYet` object in [catalog.mjs](catalog.mjs) is the explicit exception list. To defer a new section, map its exact engine ID to a plain-language label and regenerate. Welcome and Your year show the label under **Not covered yet**. The section has no selectable entry. Remove it from the list when adding the screen. Unlisted gaps, duplicate IDs and missing notices fail the coverage test. Scope questions always require an explicit route.

Run `npm ci` and `npm test` at the repository root. [The design test](../../tests/design.test.ts) checks live section and scope question IDs against the preview routes and table. Wording changes and new fields within an existing section do not block engine work. Run `node ui/design/generate.mjs --check` manually for the exact snapshot comparison, or `node --test ui/design/coverage.test.mjs` for that comparison plus the rendering and coverage tests. To update the snapshot and table run `node ui/design/generate.mjs`. You can also invoke either script by absolute path from another directory.

During generation only, the engine runs once per example. A mismatch stops generation before either file is written. The line checks follow [the return tests](../../tests/returns/engine.test.ts), including their rules for listed lines, omitted zero amounts and hand-only worksheet ratios. The amounts and workings on screen come from the hand-worked files. The checklist and refusal reason come directly from the engine’s answer. The browser runs no tax calculations.

The table includes sections, personal details, exported wording and aliases. The preview uses form labels and box numbers where the engine exports no question. For a list of required statements, checking every statement answers Yes. Any unchecked statement answers No. The fixed samples start with the ticks for their answers. In the farming walkthrough, uncheck a statement and follow its link above Continue to return to it. Questions asking whether *any* item applies keep their Yes and No choices. Instructions and examples appear as text. Review each child separately in the benefits steps. An empty **More** group starts closed and opens automatically on a return visit if populated, including a printed zero.

[The generator’s rules](confirmations.mjs) mark the statements in each question. [The reviewed test cases](statement-roles.json) use `S` for a statement and `-` for help, in reading order after the question. Review any changed roles against the engine wording. Other prompts and scope questions have no statement ticks.

Fixed walkthroughs retain the example’s original conditions. Blank entries can show instructions for several alternatives together. The preview illustrates selected errors and refusals. Full validation and recalculation remain outside the design.

<!-- coverage -->

| Entry or question | Screen | When |
| --- | --- | --- |
| `minimumTaxCarryover` | Minimum tax from previous years · T691 | Past years selection |
| `benefits` | Child and groceries benefits | Government benefits selection |
| `northernResidents` | Northern residents · T2222 | Home selection |
| `deferredSecurityOptions` | Deferred stock options · T1212 | Work selection |
| `wageLossReplacement` | Wage-loss replacement plan | Work selection |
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
| `foreignPensions` | Foreign pensions and U.S. Social Security | Savings and investments selection |
| `pensionFromSpouseDeath` | T4A, T4RIF or T4RSP | First selected pension slip |
| `businessCca` | Equipment depreciation and sales | Business and rental selection |
| `farmCca` | Farm depreciation and sales · Buildings and equipment | Business and rental selection |
| `selfEmployment` | Sole owner · T2125 | Business and rental selection |
| `farming` | Farming · T2042 | Business and rental selection |
| `agriInvest` | AgriInvest withdrawals | Business and rental selection |
| `businessVehicle` | Business vehicle | Business and rental selection |
| `rentalIncome` | Rental income, co-ownership and sales · T776 | Business and rental selection |
| `rrspRepayments` | HBP and LLP repayments | Savings and investments selection |
| `t4Slips` | T4 · Employment income | Work selection |
| `t4aSlips` | T4A · Pension, awards and other income | Savings and investments selection |
| `scholarships` | Scholarships and bursaries · T4A box 105 | School selection |
| `rdspRepayment` | Disability savings plan repayments | Past years selection |
| `t4rspSlips` | T4RSP · RRSP income | Savings and investments selection |
| `spousalPlan` | Spousal RRSP or RRIF · T2205 | Family selection |
| `t4eSlips` | T4E · Employment insurance | Government benefits selection |
| `t5007Slips` | T5007 · Workers’ compensation and social assistance | Government benefits selection |
| `rrsp` | RRSP contributions | Savings and investments selection |
| `t3Slips` | T3 · Trust income | Savings and investments selection |
| `t3Conditions` | T3 · Trust income | Savings and investments selection |
| `t5013Slips` | T5013 · Partnership income and losses | Savings and investments selection |
| `t5013Conditions` | T5013 · Partnership income and losses | Once across eligible slips with amounts |
| `t5Slips` | T5 · Investment income | Savings and investments selection |
| `jointInvestmentConditions` | Joint investments | Savings and investments selection |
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
| `clergyResidence` | Clergy residence · T1223 | Work selection |
| `movingExpenses` | Moving for work | Work selection |
| `otherEmploymentIncome` | Tips and occasional earnings | Work selection |
| `employmentExpenses` | Employment expenses · T777 | Work selection |
| `capitalGains` | Capital gains and losses | Savings and investments selection |
| `homeSales` | Home, cottage and land sales · T2091 | Home selection |
| `farmLandSales` | Farm land sales and capital gains deduction | Business and rental selection |
| `capitalGainsDeduction` | Farm land · The claim | Qualified farm land or building |
| `businessInvestmentLoss` | Business investment loss | Savings and investments selection |
| `nonCapitalLosses` | Non-capital losses of other years | Past years selection |
| `restrictedFarmLosses` | Restricted farm losses | Past years selection |
| `netCapitalLosses` | Net capital losses of other years | Past years selection |
| `supportPayments` | Support paid or received | Family selection |
| `taxYear` | About you | Fixed at 2025 |
| `birthYear` | About you | Before the picker |
| `birthMonth` | About you | Before the picker |
| `maritalStatus` | About you | Before the picker |
| `hasDependants` | About you | Before the picker |
| `residentOfSaskatchewanAllYear` | About you | Before the picker |
| `farmLandQuestions.sales` | Farm land · The sale | Each parcel sold |
| `farmLandQuestions.yearAcquired` | Farm land · The sale | Each parcel sold |
| `farmLandQuestions.proceeds` | Farm land · The sale | Each parcel sold |
| `farmLandQuestions.adjustedCostBase` | Farm land · The sale | Each parcel sold |
| `farmLandQuestions.outlaysAndExpenses` | Farm land · The sale | Each parcel sold |
| `farmLandQuestions.use` | Farm land · How the land was used | Each parcel sold |
| `farmLandQuestions.qualified` | Farm land · How the land was used | Each parcel sold |
| `deductionQuestions.claimed` | Farm land · The claim | Qualified farm land or building |
| `deductionQuestions.history` | Farm land · Earlier deductions | Qualified farm land or building |
| `deductionQuestions.amounts` | Farm land · Earlier deductions | Yes to earlier amounts |
| `deductionQuestions.investment` | Farm land · Earlier deductions | Yes to earlier amounts |
| `deductionQuestions.gains` | Farm land · Earlier deductions | Yes to earlier amounts |
| `deductionQuestions.loss1985` | Farm land · Earlier deductions | Yes to earlier amounts |
| `deductionQuestions.businessInvestmentLosses` | Farm land · Earlier deductions | Yes to earlier amounts |
| `deductionQuestions.netCapitalLosses` | Farm land · Earlier deductions | Yes to earlier amounts |
| `deductionQuestions.deductions` | Farm land · Earlier deductions | Yes to earlier amounts |
| `deductionQuestions.meetsConditions` | Farm land · The claim | Qualified farm land or building |
| `farmLandConditions` | Farm land · Sale conditions | Each parcel sold |
| `farmLandLoss` | Farm land · Sale conditions | When a parcel was sold at a loss |
| `farmLinked.false.false.false` | Farm land · Sale conditions | Linked building · ordinary acquisition · no reallocation · no loss |
| `farmLinked.false.false.true` | Farm land · Sale conditions | Linked building · ordinary acquisition · no reallocation · loss |
| `farmLinked.false.true.false` | Farm land · Sale conditions | Linked building · ordinary acquisition · price reallocated · no loss |
| `farmLinked.false.true.true` | Farm land · Sale conditions | Linked building · ordinary acquisition · price reallocated · loss |
| `farmLinked.true.false.false` | Farm land · Sale conditions | Linked building · gift or inheritance · no reallocation · no loss |
| `farmLinked.true.false.true` | Farm land · Sale conditions | Linked building · gift or inheritance · no reallocation · loss |
| `farmLinked.true.true.false` | Farm land · Sale conditions | Linked building · gift or inheritance · price reallocated · no loss |
| `farmLinked.true.true.true` | Farm land · Sale conditions | Linked building · gift or inheritance · price reallocated · loss |
| `farmBuildingQuestions.sales` | Farm depreciation · Land and ownership | Building sold with land |
| `farmBuildingQuestions.landSale` | Farm depreciation · Land and ownership | Building sale · only parcel selected automatically |
| `farmBuildingQuestions.parcelHelp` | Farm depreciation · Land and ownership | Building sold with land |
| `farmBuildingQuestions.yearAcquired` | Farm depreciation · Land and ownership | Building sold with land |
| `farmBuildingQuestions.capitalCost` | Farm depreciation · Price and costs | Building sold with land |
| `farmBuildingQuestions.proceeds` | Farm depreciation · Price and costs | Building sold with land |
| `farmBuildingQuestions.sellingExpenses` | Farm depreciation · Price and costs | Building sold with land |
| `farmBuildingQuestions.hasPropertyAtYearEnd` | Farm depreciation · Year-end amounts | Each class |
| `farmBuildingQuestions.classCapitalCost` | Farm depreciation · Year-end amounts | Property kept, positive balance or additions and sale below cost |
| `farmBuildingQuestions.specialAcquisition` | Farm depreciation · How you acquired the property | Building sold with land |
| `farmBuildingQuestions.inheritedThisYear` | Farm depreciation · How you acquired the property | Gift or inheritance |
| `farmBuildingQuestions.qualified` | Farm depreciation · Farm property test | Building sold with land |
| `farmBuildingQuestions.help` | Farm depreciation · Farm depreciation class | Building sold with land |
| `farmCcaHelp` | Farm depreciation and sales · Buildings and equipment | Business and rental selection |
| `farmCcaConditionsQuestion.full.sale` | Farm depreciation and sales · Buildings and equipment | Business and rental selection |
| `farmCcaConditionsQuestion.full` | Farm depreciation and sales · Buildings and equipment | Business and rental selection |
| `farmCcaConditionsQuestion.partial.sale` | Farm depreciation and sales · Buildings and equipment | Business and rental selection |
| `farmCcaConditionsQuestion.partial` | Farm depreciation and sales · Buildings and equipment | Business and rental selection |
| `farmBuildingChecks.full` | Farm depreciation conditions | Building sold · full year · buildings only |
| `farmBuildingChecks.full.mixed` | Farm depreciation conditions | Building sold · full year · with equipment |
| `farmBuildingChecks.partial` | Farm depreciation conditions | Building sold · short year · buildings only |
| `farmBuildingChecks.partial.mixed` | Farm depreciation conditions | Building sold · short year · with equipment |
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
| `BUSINESS_INVESTMENT_LOSS_QUESTIONS.grossLoss` | Business investment loss | Savings and investments selection |
| `BUSINESS_INVESTMENT_LOSS_QUESTIONS.priorDeductions` | Business investment loss | Savings and investments selection |
| `BUSINESS_INVESTMENT_LOSS_QUESTIONS.priorReductions` | Business investment loss | Savings and investments selection |
| `BUSINESS_INVESTMENT_LOSS_QUESTIONS.election` | Business investment loss | Savings and investments selection |
| `BUSINESS_INVESTMENT_LOSS_QUESTIONS.meetsConditions` | Business investment loss | Savings and investments selection |
| `CWB_DEPENDANT_QUESTION` | Canada workers benefit · RC210 | Government benefits selection |
| `CWB_CONDITIONS_QUESTION` | Canada workers benefit · RC210 | Government benefits selection |
| `CWB_PARTNER_QUESTIONS.isEligibleSpouse` | Canada workers benefit · RC210 | Workers benefit with a partner |
| `CWB_PARTNER_QUESTIONS.workingIncome` | Canada workers benefit · RC210 | Workers benefit with a partner |
| `CWB_PARTNER_QUESTIONS.hasDisabilityTaxCredit` | Canada workers benefit · RC210 | Workers benefit with a partner |
| `CWB_PARTNER_QUESTIONS.claimDisabilitySupplement` | Canada workers benefit · RC210 | Workers benefit with a partner |
| `CWB_PARTNER_QUESTIONS.advancedBasic` | Canada workers benefit · RC210 | Workers benefit with a partner |
| `CWB_PARTNER_QUESTIONS.claimBasic` | Canada workers benefit · RC210 | Workers benefit with a partner |
| `CWB_ADVANCES_QUESTION` | Canada workers benefit · RC210 | Government benefits selection |
| `CWB_EXEMPT_QUESTION` | Canada workers benefit · RC210 | Government benefits selection |
| `CAPITAL_GAINS_QUESTION` | Capital gains and losses | Savings and investments selection |
| `CHILD_CARE_QUESTIONS.children` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.otherPerson` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.expenses` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.netIncome` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.claimed` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.situation` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.program` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.fullTimeWeeks` | Child care expenses | Family selection |
| `CHILD_CARE_QUESTIONS.months` | Child care expenses | Family selection |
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
| `CLERGY_QUESTIONS.statusConfirmed` | Clergy residence · T1223 | Work selection |
| `CLERGY_QUESTIONS.functionConfirmed` | Clergy residence · T1223 | Work selection |
| `CLERGY_QUESTIONS.amountsConfirmed` | Clergy residence · T1223 | Work selection |
| `CLERGY_QUESTIONS.costsConfirmed` | Clergy residence · T1223 | Work selection |
| `CLERGY_QUESTIONS.homeOfficeOtherJob` | Clergy residence · T1223 | Work selection |
| `CLERGY_QUESTIONS.partMonthsCount` | Clergy residence · T1223 | Work selection |
| `CLERGY_QUESTIONS.newWorkplaceDeduction` | Clergy residence · T1223 | Work selection |
| `DEFERRED_SECURITY_OPTIONS_QUESTIONS.openingBalance` | Deferred stock options · T1212 | Work selection |
| `DEFERRED_SECURITY_OPTIONS_QUESTIONS.benefitsNoLongerDeferred` | Deferred stock options · T1212 | Work selection |
| `DEFERRED_SECURITY_OPTIONS_QUESTIONS.meetsConditions` | Deferred stock options · T1212 | Work selection |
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
| `EXPENSE_METHOD_QUESTION` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Everyone` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Contract and T2200` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Legal or accounting fees` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Advertising and promotion` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Travel meals` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Client entertainment` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Work travel` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Lodging` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Vehicle` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Parking` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Office supplies` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Other expenses` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Home office eligibility` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Home office amounts` | Employment expenses · T777 | Work selection |
| `EMPLOYMENT_EXPENSE_GROUPS.Commission method` | Employment expenses · T777 | Work selection |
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
| `FHSA_ACTIVITY_QUESTION` | FHSA opening, contributions and withdrawals · T4FHSA | Last checks after FHSA or other plan selection |
| `FOREIGN_INCOME_QUESTION` | Foreign income and tax | Savings and investments selection |
| `FOREIGN_TAX_QUESTION` | Foreign income and tax | Savings and investments selection |
| `TREATY_EXEMPT_QUESTION` | Foreign income and tax | Savings and investments selection |
| `FOREIGN_PENSION_QUESTIONS.country` | Foreign pension · Country and payments | Each foreign pension |
| `FOREIGN_PENSION_QUESTIONS.kind` | Foreign pension · Country and payments | Each foreign pension |
| `FOREIGN_PENSION_QUESTIONS.amount` | Foreign pension · Country and payments | Each foreign pension |
| `FOREIGN_PENSION_QUESTIONS.meetsConditions` | Foreign pension · Payment conditions | Each foreign pension |
| `FOREIGN_PENSION_QUESTIONS.longTerm` | Foreign pension · U.S. Social Security | U.S. Social Security only |
| `FOREIGN_PENSION_QUESTIONS.exemptAmount` | Foreign pension · Tax treaty | Pensions other than U.S. Social Security |
| `FOREIGN_PENSION_QUESTIONS.sourceExempt` | Foreign pension · Tax treaty | Other pension with a taxable part and foreign tax on income from the same country |
| `HOME_ACCESSIBILITY_EXPENSES_QUESTION` | Home accessibility | Home selection |
| `HOME_ACCESSIBILITY_CLAIMED_BY_OTHERS_QUESTION` | Home accessibility | Home selection |
| `HOME_ACCESSIBILITY_CONDITIONS_QUESTION` | Home accessibility | Home selection |
| `HOME_BUYERS_FEDERAL_AMOUNT_QUESTION` | Home buyers’ amounts | Home selection |
| `HOME_BUYERS_SK_AMOUNT_QUESTION` | Home buyers’ amounts | Home selection |
| `HOME_BUYERS_FEDERAL_CONDITIONS_QUESTION` | Home buyers’ amounts | Home selection |
| `HOME_BUYERS_SK_CONDITIONS_QUESTION` | Home buyers’ amounts | Home selection |
| `HOME_SALE_QUESTIONS.type` | Home sale · Ownership | One card per property sold |
| `HOME_SALE_QUESTIONS.yearAcquired` | Home sale · Ownership | One card per property sold |
| `HOME_SALE_QUESTIONS.proceeds` | Home sale · Price and costs | One card per property sold |
| `HOME_SALE_QUESTIONS.adjustedCostBase` | Home sale · Price and costs | One card per property sold |
| `HOME_SALE_QUESTIONS.outlaysAndExpenses` | Home sale · Price and costs | One card per property sold |
| `HOME_SALE_QUESTIONS.meetsConditions` | Home sale · Sale conditions | One card per property sold |
| `HOME_SALE_QUESTIONS.home` | Home sale · Price and costs | One card per property sold |
| `HOME_SALE_QUESTIONS.personalLand` | Home sale · Price and costs | One card per property sold |
| `HOME_SALE_QUESTIONS.investmentLand` | Home sale · Price and costs | One card per property sold |
| `HOME_SALE_QUESTIONS.earlierPartners` | Home sale · Price and costs | One card per property sold |
| `HOME_SALE_QUESTIONS.held365Days` | Home sale · Time owned | Home first owned in 2024 or 2025 · events after No |
| `HOME_SALE_QUESTIONS.lifeEvents` | Home sale · Time owned | Home first owned in 2024 or 2025 · events after No |
| `HOME_SALE_QUESTIONS.designatedYears` | Home sale · Principal residence | Principal residence years for a home or cottage |
| `HOME_SALE_QUESTIONS.designationConfirmed` | Home sale · Residence conditions | Principal residence years for a home or cottage |
| `saleConditions.home` | Home, cottage and land sales · T2091 | Property type · home |
| `saleConditions.investmentLand` | Home, cottage and land sales · T2091 | Property type · investmentLand |
| `saleConditions.personalLand` | Home, cottage and land sales · T2091 | Property type · personalLand |
| `death.recent.kind` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.joint` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.yearAcquired` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.yearTransferred` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.rolloverConfirmed` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.meetsConditions` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.held365Days` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.lifeEvents` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.principalYears` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.designatedYears` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.designationConfirmed` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.proceeds` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.outlaysAndExpenses` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.adjustedCostBase` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.recent.carriedCost` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.kind` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.joint` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.yearAcquired` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.yearTransferred` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.rolloverConfirmed` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.meetsConditions` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.held365Days` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.lifeEvents` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.principalYears` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.designatedYears` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.designationConfirmed` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.proceeds` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.outlaysAndExpenses` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.adjustedCostBase` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `death.early.carriedCost` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.kind` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.joint` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.yearAcquired` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.yearTransferred` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.rolloverConfirmed` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.meetsConditions` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.held365Days` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.lifeEvents` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.principalYears` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.designatedYears` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.designationConfirmed` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.proceeds` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.outlaysAndExpenses` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.adjustedCostBase` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.carriedCost` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.recent.gainIsMine` | Home, cottage and land sales · T2091 | Transfer during the partner’s lifetime |
| `living.early.kind` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.joint` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.yearAcquired` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.yearTransferred` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.rolloverConfirmed` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.meetsConditions` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.held365Days` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.lifeEvents` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.principalYears` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.designatedYears` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.designationConfirmed` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.proceeds` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.outlaysAndExpenses` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.adjustedCostBase` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.carriedCost` | Home, cottage and land sales · T2091 | Home or share transferred by a partner |
| `living.early.gainIsMine` | Home, cottage and land sales · T2091 | Transfer during the partner’s lifetime |
| `designationConditions.early` | Home, cottage and land sales · T2091 | Principal residence years for a home or cottage |
| `INVESTMENT_EXPENSES_QUESTION` | Investment expenses | Savings and investments selection |
| `JOINT_ENTRY_HELP.t5013Slips` | Joint investments | Joint investments and the corresponding slip or amount |
| `JOINT_ENTRY_HELP.t5Slips` | Joint investments | Joint investments and the corresponding slip or amount |
| `JOINT_ENTRY_HELP.t3Slips` | Joint investments | Joint investments and the corresponding slip or amount |
| `JOINT_ENTRY_HELP.dividendsWithoutSlip` | Joint investments | Joint investments and the corresponding slip or amount |
| `JOINT_ENTRY_HELP.otherInterest` | Joint investments | Joint investments and the corresponding slip or amount |
| `JOINT_ENTRY_HELP.foreignIncome` | Joint investments | Joint investments and the corresponding slip or amount |
| `JOINT_ENTRY_HELP.capitalGains` | Joint investments | Joint investments and the corresponding slip or amount |
| `JOINT_INVESTMENT_QUESTION` | Joint investments | Savings and investments selection |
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
| `PARTNER_QUESTIONS.rdspIncome` | Spouse or common-law partner | Married or common-law |
| `PARTNER_QUESTIONS.rdspRepayment` | Spouse or common-law partner | Married or common-law |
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
| `omitRentalCca` | Rental income, co-ownership and sales · T776 | Business and rental selection |
| `rentalConditionsQuestion` | Rental income, co-ownership and sales · T776 | Business and rental selection |
| `rentalCcaFieldHelp.1.calendarYear` | Rental income, co-ownership and sales · T776 | Rental instructions, class 1 |
| `rentalCcaFieldHelp.1.ordinaryRate` | Rental income, co-ownership and sales · T776 | Rental instructions, class 1 |
| `rentalCcaFieldHelp.1.class` | Rental income, co-ownership and sales · T776 | Rental instructions, class 1 |
| `rentalCcaFieldHelp.1.openingUcc` | Rental income, co-ownership and sales · T776 | Rental instructions, class 1 |
| `rentalCcaFieldHelp.1.additions` | Rental income, co-ownership and sales · T776 | Rental instructions, class 1 |
| `rentalCcaFieldHelp.12.calendarYear` | Rental income, co-ownership and sales · T776 | Rental instructions, class 12 |
| `rentalCcaFieldHelp.12.class` | Rental income, co-ownership and sales · T776 | Rental instructions, class 12 |
| `rentalCcaFieldHelp.12.openingUcc` | Rental income, co-ownership and sales · T776 | Rental instructions, class 12 |
| `rentalCcaFieldHelp.12.additions` | Rental income, co-ownership and sales · T776 | Rental instructions, class 12 |
| `rentalCcaFieldHelp.3.calendarYear` | Rental income, co-ownership and sales · T776 | Rental instructions, class 3 |
| `rentalCcaFieldHelp.3.ordinaryRate` | Rental income, co-ownership and sales · T776 | Rental instructions, class 3 |
| `rentalCcaFieldHelp.3.class` | Rental income, co-ownership and sales · T776 | Rental instructions, class 3 |
| `rentalCcaFieldHelp.3.openingUcc` | Rental income, co-ownership and sales · T776 | Rental instructions, class 3 |
| `rentalCcaFieldHelp.3.additions` | Rental income, co-ownership and sales · T776 | Rental instructions, class 3 |
| `rentalCcaFieldHelp.6.calendarYear` | Rental income, co-ownership and sales · T776 | Rental instructions, class 6 |
| `rentalCcaFieldHelp.6.ordinaryRate` | Rental income, co-ownership and sales · T776 | Rental instructions, class 6 |
| `rentalCcaFieldHelp.6.class` | Rental income, co-ownership and sales · T776 | Rental instructions, class 6 |
| `rentalCcaFieldHelp.6.openingUcc` | Rental income, co-ownership and sales · T776 | Rental instructions, class 6 |
| `rentalCcaFieldHelp.6.additions` | Rental income, co-ownership and sales · T776 | Rental instructions, class 6 |
| `rentalCcaFieldHelp.8.calendarYear` | Rental income, co-ownership and sales · T776 | Rental instructions, class 8 |
| `rentalCcaFieldHelp.8.class` | Rental income, co-ownership and sales · T776 | Rental instructions, class 8 |
| `rentalCcaFieldHelp.8.openingUcc` | Rental income, co-ownership and sales · T776 | Rental instructions, class 8 |
| `rentalCcaFieldHelp.8.additions` | Rental income, co-ownership and sales · T776 | Rental instructions, class 8 |
| `rentalCcaConditionsQuestion` | Rental income, co-ownership and sales · T776 | Business and rental selection |
| `rentalCcaConditionsQuestion.opening` | Rental income, co-ownership and sales · T776 | Business and rental selection |
| `rentalConditionsQuestion.example` | Rental income, co-ownership and sales · T776 | Fixed example with these costs |
| `rentalCcaConditionsQuestion.11.example` | Rental income, co-ownership and sales · T776 | Fixed example with these costs |
| `rentalConditionsQuestion.shared0` | Rental income, co-ownership and sales · T776 | Rental ownership below 100% |
| `rentalConditionsQuestion.shared1` | Rental income, co-ownership and sales · T776 | Rental ownership below 100% |
| `rentalCcaConditionsQuestion.true.true` | Rental income, co-ownership and sales · T776 | Business and rental selection |
| `rentalCcaConditionsQuestion.true.false` | Rental income, co-ownership and sales · T776 | Business and rental selection |
| `rentalCcaConditionsQuestion.false.true` | Rental income, co-ownership and sales · T776 | Business and rental selection |
| `rentalCcaConditionsQuestion.false.false` | Rental income, co-ownership and sales · T776 | Business and rental selection |
| `coOwnerHelp.ownershipPercent` | Rental income, co-ownership and sales · T776 | Business and rental selection |
| `coOwnerHelp.coOwnerExpenses` | Rental income, co-ownership and sales · T776 | Business and rental selection |
| `rentalSaleHelp.yearAcquired` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `rentalSaleHelp.rent` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `rentalSaleHelp.amounts` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `rentalSaleHelp.capitalCost` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `rentalSaleHelp.proceeds` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `rentalSaleHelp.openingUcc` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `rentalSaleHelp.claim` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `rentalSaleHelp.classCapitalCost` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `rentalSaleHelp.hasPropertyAtYearEnd` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `rentalSaleHelp.rentalGroup` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `rentalSaleHelp.housingUnit` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `rentalSaleHelp.held365Days` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `rentalSaleHelp.lifeEvents` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `minimumTaxCarryingCharges` | Rental income, co-ownership and sales · T776 | Business and rental selection |
| `rentalSaleConditions.true` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `rentalSaleConditions.false` | Rental income, co-ownership and sales · T776 | Sale in this class · land and housing questions for buildings |
| `RESTRICTED_FARM_LOSS_QUESTIONS.available` | Restricted farm losses | Past years selection |
| `RESTRICTED_FARM_LOSS_QUESTIONS.claimed` | Restricted farm losses | Past years selection |
| `RESTRICTED_FARM_LOSS_QUESTIONS.meetsConditions` | Restricted farm losses | Past years selection |
| `RESTRICTED_FARM_LOSS_QUESTIONS.rentalOrResource` | Restricted farm losses | Past years selection |
| `RRSP_REPAYMENTS_QUESTION` | HBP and LLP repayments | Savings and investments selection |
| `SELF_CPP_MONTH_HELP` | CPP election | Savings and investments selection |
| `CPP_ELECTION_QUESTION` | CPP election | Savings and investments selection |
| `SK_FERTILITY_CONDITIONS_QUESTION` | Saskatchewan fertility credit | Health selection |
| `SK_HOME_RENOVATION_CONDITIONS_QUESTION` | Saskatchewan home renovation | Home selection |
| `SK_HOME_RENOVATION_SENIOR_QUESTION` | Saskatchewan home renovation | Home selection |
| `SPOUSAL_PLAN_QUESTIONS.spousal` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `SPOUSAL_PLAN_QUESTIONS.box24` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `SPOUSAL_PLAN_QUESTIONS.received` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `SPOUSAL_PLAN_QUESTIONS.prior` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `SPOUSAL_PLAN_QUESTIONS.copied` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `SPOUSAL_PLAN_QUESTIONS.meetsConditions` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `STUDENT_LOAN_INTEREST_QUESTION` | Student loan interest | School selection |
| `SUPPORT_QUESTIONS.total` | Support paid or received | Family selection |
| `SUPPORT_QUESTIONS.childSupport` | Support paid or received | Family selection |
| `SUPPORT_QUESTIONS.earlierYears` | Support paid or received | Family selection |
| `SUPPORT_QUESTIONS.ownSupportDue` | Support paid or received | Family selection |
| `supportConditionsQuestion` | Support paid or received | Family selection |
| `T3_OTHER_BOX_QUESTION` | T3 · Trust income | Savings and investments selection |
| `t3ConditionsQuestion` | T3 · Trust income | Savings and investments selection |
| `T4_AMOUNTS_HELP` | T4 · Employment income | Work selection |
| `T4_OPTIONS_HELP` | T4 · Employment income | Work selection |
| `OTHER_BOX_QUESTION` | T4 · Employment income | Work selection |
| `AWARD_CONDITIONS` | Scholarships and bursaries · T4A box 105 | School selection |
| `OTHER_AMOUNTS` | T4RSP · RRSP income | Savings and investments selection |
| `WITHDRAWAL_CONDITIONS` | T4RSP · RRSP income | Savings and investments selection |
| `T5_OTHER_BOX_QUESTION` | T5 · Investment income | Savings and investments selection |
| `T5013_QUESTIONS.hasOtherBoxesOrCodes` | T5013 · Partnership income and losses | Each T5013 |
| `T5013_QUESTIONS.box002` | T5013 · Partnership income and losses | Each T5013 |
| `T5013_QUESTIONS.amounts` | T5013 · Partnership income and losses | Each T5013 |
| `T5013_QUESTIONS.box147` | T5013 · Partnership income and losses | Box 146 amount |
| `T5013_QUESTIONS.box211Type` | T5013 · Partnership income and losses | Box 211 amount |
| `T5013_QUESTIONS.incomeForBox215` | T5013 · Partnership income and losses | Box 215 amount |
| `T5013_QUESTIONS.rentalCapitalGain` | T5013 · Partnership income and losses | Box 151 amount and rental activity |
| `t5013ConditionsQuestion` | T5013 · Partnership income and losses | Once for slips with amounts, partner code 0 or 1 and no other boxes. Statements follow the boxes entered. |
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
| `WAGE_LOSS_QUESTION` | Wage-loss replacement plan | Work selection |
| `selfEmploymentConditionsQuestion.business` | Sole owner · T2125 | For business |
| `selfEmploymentConditionsQuestion.commission` | Sole owner · T2125 | For commission |
| `selfEmploymentConditionsQuestion.professional` | Sole owner · T2125 | For professional |
| `selfEmploymentConditionsQuestion.2.example` | Sole owner · T2125 | Fixed example with these costs |
| `selfEmploymentConditionsQuestion.10.example` | Sole owner · T2125 | Fixed example with these costs |
| `lateT4aConditionsQuestion.business` | Sole owner · T2125 | Prior-year T4A payment only, no current activity |
| `lateT4aConditionsQuestion.commission` | Sole owner · T2125 | Prior-year T4A payment only, no current activity |
| `commissionMethodQuestion` | Sole owner · T2125 | Business and rental selection |
| `t4aReportedEarlierQuestion` | Sole owner · T2125 | Accrual method with T4A fees or commissions |
| `commissionEarlier` | Sole owner · T2125 | Accrual method with T4A fees or commissions |
| `businessCcaConditionsQuestion.full` | Equipment depreciation and sales | For full |
| `businessCcaConditionsQuestion.partial` | Equipment depreciation and sales | For partial |
| `businessCcaConditionsQuestion.example` | Equipment depreciation and sales | Fixed example with these costs |
| `businessSaleHelp` | Equipment depreciation and sales | Business and rental selection |
| `businessCcaConditionsQuestion.full.sale` | Equipment depreciation and sales | For full.sale |
| `businessCcaConditionsQuestion.partial.sale` | Equipment depreciation and sales | For partial.sale |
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
| `lateT4aConditionsQuestion.farming` | Farming · T2042 | Prior-year T4A payment only, no current activity |
| `farmLossQuestion` | Farming · T2042 | Farm loss classification |
| `agriHelp` | Farming · T2042 | AgriStability or AgriInvest · T1163 |
| `t4aReportedEarlierQuestion` | Farming · T2042 | Accrual method with T4A fees or commissions |
| `agriConditions.cash` | Farming · T2042 | AgriStability or AgriInvest · T1163 |
| `agriConditions.accrual` | Farming · T2042 | AgriStability or AgriInvest · T1163 |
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
| `farmingConditionsQuestion.earlierFees` | Farming · T2042 | Farm outside AgriStability and AgriInvest |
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
| `minimumTaxQuestions.available` | Minimum tax from previous years · T691 | Past years selection |
| `minimumTaxQuestions.from2018` | Minimum tax from previous years · T691 | Past years selection |
| `minimumTaxQuestions.claimed` | Minimum tax from previous years · T691 | Past years selection |
| `minimumTaxQuestions.meetsConditions` | Minimum tax from previous years · T691 | Past years selection |
| `minimumTaxQuestions.minimumTaxCarryingCharges` | Minimum tax from previous years · T691 | Past years selection |
| `RDSP_REPAYMENT` | Disability savings plan repayments | Past years selection |
| `agriInvestQuestion` | AgriInvest withdrawals | Business and rental selection |
| `T1163.income.9950` | Farming · T2042 | AgriStability or AgriInvest · Commodity sales |
| `T1163.income.9540` | Farming · T2042 | AgriStability or AgriInvest · Other income |
| `T1163.income.9544` | Farming · T2042 | AgriStability or AgriInvest · Other income |
| `T1163.income.9574` | Farming · T2042 | AgriStability or AgriInvest · Other income |
| `T1163.income.9575` | Farming · T2042 | AgriStability or AgriInvest · Other income |
| `T1163.income.9601` | Farming · T2042 | AgriStability or AgriInvest · Other income |
| `T1163.income.9605` | Farming · T2042 | AgriStability or AgriInvest · Other income |
| `T1163.income.9607` | Farming · T2042 | AgriStability or AgriInvest · Other income |
| `T1163.income.9610` | Farming · T2042 | AgriStability or AgriInvest · Other income |
| `T1163.income.9611` | Farming · T2042 | AgriStability or AgriInvest · Other income |
| `T1163.income.9612` | Farming · T2042 | AgriStability or AgriInvest · Other income |
| `T1163.income.9613` | Farming · T2042 | AgriStability or AgriInvest · Other income |
| `T1163.income.9614` | Farming · T2042 | AgriStability or AgriInvest · Other income |
| `T1163.income.9600` | Farming · T2042 | AgriStability or AgriInvest · Other income |
| `T1163.expenses.9960` | Farming · T2042 | AgriStability or AgriInvest · Commodity purchases |
| `T1163.expenses.9661` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9662` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9663` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9665` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9713` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9714` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9764` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9799` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9801` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9802` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9815` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9822` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9836` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9953` | Farming · T2042 | AgriStability or AgriInvest · Allowable expenses |
| `T1163.expenses.9760` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9765` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9792` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9795` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9796` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9798` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9804` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9805` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9807` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9808` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9809` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9810` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9811` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9816` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9820` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9821` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9823` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9824` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9825` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9826` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9827` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9937` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9938` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `T1163.expenses.9896` | Farming · T2042 | AgriStability or AgriInvest · Other expenses |
| `capitalGainsDeduction.claimed` | Farm land · The claim | Qualified farm land or building |
| `capitalGainsDeduction.history.businessInvestmentLosses` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.history.deductions` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.history.gains1985To1991` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.history.gains1992To1993` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.history.gains1994` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.history.gains1995` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.history.gains1996To1999` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.history.gains2000` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.history.gains2001` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.history.gains2002To2024` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.history.investmentExpenses` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.history.investmentIncome` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.history.loss1985` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.history.netCapitalLosses` | Farm land · Earlier deductions | Yes to earlier amounts |
| `capitalGainsDeduction.meetsConditions` | Farm land · The claim | Qualified farm land or building |
| `t4Slips.repeat.box17` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box17A` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box30` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box31` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box32` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box33` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box34` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box36` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box38` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box39` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box40` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box41` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box42` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box43` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box56` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box69` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box71` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box74` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box75` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box77` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box78` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box79` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box80` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box81` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box82` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box83` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box86` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box87` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box88` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box90` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box91` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box92` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box94` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box95` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box10` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box14` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box16` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box16A` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box18` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box20` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box22` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box24` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box26` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box28.cppQpp` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box28.ei` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box28.ppip` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box44` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box45` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box46` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box52` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box55` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box66` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box67` | T4 · Employment income | Work selection |
| `t4Slips.repeat.box85` | T4 · Employment income | Work selection |
| `t4Slips.repeat.hasOtherBoxesOrCodes` | T4 · Employment income | Work selection |
| `wageLossReplacement.payments` | Wage-loss replacement plan | Work selection |
| `wageLossReplacement.contributions` | Wage-loss replacement plan | Work selection |
| `wageLossReplacement.unusedContributions` | Wage-loss replacement plan | Work selection |
| `wageLossReplacement.meetsConditions` | Wage-loss replacement plan | Work selection |
| `clergyResidence.statusConfirmed` | Clergy residence · T1223 | Work selection |
| `clergyResidence.functionConfirmed` | Clergy residence · T1223 | Work selection |
| `clergyResidence.amountsConfirmed` | Clergy residence · T1223 | Work selection |
| `clergyResidence.homeOfficeOtherJob` | Clergy residence · T1223 | Work selection |
| `clergyResidence.clergyBox30` | Clergy residence · T1223 | Work selection |
| `clergyResidence.providedBenefit` | Clergy residence · T1223 | Work selection |
| `clergyResidence.ownedOrRented.qualifyingIncome` | Clergy residence · T1223 | Work selection |
| `clergyResidence.ownedOrRented.monthsOccupied` | Clergy residence · T1223 | Work selection |
| `clergyResidence.ownedOrRented.qualifyingMonths` | Clergy residence · T1223 | Work selection |
| `clergyResidence.ownedOrRented.partMonths` | Clergy residence · T1223 | Work selection |
| `clergyResidence.ownedOrRented.partMonthsCount` | Clergy residence · T1223 | Work selection |
| `clergyResidence.ownedOrRented.rentOrValue` | Clergy residence · T1223 | Work selection |
| `clergyResidence.ownedOrRented.otherClaims` | Clergy residence · T1223 | Work selection |
| `clergyResidence.ownedOrRented.costsConfirmed` | Clergy residence · T1223 | Work selection |
| `clergyResidence.newWorkplaceDeduction` | Clergy residence · T1223 | Work selection |
| `deferredSecurityOptions.openingBalance` | Deferred stock options · T1212 | Work selection |
| `deferredSecurityOptions.benefitsNoLongerDeferred` | Deferred stock options · T1212 | Work selection |
| `deferredSecurityOptions.meetsConditions` | Deferred stock options · T1212 | Work selection |
| `otherEmploymentIncome.tips` | Tips and occasional earnings | Work selection |
| `otherEmploymentIncome.occasionalEarnings` | Tips and occasional earnings | Work selection |
| `otherEmploymentIncome.meetsConditions` | Tips and occasional earnings | Work selection |
| `otherDues.amount` | Dues outside a T4 | Work selection |
| `otherDues.meetsConditions` | Dues outside a T4 | Work selection |
| `employmentExpenses.legalFees` | Employment expenses · T777 | Work selection |
| `employmentExpenses.lodging` | Employment expenses · T777 | Work selection |
| `employmentExpenses.officeSupplies` | Employment expenses · T777 | Work selection |
| `employmentExpenses.otherExpenses` | Employment expenses · T777 | Work selection |
| `employmentExpenses.parking` | Employment expenses · T777 | Work selection |
| `employmentExpenses.accountingFees` | Employment expenses · T777 | Work selection |
| `employmentExpenses.advertising` | Employment expenses · T777 | Commission method |
| `employmentExpenses.entertainment` | Employment expenses · T777 | Commission method |
| `employmentExpenses.meals` | Employment expenses · T777 | Work selection |
| `employmentExpenses.method` | Employment expenses · T777 | Work selection |
| `employmentExpenses.vehicle.fuel` | Employment expenses · T777 | Work selection |
| `employmentExpenses.vehicle.insurance` | Employment expenses · T777 | Work selection |
| `employmentExpenses.vehicle.licence` | Employment expenses · T777 | Work selection |
| `employmentExpenses.vehicle.maintenance` | Employment expenses · T777 | Work selection |
| `employmentExpenses.vehicle.other` | Employment expenses · T777 | Work selection |
| `employmentExpenses.vehicle.reimbursements` | Employment expenses · T777 | Work selection |
| `employmentExpenses.vehicle.workKm` | Employment expenses · T777 | Work selection |
| `employmentExpenses.vehicle.totalKm` | Employment expenses · T777 | Work selection |
| `employmentExpenses.homeOffice.maintenance` | Employment expenses · T777 | Work selection |
| `employmentExpenses.homeOffice.other` | Employment expenses · T777 | Work selection |
| `employmentExpenses.homeOffice.relatedDeductions` | Employment expenses · T777 | Work selection |
| `employmentExpenses.homeOffice.relatedIncome` | Employment expenses · T777 | Work selection |
| `employmentExpenses.homeOffice.utilities` | Employment expenses · T777 | Work selection |
| `employmentExpenses.homeOffice.insurance` | Employment expenses · T777 | Work selection |
| `employmentExpenses.homeOffice.propertyTaxes` | Employment expenses · T777 | Work selection |
| `employmentExpenses.homeOffice.employmentUsePercent` | Employment expenses · T777 | Work selection |
| `employmentExpenses.meetsConditions` | Employment expenses · T777 | Work selection |
| `employeeGstRebate.meetsConditions` | Employee GST/HST rebate | Work selection |
| `employeeGstRebate.expensesGst5` | Employee GST/HST rebate | Work selection |
| `employeeGstRebate.expensesHst13` | Employee GST/HST rebate | Work selection |
| `employeeGstRebate.expensesHst14` | Employee GST/HST rebate | Work selection |
| `employeeGstRebate.expensesHst15` | Employee GST/HST rebate | Work selection |
| `movingExpenses.advertising` | Moving for work | Work selection |
| `movingExpenses.buyingLegalFees` | Moving for work | Work selection |
| `movingExpenses.incidentalCosts` | Moving for work | Work selection |
| `movingExpenses.leaseCancellation` | Moving for work | Work selection |
| `movingExpenses.newWorkDeductions` | Moving for work | Work selection |
| `movingExpenses.newWorkIncome` | Moving for work | Work selection |
| `movingExpenses.otherSellingCosts` | Moving for work | Work selection |
| `movingExpenses.realEstateCommission` | Moving for work | Work selection |
| `movingExpenses.reimbursementNotInIncome` | Moving for work | Work selection |
| `movingExpenses.sellingLegalFees` | Moving for work | Work selection |
| `movingExpenses.temporaryAccommodation` | Moving for work | Work selection |
| `movingExpenses.temporaryMeals` | Moving for work | Work selection |
| `movingExpenses.transferTaxes` | Moving for work | Work selection |
| `movingExpenses.transportationAndStorage` | Moving for work | Work selection |
| `movingExpenses.travel` | Moving for work | Work selection |
| `movingExpenses.travelAccommodation` | Moving for work | Work selection |
| `movingExpenses.travelMeals` | Moving for work | Work selection |
| `movingExpenses.vacantHomeCosts` | Moving for work | Work selection |
| `movingExpenses.newWorkExpenses` | Moving for work | Work selection |
| `movingExpenses.newWorkTips` | Moving for work | Work selection |
| `movingExpenses.oldHomeToNewWorkKm` | Moving for work | Work selection |
| `movingExpenses.newHomeToNewWorkKm` | Moving for work | Work selection |
| `movingExpenses.soldOldHomeBecauseOfMove` | Moving for work | Work selection |
| `movingExpenses.meetsConditions` | Moving for work | Work selection |
| `volunteer.claim` | Volunteer service | Work selection |
| `volunteer.had200EligibleHours` | Volunteer service | Work selection |
| `volunteer.receivedExemptPay` | Volunteer service | Work selection |
| `educatorSupplies.expenses` | Educator supplies | Work selection |
| `educatorSupplies.meetsConditions` | Educator supplies | Work selection |
| `t5Slips.repeat.joint` | T5 · Investment income | Joint investments and the corresponding slip or amount |
| `t5Slips.repeat.box17` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box19` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box10` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box11` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box12` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box13` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box14` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box15` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box24` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box25` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box26` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box30` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box16` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.foreignCountry` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.treatyExempt` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box18` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box21` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box23` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.box27` | T5 · Investment income | Savings and investments selection |
| `t5Slips.repeat.hasOtherBoxesOrCodes` | T5 · Investment income | Savings and investments selection |
| `t5013Slips.repeat.joint` | T5013 · Partnership income and losses | Joint investments selected |
| `t5013Slips.repeat.box002` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box003` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box004` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box147` | T5013 · Partnership income and losses | Box 146 amount |
| `t5013Slips.repeat.foreign.country` | T5013 · Partnership income and losses | Each foreign country added |
| `t5013Slips.repeat.foreign.box135` | T5013 · Partnership income and losses | Each foreign country added |
| `t5013Slips.repeat.foreign.box171` | T5013 · Partnership income and losses | Each foreign country added |
| `t5013Slips.repeat.foreign.treatyExempt` | T5013 · Partnership income and losses | Untaxed income and tax on another entry for the same country |
| `t5013Slips.repeat.hasOtherBoxesOrCodes` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box211Type` | T5013 · Partnership income and losses | Box 211 amount |
| `t5013Slips.repeat.incomeForBox215` | T5013 · Partnership income and losses | Box 215 amount |
| `t5013Slips.repeat.rentalCapitalGain` | T5013 · Partnership income and losses | Box 151 amount and rental activity |
| `t5013Slips.repeat.box010` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box020` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box030` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box040` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box104` | T5013 · Partnership income and losses | Limited partner · code 0 |
| `t5013Slips.repeat.box105` | T5013 · Partnership income and losses | Limited partner · code 0 |
| `t5013Slips.repeat.box106` | T5013 · Partnership income and losses | Limited partner · code 0 |
| `t5013Slips.repeat.box107` | T5013 · Partnership income and losses | Limited partner · code 0 |
| `t5013Slips.repeat.box108` | T5013 · Partnership income and losses | Limited partner · code 0 |
| `t5013Slips.repeat.box109` | T5013 · Partnership income and losses | Limited partner · code 0 |
| `t5013Slips.repeat.box110` | T5013 · Partnership income and losses | Non-active partner · code 1 |
| `t5013Slips.repeat.box113` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box116` | T5013 · Partnership income and losses | Non-active partner · code 1 |
| `t5013Slips.repeat.box117` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box118` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box128` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box129` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box130` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box131` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box132` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box133` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box134` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box146` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box151` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box168` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box169` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box170` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box210` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box211` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box212` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box215` | T5013 · Partnership income and losses | Each T5013 |
| `t5013Slips.repeat.box220` | T5013 · Partnership income and losses | Each T5013 |
| `t3Slips.repeat.joint` | T3 · Trust income | Joint investments and the corresponding slip or amount |
| `t3Slips.repeat.box21` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box22` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box23` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box24` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box25` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box26` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box30` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box31` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box32` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box33` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box34` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box35` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box37` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box38` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box39` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box40` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box41` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box42` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box43` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box45` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box46` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box47` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box48` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box49` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box50` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box51` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box55` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box57` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.foreignCapitalGains` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.box18` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.foreignCountry` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.treatyExempt` | T3 · Trust income | Savings and investments selection |
| `t3Slips.repeat.hasOtherBoxesOrCodes` | T3 · Trust income | Savings and investments selection |
| `otherInterest.joint` | Interest without a slip | Joint investments and the corresponding slip or amount |
| `otherInterest.creditedNotReceived` | Interest without a slip | Savings and investments selection |
| `otherInterest.onTaxRefund` | Interest without a slip | Savings and investments selection |
| `otherInterest.noSlip` | Interest without a slip | Savings and investments selection |
| `dividendsWithoutSlip.joint` | Dividends without a slip | Joint investments and the corresponding slip or amount |
| `dividendsWithoutSlip.eligible` | Dividends without a slip | Savings and investments selection |
| `dividendsWithoutSlip.other` | Dividends without a slip | Savings and investments selection |
| `foreignIncome.repeat.joint` | Foreign income and tax | Joint investments and the corresponding slip or amount |
| `foreignIncome.repeat.country` | Foreign income and tax | Savings and investments selection |
| `foreignIncome.repeat.interest` | Foreign income and tax | Savings and investments selection |
| `foreignIncome.repeat.dividends` | Foreign income and tax | Savings and investments selection |
| `foreignIncome.repeat.taxPaid` | Foreign income and tax | Savings and investments selection |
| `foreignIncome.repeat.treatyExempt` | Foreign income and tax | Savings and investments selection |
| `foreignPensions.repeat.country` | Foreign pension · Country and payments | Each foreign pension |
| `foreignPensions.repeat.kind` | Foreign pension · Country and payments | Each foreign pension |
| `foreignPensions.repeat.amount` | Foreign pension · Country and payments | Each foreign pension |
| `foreignPensions.repeat.meetsConditions` | Foreign pension · Payment conditions | Each foreign pension |
| `foreignPensions.repeat.longTerm` | Foreign pension · U.S. Social Security | U.S. Social Security only |
| `foreignPensions.repeat.exemptAmount` | Foreign pension · Tax treaty | Pensions other than U.S. Social Security |
| `foreignPensions.repeat.sourceExempt` | Foreign pension · Tax treaty | Other pension with a taxable part and foreign tax on income from the same country |
| `investmentExpenses.carryingCharges` | Investment expenses | Savings and investments selection |
| `investmentExpenses.interestExpenses` | Investment expenses | Savings and investments selection |
| `investmentExpenses.otherExpenses` | Investment expenses | Savings and investments selection |
| `investmentExpenses.meetsConditions` | Investment expenses | Savings and investments selection |
| `businessInvestmentLoss.grossLoss` | Business investment loss | Savings and investments selection |
| `businessInvestmentLoss.priorDeductions` | Business investment loss | Savings and investments selection |
| `businessInvestmentLoss.priorReductions` | Business investment loss | Savings and investments selection |
| `businessInvestmentLoss.election` | Business investment loss | Savings and investments selection |
| `businessInvestmentLoss.meetsConditions` | Business investment loss | Savings and investments selection |
| `capitalGains.dispositions.joint` | Capital gains and losses | Joint investments and the corresponding slip or amount |
| `capitalGains.dispositions.type` | Capital gains and losses | Savings and investments selection |
| `capitalGains.dispositions.proceeds` | Capital gains and losses | Savings and investments selection |
| `capitalGains.dispositions.adjustedCostBase` | Capital gains and losses | Savings and investments selection |
| `capitalGains.dispositions.outlaysAndExpenses` | Capital gains and losses | Savings and investments selection |
| `capitalGains.meetsConditions` | Capital gains and losses | Savings and investments selection |
| `rrsp.unusedContributions` | RRSP contributions | Savings and investments selection |
| `rrsp.contributionsMar4ToDec31of2025` | RRSP contributions | Savings and investments selection |
| `rrsp.contributionsJan1ToMar2of2026` | RRSP contributions | Savings and investments selection |
| `rrsp.deductionLimit` | RRSP contributions | Savings and investments selection |
| `rrsp.amountToDeduct` | RRSP contributions | Savings and investments selection |
| `rrspRepayments.hbpRequired` | HBP and LLP repayments | Savings and investments selection |
| `rrspRepayments.hbpDesignated` | HBP and LLP repayments | Savings and investments selection |
| `rrspRepayments.llpRequired` | HBP and LLP repayments | Savings and investments selection |
| `rrspRepayments.llpDesignated` | HBP and LLP repayments | Savings and investments selection |
| `t4rspSlips.repeat.box16` | T4RSP · RRSP income | Savings and investments selection |
| `t4rspSlips.repeat.box22` | T4RSP · RRSP income | Savings and investments selection |
| `t4rspSlips.repeat.box25` | T4RSP · RRSP income | Savings and investments selection |
| `t4rspSlips.repeat.box26` | T4RSP · RRSP income | Savings and investments selection |
| `t4rspSlips.repeat.box27` | T4RSP · RRSP income | Savings and investments selection |
| `t4rspSlips.repeat.box28` | T4RSP · RRSP income | Savings and investments selection |
| `t4rspSlips.repeat.box30` | T4RSP · RRSP income | Savings and investments selection |
| `t4rspSlips.repeat.spousal` | T4RSP · RRSP income | Partner and a T4RSP or T4RIF |
| `t4rspSlips.repeat.hasOtherAmounts` | T4RSP · RRSP income | Savings and investments selection |
| `t4rspSlips.repeat.meetsConditions` | T4RSP · RRSP income | Savings and investments selection |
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
| `t4aSlips.repeat.box016` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.box018` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.box020` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.box022` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.box024` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.box028` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.box042` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.box048` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.box105` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.box116` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.box124` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.box130` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.box131` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.hasOtherBoxes` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4aSlips.repeat.box018Plan` | T4A · Pension, awards and other income | Savings and investments selection |
| `t4rifSlips.repeat.box16` | T4RIF · Retirement income | Savings and investments selection |
| `t4rifSlips.repeat.box22` | T4RIF · Retirement income | Savings and investments selection |
| `t4rifSlips.repeat.box28` | T4RIF · Retirement income | Savings and investments selection |
| `t4rifSlips.repeat.spousal` | T4RIF · Retirement income | Partner and a T4RSP or T4RIF |
| `t4rifSlips.repeat.box24` | T4RIF · Retirement income | Spousal T4RIF |
| `cppElection.status` | CPP election | Savings and investments selection |
| `cppElection.receivedRetirementPensionAllYear` | CPP election | Savings and investments selection |
| `cppElection.month` | CPP election | Savings and investments selection |
| `farmLandSales.repeat.yearAcquired` | Farm land · The sale | Each parcel sold |
| `farmLandSales.repeat.proceeds` | Farm land · The sale | Each parcel sold |
| `farmLandSales.repeat.adjustedCostBase` | Farm land · The sale | Each parcel sold |
| `farmLandSales.repeat.outlaysAndExpenses` | Farm land · The sale | Each parcel sold |
| `farmLandSales.repeat.use` | Farm land · How the land was used | Each parcel sold |
| `farmLandSales.repeat.qualified` | Farm land · How the land was used | Each parcel sold |
| `farmLandSales.repeat.meetsConditions` | Farm land · Sale conditions | Each parcel sold |
| `farming.lossType` | Farming · T2042 | Farm loss classification |
| `farming.agriPrograms` | Farming · T2042 | Before farm entry |
| `farming.method` | Farming · T2042 | Farm outside AgriStability and AgriInvest |
| `farming.t4aReportedEarlier` | Farming · T2042 | Accrual method with T4A fees or commissions |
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
| `agriInvest.fund2` | AgriInvest withdrawals | Business and rental selection |
| `farmCca.days` | Farm depreciation and sales · Buildings and equipment | Business and rental selection |
| `farmCca.classes.class` | Farm depreciation and sales · Buildings and equipment | Business and rental selection |
| `farmCca.classes.openingUcc` | Farm depreciation and sales · Buildings and equipment | Business and rental selection |
| `farmCca.classes.additions` | Farm depreciation and sales · Buildings and equipment | Business and rental selection |
| `farmCca.classes.dispositions.landSale` | Farm depreciation · Land and ownership | Building sale · only parcel selected automatically |
| `farmCca.classes.dispositions.yearAcquired` | Farm depreciation · Land and ownership | Building sold with land |
| `farmCca.classes.dispositions.qualified` | Farm depreciation · Farm property test | Building sold with land |
| `farmCca.classes.dispositions.capitalCost` | Farm depreciation · Price and costs | Each building or equipment sale |
| `farmCca.classes.dispositions.proceeds` | Farm depreciation · Price and costs | Each building or equipment sale |
| `farmCca.classes.dispositions.sellingExpenses` | Farm depreciation · Price and costs | Each building or equipment sale |
| `farmCca.classes.hasPropertyAtYearEnd` | Farm depreciation · Year-end amounts | Each class |
| `farmCca.classes.claim` | Farm depreciation and sales · Buildings and equipment | Business and rental selection |
| `farmCca.classes.classCapitalCost` | Farm depreciation · Year-end amounts | Property kept, positive balance or additions and sale below cost |
| `farmCca.meetsConditions` | Farm depreciation and sales · Buildings and equipment | Business and rental selection |
| `selfEmployment.kind` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.sales` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.t4aReportedEarlier` | Sole owner · T2125 | Accrual method with T4A fees or commissions |
| `selfEmployment.commissionMethod` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.otherIncome` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.goodsSold.closingInventory` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.goodsSold.directWages` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.goodsSold.openingInventory` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.goodsSold.otherCosts` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.goodsSold.purchases` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.goodsSold.subcontracts` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.advertising` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.badDebts` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.delivery` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.fuel` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.insurance` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.interestAndBankCharges` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.management` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.meals` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.office` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.other` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.professionalFees` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.propertyTaxes` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.rent` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.repairs` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.salaries` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.supplies` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.taxesLicencesMemberships` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.travel` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.expenses.utilities` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.homeOffice.carriedForward` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.homeOffice.electricity` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.homeOffice.heat` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.homeOffice.insurance` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.homeOffice.maintenance` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.homeOffice.mortgageInterest` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.homeOffice.other` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.homeOffice.personalPart` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.homeOffice.propertyTaxes` | Sole owner · T2125 | Business and rental selection |
| `selfEmployment.meetsConditions` | Sole owner · T2125 | Business and rental selection |
| `businessVehicle.electricity` | Business vehicle | Business and rental selection |
| `businessVehicle.fuel` | Business vehicle | Business and rental selection |
| `businessVehicle.insurance` | Business vehicle | Business and rental selection |
| `businessVehicle.licence` | Business vehicle | Business and rental selection |
| `businessVehicle.maintenance` | Business vehicle | Business and rental selection |
| `businessVehicle.other` | Business vehicle | Business and rental selection |
| `businessVehicle.parking` | Business vehicle | Business and rental selection |
| `businessVehicle.supplementaryInsurance` | Business vehicle | Business and rental selection |
| `businessVehicle.businessKm` | Business vehicle | Business and rental selection |
| `businessVehicle.totalKm` | Business vehicle | Business and rental selection |
| `businessVehicle.interest.amount` | Business vehicle | Business and rental selection |
| `businessVehicle.interest.days` | Business vehicle | Business and rental selection |
| `businessVehicle.interest.vehicle` | Business vehicle | Business and rental selection |
| `businessVehicle.cca.class` | Business vehicle | Business and rental selection |
| `businessVehicle.cca.passenger` | Business vehicle | Business and rental selection |
| `businessVehicle.cca.openingUcc` | Business vehicle | Business and rental selection |
| `businessVehicle.cca.cost` | Business vehicle | Business and rental selection |
| `businessVehicle.cca.costBeforeTax` | Business vehicle | Business and rental selection |
| `businessVehicle.cca.days` | Business vehicle | Business and rental selection |
| `businessVehicle.cca.claim` | Business vehicle | Business and rental selection |
| `businessVehicle.lease.charges` | Business vehicle | Business and rental selection |
| `businessVehicle.lease.deductedBefore` | Business vehicle | Business and rental selection |
| `businessVehicle.lease.daysLeased` | Business vehicle | Business and rental selection |
| `businessVehicle.lease.listPrice` | Business vehicle | Business and rental selection |
| `businessVehicle.lease.year` | Business vehicle | Business and rental selection |
| `businessVehicle.meetsConditions` | Business vehicle | Business and rental selection |
| `businessCca.days` | Equipment depreciation and sales | Business and rental selection |
| `businessCca.classes.class` | Equipment depreciation and sales | Business and rental selection |
| `businessCca.classes.openingUcc` | Equipment depreciation and sales | Business and rental selection |
| `businessCca.classes.additions` | Equipment depreciation and sales | Business and rental selection |
| `businessCca.classes.dispositions.capitalCost` | Equipment depreciation and sales | Sale in this class · land and housing questions for buildings |
| `businessCca.classes.dispositions.proceeds` | Equipment depreciation and sales | Sale in this class · land and housing questions for buildings |
| `businessCca.classes.dispositions.sellingExpenses` | Equipment depreciation and sales | Sale in this class · land and housing questions for buildings |
| `businessCca.classes.hasPropertyAtYearEnd` | Equipment depreciation and sales | Business and rental selection |
| `businessCca.classes.claim` | Equipment depreciation and sales | Business and rental selection |
| `businessCca.meetsConditions` | Equipment depreciation and sales | Business and rental selection |
| `rentalIncome.grossRents` | Rental · Rent and ownership | Business and rental selection |
| `rentalIncome.otherIncome` | Rental · Rent and ownership | Business and rental selection |
| `rentalIncome.personalPortion` | Rental · Rent and ownership | Business and rental selection |
| `rentalIncome.expenses.advertising` | Rental · Operating or other rental expenses | Business and rental selection |
| `rentalIncome.expenses.insurance` | Rental · Operating or other rental expenses | Business and rental selection |
| `rentalIncome.expenses.interestAndBankCharges` | Rental · Operating or other rental expenses | Business and rental selection |
| `rentalIncome.expenses.management` | Rental · Operating or other rental expenses | Business and rental selection |
| `rentalIncome.expenses.office` | Rental · Operating or other rental expenses | Business and rental selection |
| `rentalIncome.expenses.other` | Rental · Operating or other rental expenses | Business and rental selection |
| `rentalIncome.expenses.professionalFees` | Rental · Operating or other rental expenses | Business and rental selection |
| `rentalIncome.expenses.propertyTaxes` | Rental · Operating or other rental expenses | Business and rental selection |
| `rentalIncome.expenses.repairs` | Rental · Operating or other rental expenses | Business and rental selection |
| `rentalIncome.expenses.salaries` | Rental · Operating or other rental expenses | Business and rental selection |
| `rentalIncome.expenses.travel` | Rental · Operating or other rental expenses | Business and rental selection |
| `rentalIncome.expenses.utilities` | Rental · Operating or other rental expenses | Business and rental selection |
| `rentalIncome.meetsConditions` | Rental · Rental conditions | Business and rental selection |
| `rentalIncome.ownershipPercent` | Rental · Rent and ownership | Business and rental selection |
| `rentalIncome.coOwnerExpenses` | Rental · Rent and ownership | Rental ownership below 100% |
| `rentalIncome.minimumTaxCarryingCharges` | Rental · Rental sales and depreciation | Business and rental selection |
| `rentalIncome.additionalProperties.grossRents` | Rental · Rent and ownership | Additional rental group |
| `rentalIncome.additionalProperties.otherIncome` | Rental · Rent and ownership | Additional rental group |
| `rentalIncome.additionalProperties.personalPortion` | Rental · Rent and ownership | Additional rental group |
| `rentalIncome.additionalProperties.expenses.advertising` | Rental · Operating or other rental expenses | Additional rental group |
| `rentalIncome.additionalProperties.expenses.insurance` | Rental · Operating or other rental expenses | Additional rental group |
| `rentalIncome.additionalProperties.expenses.interestAndBankCharges` | Rental · Operating or other rental expenses | Additional rental group |
| `rentalIncome.additionalProperties.expenses.management` | Rental · Operating or other rental expenses | Additional rental group |
| `rentalIncome.additionalProperties.expenses.office` | Rental · Operating or other rental expenses | Additional rental group |
| `rentalIncome.additionalProperties.expenses.other` | Rental · Operating or other rental expenses | Additional rental group |
| `rentalIncome.additionalProperties.expenses.professionalFees` | Rental · Operating or other rental expenses | Additional rental group |
| `rentalIncome.additionalProperties.expenses.propertyTaxes` | Rental · Operating or other rental expenses | Additional rental group |
| `rentalIncome.additionalProperties.expenses.repairs` | Rental · Operating or other rental expenses | Additional rental group |
| `rentalIncome.additionalProperties.expenses.salaries` | Rental · Operating or other rental expenses | Additional rental group |
| `rentalIncome.additionalProperties.expenses.travel` | Rental · Operating or other rental expenses | Additional rental group |
| `rentalIncome.additionalProperties.expenses.utilities` | Rental · Operating or other rental expenses | Additional rental group |
| `rentalIncome.additionalProperties.meetsConditions` | Rental · Rental conditions | Additional rental group |
| `rentalIncome.additionalProperties.ownershipPercent` | Rental · Rent and ownership | Additional rental group |
| `rentalIncome.additionalProperties.coOwnerExpenses` | Rental · Rent and ownership | Additional rental group |
| `rentalIncome.cca.classes.class` | Rental · Rental property class | Business and rental selection |
| `rentalIncome.cca.classes.openingUcc` | Rental · Rental property class | Business and rental selection |
| `rentalIncome.cca.classes.additions` | Rental · Rental property class | Business and rental selection |
| `rentalIncome.cca.classes.claim` | Rental · Year-end amounts | Business and rental selection |
| `rentalIncome.cca.classes.dispositions.yearAcquired` | Rental · Price and costs | Sale in this class · land and housing questions for buildings |
| `rentalIncome.cca.classes.dispositions.capitalCost` | Rental · Price and costs | Sale in this class · land and housing questions for buildings |
| `rentalIncome.cca.classes.dispositions.proceeds` | Rental · Price and costs | Sale in this class · land and housing questions for buildings |
| `rentalIncome.cca.classes.dispositions.sellingExpenses` | Rental · Price and costs | Sale in this class · land and housing questions for buildings |
| `rentalIncome.cca.classes.dispositions.meetsConditions` | Rental · Sale conditions | Sale in this class · land and housing questions for buildings |
| `rentalIncome.cca.classes.dispositions.land.adjustedCostBase` | Rental · Land and housing | Sale in this class · land and housing questions for buildings |
| `rentalIncome.cca.classes.dispositions.land.proceeds` | Rental · Land and housing | Sale in this class · land and housing questions for buildings |
| `rentalIncome.cca.classes.dispositions.land.sellingExpenses` | Rental · Land and housing | Sale in this class · land and housing questions for buildings |
| `rentalIncome.cca.classes.dispositions.housingUnit` | Rental · Land and housing | Sale in this class · land and housing questions for buildings |
| `rentalIncome.cca.classes.dispositions.held365Days` | Rental · Land and housing | Sale in this class · land and housing questions for buildings |
| `rentalIncome.cca.classes.dispositions.lifeEvents` | Rental · Land and housing | Sale in this class · land and housing questions for buildings |
| `rentalIncome.cca.classes.hasPropertyAtYearEnd` | Rental · Year-end amounts | Business and rental selection |
| `rentalIncome.cca.classes.rentalGroup` | Rental · Year-end amounts | Business and rental selection |
| `rentalIncome.cca.classes.classCapitalCost` | Rental · Year-end amounts | Business and rental selection |
| `rentalIncome.cca.landAdditions` | Rental · Year-end amounts | Business and rental selection |
| `rentalIncome.cca.meetsConditions` | Rental · Depreciation conditions | Business and rental selection |
| `partner.rdspIncome` | Spouse or common-law partner | Married or common-law |
| `partner.rdspRepayment` | Spouse or common-law partner | Married or common-law |
| `partner.netIncome` | Spouse or common-law partner | Married or common-law |
| `partner.claimPartnerAmount` | Spouse or common-law partner | Married or common-law |
| `partner.caregiver` | Spouse or common-law partner | Married or common-law |
| `partner.meetsConditions` | Spouse or common-law partner | Married or common-law |
| `partnerTransfers.taxableIncome` | Transfers from your partner | Family selection |
| `partnerTransfers.federal.childCaregiver` | Transfers from your partner | Family selection |
| `partnerTransfers.federal.ageAmount` | Transfers from your partner | Family selection |
| `partnerTransfers.federal.pensionIncomeAmount` | Transfers from your partner | Family selection |
| `partnerTransfers.federal.disabilityAmount` | Transfers from your partner | Family selection |
| `partnerTransfers.federal.tuitionTransferred` | Transfers from your partner | Family selection |
| `partnerTransfers.federal.basicPersonalAmount` | Transfers from your partner | Family selection |
| `partnerTransfers.federal.line96` | Transfers from your partner | Family selection |
| `partnerTransfers.federal.tuitionUsed` | Transfers from your partner | Family selection |
| `partnerTransfers.saskatchewan.dependentChildren` | Transfers from your partner | Family selection |
| `partnerTransfers.saskatchewan.ageAmount` | Transfers from your partner | Family selection |
| `partnerTransfers.saskatchewan.seniorSupplementary` | Transfers from your partner | Family selection |
| `partnerTransfers.saskatchewan.pensionIncomeAmount` | Transfers from your partner | Family selection |
| `partnerTransfers.saskatchewan.disabilityAmount` | Transfers from your partner | Family selection |
| `partnerTransfers.saskatchewan.basicPersonalAmount` | Transfers from your partner | Family selection |
| `partnerTransfers.saskatchewan.line31` | Transfers from your partner | Family selection |
| `partnerTransfers.saskatchewan.tuitionUsed` | Transfers from your partner | Family selection |
| `spousalPlan.received.contributions2023` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `spousalPlan.received.contributions2024` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `spousalPlan.received.contributions2025` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `spousalPlan.received.prior.attributed2023` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `spousalPlan.received.prior.attributed2024` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `spousalPlan.received.prior.available2021` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `spousalPlan.received.prior.available2022` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `spousalPlan.line10` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `spousalPlan.line21` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `spousalPlan.meetsConditions` | Spousal RRSP or RRIF · T2205 | Partner and spousal RRSP or RRIF selection |
| `pensionSplit.splitAmount` | Pension splitting · T1032 | Family selection |
| `pensionSplit.meetsConditions` | Pension splitting · T1032 | Family selection |
| `pensionSplit.role` | Pension splitting · T1032 | Family selection |
| `pensionSplit.monthsTogether` | Pension splitting · T1032 | Transferring partner |
| `pensionSplit.taxDeducted` | Pension splitting · T1032 | Receiving partner |
| `pensionSplit.pensionAmountFromSplit` | Pension splitting · T1032 | Receiving partner |
| `dependentChildren.repeat.netIncome` | Dependent children | Family selection |
| `dependentChildren.repeat.claim` | Dependent children | Family selection |
| `dependentChildren.repeat.disability.caregiverAmount` | Dependent children | Family selection |
| `dependentChildren.repeat.disability.transfer.careExpenses` | Dependent children | Family selection |
| `dependentChildren.repeat.disability.transfer.line98` | Dependent children | Family selection |
| `dependentChildren.repeat.disability.transfer.saskatchewanRow35` | Dependent children | Family selection |
| `dependentChildren.repeat.disability.transfer.taxableIncome` | Dependent children | Family selection |
| `dependentChildren.repeat.disability.meetsConditions` | Dependent children | Family selection |
| `childCare.childrenWithDisability` | Child care expenses | Family selection |
| `childCare.childrenBorn2019OrLater` | Child care expenses | Family selection |
| `childCare.childrenBorn2009To2018` | Child care expenses | Family selection |
| `childCare.expenses` | Child care expenses | Family selection |
| `childCare.otherPerson.netIncome` | Child care expenses | Family selection |
| `childCare.otherPerson.claimed` | Child care expenses | Family selection |
| `childCare.otherPerson.situation.weeks` | Child care expenses | Family selection |
| `childCare.otherPerson.situation.partTimeMonths` | Child care expenses | Family selection |
| `childCare.study.fullTimeWeeks` | Child care expenses | Child care and school attendance |
| `childCare.study.months` | Child care expenses | Child care and school attendance |
| `childCare.meetsConditions` | Child care expenses | Family selection |
| `otherDependants.repeat.tuitionTransferred` | Other dependants | Family selection |
| `otherDependants.repeat.medicalExpenses` | Other dependants | Family selection |
| `otherDependants.repeat.line109` | Other dependants | Family selection |
| `otherDependants.repeat.care.eligibleDependant.caregiver` | Other dependants | Family selection |
| `otherDependants.repeat.care.eligibleDependant.meetsConditions` | Other dependants | Family selection |
| `otherDependants.repeat.care.netIncome` | Other dependants | Family selection |
| `otherDependants.repeat.care.federalCaregiver` | Other dependants | Family selection |
| `otherDependants.repeat.care.saskatchewanAmount` | Other dependants | Family selection |
| `otherDependants.repeat.care.transfer.line98` | Other dependants | Family selection |
| `otherDependants.repeat.care.transfer.saskatchewanRow35` | Other dependants | Family selection |
| `otherDependants.repeat.care.transfer.taxableIncome` | Other dependants | Family selection |
| `otherDependants.repeat.care.meetsConditions` | Other dependants | Family selection |
| `adoptions.repeat.expenses` | Adoption expenses | Family selection |
| `adoptions.repeat.reimbursed` | Adoption expenses | Family selection |
| `adoptions.repeat.claimedByOtherParent` | Adoption expenses | Family selection |
| `adoptions.repeat.finalizedIn2025` | Adoption expenses | Family selection |
| `supportPayments.paid.total` | Support paid or received | Family selection |
| `supportPayments.paid.childSupport` | Support paid or received | Family selection |
| `supportPayments.received.total` | Support paid or received | Family selection |
| `supportPayments.received.childSupport` | Support paid or received | Family selection |
| `supportPayments.received.ownSupportDue` | Support paid or received | Family selection |
| `supportPayments.meetsConditions` | Support paid or received | Family selection |
| `disabilitySupports.paid` | Disability supports · T929 | Health selection |
| `disabilitySupports.reimbursed` | Disability supports · T929 | Health selection |
| `disabilitySupports.schoolWeeks` | Disability supports · T929 | Health selection |
| `disabilitySupports.meetsConditions` | Disability supports · T929 | Health selection |
| `disabilitySupports.otherEarnedIncome` | Disability supports · T929 | Health selection |
| `medicalExpenses.expenses` | Medical expenses | Health selection |
| `medicalExpenses.meetsConditions` | Medical expenses | Health selection |
| `medicalExpenses.wageLossPlanIncome` | Medical expenses | Health selection |
| `medicalExpenses.attendantOrFacilityCare` | Medical expenses | Health selection |
| `disabilityAmount.meetsConditions` | Disability amount for yourself | Health selection |
| `skFertility.expenses` | Saskatchewan fertility credit | Health selection |
| `skFertility.meetsConditions` | Saskatchewan fertility credit | Health selection |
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
| `homeSales.repeat.type` | Home sale · Ownership | One card per property sold |
| `homeSales.repeat.yearAcquired` | Home sale · Ownership | One card per property sold |
| `homeSales.repeat.proceeds` | Home sale · Price and costs | One card per property sold |
| `homeSales.repeat.adjustedCostBase` | Home sale · Price and costs | One card per property sold |
| `homeSales.repeat.outlaysAndExpenses` | Home sale · Price and costs | One card per property sold |
| `homeSales.repeat.meetsConditions` | Home sale · Sale conditions | One card per property sold |
| `homeSales.repeat.designatedYears` | Home sale · Principal residence | Principal residence years for a home or cottage |
| `homeSales.repeat.designationConfirmed` | Home sale · Residence conditions | Principal residence years for a home or cottage |
| `homeSales.repeat.held365Days` | Home sale · Time owned | Home first owned in 2024 or 2025 · events after No |
| `homeSales.repeat.lifeEvents` | Home sale · Time owned | Home first owned in 2024 or 2025 · events after No |
| `homeSales.repeat.spouseTransfer.kind` | Home sale · Ownership | Home or share transferred by a partner |
| `homeSales.repeat.spouseTransfer.yearTransferred` | Home sale · Transfer date | Home or share transferred by a partner |
| `homeSales.repeat.spouseTransfer.joint` | Home sale · Ownership | Home or share transferred by a partner |
| `homeSales.repeat.spouseTransfer.principalYears` | Home sale · Earlier residence years | Home or share transferred by a partner |
| `homeSales.repeat.spouseTransfer.rolloverConfirmed` | Home sale · Transfer conditions | Home or share transferred by a partner |
| `homeSales.repeat.spouseTransfer.adjustedCostBase` | Home sale · Price and costs | Home or share transferred by a partner |
| `homeSales.repeat.spouseTransfer.gainIsMine` | Home sale · Transfer date | Transfer during the partner’s lifetime |
| `homeBuyers.federal` | Home buyers’ amounts | Home selection |
| `homeBuyers.saskatchewan` | Home buyers’ amounts | Home selection |
| `homeBuyers.meetsFederalConditions` | Home buyers’ amounts | Home selection |
| `homeBuyers.meetsSaskatchewanConditions` | Home buyers’ amounts | Home selection |
| `homeAccessibility.expenses` | Home accessibility | Home selection |
| `homeAccessibility.claimedByOthers` | Home accessibility | Home selection |
| `homeAccessibility.meetsConditions` | Home accessibility | Home selection |
| `multigenerationalRenovations.repeat.expenses` | Multigenerational renovations | Home selection |
| `multigenerationalRenovations.repeat.reimbursed` | Multigenerational renovations | Home selection |
| `multigenerationalRenovations.repeat.claimedByOthers` | Multigenerational renovations | Home selection |
| `multigenerationalRenovations.repeat.meetsConditions` | Multigenerational renovations | Home selection |
| `skHomeRenovation.expenses` | Saskatchewan home renovation | Home selection |
| `skHomeRenovation.claimedByOthers` | Saskatchewan home renovation | Home selection |
| `skHomeRenovation.allFamilyMembers65OrOlder` | Saskatchewan home renovation | Home selection |
| `skHomeRenovation.meetsConditions` | Saskatchewan home renovation | Home selection |
| `tuition.canadianFees` | Tuition and Canada training credit · T2202 | School selection |
| `tuition.foreignFees` | Tuition and Canada training credit · T2202 | School selection |
| `tuition.trainingCreditClaimed` | Tuition and Canada training credit · T2202 | School selection |
| `tuition.trainingCreditLimit` | Tuition and Canada training credit · T2202 | School selection |
| `tuition.transferredOut` | Tuition and Canada training credit · T2202 | School selection |
| `tuition.unusedFederal` | Tuition and Canada training credit · T2202 | School selection |
| `tuition.unusedSaskatchewan` | Tuition and Canada training credit · T2202 | School selection |
| `tuition.monthsPartTime` | Tuition and Canada training credit · T2202 | School selection |
| `tuition.monthsFullTime` | Tuition and Canada training credit · T2202 | School selection |
| `tuition.disabilityOrImpairment` | Tuition and Canada training credit · T2202 | School selection |
| `tuition.livedInSaskatchewanAtEndOf2024` | Tuition and Canada training credit · T2202 | School selection |
| `scholarships.fullTimeExempt` | Scholarships and bursaries · T4A box 105 | School selection |
| `scholarships.partTimeAwards` | Scholarships and bursaries · T4A box 105 | School selection |
| `scholarships.partTimeCosts` | Scholarships and bursaries · T4A box 105 | School selection |
| `scholarships.meetsConditions` | Scholarships and bursaries · T4A box 105 | School selection |
| `donations.charities` | Donations and gifts | Giving selection |
| `donations.ecologicalAndCultural` | Donations and gifts | Giving selection |
| `donations.ecologicalFeb2014To2015` | Donations and gifts | Giving selection |
| `donations.foreignUniversities` | Donations and gifts | Giving selection |
| `donations.governments` | Donations and gifts | Giving selection |
| `donations.unitedNationsAndForeignCharities` | Donations and gifts | Giving selection |
| `politicalContributions.federal` | Political contributions | Giving selection |
| `politicalContributions.saskatchewan` | Political contributions | Giving selection |
| `benefits.stable` | Child and groceries benefits | First benefit question |
| `benefits.ccb` | Child and groceries benefits | For each listed child |
| `benefits.cgeb` | Child and groceries benefits | For each listed child |
| `benefits.newcomerInfo` | Child and groceries benefits | Groceries benefit requested |
| `benefits.partnerSplitIncome` | Child and groceries benefits | Partner and either benefit |
| `benefits.cgebPartner` | Child and groceries benefits | Partner and groceries benefit |
| `benefits.under19Exception` | Child and groceries benefits | Single, groceries benefit, age exception |
| `benefits.children.birthYear` | Child and groceries benefits | For each listed child |
| `benefits.children.birthMonth` | Child and groceries benefits | For each listed child |
| `benefits.children.sharedCustody` | Child and groceries benefits | For each listed child |
| `benefits.children.ccb` | Child and groceries benefits | For each listed child |
| `benefits.children.cgeb` | Child and groceries benefits | For each listed child |
| `benefits.children.disabilityTaxCredit` | Child and groceries benefits | Child included for child benefit |
| `benefits.children.birthdayOnFirst` | Child and groceries benefits | Child turning 19 in a payment month |
| `canadaWorkersBenefit.partner.isEligibleSpouse` | Canada workers benefit · RC210 | Government benefits selection |
| `canadaWorkersBenefit.partner.workingIncome` | Canada workers benefit · RC210 | Government benefits selection |
| `canadaWorkersBenefit.partner.hasDisabilityTaxCredit` | Canada workers benefit · RC210 | Government benefits selection |
| `canadaWorkersBenefit.partner.advancedBasic` | Canada workers benefit · RC210 | Government benefits selection |
| `canadaWorkersBenefit.hasEligibleDependant` | Canada workers benefit · RC210 | Government benefits selection |
| `canadaWorkersBenefit.includeExemptIncome` | Canada workers benefit · RC210 | Government benefits selection |
| `canadaWorkersBenefit.claimBasic` | Canada workers benefit · RC210 | Government benefits selection |
| `canadaWorkersBenefit.claimDisabilitySupplement` | Canada workers benefit · RC210 | Government benefits selection |
| `canadaWorkersBenefit.meetsConditions` | Canada workers benefit · RC210 | Government benefits selection |
| `canadaWorkersBenefit.advancedBasic` | Canada workers benefit · RC210 | Government benefits selection |
| `canadaWorkersBenefit.advancedDisability` | Canada workers benefit · RC210 | Government benefits selection |
| `t4aOas.box18` | T4A(OAS) · Old age security | Government benefits selection |
| `t4aOas.box20` | T4A(OAS) · Old age security | Government benefits selection |
| `t4aOas.box21` | T4A(OAS) · Old age security | Government benefits selection |
| `t4aOas.box22` | T4A(OAS) · Old age security | Government benefits selection |
| `t4aP.box14` | T4A(P) · CPP benefits | Government benefits selection |
| `t4aP.box15` | T4A(P) · CPP benefits | Government benefits selection |
| `t4aP.box16` | T4A(P) · CPP benefits | Government benefits selection |
| `t4aP.box18` | T4A(P) · CPP benefits | Government benefits selection |
| `t4aP.box19` | T4A(P) · CPP benefits | Government benefits selection |
| `t4aP.box20` | T4A(P) · CPP benefits | Government benefits selection |
| `t4aP.box22` | T4A(P) · CPP benefits | Government benefits selection |
| `t4eSlips.repeat.box14` | T4E · Employment insurance | Government benefits selection |
| `t4eSlips.repeat.box15` | T4E · Employment insurance | Government benefits selection |
| `t4eSlips.repeat.box17` | T4E · Employment insurance | Government benefits selection |
| `t4eSlips.repeat.box20` | T4E · Employment insurance | Government benefits selection |
| `t4eSlips.repeat.box22` | T4E · Employment insurance | Government benefits selection |
| `t4eSlips.repeat.box23` | T4E · Employment insurance | Government benefits selection |
| `t4eSlips.repeat.box33` | T4E · Employment insurance | Government benefits selection |
| `t4eSlips.repeat.box37` | T4E · Employment insurance | Government benefits selection |
| `t4eSlips.repeat.box7` | T4E · Employment insurance | Government benefits selection |
| `t4eSlips.repeat.hasStoppingBoxes` | T4E · Employment insurance | Government benefits selection |
| `t5007Slips.repeat.box10` | T5007 · Workers’ compensation and social assistance | Government benefits selection |
| `t5007Slips.repeat.box11` | T5007 · Workers’ compensation and social assistance | Government benefits selection |
| `t5007Slips.repeat.box11NeedsReview` | T5007 · Workers’ compensation and social assistance | Government benefits selection |
| `netCapitalLosses.available` | Net capital losses of other years | Past years selection |
| `netCapitalLosses.claimed` | Net capital losses of other years | Past years selection |
| `netCapitalLosses.meetsConditions` | Net capital losses of other years | Past years selection |
| `nonCapitalLosses.available` | Non-capital losses of other years | Past years selection |
| `nonCapitalLosses.claimed` | Non-capital losses of other years | Past years selection |
| `nonCapitalLosses.meetsConditions` | Non-capital losses of other years | Past years selection |
| `nonCapitalLosses.rentalOrResource` | Non-capital losses of other years | Past years selection |
| `rdspRepayment.amount` | Disability savings plan repayments | Past years selection |
| `rdspRepayment.meetsConditions` | Disability savings plan repayments | Past years selection |
| `restrictedFarmLosses.available` | Restricted farm losses | Past years selection |
| `restrictedFarmLosses.claimed` | Restricted farm losses | Past years selection |
| `restrictedFarmLosses.meetsConditions` | Restricted farm losses | Past years selection |
| `restrictedFarmLosses.rentalOrResource` | Restricted farm losses | Past years selection |
| `minimumTaxCarryover.available` | Minimum tax from previous years · T691 | Past years selection |
| `minimumTaxCarryover.from2018` | Minimum tax from previous years · T691 | Past years selection |
| `minimumTaxCarryover.claimed` | Minimum tax from previous years · T691 | Past years selection |
| `minimumTaxCarryover.meetsConditions` | Minimum tax from previous years · T691 | Past years selection |
| `medicalExpenses.wageLossPlanIncome` | Disability supports · T929 | T4 pay without a separate medical expenses screen |
| `medicalExpenses.expenses` | Disability supports · T929 | T4 pay without a separate medical expenses screen |
| `questions.livedOutsideSaskatchewanAtEndOf2024` | About you | Before the picker |
| `questions.employmentIncomeNotOnT4` | Last checks · Pay missing from slips | Everyone |
| `questions.otherIncome` | Last checks · Other income | Everyone |
| `questions.indianActExemptIncome` | Last checks · Other income | Everyone |
| `questions.otherDeductions` | Last checks · Other claims | Everyone |
| `questions.otherFederalCredits` | Last checks · Other claims | Everyone |
| `questions.saskatchewanCredits` | Last checks · Other claims | Everyone |
| `questions.bankruptcy` | Last checks · Changes during the year | Everyone |
| `questions.diedIn2025` | Last checks · Changes during the year | Everyone |
| `questions.employerPrpp` | Last checks · Your employer | T4 · Employment income or Other work payments, wage replacement or special deductions |
| `questions.pensionContributionsNotInBox20` | Last checks · Your employer | T4 · Employment income or Other work payments, wage replacement or special deductions |
| `questions.wageLossReplacement` | Last checks · Work payments | Other work payments, wage replacement or special deductions or Tips and occasional earnings or Wage-loss replacement plan |
| `questions.otherLine10400Income` | Last checks · Work payments | Other work payments, wage replacement or special deductions or Tips and occasional earnings or Wage-loss replacement plan |
| `questions.securityOptions` | Last checks · Work deductions | Other work payments, wage replacement or special deductions or Other deductions, losses or credits, including Saskatchewan credits or Deferred stock options · T1212 or T4 stock option boxes |
| `questions.employmentExpenses` | Last checks · Expenses for your job | Employment expenses · T777 |
| `questions.gstHstRebate` | Last checks · GST/HST rebate | Employee GST/HST rebate |
| `questions.selfEmployment` | Last checks · Business income | Sole owner · T2125 or Farming · T2042 |
| `questions.rentalExceptions` | Last checks · Rental income | Rental income, co-ownership and sales · T776 |
| `questions.oldAgeSecurity` | Last checks · Old age security | T4A(OAS) · Old age security or Other pensions, retirement plans, transfers or withdrawals |
| `questions.cppBenefits` | Last checks · Canada Pension Plan | T4A(P) · CPP benefits or Other pensions, retirement plans, transfers or withdrawals |
| `questions.pensionIncome` | Last checks · Pension payments | T4A · Pension, awards and other income or T4RIF · Retirement income or Pension splitting · T1032 or Foreign pensions and U.S. Social Security or Other pensions, retirement plans, transfers or withdrawals |
| `questions.rrifExceptions` | Last checks · Retirement funds | T4RIF · Retirement income or Other pensions, retirement plans, transfers or withdrawals |
| `questions.cppPensionStarted` | Last checks · CPP and work | work income and T4A(P) · CPP benefits or work income and Other pensions, retirement plans, transfers or withdrawals |
| `questions.cppDisabilityPension` | Last checks · CPP and work | work income and T4A(P) · CPP benefits or work income and Other pensions, retirement plans, transfers or withdrawals |
| `questions.cpt30ElectionOrRevocation` | Last checks · CPP choices | CPP election or work income and Other pensions, retirement plans, transfers or withdrawals |
| `questions.cpt20Election` | Last checks · CPP choices | CPP election or work income and Other pensions, retirement plans, transfers or withdrawals |
| `questions.fhsaActivity` | Last checks · First home savings account | FHSA opening, contributions and withdrawals · T4FHSA or Other pensions, retirement plans, transfers or withdrawals |
| `questions.rrspTransfer` | Last checks · Retirement savings | RRSP contributions or Other pensions, retirement plans, transfers or withdrawals |
| `questions.excessRrspContributions` | Last checks · Retirement savings | RRSP contributions or Other pensions, retirement plans, transfers or withdrawals |
| `questions.rrspWithdrawals` | Last checks · RRSP withdrawals | T4RSP · RRSP income or RRSP contributions or Other pensions, retirement plans, transfers or withdrawals |
| `questions.rrspContributionsBeforeWithdrawal` | Last checks · RRSP withdrawals | T4RSP · RRSP income or RRSP contributions or Other pensions, retirement plans, transfers or withdrawals |
| `questions.hbpOrLlpActivity` | Last checks · Home or education plans | HBP and LLP repayments or T4RSP · RRSP income or Other pensions, retirement plans, transfers or withdrawals |
| `questions.hbpLlpRepaymentDetails` | Last checks · Plan repayments | HBP and LLP repayments |
| `questions.otherInvestmentIncome` | Last checks · Investment income | investments |
| `questions.interestFromPrivateDebtor` | Last checks · Investment income | investments |
| `questions.familyTransferInterest` | Last checks · Investment income | investments |
| `questions.limitedPartnership` | Last checks · Partnerships | T5013 · Partnership income and losses or Other investments, partnerships, foreign income or property |
| `questions.foreignIncomeTax` | Last checks · Foreign amounts | Foreign income and tax or Foreign pensions and U.S. Social Security or foreign investment boxes or Other investments, partnerships, foreign income or property |
| `questions.foreignPropertyReporting` | Last checks · Foreign amounts | Foreign income and tax or Foreign pensions and U.S. Social Security or foreign investment boxes or Other investments, partnerships, foreign income or property |
| `questions.dividends` | Last checks · Dividends | dividends or Other investments, partnerships, foreign income or property |
| `questions.dividendType` | Last checks · Dividends | dividends or Other investments, partnerships, foreign income or property |
| `questions.sharedDividends` | Last checks · Dividends | dividends or Other investments, partnerships, foreign income or property |
| `questions.familyDividendTransfers` | Last checks · Dividends from family or business | dividends or Other investments, partnerships, foreign income or property |
| `questions.relatedBusinessDividends` | Last checks · Dividends from family or business | dividends or Other investments, partnerships, foreign income or property |
| `questions.minorT5Dividends` | Last checks · Dividends for a minor | under 18 and T5 dividends |
| `questions.capitalGains` | Last checks · Sales of investments | Capital gains and losses or Farm land sales and capital gains deduction or T3 · Trust income or T5 box 18 or T5013 box 151 or Other investments, partnerships, foreign income or property |
| `questions.capitalGainsSplitIncome` | Last checks · Sales of investments | Capital gains and losses or Farm land sales and capital gains deduction or T3 · Trust income or T5 box 18 or T5013 box 151 or Other investments, partnerships, foreign income or property |
| `questions.capitalGainsDeduction` | Last checks · Sales of investments | Capital gains and losses or Farm land sales and capital gains deduction or T3 · Trust income or T5 box 18 or T5013 box 151 or Other investments, partnerships, foreign income or property |
| `questions.lossesOfOtherYears` | Last checks · Losses from other years | Net capital losses of other years or Non-capital losses of other years or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.explorationExpenses` | Last checks · Investment deductions | Other investments, partnerships, foreign income or property or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.investmentTaxCredit` | Last checks · Investment credits | Other investments, partnerships, foreign income or property or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.labourSponsoredFunds` | Last checks · Investment credits | Other investments, partnerships, foreign income or property or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.skMineralExploration` | Last checks · Investment credits | Other investments, partnerships, foreign income or property or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.partXii2Credit` | Last checks · Trust credits | T3 · Trust income or Special taxes, prior minimum tax or split income |
| `questions.splitIncome` | Last checks · Split income | Special taxes, prior minimum tax or split income or dividends or Capital gains and losses |
| `questions.splitIncomeReserve` | Last checks · Split income | Special taxes, prior minimum tax or split income or dividends or Capital gains and losses |
| `questions.minimumTaxExceptions` | Last checks · Minimum tax | Special taxes, prior minimum tax or split income or Home, cottage and land sales · T2091 or Farm land sales and capital gains deduction or Capital gains and losses or Rental income, co-ownership and sales · T776 or Equipment depreciation and sales or Minimum tax from previous years · T691 or Business investment loss or Donations and gifts |
| `questions.specialTaxes` | Last checks · Other taxes | Special taxes, prior minimum tax or split income |
| `questions.journalismLabour` | Last checks · Other credits | Other deductions, losses or credits, including Saskatchewan credits |
| `questions.farmersFuelCharge` | Last checks · Farm fuel charges | Farming · T2042 or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.benefitsOutsideSlips` | Last checks · Other benefit income | Other government payments or repayments or T4E · Employment insurance or T5007 · Workers’ compensation and social assistance |
| `questions.rdspIncome` | Last checks · Disability savings | Other government payments or repayments or Other investments, partnerships, foreign income or property or Disability savings plan repayments or T4A box 131 |
| `questions.universalChildCareBenefit` | Last checks · Child payments | Dependent children |
| `questions.childInfirmity` | Last checks · Child disability and age | eligible dependant claim for a child or child disability claim |
| `questions.sharedCustodyDisagreement` | Last checks · Child claims | Saskatchewan child claim or eligible dependant claim for a child or eligible dependant for the workers benefit |
| `questions.childSupportPayable` | Last checks · Support for a child | eligible dependant claim for a child |
| `questions.childAmountExceptions` | Last checks · Saskatchewan child amount | Saskatchewan child claim |
| `questions.childCareOvernight` | Last checks · Child care | Child care expenses |
| `questions.childCareDisability` | Last checks · Child care | Child care expenses |
| `questions.childCareAbroad` | Last checks · Child care | Child care expenses |
| `questions.childCareStudy` | Last checks · Child care and school | Child care expenses |
| `questions.supportPaid` | Last checks · Support payments | Support paid or received |
| `questions.supportReceived` | Last checks · Support payments | Support paid or received |
| `questions.disabilityAmount` | Last checks · Claims for dependants | Other dependants or Dependent children |
| `questions.medicalExpensesForOthers` | Last checks · Claims for dependants | Other dependants or Dependent children |
| `questions.tuitionTransferredToYou` | Last checks · Tuition from a dependant | Other dependants |
| `questions.tuitionEligibilityUncertain` | Last checks · School fees | Tuition and Canada training credit · T2202 |
| `questions.skGraduateRetention` | Last checks · Saskatchewan graduates | Tuition and Canada training credit · T2202 or Other deductions, losses or credits, including Saskatchewan credits |
| `questions.scholarships` | Last checks · Student awards | Scholarships and bursaries · T4A box 105 or T4A box 105 or Other work payments, wage replacement or special deductions |
| `questions.donations` | Last checks · Gifts | Donations and gifts or T4 box 46 |
| `questions.partnerApart` | Last checks · Your relationship | Spouse or common-law partner |
| `questions.partnerNonResident` | Last checks · Your relationship | Spouse or common-law partner |
| `questions.partnerInfirmity` | Last checks · Care for your partner | partner caregiver claim |
| `questions.partnerTransferProvince` | Last checks · Transfers from your partner | Transfers from your partner |
| `questions.partnerTransferChildren` | Last checks · Children and transfers | Transfers from your partner and Dependent children |
| `questions.otherPersonSplitIncome` | Last checks · Income of someone you support | partner claim or Dependent children or Other dependants |
| `questions.partnerMedicalAdjustments` | Last checks · Your partner’s income | Spouse or common-law partner and Medical expenses or Spouse or common-law partner and Child and groceries benefits |
| `questions.partnerSocialAssistance` | Last checks · Social assistance | Spouse or common-law partner and T5007 · Workers’ compensation and social assistance or Spouse or common-law partner and Other government payments or repayments |
| `questions.partnerPlanContributions` | Last checks · Your partner’s plans | Spouse or common-law partner and RRSP contributions or Spouse or common-law partner and Other pensions, retirement plans, transfers or withdrawals |
| `questions.spousalPlanIncome` | Last checks · Spousal plans | Spouse or common-law partner and T4RSP · RRSP income or Spouse or common-law partner and T4RIF · Retirement income or Spouse or common-law partner and Other pensions, retirement plans, transfers or withdrawals |
| `questions.partnerInvestments` | Last checks · Your partner’s investments | Spouse or common-law partner and investments |
| `questions.partnerReceipts` | Last checks · Shared receipts | Spouse or common-law partner and Donations and gifts or Spouse or common-law partner and T4 box 46 or Spouse or common-law partner and Political contributions |
| `questions.cwbPartnerDied` | Last checks · Workers benefit for couples | Spouse or common-law partner and Canada workers benefit · RC210 |
| `questions.cwbPartnerExemptIncome` | Last checks · Workers benefit for couples | Spouse or common-law partner and Canada workers benefit · RC210 |
| `questions.cwbBox10Choice` | Last checks · Workers benefit for couples | Spouse or common-law partner and Canada workers benefit · RC210 |
