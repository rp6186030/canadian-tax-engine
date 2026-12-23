// 5000-R E (25), page 4, row 39: receipts plus box 44 of all T4 slips, with no fixed cap.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
// Checked 2026-12-23. Eligibility and no double counting: docs/other-dues-2025.md.
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import { cents } from '../money';
import { FED_LINES } from './fed-lines';
import { show, worksheet, type LineAmount } from './worksheet';

export const annualDues = () => (draft: Draft): LineAmount | null => {
  const entries = draft.fed('21200');
  if (entries.length === 0) return null;
  let total = 0n;
  for (const entry of entries) {
    total += BigInt(entry.amount);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new EntryError(entry.input, 'The combined dues are too large to calculate safely. Check the dues and T4 box 44 entries.');
    }
  }
  // Preserve the existing working for T4-only returns, including a blank/zero otherDues claim.
  const heading = entries.some(entry => entry.input === 'otherDues.amount')
    ? 'T4 box 44 amounts and eligible dues from receipts' : 'Sum of slips';
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('21200', FED_LINES['21200'], cents(Number(total)),
    `${heading}: ${entries.map(entry => show(entry.amount)).join(' + ')}`, entries.map(({ input }) => ({ input })));
};
