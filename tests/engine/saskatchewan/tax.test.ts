// Expected answers are worked by hand from Form SK428 (5008-C E (25)), not from the engine.
// All amounts are invented.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import type { LineAmount } from '../../../engine/federal/worksheet';
import { formatDollars, parseDollars } from '../../../engine/money';
import { parseRateFile, type RateFile } from '../../../engine/rate-file';
import { createResult, type LineRef, type ResultLine } from '../../../engine/result';
import { calculateSaskatchewanTax } from '../../../engine/saskatchewan/tax';

function load(name: string): RateFile {
  return parseRateFile(JSON.parse(readFileSync(fileURLToPath(new URL(`../../../data/2025/${name}.json`, import.meta.url)), 'utf8')));
}
const rates = load('saskatchewan');

// Stand-ins for the lines that other stages write.
function stub(ref: LineRef, amount: string): { line: ResultLine; value: LineAmount } {
  const cents = parseDollars(amount);
  return {
    line: { ref, label: 'Stub', value: { kind: 'money', amount: cents }, working: 'Stub', basis: [{ kind: 'input', name: 'stub' }] },
    value: { ref, amount: cents },
  };
}
const CPP_3A: LineRef = { form: 'S8', part: 'Part 3a', line: '25' };
const CPP_3B: LineRef = { form: 'S8', part: 'Part 3b', line: '36' };

function sk(taxable: string, cpp = '0.00', ei = '0.00', cppRef: LineRef = CPP_3A) {
  const taxableIncome = stub({ form: 'T1', line: '26000' }, taxable);
  const baseCpp = stub(cppRef, cpp);
  const eiPremiums = stub({ form: 'T2204', line: '16' }, ei);
  const result = calculateSaskatchewanTax(
    { taxYear: 2025, taxableIncome: taxableIncome.value, baseCpp: baseCpp.value, eiPremiums: eiPremiums.value },
    rates,
  );
  createResult([taxableIncome.line, baseCpp.line, eiPremiums.line, ...result.lines]);
  return {
    all: result.lines,
    lines: Object.fromEntries(result.lines.map(line => [
      line.ref.line, line.value.kind === 'money' ? formatDollars(line.value.amount) : line.value.count,
    ])),
    tax: formatDollars(result.saskatchewanTax.amount),
    taxRef: result.saskatchewanTax.ref,
  };
}

const ORDER = [
  '1', '2', '3', '4', '6', '7', '8',
  '58040', '20', '21', '58240', '58300', '31', '32', '35', '38', '42', '58800', '58840', '61500',
  '58', '60', '62', '63', '66', '67', '69', '71', '74', '78', '80', '82',
];

// Every line of the form, given the figures that differ from case to case.
function filled(f: {
  income: string; base: string; over: string; atRate: string; constant: string; tax8: string;
  cpp: string; ei: string; l31: string; total: string; credit: string; payable: string;
}): Record<string, string> {
  return {
    1: f.income, 2: f.income, 3: f.base, 4: f.over, 6: f.atRate, 7: f.constant, 8: f.tax8,
    58040: '$19,491.00', 20: '$19,491.00', 21: '$19,491.00', 58240: f.cpp, 58300: f.ei, 31: f.l31,
    32: f.total, 35: f.total, 38: f.total, 42: f.total, 58800: f.total, 58840: f.credit, 61500: f.credit,
    58: f.tax8, 60: f.tax8, 62: f.tax8, 63: f.credit, 66: f.credit,
    67: f.payable, 69: f.payable, 71: f.payable, 74: f.payable, 78: f.payable, 80: f.payable, 82: f.payable,
  };
}

describe('Form SK428 worked in full', () => {
  test('low income, first column', () => {
    // 6: 29,735.00 x 10.5% = 3,122.175 -> 3,122.18
    // 58840: (19,491.00 + 1,311.75 + 492.00 = 21,294.75) x 10.5% = 2,235.94875 -> 2,235.95
    // 82: 3,122.18 - 2,235.95 = 886.23
    const result = sk('29735.00', '1311.75', '492.00');
    expect(result.lines).toEqual(filled({
      income: '$29,735.00', base: '$0.00', over: '$29,735.00', atRate: '$3,122.18', constant: '$0.00', tax8: '$3,122.18',
      cpp: '$1,311.75', ei: '$492.00', l31: '$1,803.75', total: '$21,294.75', credit: '$2,235.95', payable: '$886.23',
    }));
    expect(result.all.map(line => line.ref.line)).toEqual(ORDER);
    expect(result.tax).toBe('$886.23');
    expect(result.taxRef).toEqual({ form: 'SK428', line: '82' });
  });

  test('middle income, second column', () => {
    // 4: 78,974.00 - 53,463.00 = 25,511.00; 6: x 12.5% = 3,188.875 -> 3,188.88; 8: + 5,613.62 = 8,802.50
    // 58840: (19,491.00 + 3,356.10 + 1,077.48 = 23,924.58) x 10.5% = 2,512.0809 -> 2,512.08
    // 82: 8,802.50 - 2,512.08 = 6,290.42
    expect(sk('78974.00', '3356.10', '1077.48').lines).toEqual(filled({
      income: '$78,974.00', base: '$53,463.00', over: '$25,511.00', atRate: '$3,188.88', constant: '$5,613.62', tax8: '$8,802.50',
      cpp: '$3,356.10', ei: '$1,077.48', l31: '$4,433.58', total: '$23,924.58', credit: '$2,512.08', payable: '$6,290.42',
    }));
  });

  test('high income, third column', () => {
    // 4: 200,000.00 - 152,750.00 = 47,250.00; 6: x 14.5% = 6,851.25; 8: + 18,024.49 = 24,875.74
    // 82: 24,875.74 - 2,512.08 = 22,363.66
    expect(sk('200000.00', '3356.10', '1077.48').lines).toEqual(filled({
      income: '$200,000.00', base: '$152,750.00', over: '$47,250.00', atRate: '$6,851.25', constant: '$18,024.49', tax8: '$24,875.74',
      cpp: '$3,356.10', ei: '$1,077.48', l31: '$4,433.58', total: '$23,924.58', credit: '$2,512.08', payable: '$22,363.66',
    }));
  });
});

describe('Part A bracket edges', () => {
  test.each([
    // income, line 3, line 6, line 8
    ['0.00', '$0.00', '$0.00', '$0.00'],
    ['0.01', '$0.00', '$0.00', '$0.00'], // 0.00105
    ['53462.99', '$0.00', '$5,613.61', '$5,613.61'], // 5,613.61395
    ['53463.00', '$0.00', '$5,613.62', '$5,613.62'], // 5,613.615
    ['53463.01', '$53,463.00', '$0.00', '$5,613.62'], // 0.01 x 12.5% = 0.00125
    ['152749.99', '$53,463.00', '$12,410.87', '$18,024.49'], // 99,286.99 x 12.5% = 12,410.87375
    // 99,287.00 x 12.5% = 12,410.875 -> 12,410.88. The printed constant in the next column is a
    // cent lower, so tax on this edge is a cent more than just above it.
    ['152750.00', '$53,463.00', '$12,410.88', '$18,024.50'],
    ['152750.01', '$152,750.00', '$0.00', '$18,024.49'], // 0.01 x 14.5% = 0.00145
  ])('taxable income %s', (income, line3, line6, line8) => {
    expect(sk(income).lines).toMatchObject({ 3: line3, 6: line6, 8: line8 });
  });
});

describe('rounding and limits', () => {
  test('half a cent rounds up on line 6 and line 58840', () => {
    // 53,463.04: 0.04 x 12.5% = 0.005 -> 0.01
    expect(sk('53463.04').lines).toMatchObject({ 4: '$0.04', 6: '$0.01', 8: '$5,613.63' });
    // 1.00 x 10.5% = 0.105 -> 0.11; 19,491.00 x 10.5% = 2,046.555 -> 2,046.56
    expect(sk('1.00').lines).toMatchObject({ 6: '$0.11', 58840: '$2,046.56' });
  });

  test('zero income', () => {
    expect(sk('0.00').lines).toEqual(filled({
      income: '$0.00', base: '$0.00', over: '$0.00', atRate: '$0.00', constant: '$0.00', tax8: '$0.00',
      cpp: '$0.00', ei: '$0.00', l31: '$0.00', total: '$19,491.00', credit: '$2,046.56', payable: '$0.00',
    }));
  });

  test('credits larger than tax give zero tax, not a negative amount', () => {
    // 8: 10,000.00 x 10.5% = 1,050.00
    // 58840: (19,491.00 + 321.75 + 164.00 = 19,976.75) x 10.5% = 2,097.55875 -> 2,097.56
    const result = sk('10000.00', '321.75', '164.00');
    expect(result.lines).toMatchObject({ 62: '$1,050.00', 66: '$2,097.56', 67: '$0.00', 82: '$0.00' });
    expect(result.tax).toBe('$0.00');
  });

  test('tax a cent above the credits', () => {
    // 19,491.10 x 10.5% = 2,046.5655 -> 2,046.57, less 2,046.56
    expect(sk('19491.10').tax).toBe('$0.01');
    expect(sk('19491.00').tax).toBe('$0.00');
  });
});

describe('sources and rate files', () => {
  const at = (lines: readonly ResultLine[], name: string) => lines.find(l => l.ref.line === name);

  test.each([
    [CPP_3A, 'T1 line 30800, carried from S8, Part 3a, line 25'],
    [CPP_3B, 'T1 line 30800, carried from S8, Part 3b, line 36'],
  ])('line 58240 names the Schedule 8 line it came from', (ref, working) => {
    const { all } = sk('40000.00', '1000.00', '600.00', ref);
    expect(at(all, '58240')?.basis).toEqual([{ kind: 'line', ref }]);
    expect(at(all, '58240')?.working).toBe(working);
  });

  test('lines 1 and 58300 name the form they came from', () => {
    const { all } = sk('40000.00', '1000.00', '600.00');
    expect(at(all, '1')?.working).toBe('T1, line 26000');
    expect(at(all, '58300')?.working).toBe('T1 line 31200, carried from T2204, line 16');
  });

  test.each([
    ['0.00', '$53,463.00 or less'],
    ['53463.00', '$53,463.00 or less'],
    ['53463.01', 'more than $53,463.00 but not more than $152,750.00'],
    ['152750.01', 'more than $152,750.00'],
  ])('lines 3 and 7 at %s name the column used', (income, column) => {
    const { all } = sk(income);
    expect(at(all, '3')?.working).toBe(`Printed in the column: Line 1 is ${column}`);
    expect(at(all, '7')?.working).toBe(`Printed in the column: Line 1 is ${column}`);
  });

  test('the multiplication rows cite their rate', () => {
    const { all } = sk('40000.00');
    const cited = (name: string) => all.find(l => l.ref.line === name)?.basis.find(b => b.kind === 'rate');
    expect(cited('6')).toEqual({ kind: 'rate', year: 2025, jurisdiction: 'saskatchewan', id: 'taxBrackets' });
    expect(cited('58840')).toEqual({ kind: 'rate', year: 2025, jurisdiction: 'saskatchewan', id: 'nonRefundableTaxCreditRate' });
  });

  test('only the 2025 Saskatchewan rate file is accepted', () => {
    const zero = stub({ form: 'T1', line: '26000' }, '0.00').value;
    const from = { taxYear: 2025, taxableIncome: zero, baseCpp: zero, eiPremiums: zero };
    expect(() => calculateSaskatchewanTax(from, load('federal'))).toThrow('saskatchewan rate file');
    expect(() => calculateSaskatchewanTax({ ...from, taxYear: 2024 }, rates)).toThrow('2024 saskatchewan');
  });
});
