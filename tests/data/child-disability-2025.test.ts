import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';

test.each([
  [federal.values['childCaregiver'], '2687.00', '5000-R', 'Page 5, line 30500, row 83'],
  [federal.values['childCareDisability'], '11000.00', 'T778', 'Page 3, Part B, line 2 (67960)'],
  [federal.values['childDisabilityBase'], '10138.00', '5000-D1', 'Page 6, line 31800, row 1'],
  [federal.values['childDisabilitySupplement'], '5914.00', '5000-D1', 'Page 6, line 31800, row 2'],
  [federal.values['childDisabilityThreshold'], '3464.00', '5000-D1', 'Page 6, line 31800, row 4'],
  [federal.values['childDisabilityMaximum'], '16052.00', '5000-D1', 'Page 6, line 31800, row 8'],
  [sk.values['childDisabilityBase'], '13986.00', '5008-D', 'Page 2, line 58480, row 1'],
  [sk.values['childDisabilitySupplement'], '13986.00', '5008-D', 'Page 2, line 58480, row 2'],
  [sk.values['childDisabilityThreshold'], '3277.00', '5008-D', 'Page 2, line 58480, row 4'],
  [sk.values['childDisabilityMaximum'], '27972.00', '5008-D', 'Page 2, line 58480, row 7'],
] as const)('$2 $3', (value, amount, form, location) => {
  const id = form.toLowerCase();
  expect(value).toMatchObject({ kind: 'amount', amount, source: {
    form: form + ' E (25)', location, dateChecked: '2026-12-24',
    url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${id}/${id}-25e.pdf`,
  } });
});
