// Invented entries. Amounts worked from Guide T4002 chapter 5, T2042, T1A, T1 and T691 E (25).
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { farmLossQuestion } from '../../engine/input/sections/farming';
import { RESTRICTED_FARM_LOSS_QUESTIONS } from '../../engine/input/sections/restrictedFarmLosses';
import { expenseKeys } from '../../engine/input/sections/rentalIncome';
import { parseDollars, ZERO } from '../../engine/money';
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
- Restricted. I ran the farm to make a profit and can show that. Farming was not my main source of income.
- Personal. I did not run the farm as a business. For example, the farm had no realistic chance of making a profit now or in the near future.
- Unsure. I need help deciding which applies.
A bad year or a side job does not rule out Main. After a bad year, think about how you usually make your living. Do not choose Main if you usually live on another job or business and it took most of your time and effort in 2025. If farming is usually your living but other work took most of your time and effort in 2025, choose Unsure. If you usually live on another job but spend most of your time on the farm, choose Unsure. Review these points each year.
Look at your own work and income.
Think about farm income before and after expenses, money invested, cash flow, how much of the work you did, past and possible profit, and what you did to carry out your plans.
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
  expect(a.note('RESTRICTED_FARM_LOSS')).toBe(rest ? 'Write “Section 31” beside line 14099. Keep the restricted farm loss on Form T1A, Part 4, amount P. You can carry it up to 3 years back or 20 years forward. The deduction in any year cannot be more than your net farming income for that year. Use Form T1A to request a carryback. If you sell farmland, check Guide T4002, Chapter 5. Unused restricted farm losses may reduce your capital gain.' : undefined);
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
    working: 'Loss on Form T2042 line 9946 ($9,200.00) minus the deductible amount of $5,850.00', basis });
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
    working: 'Loss on Form T2042 line 9946 ($32,500.00) minus the deductible amount of $17,500.00' });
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

test.each([
  ['main', 920000, 3438500, 348414],
  ['restricted', 585000, 3773500, 432164],
] as const)('T777 commission method beside a %s farm loss', (kind, allowed, net, owing) => {
  // T777 line 17 is $1,050. Box 42 is already in wages and caps 22900 at $1,000.
  // $45,000 less $415 enhanced CPP, $1,000 and either $9,200 or $2,500 + half of $6,700.
  // Federal 14.5% and SK 10.5% of net, rounded separately, less credits at those rates
  // on $16,129 + $1,471 + $2,054.25 and $19,491 + $2,054.25 respectively.
  const a = estimate(loss('9200.00', kind), {
    t4Slips: [{ ...job, box14: '45000.00', box26: '45000.00', box16: '2469.25', box42: '1000.00' }],
    employmentExpenses: { method: 'commission', advertising: '1050.00', legalFees: z, lodging: z, parking: z,
      officeSupplies: z, otherExpenses: z, vehicle: null, homeOffice: null, meetsConditions: true },
  });
  expect([a.amount('10100'), a.amount('10120'), a.amount('17', 'T777'), a.amount('22900')])
    .toEqual([4500000, 100000, 105000, 100000]);
  expect([a.amount('14100'), a.amount('15000'), a.amount('22215'), a.amount('23600'), a.amount('26000')])
    .toEqual([-allowed, 4500000 - allowed, 41500, net, net]);
  expect(a.amount('1', 'S8', 'Part 5')).toBe(-allowed);
  expect(checkMinimumTax(a.draft, rates).part1).toMatchObject({ 1: net, 58: 41500, 69: 100000, 70: 100000, 77: 0 });
  expect(a.note('COMMISSION_LIMIT')).toBeDefined();
  expect(!!a.note('RESTRICTED_FARM_LOSS')).toBe(kind === 'restricted');
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: owing });
});

test('a carryover suggests adding cash inventory only while line 9941 has room', () => {
  // $10 loss less $4 mandatory leaves $6. Stock worth $5 leaves $1 for line 9941.
  // At 99 cents, one cent more would let $5 of interest cover the loss.
  const f = (optional: string) => ({ ...loss('10.00', 'main'), method: 'cash',
    inventory: { purchasedValue: '4.00', fairMarketValue: '5.00', optional } });
  const more = ' With the cash method, you can also choose to add inventory to income, up to its market value. You deduct that amount next year.';
  expect(run(f('0.99'), interest('5.00'))).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'FARM_LOSS_CARRY', message: why + more }],
  });
  expect(estimate(f('1.00'), interest('5.00')).amount('23600')).toBe(0);
  expect(run(f('1.00'), interest('4.99'))).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'FARM_LOSS_CARRY', message: why }],
  });
});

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

const earlier = (restrictedFarmLosses: unknown) => ({ restrictedFarmLosses });
const field = 'restrictedFarmLosses.claimed';
test('T4002 prior balances, oldest first and T691 note 9', () => {
  expect(RESTRICTED_FARM_LOSS_QUESTIONS).toEqual({
    available: `How much do you have in unused restricted farm losses from before 2025?
- This is the part of a farm loss you could not deduct because farming was not your main source of income.
- Use the balance the CRA shows after earlier claims, carrybacks and expired losses. Keep a record for each year.
- Do not enter these losses in the ordinary non-capital loss section. If unsure, leave this blank and ask the CRA.`,
    claimed: `How much of your restricted farm losses do you want to deduct on line 25200?
- Use the oldest first. You can claim up to your unused balance or your net farming income on line 14100, whichever is less.
- Enter 0.00 if you have no farm profit, want to save the losses or are unsure.`,
    meetsConditions: `Can you confirm these points for the losses you want to claim? Answer no if unsure. You can answer no with a zero claim.
- These are my unused restricted farm losses from 2006 to 2024.
- I checked that they are still available and did not count them in any other claim.`,
    rentalOrResource: `Did any part of the losses you want to claim come from one of these? Leave this blank if unsure.
- Depreciation (capital cost allowance) or carrying charges, such as mortgage interest, on a rental or leasing property or a multiple-unit residential building.
- Depreciation or carrying charges on a certified feature film or certified production.
- Resource expenditures or depletion allowances.
- Answer no if the only depreciation was on ordinary business equipment, such as a tractor, a laptop or shop fixtures you used yourself.`,
  });
  const { restrictedFarmLosses, ...old } = base;
  for (const entry of [restrictedFarmLosses, claim(z), { ...claim(z, z, false), rentalOrResource: false }]) {
    expect(run(null, earlier(entry))).toEqual(calculateReturn(old, files));
  }
  expect(run(profit('1.00'), earlier(claim('0.01', '1.00', false)))).toEqual({
    status: 'unsupported', reasons: [{ code: 'RESTRICTED_FARM_LOSS_CONDITIONS', field: 'restrictedFarmLosses.meetsConditions',
      cra: 'Guide T4002, Chapter 5 and T1 line 25200', message: 'Check your unused restricted farm losses with the CRA. Confirm the years and the balance or enter 0.00 to continue without this claim.' }],
  });
  for (const key of ['claimed', 'available', 'meetsConditions', 'rentalOrResource', 'private-entry']) {
    const a = run(null, earlier({ ...claim(z), [key]: 'private-entry' }));
    expect(a).toMatchObject({ status: 'invalid', problems: [{ field: key === 'private-entry' ? 'restrictedFarmLosses' : 'restrictedFarmLosses.' + key }] });
    expect(JSON.stringify(a)).not.toContain('private-entry');
  }
  for (const value of ['-0.01', '90071992547409.92', null, undefined, 1]) {
    expect(run(null, earlier({ ...claim(z), claimed: value }))).toMatchObject({ status: 'invalid', problems: [{ field }] });
  }
});

test('prior restricted losses stop at both the CRA balance and this year’s positive 14100', () => {
  // A $1 balance and $1 farm income allow 99 cents or a dollar. Neither allows $1.01.
  for (const value of ['0.99', '1.00']) {
    expect(estimate(profit('1.00'), earlier(claim(value, '1.00'))).amount('25200')).toBe(parseDollars(value));
  }
  expect(run(profit('2.00'), earlier(claim('1.01', '1.00')))).toEqual({ status: 'invalid', problems: [{
    field, message: 'The claim exceeds your unused restricted farm losses. Check your CRA balance.',
  }] });
  for (const f of [null, profit('1.00'), { ...profit('1.00'), expenses: { 9811: '1.00' } }, loss('9200.00'), loss('1.00', 'main')]) {
    expect(run(f, { ...interest('6000.00'), ...earlier(claim('1.01')) })).toEqual({
      status: 'invalid', problems: [{ field, message: 'Your restricted farm loss claim cannot exceed your net farming income on line 14100. Reduce the claim. Enter zero if you had no farm profit in 2025.' }],
    });
  }
  // Together at the safe cent limit or one cent over. T1A excludes 25200.
  const a = earlier(claim('0.01'));
  expect(estimate(profit('1.00'), { ...a, nonCapitalLosses: claim('90071992547409.90') }).amount('25200')).toBe(Number.MAX_SAFE_INTEGER);
  expect(run(profit('1.00'), { ...a, nonCapitalLosses: claim(max) })).toEqual({ status: 'invalid', problems: [{
    field, message: 'The deductions on lines 25000, 25200 and 25300 are too large together. Check the entries.',
  }] });
  // A negative actual 9946 cannot mask one cent too much on T1 row 21.
  expect(run(loss(max), { t5Slips: [{ box13: max, box18: '0.02', hasOtherBoxesOrCodes: false }] }))
    .toMatchObject({ status: 'invalid', problems: [{ field: 'capitalGains' }] });
});

test('one line 25200 adds both claims with separate limits and sources', () => {
  // $1,500 farm profit + $29,500 interest. $400 ordinary + $600 restricted reduces taxable income to $30,000.
  // Same first brackets and basic credits as above, saving $250 on the balance.
  const f = profit('1500.00');
  const changes = { ...interest('29500.00'), ...earlier(claim('600.00', '700.00')) };
  const a = estimate(f, { ...changes, nonCapitalLosses: claim('400.00', '500.00') });
  const working = 'You chose $600.00 in restricted farm losses. The limit is the lesser of your unused balance ($700.00) and line 14100 ($1,500.00).';
  const sources = (key: string) => ['claimed', 'available', 'meetsConditions'].map(id => ({ kind: 'input', name: key + '.' + id }));
  const basis = [...sources('restrictedFarmLosses'), { kind: 'line', ref: { form: 'T1', line: '14100' } }];
  const row = { ref: { form: 'T1', line: '25200' }, label: 'Non-capital losses of other years' };
  expect(a.row('25200')).toEqual({ ...row, value: { kind: 'money', amount: 100000 },
    working: 'You chose $400.00 from your unused non-capital losses of $500.00. ' + working,
    basis: [...sources('nonCapitalLosses'), ...basis] });
  expect(estimate(f, changes).row('25200')).toEqual({ ...row, value: { kind: 'money', amount: 60000 }, working, basis });
  expect([a.amount('23600'), a.amount('25700'), a.amount('26000')]).toEqual([3100000, 100000, 3000000]);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 311473 });
  expect(estimate(f, interest('29500.00')).outcome).toEqual({ kind: 'balanceOwing', amount: 336473 });
  expect(a.note('RESTRICTED_FARM_LOSS_CARRYFORWARD')).toBe('Keep your unused restricted farm losses by year. The deduction in any year cannot be more than your net farming income for that year. If you sell farmland, check Guide T4002, Chapter 5. They may reduce your capital gain. Check with the CRA before a loss expires.');
  expect(a.note('RESTRICTED_FARM_LOSS_ROOM')).toBe('You have farm profit, taxable income and unused restricted farm losses. You can choose to claim more on line 25200.');
});

test('loss reminders distinguish no tax, no room and a choice to leave the balance', () => {
  const reminder = ' A claim can still change unused tuition or the credits your spouse or common-law partner can use.';
  const key = 'RESTRICTED_FARM_LOSS_ZERO_TAX';
  expect(estimate(null, earlier(claim(z, '1.00', false))).note('RESTRICTED_FARM_LOSS_UNCONFIRMED')).toBe('You claimed no restricted farm losses. Check the balance and expiry with the CRA before claiming any.');
  expect(estimate(profit('1.00'), earlier(claim(z, '1.00'))).note(key))
    .toBe('Your federal and Saskatchewan income tax is already zero. A claim would not lower it.' + reminder);
  const a = estimate(profit('1.00'), { ...earlier(claim('1.00', '2.00')), nonCapitalLosses: claim(z, '1.00', false) });
  expect(a.note('RESTRICTED_FARM_LOSS_ROOM')).toBeUndefined();
  expect(a.note('NON_CAPITAL_LOSS_UNCONFIRMED')).toBe('You claimed no ordinary non-capital losses. Keep your records for each year and check the loss type and expiry with the CRA before claiming it.');
  expect(a.note(key)).toBe('Your federal and Saskatchewan income tax would be zero without this restricted farm loss claim. You could save it for a later year.' + reminder);
  // Profit $1,000 + interest $16,000 before 25200. Removing the $1,000 creates federal tax.
  const b = { ...earlier(claim('1000.00')), ...interest('16000.00') };
  expect(estimate(profit('1000.00'), b).note(key)).toBe('Your federal and Saskatchewan income tax is zero. You could save restricted farm losses for another year if a smaller claim gives the same result.' + reminder);
  expect(estimate(profit('1000.00'), { ...b, nonCapitalLosses: claim('1.00') }).note('NON_CAPITAL_LOSS_ZERO_TAX'))
    .toBe('Your federal and Saskatchewan income tax would be zero even without the ordinary loss claim on line 25200. You could save these losses until they expire.' + reminder);
  expect(estimate(profit('1.00'), { ...earlier(claim('1.00')), nonCapitalLosses: claim('1.00') })
    .note('RESTRICTED_FARM_LOSS_EXCESS')).toBe('Part of your restricted farm loss claim gives no further reduction in taxable income. A smaller claim can save that part for later.');
});

test('T691 adds back only the uncertain part of 25200 at row 41', () => {
  // Over age 70, no CPP. $400,000 profit with no age amount. At $187,315.88 claimed,
  // Part 2 tax = 36,495.57 + 29% × (212,684.12 − 177,882) − 2,108.01 = 44,480.17.
  // Fully restored on 41, 20.5% × (400,000 − 177,882) − 1,054.01 = 44,480.18.
  const f = profit('400000.00');
  const senior = { birthYear: 1950 };
  const full = claim('187315.88');
  for (const answer of [{}, { rentalOrResource: true }, { rentalOrResource: null }]) {
    expect(run(f, { ...senior, ...earlier({ ...full, ...answer }) })).toEqual({ status: 'unsupported', reasons: [{
      code: 'NON_CAPITAL_LOSS_MINIMUM_TAX', field: 'restrictedFarmLosses.rentalOrResource', cra: 'Form T691 row 41; T1 line 41700',
      message: 'Alternative minimum tax may apply. Check whether any losses you claimed on line 25200 came from rental or leasing property, certified films, resource expenditures or depletion allowances. Answer no for each claim where none did. If unsure, check Form T691 or leave out the affected claim.',
    }] });
  }
  expect(estimate(f, { ...senior, ...earlier({ ...full, rentalOrResource: false }) }).amount('42000')).toBe(4448017);
  // Only $100,000 uncertain. Row 50 is $87,315.88, row 80 half of that. Reversing the sources also clears the check.
  const certain = { ...claim('87315.88'), rentalOrResource: false };
  const uncertain = claim('100000.00');
  for (const [ordinary, restricted] of [[certain, uncertain], [uncertain, certain]] as const) {
    const a = estimate(f, { ...senior, nonCapitalLosses: ordinary, ...earlier(restricted) });
    expect(checkMinimumTax(a.draft, rates, false, ZERO, ZERO, parseDollars('100000.00')).part1)
      .toMatchObject({ 1: 21268412, 41: 10000000, 48: 18731588, 49: 10000000, 50: 8731588, 80: 4365794 });
  }
  // Both uncertain amounts together must still stop. At $311,895.81 even the half add-back exceeds regular tax.
  expect(run(f, { ...senior, nonCapitalLosses: uncertain, ...earlier(claim('87315.88')) }))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'NON_CAPITAL_LOSS_MINIMUM_TAX' }] });
  expect(run(f, { ...senior, ...earlier(claim('311895.81')) }))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED' }] });
});

test('line 15000 uses the restricted deduction even when the actual loss would hide an overflow', () => {
  // $17,500.01 interest less the capped deduction leaves one cent before adding the maximum T5007 amount.
  const income = (noSlip: string) => ({ ...interest(noSlip), t5007Slips: [{ box10: max, box11NeedsReview: false }] });
  const f = loss('50000.00');
  expect(estimate(f, income('17500.00')).amount('15000')).toBe(Number.MAX_SAFE_INTEGER);
  expect(run(f, income('17500.01'))).toEqual({ status: 'invalid', problems: [{
    field: 't5007Slips[0].box10', message: 'These amounts make a total too large to calculate safely. Check the entries.',
  }] });
});

test('T691 overflow on an earlier restricted loss identifies its own field', () => {
  // The gain on T5 box 18 adds one cent to 12700, then T691 row 23 restores the other cent.
  // Farm income of two cents and interest of MAX - 3 leave row 44 one cent over MAX at the full adjustment.
  const pay = { t5Slips: [{ box13: '90071992547409.88', box18: '0.02', hasOtherBoxesOrCodes: false }] };
  const prior = claim('0.02');
  const a = estimate(profit('0.02'), { ...pay, ...earlier({ ...prior, rentalOrResource: false }) });
  expect(checkMinimumTax(a.draft, rates, false).part1[82]).toBe(Number.MAX_SAFE_INTEGER);
  expect(run(profit('0.02'), { ...pay, ...earlier(prior) })).toEqual({ status: 'invalid', problems: [{
    field, message: 'The claim and other amounts make the minimum tax calculation too large. Check the entries.',
  }] });
});

test.each([['9900.01', 7129999], ['9900.00', 7130000], ['9899.99', 7130001]] as const)(
  'Schedule 8 Part 5 row 33 compares capped employment pay less the farm loss of %s with B', (value, combined) => {
    // $81,200 less the loss. Only a result above $71,300 uses rows 34–41.
    // The full CPP2 paid gives $396 ÷ 4% = $9,900, leaving zero room on row 36.
    const a = estimate(loss(value, 'main'), { t4Slips: [{ ...job, box14: '90000.00', box26: '81200.00', box16: '4034.10', box16A: '396.00' }] });
    const part = (id: string) => a.amount(id, 'S8', 'Part 5');
    expect([part('1'), part('30'), part('33'), part('42')]).toEqual([-parseDollars(value), 0, combined, 0]);
    if (combined > 7130000) expect([part('36'), part('41')]).toEqual([0, -989999]);
    else expect(a.result.lines.some(l => l.ref.form === 'S8' && l.ref.part === 'Part 5' && l.ref.line === '34')).toBe(false);
    expect([a.amount('30800'), a.amount('22215')]).toEqual([335610, 107400]);
    for (const line of ['22200', '31000', '42100', '44800']) expect(a.row(line)).toBeUndefined();
  });

test('Part 5 note 2 prorates the deductible loss, including a negative half cent', () => {
  // Restricted deduction = 2500 + 50% × 0.02. Six months give -1250.005 rounded to -1250.01.
  const a = estimate(loss('2500.02'), { birthYear: 2007, birthMonth: 6, t4Slips: [job] });
  expect(['1', '4', '22', '30', '31', '33', '42'].map(id => a.amount(id, 'S8', 'Part 5')))
    .toEqual([-125001, -125001, -125001, 0, -125001, 324999, 0]);
});
