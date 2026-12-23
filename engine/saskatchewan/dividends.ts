// 5008-D E (25), page 3, Line 61520. Return label: 5008-C E (25), page 3.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf
// Checked against the printed pages 2026-12-23.
import type { Draft } from '../draft';
import { addLines, ratesFor, show, worksheet, type LineAmount } from '../federal/worksheet';
import type { SupportedTaxInput } from '../input/types';
import { subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';

export const saskatchewanDividendCredit = (_input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const total = draft.find('T1', '12000');
  if (total === null) return null;
  const other = draft.find('T1', '12010');
  const sheet = worksheet(draft.taxYear, '5008-D', 'Line 61520 worksheet', draft.lines);
  const rates = ratesFor('saskatchewan', rateFiles.saskatchewan, draft.taxYear);
  const a = sheet.money('A', 'Amount from line 12000 of your return', total.amount, 'T1 line 12000', [total]);
  const b = other === null ? null : sheet.money('B', 'Amount from line 12010 of your return', other.amount, 'T1 line 12010', [other]);
  const c = sheet.money('C', 'Amount A minus amount B', subtract(a.amount, b?.amount ?? ZERO),
    b === null ? 'Amount A. Amount B is blank' : `${show(a.amount)} minus ${show(b.amount)}`, b === null ? [a] : [a, b]);
  const parts: LineAmount[] = [];
  if (b !== null) {
    const rate = rates.rate('dividendOtherCreditRate');
    parts.push(sheet.money('1', 'Line 1', applyRate(b.amount, rate.rate), `Amount B: ${show(b.amount)} times ${rate.rate.text}`, [b, rate]));
  }
  const rate = rates.rate('dividendEligibleCreditRate');
  parts.push(sheet.money('2', 'Line 2', applyRate(c.amount, rate.rate), `Amount C: ${show(c.amount)} times ${rate.rate.text}`, [c, rate]));
  const row3 = addLines(sheet, '3', 'Line 1 plus line 2. Enter this amount on line 61520 of your Form SK428.', parts);
  return worksheet(draft.taxYear, 'SK428', undefined, draft.lines).money('61520', 'Saskatchewan dividend tax credit (use Worksheet SK428)',
    row3.amount, 'Line 61520 worksheet line 3', [row3]);
};
