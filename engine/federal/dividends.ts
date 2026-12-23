// 5000-D1 E (25), pages 1 and 8; T1 labels: 5000-R E (25), pages 3 and 7.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
// Checked against the printed pages 2026-12-23. Unsupported slips and attribution stop at input.
import type { Draft } from '../draft';
import type { DividendBox } from '../input/sections/t5';
import type { SupportedTaxInput } from '../input/types';
import { add, subtract } from '../money';
import { applyGrossUp, applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { addLines, federalRates, show, worksheet, type LineAmount, type Worksheet } from './worksheet';

const INCOME_PART = 'Lines 12000 and 12010 worksheet';
const CREDIT_PART = 'Line 40425 worksheet';

function slipRow(input: SupportedTaxInput, sheet: Worksheet, row: string, label: string, boxes: readonly DividendBox[]): LineAmount | null {
  const entered = input.t5Slips.flatMap((slip, index) => boxes.flatMap(box => {
    const amount = slip[box];
    return amount === null ? [] : [{ input: `t5Slips[${index}].${box}`, amount }];
  }));
  return entered.length === 0 ? null : sheet.money(row, label, add(...entered.map(box => box.amount)),
    `Sum of slips: ${entered.map(box => show(box.amount)).join(' + ')}`, entered.map(({ input }) => ({ input })));
}

export const dividendIncome = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const sheet = worksheet(draft.taxYear, '5000-D1', INCOME_PART, draft.lines);
  const other: LineAmount[] = [];
  const total: LineAmount[] = [];
  const row3 = slipRow(input, sheet, '3', 'Box 11 of all T5 slips', ['box11']);
  if (row3 !== null) other.push(addLines(sheet, '5', 'Add lines 1 to 4. Enter this amount on line 12010 of your return.', [row3]));
  const row8 = slipRow(input, sheet, '8', 'Boxes 11 and 25 of all T5 slips', ['box11', 'box25']);
  if (row8 !== null) total.push(addLines(sheet, '10', 'Add lines 6 to 9. Enter this amount on line 12000 of your return.', [row8]));

  if (input.dividendsWithoutSlip !== null) {
    const rates = federalRates(rateFiles.federal, draft.taxYear);
    const eligibleRate = rates.grossUpRate('dividendEligibleGrossUp');
    const otherRate = rates.grossUpRate('dividendOtherGrossUp');
    const row11 = sheet.money('11', 'Actual amount of eligible dividends received', input.dividendsWithoutSlip.eligible,
      'The actual amount received without an information slip', [{ input: 'dividendsWithoutSlip.eligible' }]);
    const row13 = sheet.money('13', 'Line 11 multiplied by the percentage from line 12', applyGrossUp(row11.amount, eligibleRate.grossUpRate),
      `${show(row11.amount)} times ${eligibleRate.grossUpRate.text}`, [row11, eligibleRate]);
    const row14 = sheet.money('14', 'Actual amount of dividends other than eligible dividends received', input.dividendsWithoutSlip.other,
      'The actual amount received without an information slip', [{ input: 'dividendsWithoutSlip.other' }]);
    const row16 = sheet.money('16', 'Line 14 multiplied by the percentage from line 15. Include this amount on line 12010 of your return.',
      applyGrossUp(row14.amount, otherRate.grossUpRate), `${show(row14.amount)} times ${otherRate.grossUpRate.text}`, [row14, otherRate]);
    other.push(row16);
    total.push(addLines(sheet, '17', 'Line 13 plus line 16. Include this amount on line 12000 of your return.', [row13, row16]));
  }
  if (total.length === 0) return null;
  const t1 = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  if (other.length > 0) addLines(t1, '12010', 'Amount of dividends (other than eligible)', other);
  return addLines(t1, '12000', 'Amount of dividends (eligible and other than eligible)', total);
};

export const federalDividendCredit = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  if (draft.find('T1', '12000') === null) return null;
  const sheet = worksheet(draft.taxYear, '5000-D1', CREDIT_PART, draft.lines);
  const parts: LineAmount[] = [];
  const row3 = slipRow(input, sheet, '3', 'Boxes 12 and 26 of all T5 slips', ['box12', 'box26']);
  if (row3 !== null) parts.push(addLines(sheet, '5', 'Add lines 1 to 4.', [row3]));

  if (input.dividendsWithoutSlip !== null) {
    const rates = federalRates(rateFiles.federal, draft.taxYear);
    const otherRate = rates.rate('dividendOtherCreditRate');
    const eligibleRate = rates.rate('dividendEligibleCreditRate');
    const withoutSlip = draft.get('5000-D1', '17', INCOME_PART);
    const other = draft.get('5000-D1', '16', INCOME_PART);
    const a = sheet.money('A', 'Amount from line 12000 of your return (1)', withoutSlip.amount,
      'Only dividends not shown on an information slip: lines 12000 and 12010 worksheet line 17', [withoutSlip]);
    const b = sheet.money('B', 'Amount from line 12010 of your return (1)', other.amount,
      'Only dividends not shown on an information slip: lines 12000 and 12010 worksheet line 16', [other]);
    const c = sheet.money('C', 'Amount A minus amount B', subtract(a.amount, b.amount),
      `${show(a.amount)} minus ${show(b.amount)}`, [a, b]);
    const row6 = sheet.money('6', 'Line 6', applyRate(b.amount, otherRate.rate),
      `Amount B: ${show(b.amount)} times ${otherRate.rate.text}`, [b, otherRate]);
    const row7 = sheet.money('7', 'Line 7', applyRate(c.amount, eligibleRate.rate),
      `Amount C: ${show(c.amount)} times ${eligibleRate.rate.text}`, [c, eligibleRate]);
    const row8 = addLines(sheet, '8', 'Line 6 plus line 7', [row6, row7]);
    parts.push(row8);
    const row9 = addLines(sheet, '9', 'Line 5 plus line 8. Enter this amount on line 40425 of your return.', parts);
    return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('40425', 'Federal dividend tax credit (use Federal Worksheet)',
      row9.amount, 'Line 40425 worksheet line 9', [row9]);
  }
  const row5 = parts[0];
  if (row5 === undefined) return null;
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('40425', 'Federal dividend tax credit (use Federal Worksheet)',
    row5.amount, 'Line 40425 worksheet line 5; all dividends are shown on information slips', [row5]);
};
