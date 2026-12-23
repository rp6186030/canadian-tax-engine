import { expect, test } from 'vitest';
import { calculateFederalCredits } from '../../../engine/federal/credits';
import { worksheet } from '../../../engine/federal/worksheet';
import { parseDollars } from '../../../engine/money';
import { parseRateFile } from '../../../engine/rate-file';
import { createResult } from '../../../engine/result';
import { rates, rawRates } from './helpers';

function calculate(net: string, employment = '0.00', file = rates) {
  const t = worksheet(2025, 'T1');
  const netIncome = t.money('23600', 'Invented net income', parseDollars(net), 'Invented input', [{ input: 'net' }]);
  const employmentIncome = t.money('10100', 'Invented employment', parseDollars(employment), 'Invented input', [{ input: 'employment' }]);
  const s = worksheet(2025, 'S8', 'Part 3', t.lines);
  const baseCpp = s.money('25', 'Invented CPP', parseDollars('0.00'), 'Invented zero', [{ input: 'cpp' }]);
  const e = worksheet(2025, 'T2204', undefined, t.lines);
  const eiPremiums = e.money('16', 'Invented EI', parseDollars('0.00'), 'Invented zero', [{ input: 'ei' }]);
  const result = calculateFederalCredits({ taxYear: 2025, netIncome, employmentIncome, baseCpp, eiPremiums }, file);
  createResult([...t.lines, ...result.lines]);
  return result;
}

// 5000-D1 line 30000: base + supplement less exact income fraction times supplement.
test.each([
  ['177882.00', '16129.00'], ['177882.01', '16129.00'],
  ['200000.00', '15663.11'], ['215648.00', '15333.50'],
  ['253413.99', '14538.00'], ['253414.00', '14538.00'],
])('net income %s gives BPA %s', (net, expected) => {
  const result = calculate(net);
  expect(result.basicPersonalAmount.amount).toBe(parseDollars(expected));
  expect(result.lines.some(line => line.ref.part === 'Line 30000 worksheet' && line.ref.line === '7')).toBe(false);
  const worksheetRows = result.lines.filter(line => line.ref.part === 'Line 30000 worksheet');
  expect(worksheetRows.length).toBe(net === '177882.00' || net === '253414.00' ? 0 : 10);
});

// T1 line 31260: lesser of employment income and printed maximum.
test.each([['1470.99', '1470.99'], ['1471.00', '1471.00'], ['1471.01', '1471.00']])('employment amount for %s', (income, expected) => {
  expect(calculate(income, income).employmentAmount.amount).toBe(parseDollars(expected));
});

test('top-up is zero with ordinary credits and positive with a labelled invented threshold', () => {
  // 33800: 16129 × 14.5% = 2338.705, rounded to 2338.71.
  expect(calculate('0.00').totalCredits.amount).toBe(parseDollars('2338.71'));
  expect(calculate('0.00').topUp.amount).toBe(0);
  const raw = rawRates();
  const threshold = raw.values.topUpTaxCreditThreshold;
  if (!threshold) throw new Error('Missing threshold');
  threshold.amount = '2000.00'; // Invented rate, not the CRA threshold.
  const result = calculate('0.00', '0.00', parseRateFile(raw));
  // 5000-D1 line 34990 row 7: 338.71 × 3.45% = 11.685495 -> 11.69.
  expect(result.topUp.amount).toBe(parseDollars('11.69'));
  expect(result.totalCredits.amount).toBe(parseDollars('2350.40'));
});
