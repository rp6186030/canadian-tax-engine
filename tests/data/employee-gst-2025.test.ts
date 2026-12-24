// GST370 E (25), checked visually on 2026-12-24. Chart 1 gives the rates.
// Part B extracts the tax from a tax-inclusive price, once per column.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

const file = parseRateFile(federal);
test.each([
  ['employeeGst3A', '3A', 1, 4, '5%', 5n, 105n],
  ['employeeGst3B', '3B', 2, 9, '13%', 13n, 113n],
  ['employeeGst3C', '3C', 2, 10, '14%', 14n, 114n],
  ['employeeGst3D', '3D', 2, 11, '15%', 15n, 115n],
] as const)('GST370 column %s matches the printed rate and fraction', (id, col, page, line, text, numerator, divisor) => {
  const value = file.values[id];
  expect(value).toMatchObject({
    kind: 'rate', rate: { text, numerator },
    description: `Employee rebate, tax included in column ${col} expenses (${numerator}/${divisor})`,
    source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/gst370/gst370-25e.pdf',
      form: 'GST370 E (25)', location: `Page 4, Chart 1 column ${col} and page ${page}, Part B line ${line}`,
      dateChecked: '2026-12-24',
    },
  });
  if (value?.kind !== 'rate') throw new Error('Missing GST370 rate');
  expect(value.rate.denominator + value.rate.numerator).toBe(divisor);
});
