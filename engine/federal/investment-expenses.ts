// 5000-D1 E (25), page 2, line 22100 worksheet; 5000-R E (25), page 4, row 46.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf
// Checked 2026-12-23. No rate or cap is printed for this addition.
import type { LineCalculation } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { ZERO } from '../money';
import { addLines, worksheet } from './worksheet';

export function investmentExpenseDeduction(input: SupportedTaxInput): LineCalculation {
  return draft => {
    const value = input.investmentExpenses;
    if (value === null || (value.carryingCharges === ZERO && value.interestExpenses === ZERO && value.otherExpenses === ZERO)) return null;
    const sheet = worksheet(draft.taxYear, '5000-D1', 'Line 22100 worksheet', draft.lines);
    const rows = [
      sheet.money('1', 'Total carrying charges', value.carryingCharges, 'The amount entered', [{ input: 'investmentExpenses.carryingCharges' }]),
      sheet.money('2', 'Total interest expenses', value.interestExpenses, 'The amount entered', [{ input: 'investmentExpenses.interestExpenses' }]),
      sheet.money('3', 'Total other expenses', value.otherExpenses, 'The amount entered', [{ input: 'investmentExpenses.otherExpenses' }]),
    ];
    const total = addLines(sheet, '4', 'Add lines 1 to 3. Enter this amount on line 22100 of your return.', rows);
    return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('22100',
      'Carrying charges, interest expenses and other expenses (use Federal Worksheet)', total.amount,
      '5000-D1, Line 22100 worksheet, line 4', [total]);
  };
}
