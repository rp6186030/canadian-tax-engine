import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { QUESTIONS } from '../../engine/input/scope';
import { formatDollars, parseDollars } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

test('Schedule 3 (25), Part 5 prints 50% on line 23 for line 24', () => {
  const { values } = parseRateFile(JSON.parse(readFileSync('data/2025/federal.json', 'utf8')));
  expect(values['capitalGainsInclusionRate']).toMatchObject({
    kind: 'rate', rate: parseRate('50%'),
    source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf',
      form: '5000-S3 E (25)', location: 'Page 4, Part 5, line 23', dateChecked: '2026-12-23',
    },
  });
});

test('T1 line 26600 asks about more than the threshold at any time, including before sale', () => {
  const { values } = parseRateFile(JSON.parse(readFileSync('data/2025/federal.json', 'utf8')));
  const limit = values['foreignPropertyReportingThreshold'];
  expect(limit).toMatchObject({
    kind: 'amount', amount: parseDollars('100000.00'),
    source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf',
      form: '5000-R E (25)', location: 'Page 2, Step 1, line 26600', dateChecked: '2026-12-23',
    },
  });
  if (limit?.kind !== 'amount') throw new Error('Missing T1135 threshold');
  expect(QUESTIONS.foreignPropertyReporting.ask).toBe([
    `Did you own or hold specified foreign property with a total cost of more than CAN${formatDollars(limit.amount).slice(0, -3)} at any time in 2025?`,
    '- Examples include money in foreign bank accounts and shares of non-resident companies in a non-registered account.',
    '- Count all such property held at the same time, including property you later sold.',
    '- Answer yes if you are unsure whether you need Form T1135.',
  ].join('\n'));
});

test.each([
  ['personalUsePropertyFloor', '1000.00', 'Personal-use property (line 9)'],
  ['foreignCurrencyReportingThreshold', '200.00', 'Foreign currencies'],
] as const)('T4037 (2025) screening amount %s', (id, amount, section) => {
  const { values } = parseRateFile(JSON.parse(readFileSync('data/2025/federal.json', 'utf8')));
  const limit = values[id];
  expect(limit).toMatchObject({
    kind: 'amount', amount: parseDollars(amount),
    source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html',
      form: 'T4037(E) Rev. 25', location: 'Chapter 2, ' + section, dateChecked: '2026-12-23',
    },
  });
  if (limit?.kind !== 'amount') throw new Error('Missing Schedule 3 screening amount');
  expect(QUESTIONS.capitalGains.ask).toContain(formatDollars(limit.amount).slice(0, -3));
});
