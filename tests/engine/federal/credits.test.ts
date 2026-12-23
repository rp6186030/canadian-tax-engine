import { expect, test } from 'vitest';
import { calculateFederalCredits } from '../../../engine/federal/credits';
import { worksheet } from '../../../engine/federal/worksheet';
import { parseDollars, formatDollars } from '../../../engine/money';
import { parseRateFile } from '../../../engine/rate-file';
import { createResult, type ResultLine, type Basis } from '../../../engine/result';
import { rates, rawRates } from './helpers';

// Literal ledgers below are transcribed from the form arithmetic, not captured output.
// The helpers serialize references and dollars only; they calculate no expected tax.
const r = (id: string): Basis => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
const l = (line: string, part?: string): Basis => ({ kind: 'line', ref: part === undefined
  ? { form: 'T1', line } : { form: '5000-D1', part, line } });
const bp = 'Line 30000 worksheet';
const top = 'Line 34990 worksheet';

// Checked against 5000-R pp. 5–6 and 5000-D1 pp. 3, 7 (2026-12-22).
// The form has no descriptive wording for BPA rows 6 and 8 or top-up row 4;
// those retain the existing editorial labels with Opus's approval.
const creditLabels = [
  ['T1', undefined, '30000', 'Basic personal amount'],
  ['T1', undefined, '84', 'Add lines 77 to 83.'],
  ['T1', undefined, '85', 'Enter the amount from line 84 of the previous page.'],
  ['T1', undefined, '30800', 'Base CPP or QPP contributions through employment income'],
  ['T1', undefined, '31200', 'Employment insurance premiums through employment'],
  ['T1', undefined, '31260', 'Canada employment amount'],
  ['T1', undefined, '96', 'Add lines 86 to 95.'],
  ['T1', undefined, '98', 'Add lines 85, 96, and 97.'],
  ['T1', undefined, '101', 'Add lines 98 to 100.'],
  ['T1', undefined, '106', 'Add lines 101 to 105.'],
  ['T1', undefined, '33500', 'Line 106 plus line 112'],
  ['T1', undefined, '33800', 'Line 113 multiplied by the percentage from line 114'],
  ['5000-D1', top, '1', 'Amount from line 33800 of your return'],
  ['5000-D1', top, '3', 'Line 1 plus line 2'],
  ['5000-D1', top, '4', 'Threshold'],
  ['5000-D1', top, '5', 'Line 3 minus line 4 (if negative, enter "0")'],
  ['5000-D1', top, '7', 'Line 5 multiplied by the percentage from line 6'],
  ['T1', undefined, '34990', 'Top-up tax credit'],
  ['T1', undefined, '35000', 'Total federal non-refundable tax credits'],
];

test.each(['100000.00', '200000.00', '300000.00'])('exact printed labels for credit path %s', income => {
  const worksheetLabels = income === '200000.00' ? [
    ['5000-D1', bp, '1', 'Base amount'],
    ['5000-D1', bp, '2', 'Supplement amount'],
    ['5000-D1', bp, '3', 'Amount from line 23600 of your return'],
    ['5000-D1', bp, '4', 'Income threshold'],
    ['5000-D1', bp, '5', 'Line 3 minus line 4'],
    ['5000-D1', bp, '6', 'Divisor'],
    ['5000-D1', bp, '8', 'Supplement amount'],
    ['5000-D1', bp, '9', 'Line 7 multiplied by line 8'],
    ['5000-D1', bp, '10', 'Line 2 minus line 9 (if negative, enter "0")'],
    ['5000-D1', bp, '11', 'Line 1 plus line 10'],
  ] : [];
  expect(calculate(income).lines.map(row => [row.ref.form, row.ref.part, row.ref.line, row.label]))
    .toEqual([...worksheetLabels, ...creditLabels]);
});

test.each([
  ['177881.99', '$16,129.00', 'Net income $177,881.99: at or below $177,882.00', 'federalBasicPersonalAmountThreshold', 'federalBasicPersonalAmountMax'],
  ['177882.00', '$16,129.00', 'Net income $177,882.00: at or below $177,882.00', 'federalBasicPersonalAmountThreshold', 'federalBasicPersonalAmountMax'],
  ['253414.00', '$14,538.00', 'Net income $253,414.00: at or above $253,414.00', 'federalBasicPersonalAmountUpperThreshold', 'federalBasicPersonalAmountMin'],
  ['253414.01', '$14,538.00', 'Net income $253,414.01: at or above $253,414.00', 'federalBasicPersonalAmountUpperThreshold', 'federalBasicPersonalAmountMin'],
])('BPA short-path boundary provenance at %s', (income, amount, working, threshold, selected) => {
  const result = calculate(income);
  expect(ledger(result.lines)[0]).toEqual(['30000', amount, working, [l('23600'), r(threshold), r(selected)]]);
  expect(result.lines.some(row => row.ref.part === bp)).toBe(false);
});
type LedgerRow = readonly [string, string, string, readonly Basis[]];
function ledger(lines: readonly ResultLine[]): LedgerRow[] {
  return lines.map(line => {
    if (line.value.kind !== 'money') throw new Error('Expected money');
    expect(line.ref.form).toBe(line.ref.part === undefined ? 'T1' : '5000-D1');
    return [line.ref.part ? `${line.ref.part}/${line.ref.line}` : line.ref.line,
      formatDollars(line.value.amount), line.working, line.basis];
  });
}

function calculate(net: string, employment = '0.00', file = rates, cpp = '0.00', ei = '0.00') {
  const t = worksheet(2025, 'T1');
  const netIncome = t.money('23600', 'Invented net income', parseDollars(net), 'Invented input', [{ input: 'net' }]);
  const employmentIncome = t.money('10100', 'Invented employment', parseDollars(employment), 'Invented input', [{ input: 'employment' }]);
  const s = worksheet(2025, 'S8', 'Part 3', t.lines);
  const baseCpp = s.money('25', 'Invented CPP', parseDollars(cpp), 'Invented input', [{ input: 'cpp' }]);
  const e = worksheet(2025, 'T2204', undefined, t.lines);
  const eiPremiums = e.money('16', 'Invented EI', parseDollars(ei), 'Invented input', [{ input: 'ei' }]);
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

// 5000-D1 p.3 and 5000-R pp.5–6. Contributions deliberately differ.
// 300 + 40 + 1471 = 1811; the three totals times 14.5% are rounded once.
test.each([
  ['100000.00', '$100,000.00', '$16,129.00', '$17,940.00', '$2,601.30', 'low'],
  ['200000.00', '$200,000.00', '$15,663.11', '$17,474.11', '$2,533.75', 'middle'],
  ['300000.00', '$300,000.00', '$14,538.00', '$16,349.00', '$2,370.61', 'high'],
])('complete credit ledger for %s', (net, netText, bpa, total, credit, path) => {
  const prefix: LedgerRow[] = path === 'middle' ? [
    [`${bp}/1`, '$14,538.00', '$14,538.00', [r('federalBasicPersonalAmountMin')]],
    [`${bp}/2`, '$1,591.00', '$1,591.00', [r('federalBasicPersonalAmountSupplement')]],
    [`${bp}/3`, '$200,000.00', 'T1 line 23600', [l('23600')]],
    [`${bp}/4`, '$177,882.00', '$177,882.00', [r('federalBasicPersonalAmountThreshold')]],
    [`${bp}/5`, '$22,118.00', '$200,000.00 minus $177,882.00', [l('3', bp), l('4', bp)]],
    [`${bp}/6`, '$75,532.00', '$75,532.00', [r('federalBasicPersonalAmountPhaseOutSpan')]],
    [`${bp}/8`, '$1,591.00', '$1,591.00', [r('federalBasicPersonalAmountSupplement')]],
    [`${bp}/9`, '$465.89', 'Exact line 7 fraction 2211800/7553200 times $1,591.00; rounded once to cents here', [l('5', bp), l('6', bp), l('8', bp)]],
    [`${bp}/10`, '$1,125.11', '$1,591.00 minus $465.89, not below zero', [l('2', bp), l('9', bp)]],
    [`${bp}/11`, '$15,663.11', '$14,538.00 plus $1,125.11, maximum $16,129.00', [l('1', bp), l('10', bp), r('federalBasicPersonalAmountMax')]],
    ['30000', bpa, 'Line 30000 worksheet line 11', [l('11', bp)]],
  ] : [['30000', bpa,
    `Net income ${netText}: ${path === 'low' ? 'at or below $177,882.00' : 'at or above $253,414.00'}`,
    [l('23600'), r(path === 'low' ? 'federalBasicPersonalAmountThreshold' : 'federalBasicPersonalAmountUpperThreshold'), r(path === 'low' ? 'federalBasicPersonalAmountMax' : 'federalBasicPersonalAmountMin')]]];
  expect(ledger(calculate(net, '2000.00', rates, '300.00', '40.00').lines)).toEqual([...prefix,
    ['84', bpa, `T1 line 30000: ${bpa}; other rows in this total are out of scope`, [l('30000')]],
    ['85', bpa, `T1 line 84: ${bpa}`, [l('84')]],
    ['30800', '$300.00', 'S8 Part 3 line 25: $300.00', [{ kind: 'line', ref: { form: 'S8', part: 'Part 3', line: '25' } }]],
    ['31200', '$40.00', 'T2204 line 16: $40.00', [{ kind: 'line', ref: { form: 'T2204', line: '16' } }]],
    ['31260', '$1,471.00', 'Lesser of $2,000.00 and $1,471.00; other employment income is out of scope', [l('10100'), r('canadaEmploymentAmountMax')]],
    ['96', '$1,811.00', '$300.00 plus $40.00 plus $1,471.00; other rows in this total are out of scope', [l('30800'), l('31200'), l('31260')]],
    ['98', total, `${bpa} plus $1,811.00; pension income amount is out of scope`, [l('85'), l('96')]],
    ['101', total, `T1 line 98: ${total}; other rows in this total are out of scope`, [l('98')]],
    ['106', total, `T1 line 101: ${total}; other rows in this total are out of scope`, [l('101')]],
    ['33500', total, `T1 line 106: ${total}; medical expenses are out of scope`, [l('106')]],
    ['33800', credit, `${total} times 14.5%`, [l('33500'), r('federalNonRefundableCreditRate')]],
    [`${top}/1`, credit, 'T1 line 33800', [l('33800')]],
    [`${top}/3`, credit, `${credit}; Schedule 9 donations are out of scope`, [l('1', top)]],
    [`${top}/4`, '$8,319.38', '$8,319.38', [r('topUpTaxCreditThreshold')]],
    [`${top}/5`, '$0.00', `${credit} minus $8,319.38, not below zero`, [l('3', top), l('4', top)]],
    [`${top}/7`, '$0.00', '$0.00 times 3.45%', [l('5', top), r('topUpTaxCreditRate')]],
    ['34990', '$0.00', '5000-D1 Line 34990 worksheet line 7: $0.00', [l('7', top)]],
    ['35000', credit, `${credit} plus $0.00; donations and gifts are out of scope`, [l('33800'), l('34990')]],
  ]);
});

test('positive top-up ledger and below-cap employment working', () => {
  const raw = rawRates();
  const threshold = raw.values.topUpTaxCreditThreshold;
  if (!threshold) throw new Error('Missing threshold');
  threshold.amount = '2000.00'; // Invented threshold exercises an otherwise unreachable v1 branch.
  const result = calculate('0.00', '0.00', parseRateFile(raw));
  expect(ledger(result.lines).slice(-7)).toEqual([
    [`${top}/1`, '$2,338.71', 'T1 line 33800', [l('33800')]],
    [`${top}/3`, '$2,338.71', '$2,338.71; Schedule 9 donations are out of scope', [l('1', top)]],
    [`${top}/4`, '$2,000.00', '$2,000.00', [r('topUpTaxCreditThreshold')]],
    [`${top}/5`, '$338.71', '$2,338.71 minus $2,000.00, not below zero', [l('3', top), l('4', top)]],
    [`${top}/7`, '$11.69', '$338.71 times 3.45%', [l('5', top), r('topUpTaxCreditRate')]],
    ['34990', '$11.69', '5000-D1 Line 34990 worksheet line 7: $11.69', [l('7', top)]],
    ['35000', '$2,350.40', '$2,338.71 plus $11.69; donations and gifts are out of scope', [l('33800'), l('34990')]],
  ]);
  expect(ledger(result.lines).find(row => row[0] === '31260')).toEqual([
    '31260', '$0.00', 'Lesser of $0.00 and $1,471.00; other employment income is out of scope', [l('10100'), r('canadaEmploymentAmountMax')],
  ]);
});

test('BPA worksheet floor and cap with deliberately inconsistent invented rates', () => {
  // Real CRA rates cannot activate either guard inside the worksheet interval.
  // Invented span: 22118 / 10000 × 1591 = 3518.9738; row 10 floors -1927.97.
  const raw = rawRates();
  const span = raw.values.federalBasicPersonalAmountPhaseOutSpan;
  if (!span) throw new Error('Missing span');
  span.amount = '10000.00';
  const floored = ledger(calculate('200000.00', '0.00', parseRateFile(raw)).lines);
  expect(floored.filter(row => [`${bp}/9`, `${bp}/10`, `${bp}/11`].includes(row[0]))).toEqual([
    [`${bp}/9`, '$3,518.97', 'Exact line 7 fraction 2211800/1000000 times $1,591.00; rounded once to cents here', [l('5', bp), l('6', bp), l('8', bp)]],
    [`${bp}/10`, '$0.00', '$1,591.00 minus $3,518.97, not below zero', [l('2', bp), l('9', bp)]],
    [`${bp}/11`, '$14,538.00', '$14,538.00 plus $0.00, maximum $16,129.00', [l('1', bp), l('10', bp), r('federalBasicPersonalAmountMax')]],
  ]);
  const cappedRaw = rawRates();
  const maximum = cappedRaw.values.federalBasicPersonalAmountMax;
  if (!maximum) throw new Error('Missing maximum');
  maximum.amount = '15000.00'; // Invented cap below the normal worksheet result.
  expect(ledger(calculate('200000.00', '0.00', parseRateFile(cappedRaw)).lines).find(row => row[0] === `${bp}/11`)).toEqual([
    `${bp}/11`, '$15,000.00', '$14,538.00 plus $1,125.11, maximum $15,000.00', [l('1', bp), l('10', bp), r('federalBasicPersonalAmountMax')],
  ]);
});
