// Disability amount for self, T1 line 31600 (row 99): 5000-R E (25) page 6 and 5000-D1 E (25)
// page 5, "Line 31600". Checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf
// Only people aged 18 or older on December 31, 2025 reach here; sections/disabilityAmount.ts blocks
// under-18 claims because the supplement needs care expenses claimed by you or another person.
// Medical expenses stay blocked, so the rule that limits attendant care together with this amount
// cannot apply yet.
import type { Draft } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import type { RateFiles } from '../rate-file';
import { federalRates, show, worksheet, type LineAmount } from './worksheet';

export const federalDisabilityAmount = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  if (input.disabilityAmount === null) return null;
  const amount = federalRates(rateFiles.federal, draft.taxYear).amount('disabilityAmount');
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('31600', 'Disability amount for self', amount.amount,
    `18 years of age or older on December 31, ${draft.taxYear}, so claim ${show(amount.amount)}`,
    [{ input: 'disabilityAmount.meetsConditions' }, amount]);
};
