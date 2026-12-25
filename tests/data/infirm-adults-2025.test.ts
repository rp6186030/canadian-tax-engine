import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';

test.each([
  ['infirmPartner', '2687.00', 'Page 2, line 30300, row 2 (51090)'],
  ['infirmEligibleDependant', '2687.00', 'Page 4, line 30400, row 2 (51100)'],
  ['infirmAdultThreshold', '8624.00', 'Page 4, instructions above the line 30425 calculation'],
  ['infirmAdultBase', '28798.00', 'Page 4, line 30425, row 1'],
  ['infirmAdultMaximum', '8601.00', 'Page 4, line 30425, row 3'],
] as const)('Schedule 5 (25) %s', (key, amount, location) => {
  expect(federal.values[key]).toMatchObject({ kind: 'amount', amount, source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf',
    form: '5000-S5 E (25)', location, dateChecked: '2026-12-24',
  } });
});

test('SK428 (25) page 1 uses the same unadjusted amounts for rows 11–13 and 14–16', () => {
  for (const group of ['partner', 'eligibleDependant'] as const) {
    expect(sk.values[`${group}Base`].amount).toBe('21440.00');
    expect(sk.values[`${group}Maximum`].amount).toBe('19491.00');
  }
});
