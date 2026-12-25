// Federal political contribution tax credit, T1 lines 40900 and 41000: 5000-D1 E (25) page 8,
// "Line 41000". Labels of the return lines are from 5000-R E (25) page 7.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf
import type { Draft } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { add, floorAtZero, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { federalRates, show, worksheet, type LineAmount, type Rates, type Worksheet } from './worksheet';

// The three printed columns, which the federal and Saskatchewan worksheets lay out the same way.
// total is the line holding the contributions. Returns row 7. Row 4 is a printed percentage.
// Rows 2 and 6 have no printed label, so they are named by number.
export function politicalColumn(
  sheet: Worksheet, rates: Rates, total: LineAmount, labels: { readonly row1: string; readonly row3: string },
): LineAmount {
  const column = rates.bracketFor('politicalCreditColumns', total.amount);
  const { over, upTo, rate, constant } = column.bracket;
  let heading = `Line ${total.ref.line} is more than ${show(over)}`;
  if (upTo !== null) heading = over === ZERO ? `Line ${total.ref.line} is ${show(upTo)} or less` : `${heading} but not more than ${show(upTo)}`;

  const l1 = sheet.money('1', labels.row1, total.amount, `Line ${total.ref.line}`, [total]);
  const l2 = sheet.money('2', 'Line 2', over, `Amount subtracted from line 1, printed in the column: ${heading}`, [l1, column]);
  const l3 = sheet.money('3', labels.row3, floorAtZero(subtract(l1.amount, l2.amount)),
    `${show(l1.amount)} minus ${show(l2.amount)}`, [l1, l2]);
  const l5 = sheet.money('5', 'Line 3 multiplied by the percentage from line 4', applyRate(l3.amount, rate),
    `${show(l3.amount)} times ${rate.text}`, [l3, column]);
  const l6 = sheet.money('6', 'Line 6', constant, `Amount added to line 5, printed in the column: ${heading}`, [column]);
  return sheet.money('7', 'Line 5 plus line 6', add(l5.amount, l6.amount), `${show(l5.amount)} plus ${show(l6.amount)}`, [l5, l6]);
}

export const federalPoliticalCredit = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const amount = input.politicalContributions?.federal ?? ZERO;
  if (amount === ZERO) return null;
  const rates = federalRates(rateFiles.federal, draft.taxYear);
  const t1 = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  const total = t1.money('40900', 'Total federal political contributions (attach receipts)', amount,
    input.partner ? 'Eligible amount on federal receipts from either of you' : 'Eligible amount on your official receipts',
    [{ input: 'politicalContributions.federal' }, ...(input.partner ? [{ input: 'maritalStatus' }] : [])]);
  const label = 'Federal political contribution tax credit (use Federal Worksheet)';
  const maximumAt = rates.amount('politicalCreditMaximumAt');

  // "$1,275 or more": the maximum is entered and the worksheet is not used.
  if (total.amount >= maximumAt.amount) {
    const maximum = rates.amount('politicalCreditMaximum');
    return t1.money('41000', label, maximum.amount,
      `Line 40900 is ${show(maximumAt.amount)} or more, so enter ${show(maximum.amount)}`, [total, maximumAt, maximum]);
  }
  const sheet = worksheet(draft.taxYear, '5000-D1', 'Line 41000 worksheet', draft.lines);
  const row7 = politicalColumn(sheet, rates, total, {
    row1: 'Total federal political contributions from line 40900 of your return',
    row3: 'Line 1 minus line 2 (if negative, enter "0")',
  });
  return t1.money('41000', label, row7.amount, 'Line 41000 worksheet line 7', [row7]);
};
