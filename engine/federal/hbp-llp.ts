// Schedule 7 E (25), Part B instructions: each plan's undesignated minimum is T1 12900.
// Checked 2026-12-23; official sources and the supported contribution dates are in docs/hbp-llp-2025.md.
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import type { SupportedTaxInput } from '../input/types';
import { add, floorAtZero, subtract, ZERO } from '../money';
import { show, worksheet, type LineAmount } from './worksheet';

export const hbpLlpIncome = (input: SupportedTaxInput) => (draft: Draft): LineAmount | null => {
  const entry = input.rrspRepayments;
  if (entry === null) return null;
  const hbp = floorAtZero(subtract(entry.hbpRequired, entry.hbpDesignated));
  const llp = floorAtZero(subtract(entry.llpRequired, entry.llpDesignated));
  const amount = add(hbp, llp);
  if (amount === ZERO) return null;
  // These preceding Step 2 income lines have already been asked for. Guard the new total
  // before row 21 adds it, without hiding genuine calculation errors in a broad catch.
  const previous = ['10100', '10400', '11300', '11400', '11500', '11600', '11700', '11900',
    '12000', '12100', '12200', '12500', '12600', '12700', '12800'];
  const total = previous.reduce((sum, line) => sum + BigInt(draft.find('T1', line)?.amount ?? ZERO), BigInt(amount));
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('rrspRepayments', 'The repayment shortfalls and other income make a total too large. Check the entries.');
  }
  return worksheet(input.taxYear, 'T1', undefined, draft.lines).money('12900',
    'Registered retirement savings plan (RRSP) income (from all T4RSP slips)', amount,
    `HBP: ${show(entry.hbpRequired)} minus ${show(entry.hbpDesignated)}, not below zero, is ${show(hbp)}. LLP: ${show(entry.llpRequired)} minus ${show(entry.llpDesignated)}, not below zero, is ${show(llp)}. Add the two shortfalls`,
    ['hbpRequired', 'hbpDesignated', 'llpRequired', 'llpDesignated'].map(key => ({ input: `rrspRepayments.${key}` })));
};
