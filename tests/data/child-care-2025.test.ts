import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';

test.each([
  ['childCareDependantIncome', 'amount', '16129.00', 'Page 2, Eligible child'],
  ['childCareYounger', 'amount', '8000.00', 'Page 3, Part B, line 1'],
  ['childCareOlder', 'amount', '5000.00', 'Page 3, Part B, line 3'],
  // Use the printed 2/3 exactly. A decimal percentage would change some answers.
  ['childCareEarnedNumerator', 'multiplier', '2', 'Page 3, Part B, line 6'],
  ['childCareEarnedDenominator', 'multiplier', '3', 'Page 3, Part B, line 6'],
  ['childCarePeriodRate', 'rate', '2.5%', 'Page 4, Part C, line 10'],
] as const)('T778 E (25) %s', (id, kind, value, location) => {
  expect(federal.values[id]).toMatchObject({ kind, [kind]: value, source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf',
    form: 'T778 E (25)', location, dateChecked: '2026-12-24',
  } });
});
