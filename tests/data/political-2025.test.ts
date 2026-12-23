// Political contribution credits, typed from the forms:
// 5000-D1 E (25) page 8, "Line 41000", and 5008-D E (25) page 3, "Line 73".
// Row 2 is the amount subtracted, row 4 the percentage, row 6 the amount added.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { parseDollars } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

describe.each([
  ['federal', '5000-D1 E (25)', 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf', /41000/],
  ['saskatchewan', '5008-D E (25)', 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf', /^Page 3, Line 73, /],
] as const)('%s political credit values', (jurisdiction, form, url, location) => {
  const { values } = parseRateFile(JSON.parse(readFileSync(resolve(process.cwd(), `data/2025/${jurisdiction}.json`), 'utf8')));

  test('match the worksheet', () => {
    const columns = values['politicalCreditColumns'];
    expect(columns?.kind === 'brackets' && columns.brackets).toEqual([
      // column 1: $400 or less
      { over: parseDollars('0.00'), upTo: parseDollars('400.00'), rate: parseRate('75%'), constant: parseDollars('0.00') },
      // column 2: more than $400 but not more than $750
      { over: parseDollars('400.00'), upTo: parseDollars('750.00'), rate: parseRate('50%'), constant: parseDollars('300.00') },
      // column 3: more than $750
      { over: parseDollars('750.00'), upTo: null, rate: parseRate('33.33%'), constant: parseDollars('475.00') },
    ]);
    // Federal: "$1,275 or more". Saskatchewan: "more than $1,275". The code applies the difference.
    expect(values['politicalCreditMaximumAt']).toMatchObject({ amount: parseDollars('1275.00') });
    expect(values['politicalCreditMaximum']).toMatchObject({ amount: parseDollars('650.00') });
  });

  test('name the exact form', () => {
    for (const id of ['politicalCreditColumns', 'politicalCreditMaximumAt', 'politicalCreditMaximum']) {
      expect(values[id]?.source).toMatchObject({ url, form });
      expect(values[id]?.source.location).toMatch(location);
    }
  });
});
