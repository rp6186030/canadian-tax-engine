import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { parseRateFile } from '../../engine/rate-file';

test('T1032 E (25) lines 18 and 20, limits following lines 31 and 34, SK428 row 33', () => {
  const { values } = parseRateFile(federal);
  const source = { form: 'T1032 E (25)', dateChecked: '2026-12-24',
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1032/t1032-25e.pdf' };
  expect(values['pensionSplitYearMonths']).toMatchObject({ kind: 'multiplier',
    multiplier: { text: '12', numerator: 12, denominator: 1 },
    source: { ...source, location: 'Page 2, line 18, denominator and note 1' } });
  expect(values['pensionSplitMaximumRate']).toMatchObject({ kind: 'rate',
    rate: { text: '50%', numerator: 50n, denominator: 100n }, source: { ...source, location: 'Page 2, line 20' } });
  expect(values['pensionSplitNoteThreshold']).toMatchObject({ kind: 'amount', amount: 400000,
    source: { ...source, location: 'Page 3, line 33, note 1' } });
  expect(values['pensionIncomeMaximum']).toMatchObject({ amount: 200000 });
  expect(parseRateFile(sk).values['pensionIncomeMaximum']).toMatchObject({ amount: 100000 });
});
