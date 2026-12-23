// Expected answers are worked by hand from the T1 (5000-R E (25)) pages 3 to 5 and Schedule 7.
// None were copied from the engine.
import { describe, expect, test } from 'vitest';
import { calculateIncome } from '../../../engine/federal/income';
import type { LineAmount } from '../../../engine/federal/worksheet';
import { formatDollars, parseDollars } from '../../../engine/money';
import { parseRateFile } from '../../../engine/rate-file';
import { createResult, type ResultLine } from '../../../engine/result';
import { person, rates, rawRates, shown } from './helpers';

// Stands in for Schedule 8, which is another stage.
const S8_REF = { form: 'S8', part: 'Part 3b', line: '48' } as const;
function fromSchedule8(dollars: string): { stub: ResultLine; amount: LineAmount } {
  const amount = parseDollars(dollars);
  return {
    stub: { ref: S8_REF, label: 'CPP enhanced deduction', value: { kind: 'money', amount }, working: 'Stub', basis: [{ kind: 'input', name: 'stub' }] },
    amount: { ref: S8_REF, amount },
  };
}

function income(slips: Parameters<typeof person>[0], options: { cpp?: string; rrsp?: Record<string, string | null> } = {}) {
  const check = person(slips, {
    rrsp: options.rrsp === undefined ? null : {
      unusedContributions: '0.00', contributionsMar4ToDec31of2025: '0.00', contributionsJan1ToMar2of2026: '0.00',
      deductionLimit: '0.00', amountToDeduct: null, ...options.rrsp,
    },
  });
  if (check.status !== 'supported') throw new Error(JSON.stringify(check));
  const cpp = fromSchedule8(options.cpp ?? '0.00');
  const result = calculateIncome(check.input, cpp.amount, rates);
  createResult([cpp.stub, ...result.lines]); // every line cites an earlier line, a rate or an input
  const t1 = result.lines.filter(line => line.ref.form === 'T1');
  return {
    result,
    lines: shown(t1),
    carried: {
      employment: formatDollars(result.employmentIncome.amount),
      total: formatDollars(result.totalIncome.amount),
      before: formatDollars(result.netIncomeBeforeAdjustments.amount),
      net: formatDollars(result.netIncome.amount),
      taxable: formatDollars(result.taxableIncome.amount),
      carry: result.rrspCarryforward === null ? null : formatDollars(result.rrspCarryforward.amount),
    },
  };
}

describe('T1 lines 10100 to 26000', () => {
  test('zero income', () => {
    const { lines, carried, result } = income([{}]);
    expect(lines).toEqual({
      10100: '$0.00', 21: '$0.00', 28: '$0.00', 15000: '$0.00', 34: '$0.00', 20600: '$0.00', 20700: '$0.00',
      21200: '$0.00', 22215: '$0.00', 23300: '$0.00', 23400: '$0.00', 23500: '$0.00', 23600: '$0.00',
      57: '$0.00', 26000: '$0.00',
    });
    expect(carried).toEqual({
      employment: '$0.00', total: '$0.00', before: '$0.00', net: '$0.00', taxable: '$0.00', carry: null,
    });
    expect(result.lines.filter(line => line.ref.form === 'S7')).toEqual([]);
  });

  // 41,234.56 + 8,765.45 = 50,000.01. Deductions: 1,200.10 + 300.00 pension, 450.55 + 49.45 dues,
  // 465.00 CPP = 2,465.10. Net 50,000.01 - 2,465.10 = 47,534.91.
  test('two T4s with pension, dues and cents', () => {
    const { lines, carried } = income([
      { box14: '41234.56', box20: '1200.10', box44: '450.55', box52: '2000.00' },
      { box14: '8765.45', box20: '300.00', box44: '49.45', box52: '10.01' },
    ], { cpp: '465.00' });
    expect(lines).toMatchObject({
      10100: '$50,000.01', 15000: '$50,000.01', 34: '$50,000.01', 20600: '$2,010.01', 20700: '$1,500.10',
      21200: '$500.00', 22215: '$465.00', 23300: '$2,465.10', 23400: '$47,534.91', 23600: '$47,534.91',
      57: '$47,534.91', 26000: '$47,534.91',
    });
    expect(lines).not.toHaveProperty('20800');
    expect(carried).toMatchObject({ before: '$47,534.91', net: '$47,534.91', taxable: '$47,534.91' });
  });

  test('box 52 changes line 20600 only', () => {
    const without = income([{ box14: '60000.00' }]).lines;
    const withIt = income([{ box14: '60000.00', box52: '5000.00' }]).lines;
    expect(withIt).toEqual({ ...without, 20600: '$5,000.00' });
  });

  test('RRSP deducted in full goes straight on line 20800', () => {
    const { lines, carried, result } = income([{ box14: '60000.00' }], {
      rrsp: { contributionsMar4ToDec31of2025: '4000.00', deductionLimit: '10000.00' },
    });
    expect(lines).toMatchObject({ 20800: '$4,000.00', 23300: '$4,000.00', 23600: '$56,000.00' });
    expect(carried.carry).toBeNull();
    expect(result.lines.filter(line => line.ref.form === 'S7')).toEqual([]);
  });

  test('RRSP limited by Schedule 7: line 20800 comes from Part C line 20', () => {
    const { lines, carried, result } = income([{ box14: '60000.00' }], {
      rrsp: { contributionsMar4ToDec31of2025: '9000.00', deductionLimit: '7500.00' },
    });
    expect(lines).toMatchObject({ 20800: '$7,500.00', 23600: '$52,500.00' });
    expect(carried.carry).toBe('$1,500.00');
    expect(result.lines[0]?.ref).toEqual({ form: 'S7', part: 'Part A', line: '1' });
    expect(result.lines.find(line => line.ref.line === '20800')?.basis)
      .toEqual([{ kind: 'line', ref: { form: 'S7', part: 'Part C', line: '20' } }]);
  });

  // 1,000.00 income less 2,500.00 RRSP and 50.00 dues is -1,550.00 on line 23400.
  test('deductions larger than income', () => {
    const { lines, carried } = income([{ box14: '1000.00', box44: '50.00' }], {
      rrsp: { contributionsMar4ToDec31of2025: '2500.00', deductionLimit: '3000.00' },
    });
    expect(lines).toMatchObject({ 23300: '$2,550.00', 23400: '-$1,550.00', 23600: '$0.00', 57: '$0.00', 26000: '$0.00' });
    expect(carried).toMatchObject({ before: '-$1,550.00', net: '$0.00', taxable: '$0.00' });
  });

  test('deductions exactly equal to income', () => {
    const { carried } = income([{ box14: '1000.00', box20: '1000.00' }]);
    expect(carried).toMatchObject({ before: '$0.00', net: '$0.00', taxable: '$0.00' });
  });
});

describe('Line 22215 maximum of $1,074.00', () => {
  test.each([
    ['1073.99', '$1,073.99'],
    ['1074.00', '$1,074.00'],
    ['1074.01', '$1,074.00'],
  ])('%s from Schedule 8', (cpp, line) => {
    expect(income([{ box14: '90000.00' }], { cpp }).lines).toMatchObject({ 22215: line });
  });
});

test('refuses a rate file for another year', () => {
  const check = person([{}]);
  if (check.status !== 'supported') throw new Error('expected a supported entry');
  const other = parseRateFile({ ...rawRates(), year: 2024 });
  expect(() => calculateIncome(check.input, fromSchedule8('0.00').amount, other)).toThrow();
});
