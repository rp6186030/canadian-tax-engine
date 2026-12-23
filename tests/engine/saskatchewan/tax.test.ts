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

function raw(name: string): { values: Record<string, Record<string, unknown>> } {
  return JSON.parse(readFileSync(fileURLToPath(new URL(`../../../data/2025/${name}.json`, import.meta.url)), 'utf8'));
}
const load = (name: string): RateFile => parseRateFile(raw(name));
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

// Every line written out, with unequal CPP and EI so they cannot be swapped unnoticed.
const line = (name: string) => ({ kind: 'line', ref: { form: 'SK428', line: name } });
const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'saskatchewan', id });
const other = (ref: LineRef) => ({ kind: 'line', ref });
const T1_INCOME: LineRef = { form: 'T1', line: '26000' };
const EI_LINE: LineRef = { form: 'T2204', line: '16' };
const BRACKETS = rate('taxBrackets');
const COLUMN_2 = 'Printed in the column: Line 1 is more than $53,463.00 but not more than $152,750.00';

// Middle column: line, label, value, working, sources.
const EVERY_LINE: readonly (readonly [string, string, string, string, readonly object[]])[] = [
  ['1', 'Taxable income from line 26000 of your return', '$78,974.00', 'T1, line 26000', [other(T1_INCOME)]],
  ['2', 'Amount from line 1', '$78,974.00', 'Line 1', [line('1')]],
  ['3', 'Amount subtracted from line 2', '$53,463.00', COLUMN_2, [BRACKETS]],
  ['4', 'Line 2 minus line 3 (cannot be negative)', '$25,511.00', '$78,974.00 minus $53,463.00, not below zero', [line('2'), line('3')]],
  ['6', 'Line 4 multiplied by the percentage from line 5', '$3,188.88', '$25,511.00 times 12.5%', [line('4'), BRACKETS]],
  ['7', 'Amount added to line 6', '$5,613.62', COLUMN_2, [BRACKETS]],
  ['8', 'Saskatchewan tax on taxable income', '$8,802.50', '$3,188.88 plus $5,613.62', [line('6'), line('7')]],
  ['58040', 'Basic personal amount', '$19,491.00', 'Claim $19,491.00', [rate('basicPersonalAmount')]],
  ['20', 'Add lines 9, 10, 13, and 16 to 19.', '$19,491.00', 'Line 58040 (row 9). Rows 10, 13 and 16 to 19 are not covered', [line('58040')]],
  ['21', 'Amount from line 20 of the previous page', '$19,491.00', 'Line 20', [line('20')]],
  ['58240', 'CPP or QPP contributions: amount from line 30800 of your return', '$3,356.10', 'T1 line 30800, carried from S8, Part 3a, line 25', [other(CPP_3A)]],
  ['58300', 'Employment insurance premiums: amount from line 31200 of your return', '$1,077.48', 'T1 line 31200, carried from T2204, line 16', [other(EI_LINE)]],
  ['31', 'Add lines 22 to 30.', '$4,433.58', '$3,356.10 plus $1,077.48. Rows 23 and 25 to 30 are not covered', [line('58240'), line('58300')]],
  ['32', 'Line 21 plus line 31', '$23,924.58', '$19,491.00 plus $4,433.58', [line('21'), line('31')]],
  ['35', 'Add lines 32 to 34.', '$23,924.58', 'Line 32. Rows 33 and 34 are not covered', [line('32')]],
  ['38', 'Add lines 35 to 37.', '$23,924.58', 'Line 35. Rows 36 and 37 are not covered', [line('35')]],
  ['42', 'Add lines 38 to 41.', '$23,924.58', 'Line 38. Rows 39 to 41 are not covered', [line('38')]],
  ['58800', 'Line 42 plus line 50', '$23,924.58', 'Line 42. Medical expenses (rows 43 to 50) are not covered', [line('42')]],
  ['58840', 'Line 51 multiplied by the percentage from line 52', '$2,512.08', '$23,924.58 times 10.5%', [line('58800'), rate('nonRefundableTaxCreditRate')]],
  ['61500', 'Saskatchewan non-refundable tax credits', '$2,512.08', 'Line 58840 (row 53). Donations and gifts (rows 54 to 56) are not covered', [line('58840')]],
  ['58', 'Saskatchewan tax on taxable income from line 8', '$8,802.50', 'Line 8', [line('8')]],
  ['60', 'Line 58 minus line 59', '$8,802.50', 'Line 58. Row 59 is not covered', [line('58')]],
  ['62', 'Line 60 plus line 61', '$8,802.50', 'Line 60. Row 61 is not covered', [line('60')]],
  ['63', 'Saskatchewan non-refundable tax credits from line 57', '$2,512.08', 'Line 61500 (row 57)', [line('61500')]],
  ['66', 'Add lines 63 to 65.', '$2,512.08', 'Line 63. Rows 64 and 65 are not covered', [line('63')]],
  ['67', 'Line 62 minus line 66 (if negative, enter "0")', '$6,290.42', '$8,802.50 minus $2,512.08, not below zero', [line('62'), line('66')]],
  ['69', 'Line 67 plus line 68', '$6,290.42', 'Line 67. Row 68 is not covered', [line('67')]],
  ['71', 'Line 69 minus line 70 (if negative, enter "0")', '$6,290.42', 'Line 69. Row 70 is not covered', [line('69')]],
  ['74', 'Line 71 minus line 73 (if negative, enter "0")', '$6,290.42', 'Line 71. Political contributions (rows 72 and 73) are not covered', [line('71')]],
  ['78', 'Line 74 minus line 77 (if negative, enter "0")', '$6,290.42', 'Line 74. Rows 75 to 77 are not covered', [line('74')]],
  ['80', 'Line 78 minus line 79 (if negative, enter "0")', '$6,290.42', 'Line 78. Row 79 is not covered', [line('78')]],
  ['82', 'Saskatchewan tax', '$6,290.42', 'Line 80. Row 81 is not covered', [line('80')]],
];

const written = (lines: readonly ResultLine[]) => lines.map(l => [
  l.ref, l.label, l.value.kind === 'money' ? formatDollars(l.value.amount) : l.value.count, l.working, l.basis,
]);
const workings = (lines: readonly ResultLine[]) => Object.fromEntries(lines.map(l => [l.ref.line, l.working]));
const MIDDLE_WORKINGS = Object.fromEntries(EVERY_LINE.map(([name, , , working]) => [name, working]));

describe('every line, its working and its sources', () => {
  test('middle column', () => {
    expect(written(sk('78974.00', '3356.10', '1077.48').all)).toEqual(
      EVERY_LINE.map(([name, ...rest]) => [{ form: 'SK428', line: name }, ...rest]),
    );
  });

  test('first column', () => {
    const column = 'Printed in the column: Line 1 is $53,463.00 or less';
    expect(workings(sk('29735.00', '1311.75', '492.00').all)).toEqual({
      ...MIDDLE_WORKINGS,
      3: column, 7: column,
      4: '$29,735.00 minus $0.00, not below zero', 6: '$29,735.00 times 10.5%', 8: '$3,122.18 plus $0.00',
      31: '$1,311.75 plus $492.00. Rows 23 and 25 to 30 are not covered', 32: '$19,491.00 plus $1,803.75',
      58840: '$21,294.75 times 10.5%', 67: '$3,122.18 minus $2,235.95, not below zero',
    });
  });

  test('third column', () => {
    const column = 'Printed in the column: Line 1 is more than $152,750.00';
    expect(workings(sk('200000.00', '3356.10', '1077.48').all)).toEqual({
      ...MIDDLE_WORKINGS,
      3: column, 7: column,
      4: '$200,000.00 minus $152,750.00, not below zero', 6: '$47,250.00 times 14.5%', 8: '$6,851.25 plus $18,024.49',
      67: '$24,875.74 minus $2,512.08, not below zero',
    });
  });

  test('the floor on line 67, carried to line 82', () => {
    const column = 'Printed in the column: Line 1 is $53,463.00 or less';
    const result = sk('10000.00', '321.75', '164.00');
    expect(result.lines).toEqual(filled({
      income: '$10,000.00', base: '$0.00', over: '$10,000.00', atRate: '$1,050.00', constant: '$0.00', tax8: '$1,050.00',
      cpp: '$321.75', ei: '$164.00', l31: '$485.75', total: '$19,976.75', credit: '$2,097.56', payable: '$0.00',
    }));
    expect(workings(result.all)).toEqual({
      ...MIDDLE_WORKINGS,
      3: column, 7: column,
      4: '$10,000.00 minus $0.00, not below zero', 6: '$10,000.00 times 10.5%', 8: '$1,050.00 plus $0.00',
      31: '$321.75 plus $164.00. Rows 23 and 25 to 30 are not covered', 32: '$19,491.00 plus $485.75',
      58840: '$19,976.75 times 10.5%', 67: '$1,050.00 minus $2,097.56, not below zero',
    });
  });

  test('amounts, rates and constants come from the rate file', () => {
    const changed = raw('saskatchewan');
    changed.values.basicPersonalAmount!.amount = '1000.00';
    changed.values.nonRefundableTaxCreditRate!.rate = '20%';
    changed.values.taxBrackets!.brackets = [
      { over: '0.00', upTo: '2000.00', rate: '30%', constant: '0.00' },
      { over: '2000.00', upTo: null, rate: '40%', constant: '700.00' },
    ];
    const taxableIncome = stub(T1_INCOME, '5000.00').value;
    const zero = stub(CPP_3A, '0.00').value;
    const { lines } = calculateSaskatchewanTax(
      { taxYear: 2025, taxableIncome, baseCpp: zero, eiPremiums: zero }, parseRateFile(changed),
    );
    // 8: (5,000.00 - 2,000.00) x 40% + 700.00 = 1,900.00. 82: 1,900.00 - 1,000.00 x 20% = 1,700.00
    expect(written(lines).map(l => l[2]).slice(2, 8)).toEqual(['$2,000.00', '$3,000.00', '$1,200.00', '$700.00', '$1,900.00', '$1,000.00']);
    expect(workings(lines)).toMatchObject({ 58040: 'Claim $1,000.00', 58840: '$1,000.00 times 20%', 82: 'Line 80. Row 81 is not covered' });
    expect(written(lines).at(-1)?.[2]).toBe('$1,700.00');
  });
});
