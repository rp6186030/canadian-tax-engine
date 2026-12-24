// Invented amounts worked from the printed 2025 forms. See docs/employment-expenses-2025.md.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax, T691_T1_LINES } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };
type Fields = Record<string, unknown>;
const zero = '0.00';
const vehicle = {
  workKm: '0', totalKm: '0', fuel: zero, maintenance: zero, insurance: zero, licence: zero, other: zero, reimbursements: zero,
};
const home = {
  utilities: zero, maintenance: zero, other: zero, relatedIncome: zero, relatedDeductions: zero, employmentUsePercent: '0',
};
const empty = { legalFees: zero, lodging: zero, parking: zero, officeSupplies: zero, otherExpenses: zero,
  vehicle: null, homeOffice: null, meetsConditions: true };
const slip = (changes: Fields = {}) => ({
  box10: 'SK', box14: '50000.00', box16: null, box16A: null, box18: null, box20: null, box22: '7800.00',
  box24: zero, box26: zero, box28: { cppQpp: false, ei: false, ppip: false }, box44: null,
  box52: null, box55: null, hasOtherBoxesOrCodes: false, ...changes,
});
const answers = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const run = (employmentExpenses: unknown, changes: Fields = {}) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions: answers, t4Slips: [slip()], employmentExpenses, ...changes,
}, files);
function estimate(changes: Fields, other: Fields = {}) {
  const answer = run({ ...empty, ...changes }, other);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const money = (value: string) => ({ kind: 'money', amount: dollars(value) });
const ref = (n: number, form = 'T777') => ({ form, line: String(n) });
const source = (n: number, form = 'T777') => ({ kind: 'line', ref: ref(n, form) });
const field = (name: string) => ({ kind: 'input', name: 'employmentExpenses.' + name });
function line(answer: ReturnType<typeof estimate>, n: number, form = 'T777') {
  return answer.result.lines.find(l => l.ref.form === form && l.ref.line === String(n));
}
function minimum(answer: ReturnType<typeof estimate>) {
  const draft = createDraft(2025);
  draft.lines.push(...answer.result.lines);
  return checkMinimumTax(draft, files.federal);
}

test('T777 pages 1–3, T1 row 50 and T691 rows 69–80 with every supported expense', () => {
  // Vehicle (21+22+23+24+28)/3 = 39.33, less .30 = 39.03. Row 15 = 1+39.03+5+6+7+8.
  // T777 example 14,400 x 2.9% = 417.60. Cap = 500 - 66.03 - (75+25) = 333.97.
  // Carry 83.63. Deduct 66.03 + 333.97 = 400. T691 excludes $1 of fees.
  // Only the $25 dues enter row 51, so row 78 = 25 + 399 = 424.
  const result = estimate({
    legalFees: '1.00', lodging: '5.00', parking: '6.00', officeSupplies: '7.00', otherExpenses: '8.00',
    vehicle: { workKm: '1', totalKm: '3', fuel: '21.00', maintenance: '22.00', insurance: '23.00',
      licence: '24.00', other: '28.00', reimbursements: '0.30' },
    homeOffice: { utilities: '2300.00', maintenance: '100.00', other: '12000.00',
      employmentUsePercent: '2.9', relatedIncome: '500.00', relatedDeductions: '100.00' },
  }, { t4Slips: [slip({ box20: '75.00', box44: '25.00' })] });
  const row = (n: number, label: string, value: string, working: string, ...basis: unknown[]) =>
    ({ ref: ref(n), label, value: money(value), working, basis });
  const cost = (n: number, label: string, name: string, value = n + '.00') =>
    row(n, label, value, 'Amount entered', field(name));
  const sum = (n: number, label: string, value: string, working: string, ...parts: number[]) =>
    row(n, label, value, working + '. Any other line in this total is blank', ...parts.map(p => source(p)));
  expect(result.result.lines.filter(l => l.ref.form === 'T777' || l.ref.line === '22900')).toEqual([
    cost(1, 'Accounting and legal fees', 'legalFees'),
    { ref: ref(18), label: 'Enter the number of kilometres you drove in the tax year to earn employment income.',
      value: { kind: 'count', count: 1 }, working: 'Work kilometres', basis: [field('vehicle.workKm')] },
    { ref: ref(19), label: 'Enter the total number of kilometres you drove in the tax year.',
      value: { kind: 'count', count: 3 }, working: 'Total kilometres', basis: [field('vehicle.totalKm')] },
    cost(21, 'Fuel (such as gasoline, propane, and oil) and electricity', 'vehicle.fuel'),
    cost(22, 'Maintenance and repairs', 'vehicle.maintenance'),
    cost(23, 'Insurance', 'vehicle.insurance'),
    cost(24, 'Licence and registration', 'vehicle.licence'),
    cost(28, 'Other expenses (specify):', 'vehicle.other'),
    sum(29, 'Add lines 21 to 28.', '118.00', '$21.00 + $22.00 + $23.00 + $24.00 + $28.00', 21, 22, 23, 24, 28),
    row(30, 'Employment-use portion', '39.33', 'Line 20 (Line 18 divided by line 19) is 1/3. Multiply by $118.00 and round once to cents',
      source(18), source(19), source(29)),
    cost(31, 'Enter the total of all rebates, motor vehicle allowances, and reimbursements for motor vehicle expenses you received that are not included in income (do not include any repayments you used to calculate your leasing costs on line 27 of the previous page).', 'vehicle.reimbursements', '0.30'),
    row(32, 'Allowable motor vehicle expenses', '39.03', '$39.33 minus $0.30', source(30), source(31)),
    row(3, 'Allowable motor vehicle expenses (see chart for line 3 below)', '39.03', 'Line 32', source(32)),
    cost(5, 'Lodging', 'lodging'), cost(6, 'Parking', 'parking'),
    cost(7, 'Office supplies (postage, stationery, ink cartridge, etc.)', 'officeSupplies'),
    cost(8, 'Other expenses (employment use of a cell phone, long distance calls for employment purposes, etc.) (specify):', 'otherExpenses'),
    sum(15, 'Add lines 1 to 14.', '66.03', '$1.00 + $39.03 + $5.00 + $6.00 + $7.00 + $8.00', 1, 3, 5, 6, 7, 8),
    cost(42, 'Electricity, heat, water, home Internet access fees', 'homeOffice.utilities', '2300.00'),
    cost(43, 'Maintenance (cleaning supplies, light bulbs, etc.)', 'homeOffice.maintenance', '100.00'),
    cost(46, 'Other expenses (rent, etc.) (specify):', 'homeOffice.other', '12000.00'),
    sum(47, 'Add lines 42 to 46.', '14400.00', '$2,300.00 + $100.00 + $12,000.00', 42, 43, 46),
    row(48, 'Total employment-use amount (see example below)', '417.60', '$14,400.00 times 2.9%', source(47), field('homeOffice.employmentUsePercent')),
    row(50, 'Line 48 plus line 49', '417.60', 'Line 48. No amount carried forward', source(48)),
    row(51, 'Enter your employment income.', '500.00', 'Income for this job from lines 10100 and 10400', field('homeOffice.relatedIncome'), source(10100, 'T1')),
    row(52, 'Enter any amounts from line 15 of page 1 and lines 20700 and 21200 of your return that relate to your employment income.',
      '166.03', '$66.03 plus $100.00 from lines 20700 and 21200 for this job', source(15), field('homeOffice.relatedDeductions'),
      source(20700, 'T1'), source(21200, 'T1')),
    row(53, 'Line 51 minus line 52 (if negative, enter "0")', '333.97', '$500.00 minus $166.03, not below zero', source(51), source(52)),
    row(54, 'Work-space-in-the-home expenses', '333.97', 'Lesser of $417.60 and $333.97', source(50), source(53)),
    row(55, 'Work-space-in-the-home expenses available to use in future years', '83.63', '$417.60 minus $333.97, not below zero', source(50), source(53)),
    row(16, 'Work-space-in-the-home expenses (see chart for line 16 on page 3)', '333.97', 'Line 54', source(54)),
    sum(17, 'Total expenses', '400.00', '$66.03 + $333.97', 15, 16),
    { ref: ref(22900, 'T1'), label: 'Other employment expenses (see Guide T4044)', value: money('400.00'),
      working: 'Form T777 line 17', basis: [source(17)] },
  ]);
  expect(minimum(result).part1).toMatchObject({ 69: dollars('400.00'), 71: dollars('1.00'), 76: dollars('1.00'),
    77: dollars('399.00'), 78: dollars('424.00'), 80: dollars('212.00') });
});

test('no costs or blank optional groups leave the corresponding lines blank', () => {
  const none = run(null);
  expect(none.status).toBe('estimate');
  expect(run({ ...empty, meetsConditions: false })).toEqual(none);
  expect(run({ ...empty, vehicle, homeOffice: home, meetsConditions: false })).toEqual(none);
  const only = estimate({ legalFees: '0.01' });
  expect(line(only, 3)).toBeUndefined();
  expect(line(only, 16)).toBeUndefined();
  expect(line(only, 15)).toMatchObject({ working: '$0.01 + $0.00 + $0.00 + $0.00 + $0.00. Any other line in this total is blank',
    basis: [1, 5, 6, 7, 8].map(n => source(n)) });
  expect(line(only, 17)).toMatchObject({ working: 'Line 15. Any other line in this total is blank', basis: [source(15)] });
});

test.each([
  ['0', '1', '1.00', zero], ['1', '1', '1.00', '1.00'],
  ['1', '3', '10000.00', '3333.33'], ['1', '2', '0.01', '0.01'],
  ['2', '3', '0.01', '0.01'], ['1', '3', '0.01', zero],
  ['9007199254740990', '9007199254740991', '90071992547409.91', '90071992547409.90'],
] as const)('rows 20, 30 round %s/%s of %s only once', (workKm, totalKm, fuel, expected) => {
  // Row 30 uses the whole fraction. At the safe integer limit the denominator cancels the cost in cents.
  const result = estimate({ vehicle: { ...vehicle, workKm, totalKm, fuel } });
  for (const n of [30, 32, 3, 15, 17]) expect(line(result, n)?.value).toEqual(money(expected));
});

test('row 32 subtracts after allocation and stops below zero', () => {
  // $2 at half use = $1.00, then subtract row 31.
  const car = { ...vehicle, workKm: '1', totalKm: '2', insurance: '2.00' };
  for (const [reimbursements, expected] of [['0.99', '0.01'], ['1.00', zero]] as const) {
    expect(line(estimate({ vehicle: { ...car, reimbursements } }), 32)?.value).toEqual(money(expected));
  }
  expect(run({ ...empty, vehicle: { ...car, reimbursements: '1.01' } })).toEqual({
    status: 'unsupported', reasons: [{ code: 'NEGATIVE_VEHICLE_EXPENSES', field: 'employmentExpenses.vehicle.reimbursements',
      cra: 'T777 line 32', message: 'Vehicle rebates, allowances and reimbursements exceed the work share of costs. Check the amounts with the CRA.' }],
  });
});

test.each([
  ['0', zero], ['0.01', '0.01'], ['0.02', '0.01'], ['50.01', '25.01'], ['99.99', '50.00'], ['100', '50.00'], ['100.00', '50.00'],
] as const)('row 48, %s percent of $50', (employmentUsePercent, expected) => {
  // $50 times each hundredth of a percent gives half a cent, rounded up once.
  const result = estimate({ homeOffice: { ...home, utilities: '50.00', relatedIncome: '50000.00', employmentUsePercent } });
  for (const n of [48, 50, 54, 16, 17]) expect(line(result, n)?.value).toEqual(money(expected));
  expect(line(result, 55)?.value).toEqual(money(zero));
});

test.each([
  ['9.99', zero, zero, '1.00'], ['10.00', zero, zero, '1.00'], ['10.01', '0.01', '0.01', '0.99'],
  ['10.99', '0.99', '0.99', '0.01'], ['11.00', '1.00', '1.00', zero], ['11.01', '1.01', '1.00', zero],
] as const)('rows 53–55, related income %s', (relatedIncome, cap, allowed, carry) => {
  // This job has $9 supplies and $1 of $2 total dues. Row 53 = max(0, income - 10).
  // The lesser of that and 10% of $10 is used, the excess carried.
  const result = estimate({ officeSupplies: '9.00', homeOffice: { ...home, utilities: '10.00', employmentUsePercent: '10',
    relatedIncome, relatedDeductions: '1.00' } }, { t4Slips: [slip({ box44: '2.00' })] });
  expect(line(result, 53)?.value).toEqual(money(cap));
  expect(line(result, 54)?.value).toEqual(money(allowed));
  expect(line(result, 55)?.value).toEqual(money(carry));
});

function invalid(claim: unknown, path: string, changes: Fields = {}) {
  const result = run(claim, changes);
  expect(result).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'employmentExpenses' + path })] });
  expect(JSON.stringify(result)).not.toMatch(/PRIVATE|90071992547409|50000\.01/);
}

test('missing groups, wrong types, missing fields and unknown names never pass or echo input', () => {
  for (const bad of [undefined, 'PRIVATE', [], { ...empty, PRIVATE: 'PRIVATE' }]) invalid(bad, '');
  for (const [path, group] of [['', empty], ['.vehicle', vehicle], ['.homeOffice', home]] as const) {
    const wrap = (value: unknown) => path ? { ...empty, [path.slice(1)]: value } : value;
    if (path) for (const bad of [undefined, [], 'PRIVATE', { ...group, PRIVATE: 1 }]) invalid(wrap(bad), path);
    for (const key of Object.keys(group)) {
      if (['vehicle', 'homeOffice'].includes(key)) continue;
      const bad = [undefined, null, 'PRIVATE', 1, '-1.00', '1.001', '9007199254740992.00', '', '1\n'];
      for (const value of bad) invalid(wrap({ ...group, [key]: value }), path + '.' + key);
    }
  }
});

test('kilometres are whole and work cannot exceed total, even for an empty group', () => {
  for (const workKm of ['1.0', '1', '-1', '9007199254740992']) invalid({ ...empty, vehicle: { ...vehicle, workKm } }, '.vehicle.workKm');
  invalid({ ...empty, vehicle: { ...vehicle, workKm: '2', totalKm: '1' } }, '.vehicle.workKm');
  invalid({ ...empty, vehicle: { ...vehicle, fuel: '1.00' } }, '.vehicle.totalKm');
});

test('percentage syntax, line 10100 and the combined 20700 + 21200 limit', () => {
  const office = { ...home, other: '1.00' };
  for (const employmentUsePercent of ['-0.01', '100.01', '101', '0.001', '10%', '1.', '1e1', ' 2']) {
    invalid({ ...empty, homeOffice: { ...office, employmentUsePercent } }, '.homeOffice.employmentUsePercent');
  }
  invalid({ ...empty, homeOffice: { ...office, relatedIncome: '50000.01' } }, '.homeOffice.relatedIncome');
  invalid({ ...empty, homeOffice: { ...office, relatedIncome: '0.01' } }, '.homeOffice.relatedIncome', { t4Slips: [] });
  invalid({ ...empty, homeOffice: { ...office, relatedDeductions: '3.01' } }, '.homeOffice.relatedDeductions',
    { t4Slips: [slip({ box20: '1.00', box44: '2.00' })] });
});

test('one cent over safe cents on rows 15, 29, 47, 52 and T1 23300 gives a field problem', () => {
  const max = '90071992547409.91';
  invalid({ ...empty, legalFees: max, parking: '0.01' }, '');
  invalid({ ...empty, vehicle: { ...vehicle, totalKm: '1', fuel: max, other: '0.01' } }, '');
  invalid({ ...empty, homeOffice: { ...home, utilities: max, other: '0.01' } }, '');
  const dues = { t4Slips: [slip({ box44: '0.01' })] };
  invalid({ ...empty, lodging: max, homeOffice: { ...home, other: '1.00', relatedDeductions: '0.01' } },
    '.homeOffice.relatedDeductions', dues);
  expect(run({ ...empty, lodging: max }, dues)).toEqual({
    status: 'invalid', problems: [{ field: 'input', message: 'The deductions on line 23300 total more than this calculator can safely handle. Check the deduction entries.' }],
  });
});

test('unconfirmed positive claims and excluded situations stop even without a supported amount', () => {
  for (const amounts of [{ legalFees: '0.01' }, { vehicle: { ...vehicle, fuel: '0.01', totalKm: '1' } },
    { homeOffice: { ...home, other: '0.01' } }]) {
    expect(run({ ...empty, ...amounts, meetsConditions: false })).toEqual({ status: 'unsupported', reasons: [{
      code: 'EMPLOYMENT_EXPENSE_CONDITIONS', field: 'employmentExpenses.meetsConditions', cra: 'T1 line 22900, Guide T4044',
      message: 'Check the employment expense conditions with the CRA. BrightTax needs confirmation for each expense and a single applicable share for home costs.',
    }] });
  }
  for (const [key, code] of [['employmentExpenses', 'EMPLOYMENT_EXPENSES'], ['gstHstRebate', 'GST_HST_REBATE']] as const) {
    for (const claim of [null, { ...empty, parking: '1.00' }]) {
      expect(run(claim, { questions: { ...answers, [key]: true } })).toEqual({
        status: 'unsupported', reasons: [expect.objectContaining({ code, field: 'questions.' + key })],
      });
    }
  }
  for (const [box, code] of [['box42', 'COMMISSIONS'], ['box77', 'WORKERS_COMPENSATION_REPAID']] as const) {
    expect(run(null, { t4Slips: [slip({ [box]: '123.45' })] })).toEqual({
      status: 'unsupported', reasons: [expect.objectContaining({ code, field: 't4Slips[0].' + box })],
    });
  }
});

test('T1 Steps 3 to 6 and SK428 change a balance to a refund', () => {
  // 50,000 x 14.5% - (16,129 + 1,471) x 14.5% = 4,698. SK 5,250 - 19,491 x 10.5% = 3,203.44.
  // Less 7,800 withheld leaves 101.44 owing. Saving 1,000 x (14.5% + 10.5%) gives a 148.56 refund.
  expect(estimate({}).outcome).toEqual({ kind: 'balanceOwing', amount: dollars('101.44') });
  const result = estimate({ lodging: '1000.00' });
  expect(line(result, 23300, 'T1')?.value).toEqual(money('1000.00'));
  for (const n of [23400, 23600, 26000]) expect(line(result, n, 'T1')?.value).toEqual(money('49000.00'));
  expect(result.outcome).toEqual({ kind: 'refund', amount: dollars('148.56') });
});

test('Schedule 6 uses full working income and reduced net income', () => {
  // Pay 30,000, net 29,000. Basic CWB = 1,633 - (29,000 - 26,855) x 15%.
  // Tax = 1,653 + 998.44. Less CWB and 7,800 withheld = 6,459.81 refund.
  const result = estimate({ lodging: '1000.00' }, {
    t4Slips: [slip({ box14: '30000.00' })], canadaWorkersBenefit: {
      claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: zero, advancedDisability: zero,
    },
  });
  expect(line(result, 5, 'Schedule 6')?.value).toEqual(money('30000.00'));
  expect(line(result, 15, 'Schedule 6')?.value).toEqual(money('29000.00'));
  expect(line(result, 45300, 'T1')?.value).toEqual(money('1311.25'));
  expect(result.outcome).toEqual({ kind: 'refund', amount: dollars('6459.81') });
});

test.each([['609.99', '1504.00'], ['610.00', '1504.00'], ['610.01', zero]] as const)(
  '5000-D1 page 9 subtracts %s from employment income for line 45200', (lodging, expected) => {
    // 5,000 minus 610 = 4,390 minimum. 25% of (7,000 - 3% x 4,390) exceeds the 1,504 cap.
    // Add interest so the earned-income test cannot accidentally use net income. No tax or withholding.
    const result = estimate({ lodging }, { t4Slips: [slip({ box14: '5000.00', box22: null })],
      otherInterest: { creditedNotReceived: zero, onTaxRefund: zero, noSlip: '1000.00' },
      medicalExpenses: { expenses: '7000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false } });
    const supplement = line(result, 45200, 'T1');
    expect(supplement?.value).toEqual(money(expected));
    expect(supplement?.basis).toContainEqual(source(22900, 'T1'));
    expect(result.outcome).toEqual(expected === zero ? { kind: 'zero' } : { kind: 'refund', amount: dollars(expected) });
  });

test('Schedule 9 applies the charitable limit after T777', () => {
  // 75% of (50,000 - 1,000) is 36,750, less than the 37,000 gift.
  const result = estimate({ lodging: '1000.00' }, { t4Slips: [slip({ box46: '37000.00' })] });
  for (const n of [6, 9, 34000]) expect(line(result, n, 'Schedule 9')?.value).toEqual(money('36750.00'));
});

test.each([
  ['538806.07', '91645.92', '91645.91'], ['538806.13', '91645.90', '91645.90'],
  ['538806.14', '91645.89', '91645.90'], ['538806.15', '91645.89', '91645.90'],
] as const)('T691 one-cent boundary for %s, excluding only line 1', (cost, regular, minimumTax) => {
  // For pay 900,000, T = pay - cost. Regular = 58,399.85 + 33% x (T - 253,414)
  // less 14.5% x (14,538 + 1,471) = credit 2,321.31. T691 rows 80, 97 and 98 round separately.
  // Minimum = 20.5% x (T + 50% x cost - 177,882) less 1,160.66. At .14 it exceeds regular by 1 cent.
  const changes = { t4Slips: [slip({ box14: '900000.00' })] };
  expect(T691_T1_LINES['22900']).toBe('used');
  const legal = minimum(estimate({ legalFees: cost }, changes));
  expect(legal.part1).toMatchObject({ 69: dollars(cost), 71: dollars(cost), 76: dollars(cost), 77: 0, 80: 0 });
  expect(legal.part3[15]).toBe(dollars(regular));
  const result = run({ ...empty, lodging: cost }, changes);
  if (dollars(minimumTax) > dollars(regular)) {
    expect(result).toEqual({ status: 'unsupported', reasons: [{
      code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
      message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
    }] });
    return;
  }
  if (result.status !== 'estimate') throw new Error('Expected an estimate.');
  const check = minimum(result);
  expect(check.part1).toMatchObject({ 69: dollars(cost), 71: 0, 76: 0, 77: dollars(cost), 103: dollars(minimumTax) });
  expect(check.part3[15]).toBe(dollars(regular));
  expect(check.part5[11]).toBe(0);
});

test('no T4 leaves employment lines blank and no income available for the home office', () => {
  // Row 53 floors 0 - 1 to zero. All $5 of home costs at 100% carry forward.
  // Collection fees can precede payment of wages. Only that dollar reaches line 22900.
  const result = estimate({ legalFees: '1.00', homeOffice: { ...home, other: '5.00', employmentUsePercent: '100' } }, { t4Slips: [] });
  expect(line(result, 51)?.basis).toEqual([field('homeOffice.relatedIncome')]);
  expect(line(result, 52)?.basis).toEqual([source(15), field('homeOffice.relatedDeductions')]);
  expect(line(result, 54)?.value).toEqual(money(zero));
  expect(line(result, 55)?.value).toEqual(money('5.00'));
  expect(line(result, 22900, 'T1')?.value).toEqual(money('1.00'));
  expect(line(result, 23400, 'T1')?.value).toEqual(money('-1.00'));
  expect(line(result, 23600, 'T1')?.value).toEqual(money(zero));
});

test.each([['3000.00', zero], ['2000.00', '1000.00'], [zero, '3000.00']] as const)(
  'T777 row 51 includes same-job tips %s and occasional earnings %s', (tips, occasionalEarnings) => {
    // T777 p3: $8,000 + $3,000 = $11,000 available for 30% of $30,000 = $9,000.
    // Net $11,000 + $30,000 interest - $9,000 = $32,000. Federal (32,000 - 17,600) x 14.5%
    // = $2,088. SK $3,360 - $2,046.56 = $1,313.44. Nothing withheld.
    const other = {
      t4Slips: [slip({ box14: '8000.00', box22: null })],
      otherEmploymentIncome: { tips, occasionalEarnings, meetsConditions: true },
      otherInterest: { creditedNotReceived: zero, onTaxRefund: zero, noSlip: '30000.00' },
    };
    const office = { ...home, other: '30000.00', employmentUsePercent: '30', relatedIncome: '11000.00' };
    const result = estimate({ homeOffice: office }, other);
    expect(line(result, 51)).toEqual({
      ref: ref(51), label: 'Enter your employment income.', value: money('11000.00'),
      working: 'Income for this job from lines 10100 and 10400',
      basis: [field('homeOffice.relatedIncome'), source(10100, 'T1'), source(10400, 'T1')],
    });
    expect(line(result, 54)?.value).toEqual(money('9000.00'));
    expect(result.outcome).toEqual({ kind: 'balanceOwing', amount: dollars('3401.44') });
    expect(run({ ...empty, homeOffice: { ...office, relatedIncome: '11000.01' } }, other)).toEqual({
      status: 'invalid', problems: [{ field: 'employmentExpenses.homeOffice.relatedIncome',
        message: 'Income for this job cannot exceed lines 10100 and 10400 combined.' }],
    });
  });

test('T777 uses only the share entered for this job, even with line 10400 alone', () => {
  // Of $3,000 in tips, $1,000 relates to this job. Row 54 caps $1,200 at $1,000.
  const result = estimate({ homeOffice: { ...home, other: '12000.00', employmentUsePercent: '10', relatedIncome: '1000.00' } },
    { t4Slips: [], otherEmploymentIncome: { tips: '3000.00', occasionalEarnings: zero, meetsConditions: true } });
  expect(line(result, 51)?.basis).toEqual([field('homeOffice.relatedIncome'), source(10400, 'T1')]);
  expect(line(result, 54)?.value).toEqual(money('1000.00'));
  expect(line(result, 55)?.value).toEqual(money('200.00'));
});

test('the checklist shows only positive row 55 costs and explains the same-employer limit', () => {
  // $1,000 x 10% less $99.99 available leaves one cent. At $100 the carryforward is zero.
  const office = { ...home, other: '1000.00', employmentUsePercent: '10' };
  const notes = (changes: Fields) => estimate(changes).checklist.filter(item => item.code === 'HOME_OFFICE_CARRYFORWARD');
  expect(notes({ homeOffice: { ...office, relatedIncome: '99.99' } })).toEqual([{
    code: 'HOME_OFFICE_CARRYFORWARD', cra: 'T777 line 55', field: 'employmentExpenses.homeOffice',
    message: 'Keep a record of $0.01 in unused home office expenses. You can deduct them in a later year only against income from the same employer, without creating or increasing a loss.',
  }]);
  expect(notes({ homeOffice: { ...office, relatedIncome: '100.00' } })).toEqual([]);
  expect(notes({ lodging: '100.00' })).toEqual([]);
  expect(notes({})).toEqual([]);
});
