// T1 (5000-R E (25)) Steps 2 to 4, lines 10100 to 26000, with Schedule 7 ahead of them.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
// Lines that only hold income or deductions this tool does not cover are left out.
import type { SupportedTaxInput } from '../input/types';
import { add, floorAtZero, minCents, subtract, ZERO } from '../money';
import type { RateFile } from '../rate-file';
import type { ResultLine } from '../result';
import { calculateRrsp } from './rrsp';
import { federalRates, show, worksheet, type LineAmount } from './worksheet';

export type IncomeResult = {
  readonly lines: readonly ResultLine[];
  readonly employmentIncome: LineAmount; // line 10100
  readonly totalIncome: LineAmount; // line 15000
  readonly netIncomeBeforeAdjustments: LineAmount; // line 23400, may be negative
  readonly netIncome: LineAmount; // line 23600
  readonly taxableIncome: LineAmount; // line 26000
  readonly rrspCarryforward: LineAmount | null; // Schedule 7 Part D line 23
};

// enhancedCpp is Schedule 8 line 28 or line 48.
export function calculateIncome(input: SupportedTaxInput, enhancedCpp: LineAmount, rateFile: RateFile): IncomeResult {
  const rates = federalRates(rateFile, input.taxYear);
  const rrsp = calculateRrsp(input);
  const lines: ResultLine[] = [...rrsp.lines];
  const t1 = worksheet(input.taxYear, 'T1', undefined, lines);

  const slipSum = (line: string, label: string, box: 'box14' | 'box20' | 'box44' | 'box52'): LineAmount =>
    t1.money(line, label, add(...input.t4Slips.map(slip => slip[box])),
      `Sum of slips: ${input.t4Slips.map(slip => show(slip[box])).join(' + ')}`,
      input.t4Slips.map((_slip, index) => ({ input: `t4Slips[${index}].${box}` })));

  // --- Step 2: total income ---
  const l10100 = slipSum('10100', 'Employment income (box 14 of all T4 slips)', 'box14');
  const row21 = t1.money('21', 'Add lines 1 to 20.', l10100.amount,
    'Line 10100. The other income on lines 2 to 20 is not covered', [l10100]);
  const row28 = t1.money('28', 'Line 21 plus line 27', row21.amount,
    'Line 21. Self-employment income (line 27) is not covered', [row21]);
  const l15000 = t1.money('15000', 'Total income', row28.amount,
    'Line 28. The benefits on line 32 are not covered', [row28]);

  // --- Step 3: net income ---
  const row34 = t1.money('34', 'Enter the amount from line 33 of the previous page.', l15000.amount, 'Line 15000', [l15000]);
  slipSum('20600', 'Pension adjustment (box 52 of all T4 slips and box 034 of all T4A slips)', 'box52'); // for information: never deducted
  const l20700 = slipSum('20700', 'Registered pension plan (RPP) deduction (box 20 of all T4 slips and box 032 of all T4A slips)', 'box20');
  const l20800 = t1.money('20800', 'RRSP deduction (complete Schedule 7 and attach receipts)', rrsp.deduction.amount, rrsp.deduction.working, rrsp.deduction.sources);
  const l21200 = slipSum('21200', 'Annual union, professional, or like dues (receipts and box 44 of all T4 slips)', 'box44');
  const cppMax = rates.amount('cppMaxEnhancedDeduction');
  const l22215 = t1.money('22215', 'Deduction for CPP or QPP enhanced contributions on employment income (complete Schedule 8 or Form RC381, whichever applies)',
    minCents(enhancedCpp.amount, cppMax.amount),
    `${show(enhancedCpp.amount)} from Schedule 8, maximum ${show(cppMax.amount)}`, [enhancedCpp, cppMax]);
  const deductions = [l20700, l20800, l21200, l22215];
  const l23300 = t1.money('23300', 'Add lines 35 to 52.', add(...deductions.map(d => d.amount)),
    `${deductions.map(d => show(d.amount)).join(' + ')}. The other deductions on lines 35 to 52 are not covered`, deductions);
  const l23400 = t1.money('23400', 'Net income before adjustments', subtract(row34.amount, l23300.amount),
    `${show(row34.amount)} minus ${show(l23300.amount)}`, [row34, l23300]);
  const l23500 = t1.money('23500', 'Social benefits repayment', ZERO,
    'No EI benefits or OAS pension, which are not covered, so zero', [{ input: 'questions.otherIncome' }]);
  const difference = subtract(l23400.amount, l23500.amount);
  const l23600 = t1.money('23600', 'Net income', floorAtZero(difference),
    `${show(l23400.amount)} minus ${show(l23500.amount)}, not below zero${difference < 0 ? '. You may have a non-capital loss (Form T1A), which is not calculated' : ''}`,
    [l23400, l23500]);

  // --- Step 4: taxable income ---
  const row57 = t1.money('57', 'Enter the amount from line 56 of the previous page.', l23600.amount, 'Line 23600', [l23600]);
  const l26000 = t1.money('26000', 'Taxable income', floorAtZero(row57.amount),
    'Line 57. The deductions on lines 58 to 67 are not covered', [row57]);

  return {
    lines,
    employmentIncome: l10100,
    totalIncome: l15000,
    netIncomeBeforeAdjustments: l23400,
    netIncome: l23600,
    taxableIncome: l26000,
    rrspCarryforward: rrsp.carryforward,
  };
}
