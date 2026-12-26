// 5000-D1 E (25), page 2, line 22100 worksheet; 5000-R E (25), page 4, row 46.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf
// Checked 2026-12-23. No rate or cap is printed for this addition.
import type { LineCalculation } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { partnershipBoxes } from '../input/sections/t5013';
import { add, ZERO } from '../money';
import { addLines, show, worksheet } from './worksheet';

export function investmentExpenseDeduction(input: SupportedTaxInput): LineCalculation {
  return draft => {
    const value = input.investmentExpenses;
    const charges = partnershipBoxes(input, 'box210');
    if (!value?.carryingCharges && !value?.interestExpenses && !value?.otherExpenses && !charges.some(x => x.amount)) return null;
    const sheet = worksheet(draft.taxYear, '5000-D1', 'Line 22100 worksheet', draft.lines);
    if (charges.length && value) charges.unshift({ input: 'investmentExpenses.carryingCharges', amount: value.carryingCharges });
    const own = (row: string, label: string, key: 'carryingCharges' | 'interestExpenses' | 'otherExpenses') =>
      sheet.money(row, label, value?.[key] ?? ZERO, value ? 'The amount entered' : 'No separate expenses entered',
        [{ input: value ? 'investmentExpenses.' + key : 'investmentExpenses' }]);
    const rows = [
      charges.length ? sheet.money('1', 'Total carrying charges', add(...charges.map(x => x.amount)),
        charges.map(x => show(x.amount)).join(' + '), charges) : own('1', 'Total carrying charges', 'carryingCharges'),
      own('2', 'Total interest expenses', 'interestExpenses'),
      own('3', 'Total other expenses', 'otherExpenses'),
    ];
    const total = addLines(sheet, '4', 'Add lines 1 to 3. Enter this amount on line 22100 of your return.', rows);
    return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('22100',
      'Carrying charges, interest expenses and other expenses (use Federal Worksheet)', total.amount,
      '5000-D1, Line 22100 worksheet, line 4', [total]);
  };
}
