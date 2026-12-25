// Rechecked on the rendered E (25) forms on 2026-12-24.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

test.each([
  ['tuitionTransferMaximum', 500000, '5000-S11', 'Page 2, line 21'],
  ['medicalIncomeMaximum', 283400, '5000-R', 'Page 6, row 109'],
] as const)('%s matches the student or dependant’s return', (id, amount, form, location) => {
  const name = form.toLowerCase();
  expect(parseRateFile(federal).values[id]).toMatchObject({
    kind: 'amount', amount, source: { form: form + ' E (25)', location, dateChecked: '2026-12-23',
      url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${name}/${name}-25e.pdf` },
  });
});
