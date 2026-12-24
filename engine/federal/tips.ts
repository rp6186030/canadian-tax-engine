// T1 10400, 5000-R E (25) page 3, row 2. See docs/tips-2025.md (checked 2026-12-23).
import type { Draft } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { add, ZERO } from '../money';
import { show, worksheet, type LineAmount } from './worksheet';

export const tipsIncome = (input: SupportedTaxInput) => (draft: Draft): LineAmount | null => {
  const entry = input.otherEmploymentIncome;
  if (entry === null) return null;
  const { tips, occasionalEarnings } = entry;
  const amount = add(tips, occasionalEarnings);
  if (amount === ZERO) return null;
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('10400', 'Other employment income', amount,
    `Tips and gratuities ${show(tips)} plus occasional earnings ${show(occasionalEarnings)}`,
    [{ input: 'otherEmploymentIncome.tips' }, { input: 'otherEmploymentIncome.occasionalEarnings' }]);
};
