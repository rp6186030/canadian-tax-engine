// T4E and T5007 (25), 5000-R E (25) pages 3–5 and 5000-D1 E (25) pages 2–3.
// Checked 2026-12-23. See docs/ei-social-benefits-2025.md for the direct transfers.
import type { Draft } from '../draft';
import { t4esWithAmounts } from '../input/sections/eiSocialBenefits';
import type { SupportedTaxInput } from '../input/types';
import { add, minCents, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { federalRates, show, worksheet, type LineAmount } from './worksheet';

export const eiBenefits = (input: SupportedTaxInput) => (draft: Draft): LineAmount | null => {
  const t1 = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  const slips = t4esWithAmounts(input.t4eSlips);
  const total = (box: 'box14' | 'box37', line: string, label: string) => {
    const entries = slips.flatMap(({ slip, index }) => {
      const amount = slip[box];
      return amount === null ? [] : [{ input: `t4eSlips[${index}].${box}`, amount }];
    });
    if (entries.length === 0) return null;
    return t1.money(line, label, add(...entries.map(entry => entry.amount)),
      `Sum of slips: ${entries.map(entry => show(entry.amount)).join(' + ')}`, entries);
  };
  if (slips.every(({ slip }) => slip.box14 === null)) return null;
  total('box37', '11905', 'EI maternity and parental benefits, and provincial parental insurance plan (PPIP) benefits');
  return total('box14', '11900', 'Employment insurance (EI) and other benefits (box 14 of the T4E slip)');
};

export const eiRepayment = (input: SupportedTaxInput, files: RateFiles) => (draft: Draft): LineAmount | null => {
  // Leave the existing guard in income.ts in charge if an OAS line ever opens.
  const benefits = draft.find('T1', '11900');
  if (!benefits || draft.find('T1', '11300') || draft.find('T1', '14600')) return null;
  const t1 = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  const rates = federalRates(files.federal, draft.taxYear);
  const rate = rates.rate('eiRepaymentRate');
  const threshold = rates.amount('eiRepaymentThreshold');
  const before = draft.get('T1', '23400');
  const label = 'Social benefits repayment';
  if (before.amount <= threshold.amount) {
    return t1.money('23500', label, ZERO, `Line 23400 is at or below ${show(threshold.amount)}, so zero`, [before, threshold]);
  }
  const slips = t4esWithAmounts(input.t4eSlips);
  const repayment = slips.find(({ slip }) => slip.box7 === rate.rate.text);
  if (!repayment) {
    return t1.money('23500', label, ZERO, `No T4E with amounts shows ${rate.rate.text} in box 7, so zero`,
      [...slips.map(({ index }) => ({ input: `t4eSlips[${index}].box7` })), rate]);
  }

  const chart = worksheet(draft.taxYear, 'T4E', 'Repayment chart', draft.lines);
  const { slip, index } = repayment;
  const path = `t4eSlips[${index}]`;
  const row0 = chart.money('0', 'Enter the amount from box 15 minus any amount from box 30 (if negative, enter "0").',
    slip.box15 ?? ZERO, 'Box 15, with box 30 blank', [{ input: `${path}.box15` }, { input: `${path}.hasStoppingBoxes` }]);
  const row1 = chart.money('1', 'Total of amounts on lines 21300 and 23400 plus the amount of RDSP included on line 23200 of your return, minus the amounts on lines 11700 and 12500',
    before.amount, 'T1 line 23400. Lines 21300, 23200 (RDSP), 11700 and 12500 are blank',
    [before, { input: 'questions.universalChildCareBenefit' }, { input: 'questions.otherDeductions' }, { input: 'questions.rdspIncome' }]);
  const row2 = chart.money('2', `Line 1 minus ${show(threshold.amount).replace(/\.00$/, '')} (if negative, enter "0")`,
    subtract(row1.amount, threshold.amount), `${show(row1.amount)} minus ${show(threshold.amount)}`, [row1, threshold]);
  const row3 = chart.money('3', 'Enter the amount from line 0 or 2, whichever is less.', minCents(row0.amount, row2.amount),
    `Lesser of ${show(row0.amount)} and ${show(row2.amount)}`, [row0, row2]);
  const row4 = chart.money('4', `Multiply the amount on line 3 by ${rate.rate.text}.`, applyRate(row3.amount, rate.rate),
    `${show(row3.amount)} times ${rate.rate.text}`, [row3, { input: `${path}.box7` }, rate]);
  return t1.money('23500', label, row4.amount, 'T4E repayment chart, line 4', [row4]);
};

export const otherPaymentsDeduction = () => (draft: Draft): LineAmount | null => {
  // 14700 is a printed total. It exists only when a component is present.
  if (draft.find('T1', '14600') || !(draft.find('T1', '14400') || draft.find('T1', '14500'))) return null;
  const payments = draft.get('T1', '14700');
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('25000',
    'Other payments deduction (enter the amount from line 14700 if you did not enter an amount on line 14600; otherwise, use Federal Worksheet)',
    payments.amount, 'Line 14700. Line 14600 is blank', [payments]);
};
