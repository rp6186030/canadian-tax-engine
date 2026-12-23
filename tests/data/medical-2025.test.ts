// Copied from 5000-R p6, 5000-D1 p9, and 5008-C p2, all E (25), checked 2026-12-23.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { parseRateFile } from '../../engine/rate-file';
import { parseDollars } from '../../engine/money';
import { parseRate } from '../../engine/rate';

describe('2025 medical rates and sources', () => {
  test.each([
    ['federal', 'medicalIncomeRate', 'rate', '3%', '5000-R', 'Page 6, row 108'],
    ['federal', 'medicalIncomeMaximum', 'amount', '2834.00', '5000-R', 'Page 6, row 109'],
    ['saskatchewan', 'medicalIncomeRate', 'rate', '3%', '5008-C', 'Page 2, row 45'],
    ['saskatchewan', 'medicalIncomeMaximum', 'amount', '2681.00', '5008-C', 'Page 2, row 47'],
    ['federal', 'medicalSupplementEarnedMinimum', 'amount', '4390.00', '5000-D1', 'Page 9, Line 45200 eligibility'],
    ['federal', 'medicalSupplementNetLimit', 'amount', '63374.00', '5000-D1', 'Page 9, Line 45200 eligibility'],
    ['federal', 'medicalSupplementThreshold', 'amount', '33294.00', '5000-D1', 'Page 9, Line 45200 row 7'],
    ['federal', 'medicalSupplementRate', 'rate', '25%', '5000-D1', 'Page 9, Line 45200 row 12'],
    ['federal', 'medicalSupplementMaximum', 'amount', '1504.00', '5000-D1', 'Page 9, Line 45200 row 14'],
    ['federal', 'medicalSupplementReductionRate', 'rate', '5%', '5000-D1', 'Page 9, Line 45200 row 15'],
    ['federal', 'medicalSupplementBornBy', 'date', '2007-12-31', '5000-D1', 'Page 9, Line 45200 eligibility'],
  ])('%s %s matches its printed row', (jurisdiction, id, kind, value, form, location) => {
    const file = parseRateFile(JSON.parse(readFileSync(`data/2025/${jurisdiction}.json`, 'utf8')));
    expect(file.values[id]).toMatchObject({ kind,
      [kind!]: kind === 'amount' ? parseDollars(value!) : kind === 'rate' ? parseRate(value!) : value,
      source: { form: `${form} E (25)`, location, dateChecked: '2026-12-23',
        url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${form!.toLowerCase()}/${form!.toLowerCase()}-25e.pdf` },
    });
  });
});
