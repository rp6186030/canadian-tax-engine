// Invented entries. Amounts worked from Guide T4002 chapter 5, T2042, T1A, T1 and T691 E (25).
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { farmLossQuestion } from '../../engine/input/sections/farming';
import { expenseKeys } from '../../engine/input/sections/rentalIncome';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates } from './federal/helpers';

const files = { federal: rates, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const z = '0.00';
const max = '90071992547409.91';
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions };
const farm = { agriPrograms: false, method: 'accrual', income: {}, expenses: {}, inventory: null,
  homeOffice: null, meetsConditions: true };
const loss = (amount: string, lossType = 'restricted') => ({ ...farm, expenses: { 9811: amount }, lossType });
const profit = (amount: string) => ({ ...farm, income: { 9371: amount } });
const interest = (noSlip: string) => ({ otherInterest: { noSlip, creditedNotReceived: z, onTaxRefund: z } });
const claim = (claimed: string, available = claimed, meetsConditions = true) => ({ claimed, available, meetsConditions });
const run = (farming: unknown, extra = {}) => calculateReturn({ ...base, farming, ...extra }, files);
function estimate(farming: unknown, extra = {}) {
  const a = run(farming, extra);
  if (a.status !== 'estimate') throw new Error(JSON.stringify(a));
  const amount = (line: string, form: FormId = 'T1', part?: string) => moneyAt(a.result, part ? { form, line, part } : { form, line });
  const row = (id: string) => a.result.lines.find(({ ref }) => ref.line === id);
  const note = (code: string) => a.checklist.find(item => item.code === code)?.message;
  const draft = createDraft(2025);
  draft.lines.push(...a.result.lines);
  return { ...a, amount, row, note, draft };
}
const choice = { kind: 'input', name: 'farming.lossType' };
const actual = { kind: 'line', ref: { form: 'T2042', line: '9946' } };
const rate = (suffix: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id: 'restrictedFarmLoss' + suffix });
const why = 'Your farm loss may leave a farm or non-capital loss to carry to another year. Check Parts 2 and 3 of Form T1A before estimating your tax.';

test('T4002 considers the whole business each year and asks only when there is a loss', () => {
  expect(farmLossQuestion).toBe(`Which describes your farm in 2025? Choose Unsure if you hesitate.
- Main. I made my living from farming. Any other source of income was secondary.
- Restricted. I ran the farm to make a profit and can show that, but I made my living mainly outside the farm.
- Personal. I did not run the farm as a business. For example, the farm had no realistic chance of making a profit now or in the near future.
- Unsure. I need help deciding which applies.
A bad year or a job off the farm does not decide this. Review these points each year.
- How much did the farm bring in before and after expenses?
- How much did you invest in it?
- How much cash came in and went out?
- How much of the work and management did you do yourself?
- Has the farm made a profit? What chance does it have of making one?
- What plans did you make to keep the farm going or develop it? What did you do to carry them out?
If unsure, check Chapter 5 of Guide T4002 or ask the CRA. https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html`);
  for (const lossType of [null, 'main', 'restricted', 'personal', 'unsure']) {
    for (const f of [farm, profit('1.00'), { ...profit('1.00'), expenses: { 9811: '1.00' } }]) {
      expect(run({ ...f, lossType })).toEqual(run(f));
    }
  }
  for (const lossType of ['personal', 'unsure', null, undefined]) {
    const a = run({ ...loss('10.00'), lossType }, interest('100.00'));
    expect(a).toEqual({ status: 'unsupported', reasons: [{ field: choice.name, cra: 'T2042 line 9946 and Guide T4002, Chapter 5',
      ...(lossType === 'personal' ? { code: 'FARM_PERSONAL', message: 'You cannot deduct a loss from a personal farm. Remove the personal farm and its expenses. Ask the CRA how to report any income you received. https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html' }
        : { code: 'FARM_LOSS', message: 'A farm loss remains after inventory adjustments. How much you can deduct depends on whether farming was your main source of income. Check Chapter 5 of Guide T4002 or ask the CRA before claiming the loss. https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html' }) }] });
    if (lossType) {
      expect(run({ ...loss('10.00'), lossType, meetsConditions: false }, interest('100.00'))).toEqual(a);
      expect(run({ ...profit('1.00'), lossType, meetsConditions: false })).toEqual(run({ ...profit('1.00'), meetsConditions: false }));
    }
  }
  const bad = run(loss('10.00', 'private-input'));
  expect(bad).toMatchObject({ status: 'invalid', problems: [{ field: choice.name }] });
  expect(JSON.stringify(bad)).not.toContain('private-input');
});

// A = loss. Deduct the lesser of A and $2,500 + half the excess, maximum $17,500.
// A half-cent rounds up once in the deduction. P is the difference, never rounded again.
test.each([
  ['0.01', 1, 0], ['2499.99', 249999, 0], ['2500.00', 250000, 0], ['2500.01', 250001, 0],
  ['2500.02', 250001, 1], ['2500.03', 250002, 1], ['9200.00', 585000, 335000],
  ['32499.98', 1749999, 1499999], ['32499.99', 1750000, 1499999],
  ['32500.00', 1750000, 1500000], ['32500.01', 1750000, 1500001], [max, 1750000, 9007199252990991],
] as const)('restricted loss %s on 9946 and only the allowed loss on 14100', (value, allowed, rest) => {
  const a = estimate(loss(value), interest('20000.00'));
  expect(a.amount('9946', 'T2042')).toBe(-(allowed + rest));
  expect([a.amount('14100'), a.amount('27'), a.amount('15000'), a.amount('23600')])
    .toEqual([-allowed, -allowed, 2000000 - allowed, 2000000 - allowed]);
  expect(a.row('P')?.value).toEqual(rest ? { kind: 'money', amount: rest } : undefined);
  expect(a.note('RESTRICTED_FARM_LOSS')).toBe(rest ? 'Write “Section 31” beside line 14099. Keep the restricted farm loss on Form T1A, Part 4, amount P. You can use it only against net farming income, up to 3 years back or 20 years forward. Use Form T1A to request a carryback.' : undefined);
});

test('T4002 cattle example, T1A Part 4 and the final balance', () => {
  // Gross $1,000 less $10,200 rent. Deduction $2,500 + $3,350. P = $9,200 - $5,850.
  // $35,850 interest less $5,850. Federal and SK first brackets less basic credits
  // (30,000 - 16,129) × 14.5% and (30,000 - 19,491) × 10.5%, rounding tax and credits separately.
  const f = { ...loss('10200.00'), income: { 9471: '1000.00' } };
  const a = estimate(f, interest('35850.00'));
  expect([a.amount('14099'), a.amount('9946', 'T2042'), a.amount('42100')]).toEqual([100000, -920000, 0]);
  expect([a.amount('1', 'S8', 'Part 4'), a.amount('3', 'S8', 'Part 4')]).toEqual([-585000, 0]);
  const basis = [actual, choice, rate('Base'), rate('Threshold'), rate('Rate')];
  expect(a.row('14100')).toEqual({ ref: { form: 'T1', line: '14100' }, label: 'Farming income Net',
    value: { kind: 'money', amount: -585000 }, working: 'Deduct $2,500.00 plus 50% of ($9,200.00 minus $2,500.00).', basis });
  expect(a.row('P')).toEqual({ ref: { form: 'T1A', part: 'Part 4', line: 'P' },
    label: 'Restricted farm loss for the year available for carryback', value: { kind: 'money', amount: 335000 },
    working: 'Loss on Form T2042, line 9946 of $9,200.00 minus the deductible amount of $5,850.00', basis });
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 311473 });
  // Full deduction leaves $26,650. Tax falls $3,350 × 25% = $837.50.
  const main = estimate({ ...f, lossType: 'main' }, { ...interest('35850.00'), taxInstalments: '3000.00' });
  expect(main.row('P')).toBeUndefined();
  expect(main.outcome).toEqual({ kind: 'refund', amount: 72277 });
});

test.each([
  ['main', '9200.00', -920000, 'Farming was your main source of income. Deduct the full loss on Form T2042, line 9946.', []],
  ['restricted', '2500.00', -250000, 'The loss of $2,500.00 does not exceed $2,500.00. Deduct it all.', ['Base']],
  ['restricted', '32500.00', -1750000, 'The loss of $32,500.00 is at least $32,500.00. Deduct the maximum of $17,500.00.', ['Threshold', 'Maximum']],
] as const)('14100 full ledger for %s %s', (kind, value, amount, working, ids) => {
  const a = estimate(loss(value, kind), interest('20000.00'));
  const basis = [actual, choice, ...ids.map(rate)];
  expect(a.row('14100')).toEqual({ ref: { form: 'T1', line: '14100' }, label: 'Farming income Net',
    value: { kind: 'money', amount }, working, basis });
  if (value === '32500.00') expect(a.row('P')).toMatchObject({ basis,
    working: 'Loss on Form T2042, line 9946 of $32,500.00 minus the deductible amount of $17,500.00' });
});

test('T2042 stock, depreciation and workspace are settled before the restriction', () => {
  // $9,970 rent + $30 CCA less $500 mandatory and $300 optional = $9,200 loss.
  // 7N, 7P and 9945 are zero. All $200 of heat remains on 7O.
  const f = { ...loss('9970.00'), method: 'cash',
    inventory: { purchasedValue: '500.00', fairMarketValue: '800.00', optional: '300.00' },
    homeOffice: { heat: '200.00', electricity: z, insurance: z, maintenance: z, mortgageInterest: z, propertyTaxes: z,
      other: z, personalPart: z, carriedForward: z } };
  const cca = (claim: string | null) => ({ farmCca: { days: 365, meetsConditions: true,
    classes: [{ class: '10', openingUcc: '100.00', additions: z, dispositions: [], hasPropertyAtYearEnd: true, claim }] } });
  const a = estimate(f, { ...interest('5850.00'), ...cca(null) });
  expect(['9899', '9941', '9942', '4C', '5A', '5B', '5C', '7N', '7O', '7P', '9945', '9946'].map(id => a.amount(id, 'T2042')))
    .toEqual([-1000000, 30000, 50000, -920000, -920000, -920000, -920000, 0, 20000, 0, 0, -920000]);
  expect(a.amount('14100')).toBe(-585000);
  expect(a.note('FARM_LOSS_CCA')).toBe('You can claim less depreciation or none this year. A smaller claim reduces your farm loss and leaves more to claim later.');
  // Skip $30 of CCA. The deductible part drops by $15.
  const b = estimate(f, { ...interest('5850.00'), ...cca(z) });
  expect(b.amount('14100')).toBe(-583500);
  expect(b.note('FARM_LOSS_CCA')).toBeUndefined();
  expect(run(f, cca(null))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_LOSS_CARRY',
    message: why + ' You can claim less CCA on farm property or choose zero. This may leave more income to cover the loss.' }] });
  expect(estimate({ ...profit('1.00'), homeOffice: f.homeOffice }).amount('14100')).toBe(0);
});

const job = { box10: 'SK', box14: '4500.00', box16: '59.50', box16A: z, box18: null, box20: null, box22: null,
  box24: z, box26: '4500.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null,
  box55: null, hasOtherBoxesOrCodes: false };

test('T1A Part 2 catches K or L, including 24400, 24900, 25000 and 25300, never P alone', () => {
  // $5,850 covers the deduction exactly. One cent less leaves G = K = $0.01 even though L = 0.
  const f = loss('9200.00');
  expect(estimate(f, interest('5850.00')).amount('23600')).toBe(0);
  const stop = { code: 'FARM_LOSS_CARRY', field: 'farming', cra: 'Form T1A Parts 2 and 3', message: why };
  for (const extra of [interest('5849.99'), { ...interest('5849.99'), t5007Slips: [{ box10: '1.00', box11NeedsReview: false }] },
    { ...interest('5850.00'), investmentExpenses: { carryingCharges: '0.01', interestExpenses: z, otherExpenses: z, meetsConditions: true } }]) {
    expect(run(f, extra)).toEqual({ status: 'unsupported', reasons: [stop] });
  }
  // Rental and farm losses of $100 and $5,850. $5,950 exactly covers both.
  const rentalIncome = { grossRents: z, otherIncome: z, personalPortion: z, meetsConditions: true,
    expenses: { ...Object.fromEntries(expenseKeys.map(k => [k, z])), insurance: '100.00' } };
  expect(estimate(f, { rentalIncome, ...interest('5950.00') }).amount('15000')).toBe(0);
  expect(run(f, { rentalIncome, ...interest('5949.99') })).toEqual({ status: 'unsupported', reasons: [stop] });
  // $100 wages less $20 Forces and $10 options. Adding a $10 taxable gain gives $9.99 room after a $70.01 loss.
  const slips = { t4Slips: [{ ...job, box14: '100.00', box16: null, box16A: null, box26: z,
    box43: '20.00', box38: '20.00', box39: '10.00' }] };
  expect(estimate(loss('70.00', 'main'), slips).amount('26000')).toBe(0);
  const full = loss('70.01', 'main');
  expect(run(full, slips)).toEqual({ status: 'unsupported', reasons: [stop] });
  const changes = { ...slips, t5Slips: [{ box18: '20.00', hasOtherBoxesOrCodes: false }] };
  expect(estimate(full, { ...changes, netCapitalLosses: claim('9.99') }).amount('26000')).toBe(0);
  expect(run(full, { ...changes, netCapitalLosses: claim('10.00') })).toEqual({ status: 'unsupported', reasons: [{
    ...stop, field: 'netCapitalLosses.claimed',
    message: why + ' You can claim less on line 25300 to keep your deductions on lines 24400, 24900, 25000 and 25300 within your net income.',
  }] });
});

test('a loss reduces net income without lowering earnings for CPP, CWB, T778 or T929', () => {
  // $4,500 wages less $10 enhanced CPP and $390 loss. CWB = 27% of $1,500.
  const f = loss('390.00', 'main');
  const a = estimate(f, { t4Slips: [job], benefits: { stable: true, ccb: 'yes', cgeb: 'yes', children: [] },
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false,
    meetsConditions: true, advancedBasic: z, advancedDisability: z } });
  expect([a.amount('22215'), a.amount('23600'), a.amount('5', 'Schedule 6'), a.amount('12', 'Schedule 6'), a.amount('45300')])
    .toEqual([1000, 410000, 450000, 410000, 40500]);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 40500 });
  if (a.benefits?.status !== 'estimate') throw new Error('Expected the benefit worksheets');
  for (const [form, line] of [['CCB', '4'], ['CGEB', '10']] as const) {
    expect(moneyAt(a.benefits.result, { form, line, part: '2026-07' })).toBe(410000);
  }
  // Child care limit is 2/3 of $4,500. T929 before supports = $4,100 - $3,000.
  // Remaining $1,000 after supports caps the northern deduction at $200.
  const b = estimate(f, { t4Slips: [job], dependentChildren: [{ netIncome: z, claim: 'none' }],
    childCare: { childrenBorn2019OrLater: 1, childrenBorn2009To2018: 0, expenses: '4000.00', otherPerson: null, meetsConditions: true },
    medicalExpenses: { expenses: z, meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false },
    northernResidents: { qualifies: true, daysA: 365, daysB: 0, additionalDaysA: 0, additionalDaysB: 0, travellers: [], board: null },
    disabilitySupports: { paid: '100.00', reimbursed: z, schoolWeeks: 1, meetsConditions: true, otherEarnedIncome: false } });
  expect([b.amount('6', 'T778'), b.amount('4', 'T929'), b.amount('5', 'T929'), b.amount('23600'), b.amount('25500')])
    .toEqual([300000, 450000, 110000, 100000, 20000]);
  expect(checkMinimumTax(b.draft, rates).part1).toMatchObject({ 1: 80000, 8: 0, 52: 300000, 55: 10000, 58: 1000, 62: 20000 });
});

test('T691 note 4 excludes sole owners. Part 5 line 11 still stops at one cent', () => {
  // Interest less $5,850 farm loss and 22100 gives zero. Row 98 = half of round(16129 × 14.5%).
  // Row 97 = (half of 22100 less 177882) × 20.5%, $1,169.36 or $1,169.37.
  const extra = (income: string, interestExpenses: string) => ({ ...interest(income),
    investmentExpenses: { carryingCharges: z, interestExpenses, otherExpenses: z, meetsConditions: true } });
  const f = loss('9200.00');
  const a = estimate(f, extra('373022.42', '367172.42'));
  expect(checkMinimumTax(a.draft, rates, false)).toMatchObject({
    part1: { 1: 0, 8: 0, 11: 0, 41: 0, 48: 0, 97: 116936, 98: 116936 }, part5: { 11: 0 },
  });
  const refused = run(f, extra('373022.44', '367172.44'));
  expect(refused).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED' }] });
  expect(refused).not.toHaveProperty('result');
});
