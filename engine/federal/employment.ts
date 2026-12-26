// Issue 67: only an empty T4 list permits missing T4 employment lines. Supported amounts
// on line 10400 are handled separately from T4 slips and payroll contributions.
import { hasPartnershipBusiness } from '../input/sections/t5013';
import type { TaxInput } from '../input/types';
import { ZERO } from '../money';
import { addLines, type LineAmount, type Worksheet } from './worksheet';

export const hasEmployment = (input: Pick<TaxInput, 't4Slips'>): boolean => input.t4Slips.length > 0;

export type PensionableNet = LineAmount & { readonly partnership?: LineAmount };
export const netSources = (net: PensionableNet) => net.partnership ? [net, net.partnership] : [net];
export const hasBusinessNet = (input: TaxInput) => !!input.selfEmployment || !!input.farming || hasPartnershipBusiness(input);

// Schedule 8 (25) p. 1: a business with only a retiring allowance uses Part 4.
// Keep Part 3 for pensionable earnings or deductions that may be refundable.
export const hasEmploymentCpp = (input: TaxInput): boolean => hasBusinessNet(input)
  ? input.t4Slips.some(s => s.box14 || s.box26 || s.box16 || s.box16A)
  : hasEmployment(input);

// Keep the explicit T4 zeros on the return (#67) without inventing Part 3 rows.
export function zeroEmploymentCpp(sheet: Worksheet, line: string, label: string): LineAmount {
  return sheet.money(line, label, ZERO, 'No T4 pay, pensionable earnings or CPP deducted', [{ input: 't4Slips' }]);
}

export function employmentLine<T>(
  employed: boolean, source: LineAmount | null, line: string, write: (source: LineAmount) => T,
): T | null {
  // A T1212 disposition creates employment income even without a payroll slip.
  if (!employed && (line !== '10100' || !source)) return null;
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
