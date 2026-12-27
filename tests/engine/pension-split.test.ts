// Invented 2025 cases. T1032 E (25), 5000-R, 5000-D1, SK428, Schedule 9 and T691.
import { expectMinimumTax } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const zero = '0.00';
const run = (changes: Fields) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1961, birthMonth: 12, maritalStatus: 'married',
  partner: { netIncome: '35000.00', claimPartnerAmount: false, meetsConditions: false },
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, ...changes,
}, files);
function estimate(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return { ...answer, amount: (line: string, form: FormId = 'T1') => moneyAt(answer.result, { form, line }) };
}
const give = (splitAmount: string, monthsTogether = 12) => ({ role: 'transferring', splitAmount, monthsTogether, meetsConditions: true });
const receive = (splitAmount: string, taxDeducted = zero, pensionAmountFromSplit = splitAmount) =>
  ({ role: 'receiving', splitAmount, taxDeducted, pensionAmountFromSplit, meetsConditions: true });
const pension = (box016: string, other: Fields = {}) => ({ box016, hasOtherBoxes: false, ...other });
const rrsp = (other: Fields) => ({ hasOtherAmounts: false, meetsConditions: true, ...other });

// Step 2 rounds line 18 to cents and then line 21. $0.01 × 6/12 gives $0.01,
// and half of that rounds to $0.01. The full year skips line 18.
test.each([
  [12, '4000.01', '2000.01', '2000.02', '$2,000.01'],
  [6, '4000.00', '1000.00', '1000.01', '$1,000.00'],
  [6, '0.01', '0.01', '0.02', '$0.01'],
  [1, '1200.00', '50.00', '50.01', '$50.00'],
  [1, '0.05', zero, '0.01', '$0.00'],
  [12, zero, zero, '0.01', '$0.00'],
] as const)('maximum and one cent above, %i months on %s', (months, income, limit, above, shown) => {
  const entry = (amount: string) => ({ t4aSlips: [pension(income)], pensionSplit: give(amount, months) });
  const answer = estimate(entry(limit));
  if (limit !== zero) {
    expect(answer.amount('21', 'T1032')).toBe(Number(limit.replace('.', '')));
    expect(answer.amount('21000')).toBe(answer.amount('21', 'T1032'));
  }
  expect(run(entry(above))).toEqual({ status: 'invalid', problems: [{ field: 'pensionSplit.splitAmount',
    message: `The most you can split on Form T1032, line 21, is ${shown}. Check the eligible pension income and months.` }] });
});

// T1032 page 3. Line 31 is 11500 less 1,000. Line 34 is 32 plus 1,000.
// Apply the two printed ceilings only AFTER adjusting the pension credit base.
test.each([
  ['1999.99', '2999.99', '999.99', 199999, 100000],
  ['2000.00', '3000.00', '1000.00', 200000, 100000],
  ['2000.01', '3000.01', '1000.01', 200000, 100000],
] as const)('both sides of the $2,000 limit, base %s', (base, before, other, credit, provincial) => {
  for (const [income, election, row] of [[before, give('1000.00'), '31'], [other, receive('1000.00'), '34']] as const) {
    const { amount } = estimate({ t4aSlips: [pension(income)], pensionSplit: election });
    expect(amount(row, 'T1032')).toBe(Number(base.replace('.', '')));
    expect(amount('31400')).toBe(credit);
    expect(amount('58360', 'SK428')).toBe(provincial);
    expect(amount('43700')).toBe(0);
  }
});

test('under 65 receiving only a senior’s RRIF split, no pension credit under Step 4 note 1', () => {
  // Removing the entire RRIF leaves zero qualifying income. Line 36 is copied
  // ($400 tax × $1,000 / $4,000). Income below the basic amounts refunds all $100.
  const { amount, outcome } = estimate({ maritalStatus: 'commonLaw', pensionSplit: receive('1000.00', '100.00', zero) });
  expect([amount('11600'), amount('15000'), amount('23600'), amount('31400'), amount('58360', 'SK428')])
    .toEqual([100000, 100000, 100000, 0, 0]);
  expect(outcome).toEqual({ kind: 'refund', amount: 10000 });
});

test.each(['transferring', 'receiving'])('T691 Part 5 line 11 goes from zero to one cent, %s', role => {
  // Either side leaves $600 eligible + $400 other income + half the gain.
  // T1 20,081.25 + 26% of (171,361.43 - 114,750) less 14.5% of (16,129 + 600)
  // = 32,374.51. T691 20.5% of (gain + 1,000 - 177,882) less half of 2,425.71
  // rounded at rows 97 and 98 gives 32,374.51 then 32,374.52.
  const giving = role === 'transferring';
  const sample = (box18: string) => ({
    t4aSlips: [pension(giving ? '800.00' : '400.00', { box022: '100.00' })],
    pensionSplit: giving ? give('200.00') : receive('200.00', '25.00'),
    t4rspSlips: [rrsp({ box22: '400.00' })], t5Slips: [{ box18, hasOtherBoxesOrCodes: false }],
  });
  const draft = createDraft(2025);
  draft.lines.push(...estimate(sample('340722.85')).result.lines);
  const check = checkMinimumTax(draft, files.federal, false);
  expect(check.part1).toMatchObject({ 1: 17136143, 98: 121286, 103: 3237451 });
  expect(check.part2).toMatchObject({ 1: 3480022, 2: 242571 });
  expect(check.part3[15]).toBe(3237451);
  expect(check.part5[11]).toBe(0);
  expectMinimumTax(run(sample('340722.86')), 1);
});

const input = (name: string) => ({ kind: 'input', name });
const rate = (id: string) => ({ kind: 'rate', id, jurisdiction: 'federal', year: 2025 });
const row = (line: string) => ({ kind: 'line', ref: { form: 'T1032', line } });
const d1 = { kind: 'line', ref: { form: '5000-D1', part: 'Line 31400 worksheet', line: '8' } };
const conditions = input('pensionSplit.meetsConditions');
const chosen = [input('pensionSplit.splitAmount'), input('pensionSplit.role'), conditions];
const period = [input('pensionSplit.monthsTogether'), rate('pensionSplitYearMonths')];
const max = rate('pensionIncomeMaximum');
const elected = 'Enter the amount that you and your spouse or common-law partner decide to jointly elect to be your split-pension amount for the year. The split-pension amount cannot be more than the amount from line 21.';
const adjusted = 'Enter the amount from line 18, if it applies. Otherwise, enter the amount from line 17.';
const credit = 'Pension income amount (use Federal Worksheet) (maximum $2,000)';
const share = 'Amount from line 35 × Amount from line 22 / Amount from line 17';
const deducted = 'Total income tax deducted (amounts from all Canadian slips)';
const own = (role: string) => `Total tax deducted from all of the ${role} spouse's or common-law partner's slips. Enter the amount that you would have entered on line 43700 of your return if you did not choose to split your eligible pension income. If you were a resident of Quebec on December 31, 2025, do not include any of your Quebec provincial income tax deducted.`;
const money = (line: string, label: string, amount: number, working: string, basis: object[], form = 'T1032') =>
  ({ ref: { form, line }, label, value: { kind: 'money', amount }, working, basis });
const ledger = ({ result }: ReturnType<typeof estimate>) => result.lines.filter(({ ref }) =>
  ref.form === 'T1032' || (ref.form === 'T1' && ['11600', '21000', '31400', '43700'].includes(ref.line)));

test('under 65 transferring a life annuity, every applicable printed row, working and source', () => {
  // $4,000 of $6,000 eligible. 6/12 × 4,000 × 50% = 1,000. Row 35 is
  // 300 × 4,000/6,000 = 200. Row 36 uses 4,000, not the prorated 2,000.
  // The second slip has no eligible income. Refund 300 + 20 - 50 = 270.
  const answer = estimate({ pensionSplit: give('1000.00', 6), t4aSlips: [
    pension('4000.00', { box018: '1500.00', box018Plan: 'yes', box024: '500.00', box022: '300.00' }),
    pension(zero, { box024: '100.00', box022: '20.00' }),
  ] });
  expect(answer.outcome).toEqual({ kind: 'refund', amount: 27000 });
  expect(ledger(answer)).toEqual([
    money('1', "Enter the amount of eligible pension income that was calculated on line 8 of the transferring spouse's or common-law partner's Federal Worksheet for line 31400.",
      400000, 'Federal Worksheet for line 31400, line 8', [d1]),
    money('2', "Enter the amount from box 128 of the transferring spouse's or common-law partner's T4A slip.",
      0, 'No veterans benefits in T4A box 128', [conditions, input('t4aSlips')]),
    money('3', 'Line 1 minus line 2', 400000, '$4,000.00 minus $0.00', [row('1'), row('2')]),
    money('8', 'Enter whichever is less: line 4 or line 7.', 0, 'No retirement compensation arrangement payments. Skip lines 4 to 7',
      [conditions, input('questions.pensionIncome')]),
    money('16', 'Enter whichever is less: line 9 or line 15.', 0, 'No veterans benefits. Skip lines 9 to 15', [row('2')]),
    money('17', 'Add lines 3, 8, and 16.', 400000, '$4,000.00 + $0.00 + $0.00. Any other line in this total is blank',
      [row('3'), row('8'), row('16')]),
    money('18', 'Number of months married or living common-law / Number of months in the tax year × Amount from line 17',
      200000, '6 / 12 × $4,000.00', [...period, row('17')]),
    money('19', adjusted, 200000, 'Line 18', [row('18')]),
    { ref: { form: 'T1032', line: '20' }, label: 'Maximum rate', value: { kind: 'count', count: 50 },
      working: 'Printed rate of 50%', basis: [rate('pensionSplitMaximumRate')] },
    money('21', 'Maximum split-pension amount', 100000, '$2,000.00 × 50%', [row('19'), row('20')]),
    money('22', elected, 100000, 'Joint election up to $1,000.00', [...chosen, row('21')]),
    money('21000', 'Deduction for elected split-pension amount (complete Form T1032)', 100000, 'Form T1032, line 22', [row('22')], 'T1'),
    money('23', 'Amount from line 1', 400000, 'Line 1', [row('1')]),
    money('30', 'Line 24 minus line 29', 100000, 'Line 8 is zero, so copy line 22 and skip lines 24 to 29', [row('8'), row('22')]),
    money('31', 'Line 23 minus line 30', 300000, '$4,000.00 minus $1,000.00', [row('23'), row('30')]),
    money('31400', credit, 200000, 'Lesser of Form T1032 line 31 ($3,000.00) and $2,000.00', [row('31'), max], 'T1'),
    money('35', "Enter the total tax deducted from the transferring spouse's or common-law partner's pension income entered on line 17.",
      20000, 'Round once per slip, then add. $300.00 × $4,000.00 / $6,000.00 = $200.00',
      [row('17'), ...['022', '016', '018', '024', '018Plan'].map(box => input('t4aSlips[0].box' + box))]),
    money('36', share, 5000, '$200.00 × $1,000.00 / $4,000.00', [row('35'), row('22'), row('17')]),
    money('37', own('transferring'), 32000, 'Sum of slips: $300.00 + $20.00', [input('t4aSlips[0].box022'), input('t4aSlips[1].box022')]),
    money('38', 'Amount from line 36', 5000, 'Line 36', [row('36')]),
    money('39', 'Line 37 minus line 38', 27000, '$320.00 minus $50.00', [row('37'), row('38')]),
    money('43700', deducted, 27000, 'Form T1032, line 39', [row('39')], 'T1'),
  ]);
});

test('receiving, every applicable printed row including a reduced line 33 and own withholding', () => {
  // $500 own + $750 qualifying part of a $1,000 split. All $1,000 is income.
  // With no tax payable the refund is $50 + $125.
  const answer = estimate({ pensionSplit: receive('1000.00', '125.00', '750.00'),
    t4aSlips: [pension('500.00', { box022: '50.00' })] });
  expect(answer.outcome).toEqual({ kind: 'refund', amount: 17500 });
  expect(answer.amount('23600')).toBe(150000);
  expect(ledger(answer)).toEqual([
    money('22', elected, 100000, 'From your completed joint Form T1032', chosen),
    money('11600', 'Elected split-pension amount (complete Form T1032)', 100000, 'Form T1032, line 22', [row('22')], 'T1'),
    money('32', "If there is an amount on line 11500 or line 12900 of the receiving spouse's or common-law partner's return, enter the amount from line 8 of their Federal Worksheet for line 31400. Otherwise, enter \"0\".",
      50000, 'Federal Worksheet for line 31400, line 8', [d1]),
    money('33', 'If all of the following conditions apply, calculate line 33 according to the instructions in note 1: • the amount on line 32 is less than $2,000 • the receiving spouse or common-law partner was under age 65 on December 31, 2025 • the transferring spouse or common-law partner was age 65 or older and received any of the following amounts in the year: a) registered retirement income fund (RRIF), registered retirement savings plan (RRSP), or other annuity payments b) payments (other than life annuity payments) from a money purchase provision of a registered pension plan (RPP) or a specified pension plan (SPP) c) payments out of a pooled registered pension plan (PRPP) d) payments out of an advanced life deferred annuity e) eligible veterans benefits Otherwise, enter the amount from line 30',
      75000, 'From your completed joint Form T1032, including note 1 if it applies',
      [input('pensionSplit.pensionAmountFromSplit'), row('32'), row('22'), input('birthYear'), rate('seniorLatestBirthDate'), max, rate('pensionSplitNoteThreshold'), rate('pensionSplitMaximumRate')]),
    money('34', 'Line 32 plus line 33', 125000, '$500.00 + $750.00', [row('32'), row('33')]),
    money('31400', credit, 125000, 'Lesser of Form T1032 line 34 ($1,250.00) and $2,000.00', [row('34'), max], 'T1'),
    money('36', share, 12500, 'From your completed joint Form T1032', [input('pensionSplit.taxDeducted'), row('22')]),
    money('40', own('receiving'), 5000, 'Sum of slips: $50.00', [input('t4aSlips[0].box022')]),
    money('41', 'Amount from line 36', 12500, 'Line 36', [row('36')]),
    money('42', 'Line 40 plus line 41', 17500, '$50.00 + $125.00', [row('40'), row('41')]),
    money('43700', deducted, 17500, 'Form T1032, line 42', [row('42')], 'T1'),
  ]);
});

test('OAS boxes 22 and 23 stay with their owner on T1032 page 4', () => {
  // Only the $400 withheld from the $4,000 pension can split. One quarter moves.
  const oas = { birthYear: 1957, t4aOas: { box18: '8000.00', box20: null, box21: null, box22: '250.00', box23: '40.01' } };
  const giving = estimate({ ...oas, t4aSlips: [pension('4000.00', { box022: '400.00' })], pensionSplit: give('1000.00') });
  expect(['35', '36', '37', '39'].map(line => giving.amount(line, 'T1032'))).toEqual([40000, 10000, 69001, 59001]);
  expect(giving.amount('43700')).toBe(59001);
  const sources = [input('t4aOas.box22'), input('t4aOas.box23')];
  expect(ledger(giving)).toContainEqual(money('37', own('transferring'), 69001,
    'Sum of slips: $250.00 + $40.01 + $400.00', [...sources, input('t4aSlips[0].box022')]));
  const receiving = estimate({ ...oas, pensionSplit: receive('1000.00', '100.00') });
  expect(ledger(receiving)).toContainEqual(money('40', own('receiving'), 29001,
    'Sum of slips: $250.00 + $40.01', sources));
  expect(receiving.amount('43700')).toBe(39001);
});

test('full year, both roles without withholding boxes', () => {
  // 12 months uses line 17 directly. Neither filer paid tax at source.
  const entries = { t4aSlips: [pension('2500.00')] };
  const noTax = ['t4aOas', 't4aP', 't4rifSlips', 't4Slips', 't4aSlips', 't4rspSlips', 't4eSlips'].map(input);
  const giving = ledger(estimate({ ...entries, pensionSplit: give('500.00') }));
  expect(giving.find(item => item.ref.line === '18')).toBeUndefined();
  expect(giving).toContainEqual(money('19', adjusted, 250000, 'Line 17 for the full year', [row('17'), ...period]));
  expect(giving).toContainEqual(money('37', own('transferring'), 0, 'No tax deducted on your slips', noTax));
  expect(ledger(estimate({ pensionSplit: receive('500.00') }))).toContainEqual(
    money('40', own('receiving'), 0, 'No tax deducted on your slips', noTax));
});

test('round each mixed slip once, then round the joint tax fraction once', () => {
  // Two cents of tax, each on $1 eligible + $1 ineligible. Two half cents make
  // two rounded cents. Row 36 is 2 cents × $0.50 / $2 = half a cent, rounded up.
  const slip = pension('1.00', { box018: '1.00', box018Plan: 'no', box022: '0.01' });
  const { amount } = estimate({ t4aSlips: [slip, slip], pensionSplit: give('0.50') });
  expect(['35', '36', '37', '39'].map(line => amount(line, 'T1032'))).toEqual([2, 1, 2, 1]);
});

test('senior’s RRIF, RRSP annuity, two types of lump sum, and unrelated tax', () => {
  // Line 1 = 600 specified plan + 400 annuity + 500 RRIF + 500 RRSP.
  // Line 35 = 60 + 100 × 400/1,000 + 25 + 50. The $20 on a withdrawal stays
  // entirely with the transferor. Line 36 = 175 × 500/2,000 = 43.75.
  const answer = estimate({ birthYear: 1960, pensionSplit: give('500.00'),
    t4aSlips: [pension(zero, { box018: '600.00', box018Plan: 'yes', box022: '60.00' }),
      pension(zero, { box018: '600.00', box018Plan: 'no', box024: '400.00', box022: '100.00' })],
    t4rifSlips: [{ box16: '500.00', box22: null, box28: '25.00' }],
    t4rspSlips: [rrsp({ box16: '500.00', box30: '50.00' }), rrsp({ box22: '100.00', box30: '20.00' })] });
  expect(['1', '31', '35', '36', '37', '39'].map(line => answer.amount(line, 'T1032')))
    .toEqual([200000, 150000, 17500, 4375, 25500, 21125]);
  expect(ledger(answer)).toContainEqual(money('35',
    "Enter the total tax deducted from the transferring spouse's or common-law partner's pension income entered on line 17.",
    17500, 'Round once per slip, then add. $60.00 × $600.00 / $600.00 = $60.00. $100.00 × $400.00 / $1,000.00 = $40.00. $25.00 × $500.00 / $500.00 = $25.00. $50.00 × $500.00 / $500.00 = $50.00',
    [row('17'), ...['t4aSlips[0].box022', 't4aSlips[0].box018', 't4aSlips[0].box018Plan', 't4aSlips[1].box022',
      't4aSlips[1].box018', 't4aSlips[1].box024', 't4aSlips[1].box018Plan', 't4rifSlips[0].box28',
      't4rifSlips[0].box16', 't4rspSlips[0].box30', 't4rspSlips[0].box16'].map(input)]));
});

// T1 p. 4 and 5000-D1 p. 2. $9,000 OAS with $85,454 less $1,000, or $83,454
// plus $1,000. Only amounts above $93,454 reach line 17. 15% of 1 cent rounds
// to zero, 15% of 4 cents to 1 cent. Deduct the repayment again on 23600.
test.each([
  ['85453.99', '83453.99', 9345399, 0],
  ['85454.00', '83454.00', 9345400, 0],
  ['85454.01', '83454.01', 9345401, 0],
  ['85454.04', '83454.04', 9345404, 1],
] as const)('OAS threshold from both directions, before adjustments %i / %i', (before, other, net, repayment) => {
  for (const [income, election] of [[before, give('1000.00')], [other, receive('1000.00')]] as const) {
    const { amount, result } = estimate({ birthYear: 1960, t4aSlips: [pension(income)], pensionSplit: election,
      t4aOas: { box18: '9000.00', box20: null, box21: null, box22: null } });
    expect([amount('23400'), amount('23500'), amount('23600')]).toEqual([net, repayment, net - repayment]);
    const rows = result.lines.filter(line => line.ref.part === 'Line 23500 worksheet');
    if (net > 9345400) expect(moneyAt(result, { form: '5000-D1', part: 'Line 23500 worksheet', line: '17' })).toBe(net - 9345400);
    else expect(rows).toEqual([]);
    if (repayment) expect(amount('42200')).toBe(1);
  }
});

test('both age amounts move from zero to partial, medical and donation limits use the new net', () => {
  // 110,000 - 30,000 = 80,000. D1 and 5008-D give 9,028 - 15% × (80,000 - 45,522)
  // and 5,785 - 15% × (80,000 - 43,066). Both medical limits use 3%, and S9 uses 75%.
  const claims = { birthYear: 1960,
    medicalExpenses: { expenses: '5000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false },
    donations: { charities: '100.00', governments: zero, foreignUniversities: zero,
      unitedNationsAndForeignCharities: zero, ecologicalAndCultural: zero, ecologicalFeb2014To2015: zero } };
  const before = estimate({ ...claims, t4aSlips: [pension('110000.00')] });
  expect([before.amount('30100'), before.amount('58080', 'SK428')]).toEqual([0, 0]);
  for (const [income, election] of [['110000.00', give('30000.00')], ['50000.00', receive('30000.00')]] as const) {
    const { amount } = estimate({ ...claims, pensionSplit: election, t4aSlips: [pension(income)] });
    expect([amount('23600'), amount('30100'), amount('58080', 'SK428'), amount('33200'), amount('58769', 'SK428'), amount('9', 'Schedule 9')])
      .toEqual([8000000, 385630, 24490, 260000, 260000, 6000000]);
  }
});

test('both roles, $40,000 net, different balances after the tax moves', () => {
  // Federal $5,800 less 14.5% of (16,129 + 2,000) = 3,171.29. Saskatchewan $4,200
  // less 10.5% of (19,491 + 1,000) = 2,048.44. Total $5,219.73. The transferor
  // keeps $4,000 of $5,000 tax, and the receiver adds $1,000 to $4,500.
  const giving = estimate({ t4aSlips: [pension('50000.00', { box022: '5000.00' })], pensionSplit: give('10000.00') });
  const receiving = estimate({ t4aSlips: [pension('30000.00', { box022: '4500.00' })], pensionSplit: receive('10000.00', '1000.00') });
  for (const { amount } of [giving, receiving]) expect([amount('42000'), amount('42800'), amount('43500')]).toEqual([317129, 204844, 521973]);
  expect(giving.outcome).toEqual({ kind: 'balanceOwing', amount: 121973 });
  expect(receiving.outcome).toEqual({ kind: 'refund', amount: 28027 });
});

// SK428 row 33 takes the lesser of adjusted 31400 and $1,000, even below the
// federal limit. Use the same $500 election in each direction.
test.each([
  ['1499.99', '499.99', 99999, 99999],
  ['1500.00', '500.00', 100000, 100000],
  ['1500.01', '500.01', 100001, 100000],
] as const)('both roles across the Saskatchewan ceiling with %s before transferring', (before, other, federal, provincial) => {
  for (const [income, election] of [[before, give('500.00')], [other, receive('500.00')]] as const) {
    const { amount } = estimate({ t4aSlips: [pension(income)], pensionSplit: election });
    expect([amount('31400'), amount('58360', 'SK428')]).toEqual([federal, provincial]);
  }
});

test('a senior receives both split income and the partner’s unused credits after the split', () => {
  // The other senior has $15,000 interest, $500 tips and $3,000 pension less $1,500.
  // T1 row 96 is the $500 employment amount. The pension goes separately to 31400.
  const partner = (netIncome: string) => ({ netIncome, claimPartnerAmount: false, meetsConditions: false });
  const interest = (noSlip: string) => ({ noSlip, onTaxRefund: zero, creditedNotReceived: zero });
  const other = estimate({ birthYear: 1960, partner: partner('46500.00'), pensionSplit: give('1500.00'),
    t4aSlips: [pension('3000.00')], otherInterest: interest('15000.00'),
    otherEmploymentIncome: { tips: '500.00', occasionalEarnings: zero, meetsConditions: true } });
  expect(['23600', '26000', '31400', '96', '30100'].map(line => other.amount(line))).toEqual([1700000, 1700000, 150000, 50000, 902800]);
  expect(['58080', '58220', '58360', '31'].map(line => other.amount(line, 'SK428'))).toEqual([578500, 202800, 100000, 0]);

  // S2: 9,028 + 1,500 − (17,000 − 16,129 − 500). SK(S2): 5,785 + 2,028 + 1,000.
  const common = { disabilityAmount: zero, tuitionUsed: zero };
  const { amount, checklist } = estimate({ birthYear: 1960, partner: partner('17000.00'), pensionSplit: receive('1500.00'),
    otherInterest: interest('45000.00'), partnerTransfers: { taxableIncome: '17000.00',
      federal: { ...common, ageAmount: '9028.00', pensionIncomeAmount: '1500.00', basicPersonalAmount: '16129.00', line96: '500.00', tuitionTransferred: zero },
      saskatchewan: { ...common, ageAmount: '5785.00', pensionIncomeAmount: '1000.00', basicPersonalAmount: '19491.00', line31: zero, seniorSupplementary: '2028.00' } } });
  expect(['35500', '7', '9'].map(line => amount(line, 'Schedule 2'))).toEqual([150000, 1700000, 50000]);
  expect([amount('32600'), amount('58640', 'SK428')]).toEqual([1015700, 881300]);
  // Recipient's $46,500 crosses $45,522. Subtract 15% of the excess over each threshold.
  expect([amount('23600'), amount('30100'), amount('58080', 'SK428')]).toEqual([4650000, 888130, 526990]);
  expect(checklist.filter(item => ['PARTNER_TRANSFERS_OMITTED', 'PENSION_SPLIT_OMITTED'].includes(item.code))).toEqual([]);
});

test.each(['transferring', 'receiving'])('Schedule 6 uses both post-split incomes once, %s', role => {
  // $26,000 tips plus either $2,000 pension less $1,000 or $1,000 received.
  // Partner has $12,000 after the split. Family work $31,000, adjusted income
  // $39,000 − $5,000. Basic benefit = $2,813 − 15% × ($34,000 − $30,639).
  const giving = role === 'transferring';
  const { result, amount } = estimate({ pensionSplit: giving ? give('1000.00') : receive('1000.00'),
    t4aSlips: giving ? [pension('2000.00')] : [], otherEmploymentIncome: { tips: '26000.00', occasionalEarnings: zero, meetsConditions: true },
    partner: { netIncome: '12000.00', claimPartnerAmount: true, meetsConditions: true },
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true,
      partner: { isEligibleSpouse: true, workingIncome: '5000.00', hasDisabilityTaxCredit: false, advancedBasic: zero } } });
  expect(['38108', '7', '38110'].map(line => moneyAt(result, { form: 'Schedule 6', part: 'Column 2', line }))).toEqual([500000, 1200000, 1200000]);
  expect(['6', '7', '13', '14', '15'].map(line => amount(line, 'Schedule 6'))).toEqual([3100000, 2700000, 3900000, 500000, 3400000]);
  // S5 and SK428 also use the entered partner net, $16,129 and $21,440 less $12,000.
  expect([amount('45300'), amount('30300'), amount('58120', 'SK428')]).toEqual([230885, 412900, 944000]);
});
