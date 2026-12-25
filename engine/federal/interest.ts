// T1 line 12100, interest and other investment income: the worksheet in 5000-D1 E (25) page 1.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf
// T1 label: 5000-R E (25) page 3. Both checked 2026-12-22.
// Rows 1, 3, 8 and 10 are refused before this point.
// Minimum tax is not checked here: issue #50 checks it for every return.
// Split income is asked about in input/questions/income.ts. Form T1206 (2025):
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf (checked 2026-12-22).
import type { LineCalculation } from '../draft';
import { INTEREST_BOXES } from '../input/sections/t5';
import type { SupportedTaxInput } from '../input/types';
import { add, type Cents } from '../money';
import { addLines, show, worksheet, type LineAmount } from './worksheet';

export function interestLine(input: SupportedTaxInput): LineCalculation {
  return draft => {
    const sheet = worksheet(draft.taxYear, '5000-D1', 'Line 12100 worksheet', draft.lines);
    const rows: LineAmount[] = [];

    const boxes = input.t5Slips.flatMap((slip, index) => INTEREST_BOXES.flatMap(box => {
      const amount: Cents | null = slip[box];
      return amount === null ? [] : [{ input: `t5Slips[${index}].${box}`, amount }];
    }));
    if (boxes.length > 0) {
      rows.push(sheet.money('2', 'Boxes 13, 14, 15, and 30 of all T5 slips', add(...boxes.map(box => box.amount)),
        `Sum of slips: ${boxes.map(box => show(box.amount)).join(' + ')}`, boxes.map(({ input }) => ({ input }))));
    }

    const other = input.otherInterest;
    if (other !== null) {
      const entered = (line: string, label: string, name: keyof typeof other): void => {
        rows.push(sheet.money(line, label, other[name], 'The amount entered', [{ input: `otherInterest.${name}` }]));
      };
      entered('4', 'Amounts credited to you that you did not receive (such as reinvestments)', 'creditedNotReceived');
      entered('5', 'Interest on any tax refund you received in 2025 as shown on your notice of assessment or reassessment', 'onTaxRefund');
    }
    const foreign = input.foreignIncome.flatMap((item, i) => (['interest', 'dividends'] as const).flatMap(key =>
      item[key] ? [{ input: `foreignIncome[${i}].${key}`, amount: item[key] }] : []));
    if (foreign.length) {
      rows.push(sheet.money('6', 'Income from foreign sources, including foreign dividends, in Canadian dollars',
        add(...foreign.map(x => x.amount)), foreign.map(x => show(x.amount)).join(' + '), foreign));
    }
    if (other !== null) {
      rows.push(sheet.money('7', 'Interest or income earned from bank accounts, term deposits, guaranteed investment certificates (GICs), and other similar investments, treasury bills or life insurance policies not reported on any information slip',
        other.noSlip, 'The amount entered', [{ input: 'otherInterest.noSlip' }]));
    }
    if (rows.length === 0) return null;

    const row9 = addLines(sheet, '9', 'Add lines 1 to 8.', rows);
    const row11 = sheet.money('11', 'Line 9 minus line 10. Enter this amount on line 12100 of your return.', row9.amount,
      'Line 9. Line 10 is blank', [row9]);
    return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('12100', 'Interest and other investment income (use Federal Worksheet)',
      row11.amount, '5000-D1, Line 12100 worksheet, line 11', [row11]);
  };
}
