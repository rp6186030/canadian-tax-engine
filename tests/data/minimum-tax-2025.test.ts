import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';

const file = parseRateFile(JSON.parse(readFileSync(fileURLToPath(new URL('../../data/2025/federal.json', import.meta.url)), 'utf8')));
const URL_T691 = 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf';

describe('2025 Form T691 values', () => {
  // Printed on T691 E (25) Part 1.
  test.each([
    ['minimumTaxAddBackRate', '50%', 'line 79'],
    ['minimumTaxRate', '20.5%', 'line 96'],
    ['minimumTaxCreditRate', '50%', 'line 98'],
    ['minimumTaxDonationRate', '80%', 'line 99'],
  ])('%s is %s', (id, printed, line) => {
    const value = file.values[id];
    expect(value).toMatchObject({ kind: 'rate', rate: { text: printed }, source: { url: URL_T691, form: 'T691 E (25)' } });
    expect(value?.source.location).toContain(line);
  });

  test('the basic exemption on line 94 is $177,882.00', () => {
    const value = file.values['minimumTaxBasicExemption'];
    expect(value).toMatchObject({ kind: 'amount', amount: parseDollars('177882.00'), source: { url: URL_T691, form: 'T691 E (25)' } });
    expect(value?.source.location).toContain('line 94');
  });
});
