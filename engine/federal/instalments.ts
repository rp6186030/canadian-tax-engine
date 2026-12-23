// Tax paid by instalments, T1 line 47600: 5000-R E (25) page 8, row 164.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
import type { Draft } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { ZERO } from '../money';
import { worksheet, type LineAmount } from './worksheet';

export const instalmentsPaid = (input: SupportedTaxInput) => (draft: Draft): LineAmount | null => {
  const paid = input.taxInstalments ?? ZERO;
  if (paid === ZERO) return null;
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('47600', 'Tax paid by instalments', paid,
    'Total instalments you paid for 2025', [{ input: 'taxInstalments' }]);
};
