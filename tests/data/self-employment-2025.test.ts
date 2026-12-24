import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

const { values } = parseRateFile(federal);
const cpp = (location: string) => ({
  url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf', form: '5000-S8 E (25)', location, dateChecked: '2026-12-24',
});

test('Schedule 8 E (25), pages 7 to 11, both parts use the printed limits', () => {
  for (const [rateId, maxId, location, rate, amount] of [
    ['cppSelfBaseRate', 'cppSelfBaseMaximum', 'Part 4 line 10 and Part 5 line 43', '9.9%', 671220],
    ['cppSelfFirstRate', 'cppSelfFirstMaximum', 'Part 4 line 11 and Part 5 line 44', '2%', 135600],
    ['cppSelfSecondRate', 'cppSelfSecondMaximum', 'Part 4 line 12 and Part 5 line 45', '8%', 79200],
  ] as const) {
    expect(values[rateId]).toMatchObject({ kind: 'rate', rate: { text: rate }, source: cpp(location) });
    expect(values[maxId]).toMatchObject({ kind: 'amount', amount, source: cpp(location) });
  }
  expect(values['cppSelfHalf']).toMatchObject({ rate: { text: '50%' }, source: cpp('Part 4 line 15 and Part 5 lines 50, 70, 71 and 84') });
  expect(values['cppSecondAdditionalRate']).toMatchObject({ rate: { text: '4%' } }); // divisor, Part 5 line 35
  expect(values['cppBaseContributionSplitRate']).toMatchObject({ rate: { text: '83.1933%' } }); // Part 5 line 75
  expect(values['cppEarningsFactor']).toMatchObject({ kind: 'multiplier', source: cpp('Part 5 line 20'),
    multiplier: { text: '16.80672', numerator: 1680672, denominator: 100000 } });
  expect(values['cppOverpaymentFactor']).toMatchObject({ kind: 'multiplier', source: cpp('Part 5 line 48'),
    multiplier: { text: '2', numerator: 2, denominator: 1 } });
});

test.each([0, 2, undefined, null, '', '+1', '-1', '0', '0.0', '01', '2.', '.3', '3e2', '2%', '1\n', ' 1', '9007199254740992', '0.0000000000000001'])(
  'rejects invalid or inexact multiplier %j', multiplier => {
    expect(() => parseRateFile({ ...federal, values: { factor: { ...federal.values.cppEarningsFactor, multiplier } } })).toThrow('factor.multiplier');
  });

test('Guide T4002, 2025 meals and deadlines', () => {
  const guide = (chapter: number, location: string) => ({
    url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-' + chapter + '.html', form: 'T4002 (2025)', location, dateChecked: '2026-12-24',
  });
  expect(values['businessMealsRate']).toMatchObject({ source: guide(5, 'Chapter 3, line 8523'), rate: { text: '50%' } });
  const source = guide(3, 'Chapter 1, important dates for 2025 returns');
  expect(values['businessFilingDate']).toMatchObject({ source, date: '2026-06-15' });
  expect(values['businessPaymentDate']).toMatchObject({ source, date: '2026-04-30' });
});
