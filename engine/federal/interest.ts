// T1 line 12100, interest and other investment income: the worksheet in 5000-D1 E (25) page 1.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf
// T1 label: 5000-R E (25) page 3. Both checked 2026-12-22.
// Rows 1, 3, 6, 8 and 10 and T5 box 15 are refused before this point.
//
// Minimum tax, Form T691 (2025): interest enters only through line 1 (line 26000). The add-backs this
// engine can reach are half of lines 21200 and 22215. Above $177,882.00 regular tax is $36,495.57
// plus 29% of the excess less the credits, and the minimum amount is 20.5% of the excess less half
// the credits, so interest cannot bring in minimum tax.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf (checked 2026-12-22).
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
      entered('7', 'Interest or income earned from bank accounts, term deposits, guaranteed investment certificates (GICs), and other similar investments, treasury bills or life insurance policies not reported on any information slip', 'noSlip');
    }
    if (rows.length === 0) return null;

    const row9 = addLines(sheet, '9', 'Add lines 1 to 8.', rows);
    const row11 = sheet.money('11', 'Line 9 minus line 10. Enter this amount on line 12100 of your return.', row9.amount,
      'Line 9. Line 10 is blank', [row9]);
    return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('12100', 'Interest and other investment income (use Federal Worksheet)',
      row11.amount, '5000-D1, Line 12100 worksheet, line 11', [row11]);
  };
}
