import { createHash } from 'node:crypto';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax, T691_T1_LINES } from '../../engine/federal/minimum-tax';
import { MOVING_QUESTION, MOVING_SALE_QUESTION, movingWorkQuestion } from '../../engine/input/sections/movingExpenses';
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
// Line names, amounts and order. Labels may be reworded by later items.
test('preserves every line and amount in order for the no-move return at 880da66', () => {
  const lines = estimate(entries(null, { otherDues: { amount: '1000.00', meetsConditions: true } })).result.lines;
  expect(createHash('sha256').update(JSON.stringify(lines.map(({ ref, value }) => ({ ref, value })))).digest('hex')).toBe('3fe99d03f020bd481a48bcb2db5a95be4f8e51989561415cb8b1a61aa370e187');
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
test('tips from the former workplace enter total income alongside a new-workplace moving claim', () => {
  // T1-M E (25) p. 6: row 28 uses eligible pay from the new work location.
  // $600 of T4 pay less zero deductions gives $600; the $400 of old-job tips
  // belong on T1 10400. Row 27 is $1,000, so row 29 and T1 21900 are $600,
  // and row 30 carries $400 forward. T1 15000 is $1,000 and 23600 is $400.
  const answer = estimate(entries(move({ newWorkIncome: '600.00' }), {
    t4Slips: [slip({ box14: '600.00', box22: null })],
    otherEmploymentIncome: { tips: '400.00', occasionalEarnings: '0.00', meetsConditions: true },
  }));
  expect(value(answer, '10400')).toEqual(money('400.00'));
  expect(value(answer, '15000')).toEqual(money('1000.00'));
  expect(value(answer, '28', 'T1-M')).toEqual(money('600.00'));
  expect(value(answer, '29', 'T1-M')).toEqual(money('600.00'));
  expect(value(answer, '30', 'T1-M')).toEqual(money('400.00'));
  expect(value(answer, '21900')).toEqual(money('600.00'));
  expect(value(answer, '23600')).toEqual(money('400.00'));
  expect(answer.outcome).toEqual({ kind: 'zero' });
});
const pensionableWithTips = {
  t4Slips: [slip({ box14: '4000.00', box26: '4000.00', box16: '29.75', box22: null })],
  otherEmploymentIncome: { tips: '2000.00', occasionalEarnings: '0.00', meetsConditions: true },
};
test('all T4 pay from the new workplace uses all enhanced CPP even with tips', () => {
  // Schedule 8: ($4,000 - $3,500) × 5.95% = $29.75, including $5.00 enhanced CPP.
  // T1-M rows 27–30: $5,000 of costs, $4,000 - $5 = $3,995 eligible income,
  // $3,995 allowed on T1 line 21900 and $1,005 carried forward.
  const answer = estimate(entries(move({ newWorkIncome: '4000.00', travel: '5000.00' }), pensionableWithTips));
  expect(value(answer, '10400')).toEqual(money('2000.00'));
  expect(value(answer, '22215')).toEqual(money('5.00'));
  expect(value(answer, '28', 'T1-M')).toEqual(money('3995.00'));
  expect(value(answer, '21900')).toEqual(money('3995.00'));
  expect(value(answer, '30', 'T1-M')).toEqual(money('1005.00'));
});
test('split T4 pay with tips is refused only when allocating enhanced CPP could change the claim', () => {
  // T1-M row 28: $3,000 of new-workplace T4 pay less $0.00 to $5.00 enhanced CPP
  // gives a range of $2,995 to $3,000. At $2,995 both endpoints allow the same
  // amount on row 29. At $2,995.01 the allocation can change the deduction.
  const answer = estimate(entries(move({ newWorkIncome: '3000.00', travel: '2995.00' }), pensionableWithTips));
  expect(value(answer, '28', 'T1-M')).toEqual(money('2995.00'));
  expect(value(answer, '21900')).toEqual(money('2995.00'));
  expect(value(answer, '30', 'T1-M')).toEqual(money('0.00'));
  expect(run({ newWorkIncome: '3000.00', travel: '2995.01' }, pensionableWithTips)).toEqual({
    status: 'unsupported', reasons: [expect.objectContaining({ code: 'MOVING_CPP_ALLOCATION' })],
  });
});
test('new-workplace income cannot include tips even when total employment income covers it', () => {
  // T1-M row 28 starts from the $4,000 on the T4. T1 total employment income
  // is $6,000, but the unslipped $2,000 is outside the moving limit.
  expect(run({ newWorkIncome: '6000.00', travel: '7000.00' }, pensionableWithTips)).toEqual({
    status: 'invalid', problems: [{
      field: 'movingExpenses.newWorkIncome',
      message: 'New workplace pay cannot exceed T4 pay on line 10100. Enter only T4 pay from the new workplace. Leave out pay without a slip, including tips and occasional earnings on line 10400.',
    }],
  });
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
  const ref = (n: number) => ({ form: 'T1-M', line: String(n) });
  const source = (n: number) => ({ kind: 'line', ref: ref(n) });
  const field = (name: string) => ({ kind: 'input', name: 'movingExpenses.' + name });
  const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
  const row = (n: number, label: string, v: string, working: string, ...basis: unknown[]) =>
    ({ ref: ref(n), label, value: money(v), working, basis });
  const cost = (n: number, label: string, key: string) => row(n, label, n + '.00', 'Amount entered', field(key));
  const sum = (n: number, label: string, v: string, working: string, ...parts: number[]) =>
    row(n, label, v, working + '. Any other line in this total is blank', ...parts.map(source));
  expect(answer.result.lines.filter(l => l.ref.form === 'T1-M' || l.ref.line === '21900')).toEqual([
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
    row(28, 'Net eligible income', '49850.00', '$50,000.00 minus $150.00 minus $0.00 from line 22215. All T4 pay is from the new workplace',
      field('newWorkIncome'), field('newWorkDeductions'),
      ...['10100', '20700', '21200'].map(line => ({ kind: 'line', ref: { form: 'T1', line } })),
      { kind: 'line', ref: { form: 'S8', part: 'Part 3b', line: '48' } }, rate('cppMaxEnhancedDeduction')),
    row(29, 'Allowable moving expenses', '5154.00', 'Lines 1 to 3: 50.1 km minus 10.1 km = 40.0 km. Lesser of $5,154.00 and $49,850.00',
      source(27), source(28), field('oldHomeToNewWorkKm'), field('newHomeToNewWorkKm')),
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
});
// Schedule 8: (50,000 - 3,500) x 5.95% = 2,766.75. Enhanced = 46,500 x 1% = 465.
// Full income leaves 49,535. Rows 29 and 30 split costs at that exact amount.
const pensionable = { t4Slips: [slip({ box26: '50000.00', box16: '2766.75' })] };
test.each([pensionable, { t4Slips: [] }])('no new workplace pay carries all costs with %j', other => {
  // T1-M line 28 excludes all old-job CPP. Line 29 = min(3,000, 0), line 30 = 3,000 - 0.
  const result = estimate(entries(move({ newWorkIncome: '0.00', travel: '3000.00' }), other));
  if (other.t4Slips.length) expect(value(result, '22215')).toEqual(money('465.00'));
  for (const line of ['28', '29']) expect(value(result, line, 'T1-M')).toEqual(money('0.00'));
  expect(value(result, '21900')).toEqual(money('0.00'));
  expect(value(result, '30', 'T1-M')).toEqual(money('3000.00'));
  const line = result.result.lines.find(l => l.ref.form === 'T1-M' && l.ref.line === '28');
  expect(line?.working).toBe('$0.00 minus $0.00 minus $0.00 from line 22215. There was no pay from the new workplace, so none of line 22215 applies');
});
test('no new pay with a deduction still gives negative eligible income', () => {
  const other = { t4Slips: [slip({ box44: '0.01' })] };
  expect(run({ newWorkIncome: '0.00', newWorkDeductions: '0.01' }, other)).toEqual({
    status: 'unsupported', reasons: [expect.objectContaining({ code: 'MOVING_NEGATIVE_INCOME' })],
  });
});
test.each(['1.00', '465.99'])('split pay %s less dues is non-negative but below full CPP', newWorkIncome => {
  // $1 dues leave $0 or $464.99 before the uncertain share of $465 CPP.
  const other = { ...pensionable, otherDues: { amount: '1.00', meetsConditions: true } };
  expect(run({ newWorkIncome, newWorkDeductions: '1.00' }, other)).toEqual({
    status: 'unsupported', reasons: [expect.objectContaining({ code: 'MOVING_CPP_ALLOCATION' })],
  });
});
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
  expect(line?.working).toBe('Lower bound = $1,465.00 minus $0.00 minus $465.00 from line 22215. Net eligible income ranges from $1,000.00 to $1,465.00. The claim is the same either way.');
  expect(line?.basis.at(-1)).toEqual({ kind: 'line', ref: { form: 'T1-M', line: '27' } });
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

test('T1-M pages 1–3 and 5, the full confirmations including what to do when unsure', () => {
  expect(MOVING_SALE_QUESTION).toBe('Did you or your spouse or common-law partner sell your old home because of this move? If unsure, answer no.');
  expect(MOVING_QUESTION.split('\n')).toEqual([
    'Does every applicable statement fit your claim? If you are unsure, answer no and check with the CRA.',
    '- I moved once within Canada to work as an employee at a new location. My new home is where I normally live.',
    '- I lived in Saskatchewan throughout 2025. I moved and started that work in 2025.',
    '- I am claiming only an employee move. I excluded moves for school or self-employment and unused expenses from earlier years.',
    '- I moved for my T4 job only. I did not earn self-employment income at the new work location.',
    '- I measured both distances to the new workplace by the shortest public route.',
    '- I paid these eligible costs in 2025 for my move, my household or our belongings. Nobody else is claiming the same costs.',
    '- Transportation and storage costs cover household items, including boats and trailers.',
    '- Travel costs cover the trip from the old home to the new one.',
    `- Temporary lodging and meals near either home cover at most 15 days in total.`,
    '- For each meal or vehicle expense I kept records and receipts for actual costs or calculated the simplified amount using CRA rates for 2025.',
    '- For simplified vehicle costs I used the moving kilometres and the rate where the trip began.',
    '- Lease costs cover cancellation only. I excluded rent paid before cancellation.',
    '- Incidental costs cover address changes on legal documents, replacement driving licences or non-commercial vehicle permits, and utility connections or disconnections. I excluded insurance from these incidental costs.',
    '- Vacant home costs cover only interest, property taxes, insurance, heating and utilities after I moved while I made reasonable efforts to sell.',
    '- During that time the old home was not rented. Neither I nor anyone who lived with me just before the move occupied it.',
    '- I included any penalty for paying off the mortgage on my old home early in other selling costs.',
    '- Selling costs relate to the sale of my old home. I excluded costs from delaying the sale for investment or a better market.',
    '- I did not also enter these selling costs in the home and land section.',
    '- Buying costs include only legal or notarial fees and title registration or transfer taxes. I excluded GST/HST from those taxes.',
    '- I excluded work to make the old home easier to sell, losses on sale and mortgage default insurance.',
    '- I excluded advance house-hunting trips, job-hunting travel and the value of items movers refused.',
    '- I excluded rental cleaning or repairs required by the landlord, replacement personal items, mail forwarding and appliance transformers or adaptors.',
    '- For a mobile home I included at most the estimated cost of moving the personal items carried inside separately.',
    '- I entered every reimbursement or allowance for these costs that was left out of my income.',
    '- For this move I entered only T4 pay from the new workplace. I left out pay without a slip, including tips and occasional earnings on line 10400. I entered only the new workplace share of lines 20700 and 21200 as deductions. BrightTax handles lines 22215 and 22900.',
  ]);
});

test('Schedule 6 keeps working income and changes adjusted net income', () => {
  // 30,000 - 1,000 = 29,000. CWB = 1,633 - (29,000 - 26,855) x 15% = 1,311.25.
  // Federal 4,350 - 2,552 plus SK 3,150 - 2,046.56 less 250 tax savings and CWB.
  const result = estimate(entries(move({ newWorkIncome: '30000.00' }), {
    t4Slips: [slip({ box14: '30000.00', box22: null })], canadaWorkersBenefit: {
      claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: '0.00', advancedDisability: '0.00',
    },
  }));
  expect(value(result, '5', 'Schedule 6')).toEqual(money('30000.00'));
  expect(value(result, '15', 'Schedule 6')).toEqual(money('29000.00'));
  expect(value(result, '45300')).toEqual(money('1311.25'));
  expect(result.outcome).toEqual({ kind: 'balanceOwing', amount: dollars('1340.19') });
});
test('medical thresholds and the refundable supplement use the reduced net income', () => {
  // T1 and SK428: 5,000 - 49,000 x 3% = 3,530. D1: 25% x 3,530 - 5% x (49,000 - 33,294).
  // Refund 148.56 + 3,530 x 25% combined tax savings + 97.20.
  const result = estimate(entries(move(), { medicalExpenses: {
    expenses: '5000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false,
  } }));
  expect(value(result, '33200')).toEqual(money('3530.00'));
  expect(value(result, '58769', 'SK428')).toEqual(money('3530.00'));
  expect(value(result, '45200')).toEqual(money('97.20'));
  expect(result.outcome).toEqual({ kind: 'refund', amount: dollars('1128.26') });
});
test('Schedule 9 limits ordinary gifts to 75% of the reduced net income', () => {
  // 49,000 x 75% = 36,750, below 37,000 in box 46.
  const result = estimate(entries(move(), { t4Slips: [slip({ box46: '37000.00' })] }));
  for (const line of ['6', '9', '34000']) expect(value(result, line, 'Schedule 9')).toEqual(money('36750.00'));
});
test.each([
  ['593751.13', '106514.05', '106514.04'],
  ['593751.16', '106514.04', '106514.04'],
  ['593751.17', '106514.03', '106514.04'],
  ['593751.18', '106514.03', '106514.03'],
] as const)('T691 row 56 at the one-cent minimum tax boundary, expenses %s', (travel, regular, minimum) => {
  // Pay 1m less moving gives taxable income T. T1 tax = 58,399.85 + (T - 253,414) x 33%
  // less (14,538 + 1,471) x 14.5% = 2,321.31 credit. T691 adds back half the move.
  // At .16 and .17, row 82 = 703,124.42. (703,124.42 - 177,882) x 20.5% - 1,160.66
  // gives 106,514.04. At .18 row 82 falls one cent, restoring equality after rounding.
  const answer = run({ travel, newWorkIncome: '1000000.00' }, { t4Slips: [slip({ box14: '1000000.00' })] });
  if (dollars(regular) < dollars(minimum)) {
    expect(answer).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })] });
    return;
  }
  if (answer.status !== 'estimate') throw new Error('Expected a supported return');
  const draft = createDraft(2025);
  draft.lines.push(...answer.result.lines);
  const check = checkMinimumTax(draft, files.federal);
  expect(T691_T1_LINES['21900']).toBe('used');
  expect(check.part1).toMatchObject({ 56: dollars(travel), 63: dollars(travel), 78: dollars(travel), 103: dollars(minimum) });
  expect(check.part3[15]).toBe(dollars(regular));
  expect(check.part5[11]).toBe(0);
});

const withExpenses = {
  ...pensionableWithTips,
  employmentExpenses: { legalFees: '0.00', lodging: '500.00', parking: '0.00', officeSupplies: '0.00',
    otherExpenses: '0.00', vehicle: null, homeOffice: null, meetsConditions: true },
};
test.each([
  ['4000.00', '3495.00', '3495.00', '3495.00', '0.00',
    'Lower bound = $4,000.00 minus $0.00 minus $5.00 from line 22215 minus $500.00 from line 22900. Net eligible income ranges from $3,495.00 to $3,995.00. The claim is the same either way.'],
  ['3000.00', '2495.00', '2495.00', '2495.00', '0.00',
    'Lower bound = $3,000.00 minus $0.00 minus $5.00 from line 22215 minus $500.00 from line 22900. Net eligible income ranges from $2,495.00 to $3,000.00. The claim is the same either way.'],
  ['0.00', '4000.00', '0.00', '0.00', '4000.00',
    '$0.00 minus $0.00 minus $0.00 from line 22215 minus $0.00 from line 22900. There was no pay from the new workplace, so none of lines 22215 and 22900 applies'],
] as const)('T1-M with %s of $4,000 T4 pay at the new workplace', (newWorkIncome, travel, net, allowed, carry, working) => {
  // T1-M p6 excludes $2,000 tips. With all T4 pay, take off $5 CPP and $0 to $500 T777.
  // Row 28 spans $3,495 to $3,995, so row 29 allows $3,495 at both ends.
  // With $3,000, row 28 ranges from $2,495 to $3,000. Both allow $2,495 on row 29.
  // With no pay, neither deduction applies. Row 30 = costs less the allowed move.
  const result = estimate(entries(move({ newWorkIncome, travel }), withExpenses));
  const r28 = result.result.lines.find(l => l.ref.form === 'T1-M' && l.ref.line === '28');
  expect(r28?.basis).toContainEqual({ kind: 'line', ref: { form: 'T777', line: '17' } });
  if (newWorkIncome === '4000.00') {
    expect(r28?.basis).toContainEqual({ kind: 'line', ref: { form: 'T1', line: '10400' } });
  }
  expect(r28?.working).toBe(working);
  expect(r28?.value).toEqual(money(net));
  expect(value(result, '21900')).toEqual(money(allowed));
  expect(value(result, '30', 'T1-M')).toEqual(money(carry));
  expect(value(result, '22900')).toEqual(money('500.00'));
  expect(result.result.lines.filter(l => l.ref.form === 'T777' && l.ref.line === '17')).toHaveLength(1);
});
test('T1-M refuses the first cent that depends on the combined share or a negative limit', () => {
  // $3,000 less both deductions leaves $2,495. Either deduction alone would allow $2,495.01.
  // $504.99 less both could be negative, so even a zero net move cannot resolve the split.
  for (const [newWorkIncome, travel] of [['3000.00', '2495.01'], ['504.99', '0.00']]) {
    expect(run({ newWorkIncome, travel }, withExpenses)).toEqual({
      status: 'unsupported', reasons: [{ code: 'MOVING_EXPENSE_ALLOCATION', field: 'movingExpenses', cra: 'T1-M line 28',
        message: 'The claim depends on the new workplace share of lines 22215 and 22900. BrightTax cannot determine that share.' }],
    });
  }
  // Employment expenses alone can change the claim with zero CPP. $3,000 - $500 = $2,500.
  expect(run({ newWorkIncome: '3000.00', travel: '2500.01' }, { employmentExpenses: withExpenses.employmentExpenses }))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'MOVING_EXPENSE_ALLOCATION' }] });
  // With tips, $4,000 - $5 CPP less $0 to $500 of expenses allows $3,495
  // to $3,995. The next cent and the former $4,000 test both need the share.
  for (const travel of ['3495.01', '4000.00']) {
    expect(run({ newWorkIncome: '4000.00', travel }, withExpenses)).toEqual({
      status: 'unsupported', reasons: [{ code: 'MOVING_EXPENSE_ALLOCATION', field: 'movingExpenses', cra: 'T1-M line 28',
        message: 'The claim depends on the new workplace share of line 22900. BrightTax cannot determine that share.' }],
    });
  }
  // No sum of the two deductions fits in safe cents, and full pay cannot cover them.
  expect(run({ newWorkIncome: '4000.00' }, { t4Slips: withExpenses.t4Slips, employmentExpenses: {
    ...withExpenses.employmentExpenses, lodging: '90071992547409.91',
  } })).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MOVING_NEGATIVE_INCOME' })] });
});
test('the entered deduction covers only pension and dues, even with T777', () => {
  // T1-M p6 row 28 = $50,000 - ($50 + $25) - $0 - $500. A cent above $75 is invalid.
  const other = { t4Slips: [slip({ box20: '50.00', box44: '25.00' })], employmentExpenses: withExpenses.employmentExpenses };
  const result = estimate(entries(move({ travel: '50000.00', newWorkDeductions: '75.00' }), other));
  expect(value(result, '21900')).toEqual(money('49425.00'));
  expect(value(result, '23300')).toEqual(money('50000.00'));
  expect(run({ newWorkDeductions: '75.01' }, other)).toEqual({
    status: 'invalid', problems: [{ field: 'movingExpenses.newWorkDeductions',
      message: 'New workplace deductions cannot exceed lines 20700 and 21200 combined. BrightTax handles lines 22215 and 22900.' }],
  });
});

const newJob = {
  t4Slips: [slip({ box14: '10000.00', box26: '10000.00', box16: '386.75', box18: '164.00', box24: '10000.00', box22: null })],
  t4eSlips: [{ box7: '30%', box14: '300.00', box15: '300.00', hasStoppingBoxes: false }],
};
test.each([['0.01', '9935.00', '81825.02'], ['100.00', '10000.00', '30000.00']] as const)(
  'the workplace for a $%s collection fee changes the claim', (legalFees, travel, noSlip) => {
    // S8 p. 4 gives ($10,000 - $3,500) × 1% = $65 enhanced CPP. T777 rows 1 and 17
    // deduct the fee on 22900 either way. T1-M p. 6 takes it off only for the new job.
    // A former job gives $9,935 on rows 28 and 29 in both cases. For the new job:
    // $0.01 fee gives $9,934.99. T1 23400 changes from $82,125.01 to $82,125.02,
    // so T4E row 4 changes from 30% × $0.01 rounded to zero to $0.01.
    // $100 fee gives $9,835. Row 30 changes from $65 to $165. T1 taxable income
    // rises from $30,200 to $30,300. Federal and SK428 tax rise by $14.50 and
    // $10.50, from $1,756.57 + $1,073.44 = $2,830.01 to $2,855.01.
    // The same entry describes both jobs, so #103 requires a refusal in each case.
    expect(run({ newWorkIncome: '10000.00', travel }, {
      ...newJob, otherInterest: { noSlip, creditedNotReceived: '0.00', onTaxRefund: '0.00' },
      employmentExpenses: { ...withExpenses.employmentExpenses, lodging: '0.00', legalFees },
    })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MOVING_EXPENSE_ALLOCATION' }] });
  });

test('the split-pay example labels the lower bound even when the claim is certain', () => {
  // T1-M p. 6 excludes $100 tips. T777 row 7 supplies of $100 may reduce
  // $1,000 new pay to $900. Row 29 allows $100 throughout. Row 30 is zero.
  // T1 23400 = $2,100 - $100 - $100 = $1,900, below both personal amounts.
  const job = slip({ box14: '1000.00', box22: null });
  const result = estimate(entries(move({ newWorkIncome: '1000.00', travel: '100.00' }), {
    t4Slips: [job, job], otherEmploymentIncome: { tips: '100.00', occasionalEarnings: '0.00', meetsConditions: true },
    employmentExpenses: { ...withExpenses.employmentExpenses, lodging: '0.00', officeSupplies: '100.00' },
  }));
  expect(result.result.lines.find(l => l.ref.form === 'T1-M' && l.ref.line === '28')).toMatchObject({
    label: 'Net eligible income (lower bound)', value: money('900.00'),
    working: 'Lower bound = $1,000.00 minus $0.00 minus $0.00 from line 22215 minus $100.00 from line 22900. Net eligible income ranges from $900.00 to $1,000.00. The claim is the same either way.',
  });
  expect(value(result, '29', 'T1-M')).toEqual(money('100.00'));
  expect(value(result, '30', 'T1-M')).toEqual(money('0.00'));
  expect(value(result, '23400')).toEqual(money('1900.00'));
  expect(result.outcome).toEqual({ kind: 'zero' });
});

test('new-job home office costs are certain even when collection fees are not', () => {
  // T777 rows 48 and 54 allow 20% of $2,500 = $500, below the $10,000 job income.
  // T1-M rows 28–30 give $10,000 - $65 CPP - $500 = $9,435, so $565 carries forward.
  const other = { t4Slips: newJob.t4Slips, employmentExpenses: { ...withExpenses.employmentExpenses,
    lodging: '0.00', homeOffice: { utilities: '2500.00', maintenance: '0.00', other: '0.00',
      employmentUsePercent: '20', relatedIncome: '10000.00', relatedDeductions: '0.00' } } };
  const result = estimate(entries(move({ newWorkIncome: '10000.00', travel: '10000.00' }), other));
  expect(value(result, '22900')).toEqual(money('500.00'));
  expect(value(result, '28', 'T1-M')).toEqual(money('9435.00'));
  expect(value(result, '21900')).toEqual(money('9435.00'));
  expect(value(result, '30', 'T1-M')).toEqual(money('565.00'));

  // With $100 more on T777 row 1, row 17 is $600 but only $500 is certain.
  // Row 28 spans $9,335 to $9,435. $9,335 is safe and one cent more is not.
  const both = { ...other, employmentExpenses: { ...other.employmentExpenses, legalFees: '100.00' } };
  const safe = estimate(entries(move({ newWorkIncome: '10000.00', travel: '9335.00' }), both));
  expect(value(safe, '22900')).toEqual(money('600.00'));
  const row = safe.result.lines.find(l => l.ref.form === 'T1-M' && l.ref.line === '28');
  expect(row?.basis).toContainEqual({ kind: 'line', ref: { form: 'T777', line: '1' } });
  expect(row?.working).toContain('Net eligible income ranges from $9,335.00 to $9,435.00.');
  expect(value(safe, '21900')).toEqual(money('9335.00'));
  expect(run({ newWorkIncome: '10000.00', travel: '9335.01' }, both))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'MOVING_EXPENSE_ALLOCATION' }] });
});

test('ask only about applicable amounts when there is a moving claim', () => {
  const question = 'How much of each amount was for your new workplace?';
  const costs = '- Line 22900 after any commission limit, including legal and accounting fees and T4 box 77 repayments';
  const tips = '- Tips outside your T4 slips on line 10400';
  const help = 'Enter zero for none. Leave an amount blank if you are unsure.';
  expect(movingWorkQuestion(false, true, true)).toBeNull();
  expect(movingWorkQuestion(true, false, false)).toBeNull();
  expect(movingWorkQuestion(true, true, false)).toBe([question, costs, help].join('\n'));
  expect(movingWorkQuestion(true, false, true)).toBe([question, tips, help].join('\n'));
  expect(movingWorkQuestion(true, true, true)).toBe([question, costs, tips, help].join('\n'));
});

test('one workplace with tips and expenses, T1-M page 6', () => {
  // S8 enhanced CPP = 1% of ($4,000 - $3,500). T777 row 5 = $500.
  // T1-M excludes $2,000 off-slip tips. $4,000 - $5 - $500 = $3,495.
  // $5,000 - $3,495 = $1,505 left. T1 income after deductions is $2,000.
  const answer = estimate(entries(move({ newWorkIncome: '4000.00', travel: '5000.00',
    newWorkTips: '2000.00', newWorkExpenses: '500.00' }), withExpenses));
  const field = (name: string) => ({ kind: 'input', name });
  expect(answer.result.lines.find(l => l.ref.form === 'T1-M' && l.ref.line === '28')).toEqual({
    ref: { form: 'T1-M', line: '28' }, label: 'Net eligible income', value: money('3495.00'),
    working: 'New workplace tips of $2,000.00 are outside T4 slips and excluded here. $4,000.00 minus $0.00 minus $5.00 from line 22215 minus $500.00 from line 22900. Only the entered share of line 22900 applies to the new workplace',
    basis: [field('movingExpenses.newWorkIncome'), field('movingExpenses.newWorkDeductions'),
      ...['10100', '20700', '21200'].map(line => ({ kind: 'line', ref: { form: 'T1', line } })),
      { kind: 'line', ref: { form: 'T777', line: '17' } },
      field('movingExpenses.newWorkExpenses'), field('movingExpenses.newWorkTips'), field('otherEmploymentIncome.tips'),
      { kind: 'line', ref: { form: 'S8', part: 'Part 3b', line: '48' } },
      { kind: 'rate', year: 2025, jurisdiction: 'federal', id: 'cppMaxEnhancedDeduction' }],
  });
  expect(value(answer, '21900')).toEqual(money('3495.00'));
  expect(value(answer, '30', 'T1-M')).toEqual(money('1505.00'));
  expect(value(answer, '23400')).toEqual(money('2000.00'));
  expect(value(answer, '10400')).toEqual(money('2000.00'));
});

test.each([
  // T1 42000 + SK428 = $10,770.70 + $7,098.81 for the penny examples.
  // The mixed-check fees worked above. T1 23400 less the T4E repayment gives
  // $82,125.01 for either penny case. Only the latter adds a cent on 42200.
  ['0.01', '0.00', '9935.00', '81825.02', '9935.00', '0.00', '82125.01', '0.00', '17869.51'],
  ['0.01', '0.01', '9935.00', '81825.02', '9934.99', '0.01', '82125.02', '0.01', '17869.52'],
  ['100.00', '0.00', '10000.00', '30000.00', '9935.00', '65.00', '30200.00', '0.00', '2830.01'],
  ['100.00', '100.00', '10000.00', '30000.00', '9835.00', '165.00', '30300.00', '0.00', '2855.01'],
])('collection fee %s with %s for the new job', (legalFees, newWorkExpenses, travel, noSlip, net, carry, income, repayment, balance) => {
  const answer = estimate(entries(move({ newWorkIncome: '10000.00', newWorkExpenses, travel }), {
    ...newJob, otherInterest: { noSlip, creditedNotReceived: '0.00', onTaxRefund: '0.00' },
    employmentExpenses: { ...withExpenses.employmentExpenses, lodging: '0.00', legalFees },
  }));
  expect(value(answer, '22900')).toEqual(money(legalFees));
  expect(value(answer, '28', 'T1-M')).toEqual(money(net));
  expect(value(answer, '21900')).toEqual(money(net));
  expect(value(answer, '30', 'T1-M')).toEqual(money(carry));
  expect(value(answer, '23400')).toEqual(money(income));
  expect(value(answer, '23500')).toEqual(money(repayment));
  expect(value(answer, '42200')).toEqual(repayment === '0.00' ? undefined : money(repayment));
  expect(answer.outcome).toEqual({ kind: 'balanceOwing', amount: dollars(balance) });
});

test.each([false, true])('old-job supplies with pay split = %s', split => {
  // T777 row 7 deducts $100 even when no wages came from that job.
  // Both totals are below the CPP exemption. T1-M row 28 = $1,000 - $0.
  // Split: $2,100 including tips less $100 claimed and $100 supplies = $1,900.
  // Otherwise $1,000 claimed and $100 left.
  const job = slip({ box14: '1000.00', box22: null });
  const answer = estimate(entries(move({ newWorkIncome: '1000.00', travel: split ? '100.00' : '1100.00', newWorkExpenses: '0.00' }), {
    t4Slips: split ? [job, job] : [job],
    otherEmploymentIncome: split ? { tips: '100.00', occasionalEarnings: '0.00', meetsConditions: true } : null,
    employmentExpenses: { ...withExpenses.employmentExpenses, lodging: '0.00', officeSupplies: '100.00' },
  }));
  expect(value(answer, '28', 'T1-M')).toEqual(money('1000.00'));
  expect(value(answer, '22900')).toEqual(money('100.00'));
  if (split) expect(value(answer, '23400')).toEqual(money('1900.00'));
  expect(value(answer, '21900')).toEqual(money(split ? '100.00' : '1000.00'));
  expect(value(answer, '30', 'T1-M')).toEqual(money(split ? '0.00' : '100.00'));
  expect(answer.outcome).toEqual({ kind: 'zero' });
});

test('zero, blank and partial workplace answers have distinct meanings', () => {
  expect(estimate(entries({ ...empty, newWorkExpenses: '0.00', newWorkTips: '0.00' }))).toEqual(estimate());
  const job = { newWorkIncome: '4000.00', travel: '5000.00' };
  expect(run({ ...job, newWorkExpenses: null, newWorkTips: null }, withExpenses)).toEqual(run(job, withExpenses));
  expect(run({ ...job, newWorkTips: '2000.00' }, withExpenses)).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'MOVING_EXPENSE_ALLOCATION' }],
  });
  // $4,000 less $5 CPP and $125.01 of the $500 leaves $3,869.99,
  // regardless of where the $2,000 of off-slip tips came from.
  for (const newWorkTips of [null, '0.00', '1999.99']) {
    const answer = estimate(entries(move({ ...job, newWorkExpenses: '125.01', newWorkTips }), withExpenses));
    expect(value(answer, '28', 'T1-M')).toEqual(money('3869.99'));
    expect(value(answer, '30', 'T1-M')).toEqual(money('1130.01'));
    expect(answer.checklist).toContainEqual({
      code: 'MOVING_UNUSED_COSTS', field: 'movingExpenses', cra: null,
      message: 'Check line 30 of Form T1-M. If any moving expenses are left, keep a record to claim them against eligible employment income at the new workplace in a later year.',
    });
  }
});

test('split pay leaves only enhanced CPP uncertain', () => {
  // Row 28 = $3,000 - $500 - ($0 to $5). Claim certain through $2,495.
  const job = { newWorkIncome: '3000.00', newWorkExpenses: '500.00', newWorkTips: '0.00' };
  const answer = estimate(entries(move({ ...job, travel: '2495.00' }), withExpenses));
  expect(answer.result.lines.find(l => l.ref.form === 'T1-M' && l.ref.line === '28')).toMatchObject({
    label: 'Net eligible income (lower bound)', value: money('2495.00'),
    working: 'New workplace tips of $0.00 are outside T4 slips and excluded here. Lower bound = $3,000.00 minus $0.00 minus $5.00 from line 22215 minus $500.00 from line 22900. Net eligible income ranges from $2,495.00 to $2,500.00. The claim is the same either way.',
  });
  expect(run({ ...job, travel: '2495.01' }, withExpenses)).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'MOVING_CPP_ALLOCATION' }],
  });
  expect(run({ ...job, newWorkIncome: '499.99' }, withExpenses)).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'MOVING_NEGATIVE_INCOME' }],
  });
});

test.each(['newWorkTips', 'newWorkExpenses'])('reject invalid %s without repeating it', field => {
  for (const bad of ['private-text', '-0.01', '90071992547409.92', 876543, false, '']) {
    const answer = run({ newWorkIncome: '4000.00', [field]: bad }, withExpenses);
    expect(answer).toMatchObject({ status: 'invalid', problems: [{ field: 'movingExpenses.' + field }] });
    if (bad) expect(JSON.stringify(answer)).not.toContain(String(bad));
  }
  expect(run({ [field]: '0.01' })).toMatchObject({ status: 'invalid', problems: [{ field: 'movingExpenses.' + field }] });
  expect(calculateReturn(entries({ ...empty, [field]: '0.01' }), files)).toEqual({
    status: 'invalid', problems: [{ field: 'movingExpenses', message: 'Enter workplace amounts only for a moving claim.' }],
  });
});

test('check each share against its own total, excluding occasional earnings', () => {
  const other = { ...withExpenses, otherEmploymentIncome: { ...withExpenses.otherEmploymentIncome, occasionalEarnings: '100.00' } };
  expect(run({ newWorkIncome: '4000.00', newWorkTips: '2000.01' }, other)).toEqual({
    status: 'invalid', problems: [{ field: 'movingExpenses.newWorkTips', message: 'New workplace tips cannot exceed the tips entered outside your T4 slips.' }],
  });
  expect(run({ newWorkIncome: '4000.00', newWorkExpenses: '500.01' }, other)).toEqual({
    status: 'invalid', problems: [{ field: 'movingExpenses.newWorkExpenses', message: 'New workplace expenses cannot exceed the employment expenses claimed on line 22900.' }],
  });
});

test('minimum tax still stops a move with an exact workplace answer', () => {
  // Same $1m taxable starting point and $593,751.17 move as above.
  // An extra $100 of pay offsets a $100 former-job fee. T691 rows 69 and
  // 71 cancel, leaving minimum $106,514.04 versus regular $106,514.03.
  expect(run({ newWorkIncome: '1000100.00', travel: '593751.17', newWorkExpenses: '0.00' }, {
    t4Slips: [slip({ box14: '1000100.00' })],
    employmentExpenses: { ...withExpenses.employmentExpenses, lodging: '0.00', legalFees: '100.00' },
  })).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })] });
});

test('tips alone at the new location provide no slip pay for row 28', () => {
  // All $2,000 goes on 10400. With no new T4 pay the $1,000 move carries forward.
  const answer = estimate(entries(move({ newWorkIncome: '0.00', newWorkTips: '2000.00' }), pensionableWithTips));
  expect(answer.result.lines.find(l => l.ref.form === 'T1-M' && l.ref.line === '28')).toMatchObject({
    label: 'Net eligible income', value: money('0.00'),
    working: 'New workplace tips of $2,000.00 are outside T4 slips and excluded here. $0.00 minus $0.00 minus $0.00 from line 22215. There was no T4 pay from the new workplace, so none of line 22215 applies',
  });
  expect(value(answer, '30', 'T1-M')).toEqual(money('1000.00'));
});

const decemberJob = {
  t4Slips: [slip({ box14: '40000.00', box26: '40000.00', box16: '2171.75', box24: '40000.00', box18: '656.00', box22: null })],
  employmentExpenses: { ...withExpenses.employmentExpenses, lodging: '0.00', parking: '50.00' },
};

test.each([
  [null, null], ['0.00', null], ['50.00', null], ['50.00', '100.00'],
] as const)('first new-job cheque in January, expense share %s and tips %s', (newWorkExpenses, newWorkTips) => {
  // T1-M p. 6: no new T4 pay, so no claim and all $2,000 carries forward.
  // T777 rows 6 and 17 still deduct $50. S8 enhanced CPP = $365 on old pay.
  // Taxable $39,585. Federal and SK credits use base CPP $1,806.75 and EI $656.
  // Another $100 of off-slip tips adds $14.50 federal and $10.50 SK tax.
  const answer = estimate(entries(move({ newWorkIncome: '0.00', travel: '2000.00', newWorkExpenses, newWorkTips }), {
    ...decemberJob, otherEmploymentIncome: newWorkTips ? { tips: newWorkTips, occasionalEarnings: '0.00', meetsConditions: true } : null,
  }));
  const row = answer.result.lines.find(l => l.ref.form === 'T1-M' && l.ref.line === '28');
  expect(row?.value).toEqual(money('0.00'));
  expect(value(answer, '29', 'T1-M')).toEqual(money('0.00'));
  expect(value(answer, '30', 'T1-M')).toEqual(money('2000.00'));
  expect(value(answer, '21900')).toEqual(money('0.00'));
  expect(value(answer, '22900')).toEqual(money('50.00'));
  expect(answer.outcome).toEqual({ kind: 'balanceOwing', amount: dollars(newWorkTips ? '4707.02' : '4682.02') });
  if (newWorkExpenses !== null) {
    expect(row?.basis).toContainEqual({ kind: 'input', name: 'movingExpenses.newWorkExpenses' });
    expect(row?.working).toBe((newWorkTips ? 'New workplace tips of $100.00 are outside T4 slips and excluded here. ' : '') +
      '$0.00 minus $0.00 minus $0.00 from line 22215 minus $0.00 from line 22900. ' +
      'With no T4 pay from the new workplace, the moving claim is zero. The full employment expense deduction stays on line 22900');
  }
});

test('a stated zero share is a source even when the claim would be the same either way', () => {
  // $1,000 of new pay, no CPP. Zero of $50 parking belongs here. Row 28
  // is exactly $1,000, even though $100 of costs would fit either way.
  const job = slip({ box14: '1000.00', box22: null });
  const answer = estimate(entries(move({ newWorkIncome: '1000.00', travel: '100.00', newWorkExpenses: '0.00' }),
    { ...decemberJob, t4Slips: [job, job] }));
  const row = answer.result.lines.find(l => l.ref.form === 'T1-M' && l.ref.line === '28');
  expect(row?.basis).toContainEqual({ kind: 'input', name: 'movingExpenses.newWorkExpenses' });
  expect(row?.working).toBe('$1,000.00 minus $0.00 minus $0.00 from line 22215 minus $0.00 from line 22900. Only the entered share of line 22900 applies to the new workplace');
});

test('even one cent of T4 pay keeps the negative income refusal', () => {
  // $0.01 of new pay less $50 of stated parking is negative even before CPP.
  expect(run({ newWorkIncome: '0.01', newWorkExpenses: '50.00' }, decemberJob)).toEqual({
    status: 'unsupported', reasons: [expect.objectContaining({ code: 'MOVING_NEGATIVE_INCOME' })],
  });
});
