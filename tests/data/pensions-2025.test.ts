import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { parseRateFile } from '../../engine/rate-file';

test('5000-D1 page 5 and SK428 row 33 cap the amounts independently', () => {
  // Born on or before December 31, 1960 means age 65 or older at the end of 2025.
  expect(parseRateFile(federal).values['seniorLatestBirthDate']).toMatchObject({ date: '1960-12-31' });
  for (const [file, amount, form, location] of [
    [federal, 200000, '5000-D1', 'Page 5, line 31400, after row 8'],
    [sk, 100000, '5008-C', 'Page 2, line 58360, row 33'],
  ] as const) {
    const id = form.toLowerCase();
    expect(parseRateFile(file).values['pensionIncomeMaximum']).toMatchObject({ kind: 'amount', amount, source: {
      form: form + ' E (25)', location, dateChecked: '2026-12-24',
      url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${id}/${id}-25e.pdf`,
    } });
  }
});
