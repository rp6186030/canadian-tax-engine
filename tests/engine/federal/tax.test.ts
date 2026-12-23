import { expect, test } from 'vitest';
import { calculateFederalTax } from '../../../engine/federal/tax';
import { worksheet } from '../../../engine/federal/worksheet';
import { parseDollars, formatDollars } from '../../../engine/money';
import { createResult, type Basis, type ResultLine } from '../../../engine/result';
import { rates } from './helpers';

const l = (line: string): Basis => ({ kind: 'line', ref: { form: 'T1', line } });
const bracket: Basis = { kind: 'rate', year: 2025, jurisdiction: 'federal', id: 'federalTaxBrackets' };
function ledger(lines: readonly ResultLine[]) {
  return lines.map(line => {
    if (line.value.kind !== 'money') throw new Error('Expected money');
    return [line.ref, formatDollars(line.value.amount), line.working, line.basis];
  });
}

function calculate(income: string, employment = income, net = income) {
  const t = worksheet(2025, 'T1');
  const stub = (line: string, amount: string) => t.money(line, 'Invented stage input', parseDollars(amount), 'Invented test input', [{ input: line }]);
  const employmentIncome = stub('10100', employment);
  const netIncome = stub('23600', net);
  const taxableIncome = stub('26000', income);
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

test('distinct invented stage inputs are not substituted for one another', () => {
  // Stage-contract test, not a complete supported return: 15538 × 14.5% = 2253.01.
  const result = calculate('57375.00', '1000.00', '300000.00');
  expect(result.taxOnTaxableIncome.amount).toBe(parseDollars('8319.38'));
  expect(result.totalCredits.amount).toBe(parseDollars('2253.01'));
  expect(result.netFederalTax.amount).toBe(parseDollars('6066.37'));
  // T1 row 72 uses taxable income, not net income: 57375 minus 0.
  expect(ledger(result.lines).find(row => (row[0] as { line: string }).line === '72')).toEqual([
    { form: 'T1', line: '72' }, '$57,375.00', '$57,375.00 minus $0.00, not below zero', [l('70'), l('71')],
  ]);
});

test('exact printed labels in Parts A and C', () => {
  // Checked against 5000-R pp. 5 and 7 (2026-12-22). Rows 71 and 75 print
  // constants, not descriptive wording; their editorial labels are retained.
  const result = calculate('57375.00');
  expect([...result.lines.slice(0, 6), ...result.lines.slice(-11)].map(row => [row.ref, row.label])).toEqual([
    [{ form: 'T1', line: '70' }, 'Amount from line 26000'],
    [{ form: 'T1', line: '71' }, 'Income threshold'],
    [{ form: 'T1', line: '72' }, 'Line 70 minus line 71 (cannot be negative)'],
    [{ form: 'T1', line: '74' }, 'Line 72 multiplied by the percentage from line 73'],
    [{ form: 'T1', line: '75' }, 'Tax on income up to the threshold'],
    [{ form: 'T1', line: '76' }, 'Federal tax on taxable income'],
    [{ form: 'T1', line: '119' }, 'Enter the amount from line 76.'],
    [{ form: 'T1', line: '40400' }, 'Line 119 plus line 120'],
    [{ form: 'T1', line: '122' }, 'Amount from line 35000'],
    [{ form: 'T1', line: '125' }, 'Add lines 122 to 124.'],
    [{ form: 'T1', line: '42900' }, 'Basic federal tax'],
    [{ form: 'T1', line: '128' }, 'Line 126 plus line 127'],
    [{ form: 'T1', line: '130' }, 'Line 128 minus line 129'],
    [{ form: 'T1', line: '132' }, 'Line 130 plus line 131'],
    [{ form: 'T1', line: '40600' }, 'Federal tax'],
    [{ form: 'T1', line: '41700' }, 'Line 134 minus line 138 (if negative, enter "0")'],
    [{ form: 'T1', line: '42000' }, 'Net federal tax'],
  ]);
});

// 5000-R Part A, all five columns: literal hand-worked excess, product and total.
test.each([
  ['57375.00', '$57,375.00', '$0.00', '$57,375.00', '14.5%', '$8,319.38', '$0.00', '$8,319.38'],
  ['114750.00', '$114,750.00', '$57,375.00', '$57,375.00', '20.5%', '$11,761.88', '$8,319.38', '$20,081.26'],
  ['177882.00', '$177,882.00', '$114,750.00', '$63,132.00', '26%', '$16,414.32', '$20,081.25', '$36,495.57'],
  ['253414.00', '$253,414.00', '$177,882.00', '$75,532.00', '29%', '$21,904.28', '$36,495.57', '$58,399.85'],
  ['253414.01', '$253,414.01', '$253,414.00', '$0.01', '33%', '$0.00', '$58,399.85', '$58,399.85'],
])('complete Part A ledger for %s', (income, text, threshold, excess, rate, product, constant, tax) => {
  expect(ledger(calculate(income).lines.slice(0, 6))).toEqual([
    [{ form: 'T1', line: '70' }, text, 'T1 line 26000', [l('26000')]],
    [{ form: 'T1', line: '71' }, threshold, `Selected bracket threshold ${threshold}`, [l('26000'), bracket]],
    [{ form: 'T1', line: '72' }, excess, `${text} minus ${threshold}, not below zero`, [l('70'), l('71')]],
    [{ form: 'T1', line: '74' }, product, `${excess} times ${rate}`, [l('72'), bracket]],
    [{ form: 'T1', line: '75' }, constant, `Printed bracket constant ${constant}`, [l('26000'), bracket]],
    [{ form: 'T1', line: '76' }, tax, `${product} plus ${constant}`, [l('74'), l('75')]],
  ]);
});

// Part C: 8319.38 - (16129 + 1471) × 14.5% = 5767.38.
// Low-income path: 14.50 - round((16129 + 100) × 14.5%) is floored at zero.
test.each([
  ['57375.00', '$8,319.38', '$2,552.00', '$5,767.38'],
  ['100.00', '$14.50', '$2,353.21', '$0.00'],
])('complete Part C ledger for %s', (income, tax, credit, net) => {
  const result = calculate(income);
  expect(ledger(result.lines.slice(-11))).toEqual([
    [{ form: 'T1', line: '119' }, tax, `T1 line 76: ${tax}`, [l('76')]],
    [{ form: 'T1', line: '40400' }, tax, `T1 line 119: ${tax}; other items in this calculation are out of scope`, [l('119')]],
    [{ form: 'T1', line: '122' }, credit, `T1 line 35000: ${credit}`, [l('35000')]],
    [{ form: 'T1', line: '125' }, credit, `T1 line 122: ${credit}; other items in this calculation are out of scope`, [l('122')]],
    [{ form: 'T1', line: '42900' }, net, `${tax} minus ${credit}, not below zero`, [l('40400'), l('125')]],
    [{ form: 'T1', line: '128' }, net, `T1 line 42900: ${net}; other items in this calculation are out of scope`, [l('42900')]],
    [{ form: 'T1', line: '130' }, net, `T1 line 128: ${net}; other items in this calculation are out of scope`, [l('128')]],
    [{ form: 'T1', line: '132' }, net, `T1 line 130: ${net}; other items in this calculation are out of scope`, [l('130')]],
    [{ form: 'T1', line: '40600' }, net, `T1 line 132: ${net}; other items in this calculation are out of scope`, [l('132')]],
    [{ form: 'T1', line: '41700' }, net, `T1 line 40600: ${net}; other items in this calculation are out of scope`, [l('40600')]],
    [{ form: 'T1', line: '42000' }, net, `T1 line 41700: ${net}; other items in this calculation are out of scope`, [l('41700')]],
  ]);
  expect(result.totalCredits.ref).toEqual({ form: 'T1', line: '35000' });
  expect(result.basicFederalTax.ref).toEqual({ form: 'T1', line: '42900' });
  expect(result.netFederalTax.ref).toEqual({ form: 'T1', line: '42000' });
});
