// Issue 67: only an empty T4 list permits missing T4 employment lines. Supported amounts
// on line 10400 are handled separately from T4 slips and payroll contributions.
import type { TaxInput } from '../input/types';
import { ZERO } from '../money';
import { addLines, type LineAmount, type Worksheet } from './worksheet';

export const hasEmployment = (input: Pick<TaxInput, 't4Slips'>): boolean => input.t4Slips.length > 0;

export function employmentLine<T>(
  employed: boolean, source: LineAmount | null, line: string, write: (source: LineAmount) => T,
): T | null {
  if (!employed) return null;
  if (source === null) throw new Error(`T1 line ${line}: required when a T4 is entered.`);
  return write(source);
}

// Keep the existing printed totals even when their employment items are blank (issue 67
// display decision). Do not relax addLines for any other caller or a return with a T4.
export function employmentTotal(
  employed: boolean, sheet: Worksheet, line: string, label: string, parts: readonly (LineAmount | null)[],
): LineAmount {
  const present = parts.filter(part => part !== null);
  if (!employed && present.length === 0) {
    return sheet.money(line, label, ZERO, 'Nothing was entered for the lines in this total, so zero', [{ input: 't4Slips' }]);
  }
  return addLines(sheet, line, label, present);
}
