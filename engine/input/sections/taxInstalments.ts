// Tax paid by instalments for 2025, T1 line 47600: one total, or null for none.
import type { Cents } from '../../money';
import type { Reader } from '../reader';
import type { Section } from '../section';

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
