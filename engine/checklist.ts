// What to check or add before relying on the estimate. Nothing here changes a number.
import { QUESTIONS } from './input/scope';
import { ADULT_AGE } from './input/sections/disabilityAmount';
import { seniorBirthYear, turningSeventyOne } from './input/sections/seniors';
import { hasRrspAmount } from './input/sections/t4rsp';
import type { SupportedTaxInput, Warning } from './input/types';
import { formatDollars, ZERO, type Cents } from './money';

export type ChecklistItem = {
  readonly code: string;
  readonly message: string;
  readonly cra: string | null; // the CRA line or form; null when the item is about one entry
  readonly field: string | null; // the entry to look at, such as "t4Slips[0].box22"
};

type ChecklistInputs = {
  readonly input: SupportedTaxInput;
  readonly warnings: readonly Warning[];
  readonly netIncomeBeforeAdjustments: Cents; // T1 line 23400
  readonly disabilitySupportsDeduction?: Cents | undefined;
  readonly childCareDeduction?: Cents | undefined;
  readonly childCareStudyApplied?: boolean;
  readonly rrspCarryforward: Cents | null; // Schedule 7 Part D line 23
  readonly businessCarryforward?: Cents; // T2125 or T2042 amount 7O, or T1163 line 9934
  readonly homeOfficeCarryforward: Cents | null; // T777 line 55
  readonly scholarshipBasic: Cents | null; // basic exemption when line 13010 is taxable
  readonly hasEquipmentRecapture?: boolean;
  readonly hasNetCapitalLoss: boolean; // Schedule 3 line 19900
  readonly unusedForeignTax?: boolean;
  readonly owes: boolean;
  readonly estimatedCgeb?: boolean;
};

export function buildChecklist({
  input, warnings, hasEquipmentRecapture, estimatedCgeb, unusedForeignTax, disabilitySupportsDeduction, childCareDeduction, childCareStudyApplied, businessCarryforward, netIncomeBeforeAdjustments, rrspCarryforward, homeOfficeCarryforward, scholarshipBasic, hasNetCapitalLoss, owes,
}: ChecklistInputs): readonly ChecklistItem[] {
  const equipmentNote = input.farming ? 'FARM_CCA_BALANCES' : 'BUSINESS_CCA_BALANCES';
  const items: ChecklistItem[] = warnings.map(({ code, message, field }) => ({
    code, message: code === equipmentNote && hasEquipmentRecapture
      ? message + ' Check whether you can defer any recapture for replacement property.' : message,
    field, cra: null,
  }));

  const withdrawals = input.fhsa?.withdrawals;
  if (withdrawals?.slips.some(slip => slip.box20)) {
    // The age limit can end participation before the year following the first withdrawal.
    const endsThisYear = input.birthYear === turningSeventyOne || withdrawals.firstQualifyingIn2024;
    items.push({
      code: 'FHSA_CLOSE', cra: 'Schedule 15, Step 4', field: 'fhsa.withdrawals.slips',
      message: endsThisYear
        ? 'Your FHSA participation period ended on December 31, 2025. The value of anything left in your FHSAs on that date counts as income. Check box 26.'
        : 'If this was your first qualifying withdrawal, close your FHSAs by December 31, 2026. The value of anything left in them on that date counts as income.',
    });
  }

  if (unusedForeignTax) {
    items.push({
      code: 'FOREIGN_TAX_UNUSED', cra: 'T1 line 23200 and Form T2209', field: 'foreignIncome',
      message: input.foreignPensions.some(p => p.eligibleTax)
        ? 'Some foreign tax was left out of your credits. Check with the CRA whether any unused tax on direct investments, T5 slips or T5013 box 171 qualifies for line 23200. Leave out pension tax and T3 box 34. BrightTax did not claim this deduction.'
        : input.t5013Slips.some(s => s.foreign.some(f => f.box171))
        ? 'Some foreign tax was left out of your credits. Check with the CRA whether you can deduct any unused tax, including T5013 box 171, on line 23200. Exclude tax in T3 box 34. BrightTax did not claim this deduction.'
        : input.t3Slips.some(slip => slip.box34)
        ? 'Some foreign tax was left out of your credits. Check whether you can deduct any unused tax from T5 slips or direct investments on line 23200. Exclude tax in T3 box 34. BrightTax did not claim this deduction.'
        : 'Some foreign tax was left out of your credits. You may be able to deduct part of it on line 23200, including tax above the 15% limit. BrightTax did not claim this deduction. Check it before filing.',
    });
  }
  if (input.questions.foreignPropertyReporting) {
    const { code, cra, message } = QUESTIONS.foreignPropertyReporting;
    items.push({ code, cra, message, field: 'questions.foreignPropertyReporting' });
  }

  const supports = input.disabilitySupports;
  if (supports && disabilitySupportsDeduction !== undefined) {
    items.push({ code: 'DISABILITY_SUPPORTS_RECORDS', field: 'disabilitySupports', cra: 'Form T929',
      message: 'Keep Form T929 and your receipts. Compare a medical expense claim or a split if the costs qualify for both. Count each dollar once.' });
    if (supports.otherEarnedIncome) {
      items.push({ code: 'DISABILITY_SUPPORTS_INCOME', field: 'disabilitySupports.otherEarnedIncome', cra: 'Form T929, line 4',
        message: 'Line 4 of your own Form T929 also needs any program support, earnings supplements or COVID-19 payments that count as earned income. Add them to line 4 and rework the lines that use it. Line 12 and your deduction stay the same, because your costs are already within the limit.' });
    }
    if (disabilitySupportsDeduction < supports.paid - supports.reimbursed) {
      items.push({ code: 'DISABILITY_SUPPORTS_LIMIT', field: 'disabilitySupports', cra: 'Form T929, line 12',
        message: 'The income limit left some disability support costs unused. You cannot carry them forward. Check whether the unused part qualifies as a medical expense.' });
    }
    if (disabilitySupportsDeduction && input.taxYear - input.birthYear < ADULT_AGE) {
      items.push({ code: 'DISABILITY_SUPPORTS_CARE', field: 'disabilitySupports', cra: 'T1 lines 31600 and 31800',
        message: 'If you deducted attendant care, tell anyone claiming your unused disability amount how much of line 21500 was for care after limits. It can reduce the supplement for children.' });
    }
  }

  // Schedule 11 months and award exemptions do not establish T778 enrolment or shared dates.
  if (input.childCare?.expenses && !input.questions.childCareStudy &&
    (input.tuition?.monthsFullTime || input.tuition?.monthsPartTime || input.scholarships?.fullTimeExempt || input.scholarships?.partTimeAwards)) {
    items.push({ code: 'CHILD_CARE_STUDY', field: 'questions.childCareStudy', cra: 'Form T778, Part D',
      message: 'You entered study months or a scholarship. Part D of Form T778 may allow more child care expenses if you chose no other person. It may also apply if your net income was higher than the other person’s and you were both in school at the same time. If either fits, check your 2025 school records and answer yes to the study question. Otherwise, make no change.' });
  }

  if (input.childCare && childCareDeduction !== undefined && childCareDeduction < input.childCare.expenses) {
    const other = input.childCare.otherPerson;
    const higher = other && netIncomeBeforeAdjustments + childCareDeduction > other.netIncome;
    let message = 'The deduction is less than the costs entered. Check the child counts and earned income on Form T778. Check line 8 only if you entered someone with higher net income.';
    if (childCareStudyApplied) {
      message = 'Part D of Form T778 leaves some child care costs unused. Check your school dates and the limits on lines 18 to 23.'
        + (higher ? ' Check both forms. The other person may be able to claim some of the rest.' : '');
    } else if (higher && !other.situation.weeks && !other.situation.partTimeMonths) {
      message = 'You have the higher net income and no qualifying weeks or months in Part C. Your deduction is zero. Did the person you entered live with you at some point in 2025 and again in the first 60 days of 2026? If yes, they may be able to claim. If no, remove them and check your costs.';
    } else if (!higher && other?.claimed && !childCareDeduction) {
      message = 'The claim on line 8 of Form T778 already uses your limit. Your deduction is zero. Check that the person you entered lived with you at some point in 2025 and again in the first 60 days of 2026.';
    } else if (higher) {
      message = 'Part C allows less than the costs entered. Check that you lived together at some point in 2025 and again in the first 60 days of 2026. If so, check both copies of Form T778. The other person may be able to claim some of the rest.';
    }
    items.push({ code: 'CHILD_CARE_LIMIT', field: 'childCare', cra: 'Form T778', message });
  }

  // 5000-D1 page 6 row 3. The other person's line 21400 may cover a child who is not listed here.
  const transfers = input.dependentChildren.map(child => child.disability?.transfer);
  const otherCare = input.childCare?.otherPerson?.claimed;
  if (otherCare && childCareDeduction !== undefined && transfers.length && transfers.every(Boolean)
    && transfers.reduce((sum, t) => sum + BigInt(t!.careExpenses), 0n) < BigInt(childCareDeduction) + BigInt(otherCare)) {
    items.push({
      code: 'CHILD_DISABILITY_CARE', cra: '5000-D1 page 6, row 3', field: 'dependentChildren',
      message: 'The person you entered for child care made a claim on line 21400. Check that each child’s care expenses here include any part of that claim for that child, counted once. Leave out amounts for other children.',
    });
  }

  input.t4Slips.forEach((slip, index) => {
    if (slip.box14 > ZERO && slip.box22 === ZERO) {
      items.push({
        code: 'NO_TAX_DEDUCTED', cra: 'T1 line 43700', field: `t4Slips[${index}].box22`,
        message: 'No income tax is entered for this slip. Check box 22.',
      });
    }
  });
  items.push({
    code: 'ALL_T4_SLIPS', cra: 'T1 line 10100', field: 't4Slips',
    message: 'Check that you entered a T4 from every employer you had in 2025.',
  });
  if (scholarshipBasic !== null && !input.scholarships?.fullTimeExempt && !input.scholarships?.partTimeAwards) {
    items.push({
      code: 'SCHOLARSHIP_EXEMPTION', cra: 'T1 line 13010', field: 'scholarships',
      message: `Only the basic ${formatDollars(scholarshipBasic)} exemption was used for your box 105 awards. If an award supported your studies as a qualifying student in 2024, 2025 or 2026, more of it may be exempt. Enter any full-time and part-time award amounts.`,
    });
  }
  if (input.rrspRepayments?.hbpRequired && input.t4rspSlips.some(s => s.box27)) {
    items.push({
      code: 'HBP_WITHDRAWAL_AND_REPAYMENT', cra: 'Schedule 7 Parts B and E', field: 'rrspRepayments.hbpRequired',
      message: 'Check your HBP withdrawal and required repayment. To participate again in 2025, your HBP balance had to be zero on January 1, 2025.',
    });
  }
  if (input.rrspRepayments?.llpRequired && input.t4rspSlips.some(s => s.box25)) {
    items.push({
      code: 'LLP_WITHDRAWAL_AND_REPAYMENT', cra: 'Schedule 7 Parts B and E', field: 'rrspRepayments.llpRequired',
      message: 'Check your LLP withdrawal and required repayment. You cannot make another withdrawal for the same period of participation once repayments are due.',
    });
  }
  if (input.birthYear <= seniorBirthYear) items.push({
    code: 'GIS_RENEWAL', cra: '5000-G, Who has to file a return', field: null,
    message: 'File a 2025 return if you want to begin or continue receiving the Guaranteed Income Supplement (GIS).',
  });
  if (input.rrsp === null && input.birthYear <= turningSeventyOne) {
    items.push({
      code: 'NO_RRSP', cra: 'Schedule 7; T1 line 20800', field: 'rrsp',
      message: input.birthYear === turningSeventyOne
        ? 'Check for unused contributions and contributions from March 4 to December 31, 2025. You cannot contribute to your own RRSP after the year you turn 71.'
        : 'Check for unused contributions from earlier years. You may still be able to deduct them within your RRSP deduction limit.',
    });
  } else if (input.rrsp === null) {
    items.push({
      code: 'NO_RRSP', cra: 'Schedule 7; T1 line 20800', field: 'rrsp',
      message: input.spousalPlan?.line10 || input.t4rspSlips.some(hasRrspAmount)
        ? 'No RRSP contributions are entered. Add any contributions from March 4, 2025, to March 2, 2026, or unused contributions from earlier years.'
        : 'No RRSP is entered. Add it if you contributed from March 4, 2025, to March 2, 2026, or have unused contributions from earlier years.',
    });
  }
  if (rrspCarryforward !== null && rrspCarryforward > ZERO) {
    items.push({
      code: 'RRSP_CARRYFORWARD', cra: 'Schedule 7 line 23', field: null,
      message: `${formatDollars(rrspCarryforward)} of RRSP contributions is not deducted for 2025. Include Schedule 7 when you file, so it is on record for a later year.`,
    });
  }
  if (input.lateT4a || input.selfEmployment?.t4aReportedEarlier ||
      (input.farming && 'method' in input.farming && input.farming.t4aReportedEarlier)) items.push({
    code: 'T4A_REPORTED_EARLIER', cra: 'T4002 page 13', field: 't4aSlips',
    message: 'Write a letter for the CRA showing the amount and the year you reported it. Identify the T4A slip for each amount. You can include the letter with a paper return. If you file electronically, keep it in case the CRA asks.',
  });
  if (input.farming?.agriPrograms && 'method' in input.farming && input.farming.method === 'accrual'
    && input.t4aSlips.some(s => s.box048)) items.push({
    code: 'FARM_ACCRUED_FEES', cra: 'RC4060 page 10', field: 't4aSlips',
    message: 'If your T4A includes fees you reported in an earlier year, write a letter giving the amount and the year you reported it. You can include the letter with a paper return. If you file electronically, keep it in case the CRA asks.',
  });
  if (input.farming && 'method' in input.farming && input.farming.inventory &&
    (input.farming.inventory.optional || input.farming.inventory.purchasedValue)) items.push({
    code: 'FARM_INVENTORY', cra: input.farming.agriPrograms ? 'T1163 lines 9941 and 9942' : 'T2042 lines 9941 and 9942', field: 'farming.inventory',
    message: 'Keep your inventory records. Deduct any amounts included on lines 9942 and 9941 this year on lines 9937 and 9938 respectively in your next farm year.',
  });
  if (businessCarryforward) items.push({
    code: 'BUSINESS_HOME_CARRYFORWARD', cra: input.farming?.agriPrograms ? 'T1163 line 9934' : input.farming ? 'T2042 amount 7O' : 'T2125 amount 7O',
    field: input.farming ? 'farming.homeOffice' : 'selfEmployment.homeOffice',
    message: `Keep a record of ${formatDollars(businessCarryforward)} in unused business-use-of-home expenses. You can carry them forward for this business if your workspace still qualifies.`,
  });
  if (homeOfficeCarryforward !== null && homeOfficeCarryforward > ZERO) {
    items.push({
      code: 'HOME_OFFICE_CARRYFORWARD', cra: 'T777 line 55', field: 'employmentExpenses.homeOffice',
      message: `Keep a record of ${formatDollars(homeOfficeCarryforward)} in unused home office expenses. You can deduct them in a later year only against income from the same employer, without creating or increasing a loss.`,
    });
  }
  if (input.employeeGstRebate) {
    items.push({
      code: 'EMPLOYEE_GST_REBATE', cra: 'T1 lines 45700 and 10400, Form GST370', field: 'employeeGstRebate',
      message: 'Missing eligible expenses could reduce your rebate. Check them before you send Form GST370 with your return. You can apply only once for 2025. Keep your receipts. When you receive the rebate, include it in your income for the year you received it. Report it on line 10400.',
    });
  } else if (input.employmentExpenses || input.otherDues?.amount || input.t4Slips.some(slip => slip.box44 > ZERO)) {
    items.push({
      code: 'CHECK_EMPLOYEE_GST', cra: 'T1 line 45700, Form GST370', field: 'employeeGstRebate',
      message: 'No employee GST/HST rebate is included. If you paid GST or HST on deductible employment expenses or professional dues, check Form GST370. You may get more back. Trade-union dues do not qualify.',
    });
  }
  if (hasNetCapitalLoss) {
    items.push({
      code: 'NET_CAPITAL_LOSS', cra: 'Schedule 3 line 19900', field: null,
      message: 'You can carry the net capital loss on Schedule 3 line 19900 forward indefinitely against future taxable capital gains.',
    });
  }
  if (netIncomeBeforeAdjustments < ZERO) {
    items.push({
      code: 'POSSIBLE_LOSS', cra: 'T1 line 23400; Form T1A', field: null,
      message: 'Your deductions are more than your income. You may have a non-capital loss, which is not calculated here.',
    });
  }
  if (input.canadaWorkersBenefit?.claimBasic !== true && input.canadaWorkersBenefit?.claimDisabilitySupplement !== true) items.push({
    code: 'CANADA_WORKERS_BENEFIT', cra: 'T1 line 45300; Schedule 6', field: null,
    message: input.dependentChildren.length
      ? 'The Canada workers benefit is not included. If you worked, check Schedule 6. You may qualify even if you studied full time or were under 19. Only one person can claim the basic benefit for the same child.'
      : input.partner
        ? 'The Canada workers benefit is not included. If neither of you claims it, check Schedule 6. One of you may qualify.'
        : 'The Canada workers benefit is not included. If you worked and your income was low, check Schedule 6, because you may get more money back than shown.',
  });
  items.push({
    code: 'CREDITS_AFTER_FILING', cra: 'Canada Groceries and Essentials Benefit and Saskatchewan low-income tax credit', field: null,
    message: estimatedCgeb
      ? 'The Canada Groceries and Essentials Benefit (the former GST/HST credit) is shown separately. The Saskatchewan low-income tax credit is left out. The CRA works out both after you file.'
      : 'The Canada Groceries and Essentials Benefit (the former GST/HST credit) and the Saskatchewan low-income tax credit are left out. The CRA works out both after you file.',
  });
  if (owes) {
    items.push({
      code: 'PAYMENT_DUE', cra: 'T1 line 48500', field: null,
      message: 'The due date for a 2025 balance owing is April 30, 2026.',
    });
  }
  return items;
}
