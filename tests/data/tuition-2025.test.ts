// Figures copied from 5000-S11 E (25) pp. 1-2 and 5008-S11 E (25) p. 1, checked 2026-12-23.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { parseDollars } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

test('2025 CRA line 45350 limits the assessment limit to the lifetime ceiling', () => {
  const { values } = parseRateFile(JSON.parse(readFileSync('data/2025/federal.json', 'utf8')));
  expect(values['trainingCreditLifetimeMaximum']).toMatchObject({ kind: 'amount', amount: parseDollars('5000.00'),
    source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45350-canada-training-credit.html',
      form: 'CRA line 45350, tax year 2025', location: 'Who can claim: What is the Canada training credit limit', dateChecked: '2026-12-23',
    },
  });
});

describe.each([
  ['federal', '5000-s11', [
    ['tuitionCanadianFeesMinimum', 'amount', '100.00', 'Page 1, line 1'],
    ['tuitionTrainingCreditRate', 'rate', '50%', 'Page 1, line 2'],
    ['tuitionIncomeThreshold', 'amount', '57375.00', 'Page 1, line 11'],
    ['tuitionTaxRate', 'rate', '14.5%', 'Page 1, line 11'],
    ['tuitionTransferMaximum', 'amount', '5000.00', 'Page 2, line 21'],
  ]],
  ['saskatchewan', '5008-s11', [
    ['tuitionIncomeThreshold', 'amount', '53463.00', 'Page 1, line 2'],
    ['tuitionTaxRate', 'rate', '10.5%', 'Page 1, line 2'],
  ]],
] as const)('%s tuition figures', (jurisdiction, form, figures) => {
  const { values } = parseRateFile(JSON.parse(readFileSync(`data/2025/${jurisdiction}.json`, 'utf8')));
  for (const [id, kind, value, location] of figures) test(`${id} matches the printed form and source`, () => {
    const entry = values[id];
    expect(entry).toMatchObject(kind === 'amount'
      ? { kind, amount: parseDollars(value) } : { kind, rate: parseRate(value) });
    expect(entry?.source).toEqual({
      url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${form}/${form}-25e.pdf`,
      form: `${form.toUpperCase()} E (25)`, location: expect.stringContaining(location), dateChecked: '2026-12-23',
    });
  });
});
