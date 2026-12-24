// Invented entries. Expected amounts are from the 2025 T2125, Schedule 8, T1, SK428 and cited worksheets.
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { selfEmploymentConditionsQuestion } from '../../engine/input/sections/selfEmployment';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates } from './federal/helpers';

const files = { federal: rates, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const z = '0.00';
const max = '90071992547409.91';
type Changes = Record<string, unknown>;
const stock = { openingInventory: z, purchases: z, directWages: z, subcontracts: z, otherCosts: z, closingInventory: z };
const home = { heat: z, electricity: z, insurance: z, maintenance: z, mortgageInterest: z, propertyTaxes: z, other: z, personalPart: z, carriedForward: z };
const expenses = { advertising: z, meals: z, badDebts: z, insurance: z, interestAndBankCharges: z, taxesLicencesMemberships: z,
  office: z, supplies: z, professionalFees: z, management: z, rent: z, repairs: z, salaries: z, propertyTaxes: z, travel: z, utilities: z, fuel: z, delivery: z, other: z };
const business = (sales = z, costs: Changes = {}, fields: Changes = {}) => ({
  kind: 'business', sales, otherIncome: z, expenses: { ...expenses, ...costs }, goodsSold: null, homeOffice: null, meetsConditions: true, ...fields,
});
const entries = (selfEmployment: unknown, changes: Changes = {}) => ({ ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6,
  maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true, questions, selfEmployment, ...changes });
const t4 = (box14: string, box16: string, box16A = z, changes: Changes = {}) => ({
  box10: 'SK', box14, box16, box16A, box18: null, box20: null, box22: null, box24: z, box26: box14,
  box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false, ...changes,
});
const slip = (boxes: Changes) => ({ hasOtherBoxes: false, ...boxes });
const interest = (noSlip: string) => ({ otherInterest: { noSlip, creditedNotReceived: z, onTaxRefund: z } });
const run = (self: unknown, changes?: Changes) => calculateReturn(entries(self, changes), files);
function estimate(self: unknown, changes?: Changes) {
  const answer = run(self, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1', part?: string) => moneyAt(answer.result, part ? { form, line, part } : { form, line });
  const cpp = (line: string, part = 'Part 5') => amount(line, 'S8', part);
  const absent = (line: string, form: FormId = 'T1', part?: string) =>
    expect(answer.result.lines.some(r => r.ref.form === form && r.ref.line === line && r.ref.part === part)).toBe(false);
  return { ...answer, amount, cpp, absent };
}

test('null, blank boxes and all-zero groups have no effect, even with false answers', () => {
  expect(run(business(z, {}, { goodsSold: stock, homeOffice: home, meetsConditions: false }),
    { t4aSlips: [slip({ box020: null, box048: z })] })).toEqual(run(null));
  expect(run(undefined)).toMatchObject({ status: 'invalid', problems: [{ field: 'selfEmployment' }] });
});
test.each(['kind', 'sales', 'otherIncome', 'expenses', 'homeOffice', 'goodsSold', 'meetsConditions'])('missing %s is a field error', key => {
  const raw: Changes = business();
  delete raw[key];
  expect(run(raw)).toMatchObject({ status: 'invalid', problems: [{ field: 'selfEmployment.' + key }] });
});
test.each([['expenses', expenses], ['goodsSold', stock], ['homeOffice', home]] as const)('checks every %s field', (group, fields) => {
  for (const key of Object.keys(fields)) {
    for (const value of [undefined, null, '-0.01', 'private-string', 100]) {
      const answer = run(business(z, {}, { [group]: { ...fields, [key]: value } }));
      expect(answer).toMatchObject({ status: 'invalid', problems: [{ field: 'selfEmployment.' + group + '.' + key }] });
      expect(JSON.stringify(answer)).not.toContain('private-string');
    }
  }
});
test.each([
  business('private-string'), business(z, {}, { kind: 'private-string' }), business(z, { 'private-string': z }),
  business(z, {}, { kind: 'professional', goodsSold: stock }), business(z, {}, { kind: 'commission', goodsSold: stock }),
  business(z, {}, { homeOffice: { ...home, heat: '1.00', personalPart: '1.01', carriedForward: '100.00' } }),
  business(max, {}, { otherIncome: '0.01' }), business(z, { insurance: max, rent: '0.01' }),
  business(max, {}, { goodsSold: { ...stock, closingInventory: '0.01' } }),
  business(z, {}, { goodsSold: { ...stock, openingInventory: max, purchases: '0.01' } }),
  business(z, { rent: max }, { goodsSold: { ...stock, purchases: '0.01' } }),
  business(z, {}, { homeOffice: { ...home, heat: max, electricity: '0.01' } }),
  business(z, {}, { homeOffice: { ...home, heat: max, carriedForward: '0.01' } }),
].map(self => [self] as const))('invalid combinations and unsafe subtotals have no number %#', self => {
  const answer = run(self);
  expect(answer.status).toBe('invalid');
  expect(JSON.stringify(answer)).not.toMatch(/private-string|90071992547409|outcome|result/);
});
test('guards row 21, row 28, line 15000 and Schedule 8 separately', () => {
  const one = '0.01';
  const gains = { capitalGains: { meetsConditions: true, dispositions: [{ type: 'shares', proceeds: '1.02', adjustedCostBase: '1.00', outlaysAndExpenses: z }] } };
  for (const answer of [
    run(business(max), interest(one)), run(business(max), gains),
    run(business(max), { t5007Slips: [{ box10: one, box11NeedsReview: false }] }),
    run(business(z, { office: one }), { ...interest(max), t4aSlips: [slip({ box028: one })] }),
    run(business(max), { t4Slips: [t4(z, z, z, { box26: one })] }),
    run(business('5000.00'), { t4Slips: [t4('4500.00', max)] }),
    run(business('5000.00'), { t4Slips: [t4('4500.00', max, one)] }),
  ]) expect(answer.status).toBe('invalid');
  // The limit is on each printed total. Gross alone is not added to line 15000.
  expect(estimate(business(max, { office: max }), interest(one)).amount('15000')).toBe(1);
});
test('scope, unconfirmed amounts and mismatched or oversized slip totals are refused without an estimate', () => {
  const fees = { t4aSlips: [slip({ box048: '1.00' })] };
  for (const [answer, code] of [
    [run(null, { questions: { ...questions, selfEmployment: true } }), 'SELF_EMPLOYMENT'],
    [run(business('1.00', {}, { meetsConditions: false }), fees), 'BUSINESS_CONDITIONS'],
    [run(business(z, { meals: '1.00' }, { meetsConditions: false })), 'BUSINESS_CONDITIONS'],
    [run(null, fees), 'T4A_048_SALES'],
    [run(business('1.00', {}, { kind: 'commission' }), fees), 'T4A_048_SALES'],
    [run(business('0.99', {}, { otherIncome: '1.00' }), fees), 'T4A_048_SALES'],
    [run(business('1.00'), { t4aSlips: [slip({ box020: '1.00' })] }), 'T4A_020_SALES'],
    [run(business('1.00', {}, { kind: 'commission' }), { t4aSlips: [slip({ box020: '1.00' }), slip({ box020: '0.01' })] }), 'T4A_020_SALES'],
  ] as const) {
    expect(answer).toMatchObject({ status: 'unsupported', reasons: [{ code }] });
    expect(answer).not.toHaveProperty('result');
  }
});
test.each(['box020', 'box048'])('invalid %s never echoes the entry', box => {
  const answer = run(null, { t4aSlips: [slip({ [box]: 'private-string' })] });
  expect(answer).toMatchObject({ status: 'invalid', problems: [{ field: 't4aSlips[0].' + box }] });
  expect(JSON.stringify(answer)).not.toContain('private-string');
});
test.each([
  ['business', '13499', '13500', 'box048'], ['professional', '13699', '13700', 'box048'], ['commission', '13899', '13900', 'box020'],
])('%s counts fees once, counts withholding and leaves box 028 on 13000', (kind, gross, net, box) => {
  // 4500 + 50 - 50 = 4500. Part 4: 1000 × (9.9% + 2%) = 119. Tax before CPP is zero.
  const a = estimate(business('4500.00', { rent: '50.00' }, { kind, otherIncome: '50.00' }), {
    t4aSlips: [slip({ [box]: '2000.00', box022: '120.00' }), slip({ [box]: '2500.00', box028: '5.00' })],
  });
  expect([a.amount(gross), a.amount(net), a.amount('13000'), a.amount('15000'), a.amount('43700')]).toEqual([455000, 450000, 500, 450500, 12000]);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 100 });
  expect(a.checklist).toEqual(expect.arrayContaining([
    expect.objectContaining({ message: 'File your 2025 return by June 15, 2026. Pay any balance by April 30, 2026.' }),
    expect.objectContaining({ message: 'This estimate leaves out capital cost allowance (CCA) and motor vehicle expenses. You may choose to claim no CCA. Check whether claiming eligible costs would reduce your tax.' }),
  ]));
});
test.each([['0.01', 1], ['0.02', 1], ['0.03', 2]])('8523 halves actual cost %s once', (meals, allowed) => {
  expect(estimate(business('10.00', { meals })).amount('8523', 'T2125')).toBe(allowed);
});
test.each([['0.99', 99, 0], ['1.00', 100, 0], ['1.01', 100, 1]])('7M %s against 7N of one dollar', (heat, claim, carry) => {
  const a = estimate(business('1.00', {}, { homeOffice: { ...home, heat } }));
  expect([a.amount('9945', 'T2125'), a.amount('7O', 'T2125'), a.amount('13500')]).toEqual([claim, carry, 100 - Number(claim)]);
  expect(a.checklist.filter(i => i.code === 'BUSINESS_HOME_CARRYFORWARD').map(i => i.message)).toEqual(carry
    ? ['Keep a record of $0.01 in unused business-use-of-home expenses. You can carry them forward for this business if your workspace still qualifies.'] : []);
});
test('inventory can appreciate and a personal share can use all current costs', () => {
  // 3V = 20, closing FMV 25. Row 8518 = -5. 7J = 0, 7L = 2. Net 5 - 2.
  const a = estimate(business(z, {}, { goodsSold: { ...stock, purchases: '20.00', closingInventory: '25.00' },
    homeOffice: { ...home, heat: '1.00', personalPart: '1.00', carriedForward: '2.00' } }));
  expect([a.amount('8518', 'T2125'), a.amount('13500')]).toEqual([-500, 300]);
});
test('T1A Part 2 catches loss carryovers before and after deductions and 25000', () => {
  const loss = business(z, { insurance: '10.00' }, { homeOffice: { ...home, heat: '2.00' } });
  const a = estimate(loss, interest('10.00'));
  expect([a.amount('7N', 'T2125'), a.amount('7O', 'T2125'), a.amount('27'), a.amount('15000')]).toEqual([0, 200, -1000, 0]);
  // Exactly covered leaves C = F. One more cent of loss, deduction or excluded benefits makes G positive.
  for (const changes of [interest('9.99'), { ...interest('9.99'), t5007Slips: [{ box10: '0.01', box11NeedsReview: false }] },
    { ...interest('10.00'), otherDues: { amount: '0.01', meetsConditions: true } }]) {
    expect(run(loss, changes)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'BUSINESS_LOSS_CARRY' }] });
  }
});

test.each([
  ['3499.99', 0, 0, 0], ['3500.00', 0, 0, 0], ['3500.01', 0, 0, 0], ['3500.05', 0, 0, 0], ['3500.06', 1, 1, 1],
  ['4500.00', 11900, 4950, 6950],
  ['71299.99', 806820, 335610, 471210], ['71300.00', 806820, 335610, 471210], ['71300.01', 806820, 335610, 471210],
  ['71300.07', 806821, 335610, 471211], ['81199.99', 886020, 335610, 550410], ['81200.00', 886020, 335610, 550410],
  ['81200.01', 886020, 335610, 550410],
] as const)('Part 4 exemptions, ceilings and cent rounding at %s', (sales, due, base, deduction) => {
  // 9.9% plus 2% on at most 67800 above 3500. 8% on next 9900. Half the rounded base also enters row 17.
  const a = estimate(business(sales));
  expect([a.amount('42100'), a.amount('31000'), a.amount('58280', 'SK428'), a.amount('22200')]).toEqual([due, base, base, deduction]);
  for (const line of ['22215', '30800', '44800']) a.absent(line);
  if (sales === '4500.00') expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
});
test.each([[2008, 1, 0, 0], [2007, 12, 0, 0], [2007, 6, 6, 443010], [2006, 12, 12, 886020]])(
  'Schedule 8 Part 2 and footnotes prorate for birth %i month %i', (birthYear, birthMonth, months, due) => {
    // 6 months: 40600 less 35650 gives 4950 for CPP2. 35650 less 1750 gives 33900 below CPP2.
    const a = estimate(business('81200.00'), { birthYear, birthMonth });
    expect([a.cpp('1', 'Part 4'), a.amount('42100')]).toEqual([8120000 * months / 12, due]);
    const mixed = estimate(business('81200.00'), { birthYear, birthMonth, t4Slips: [t4('1.00', z, z, { box26: z })] });
    expect(mixed.cpp('1')).toBe(8120000 * months / 12);
  });
test.each([['999.99', 0], ['1000.00', 0], ['1000.01', 1], ['1001.00', 100]] as const)(
  'Part 5 uses only unconsumed exemption at %s', (sales, contributory) => {
    // 3500 - 2500 = 1000. 22 - 29 is floored, zero goes to Part 3b.
    const a = estimate(business(sales), { t4Slips: [t4('2500.00', z)] });
    expect(a.cpp('30')).toBe(contributory);
    if (!contributory) { a.absent('43', 'S8', 'Part 5'); a.absent('22200'); a.absent('42100'); }
  });
test.each([['59.50', 11900, 6950, 0], ['99.00', 4000, 3000, 0], ['119.00', 0, 1000, 0], ['159.50', 0, 1000, 4050]] as const)(
  'Part 5 offsets CPP deducted %s and halves a negative row 49', (paid, due, deduction, refund) => {
    // T4 required 59.50. Business rows 43/44 = 99/20. 49 = 119 - twice overpayment.
    // For 39.50 surplus, A × 83.1933% = 32.86, 77 = 6.64. 88 = 16.64 + 10 + 3.36 = 30.
    const a = estimate(business('1000.00'), { t4Slips: [t4('4500.00', paid)] });
    expect(a.amount('22200')).toBe(deduction);
    expect(a.amount('31000')).toBe(4950);
    if (due) expect(a.amount('42100')).toBe(due); else a.absent('42100');
    if (refund) expect(a.amount('44800')).toBe(refund); else a.absent('44800');
    expect(a.outcome).toEqual(due ? { kind: 'balanceOwing', amount: due } : refund ? { kind: 'refund', amount: refund } : { kind: 'zero' });
  });

test('Part 5 remaps a CPP2 excess to a shortfall in both components, then only the rest offsets the bill', () => {
  // 59.50 required, 58.50 × 83.1933% = 48.67. Actual first = 9.83.
  // 1.50 excess covers 0.83 and 0.17 leaving 0.50. 119 - 2 × 0.50 = 118.
  const a = estimate(business('1000.00'), { t4Slips: [t4('4500.00', '58.50', '1.50')] });
  expect(['8','9','10','52','53','54','55','56','57','59','60','61','62','63','64','69','73','75','77','80','83','88'].map(k => a.cpp(k)))
    .toEqual([100,100,5950,83,0,83,4867,83,4950,17,0,17,983,17,1000,1000,50,42,8,4908,992,6900]);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11800 });
});
test('Part 5 remaps excess base and first to CPP2 and restores only what was available', () => {
  // 72300 T4 requires 4034.10 + 40. 5 over and 10 short gives 35 actual plus reallocation.
  // Printed factor gives 67799.989152 -> 67799.99, leaving 1 cent at row 30, 999.99 at 42.
  const a = estimate(business('1000.00'), { t4Slips: [t4('72300.00', '4039.10', '30.00')] });
  expect(['12','13','14','15','16','20','30','35','36','42','45','66','67','68','69','88'].map(k => a.cpp(k)))
    .toEqual([0,3000,1000,500,3500,6779999,1,87500,902500,99999,8000,1000,500,3500,71300,8000]);
  expect([a.amount('30800'), a.amount('22215'), a.amount('42100'), a.amount('58240', 'SK428')]).toEqual([335610,71300,8000,335610]);
  const draft = createDraft(2025);
  draft.lines.push(...a.result.lines);
  expect(checkMinimumTax(draft, rates).part1).toMatchObject({ 57: 8000, 58: 71300, 63: 79300, 80: 39650 });
});
test.each([['71299.99', 0], ['71300.00', 0], ['71300.01', 1], ['81200.00', 990000], ['81200.01', 990000]] as const)(
  'combined earnings %s cross B and D with T4 below exemption', (combined, cpp2) => {
    // T4 1000, business = combined less 1000. Row 25 = 2500. Row 28 consumes the unused exemption first.
    const sales = (BigInt(dollars(combined)) - 100000n).toString().replace(/(..)$/, '.$1');
    const a = estimate(business(sales), { t4Slips: [t4('1000.00', z)] });
    expect(a.cpp('25')).toBe(250000);
    expect(a.cpp('30')).toBe(combined === '71299.99' ? 6779999 : 6780000);
    expect(a.cpp('42')).toBe(cpp2);
  });
test.each(['81200.00', '90000.00'])('Part 5 at or above T4 maximum %s retains printed conversion and CPP2 ceiling', pay => {
  // 4034.10 × 16.80672 rounds to 67799.99. A cent of base earnings rounds to zero CPP.
  // 396 / 4% exhausts 9900. Part 3 surplus of 5 leaves 49 = -10, 50 = 5.
  const a = estimate(business('5000.00'), { t4Slips: [t4(pay, '4039.10', '396.00')] });
  expect([a.cpp('30'), a.cpp('42'), a.cpp('49'), a.amount('44800')]).toEqual([1, 0, -1000, 500]);
  a.absent('42100');
});
test('a business loss returns to Part 3a including all the overpayment', () => {
  const a = estimate(business(z, { badDebts: '50.00' }), { t4Slips: [t4('4500.00', '60.00')] });
  expect([a.cpp('4'), a.cpp('22'), a.cpp('30'), a.cpp('42'), a.amount('44800')]).toEqual([-5000, -5000, 0, 0, 50]);
  a.absent('43', 'S8', 'Part 5');
  expect(a.outcome).toEqual({ kind: 'refund', amount: 50 });
});
const canadaWorkersBenefit = { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: z, advancedDisability: z };
const medicalExpenses = { expenses: '1000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false };
test('Schedule 6 and D1 use profit before CPP while Schedule 9 and medical reduction use 23600', () => {
  // 4500 - 69.50 = 4430.50. CWB 1500 × 27%. Medical (1000 - 132.92) × 25%.
  // Schedule 9 limit 4430.50 × 75% = 3322.875. Credits 405 + 216.77 less CPP 119.
  const donations = { charities: '5000.00', governments: z, foreignUniversities: z, unitedNationsAndForeignCharities: z,
    ecologicalAndCultural: z, ecologicalFeb2014To2015: z };
  const a = estimate(business('4500.00'), { canadaWorkersBenefit, medicalExpenses, donations });
  expect([a.amount('3', 'Schedule 6'), a.amount('5', 'Schedule 6'), a.amount('15', 'Schedule 6'), a.amount('45300'), a.amount('45200'),
    a.amount('34000', 'Schedule 9')]).toEqual([450000,450000,443050,40500,21677,332288]);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 50277 });
  expect(a.result.lines.find(r => r.ref.form === 'Schedule 6' && r.ref.line === '3')).toEqual({
    ref: { form: 'Schedule 6', line: '3' }, label: 'Total self-employment income from lines 13500, 13700, 13900, 14100, and 14300 of the return (excluding losses) (2)',
    working: 'T1, line 27', value: { kind: 'money', amount: 450000 }, basis: [{ kind: 'line', ref: { form: 'T1', line: '27' } }],
  });
});
test('a loss reduces net income without reducing either earned-income test', () => {
  // 4390 employment less 390 business loss = 4000 net. CWB 1390 × 27%, medical (1000 - 120) × 25%.
  const a = estimate(business(z, { supplies: '390.00' }), { t4Slips: [t4('4390.00', z)], canadaWorkersBenefit, medicalExpenses });
  a.absent('3', 'Schedule 6');
  expect([a.amount('5', 'Schedule 6'), a.amount('45300'), a.amount('45200')]).toEqual([439000,37530,22000]);
});
test.each([['4389.99', false], ['4390.00', true], ['4390.01', true]] as const)('D1 p9 floors employment separately at %s', (sales, qualifies) => {
  const a = estimate(business(sales), { t4Slips: [t4('10.00', z, z, { box44: '11.00' })], medicalExpenses });
  expect(a.amount('45200') > 0).toBe(qualifies);
});
test('sufficient business profit qualifies even if every T4 dollar was wage-loss income', () => {
  const a = estimate(business('4500.00'), { t4Slips: [t4('3500.00', z)], medicalExpenses: { ...medicalExpenses, wageLossPlanIncome: true } });
  // No unused exemption. Business deduction 4500 × 6.95% = 312.75. (1000 - 230.62) × 25%.
  expect(a.amount('45200')).toBe(19235);
});
test.each([['76694.49', 0], ['76694.50', 0], ['76694.51', 0], ['76694.52', 1]] as const)('EI repayment at interest %s', (income, repayment) => {
  // 4500 + 1000 EI less 69.50 CPP + interest. 30% of two cents above 82125 rounds to one cent.
  const a = estimate(business('4500.00'), { ...interest(income), t4eSlips: [{ box7: '30%', box14: '1000.00', box15: '1000.00', hasStoppingBoxes: false }] });
  expect(a.amount('23500')).toBe(repayment);
  if (repayment) expect(a.amount('42200')).toBe(1); else a.absent('42200');
});
test('T2204 without an agreement excludes business earnings and premiums, even for a small T4', () => {
  const a = estimate(business('4500.00'), { t4Slips: [t4('1000.00', z, z, { box24: '1000.00', box18: '16.40' })] });
  // Row 7 is zero and all 16.40 can be refunded.
  expect(['1', '2', '5', '7', '15'].map(k => a.amount(k, 'T2204'))).toEqual([100000, 0, 0, 0, 1640]);
  expect(a.amount('45000')).toBe(1640);
});
test('Schedule 7 still uses the notice limit', () => {
  const rrsp = { unusedContributions: z, contributionsMar4ToDec31of2025: '1000.00', contributionsJan1ToMar2of2026: z,
    deductionLimit: '200.00', amountToDeduct: null };
  expect(estimate(business('4500.00'), { rrsp }).amount('23600')).toBe(423050);
});
test('T1-M row 28 uses only T4 pay less 22215 even with a separate business', () => {
  const movingExpenses = {
    oldHomeToNewWorkKm: '60', newHomeToNewWorkKm: '10', transportationAndStorage: '5000.00',
    travel: z, travelAccommodation: z, travelMeals: z, temporaryAccommodation: z, temporaryMeals: z, incidentalCosts: z,
    leaseCancellation: z, vacantHomeCosts: z, realEstateCommission: z, sellingLegalFees: z, advertising: z, otherSellingCosts: z,
    buyingLegalFees: z, transferTaxes: z, soldOldHomeBecauseOfMove: false, reimbursementNotInIncome: z, newWorkIncome: '4500.00',
    newWorkDeductions: z, meetsConditions: true,
  };
  const t4Slips = [t4('4500.00', '59.50')];
  const a = estimate(business('1000.00'), { t4Slips, movingExpenses });
  // 4500 - 10. Neither business profit nor 22200 belongs to this move.
  expect([a.amount('28', 'T1-M'), a.amount('21900')]).toEqual([449000,449000]);
  expect(run(business('1000.00'), { t4Slips, movingExpenses: { ...movingExpenses, meetsConditions: false } }))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'MOVING_CONDITIONS', message: expect.stringContaining('both a job and business') }] });
});
test.each([
  ['362707.26', '367137.76', 117293], ['362707.36', '367137.86', 117294], ['362707.38', '367137.88', 117295],
] as const)('T691 one cent below, at and above minimum tax with interest %s', (income, interestExpenses, gross) => {
  // Line 26000 = 4500 + interest - 69.50 - 22100 = 0. T691 row 80 = half of 22100 + 69.50.
  // Row 97 = (row 80 - 177882) × 20.5%. Row 98 = half of round(16178.50 × 14.5%) = 1172.94.
  const businessIncome = business('4500.00');
  const changes = { ...interest(income), investmentExpenses: { carryingCharges: z, interestExpenses, otherExpenses: z, meetsConditions: true } };
  if (gross > 117294) {
    const refused = run(businessIncome, changes);
    expect(refused).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED' }] });
    expect(refused).not.toHaveProperty('outcome');
    return;
  }
  const a = estimate(businessIncome, changes);
  const draft = createDraft(2025);
  draft.lines.push(...a.result.lines);
  expect(checkMinimumTax(draft, rates, false).part1).toMatchObject({ 1: 0, 57: 6950, 58: 0, 97: gross, 98: 117294, 103: 0 });
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
});

const fill = (group: Changes, value: string) => Object.fromEntries(Object.keys(group).map(k => [k, value]));
const full = business('4500.00', fill(expenses, '1.00'), {
  otherIncome: '100.00', goodsSold: fill(stock, '2.00'), homeOffice: fill(home, '3.00'),
});

test('T4002 chapters 1–3, T4A p2 and T2125 Parts 3–7, complete applicable questions', () => {
  const ask = (self: unknown, boxes: Changes = {}) => {
    const checked = checkInput(entries(self, { t4aSlips: [slip(boxes)] }));
    if (checked.status !== 'supported' || !checked.input.selfEmployment) throw new Error(JSON.stringify(checked));
    return selfEmploymentConditionsQuestion(checked.input.selfEmployment, checked.input.t4aSlips);
  };
  const basic = `Are these statements true? Answer no if any applicable statement is false or you are unsure. Check Guide T4002.
- I am the sole owner of one unincorporated business. I intend to earn a profit and have evidence of that.
- I counted income when earned and costs when incurred, even if payment came later.
- I included all sales, fees or commissions on line 8000 after removing GST/HST, provincial sales tax, returns, allowances, discounts and GST/HST adjustments.`;
  expect(ask(business('1.00', {}, { goodsSold: stock, homeOffice: home }), { box048: z })).toBe(basic);
  const fees = '\n- I already included the full amount of every T4A box 048 in sales before GST/HST.';
  expect(ask(business('2.00', {}, { kind: 'professional' }), { box048: '1.00' })).toBe(
    basic + '\n- I accounted for work in progress under Guide T4002, Chapter 2.' + fees);
  expect(ask(business('2.00', {}, { kind: 'commission' }), { box020: '1.00' })).toBe(
    basic.replace('I counted income when earned and costs when incurred, even if payment came later.',
      'I earned commissions on my own account. I used either cash or accrual consistently for income and costs.') +
    '\n- I already included the full amount of every T4A box 020 in sales before GST/HST.');
  const costs = `
- I counted each cost once. I used only reasonable costs to earn business income, with the timing and limits in Guide T4002.
- I excluded capital costs and any GST/HST remitted or claimed as an input tax credit.
- I entered only the business share outside Part 7. I kept any home workspace costs in Part 7.`;
  const checks = [
    'I checked Canadian content and ownership rules where required. They do not apply to foreign websites.\n- I left out foreign broadcasts aimed mainly at Canada and limited periodical ads as Guide T4002 requires.',
    `I entered the full business cost of meals and entertainment, including travel meals. It was reasonable in the circumstances.
- The usual 50% limit applies to all of it. I checked the exceptions in Guide T4002, line 8523.
- I checked any meals sold to customers, billed separately, included in employee income or provided at special work sites or camps.
- I checked any staff events, charity events, conventions, long-haul trips and special food costs for couriers or rickshaw drivers.`,
    'I included each debt in income and determined in 2025 that it was a bad debt.',
    'I included only deductible business premiums. I checked any life insurance used as loan collateral.',
    `I included only deductible business interest and bank charges. I left out loan principal, personal borrowing and capitalized interest.
- I spread any rate reduction fees and early repayment charges over the remaining original term.
- I checked the limits and timing for any loan fees, policy loans and vacant land under Guide T4002, line 8710.`,
    'I included only eligible business taxes, licences, dues and subscriptions. I excluded clubs mainly for dining, recreation or sports.',
    'Office costs are small items such as stamps. I left out furniture and equipment.',
    'I used the supplies to provide goods or services.',
    'I used outside professional services for the business. I left out capital purchases and tax objections or appeals.',
    'Management and administration costs were for running the business.',
    'Rent was for property used in the business outside my home.',
    'I included labour and materials for minor repairs and maintenance. I left out improvements and my own labour.',
    'I included only employee pay, benefits and eligible employer contributions. I left out my own pay and drawings.',
    'Property taxes were for business property outside my home.',
    'I travelled to earn business income. I left meals and entertainment out of travel costs.',
    'I used these utilities for the business. I excluded the basic home phone charge and personal calls.',
    'I used this fuel for the business. I left out motor vehicle fuel.',
    'Delivery, freight and express costs were for the business and are outside the cost of goods sold.',
    'I used line 9270 only for eligible costs with no separate line. I applied the limits in Guide T4002 for each cost.',
  ];
  Object.keys(expenses).forEach((key, i) => expect(ask(business('1.00', { [key]: '1.00' }))).toBe(basic + costs + '\n- ' + checks[i]));
  const workspace = '\n- My workspace is my main place of business. If it is not, I use it exclusively to earn business income and regularly meet clients, customers or patients there on an ongoing basis.';
  const carry = '\n- I brought forward only unused eligible home costs from this business for 2024.';
  expect(ask(business('1.00', {}, { homeOffice: { ...home, carriedForward: '1.00' } }))).toBe(basic + costs + workspace + carry);
  expect(ask(full, { box048: '1.00' })).toBe(basic + fees + `
- I used line 8230 for other business income, including any bad debts recovered. I first applied any assistance against related costs as Guide T4002 requires.` + costs + `
- I counted any raw materials, goods in process and finished goods using a consistent inventory method allowed by Guide T4002.
- Opening inventory matches last year’s closing inventory or is zero in my first year.
- I removed any returns, allowances, discounts and goods taken for personal use from purchases.
- Direct wages cover employees making the goods. I excluded my pay and withdrawals.
- Subcontracts cover outside help with the goods I sell.
- Other costs relate directly to the goods I sell.
- ` + checks.join('\n- ') + workspace + `
- I entered home costs before personal use. I calculated the personal part on a reasonable basis such as floor area.
- For shared rooms I allowed only the business hours out of each day. I adjusted for any part weeks or years.
- I left mortgage principal out of mortgage interest.
- Other home costs, such as rent, relate to the workspace.` + carry);
});
