// Representation check only: no tax limit and no duplicate deduction calculation.
import { EntryError } from '../entry-error';
import type { LineAmount } from './worksheet';

export function checkDeductionTotal(parts: readonly (LineAmount | null)[]): void {
  const total = parts.reduce((sum, part) => sum + BigInt(part?.amount ?? 0), 0n);
  if (total > BigInt(Number.MAX_SAFE_INTEGER) || total < -BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('input', 'The deductions on line 23300 total more than this calculator can safely handle. Check the deduction entries.');
  }
}
