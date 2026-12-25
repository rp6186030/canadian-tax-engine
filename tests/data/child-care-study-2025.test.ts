import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';

// T778 E (25), page 4. Line 21 prints 2/3, not a rounded percentage.
test.each([
  ['childCareStudyRate', 'rate', '2.5%', 15],
  ['childCareNetNumerator', 'multiplier', '2', 21],
  ['childCareNetDenominator', 'multiplier', '3', 21],
] as const)('Part D %s', (id, kind, value, line) => {
  expect(federal.values[id]).toMatchObject({ kind, [kind]: value, source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf',
    form: 'T778 E (25)', location: 'Page 4, Part D, line ' + line, dateChecked: '2026-12-25',
  } });
});
