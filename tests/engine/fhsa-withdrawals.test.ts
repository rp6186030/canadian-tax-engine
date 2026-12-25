// 2025 T4FHSA pp. 1–2, Schedule 15 pp. 1–4 and T1 pp. 3–8. All dollars are invented.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { FHSA_WITHDRAWAL_QUESTIONS } from '../../engine/input/sections/fhsa';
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
    message: 'A taxable withdrawal can add to your FHSA participation room for later years, unless your participation period has ended. The period ends on December 31 of whichever comes first: the year of the 15th anniversary of opening your first FHSA, the year you turn 71, or the year after your first qualifying withdrawal. Check your next CRA statement before contributing. You can never deduct contributions made after your first qualifying withdrawal. The extra room does not raise your $40,000 lifetime deduction limit.',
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

test.each([
  [true, zero, 800000], [false, '0.01', 799999], [true, '7999.99', 1], [false, '8000.00', 0],
] as const)('row 2, first opened in 2025 = %s, later contributions %s', (openedFirstIn2025, after, allowed) => {
  // Row 3 = 8,000 less later contributions. 7 and 8 equal, 11 = 2, 12 = 0.
  // 40, 51, 56 and 57 equal row 3. Later contributions cannot carry forward.
  const value = claim([{ box20: '1.00' }], { ...current, firstQualifyingIn2024: false, contributionsAfterFirstQualifying: after },
    { openedFirstIn2025, statement: openedFirstIn2025 ? null : statement(), contributions2025: '8000.00' });
  const { result } = estimate(value);
  expect(getLine(result, step('9'))).toEqual({
    ref: step('9'), label: 'Line 7 minus line 8', value: money(0),
    working: 'No qualifying withdrawal before 2025, so lines 7 and 8 are equal',
    basis: [input(openedFirstIn2025 ? 'openedFirstIn2025' : 'withdrawals.firstQualifyingIn2024')],
  });
  for (const line of ['68940', '10', '11']) expect(row(result, line)).toBe(800000 - allowed);
  for (const line of ['3', '40', '51', '56', '57']) expect(row(result, line)).toBe(allowed);
  expect(row(result, '58')).toBe(0);
  expect(row(result, '68960')).toBe(100);
  expect(t1(result, '20805')).toBe(allowed);
});

test('the chosen amount is bounded by the revised lines 51 and 56', () => {
  // 8,000 less 2,000 after the withdrawal leaves 6,000. Take 5,999.99 and carry one cent.
  const value = claim([{ box20: '6000.00' }], { ...current, contributionsAfterFirstQualifying: '2000.00' },
    { openedFirstIn2025: true, contributions2025: '8000.00' });
  const partial = estimate({ ...value, amountToDeduct: '5999.99' });
  expect(row(partial.result, '58')).toBe(1);
  expect(partial.checklist).toContainEqual({ code: 'FHSA_UNUSED', field: 'fhsa.amountToDeduct', cra: null,
    message: 'You chose less than the available FHSA deduction. Check Schedule 15 line 58 for contributions left to deduct in a future year.' });
  expect(t1(estimate({ ...value, amountToDeduct: '6000.00' }).result, '20805')).toBe(600000);
  expect(run({ ...value, amountToDeduct: '6000.01' })).toMatchObject({ status: 'invalid', problems: [{ field: 'fhsa.amountToDeduct' }] });
});

const history = { firstQualifyingIn2024: false, priorTaxableWithdrawal: true };
test('prior taxable withdrawals can explain variable B without an excess', () => {
  // 2024: 8,000 annual limit, 1,000 re-contributed from taxable withdrawals and still unused.
  // Row 5 = 500 + 1,000, row 40 = 1,500. Row 45 = 1,500 + 8,000 − 8,000.
  // Row 56 = 1,000 + 500. These amounts do not enter 2025 taxable withdrawal income.
  const value = claim([], history, { contributions2025: '500.00', statement: statement({
    variableB2024: '1000.00', annualLimitsPriorYears: '8000.00', deductionsPriorYears: '8000.00',
    unusedContributions: '1000.00', participationRoom2025: '8000.00', contributions2024: '9000.00',
    contributionsBeforeFirstQualifying2024: '9000.00',
  }), amountToDeduct: '1500.00' });
  const { result } = estimate(value);
  for (const line of ['5', '13', '40', '45', '51', '56', '57']) expect(row(result, line)).toBe(150000);
  expect(row(result, '9')).toBe(0);
  expect(t1(result, '15000')).toBe(0);
  expect(run({ ...value, amountToDeduct: '1500.01' })).toMatchObject({ status: 'invalid', problems: [{ field: 'fhsa.amountToDeduct' }] });
});

test.each([false, true])('room for taxable withdrawals, with earlier taxable withdrawal = %s', priorTaxableWithdrawal => {
  // 8,000 ordinary room plus 1,000 from either an earlier withdrawal or a 2025 withdrawal
  // before the last contribution. 9,000 fits but row 39 is still 8,000. Row 58 leaves 1,000.
  const value = (contributions2025: string) => priorTaxableWithdrawal
    ? claim([], history, { contributions2025, statement: statement({ participationRoom2025: '9000.00',
      annualLimitsPriorYears: '8000.00', deductionsPriorYears: '8000.00' }) })
    : claim([{ box22: '1000.00' }], {}, { openedFirstIn2025: true, contributions2025 });
  const { result } = estimate(value('9000.00'));
  expect(t1(result, '15000')).toBe(priorTaxableWithdrawal ? 0 : 100000);
  expect(t1(result, '20805')).toBe(800000);
  expect(row(result, '58')).toBe(100000);
  expect(row(estimate(value('8999.99')).result, '58')).toBe(99999);
  expect(run(value('9000.01'))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FHSA_EXCESS' }] });
  // Annual totals alone cannot exclude an earlier excess, even when it was removed.
  expect(run(value('9000.00'), { questions: { ...questions, fhsaActivity: true } })).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'FHSA_ACTIVITY' }],
  });
});

test('a bracketed 28 never reduces a positive 28 and claiming the deduction stops the return', () => {
  const value = claim([{ box28: '-400.00' }, { box28: '500.00' }]);
  const { result, checklist } = estimate(value);
  expect(t1(result, '12906')).toBe(50000);
  expect(t1(result, '15000')).toBe(50000);
  expect(checklist).toContainEqual({ code: 'FHSA_SECURITY', field: 'fhsa', cra: null,
    message: 'An amount in brackets in box 28 may qualify for a deduction on line 23200. This estimate leaves it out. Check before filing.' });
  expect(run(value, { questions: { ...questions, fhsaActivity: true } })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FHSA_ACTIVITY' }] });
});

test.each(['box24', 'box32', 'box34', 'box36', 'box38'])('positive unsupported %s stops even without a scope answer', key => {
  const answer = run(claim([{ box22: '1.00' }, { [key]: '0.01' }]));
  expect(answer).toEqual({ status: 'unsupported', reasons: [{
    field: 'fhsa.withdrawals.slips[1].' + key, code: 'T4FHSA_OTHER', cra: 'T4FHSA, page 2',
    message: 'BrightTax cannot handle FHSA beneficiary payments, RRSP transfers, designated transfers or designated withdrawals.',
  }] });
});

test('a blank or zero slip with false answers leaves the result alone, even outside the age limits', () => {
  const amounts = { box20: zero, box22: zero, box24: zero, box26: zero, box28: zero,
    box30: zero, box32: zero, box34: zero, box36: zero, box38: zero };
  const blank = Object.fromEntries(Object.keys(amounts).map(k => [k, null]));
  const value = claim([{}, blank, amounts], { ...current, firstQualifyingIn2024: false, priorTaxableWithdrawal: false },
    { statement: statement({ contributions2024: zero, contributionsBeforeFirstQualifying2024: zero, participationRoom2025: zero }) });
  for (const birthYear of [1953, 2008]) {
    const { result, outcome, checklist } = estimate(value, { birthYear });
    const baseline = estimate(null, { birthYear });
    expect(outcome).toEqual(baseline.outcome);
    expect(checklist).toEqual(baseline.checklist);
    expect(result.lines.filter(l => l.ref.form === 'Schedule 15')).toEqual([]);
    for (const line of ['12905', '12906', '43700']) expect(t1(result, line)).toBe(0);
    expect(estimate(claim([blank], {}, { statement: statement() }), { birthYear })).toEqual(baseline);
  }
});

test.each([1953, 2008])('withdrawal alone triggers the age check for %s', birthYear => {
  expect(run(claim([{ box22: '1.00' }]), { birthYear })).toMatchObject({
    status: 'unsupported', reasons: [{ code: birthYear === 1953 ? 'FHSA_END' : 'FHSA_UNDER_18' }],
  });
});
test('age 71 in 2025 still allows own cessation in box 26', () => {
  expect(t1(estimate(claim([{ box26: '800.00' }]), { birthYear: 1954 }).result, '12905')).toBe(80000);
});

const max = '90071992547409.91';
function invalid(value: unknown, field: string, changes?: Fields) {
  const answer = run(value, changes);
  expect(answer).toMatchObject({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field: 'fhsa.' + field })]) });
  expect(JSON.stringify(answer)).not.toMatch(/private|90071992547409|123456789/);
  expect(answer).not.toHaveProperty('result');
}
test.each(['box20', 'box22', 'box24', 'box26', 'box28', 'box30', 'box32', 'box34', 'box36', 'box38'])('invalid amounts stay private for %s', key => {
  for (const value of ['private', 123456789, '1.001', '0', '', '90071992547409.92', ...(key === 'box28' ? [] : ['-1.00'])]) {
    invalid(claim([{ [key]: value }]), 'withdrawals.slips[0].' + key);
  }
});
test('missing, sparse, unrecognized and private entries', () => {
  invalid(claim(undefined), 'withdrawals.slips');
  invalid(claim(new Array(1)), 'withdrawals.slips[0]');
  invalid(claim([null]), 'withdrawals.slips[0]');
  invalid(claim([{ private: 'private' }]), 'withdrawals.slips[0]');
  invalid(claim([{ box12: '123456789' }]), 'withdrawals.slips[0].box12');
  invalid(claim([], { private: 'private' }), 'withdrawals');
  invalid(claim([], { sameAddress: 'private' }), 'withdrawals.sameAddress');
  invalid(claim([], { priorTaxableWithdrawal: 'private' }), 'withdrawals.priorTaxableWithdrawal');
  invalid(claim([], { firstQualifyingIn2024: 'private' }), 'withdrawals.firstQualifyingIn2024');
  invalid(claim([], {}, { statement: statement({ contributions2024: 'private' }) }), 'statement.contributions2024');
});

test('conditional answers cannot contradict the slip, opening year or contribution history', () => {
  const slip = [{ box20: '1.00' }];
  invalid(claim(slip, { sameAddress: false }, { openedFirstIn2025: true, contributions2025: '0.01' }), 'withdrawals.contributionsAfterFirstQualifying');
  invalid(claim(slip, { contributionsAfterFirstQualifying: zero }), 'withdrawals.sameAddress');
  invalid(claim([], { sameAddress: true }), 'withdrawals.sameAddress');
  invalid(claim([], { contributionsAfterFirstQualifying: '0.01' }), 'withdrawals.contributionsAfterFirstQualifying');
  invalid(claim(slip, { ...current, contributionsAfterFirstQualifying: '0.01' }), 'withdrawals.contributionsAfterFirstQualifying');
  invalid(claim([], earlier, { openedFirstIn2025: true }), 'withdrawals');
  invalid(claim([], history, { openedFirstIn2025: true }), 'withdrawals');
  invalid(claim([], {}, prior), 'withdrawals.firstQualifyingIn2024');
  invalid(claim([], earlier, { ...prior, contributions2025: '200.01' }), 'withdrawals.contributionsAfterFirstQualifying');
  invalid(claim([], earlier, { ...prior, statement: statement() }), 'statement.contributionsBeforeFirstQualifying2024');
  invalid(claim([], { firstQualifyingIn2024: false }, prior), 'statement.contributionsBeforeFirstQualifying2024');
  for (const change of [{ contributions2024: '3999.99' }, { contributionsBeforeFirstQualifying2024: '4000.01' },
    { contributions2024: null }, { contributionsBeforeFirstQualifying2024: null }]) {
    invalid(claim([], earlier, { ...prior, statement: statement({ ...amounts, ...change }) }), 'statement.contributionsBeforeFirstQualifying2024');
  }
  invalid(claim([], history, { contributions2025: '1.00', statement: statement() }), 'statement.participationRoom2025');
  invalid(claim([], { firstQualifyingIn2024: false }, { contributions2025: '8000.01', statement: statement() }), 'withdrawals.priorTaxableWithdrawal');
  invalid(claim([], { ...history, priorTaxableWithdrawal: false }, { statement: statement({ participationRoom2025: '1.00' }) }), 'statement.participationRoom2025');
});

test('independent totals stop at the offending field, including tax with a second slip', () => {
  for (const key of ['box20', 'box22', 'box26', 'box28', 'box30']) {
    invalid(claim([{ [key]: max }, { [key]: '0.01' }], key === 'box20' ? current : {}), 'withdrawals.slips[1].' + key);
  }
  invalid(claim([{ box22: max, box28: '0.01' }]), 'withdrawals.slips[0].box28');
  invalid(claim([{ box22: max, box26: '0.01' }]), 'withdrawals.slips[0].box26');
  const t4rspSlips = [{ box30: '0.01', hasOtherAmounts: false, meetsConditions: false }];
  invalid(claim([{ box30: max }]), 'withdrawals.slips[0].box30', { t4rspSlips });
  // 7 − 8 + 10 overflows even though every entry fits.
  invalid(claim([], earlier, { ...prior, statement: statement({ contributions2024: max, contributionsBeforeFirstQualifying2024: zero }) }), 'statement.contributions2024');
  expect(row(estimate(claim([{ box20: max }], current)).result, '68960')).toBe(Number.MAX_SAFE_INTEGER);
});

test('a rental loss cannot hide overflow within either income line', () => {
  const rentalIncome = { grossRents: '1.00', personalPortion: zero, otherIncome: zero, meetsConditions: true,
    expenses: { advertising: '2.00', insurance: zero, interestAndBankCharges: zero, office: zero, professionalFees: zero,
      management: zero, repairs: zero, salaries: zero, propertyTaxes: zero, travel: zero, utilities: zero, other: zero } };
  for (const key of ['box22', 'box28']) {
    invalid(claim([{ [key]: max }, { [key]: '0.01' }]), 'withdrawals.slips[1].' + key, { rentalIncome });
  }
});

test('withdrawals, the deduction and withholding still give no estimate when T691 Part 5 row 11 is positive', () => {
  // 2025 T1: 597,000 + 2,000 + 1,000 − 500,000 dues − 8,000 deduction = 92,000.
  // T691 Part 1: 92,000 + 50% of 500,000 = 342,000. Row 103 = (342,000 − 177,882) × 20.5%
  // − half of ((16,129 + 1,471) × 14.5%) = 32,368.19. Regular tax = 8,319.38 +
  // (92,000 − 57,375) × 20.5% − 2,552 = 12,865.51. Part 5 row 11 = 19,502.68.
  const t4Slips = [{ box10: 'SK', box14: '597000.00', box16: null, box16A: null, box18: null, box20: null,
    box22: '9000.00', box24: zero, box26: zero, box28: { cppQpp: false, ei: false, ppip: false },
    box44: '500000.00', box52: null, box55: null, hasOtherBoxesOrCodes: false }];
  const value = claim([{ box20: '3000.00', box22: '2000.00', box28: '1000.00', box30: '200.00' }],
    current, { openedFirstIn2025: true, contributions2025: '8000.00' });
  expect(run(value, { t4Slips })).toEqual({ status: 'unsupported', reasons: [{
    code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
  }] });
});

test('the instructions match both sides of the slip and Schedule 15 without asking for the legal tests or an address', () => {
  expect(FHSA_WITHDRAWAL_QUESTIONS).toEqual({
    slips: [
      'Did you make any FHSA withdrawals in 2025 or earlier, or have amounts in boxes 20 to 38 of a 2025 T4FHSA?',
      '- If yes, copy boxes 20 to 38 from each 2025 slip separately. Skip blank boxes. Enter box 18 only in your contributions total.',
      '- Use box 20 for qualifying withdrawals and box 22 for taxable withdrawals. Copy any tax deducted from box 30.',
      '- Enter box 26 only for your own FHSA. Copy box 28 as income unless it is in brackets. Use a minus sign for an amount in brackets.',
      '- If you have no 2025 slips, leave the slip list empty. If unsure, answer yes to the FHSA activity question.',
    ].join('\n'),
    firstQualifyingIn2024: 'Was your first qualifying withdrawal in 2024? Check box 20 of your 2024 T4FHSA slips.',
    priorTaxableWithdrawal: 'Did you make a taxable withdrawal before 2025? Check box 22 of your earlier T4FHSA slips.',
    contributionsAfterFirstQualifying: 'Skip this question if your box 18 total is zero. How much of your 2025 box 18 total did you contribute after your first qualifying withdrawal? Check your records. Enter the full total if you first made one in 2024. Enter "0.00" if none.',
    sameAddress: 'Is the address on page 1 of your return the same as the address of the home you bought or built under the FHSA? Answer yes to tick box 68965. Do not enter an address.',
    contributions2024: 'From your 2025 statement, enter your total 2024 contributions for Schedule 15 line 7.',
    contributionsBeforeFirstQualifying2024: 'From the same statement, enter your 2024 contributions before your first qualifying withdrawal for line 8.',
    participationRoom2025: 'Enter your 2025 FHSA participation room from your CRA statement. Use the full room, including any re-participation room.',
    unsure: 'If you are unsure about any required answer, answer yes to the FHSA activity question.',
  });
});

test('mixed income, the deduction and both slips’ tax reach the workers benefit and refund once', () => {
  // T1 15000 = 20,000 + 9,000 + 1,000. Step 2 excludes 500 of the 1,500 contributed.
  // 23600 = 29,000. T1 42000 = (29,000 − 16,129 − 1,471) × 14.5% = 1,653.
  // SK428 = 3,045 − round(19,491 × 10.5%) = 998.44. Schedule 6 rows 5, 15 and 28:
  // 20,000 working, 29,000 adjusted, 1,633 − (29,000 − 26,855) × 15% = 1,311.25.
  // Refund = 2,100 + 900 + 1,311.25 − 1,653 − 998.44 = 1,659.81.
  const t4Slips = [{ box10: 'SK', box14: '20000.00', box16: null, box16A: null, box18: null, box20: null,
    box22: '2100.00', box24: zero, box26: zero, box28: { cppQpp: false, ei: false, ppip: false },
    box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false }];
  const canadaWorkersBenefit = { claimBasic: true, claimDisabilitySupplement: false,
    meetsConditions: true, advancedBasic: zero, advancedDisability: zero };
  const value = claim([{ box20: '3000.00', box22: '9000.00', box28: '1000.00', box30: '900.00' }],
    { ...current, firstQualifyingIn2024: false, contributionsAfterFirstQualifying: '500.00' },
    { contributions2025: '1500.00', statement: statement({ annualLimitsPriorYears: '16000.00', deductionsPriorYears: '16000.00' }) });
  const { result, outcome } = estimate(value, { t4Slips, canadaWorkersBenefit });
  expect(['15000', '20805', '23600', '42000', '42800', '43700', '45300', '48200'].map(line => t1(result, line)))
    .toEqual([3000000, 100000, 2900000, 165300, 99844, 300000, 131125, 431125]);
  expect(moneyAt(result, { form: 'Schedule 6', line: '5' })).toBe(2000000);
  expect(moneyAt(result, { form: 'Schedule 6', line: '15' })).toBe(2900000);
  expect(outcome).toEqual({ kind: 'refund', amount: 165981 });
});

test('without contributions a buyer can skip the amount and gets one closing reminder for all slips', () => {
  const slips = [{ box20: '800.00' }, { box20: '200.00' }];
  const answer = estimate(claim(slips, { sameAddress: false }));
  expect(answer).toEqual(estimate(claim(slips, current)));
  expect(answer.checklist.filter(n => n.code.startsWith('FHSA'))).toEqual([{
    code: 'FHSA_CLOSE', field: 'fhsa.withdrawals.slips', cra: 'Schedule 15, Step 4',
    message: 'If this was your first qualifying withdrawal, close your FHSAs by December 31, 2026. The value of anything left in them on that date counts as income.',
  }]);
  expect(estimate(claim([{ box22: '600.00' }])).checklist.some(n => n.code === 'FHSA_CLOSE')).toBe(false);
});

test.each([[1954, false], [1990, true]] as const)('the earlier closing date applies for birth year %s and 2024 first withdrawal %s', (birthYear, firstQualifyingIn2024) => {
  const { checklist } = estimate(claim([{ box20: '500.00' }], { sameAddress: true, firstQualifyingIn2024 }), { birthYear });
  expect(checklist.filter(n => n.code === 'FHSA_CLOSE')).toEqual([{
    code: 'FHSA_CLOSE', field: 'fhsa.withdrawals.slips', cra: 'Schedule 15, Step 4',
    message: 'Your FHSA participation period ended on December 31, 2025. The value of anything left in your FHSAs on that date counts as income. Check box 26.',
  }]);
});

test('with only unused contributions, row 2 follows the zero on row 1 even when the question is skipped', () => {
  // Schedule 15: 3 = 0 − 0, 45 = 4,000 − 3,000 and 56 = 1,000 + 0.
  const value = { ...prior, contributions2025: zero };
  const answer = estimate(claim([], { firstQualifyingIn2024: true }, value));
  expect(answer).toEqual(estimate(claim([], { firstQualifyingIn2024: true, contributionsAfterFirstQualifying: zero }, value)));
  expect(getLine(answer.result, step('68940'))).toEqual({
    ref: step('68940'), label: 'Total contributions made to your FHSAs in 2025 after your first qualifying withdrawal',
    value: money(0), working: 'No contributions on line 1', basis: [{ kind: 'line', ref: step('68935') }],
  });
  expect(t1(answer.result, '20805')).toBe(100000);
});

test('the order of a taxable withdrawal and a new contribution matters even with the same annual totals', () => {
  // Contribute 8,000, withdraw 5,000, contribute 5,000. Net contributions never exceed 8,000.
  // Schedule 15 rows 40 and 57 cap the deduction at 8,000. Row 58 = 13,000 − 8,000.
  const value = claim([{ box22: '5000.00' }], {}, { openedFirstIn2025: true, contributions2025: '13000.00' });
  const { result } = estimate(value);
  expect(t1(result, '20805')).toBe(800000);
  expect(row(result, '58')).toBe(500000);
  // Putting the money in before taking it out means answering yes to the excess question.
  expect(run(value, { questions: { ...questions, fhsaActivity: true } })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FHSA_ACTIVITY' }] });
  expect(run({ ...value, contributions2025: '13000.01' })).toEqual({ status: 'unsupported', reasons: [{
    code: 'FHSA_EXCESS', cra: 'Schedule 15; Form RC728', field: 'fhsa',
    message: 'These FHSA amounts indicate contributions above the participation room. If you made a taxable withdrawal before 2025, check that you entered it. Excess contributions may require a separate FHSA tax return. No estimate is shown.',
  }] });
});
