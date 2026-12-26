// T4E and T5007 (25), 5000-R E (25) pages 3–5 and 5000-D1 E (25) pages 2–3.
// Checked 2026-12-23. See docs/ei-social-benefits-2025.md for the direct transfers.
import type { Draft } from '../draft';
import { t4esWithAmounts } from '../input/sections/eiSocialBenefits';
import type { SupportedTaxInput } from '../input/types';
import { add, minCents, subtract, ZERO, type Cents } from '../money';
import { applyRate } from '../rate';
import { UnsupportedError } from '../unsupported-error';
import type { rdsp } from './rdsp';
import { show, worksheet, type LineAmount, type Rates } from './worksheet';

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

export function eiChart(input: SupportedTaxInput, rates: Rates, draft: Draft, before: LineAmount,
  adjusted: Cents, amounts: ReturnType<typeof rdsp>): LineAmount | null {
  const rate = rates.rate('eiRepaymentRate');
  const threshold = rates.amount('eiRepaymentThreshold');
  // Only above the threshold. Count even slips with withholding alone before
  // deciding whether line 11900 needs a chart.
  const repayments = t4esWithAmounts(input.t4eSlips).filter(({ slip }) => slip.box7 === rate.rate.text);
  if (repayments.length > 1) throw new UnsupportedError({
    code: 'T4E_MULTIPLE_REPAYMENTS', field: 't4eSlips', cra: 'T4E repayment chart, lines 0 to 4',
    message: 'More than one T4E shows the repayment rate. BrightTax cannot combine those charts using one income threshold yet.',
  });
  const [repayment] = repayments;
  if (!repayment || !draft.find('T1', '11900')) return null;
  const chart = worksheet(draft.taxYear, 'T4E', 'Repayment chart', draft.lines);
  const { slip, index } = repayment;
  const path = `t4eSlips[${index}]`;
  const row0 = chart.money('0', 'Enter the amount from box 15 minus any amount from box 30 (if negative, enter "0").',
    slip.box15 ?? ZERO, 'Box 15, with box 30 blank', [{ input: `${path}.box15` }, { input: `${path}.hasStoppingBoxes` }]);
  const row1 = chart.money('1', 'Total of amounts on lines 21300 and 23400 plus the amount of RDSP included on line 23200 of your return, minus the amounts on lines 11700 and 12500',
    adjusted, amounts.sources.length
      ? 'Line 23400 minus RDSP income on line 12500 plus the RDSP repayment on line 23200, treating blanks as zero'
      : 'T1 line 23400. Lines 21300, 23200 (RDSP), 11700 and 12500 are blank',
    [before, { input: 'questions.universalChildCareBenefit' }, { input: 'questions.otherDeductions' },
      { input: 'questions.rdspIncome' }, ...amounts.sources]);
  const row2 = chart.money('2', `Line 1 minus ${show(threshold.amount).replace(/\.00$/, '')} (if negative, enter "0")`,
    subtract(row1.amount, threshold.amount), `${show(row1.amount)} minus ${show(threshold.amount)}`, [row1, threshold]);
  const row3 = chart.money('3', 'Enter the amount from line 0 or 2, whichever is less.', minCents(row0.amount, row2.amount),
    `Lesser of ${show(row0.amount)} and ${show(row2.amount)}`, [row0, row2]);
  return chart.money('4', `Multiply the amount on line 3 by ${rate.rate.text}.`, applyRate(row3.amount, rate.rate),
    `${show(row3.amount)} times ${rate.rate.text}`, [row3, { input: `${path}.box7` }, rate]);
}
