// Saskatchewan political contribution tax credit, SK428 lines 63554 and 73: Worksheet SK428
// (5008-D E (25)) page 3, "Line 73". Labels of the form lines are from 5008-C E (25) page 3.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf
import type { Draft } from '../draft';
import { politicalColumn } from '../federal/political';
import { ratesFor, show, worksheet, type LineAmount } from '../federal/worksheet';
import type { SupportedTaxInput } from '../input/types';
import { ZERO } from '../money';
import type { RateFiles } from '../rate-file';

export const saskatchewanPoliticalCredit = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const amount = input.politicalContributions?.saskatchewan ?? ZERO;
  if (amount === ZERO) return null;
  const rates = ratesFor('saskatchewan', rateFiles.saskatchewan, draft.taxYear);
  const form = worksheet(draft.taxYear, 'SK428', undefined, draft.lines);
  const total = form.money('63554', 'Saskatchewan political contributions made in 2025', amount,
    'Eligible amount on your official receipts', [{ input: 'politicalContributions.saskatchewan' }]);
  const label = 'Saskatchewan political contribution tax credit (use Worksheet SK428)';
  const maximumAt = rates.amount('politicalCreditMaximumAt');

  // "more than $1,275", unlike the federal "$1,275 or more".
  if (total.amount > maximumAt.amount) {
    const maximum = rates.amount('politicalCreditMaximum');
    return form.money('73', label, maximum.amount,
      `Line 63554 is more than ${show(maximumAt.amount)}, so enter ${show(maximum.amount)}`, [total, maximumAt, maximum]);
  }
  const sheet = worksheet(draft.taxYear, '5008-D', 'Line 73 worksheet', draft.lines);
  const row7 = politicalColumn(sheet, rates, total, {
    row1: 'Enter your total political contributions from line 63554 of your Form SK428.',
    row3: 'Line 1 minus line 2 (cannot be negative)',
  });
  return form.money('73', label, row7.amount, 'Line 73 worksheet line 7', [row7]);
};
