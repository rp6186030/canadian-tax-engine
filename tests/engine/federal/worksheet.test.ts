import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { ratesFor, worksheet } from '../../../engine/federal/worksheet';
import { cents, parseDollars, ZERO } from '../../../engine/money';
import { parseRateFile } from '../../../engine/rate-file';
import { rates as federalFile } from './helpers';

const skFile = parseRateFile(JSON.parse(
  readFileSync(fileURLToPath(new URL('../../../data/2025/saskatchewan.json', import.meta.url)), 'utf8'),
));

describe('bracketFor', () => {
  // Edges from 5000-R page 5 ("or less", "more than ... but not more than") and SK428 page 1.
  test.each([
    ['0.00', '14.5%'], ['57375.00', '14.5%'], ['57375.01', '20.5%'], ['114750.00', '20.5%'], ['114750.01', '26%'],
    ['177882.00', '26%'], ['177882.01', '29%'], ['253414.00', '29%'], ['253414.01', '33%'],
  ])('federal %s is taxed at %s', (income, rate) => {
    const found = ratesFor('federal', federalFile, 2025).bracketFor('federalTaxBrackets', parseDollars(income));
    expect(found.bracket.rate.text).toBe(rate);
  });
  test.each([
    ['53463.00', '10.5%'], ['53463.01', '12.5%'], ['152750.00', '12.5%'], ['152750.01', '14.5%'],
  ])('Saskatchewan %s is taxed at %s', (income, rate) => {
    const found = ratesFor('saskatchewan', skFile, 2025).bracketFor('taxBrackets', parseDollars(income));
    expect(found.bracket.rate.text).toBe(rate);
  });
  test('refuses a negative income and the wrong value', () => {
    const rates = ratesFor('federal', federalFile, 2025);
    expect(() => rates.bracketFor('federalTaxBrackets', cents(-1))).toThrow('negative');
    expect(() => rates.bracketFor('eiRate', ZERO)).toThrow('eiRate');
  });
});

test('a rate file must match the jurisdiction, and lines cite it', () => {
  expect(() => ratesFor('federal', skFile, 2025)).toThrow('2025 federal');
  expect(() => ratesFor('saskatchewan', federalFile, 2025)).toThrow('2025 saskatchewan');
  const amount = ratesFor('saskatchewan', skFile, 2025).amount('basicPersonalAmount');
  const form = worksheet(2025, 'SK428');
  form.money('58040', 'Basic personal amount', amount.amount, 'Printed amount', [amount]);
  expect(form.lines[0]?.basis).toEqual([{ kind: 'rate', year: 2025, jurisdiction: 'saskatchewan', id: 'basicPersonalAmount' }]);
});
