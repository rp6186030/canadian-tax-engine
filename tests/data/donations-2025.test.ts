// Transcribed from Schedule 9 E (25), pp. 1-2 and SK428 (5008-C E (25)), p. 2.
// Printed pages checked 2026-12-23. These are the form values, not engine output.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { parseDollars } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

describe.each([
  ['federal', '5000-s9', 'Schedule 9 (5000-S9 E (25))', [
    ['donationsNetIncomeLimitRate', 'rate', '75%', 'Page 1, line 6'],
    ['donationsFirstBand', 'amount', '200.00', 'Page 1, line 13'],
    ['donationsHighIncomeThreshold', 'amount', '253414.00', 'Page 1, line 18'],
    ['donationsHighRate', 'rate', '33%', 'Page 2, line 20'],
    ['donationsMainRate', 'rate', '29%', 'Page 2, line 21'],
    ['donationsFirstRate', 'rate', '14.5%', 'Page 2, line 22'],
  ]],
  ['saskatchewan', '5008-c', 'SK428 (5008-C E (25))', [
    ['donationsFirstRate', 'rate', '10.5%', 'Page 2, row 54'],
    ['donationsMainRate', 'rate', '14.5%', 'Page 2, row 55'],
  ]],
] as const)('%s donations', (jurisdiction, document, form, rows) => {
  const file = parseRateFile(JSON.parse(readFileSync(`data/2025/${jurisdiction}.json`, 'utf8')));
  for (const [id, kind, value, location] of rows) test(`${id} matches its printed row and source`, () => {
    expect(file.values[id]).toMatchObject({
      kind,
      [kind]: kind === 'amount' ? parseDollars(value) : parseRate(value),
      source: {
        url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${document}/${document}-25e.pdf`,
        form, location, dateChecked: '2026-12-23',
      },
    });
  });
});
