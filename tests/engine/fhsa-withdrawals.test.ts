// 2025 T4FHSA pp. 1–2, Schedule 15 pp. 1–4 and T1 pp. 3–8. All dollars are invented.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import { parseRateFile } from '../../engine/rate-file';
import { getLine, moneyAt, type Result } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const rate = (name: string) => parseRateFile(JSON.parse(readFileSync(`data/2025/${name}.json`, 'utf8')));
const files = { federal: rate('federal'), saskatchewan: rate('saskatchewan') };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const zero = '0.00';
const statement = (changes: Fields = {}) => ({
  variableB2024: zero, carryforward2025: zero, annualLimitsPriorYears: zero,
  deductionsPriorYears: zero, unusedContributions: zero, ...changes,
});
const claim = (slips: unknown, answers: Fields = {}, changes: Fields = {}) => ({
  openedFirstIn2025: false, contributions2025: zero, amountToDeduct: null, statement: null,
  withdrawals: { slips, ...answers }, ...changes,
});
const entries = (fhsa: unknown, changes: Fields = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 7, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, fhsa, ...changes,
});
const run = (fhsa: unknown, changes?: Fields) => calculateReturn(entries(fhsa, changes), files);
function estimate(fhsa: unknown, changes?: Fields) {
  const answer = run(fhsa, changes);
  if (answer.status !== 'estimate') throw Error(JSON.stringify(answer));
  return answer;
}
const t1 = (result: Result, line: string) => moneyAt(result, { form: 'T1', line });
const step = (line: string) => ({ form: 'Schedule 15' as const, part: line === '68960' ? 'Step 4'
  : Number(line) >= 41 && Number(line) <= 58 ? 'Step 3' : 'Step 2', line });
const row = (result: Result, line: string) => moneyAt(result, step(line));
const input = (name: string) => ({ kind: 'input', name: 'fhsa.' + name });
const box = (index: number, name: string) => input(`withdrawals.slips[${index}].${name}`);
const money = (amount: number) => ({ kind: 'money', amount });

test('the taxable-only path needs no previous statement or withdrawal history', () => {
  // Box 22 alone is income. Below both personal amounts, the tax withheld is refunded.
  const { result, outcome, checklist } = estimate(claim([{ box22: '1000.00', box30: '100.00' }]));
  for (const line of ['12905', '15000', '23400', '23600', '26000']) expect(t1(result, line)).toBe(100000);
  expect(result.lines.some(l => l.ref.form === 'Schedule 15' || ['20805', '12906'].includes(l.ref.line))).toBe(false);
  expect(outcome).toEqual({ kind: 'refund', amount: 10000 });
  expect(checklist).toContainEqual({
    code: 'FHSA_ROOM', cra: null, field: 'fhsa',
    message: 'A taxable withdrawal can increase your future FHSA participation room. Check your next CRA statement before contributing. Extra room does not increase your lifetime deduction limit.',
  });
});

test('the holder’s closing amount, taxable withdrawals, loan security and tax withheld reach separate T1 lines', () => {
  // First qualifying withdrawal in 2024. 2025 income = 22,000 + 5,000 + 3,000 = 30,000.
  // T1 42000 = 30,000 × 14.5% less rounded 16,129 × 14.5% = 2,011.29.
  // SK428 82 = 30,000 × 10.5% less rounded 19,491 × 10.5% = 1,103.44.
  // Payable = 3,114.73. Withheld 4,000 gives 885.27 back, 2,000 leaves 1,114.73 owing.
  const closing = (tax: string) => claim([
    { box22: '22000.00', box28: '1200.00', box30: '2000.00' },
    { box26: '5000.00', box28: '1800.00', box30: tax },
  ], { firstQualifyingIn2024: true, contributionsAfterFirstQualifying: zero });
  const { result, outcome } = estimate(closing('2000.00'));
  for (const [line, label, amount, working, basis] of [
    ['12905', 'Taxable first home savings account (FHSA) income (see the T4FHSA slip)', 2700000,
      'Sum of slips: $22,000.00 + $5,000.00', [box(0, 'box22'), box(1, 'box26')]],
    ['12906', 'Taxable FHSA income – other (see the T4FHSA slip)', 300000,
      'Sum of slips: $1,200.00 + $1,800.00', [box(0, 'box28'), box(1, 'box28')]],
    ['43700', 'Total income tax deducted (amounts from all Canadian slips)', 400000,
      'Sum of slips: $2,000.00 + $2,000.00', [box(0, 'box30'), box(1, 'box30')]],
  ] as const) {
    const ref = { form: 'T1' as const, line };
    expect(getLine(result, ref)).toEqual({ ref, label, value: money(amount), working, basis });
  }
  for (const line of ['21', '28', '15000', '23400', '23600', '26000']) expect(t1(result, line)).toBe(3000000);
  expect(['42000', '42800', '43500', '48200', '48400'].map(l => t1(result, l))).toEqual([201129, 110344, 311473, 400000, 88527]);
  expect(outcome).toEqual({ kind: 'refund', amount: 88527 });
  expect(estimate(closing(zero)).outcome).toEqual({ kind: 'balanceOwing', amount: 111473 });
});

const current = { sameAddress: false, contributionsAfterFirstQualifying: zero };
test.each([false, true])('Step 4 alone, with the 68965 tick set to %s', sameAddress => {
  // S15 page 1 calls only for Step 4 here. 68960 = 3,000 + 5,500.01, entirely tax free.
  const value = claim([{ box20: '3000.00' }, {}, { box20: '5500.01' }], { ...current, sameAddress });
  expect(checkInput(entries(value))).toMatchObject({ status: 'supported', input: { fhsa: { withdrawals: { sameAddress } } } });
  const { result, outcome } = estimate(value);
  expect(result.lines.filter(l => l.ref.form === 'Schedule 15')).toEqual([{
    ref: step('68960'), label: 'Total amount of qualifying withdrawals made in 2025 (box 20 of your 2025 T4FHSA slips)',
    value: money(850001), working: 'T4FHSA box 20: $3,000.00 + $5,500.01', basis: [box(0, 'box20'), box(2, 'box20')],
  }]);
  expect(t1(result, '15000')).toBe(0);
  expect(outcome).toEqual(estimate(null).outcome);
});

const earlier = { firstQualifyingIn2024: true, contributionsAfterFirstQualifying: '200.00' };
const amounts = { contributions2024: '4200.00', contributionsBeforeFirstQualifying2024: '4000.00',
  annualLimitsPriorYears: '4000.00', deductionsPriorYears: '3000.00', unusedContributions: '1000.00', carryforward2025: '3800.00' };
const prior = { contributions2025: '200.00', statement: statement(amounts) };
test('a first qualifying withdrawal in 2024 excludes all 2025 contributions but leaves earlier unused amounts', () => {
  // S15 2=200, 3=0, 9=4,200−4,000=200, 11=400, 12=max(0,0−400)=0.
  // 40=0, 45=4,000−3,000=1,000, 56=1,000+0. Deduct 1,000, leaving nothing.
  const { result } = estimate(claim([], earlier, prior));
  const from = 'From your 2025 FHSA participation room statement';
  for (const [line, label, amount, working, basis] of [
    ['68940', 'Total contributions made to your FHSAs in 2025 after your first qualifying withdrawal', 20000,
      'From your 2025 contribution records after your first qualifying withdrawal', [input('withdrawals.contributionsAfterFirstQualifying')]],
    ['7', 'Total contributions made to your FHSAs in 2024 (from your 2025 FHSA participation room statement)',
      420000, from, [input('statement.contributions2024')]],
    ['8', 'Contributions to your FHSAs in 2024 before your first qualifying withdrawal (from your 2025 FHSA participation room statement)',
      400000, from, [input('statement.contributionsBeforeFirstQualifying2024')]],
    ['9', 'Line 7 minus line 8', 20000, '$4,200.00 minus $4,000.00', ['7', '8'].map(n => ({ kind: 'line', ref: step(n) }))],
  ] as const) expect(getLine(result, step(line))).toEqual({ ref: step(line), label, working, basis, value: money(amount) });
  for (const line of ['3', '12', '40', '53', '58']) expect(row(result, line)).toBe(0);
  expect(row(result, '11')).toBe(40000);
  for (const line of ['45', '51', '56', '57']) expect(row(result, line)).toBe(100000);
  expect(t1(result, '20805')).toBe(100000);
});
