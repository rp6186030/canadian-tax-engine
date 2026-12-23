// Typed from the printed 2025 worksheets and T691, visually checked 2026-12-23.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

describe.each([
  ['federal', 'dividendEligibleGrossUp', '138%', '5000-d1', 'Page 1, Lines 12000 and 12010, row 12'],
  ['federal', 'dividendOtherGrossUp', '115%', '5000-d1', 'Page 1, Lines 12000 and 12010, row 15'],
  ['federal', 'dividendOtherCreditRate', '9.0301%', '5000-d1', 'Page 8, Line 40425, row 6'],
  ['federal', 'dividendEligibleCreditRate', '15.0198%', '5000-d1', 'Page 8, Line 40425, row 7'],
  ['federal', 'minimumTaxOtherDividendRate', '13.0435%', 't691', 'Page 5, Part 1, row 84'],
  ['federal', 'minimumTaxEligibleDividendRate', '27.5362%', 't691', 'Page 5, Part 1, row 85'],
  ['saskatchewan', 'dividendOtherCreditRate', '2.519%', '5008-d', 'Page 3, Line 61520, row 1'],
  ['saskatchewan', 'dividendEligibleCreditRate', '11%', '5008-d', 'Page 3, Line 61520, row 2'],
])('%s %s', (jurisdiction, id, rate, form, location) => {
  test('matches the printed percentage and records its source and check date', () => {
    const file = parseRateFile(JSON.parse(readFileSync(`data/2025/${jurisdiction}.json`, 'utf8')));
    const value = id.endsWith('GrossUp')
      ? { kind: 'grossUpRate', grossUpRate: parseRate(rate, { kind: 'grossUpRate' }) }
      : { kind: 'rate', rate: parseRate(rate) };
    expect(file.values[id]).toMatchObject({ ...value, source: {
      url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${form}/${form}-25e.pdf`,
      form: `${form.toUpperCase()} E (25)`, location, dateChecked: '2026-12-23',
    } });
  });
});
