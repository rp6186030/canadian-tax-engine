// No new rate or dollar cap applies to line 21200. Recheck the existing T691 values used by dues.
// Visually checked T691 E (25), pages 4-5, on 2026-12-23.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseDollars } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

test('the minimum-tax values affected by dues match the 2025 form', () => {
  const { values } = parseRateFile(federal);
  const expected = [
    ['minimumTaxAddBackRate', '50%', 'Page 4, Part 1, line 79'],
    ['minimumTaxRate', '20.5%', 'Page 5, Part 1, line 96'],
    ['minimumTaxCreditRate', '50%', 'Page 5, Part 1, line 98'],
  ] as const;
  for (const [id, rate, location] of expected) {
    expect(values[id]).toMatchObject({ kind: 'rate', rate: parseRate(rate), source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf',
      form: 'T691 E (25)', location,
    } });
  }
  expect(values['minimumTaxBasicExemption']).toMatchObject({ kind: 'amount', amount: parseDollars('177882.00'), source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf',
    form: 'T691 E (25)', location: 'Page 5, Part 1, line 94',
  } });
});
