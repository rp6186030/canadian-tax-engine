// Saskatchewan disability amount for self, SK428 line 58440 (row 36): 5008-C E (25) page 2,
// 5008-D E (25) page 2, "Line 58440", and 5008-PC, "Line 58440". Checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf
// https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html
// Only people aged 18 or older on December 31, 2025 reach here; sections/disabilityAmount.ts blocks
// under-18 claims. Medical expenses stay blocked, so the rule that limits attendant care together
// with this amount cannot apply yet.
import type { Draft } from '../draft';
import { ratesFor, show, worksheet, type LineAmount } from '../federal/worksheet';
import type { SupportedTaxInput } from '../input/types';
import type { RateFiles } from '../rate-file';

export const skDisabilityAmount = (_input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const federal = draft.find('T1', '31600');
  if (federal === null) return null;
  const amount = ratesFor('saskatchewan', rateFiles.saskatchewan, draft.taxYear).amount('disabilityAmount');
  return worksheet(draft.taxYear, 'SK428', undefined, draft.lines).money('58440', 'Disability amount for self', amount.amount,
    `Line 31600 of your return is claimed and you were 18 or older on December 31, ${draft.taxYear}, so enter ${show(amount.amount)}`,
    [federal, amount]);
};
