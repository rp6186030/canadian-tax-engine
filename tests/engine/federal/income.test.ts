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
  if (result.employmentIncome === null) throw new Error("Expected T4 income");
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

// Each line as [name, label, value, working, sources].
function dump(lines: readonly ResultLine[]) {
  const name = (ref: ResultLine['ref']) => [ref.form, ref.part, ref.line].filter(Boolean).join(' ');
  return lines.map(line => [
    name(line.ref), line.label,
    line.value.kind === 'money' ? formatDollars(line.value.amount) : line.value.count,
    line.working,
    line.basis.map(basis => basis.kind === 'line' ? name(basis.ref)
      : basis.kind === 'input' ? `input ${basis.name}` : `rate ${basis.year} ${basis.jurisdiction} ${basis.id}`),
  ]);
}

describe('T1 lines 10100 to 26000', () => {
  test('zero income', () => {
    const { lines, carried, result } = income([{}]);
    expect(lines).toEqual({
      10100: '$0.00', 21: '$0.00', 28: '$0.00', 15000: '$0.00', 34: '$0.00', 20600: '$0.00', 20700: '$0.00',
      20800: '$0.00', 21200: '$0.00', 22215: '$0.00', 23300: '$0.00', 23400: '$0.00', 23500: '$0.00', 23600: '$0.00',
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
      20800: '$0.00', 21200: '$500.00', 22215: '$465.00', 23300: '$2,465.10', 23400: '$47,534.91', 23600: '$47,534.91',
      57: '$47,534.91', 26000: '$47,534.91',
    });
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
  expect(() => calculateIncome(check.input, fromSchedule8('0.00').amount, other))
    .toThrow('Expected the 2025 federal rate file, got 2024 federal.');
});

const T1 = (line: string) => ({ form: 'T1', line });
const LABELS = {
  10100: 'Employment income (box 14 of all T4 slips)',
  21: 'Add lines 1 to 20.',
  28: 'Line 21 plus line 27',
  15000: 'Total income',
  34: 'Enter the amount from line 33 of the previous page.',
  20600: 'Pension adjustment (box 52 of all T4 slips and box 034 of all T4A slips)',
  20700: 'Registered pension plan (RPP) deduction (box 20 of all T4 slips and box 032 of all T4A slips)',
  20800: 'RRSP deduction (complete Schedule 7 and attach receipts)',
  21200: 'Annual union, professional, or like dues (receipts and box 44 of all T4 slips)',
  22215: 'Deduction for CPP or QPP enhanced contributions on employment income (complete Schedule 8 or Form RC381, whichever applies)',
  23300: 'Add lines 35 to 52.',
  23400: 'Net income before adjustments',
  23500: 'Social benefits repayment',
  23600: 'Net income',
  57: 'Enter the amount from line 56 of the previous page.',
  26000: 'Taxable income',
};
const slips = (box: string) => [`input t4Slips[0].${box}`, `input t4Slips[1].${box}`];
const CPP_SOURCES = ['S8 Part 3b 48', 'rate 2025 federal cppMaxEnhancedDeduction'];
const DEDUCTIONS = ['T1 20700', 'T1 20800', 'T1 21200', 'T1 22215'];
const OTHERS = 'Any other line in this total is blank';

describe('Every line, its working and its sources', () => {
  test('income above deductions, no RRSP', () => {
    const { result } = income([
      { box14: '41234.56', box20: '1200.10', box44: '450.55', box52: '2000.00' },
      { box14: '8765.45', box20: '300.00', box44: '49.45', box52: '10.01' },
    ], { cpp: '465.00' });
    expect(dump(result.lines)).toEqual([
      ['T1 10100', LABELS[10100], '$50,000.01', 'Sum of slips: $41,234.56 + $8,765.45', slips('box14')],
      ['T1 21', LABELS[21], '$50,000.01', 'Line 10100. Any other line in this total is blank', ['T1 10100']],
      ['T1 28', LABELS[28], '$50,000.01', 'Line 21. Any other line in this total is blank', ['T1 21']],
      ['T1 15000', LABELS[15000], '$50,000.01', 'Line 28. Any other line in this total is blank', ['T1 28']],
      ['T1 34', LABELS[34], '$50,000.01', 'Line 15000', ['T1 15000']],
      ['T1 20600', LABELS[20600], '$2,010.01', 'Sum of slips: $2,000.00 + $10.01', slips('box52')],
      ['T1 20700', LABELS[20700], '$1,500.10', 'Sum of slips: $1,200.10 + $300.00', slips('box20')],
      ['T1 20800', LABELS[20800], '$0.00', 'No RRSP amounts were entered', ['input rrsp']],
      ['T1 21200', LABELS[21200], '$500.00', 'Sum of slips: $450.55 + $49.45', slips('box44')],
      ['T1 22215', LABELS[22215], '$465.00', '$465.00 from Schedule 8, maximum $1,074.00', CPP_SOURCES],
      ['T1 23300', LABELS[23300], '$2,465.10', `$1,500.10 + $0.00 + $500.00 + $465.00. ${OTHERS}`, DEDUCTIONS],
      ['T1 23400', LABELS[23400], '$47,534.91', '$50,000.01 minus $2,465.10', ['T1 34', 'T1 23300']],
      ['T1 23500', LABELS[23500], '$0.00', 'No EI benefits, OAS pension or federal supplements, so zero', ['input questions.oldAgeSecurity', 'input questions.employmentInsuranceBenefits']],
      ['T1 23600', LABELS[23600], '$47,534.91', '$47,534.91 minus $0.00, not below zero', ['T1 23400', 'T1 23500']],
      ['T1 57', LABELS[57], '$47,534.91', 'Line 23600', ['T1 23600']],
      ['T1 26000', LABELS[26000], '$47,534.91', 'Line 57. Lines 58 to 68 are blank', ['T1 57']],
    ]);
    expect(result.employmentIncome).toEqual({ ref: T1('10100'), amount: 5000001 });
    expect(result.totalIncome).toEqual({ ref: T1('15000'), amount: 5000001 });
    expect(result.netIncomeBeforeAdjustments).toEqual({ ref: T1('23400'), amount: 4753491 });
    expect(result.netIncome).toEqual({ ref: T1('23600'), amount: 4753491 });
    expect(result.taxableIncome).toEqual({ ref: T1('26000'), amount: 4753491 });
    expect(result.rrspCarryforward).toBeNull();
  });

  // RRSP limit 1,800.00 against 2,500.00; CPP 1,100.00 capped at 1,074.00.
  // 1,800.00 + 50.00 + 1,074.00 = 2,924.00, which is 1,924.00 more than the income.
  test('a capped CPP deduction, Schedule 7 and a negative line 23400', () => {
    const { result } = income([{ box14: '1000.00', box44: '50.00' }], {
      cpp: '1100.00', rrsp: { contributionsMar4ToDec31of2025: '2500.00', deductionLimit: '1800.00' },
    });
    const t1 = dump(result.lines.filter(line => line.ref.form === 'T1'));
    const row = (name: string) => t1.find(entry => entry[0] === name);
    expect(row('T1 20800')).toEqual(['T1 20800', LABELS[20800], '$1,800.00', 'Schedule 7 Part C line 20', ['S7 Part C 20']]);
    expect(row('T1 22215')).toEqual(['T1 22215', LABELS[22215], '$1,074.00', '$1,100.00 from Schedule 8, maximum $1,074.00', CPP_SOURCES]);
    expect(row('T1 23300')).toEqual(['T1 23300', LABELS[23300], '$2,924.00', `$0.00 + $1,800.00 + $50.00 + $1,074.00. ${OTHERS}`, DEDUCTIONS]);
    expect(row('T1 23400')).toEqual(['T1 23400', LABELS[23400], '-$1,924.00', '$1,000.00 minus $2,924.00', ['T1 34', 'T1 23300']]);
    expect(row('T1 23600')).toEqual(['T1 23600', LABELS[23600], '$0.00',
      '-$1,924.00 minus $0.00, not below zero. You may have a non-capital loss (Form T1A), which is not calculated', ['T1 23400', 'T1 23500']]);
    expect(row('T1 26000')?.[2]).toBe('$0.00');
    expect(result.netIncomeBeforeAdjustments).toEqual({ ref: T1('23400'), amount: -192400 });
    expect(result.netIncome).toEqual({ ref: T1('23600'), amount: 0 });
    expect(result.rrspCarryforward).toEqual({ ref: { form: 'S7', part: 'Part D', line: '23' }, amount: 70000 });
  });

  test('line 23400 of exactly zero is not a loss', () => {
    const { result } = income([{ box14: '1000.00', box20: '1000.00' }]);
    expect(result.lines.find(line => line.ref.line === '23600')?.working).toBe('$0.00 minus $0.00, not below zero');
  });

  test('RRSP deducted in full: line 20800 cites the entries', () => {
    const { result } = income([{ box14: '60000.00' }], {
      rrsp: { unusedContributions: '100.00', contributionsMar4ToDec31of2025: '2000.00', contributionsJan1ToMar2of2026: '30.00', deductionLimit: '9000.00' },
    });
    expect(dump(result.lines).find(entry => entry[0] === 'T1 20800')).toEqual([
      'T1 20800', LABELS[20800], '$2,130.00',
      '$100.00 unused plus $2,000.00 plus $30.00, all deducted within the limit of $9,000.00, so Schedule 7 is not completed',
      ['input rrsp.unusedContributions', 'input rrsp.contributionsMar4ToDec31of2025', 'input rrsp.contributionsJan1ToMar2of2026', 'input rrsp.deductionLimit'],
    ]);
  });
});
