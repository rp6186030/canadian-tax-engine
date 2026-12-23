import { expect, test } from 'vitest';
import { calculateFederalTax } from '../../../engine/federal/tax';
import { worksheet } from '../../../engine/federal/worksheet';
import { parseDollars } from '../../../engine/money';
import { createResult } from '../../../engine/result';
import { rates } from './helpers';

function calculate(income: string) {
  const t = worksheet(2025, 'T1');
  const stub = (line: string) => t.money(line, 'Invented stage input', parseDollars(income), 'Invented test input', [{ input: line }]);
  const employmentIncome = stub('10100');
  const netIncome = stub('23600');
  const taxableIncome = stub('26000');
  const s = worksheet(2025, 'S8', 'Part 3', t.lines);
  const baseCpp = s.money('25', 'Invented CPP', parseDollars('0.00'), 'Invented zero', [{ input: 'cpp' }]);
  const e = worksheet(2025, 'T2204', undefined, t.lines);
  const eiPremiums = e.money('16', 'Invented EI', parseDollars('0.00'), 'Invented zero', [{ input: 'ei' }]);
  const result = calculateFederalTax({ taxYear: 2025, employmentIncome, netIncome, taxableIncome, baseCpp, eiPremiums }, rates);
  createResult([...t.lines, ...result.lines]);
  return result;
}

// 5000-R rows 70–76: excess times printed rate, rounded, plus printed constant.
test.each([
  ['57374.99', '8319.37'], ['57375.00', '8319.38'], ['57375.01', '8319.38'],
  ['114749.99', '20081.25'], ['114750.00', '20081.26'], ['114750.01', '20081.25'],
  ['177881.99', '36495.57'], ['177882.00', '36495.57'], ['177882.01', '36495.57'],
  ['253413.99', '58399.85'], ['253414.00', '58399.85'], ['253414.01', '58399.85'],
  ['50001.00', '7250.15'], // row 74: 7250.145 rounds half up.
])('taxable income %s gives Part A tax %s', (income, expected) => {
  expect(calculate(income).taxOnTaxableIncome.amount).toBe(parseDollars(expected));
});

test.each(['0.00', '100.00'])('credits cannot reduce %s income tax below zero', income => {
  const result = calculate(income);
  expect(result.basicFederalTax.amount).toBe(0);
  expect(result.netFederalTax.amount).toBe(0);
  expect(result.lines.some(line => line.ref.line === '73')).toBe(false);
});
