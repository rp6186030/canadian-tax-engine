import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';

// T1223 E (25) p2. Line 2 prints 1/3. Only line 4 caps the monthly product.
test.each([
  ['clergyNumerator', 'multiplier', '1', 'line 2'],
  ['clergyDenominator', 'multiplier', '3', 'line 2'],
  ['clergyMonthly', 'amount', '1000.00', 'line 4'],
  ['clergyMaximum', 'amount', '10000.00', 'line 4'],
  ['clergyYearMonths', 'multiplier', '12', 'months in 2025'],
] as const)('T1223 %s', (key, kind, value, row) => {
  expect(federal.values[key]).toMatchObject({ kind, [kind]: value, source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1223/t1223-25e.pdf',
    form: 'T1223 E (25)', location: 'Page 2, Part C (B), ' + row, dateChecked: '2026-12-25',
  } });
});
