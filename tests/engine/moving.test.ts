// Expected amounts are worked from the 2025 forms, never from engine output or return fixtures.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';

type Loose = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };
const slip = (changes: Loose = {}) => ({
  box10: 'SK', box14: '50000.00', box16: null, box16A: null, box18: null, box20: null, box22: '7800.00',
  box24: '0.00', box26: '0.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null,
  box52: null, box55: null, hasOtherBoxesOrCodes: false, ...changes,
});
const entries = (movingExpenses: unknown = null, changes: Loose = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false])),
  t4Slips: [slip()], movingExpenses, ...changes,
});
function estimate(raw = entries()) {
  const answer = calculateReturn(raw, files);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
import { createHash } from 'node:crypto';
test('preserves every line in order for the no-move return at 880da66', () => {
  const lines = estimate(entries(null, { otherDues: { amount: '1000.00', meetsConditions: true } })).result.lines;
  expect(createHash('sha256').update(JSON.stringify(lines)).digest('hex')).toBe('7685f0ce51d7163564029777b9554f22326dd660d7f18ee3df73f4a51b454fe8');
});

const empty = {
  oldHomeToNewWorkKm: '0', newHomeToNewWorkKm: '0', transportationAndStorage: '0.00',
  travel: '0.00', travelAccommodation: '0.00', travelMeals: '0.00', temporaryAccommodation: '0.00',
  temporaryMeals: '0.00', leaseCancellation: '0.00', incidentalCosts: '0.00', vacantHomeCosts: '0.00',
  realEstateCommission: '0.00', sellingLegalFees: '0.00', advertising: '0.00', otherSellingCosts: '0.00',
  buyingLegalFees: '0.00', transferTaxes: '0.00', soldOldHomeBecauseOfMove: false,
  reimbursementNotInIncome: '0.00', newWorkIncome: '0.00', newWorkDeductions: '0.00', meetsConditions: false,
};
const move = (changes: Loose = {}) => ({ ...empty, oldHomeToNewWorkKm: '50.1', newHomeToNewWorkKm: '10.1',
  travel: '1000.00', newWorkIncome: '50000.00', meetsConditions: true, ...changes });
const run = (changes: Loose = {}, other: Loose = {}) => calculateReturn(entries(move(changes), other), files);
const money = (value: string) => ({ kind: 'money', amount: dollars(value) });
function value(answer: ReturnType<typeof estimate>, line: string, form = 'T1') {
  return answer.result.lines.find(l => l.ref.form === form && l.ref.line === line)?.value;
}
test('a zero claim with false answers is the same as none', () => {
  expect(estimate(entries(empty))).toEqual(estimate());
});
test('T1 page 4 and Step 6, including the printed deduction order', () => {
  // 50,000 x 14.5% - 17,600 x 14.5% = 4,698. SK 50,000 x 10.5% - 2,046.56 = 3,203.44.
  // Less 7,800 withheld gives 101.44 owing. Moving saves 1,000 x (14.5% + 10.5%) = 250.
  expect(estimate().outcome).toEqual({ kind: 'balanceOwing', amount: dollars('101.44') });
  const answer = estimate(entries(move()));
  expect(value(answer, '23300')).toEqual(money('1000.00'));
  for (const line of ['23400', '23600', '26000']) expect(value(answer, line)).toEqual(money('49000.00'));
  expect(answer.outcome).toEqual({ kind: 'refund', amount: dollars('148.56') });
  const order = answer.result.lines.filter(l => l.ref.form === 'T1').map(l => l.ref.line);
  expect(order.indexOf('21900')).toBeLessThan(order.indexOf('22215'));
});
test.each([['50', 'unsupported'], ['50.1', 'estimate'], ['50.2', 'estimate'], ['0', 'unsupported']])(
  'line 3, %s minus 10.1 must reach 40 km', (old, status) => {
    const answer = run({ oldHomeToNewWorkKm: old });
    expect(answer.status).toBe(status);
    if (status === 'unsupported') expect(answer).toEqual({ status, reasons: [expect.objectContaining({ code: 'MOVING_DISTANCE' })] });
  });

test('T1-M pages 4–6, full printed rows, workings and sources', () => {
  // Use each cost row number as dollars except vacant costs. Row 24 = 4+18+19+5025+70+43.
  // 5,179 - 25 reimbursed = 5,154. Row 28 = 50,000 - 100 pension - 50 dues - 0 CPP.
  const answer = estimate(entries(move({
    transportationAndStorage: '4.00', travel: '5.00', travelAccommodation: '6.00', travelMeals: '7.00',
    temporaryAccommodation: '9.00', temporaryMeals: '10.00', leaseCancellation: '12.00', incidentalCosts: '13.00',
    vacantHomeCosts: '5000.01', realEstateCommission: '16.00', sellingLegalFees: '17.00', advertising: '18.00',
    otherSellingCosts: '19.00', buyingLegalFees: '21.00', transferTaxes: '22.00', soldOldHomeBecauseOfMove: true,
    reimbursementNotInIncome: '25.00', newWorkDeductions: '150.00',
  }), { t4Slips: [slip({ box20: '100.00', box44: '50.00' })] }));
  const ref = (n: number) => ({ form: 'T1-M', part: n < 4 ? 'Part 2' : 'Part 4', line: String(n) });
  const source = (n: number) => ({ kind: 'line', ref: ref(n) });
  const field = (name: string) => ({ kind: 'input', name: 'movingExpenses.' + name });
  const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
  const row = (n: number, label: string, v: string | number, working: string, ...basis: unknown[]) =>
    ({ ref: ref(n), label, value: typeof v === 'string' ? money(v) : { kind: 'count', count: v }, working, basis });
  const cost = (n: number, label: string, key: string) => row(n, label, n + '.00', 'Amount entered', field(key));
  const sum = (n: number, label: string, v: string, working: string, ...parts: number[]) =>
    row(n, label, v, working + '. Any other line in this total is blank', ...parts.map(source));
  expect(answer.result.lines.filter(l => l.ref.form === 'T1-M' || l.ref.line === '21900')).toEqual([
    row(1, 'Distance in kilometres between your old home and your new work location or educational institution', 501,
      '50.1 km in tenths of a kilometre', field('oldHomeToNewWorkKm')),
    row(2, 'Distance in kilometres between your new home and your new work location or educational institution', 101,
      '10.1 km in tenths of a kilometre', field('newHomeToNewWorkKm')),
    row(3, 'Line 1 minus line 2', 400, '50.1 km minus 10.1 km = 40.0 km in tenths of a kilometre', source(1), source(2)),
    cost(4, 'Transportation and storage costs for household items', 'transportationAndStorage'),
    cost(5, 'Travel expenses', 'travel'),
    cost(6, 'Accommodation expenses', 'travelAccommodation'),
    cost(7, 'Meal expenses', 'travelMeals'),
    sum(8, 'Add lines 5 to 7.', '18.00', '$5.00 + $6.00 + $7.00', 5, 6, 7),
    cost(9, 'Accommodation expenses', 'temporaryAccommodation'),
    cost(10, 'Meal expenses', 'temporaryMeals'),
    sum(11, 'Line 9 plus line 10', '19.00', '$9.00 + $10.00', 9, 10),
    cost(12, 'Cost of cancelling the lease for your old home', 'leaseCancellation'),
    cost(13, 'Incidental costs related to the move (specify):', 'incidentalCosts'),
    row(14, 'Costs to maintain your old home when vacant', '5000.00', '$5,000.01, maximum $5,000.00',
      field('vacantHomeCosts'), rate('movingVacantHomeMaximum')),
    sum(15, 'Add lines 12 to 14.', '5025.00', '$12.00 + $13.00 + $5,000.00', 12, 13, 14),
    cost(16, 'Real estate commission', 'realEstateCommission'),
    cost(17, 'Legal or notarial fees', 'sellingLegalFees'),
    cost(18, 'Advertising', 'advertising'),
    cost(19, 'Other selling costs (specify):', 'otherSellingCosts'),
    sum(20, 'Add lines 16 to 19.', '70.00', '$16.00 + $17.00 + $18.00 + $19.00', 16, 17, 18, 19),
    cost(21, 'Legal or notarial fees', 'buyingLegalFees'),
    cost(22, 'Taxes paid for the registration or transfer of title (do not include GST/HST)', 'transferTaxes'),
    sum(23, 'Line 21 plus line 22', '43.00', '$21.00 + $22.00', 21, 22),
    sum(24, 'Total moving expenses', '5179.00', '$4.00 + $18.00 + $19.00 + $5,025.00 + $70.00 + $43.00', 4, 8, 11, 15, 20, 23),
    cost(25, 'Enter any reimbursement or allowance that is not included in your income and that you received for moving expenses included in the amount on line 24.', 'reimbursementNotInIncome'),
    row(26, 'Net moving expenses', '5154.00', '$5,179.00 minus $25.00, not below zero', source(24), source(25)),
    row(27, 'Amount from line 26 of the previous page', '5154.00', 'Line 26', source(26)),
    row(28, 'Net eligible income', '49850.00', '$50,000.00 minus $150.00 minus $0.00 from line 22215. All employment income is from the new workplace',
      field('newWorkIncome'), field('newWorkDeductions'),
      ...['10100', '20700', '21200'].map(line => ({ kind: 'line', ref: { form: 'T1', line } })),
      { kind: 'line', ref: { form: 'S8', part: 'Part 3b', line: '48' } }, rate('cppMaxEnhancedDeduction')),
    row(29, 'Allowable moving expenses', '5154.00', 'Lesser of $5,154.00 and $49,850.00', source(27), source(28)),
    row(30, 'Your unused moving expenses available to carry forward to a future year', '0.00',
      '$5,154.00 minus $49,850.00, not below zero', source(27), source(28)),
    { ref: { form: 'T1', line: '21900' }, label: 'Moving expenses (complete Form T1-M)', value: money('5154.00'),
      working: 'Form T1-M line 29', basis: [source(29)] },
  ]);
});

test('missing, extra, blank and malformed fields never disclose entries', () => {
  const secret = 'private-marker';
  for (const raw of [undefined, false, [], secret, { ...empty, [secret]: secret },
    ...Object.keys(empty).flatMap(key => [move({ [key]: undefined }), move({ [key]: null }), move({ [key]: secret })]),
    ...['', '1.00', '1.', '-1', '1e2', ' 3', '900719925474099.2', 41].map(oldHomeToNewWorkKm => move({ oldHomeToNewWorkKm })),
    ...['-1.00', '10', '1.001', '90071992547409.92', 1].map(travel => move({ travel }))]) {
    const answer = calculateReturn({ ...entries(), movingExpenses: raw }, files);
    expect(answer.status).toBe('invalid');
    expect(JSON.stringify(answer)).not.toContain(secret);
    expect(answer).not.toHaveProperty('outcome');
  }
});
test.each([
  [{ meetsConditions: false }, 'MOVING_CONDITIONS'],
  [{ buyingLegalFees: '0.01' }, 'MOVING_PURCHASE'],
  [{ transferTaxes: '0.01' }, 'MOVING_PURCHASE'],
] as const)('unconfirmed conditions or purchase without sale %j', (change, code) => {
  expect(run(change)).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });
});
test.each([['4999.99', '4999.99'], ['5000.00', '5000.00'], ['5000.01', '5000.00'], ['90071992547409.91', '5000.00']])(
  'row 14 caps %s before totalling even if the sale is pending', (cost, allowed) => {
    expect(value(estimate(entries(move({ vacantHomeCosts: cost }))), '14', 'T1-M')).toEqual(money(allowed!));
  });
test.each([['999.99', '0.01'], ['1000.00', '0.00'], ['1000.01', '0.00']])(
  'row 26 is $1,000 less reimbursement %s floored at zero', (paid, net) => {
    const answer = estimate(entries(move({ reimbursementNotInIncome: paid })));
    expect(value(answer, '26', 'T1-M')).toEqual(money(net!));
    expect(value(answer, '21900')).toEqual(money(net!));
  });
test('row 28 cannot exceed pay or deductions, even by a cent', () => {
  for (const [key, amount] of [['newWorkIncome', '50000.01'], ['newWorkDeductions', '150.01']] as const) {
    const result = run({ [key]: amount }, { t4Slips: [slip({ box20: '100.00', box44: '50.00' })] });
    expect(result).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'movingExpenses.' + key })] });
    expect(JSON.stringify(result)).not.toContain(amount);
  }
});
test('row 28 zero carries all costs, negative is refused', () => {
  const other = { t4Slips: [slip({ box44: '1.00' })] };
  const zero = estimate(entries(move({ newWorkIncome: '1.00', newWorkDeductions: '1.00' }), other));
  expect(value(zero, '21900')).toEqual(money('0.00'));
  expect(value(zero, '30', 'T1-M')).toEqual(money('1000.00'));
  expect(run({ newWorkIncome: '0.99', newWorkDeductions: '1.00' }, other)).toEqual({
    status: 'unsupported', reasons: [expect.objectContaining({ code: 'MOVING_NEGATIVE_INCOME' })],
  });
  const noPay = estimate(entries(move({ newWorkIncome: '0.00' }), { t4Slips: [] }));
  expect(value(noPay, '30', 'T1-M')).toEqual(money('1000.00'));
});
// Schedule 8: (50,000 - 3,500) x 5.95% = 2,766.75. Enhanced = 46,500 x 1% = 465.
// Full income leaves 49,535. Rows 29 and 30 split costs at that exact amount.
const pensionable = { t4Slips: [slip({ box26: '50000.00', box16: '2766.75' })] };
test.each([['49534.99', '49534.99', '0.00'], ['49535.00', '49535.00', '0.00'], ['49535.01', '49535.00', '0.01']])(
  'full new workplace pay, costs %s', (travel, allowed, unused) => {
    const result = estimate(entries(move({ travel }), pensionable));
    expect(value(result, '22215')).toEqual(money('465.00'));
    expect(value(result, '28', 'T1-M')).toEqual(money('49535.00'));
    expect(value(result, '21900')).toEqual(money(allowed!));
    expect(value(result, '30', 'T1-M')).toEqual(money(unused!));
  });
test('split pay, last unchanged claim and first uncertain cent', () => {
  // 1,465 - 465 = 1,000. Both endpoints allow 1,000, only one allows 1,000.01.
  const result = estimate(entries(move({ newWorkIncome: '1465.00' }), pensionable));
  const line = result.result.lines.find(l => l.ref.form === 'T1-M' && l.ref.line === '28');
  expect(line?.working).toBe('$1,465.00 minus $0.00 minus $465.00 from line 22215. The claim is the same with none or all of line 22215, so all is used');
  expect(line?.basis.at(-1)).toEqual({ kind: 'line', ref: { form: 'T1-M', part: 'Part 4', line: '27' } });
  expect(value(result, '21900')).toEqual(money('1000.00'));
  expect(run({ newWorkIncome: '1465.00', travel: '1000.01' }, pensionable)).toEqual({
    status: 'unsupported', reasons: [expect.objectContaining({ code: 'MOVING_CPP_ALLOCATION' })],
  });
});
test('one cent over the safe total stops at the claim or at line 23300', () => {
  const max = '90071992547409.91';
  expect(run({ travel: max }).status).toBe('estimate');
  for (const other of ['travelMeals', 'advertising', 'temporaryMeals', 'incidentalCosts']) {
    expect(run({ travel: max, [other]: '0.01' })).toEqual({
      status: 'invalid', problems: [expect.objectContaining({ field: 'movingExpenses' })],
    });
  }
  expect(run({ travel: '0.01' }, { otherDues: { amount: max, meetsConditions: true } })).toEqual({
    status: 'invalid', problems: [expect.objectContaining({ field: 'input', message: expect.stringContaining('23300') })],
  });
});
