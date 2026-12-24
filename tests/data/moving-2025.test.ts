import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { minimumCloserKm, temporaryLivingDays } from '../../data/2025/moving';

test('T1-M E (25) page 4 line 3 and page 5 lines 9, 10 and 14', () => {
  expect(minimumCloserKm).toBe(40);
  expect(temporaryLivingDays).toBe(15);
  expect(federal.values['movingVacantHomeMaximum']).toMatchObject({
    kind: 'amount', amount: '5000.00',
    source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1-m/t1-m-25e.pdf',
      form: 'T1-M E (25)', location: 'Page 5, Part 4, line 14', dateChecked: '2026-12-23',
    },
  });
});
