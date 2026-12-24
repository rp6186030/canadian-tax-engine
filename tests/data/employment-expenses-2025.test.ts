// Visually checked T2200 E (25) page 2 and T691 E (25) page 4 on 2026-12-23.
// T777 rows 20 and 48 use personal proportions, not fixed rates.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

test.each([
  ['homeOfficeWorkThreshold', 't2200', 'Page 2, Part C, question 4'],
  ['minimumTaxAddBackRate', 't691', 'Page 4, Part 1, line 79'],
] as const)('%s matches the printed 50%% and its source', (id, form, location) => {
  expect(parseRateFile(federal).values[id]).toMatchObject({
    kind: 'rate', rate: parseRate('50%'), source: {
      url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${form}/${form}-25e.pdf`,
      form: form.toUpperCase() + ' E (25)', location, dateChecked: '2026-12-23',
    },
  });
});
