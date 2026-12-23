// Political contributions for T1 line 40900 and SK428 line 63554: the eligible amounts on official
// receipts for 2025. Only single people are supported, so there are no spouse's receipts to add.
import type { Cents } from '../../money';
import type { Reader } from '../reader';
import type { Section } from '../section';

export type PoliticalContributionsInput = {
  readonly federal: Cents;
  readonly saskatchewan: Cents;
};

function read(reader: Reader, raw: unknown, path: string): PoliticalContributionsInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there are none if you made no political contributions.');
  const obj = reader.object(raw, path, ['federal', 'saskatchewan']);
  if (obj === undefined) return undefined;
  const federal = reader.requiredMoney(obj, 'federal', path);
  const saskatchewan = reader.requiredMoney(obj, 'saskatchewan', path);
  return federal === undefined || saskatchewan === undefined ? undefined : { federal, saskatchewan };
}

export const politicalContributions: Section<PoliticalContributionsInput | null> = {
  none: null,
  read,
  reasons: () => [],
  warnings: () => [],
  feeds: () => [], // the worksheets work out lines 40900 and 63554
};
