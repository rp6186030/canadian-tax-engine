import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { parseDollars } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

const file = parseRateFile(JSON.parse(readFileSync(new URL('../../data/2025/federal.json', import.meta.url), 'utf8')));
describe('Schedule 12 E (25), page 3', () => {
  test('line 4 is $50,000 and line 9 is 14.5%, not the earlier 15%', () => {
    expect(file.values.multigenerationalExpensesMax).toMatchObject({ kind: 'amount', amount: parseDollars('50000.00') });
    expect(file.values.multigenerationalCreditRate).toMatchObject({ kind: 'rate', rate: parseRate('14.5%') });
  });
  test.each([
    ['multigenerationalExpensesMax', 'Page 3, Step 1, lines 3 and 4'],
    ['multigenerationalCreditRate', 'Page 3, Step 2, line 9'],
  ])('%s has its exact source and checked date', (id, location) => {
    expect(file.values[id]?.source).toEqual({
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s12/5000-s12-25e.pdf',
      form: '5000-S12 E (25)', location, dateChecked: '2026-12-23',
    });
  });
});
