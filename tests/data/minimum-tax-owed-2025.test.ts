import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { parseRateFile } from '../../engine/rate-file';

test('T691 Part 8 and CRA line 40427 allow seven years, 2018 to 2024', () => {
  expect(parseRateFile(federal).values['minimumTaxCarryforwardYears']).toMatchObject({
    kind: 'multiplier', multiplier: { text: '7' }, source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-40427-minimum-tax-carryover.html',
      form: 'CRA line 40427 (2025)', location: 'Who can claim this credit, carry-forward period', dateChecked: '2026-12-25',
    },
  });
});

test('SK428 uses the same percentage for the carryover and additional tax', () => {
  expect(parseRateFile(sk).values['minimumTaxRate']).toMatchObject({
    kind: 'rate', rate: { text: '50%' }, source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf',
      form: '5008-C E (25)', location: 'Page 3, Part C, lines 65 and 68', dateChecked: '2026-12-25',
    },
  });
});

const data = parseRateFile(federal).values;
test.each([
  ['minimumTaxAddBackRate', '50%', 'line 79'],
  ['minimumTaxOtherDividendRate', '13.0435%', 'row 84'],
  ['minimumTaxEligibleDividendRate', '27.5362%', 'row 85'],
  ['minimumTaxRate', '20.5%', 'line 96'],
  ['minimumTaxCreditRate', '50%', 'line 98'],
  ['minimumTaxDonationRate', '80%', 'line 99'],
  ['minimumTaxForeignIncomeRate', '20.5%', 'Part 4, line 5'],
  ['minimumTaxForeignTaxRate', '66.6666%', 'Part 4, line 7'],
])('T691 E (25) %s is %s on %s', (id, text, row) => {
  expect(data[id]).toMatchObject({ kind: 'rate', rate: { text }, source: { form: 'T691 E (25)',
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf', location: expect.stringContaining(row) } });
});

test('Part 1 uses the printed exemption and the existing Schedule 3 and T1212 percentages', () => {
  expect(data['minimumTaxBasicExemption']).toMatchObject({ amount: 17788200, source: { form: 'T691 E (25)', location: 'Page 5, Part 1, line 94' } });
  expect(data['capitalGainsInclusionRate']).toMatchObject({ rate: { text: '50%' }, source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf', location: 'Page 4, Part 5, line 23' } });
  expect(data['deferredOptionsRate']).toMatchObject({ rate: { text: '50%' }, source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1212/t1212-25e.pdf', location: 'Footnote (1), line 2 to T1 line 24900' } });
});
