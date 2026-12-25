// Rechecked on the rendered E (25) forms on 2026-12-24.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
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

test('the caregiver question uses the SK428 worksheet base for line 58400', () => {
  expect(parseRateFile(sk).values['caregiverBase']).toMatchObject({
    kind: 'amount', amount: 3309400, source: {
      form: '5008-D E (25)', location: 'Page 1, line 58400, row 1', dateChecked: '2026-12-24',
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf',
    },
  });
});

test('the infirm dependant question uses the Schedule 5 base for line 30450', () => {
  expect(parseRateFile(federal).values['adultCaregiverBase']).toMatchObject({
    kind: 'amount', amount: 2879800, source: {
      form: '5000-S5 E (25)', location: 'Page 5, line 30450, row 1', dateChecked: '2026-12-24',
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf',
    },
  });
});
