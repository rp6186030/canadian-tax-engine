// Volunteer amounts and the educator school supply credit, typed from the official pages:
// canada.ca "Lines 31220 and 31240" ($6,000), 5008-PC lines 58315 to 58317 ($3,000), and
// 5000-R E (25) page 8, row 161 ($1,000 and 25%).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { parseDollars } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

const valuesOf = (jurisdiction: string) =>
  parseRateFile(JSON.parse(readFileSync(resolve(process.cwd(), `data/2025/${jurisdiction}.json`), 'utf8'))).values;
const federal = valuesOf('federal');
const saskatchewan = valuesOf('saskatchewan');
const FORM_5000R = 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf';

describe('2025 volunteer and educator values', () => {
  test('volunteer amounts', () => {
    expect(federal['volunteerAmount']).toMatchObject({ kind: 'amount', amount: parseDollars('6000.00') });
    expect(federal['volunteerAmount']?.source.url).toBe(
      'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31220-volunteer-firefighters-amount-line-31240-search-rescue-volunteers-amount.html');
    expect(saskatchewan['volunteerAmount']).toMatchObject({ kind: 'amount', amount: parseDollars('3000.00') });
    expect(saskatchewan['volunteerAmount']?.source).toMatchObject({
      url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html',
      form: '5008-PC', location: 'Line 58315, Line 58316 and Line 58317',
    });
  });

  test('educator school supplies', () => {
    expect(federal['educatorSupplyExpensesMax']).toMatchObject({ kind: 'amount', amount: parseDollars('1000.00') });
    expect(federal['educatorSupplyCreditRate']).toMatchObject({ kind: 'rate', rate: parseRate('25%') });
    for (const id of ['educatorSupplyExpensesMax', 'educatorSupplyCreditRate']) {
      expect(federal[id]?.source).toMatchObject({ url: FORM_5000R, form: '5000-R E (25)' });
      expect(federal[id]?.source.location).toMatch(/^Page 8, line 46[89]00, row 161$/);
    }
  });
});
