// Disability amount for self (18 years of age or older), typed from the 2025 CRA forms:
// 5000-D1 E (25) page 5, "Line 31600" (also 5000-R E (25) page 6, row 99): $10,138.
// 5008-C E (25) page 2, Part B, line 36 (58440) (also 5008-D E (25) page 2 and 5008-PC): $13,986.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';

const valuesOf = (jurisdiction: string) =>
  parseRateFile(JSON.parse(readFileSync(resolve(process.cwd(), `data/2025/${jurisdiction}.json`), 'utf8'))).values;
const federal = valuesOf('federal');
const saskatchewan = valuesOf('saskatchewan');

describe('2025 disability amount values', () => {
  test('federal disability amount matches 5000-D1 page 5 and 5000-R page 6', () => {
    expect(federal['disabilityAmount']).toMatchObject({
      kind: 'amount',
      amount: parseDollars('10138.00'),
      source: {
        url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf',
        form: '5000-D1 E (25)',
        location: 'Page 5, Line 31600, 18 years of age or older and line 1',
      },
    });
  });

  test('Saskatchewan disability amount matches 5008-C page 2, 5008-D page 2 and 5008-PC', () => {
    expect(saskatchewan['disabilityAmount']).toMatchObject({
      kind: 'amount',
      amount: parseDollars('13986.00'),
      source: {
        url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf',
        form: '5008-C E (25)',
        location: 'Page 2 of 3, Part B, line 36 (58440)',
      },
    });
  });
});
