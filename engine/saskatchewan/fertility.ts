// Saskatchewan fertility treatment tax credit, Form SK479 (5008-TC E (25)) line 61268, row 9 and
// row 10, carried to T1 line 47900 (5000-R E (25) page 8, row 165).
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-tc/5008-tc-25e.pdf
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
// Form SK479 row 8 (active families benefit, line 59800) stays blocked by dependants.
import type { Draft } from '../draft';
import { addLines, ratesFor, show, worksheet, type LineAmount } from '../federal/worksheet';
import type { SupportedTaxInput } from '../input/types';
import { minCents, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';

export const skFertilityCredit = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const expenses = input.skFertility?.expenses ?? ZERO;
  if (expenses === ZERO) return null;

  const rates = ratesFor('saskatchewan', rateFiles.saskatchewan, draft.taxYear);
  const rate = rates.rate('fertilityCreditRate');
  const maximum = rates.amount('fertilityCreditMax');

  const sk479 = worksheet(draft.taxYear, 'SK479', undefined, draft.lines);
  const l61268 = sk479.money('61268', 'Eligible medical expenses for fertility treatments', expenses,
    'Your eligible fertility treatment expenses', [{ input: 'skFertility.expenses' }]);
  const raw = applyRate(l61268.amount, rate.rate);
  const capped = minCents(raw, maximum.amount);
  const row9Working = raw > maximum.amount
    ? `${show(l61268.amount)} times ${rate.rate.text}, limited to ${show(maximum.amount)}`
    : `${show(l61268.amount)} times ${rate.rate.text}`;
  const l9 = sk479.money('9', 'Fertility treatment tax credit', capped, row9Working, [l61268, rate, maximum]);
  const l10 = addLines(sk479, '10', 'Line 8 plus line 9.', [l9]);

  const t1 = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  return t1.money('47900', 'Provincial or territorial credits (complete Form 479, if it applies)', l10.amount,
    'Form SK479, line 10', [l10]);
};
