// Invented entries. Expected amounts follow the printed 2025 forms, not return fixtures.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { feedsOf, NO_ENTRIES } from '../../engine/input/sections';
import { DEFERRED_SECURITY_OPTIONS_QUESTIONS } from '../../engine/input/sections/deferredSecurityOptions';
import { T4_OPTIONS_HELP } from '../../engine/input/sections/t4';
import { costs } from '../../engine/input/sections/movingExpenses';
import { expenseKeys } from '../../engine/input/sections/rentalIncome';
import { costKeys } from '../../engine/input/sections/selfEmployment';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions };
const z = '0.00';
const max = '90071992547409.91';
const key = 'deferredSecurityOptions';
const deferred = (openingBalance: string, benefitsNoLongerDeferred = openingBalance, meetsConditions = true) =>
  ({ deferredSecurityOptions: { openingBalance, benefitsNoLongerDeferred, meetsConditions } });
const slip = (extra = {}) => ({
  box10: 'SK', box14: '20000.00', box16: null, box16A: null, box18: null, box20: null, box22: null,
  box24: z, box26: z, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null,
  hasOtherBoxesOrCodes: false, ...extra,
});
const t4 = (...boxes: object[]) => ({ t4Slips: boxes.map(slip) });
const run = (extra = {}) => calculateReturn({ ...base, ...extra }, files);
function estimate(extra = {}) {
  const answer = run(extra);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1') => moneyAt(answer.result, { form, line });
  const row = (line: string, form: FormId = 'T1') => answer.result.lines.find(r => r.ref.form === form && r.ref.line === line);
  const note = (code: string) => answer.checklist.find(n => n.code === code);
  return { ...answer, amount, row, note };
}
function invalid(extra: object, field: string) {
  const answer = run(extra);
  expect(answer).toMatchObject({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
  expect(JSON.stringify(answer)).not.toMatch(/private|90071992547409|9876543/);
  expect(answer).not.toHaveProperty('outcome');
  return answer;
}
const input = (name: string) => ({ kind: 'input', name });
const box = (i: number, n: number) => input(`t4Slips[${i}].box${n}`);
const source = (line: string) => ({ kind: 'line', ref: { form: 'T1212', line } });
const rate = { kind: 'rate', year: 2025, jurisdiction: 'federal', id: 'deferredOptionsRate' };
const line = (form: string, id: string, amount: number, label: string, working: string, ...basis: unknown[]) =>
  ({ ref: { form, line: id }, value: { kind: 'money', amount }, label, working, basis });
const pay = 'Employment income (box 14 of all T4 slips)';
const deduction = 'Security options deductions (boxes 39, 41, 91 and 92 of all T4 slips or see Form T1212)';
const forces = 'Canadian Armed Forces personnel and police deduction (box 43 of all T4 slips)';
const filing = { code: 'FILE_T1212', field: key, cra: null,
  message: 'File Form T1212 with your return every year you have an outstanding balance, even if you sold nothing. Include it for the year you dispose of the last securities too.' };
const sale = { code: 'OPTION_SECURITIES', field: 'capitalGains', cra: null,
  message: 'If you sold or exchanged option shares or units, enter the sale separately on Schedule 3. The cost is what you paid plus the full taxable benefit for the ones you sold, even if you claimed a deduction. If you sold only some, leave out the price and benefit of those you kept. Count the benefit only once, and check whether your broker’s cost already includes it. If you own others of the same kind, check the identical property rules in Guide T4037.' };

test('T1212 lines 1–3, both T4 code sets and multiple Forces slips, through both taxes and the refund', () => {
  // T1212: 5,000 - 4,000 = 1,000. 10100 = 20,000 + 20,000 + 4,000. No payroll deductions.
  // 24400 = 600 + 400. 24900 = 100 + 200 + 300 + 400 + 4,000 × 50%. 26000 = 40,000.
  // T1: 40,000 × 14.5% - (16,129 + 1,471) × 14.5% = 3,248.
  // SK428: 40,000 × 10.5% - 19,491 × 10.5% = 4,200 - 2,046.56 = 2,153.44.
  // With 10,000 withheld the refund is 4,598.56. Without it the balance is 5,401.44.
  const first = { box38: '600.00', box39: '100.00', box41: '200.00', box43: '600.00' };
  const second = { box90: '1400.00', box91: '300.00', box92: '400.00', box43: '400.00' };
  const entry = { ...deferred('5000.00', '4000.00'), ...t4({ ...first, box22: '10000.00' }, second) };
  const a = estimate(entry);
  expect(a.result.lines.filter(r => r.ref.form === 'T1212')).toEqual([
    line('T1212', '1', 500000, "Opening balance of deferred security options benefits: (from your previous year's notice of assessment or reassessment)",
      'Balance from your 2024 assessment or reassessment', input(key + '.openingBalance'), input(key + '.meetsConditions')),
    line('T1212', '65210', 400000, 'Benefits that can no longer be deferred. Enter this amount on line 10100 of your return (1)',
      'Deferred benefits on securities disposed of in 2025', input(key + '.benefitsNoLongerDeferred'), source('1')),
    line('T1212', '65220', 100000, 'Closing balance of deferred security options benefits: line 1 minus line 2',
      '$5,000.00 minus $4,000.00', source('1'), source('65210')),
  ]);
  expect(a.row('10100')).toEqual(line('T1', '10100', 4400000, pay,
    'Sum of slips: $20,000.00 + $20,000.00 plus Form T1212 line 2: $4,000.00', box(0, 14), box(1, 14), source('65210')));
  expect(a.row('24400')).toEqual(line('T1', '24400', 100000, forces, 'Sum of slips: $600.00 + $400.00', box(0, 43), box(1, 43)));
  expect(a.row('24900')).toEqual(line('T1', '24900', 300000, deduction,
    'Sum of slips: $100.00 + $200.00 + $300.00 + $400.00 plus Form T1212 line 2: $4,000.00 times 50%',
    box(0, 39), box(0, 41), box(1, 91), box(1, 92), source('65210'), rate));
  expect(['15000', '23600', '25700', '26000', '42000', '42800', '43500', '48400'].map(id => a.amount(id)))
    .toEqual([4400000, 4400000, 400000, 4000000, 324800, 215344, 540144, 459856]);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 459856 });
  expect(estimate({ ...entry, ...t4(first, second) }).outcome).toEqual({ kind: 'balanceOwing', amount: 540144 });
  expect(a.note('FILE_T1212')).toEqual(filing);
  expect(a.note('OPTION_SECURITIES')).toEqual(sale);
  // T691: 40,000 + (100 + 300 + 2,000) + (200 + 400) + half of 1,000 = 43,500.
  const checked = checkInput({ ...base, ...entry });
  if (checked.status !== 'supported') throw new Error('Expected checked slips');
  const draft = createDraft(2025, feedsOf(checked.input));
  draft.lines.push(...a.result.lines);
  expect(checkMinimumTax(draft, files.federal).part1).toMatchObject({
    1: 4000000, 27: 4000000, 28: 40000, 29: 200000, 30: 240000, 32: 240000, 33: 4240000,
    34: 4240000, 35: 60000, 38: 60000, 44: 4300000, 61: 100000, 63: 100000, 78: 100000, 80: 50000, 81: 4300000, 82: 4350000,
  });
});

test('T1212 alone gives employment income and the employment amount, with no payroll rows', () => {
  // $40.01 × 50% = $20.005 → $20.01. Both credits cover the tax on $20.00.
  const a = estimate(deferred('40.01'));
  expect(a.row('10100')).toEqual(line('T1', '10100', 4001, pay, 'Form T1212 line 2: $40.01', source('65210')));
  expect(a.row('24900')).toEqual(line('T1', '24900', 2001, deduction,
    'Form T1212 line 2: $40.01 times 50%', source('65210'), rate));
  expect(a.amount('65220', 'T1212')).toBe(0);
  expect(a.amount('31260')).toBe(4001);
  expect(a.amount('26000')).toBe(2000);
  expect(a.outcome).toEqual({ kind: 'zero' });
  for (const line of ['24400', '30800', '31200', '22215', '44800', '45000']) expect(a.row(line)).toBeUndefined();
  expect(a.result.lines.some(r => ['S8', 'T2204'].includes(r.ref.form))).toBe(false);
  // T1 and SK428 at 30,000: 4,350 - 2,552 + 3,150 - 2,046.56 = 2,901.44.
  expect(estimate(deferred('60000.00')).outcome).toEqual({ kind: 'balanceOwing', amount: 290144 });
});

test('an outstanding balance with nothing disposed of changes only the statement and filing reminder', () => {
  for (const extra of [{}, t4({ box38: '90.00', box39: '45.00' })]) {
    const before = estimate(extra);
    const a = estimate({ ...extra, ...deferred('40.00', z) });
    expect(a.result.lines.filter(r => r.ref.form !== 'T1212')).toEqual(before.result.lines);
    expect(a.checklist.filter(n => n.code !== 'FILE_T1212')).toEqual(before.checklist);
    expect(a.note('FILE_T1212')).toEqual(filing);
    // 40 - 0 = 40.
    expect(['1', '65210', '65220'].map(id => a.amount(id, 'T1212'))).toEqual([4000, 0, 4000]);
  }
});

test('each code set uses the printed deductions without pricing the benefit a second time', () => {
  for (const [benefit, first, second] of [[38, 39, 41], [90, 91, 92]] as const) {
    // Each code is rounded on the slip. The 0.01 + 0.02 deductions need not equal half of 0.04.
    const info = { ['box' + benefit]: '0.04' };
    const a = estimate(t4({ ...info, ['box' + first]: '0.01', ['box' + second]: '0.02' }));
    expect(a.row('24900')).toEqual(line('T1', '24900', 3, deduction, 'Sum of slips: $0.01 + $0.02', box(0, first), box(0, second)));
    expect(a.row('10100')).toEqual(line('T1', '10100', 2000000, pay, 'Sum of slips: $20,000.00', box(0, 14)));
    expect(a.amount('23600')).toBe(estimate(t4({})).amount('23600'));
    expect(estimate(t4(info)).result).toEqual(estimate(t4({})).result);
    expect(estimate(t4(info)).note('OPTION_SECURITIES')).toEqual(sale);
    expect(estimate(t4(info)).note('OPTION_DEDUCTION_CHECK')).toEqual({ code: 'OPTION_DEDUCTION_CHECK', field: 't4Slips', cra: null,
      message: 'A T4 shows an option benefit without a deduction. Check boxes 39, 41, 91 and 92 with your employer. BrightTax included no deduction for that slip.' });
    expect(a.note('OPTION_DEDUCTION_CHECK')).toBeUndefined();
  }
});

test('Part 5 row 11 of T691 stops the return at one cent for either deduction and T1212', () => {
  // 340,685.48 or .49 less 170,342.74 or .75 = 170,342.74. T1 40400 = 20,081.25
  // + 26% × (170,342.74 - 114,750) = 34,535.36. 33800 = (14,538 + 1,471) × 14.5% = 2,321.31.
  // Regular tax 32,214.05. Restore the whole deduction. (340,685.48 or .49 - 177,882)
  // × 20.5% less rounded half of 2,321.31 gives 32,214.05 or 32,214.06.
  for (const code of [39, 41, 91, 92, null]) {
    const data = (pay: string, claim: string) => code ? t4({ box14: pay, [code < 90 ? 'box38' : 'box90']: pay, ['box' + code]: claim }) : deferred(pay);
    expect(estimate(data('340685.48', '170342.74')).amount('41700')).toBe(3221405);
    expect(run(data('340685.49', '170342.75'))).toEqual({ status: 'unsupported', reasons: [{
      code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
      message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
    }] });
  }
});

test('T2209 note 3 takes off both deductions when allocating federal tax', () => {
  // 42,000 + 1,000 of interest less 2,000 and 1,000 gives 40,000 for note 3.
  // T1 42900 = 40,000 × 14.5% - 2,552 = 3,248. 1,000 / 40,000 × 3,248 = 81.20, below the tax paid.
  const a = estimate({ ...t4({ box14: '42000.00', box43: '2000.00', box90: '2000.00', box92: '1000.00' }),
    foreignIncomeConditions: true, foreignTaxConditions: true,
    foreignIncome: [{ country: 'USA', interest: '1000.00', dividends: z, taxPaid: '150.00' }] });
  expect(a.amount('40500')).toBe(8120);
  expect(a.row('2', 'T2209')?.working).toBe('$1,000.00 divided by ($43,000.00 minus $2,000.00 minus $1,000.00) times $3,248.00');
});

test('Schedule 3 reports only the gain over cost including the employment benefit', () => {
  // Purchase 50 + benefit 100 = ACB 150. Proceeds 170 leave 20 and taxable gain 10.
  const a = estimate({ ...deferred('100.00'), capitalGains: { meetsConditions: true,
    dispositions: [{ type: 'shares', proceeds: '170.00', adjustedCostBase: '150.00', outlaysAndExpenses: z }] } });
  expect(['10100', '12700', '23600', '24900', '26000'].map(id => a.amount(id))).toEqual([10000, 1000, 11000, 5000, 6000]);
  expect(a.note('OPTION_SECURITIES')).toEqual(sale);
});

test('only the benefit for the shares sold enters their Schedule 3 cost', () => {
  // T4037: 1,000 shares at 10 with a 20 benefit each. Selling 400 for 30 gives 12,000 proceeds
  // and 4,000 + 8,000 cost. Only the other 15,000 gain is halved. 26000 = 100,000 + 7,500 - 10,000.
  const a = estimate({ ...t4({ box14: '100000.00', box38: '20000.00', box39: '10000.00' }),
    capitalGains: { meetsConditions: true, dispositions: [
      { type: 'shares', proceeds: '12000.00', adjustedCostBase: '12000.00', outlaysAndExpenses: z },
      { type: 'shares', proceeds: '16000.00', adjustedCostBase: '1000.00', outlaysAndExpenses: z },
    ] } });
  expect(['10100', '12700', '24900', '26000'].map(id => a.amount(id))).toEqual([10000000, 750000, 1000000, 9750000]);
  expect(a.note('OPTION_SECURITIES')).toEqual(sale);
});

test('Schedule 6, T778, T929 and 45200 include the benefit without a T4', () => {
  // Schedule 6 line 1 and T929 row 4 start with 6,000. T929 row 5 excludes 21500
  // and both Step 4 deductions. D1 p9: 6,000 clears 4,390 and 25% × 1,000 = 250.
  const disabilitySupports = { paid: '1000.00', reimbursed: z, schoolWeeks: 1, meetsConditions: true, otherEarnedIncome: false };
  const canadaWorkersBenefit = { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true,
    advancedBasic: z, advancedDisability: z };
  const a = estimate({ ...deferred('6000.00'), disabilitySupports, canadaWorkersBenefit });
  expect(a.amount('1', 'Schedule 6')).toBe(600000);
  expect(a.amount('4', 'T929')).toBe(600000);
  expect(a.amount('5', 'T929')).toBe(600000);
  expect(a.amount('45200')).toBe(25000);
  // The same test is met even if the extra $1,000 of T4 pay is all wage-loss income.
  const b = estimate({ ...deferred('6000.00'), disabilitySupports, ...t4({ box14: '1000.00', box43: '500.00' }) });
  expect(b.amount('5', 'T929')).toBe(700000);
  expect(b.amount('45200')).toBe(25000);
  // T778 page 2 includes option benefits. 6,000 × 2/3 = 4,000, below both costs and the annual maximum.
  const c = estimate({ ...deferred('6000.00'), dependentChildren: [{ netIncome: z, claim: 'none' }],
    childCare: { childrenBorn2019OrLater: 1, childrenBorn2009To2018: 0, expenses: '5000.00', otherPerson: null, meetsConditions: true } });
  expect(c.amount('6', 'T778')).toBe(400000);
  expect(c.amount('21400')).toBe(400000);
});

test('T1212 leaves payroll and Schedule 7 unchanged and cannot create new-workplace T4 pay', () => {
  const other = { ...t4({ box24: null, box26: null }), rrsp: { unusedContributions: z,
    contributionsMar4ToDec31of2025: '2000.00', contributionsJan1ToMar2of2026: z,
    deductionLimit: '500.00', amountToDeduct: null } };
  // Box 14 fallback remains 20,000. Schedule 7 uses the assessed 500 limit, not 2025 pay.
  const before = estimate(other);
  const a = estimate({ ...other, ...deferred('1000.00') });
  for (const form of ['S8', 'T2204', 'S7']) {
    const rows = (value: typeof a) => value.result.lines.filter(r => r.ref.form === form);
    expect(rows(a).length).toBeGreaterThan(0);
    expect(rows(a)).toEqual(rows(before));
  }
  expect(a.amount('20800')).toBe(50000);
  // T1-M p6 uses pay from slips. The extra $1,000 cannot cover even one more cent.
  const movingExpenses = { ...Object.fromEntries(costs.map(cost => [cost, z])), oldHomeToNewWorkKm: '60', newHomeToNewWorkKm: '10',
    travel: '100.00', newWorkIncome: '20000.01', newWorkDeductions: z, reimbursementNotInIncome: z,
    soldOldHomeBecauseOfMove: false, meetsConditions: true };
  invalid({ ...other, ...deferred('1000.00'), movingExpenses }, 'movingExpenses.newWorkIncome');
  invalid({ ...deferred('30000.00'), movingExpenses }, 'movingExpenses.newWorkIncome');
});

test('no claim, blank boxes and zeros leave every line, source and reminder unchanged', () => {
  for (const value of [null, z]) {
    const boxes = Object.fromEntries([38, 39, 41, 43, 90, 91, 92].map(id => ['box' + id, value]));
    expect(run({ ...t4(boxes), ...deferred(z, z, false) })).toEqual(run(t4({})));
  }
  expect(run(deferred(z, z, true))).toEqual(run());
});

test('the combined slip limits include equality, not a cross-employer offset or a fixed half', () => {
  // 0.01 + 0.02 covers three cents total. Another slip cannot cover the next cent.
  const both = { box38: '0.01', box90: '0.02', box39: '0.01', box92: '0.02', box43: '20000.00' };
  expect(estimate(t4(both)).amount('24900')).toBe(3);
  invalid(t4({ ...both, box92: '0.03' }, { box38: '100.00' }), 't4Slips[0].box39');
  invalid(t4({ box43: '20000.01' }, {}), 't4Slips[0].box43');
  for (const id of [39, 41, 91, 92]) {
    const field = 't4Slips[0].box' + id;
    expect(invalid(t4({ ['box' + id]: '9876543.21', box38: null, box90: null }), field)).toEqual({
      status: 'invalid', problems: [{ field, message: 'Check boxes 38 and 90, including any overflow slip. Together they must cover the deductions in boxes 39, 41, 91 and 92. Put codes from an overflow slip on the main T4. Ask your employer if a benefit is missing.' }],
    });
  }
});

test('required fields, wrong types, privacy and row 2 over the opening balance', () => {
  invalid({ [key]: undefined }, key);
  invalid({ [key]: { ...deferred('1.00')[key], 'private-name': true } }, key);
  invalid(deferred('1.00', '1.01'), key + '.benefitsNoLongerDeferred');
  invalid(deferred(z, '0.01', false), key + '.benefitsNoLongerDeferred');
  for (const name of ['openingBalance', 'benefitsNoLongerDeferred', 'meetsConditions']) {
    const entry = { ...deferred('1.00')[key] };
    Reflect.deleteProperty(entry, name);
    invalid({ [key]: entry }, key + '.' + name);
    for (const value of [null, 'private', 9876543, '-1.00', '90071992547409.92']) {
      invalid({ [key]: { ...entry, [name]: value } }, key + '.' + name);
    }
  }
  for (const id of [38, 39, 41, 43, 90, 91, 92]) for (const value of ['private', 9876543, '-1.00', '90071992547409.92']) {
    invalid(t4({ ['box' + id]: value }), 't4Slips[0].box' + id);
  }
});

test('unconfirmed, overlapping or out-of-scope amounts give a reason and no number', () => {
  const unsupported = { status: 'unsupported', reasons: [{
    code: 'DEFERRED_OPTIONS_CONDITIONS', cra: 'Form T1212', field: key + '.meetsConditions',
    message: 'Check the option dates, securities and benefits due with the CRA. BrightTax cannot include the same benefit on both a T4 and Form T1212.',
  }] };
  expect(run(deferred('9876543.21', z, false))).toEqual(unsupported);
  const slips = t4({ box38: '20.00', box39: '10.00' });
  expect(run({ ...slips, ...deferred('20.00', '20.00', false) })).toEqual(unsupported);
  // Equal but distinct benefits are possible and give 10 + 10 = 20.
  expect(estimate({ ...slips, ...deferred('20.00') }).amount('24900')).toBe(2000);
  expect(run({ questions: { ...questions, securityOptions: true } })).toEqual({ status: 'unsupported', reasons: [{
    code: 'SECURITY_OPTIONS', field: 'questions.securityOptions', cra: 'T1 line 24900; Form T1212',
    message: 'BrightTax cannot cover these gifts or missing option amounts. Check missing benefits or deductions with your employer or the CRA. For gifts, see Guide P113 and Form T1170.',
  }] });
});

const expenses = (keys: readonly string[], insurance: string) => ({ ...Object.fromEntries(keys.map(k => [k, z])), insurance });
const rental = (loss: string) => ({ rentalIncome: { grossRents: z, otherIncome: z, personalPortion: z,
  expenses: expenses(expenseKeys, loss), meetsConditions: true } });
const business = (loss: string) => ({ selfEmployment: { kind: 'business', sales: z, otherIncome: z,
  expenses: expenses(costKeys, loss), goodsSold: null, homeOffice: null, meetsConditions: true } });
const claim = (claimed: string) => ({ claimed, available: claimed, meetsConditions: true });
const gain = (box18: string) => ({ t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });

test.each([['RENTAL_LOSS_CARRY', rental], ['BUSINESS_LOSS_CARRY', business]] as const)(
  'T1A Part 2 B includes both deductions before checking %s', (code, activity) => {
    // 100 pay less 20 Forces less 10 options leaves room for a loss of 70, not 70.01.
    const slips = t4({ box14: '100.00', box43: '20.00', box38: '20.00', box39: '10.00' });
    expect(estimate({ ...slips, ...activity('70.00') }).amount('26000')).toBe(0);
    expect(run({ ...slips, ...activity('70.01') })).toMatchObject({ status: 'unsupported', reasons: [{ code }] });
    // With another 10 of taxable gains, limit the carry-in claim to 9.99.
    const changes = { ...slips, ...activity('70.01'), ...gain('20.00') };
    expect(estimate({ ...changes, netCapitalLosses: claim('9.99') }).amount('26000')).toBe(0);
    expect(run({ ...changes, netCapitalLosses: claim('10.00') })).toEqual({ status: 'unsupported', reasons: [{
      code, field: 'netCapitalLosses.claimed', cra: 'Form T1A Part 2',
      message: 'This claim combined with a rental or business loss may create a non-capital loss to carry over. Check Form T1A. You can claim less on line 25300 so lines 24400, 24900, 25000 and 25300 together do not exceed line 23600.',
    }] });
  });

test.each([
  ['24400', { box43: '20.00' }],
  ['24900', { box38: '40.00', box39: '20.00' }],
] as const)('farm income with line %s keeps the T2042 and T1A checks separate', (id, boxes) => {
  const slips = t4({ box14: '100.00', ...boxes });
  const farming = { agriPrograms: false, method: 'cash', income: { 9371: '50.00' },
    expenses: {}, inventory: null, homeOffice: null, meetsConditions: true };
  // T2042 amount 4C: 50 wheat - 50.01 rent + 0 inventory leaves a farm loss before T1A.
  const loss = run({ ...slips, farming: { ...farming, expenses: { 9811: '50.01' },
    inventory: { purchasedValue: z, fairMarketValue: z, optional: z } } });
  expect(loss).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_LOSS' }] });
  expect(loss).not.toHaveProperty('result');

  // T1A Part 2: 100 pay + 50 farm profit - 20 deduction covers a rental loss of 130 exactly.
  const a = estimate({ ...slips, farming, ...rental('130.00') });
  expect(['14100', '23600', id, '26000'].map(line => a.amount(line))).toEqual([5000, 2000, 2000, 0]);
  const over = run({ ...slips, farming, ...rental('130.01') });
  expect(over).toMatchObject({ status: 'unsupported', reasons: [{ code: 'RENTAL_LOSS_CARRY', cra: expect.stringContaining('Form T1A Part 2') }] });
  expect(over).not.toHaveProperty('result');
});

test('T2222 limits residency before either employment deduction and adds travel separately', () => {
  // T2222 pages 7–8: 200 × 11 - 100 board = 2,100. Limit = 20% of 10,000 = 2,000.
  // Travel adds min(400, 450, 600). T1 26000 = 10,000 - (1,000 + 500 + 2,400) = 6,100.
  const slips = t4({ box14: '6000.00', box43: '1000.00' }, { box14: '4000.00', box31: '100.00', box38: '1000.00', box39: '500.00' });
  const trip = { zone: 'A', medical: false, amount: '400.00', expenses: '450.00', airfare: '600.00' };
  const a = estimate({ ...slips, northernResidents: { qualifies: true, daysA: 200, daysB: 0, additionalDaysA: 0, additionalDaysB: 0,
    board: { zoneA: '100.00', zoneB: z }, travelEligible: true, travellers: [{ person: 'you', method: 'standard',
      othersStandard: z, othersUsedBenefit: false, othersNonMedicalTrips: 0, trips: [trip] }] } });
  expect(['11', '12', '13', '16', '19'].map(id => a.amount(id, 'T2222'))).toEqual([210000, 200000, 200000, 40000, 240000]);
  expect(['23600', '24400', '24900', '25500', '25700', '26000'].map(id => a.amount(id)))
    .toEqual([1000000, 100000, 50000, 240000, 390000, 610000]);
});

test('a possible T1A loss without a rental or business loss stays legal', () => {
  // 100 pay less 80 dues = 20. Box 43 of 20 exactly covers net income. One more cent may carry.
  const extra = (box43: string) => t4({ box14: '100.00', box44: '80.00', box43 });
  expect(estimate(extra('20.00')).note('EMPLOYMENT_DEDUCTION_LOSS')).toBeUndefined();
  expect(estimate(extra('20.01')).note('EMPLOYMENT_DEDUCTION_LOSS')).toEqual({
    code: 'EMPLOYMENT_DEDUCTION_LOSS', field: 't4Slips', cra: null,
    message: 'Your deductions on lines 24400, 24900 and 25000 together exceed your net income. Check Part 2 of Form T1A for a possible non-capital loss to carry to another year.',
  });
});

test('oversized income, Step 4 and T691 totals give field errors before arithmetic can overflow', () => {
  // Safe whole cents stop at 2^53 - 1. A loss cannot hide overflow in an earlier sum.
  expect(estimate(deferred(max, z)).amount('65220', 'T1212')).toBe(Number.MAX_SAFE_INTEGER);
  invalid({ ...deferred('0.01'), ...t4({ box14: max }), ...rental('1.00') }, key + '.benefitsNoLongerDeferred');
  invalid({ ...deferred(max), ...gain('0.02') }, 'capitalGains');
  invalid({ ...deferred(max), rrspRepayments: { hbpRequired: '0.01', llpRequired: z, hbpDesignated: z, llpDesignated: z } }, 'rrspRepayments');
  invalid(t4({ box38: max, box39: max }, { box90: '0.01', box91: '0.01' }), 't4Slips[1].box91');
  invalid({ ...t4({ box38: max, box39: max }), ...deferred('0.01') }, key + '.benefitsNoLongerDeferred');
  invalid(t4({ box14: max, box43: max }, { box14: '0.01', box43: '0.01' }), 't4Slips[1].box14');
  invalid({ ...t4({ box43: '0.01' }), nonCapitalLosses: claim(max) }, 'nonCapitalLosses.claimed');
  invalid({ ...t4({ box38: max, box39: max }), ...gain('0.02'), netCapitalLosses: claim('0.01') }, 'netCapitalLosses.claimed');
  invalid({ ...t4({ box38: max, box39: max }), t5007Slips: [{ box10: '0.01', box11NeedsReview: false }] }, 't4Slips');
  invalid({ ...t4({ box38: max, box39: max }), northernResidents: { qualifies: true, daysA: 1, daysB: 0,
    additionalDaysA: 0, additionalDaysB: 0, travellers: [], board: null } }, 'northernResidents');
  invalid(t4({ box43: '0.01', box44: max }), 't4Slips'); // T691 row 63
  // Restoring the second half of a two-cent gain and the option deduction exceeds the limit by one cent.
  invalid({ ...deferred('90071992547409.90'), ...gain('0.02') }, key + '.benefitsNoLongerDeferred');
});

test('read each question as a filer with a slip, an old balance or both', () => {
  // RC4120 overflow slips, T1212 rows 1–2, CRA 10100 (unsold CCPC shares), 24900 and P113 (gifts).
  expect(T4_OPTIONS_HELP).toBe([
    'Enter codes from an overflow T4 once on the main slip because the extra slip leaves box 14 blank.',
    'Copy the amounts as printed. Boxes 38 and 90 are already in box 14.',
    'If unsure which slips go together, ask your employer.',
  ].join('\n'));
  expect(QUESTIONS.securityOptions.ask).toBe([
    'Did any of these apply to your employee stock options in 2025? Answer yes if unsure.',
    '- You donated shares or mutual fund units from the plan, or had a broker sell them and donate the money.',
    '- You had a benefit or deduction for 2025 that is not on a T4 or Form T1212 you entered, such as one from an employer outside Canada. A blank deduction box on a T4 does not count by itself.',
    '- Your 2024 notice of assessment or reassessment shows a deferred benefit that you did not enter on Form T1212.',
    '- Leave out options you have not used. Also leave out shares you still own in a Canadian-controlled private corporation, if you and your employer are unrelated and deal at arm’s length. You report that benefit for the year you sell.',
  ].join('\n'));
  expect(DEFERRED_SECURITY_OPTIONS_QUESTIONS).toEqual({
    openingBalance: [
      'What balance of deferred security option benefits did the CRA show on your 2024 assessment or reassessment?',
      '- Use Form T1212 only for benefits you previously deferred. Leave this section blank if you have none.',
      '- If unsure, check your notice or ask the CRA before continuing.',
    ].join('\n'),
    benefitsNoLongerDeferred: [
      'How much of that balance relates to securities you sold or otherwise disposed of in 2025?',
      '- Enter the deferred benefit, not the sale price or gain. Enter 0.00 if none.',
      '- If unsure, check your records or ask the CRA before continuing.',
    ].join('\n'),
    meetsConditions: [
      'Is all of this true for your deferred benefits? Answer no if unsure.',
      '- You exercised the options after February 27, 2000 and no later than 4 pm Eastern time on March 4, 2010.',
      '- You acquired common shares of a class listed on a designated stock exchange in Canada or abroad, or units of a mutual fund trust.',
      '- If any benefit came due in 2025, it was because you disposed of the securities. You included all such benefits.',
      '- None of the benefits you entered as due in 2025 are also on a T4 you entered.',
      '- Answer no for a final return after death or if you became a non-resident. Both events bring deferred benefits into income.',
    ].join('\n'),
  });
});
