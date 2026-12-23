// Saskatchewan first-time home buyers' amount, SK428 line 58357.
// Label and maximum: 5008-C E (25) page 2, row 30.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf
import type { Draft } from '../draft';
import { ratesFor, show, worksheet, type LineAmount } from '../federal/worksheet';
import type { SupportedTaxInput } from '../input/types';
import { ZERO } from '../money';
import type { RateFiles } from '../rate-file';

export const skFirstTimeHomeBuyersAmount = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const claim = input.homeBuyers?.saskatchewan ?? ZERO;
  if (claim === ZERO) return null;
  const maximum = ratesFor('saskatchewan', rateFiles.saskatchewan, draft.taxYear).amount('firstTimeHomeBuyersAmountMax');
  if (claim > maximum.amount) throw new Error(`SK428 line 58357 exceeds maximum ${show(maximum.amount)}.`);
  const working = claim === maximum.amount
    ? `Claim ${show(maximum.amount)}`
    : `Your claimed share of ${show(claim)} (maximum ${show(maximum.amount)})`;
  return worksheet(draft.taxYear, 'SK428', undefined, draft.lines).money(
    '58357', 'First-time home buyers\' amount', claim, working, [{ input: 'homeBuyers.saskatchewan' }, maximum],
  );
};
