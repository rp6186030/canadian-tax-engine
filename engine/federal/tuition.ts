// Schedule 11, 5000-S11 E (25), pages 1 and 2; T1 31900, 32300 and 45350. Checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import type { SupportedTaxInput } from '../input/types';
import { add, cents, floorAtZero, minCents, multiplyDivide, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { federalRates, show, worksheet, type LineAmount } from './worksheet';

export const studentLoanInterestAmount = (input: SupportedTaxInput) => (draft: Draft): LineAmount | null => {
  const amount = input.studentLoanInterest;
  if (amount === null || amount === ZERO) return null;
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('31900',
    'Interest paid on your student loans (go to canada.ca/taxes-students)', amount,
    'Eligible student loan interest you chose to claim', [{ input: 'studentLoanInterest' }]);
};

export const federalTuitionAmount = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const claim = input.tuition;
  if (claim === null) return null;
  const rates = federalRates(rateFiles.federal, draft.taxYear);
  const trainingCeiling = rates.amount('trainingCreditLifetimeMaximum');
  if (claim.trainingCreditLimit > trainingCeiling.amount) {
    throw new EntryError('tuition.trainingCreditLimit', `The Canada training credit limit cannot exceed the lifetime ceiling of ${show(trainingCeiling.amount)}. Check your notice of assessment.`);
  }
  const feesMinimum = rates.amount('tuitionCanadianFeesMinimum');
  if (claim.canadianFees > ZERO && claim.canadianFees <= feesMinimum.amount) {
    throw new EntryError('tuition.canadianFees', `Include only institutions with eligible fees greater than ${show(feesMinimum.amount)}, or enter zero.`);
  }
  const s = worksheet(draft.taxYear, 'Schedule 11', undefined, draft.lines);
  const l1 = s.money('32000', 'Eligible tuition fees paid to Canadian educational institutions for 2025 (fees for each institution must be more than $100)',
    claim.canadianFees, 'Schedule 11 row 1: eligible Canadian fees from your tuition certificates or official receipts',
    [{ input: 'tuition.canadianFees' }, feesMinimum]);
  let l5: LineAmount | null = null;
  if (claim.trainingCreditClaimed > ZERO) {
    const trainingRate = rates.rate('tuitionTrainingCreditRate');
    const l2 = s.money('2', 'Line 2', applyRate(l1.amount, trainingRate.rate),
      `${show(l1.amount)} times ${trainingRate.rate.text}`, [l1, trainingRate]);
    const l3 = s.money('3', 'Your Canada training credit limit from your latest notice of assessment or reassessment',
      claim.trainingCreditLimit, 'Your Canada training credit limit for 2025', [{ input: 'tuition.trainingCreditLimit' }]);
    const l4 = s.money('4', 'Enter whichever is less: amount from line 2 or line 3.', minCents(l2.amount, l3.amount),
      `The lesser of ${show(l2.amount)} and ${show(l3.amount)}`, [l2, l3]);
    if (claim.trainingCreditClaimed > l4.amount) {
      throw new EntryError('tuition.trainingCreditClaimed', `The most Canada training credit you can claim is ${show(l4.amount)}.`);
    }
    l5 = s.money('5', 'Your Canada training credit', claim.trainingCreditClaimed,
      'Your chosen claim, no more than Schedule 11 line 4', [{ input: 'tuition.trainingCreditClaimed' }, l4]);
  }
  const l6 = s.money('6', 'Canadian tuition amount available for 2025:', subtract(l1.amount, l5?.amount ?? ZERO),
    l5 === null ? 'Line 1; no Canada training credit is claimed' : `${show(l1.amount)} minus ${show(l5.amount)}`,
    l5 === null ? [l1, { input: 'tuition.trainingCreditClaimed' }] : [l1, l5]);
  const l7 = s.money('32001', 'Eligible tuition fees paid to foreign educational institutions for 2025', claim.foreignFees,
    'Schedule 11 row 7: eligible foreign fees from your tuition certificates or official receipts', [{ input: 'tuition.foreignFees' }]);
  const l8 = s.money('8', 'Line 6 plus line 7', add(l6.amount, l7.amount), `${show(l6.amount)} plus ${show(l7.amount)}`, [l6, l7]);
  const l9 = s.money('9', 'Unused federal tuition from your 2024 notice of assessment or reassessment', claim.unusedFederal,
    'Your unused federal tuition, including any pre-2017 education and textbook amounts', [{ input: 'tuition.unusedFederal' }]);
  const l10 = s.money('10', 'Total tuition amount available for 2025:', add(l8.amount, l9.amount),
    `${show(l8.amount)} plus ${show(l9.amount)}`, [l8, l9]);
  const taxable = draft.get('T1', '26000');
  const threshold = rates.amount('tuitionIncomeThreshold');
  const rate = rates.rate('tuitionTaxRate');
  const tax = draft.get('T1', '76');
  const l11 = taxable.amount <= threshold.amount
    ? s.money('11', 'Line 11', taxable.amount, `T1 line 26000 is ${show(threshold.amount)} or less`, [taxable, threshold])
    : s.money('11', 'Line 11', multiplyDivide(tax.amount, cents(Number(rate.rate.denominator)), cents(Number(rate.rate.numerator))),
      `T1 line 76: ${show(tax.amount)} divided by ${rate.rate.text}`, [taxable, threshold, tax, rate]);
  const credits = draft.get('T1', '101');
  const l12 = s.money('12', 'Enter the amount from line 101 of your return.', credits.amount, 'T1 line 101', [credits]);
  const l13 = s.money('13', 'Line 11 minus line 12 (if negative, enter "0")', floorAtZero(subtract(l11.amount, l12.amount)),
    `${show(l11.amount)} minus ${show(l12.amount)}, not below zero`, [l11, l12]);
  const l14 = s.money('14', 'Unused tuition amount that you are claiming for 2025:', minCents(l9.amount, l13.amount),
    `The lesser of ${show(l9.amount)} and ${show(l13.amount)}; unused amounts must be used first`, [l9, l13]);
  const l15 = s.money('15', 'Line 13 minus line 14', subtract(l13.amount, l14.amount),
    `${show(l13.amount)} minus ${show(l14.amount)}`, [l13, l14]);
  const l16 = s.money('16', '2025 tuition amount:', minCents(l8.amount, l15.amount),
    `The lesser of ${show(l8.amount)} and ${show(l15.amount)}`, [l8, l15]);
  const l17 = s.money('17', 'Your federal tuition amount', add(l14.amount, l16.amount),
    `${show(l14.amount)} plus ${show(l16.amount)}`, [l14, l16]);

  if (claim.disabilityOrImpairment) s.count('32005', 'Tick this box if you were eligible for the disability tax credit in 2025 or had a mental or physical impairment in 2025 and a medical practitioner has certified that you cannot reasonably be expected to be enrolled as a full-time student because of the effects of your impairment.',
    1, 'Box checked', [{ input: 'tuition.disabilityOrImpairment' }]);
  if (claim.monthsPartTime > 0) s.count('32010', 'Number of months you were enrolled as a part-time student (box 24 of your Form T2202 and column B of your forms TL11A and TL11C) (maximum 12)',
    claim.monthsPartTime, 'Part-time months from your tuition and enrolment certificates', [{ input: 'tuition.monthsPartTime' }]);
  if (claim.monthsFullTime > 0) s.count('32020', 'Number of months you were enrolled as a full-time student (box 25 of your Form T2202 and column C of your forms TL11A and TL11C) (maximum 12)',
    claim.monthsFullTime, 'Full-time months from your tuition and enrolment certificates', [{ input: 'tuition.monthsFullTime' }]);
  const l18 = s.money('18', 'Amount from line 10 of the previous page', l10.amount, 'Schedule 11 line 10', [l10]);
  const l19 = s.money('19', 'Amount from line 17 of the previous page', l17.amount, 'Schedule 11 line 17', [l17]);
  const l20 = s.money('20', 'Total unused federal tuition amount', subtract(l18.amount, l19.amount),
    `${show(l18.amount)} minus ${show(l19.amount)}`, [l18, l19]);
  let l24: LineAmount | null = null;
  if (claim.transferredOut > ZERO) {
    const maximum = rates.amount('tuitionTransferMaximum');
    const l21 = s.money('21', 'Amount from line 8 of the previous page (maximum $5,000)', minCents(l8.amount, maximum.amount),
      `The lesser of ${show(l8.amount)} and ${show(maximum.amount)}`, [l8, maximum]);
    const l22 = s.money('22', 'Amount from line 16 of the previous page', l16.amount, 'Schedule 11 line 16', [l16]);
    const l23 = s.money('23', 'Unused federal tuition amount available to transfer', floorAtZero(subtract(l21.amount, l22.amount)),
      `${show(l21.amount)} minus ${show(l22.amount)}, not below zero`, [l21, l22]);
    if (claim.transferredOut > l23.amount) {
      throw new EntryError('tuition.transferredOut', `The most federal tuition you can transfer is ${show(l23.amount)}.`);
    }
    l24 = s.money('32700', 'Federal tuition amount transferred', claim.transferredOut,
      'Schedule 11 row 24: your authorized transfer, no more than Schedule 11 line 23', [{ input: 'tuition.transferredOut' }, l23]);
  }
  s.money('25', 'Unused federal tuition amount available to carry forward to a future year', subtract(l20.amount, l24?.amount ?? ZERO),
    l24 === null ? 'Line 20; no tuition is transferred' : `${show(l20.amount)} minus ${show(l24.amount)}`,
    l24 === null ? [l20, { input: 'tuition.transferredOut' }] : [l20, l24]);
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('32300', 'Your federal tuition amount (complete Schedule 11)',
    l17.amount, 'Schedule 11 line 17', [l17]);
};

export const canadaTrainingCredit = (input: SupportedTaxInput) => (draft: Draft): LineAmount | null => {
  if (input.tuition === null || input.tuition.trainingCreditClaimed === ZERO) return null;
  const credit = draft.get('Schedule 11', '5');
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('45350', 'Canada training credit (CTC) (complete Schedule 11)',
    credit.amount, 'Schedule 11 line 5', [credit]);
};
