import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';

test.each([
  ['disabilitySupportsWeekly', '375.00', 'Page 1, Step 2, line 9'],
  ['disabilitySupportsMaximum', '15000.00', 'Page 1, Step 2, line 10'],
] as const)('T929 E (24), current edition for 2025, %s', (id, amount, location) => {
  expect(federal.values[id]).toMatchObject({ kind: 'amount', amount, source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t929/t929-24e.pdf',
    form: 'T929 E (24)', location, dateChecked: '2026-12-25',
  } });
});
