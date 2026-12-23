// Lines worked out by their own file, by printed form and line, such as 'T1 33200' or 'SK428 73'.
// Each calculation runs when its form reaches that line, so earlier lines are ready to read.
import type { AddedLines } from './draft';
import { interestLine } from './federal/interest';
import type { SupportedTaxInput } from './input/types';
import type { RateFiles } from './rate-file';

export type AddedLine = (input: SupportedTaxInput, rateFiles: RateFiles) => AddedLines[string];

export const ADDED_LINES: Readonly<Record<string, AddedLine>> = {
  'T1 12100': interestLine,
};

export function addedLinesFor(input: SupportedTaxInput, rateFiles: RateFiles, registered = ADDED_LINES): AddedLines {
  return Object.fromEntries(Object.entries(registered).map(([name, line]) => [name, line(input, rateFiles)]));
}
