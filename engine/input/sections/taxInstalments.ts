// Tax paid by instalments for 2025, T1 line 47600: one total, or null for none.
import type { Cents } from '../../money';
import type { Reader } from '../reader';
import type { Section } from '../section';

// The question behind the entry. canada.ca "Line 47600 - Tax paid by instalments", checked 2026-12-22.
// https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-47600-tax-paid-instalments.html
export const INSTALMENTS_QUESTION =
  'What is the total you paid in instalments for your 2025 tax? Include any payment that is missing from the CRA\'s instalment reminder or summary. Do not include tax deducted on your slips, which is already counted on line 43700.';

function read(reader: Reader, raw: unknown, path: string): Cents | null | undefined {
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there are none if you paid no instalments.');
  return reader.money({ [path]: raw }, path, '');
}

export const taxInstalments: Section<Cents | null> = {
  none: null,
  read,
  reasons: () => [],
  warnings: () => [],
  feeds: () => [], // an added calculation writes line 47600, because a slip total would be worded wrongly
};
