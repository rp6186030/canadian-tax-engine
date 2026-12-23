// Saskatchewan home renovation and fertility credit rates, typed from the 2025 forms:
// Schedule SK(S12), 5008-S12 E (25) page 1 ($5,000, $6,000 for 65+, $1,000 base), and
// Form SK479, 5008-TC E (25) page 1 line 9 (50%, maximum $10,000).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { parseDollars } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

const { values } = parseRateFile(JSON.parse(readFileSync(resolve(process.cwd(), 'data/2025/saskatchewan.json'), 'utf8')));

const FORM_S12 = 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s12/5008-s12-25e.pdf';
const FORM_TC = 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-tc/5008-tc-25e.pdf';

describe('2025 Saskatchewan home renovation and fertility credit values', () => {
  test('Schedule SK(S12) home renovation amounts', () => {
    expect(values['homeRenovationExpensesMax']).toMatchObject({ kind: 'amount', amount: parseDollars('5000.00') });
    expect(values['homeRenovationSeniorExpensesMax']).toMatchObject({ kind: 'amount', amount: parseDollars('6000.00') });
    expect(values['homeRenovationBaseAmount']).toMatchObject({ kind: 'amount', amount: parseDollars('1000.00') });

    expect(values['homeRenovationExpensesMax']?.source).toMatchObject({
      url: FORM_S12, form: '5008-S12 E (25)', location: 'Page 1 of 1, line 1',
    });
    expect(values['homeRenovationSeniorExpensesMax']?.source).toMatchObject({
      url: FORM_S12, form: '5008-S12 E (25)', location: 'Page 1 of 1, footnote (1)',
    });
    expect(values['homeRenovationBaseAmount']?.source).toMatchObject({
      url: FORM_S12, form: '5008-S12 E (25)', location: 'Page 1 of 1, line 2',
    });
  });

  test('Form SK479 fertility treatment credit rate and maximum', () => {
    expect(values['fertilityCreditRate']).toMatchObject({ kind: 'rate', rate: parseRate('50%') });
    expect(values['fertilityCreditMax']).toMatchObject({ kind: 'amount', amount: parseDollars('10000.00') });

    for (const id of ['fertilityCreditRate', 'fertilityCreditMax']) {
      expect(values[id]?.source).toMatchObject({
        url: FORM_TC, form: '5008-TC E (25)', location: 'Page 1 of 1, line 9',
      });
    }
  });
});
