// 5000-D1 E (25) p2 has only an addition, with no dollar cap or new rate.
// T691 E (25) p4 row79 supplies the existing 50% add-back rate. Visually checked 2026-12-23.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

test('the existing T691 property-expense add-back percentage and source match the 2025 form', () => {
  expect(parseRateFile(federal).values['minimumTaxAddBackRate']).toMatchObject({
    kind: 'rate', rate: parseRate('50%'), source: {
      form: 'T691 E (25)', location: 'Page 4, Part 1, line 79', dateChecked: '2026-12-23',
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf',
    },
  });
  expect(federal.values.minimumTaxAddBackRate.source.location).toMatch(/79/);
});
