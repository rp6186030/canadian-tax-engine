// Lines worked out by their own file, by printed form and line, such as 'T1 33200' or 'SK428 73'.
// Each calculation runs when its form reaches that line, so earlier lines are ready to read.
import type { AddedLines } from './draft';
import { federalPoliticalCredit } from './federal/political';
import type { SupportedTaxInput } from './input/types';
import type { RateFiles } from './rate-file';
import { saskatchewanPoliticalCredit } from './saskatchewan/political';

type AddedLine = (input: SupportedTaxInput, rateFiles: RateFiles) => AddedLines[string];

const ADDED_LINES: Readonly<Record<string, AddedLine>> = {
  'T1 41000': federalPoliticalCredit,
  'SK428 73': saskatchewanPoliticalCredit,
};

export function addedLinesFor(input: SupportedTaxInput, rateFiles: RateFiles): AddedLines {
  return Object.fromEntries(Object.entries(ADDED_LINES).map(([name, line]) => [name, line(input, rateFiles)]));
}
