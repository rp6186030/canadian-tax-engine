// T1 line 12100, interest and other investment income: the worksheet in 5000-D1 E (25) page 1.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf
// T1 label: 5000-R E (25) page 3. Both checked 2026-12-22.
// Rows 8 and 10 are refused before this point.
// Minimum tax is not checked here: issue #50 checks it for every return.
// Split income is asked about in input/questions/income.ts. Form T1206 (2025):
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf (checked 2026-12-22).
import { partnershipBoxes } from '../input/sections/t5013';
import type { LineCalculation } from '../draft';
import type { INTEREST_FIELDS } from '../input/sections/other-interest';
import { INTEREST_BOXES } from '../input/sections/t5';
import type { SupportedTaxInput } from '../input/types';
import { add } from '../money';
import { slipRow } from './dividends';
import { addLines, show, worksheet, type LineAmount } from './worksheet';

export function interestLine(input: SupportedTaxInput): LineCalculation {
  return draft => {
    const sheet = worksheet(draft.taxYear, '5000-D1', 'Line 12100 worksheet', draft.lines);
    const rows: LineAmount[] = [];

    const t3 = slipRow(sheet, '1', 'Box 25 of all T3 slips', input.t3Slips, 't3Slips', ['box25']);
    const t5 = slipRow(sheet, '2', 'Boxes 13, 14, 15, and 30 of all T5 slips', input.t5Slips, 't5Slips', INTEREST_BOXES);
    if (t3) rows.push(t3);
    if (t5) rows.push(t5);
    const slips = partnershipBoxes(input, 'box128', 'box146');
    input.t5013Slips.forEach((s, i) => s.foreign.forEach((f, j) => {
      if (f.box135 !== null) slips.push({ input: `t5013Slips[${i}].foreign[${j}].box135`, amount: f.box135 });
    }));
    if (slips.length) rows.push(sheet.money('3', 'Boxes 128, 135, and 146 of all T5013 slips',
      add(...slips.map(x => x.amount)), 'Sum of slips: ' + slips.map(x => show(x.amount)).join(' + '), slips));

    const other = input.otherInterest;
    const entered = (line: string, label: string, name: (typeof INTEREST_FIELDS)[number]): void => {
      if (other) rows.push(sheet.money(line, label, other[name], 'The amount entered', [{ input: `otherInterest.${name}` }]));
    };
    entered('4', 'Amounts credited to you that you did not receive (such as reinvestments)', 'creditedNotReceived');
    entered('5', 'Interest on any tax refund you received in 2025 as shown on your notice of assessment or reassessment', 'onTaxRefund');
    const foreign = input.foreignIncome.flatMap((item, i) => (['interest', 'dividends'] as const).flatMap(key =>
      item[key] ? [{ input: `foreignIncome[${i}].${key}`, amount: item[key] }] : []));
    if (foreign.length) {
      rows.push(sheet.money('6', 'Income from foreign sources, including foreign dividends, in Canadian dollars',
        add(...foreign.map(x => x.amount)), foreign.map(x => show(x.amount)).join(' + '), foreign));
    }
    entered('7', 'Interest or income earned from bank accounts, term deposits, guaranteed investment certificates (GICs), and other similar investments, treasury bills or life insurance policies not reported on any information slip', 'noSlip');
    if (rows.length === 0) return null;

    const row9 = addLines(sheet, '9', 'Add lines 1 to 8.', rows);
    const row11 = sheet.money('11', 'Line 9 minus line 10. Enter this amount on line 12100 of your return.', row9.amount,
      'Line 9. Line 10 is blank', [row9]);
    return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('12100', 'Interest and other investment income (use Federal Worksheet)',
      row11.amount, '5000-D1, Line 12100 worksheet, line 11', [row11]);
  };
}
