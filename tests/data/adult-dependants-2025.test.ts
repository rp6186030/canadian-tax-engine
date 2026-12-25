import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';

test.each([
  [federal.values['adultCaregiverBase'], '28798.00', '5000-S5', 'Page 5, line 30450, row 1'],
  [federal.values['adultCaregiverMaximum'], '8601.00', '5000-S5', 'Page 5, line 30450, row 3'],
  [sk.values['infirmDependantBase'], '21924.00', '5008-D', 'Page 1, line 58200, row 1'],
  [sk.values['infirmDependantMaximum'], '13986.00', '5008-D', 'Page 1, line 58200, row 3'],
  [sk.values['adultCaregiverBase'], '33094.00', '5008-D', 'Page 1, line 58400, row 1'],
  [sk.values['adultCaregiverMaximum'], '13986.00', '5008-D', 'Page 1, line 58400, row 3'],
  [federal.values['childDisabilityBase'], '10138.00', '5000-D1', 'Page 6, line 31800, row 1'],
  [federal.values['childDisabilityMaximum'], '16052.00', '5000-D1', 'Page 6, line 31800, row 8'],
  [sk.values['childDisabilityBase'], '13986.00', '5008-D', 'Page 2, line 58480, row 1'],
  [sk.values['childDisabilityMaximum'], '27972.00', '5008-D', 'Page 2, line 58480, row 7'],
] as const)('%s from %s on %s %s', (value, amount, form, location) => {
  const id = form.toLowerCase();
  expect(value).toMatchObject({ kind: 'amount', amount, source: {
    url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${id}/${id}-25e.pdf`,
    form: form + ' E (25)', location, dateChecked: '2026-12-24',
  } });
});
