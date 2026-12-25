// Invented entries. Expected values are worked from T2042 E (25) and the forms named below.
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates } from './federal/helpers';

const files = { federal: rates, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
type Fields = Record<string, unknown>;
const z = '0.00';
const max = '90071992547409.91';
const home = { heat: z, electricity: z, insurance: z, maintenance: z, mortgageInterest: z, propertyTaxes: z,
  other: z, personalPart: z, carriedForward: z };
const farm = (wheat = z, changes: Fields = {}) => ({ agriPrograms: false, method: 'cash', income: { 9371: wheat },
  expenses: {}, inventory: null, homeOffice: null, meetsConditions: true, ...changes });
const stock = (purchasedValue = z, fairMarketValue = purchasedValue, optional = z) => ({ purchasedValue, fairMarketValue, optional });
const entries = (farming: unknown, changes: Fields = {}) => ({ ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6,
  maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true, questions, farming, ...changes });
const run = (farming: unknown, changes?: Fields) => calculateReturn(entries(farming, changes), files);
function estimate(farming: unknown, changes?: Fields) {
  const answer = run(farming, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T2042', part?: string) => moneyAt(answer.result, part ? { form, line, part } : { form, line });
  const t1 = (line: string) => amount(line, 'T1');
  const note = (code: string) => answer.checklist.find(item => item.code === code);
  return { ...answer, amount, t1, note };
}

test('no farm, zeros and empty groups leave the whole return unchanged', () => {
  expect(run(farm(z, { income: { 9370: null, 9470: z }, expenses: { 9790: z }, homeOffice: home,
    inventory: stock(), meetsConditions: false }))).toEqual(run(null));
  expect(run(undefined)).toMatchObject({ status: 'invalid', problems: [{ field: 'farming' }] });
});
test.each(Object.keys(farm()))('missing farm answer %s is an entry error', key => {
  const entry: Fields = farm('1.00');
  delete entry[key];
  expect(run(entry)).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.' + key }] });
});
test.each([
  ['method', { method: 'invented-private' }], ['income', { income: { 'invented-private': '2.00' } }],
  ['income.9371', { income: { 9371: 'invented-private' } }], ['expenses.9811', { expenses: { 9811: '-1.00' } }],
  ['expenses', { expenses: { 9936: '10.00' } }], ['inventory.optional', { inventory: { ...stock(), optional: 1 } }],
  ['inventory.purchasedValue', { inventory: stock('1.01', '1.00') }],
  ['homeOffice.personalPart', { homeOffice: { ...home, heat: '1.00', personalPart: '1.01' } }],
] as const)('reject bad %s without repeating typed values', (field, fields) => {
  const a = run(farm('10.00', fields));
  expect(a).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.' + field }] });
  expect(JSON.stringify(a)).not.toContain('invented-private');
});
test('programs come first, even if other farm answers are stale', () => {
  for (const f of [{ agriPrograms: true }, { agriPrograms: true, income: 'invented-private' }]) {
    const a = run(f);
    expect(a).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_PROGRAMS', field: 'farming.agriPrograms',
      message: 'Saskatchewan individuals in either program generally need Form T1163 and Form T1164 for each additional farm. Use T1175 for depreciation and home expenses. Check Guide RC4060 or ask your program office which forms to use.' }] });
    expect(a).not.toHaveProperty('outcome');
  }
  expect(run(farm('0.01', { meetsConditions: false }))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_CONDITIONS' }] });
  for (const [key, code] of [['selfEmployment', 'SELF_EMPLOYMENT'], ['farmersFuelCharge', 'FARMERS_FUEL_CHARGE']] as const) {
    expect(run(farm('1.00'), { questions: { ...questions, [key]: true } })).toMatchObject({ status: 'unsupported', reasons: [{ code }] });
  }
});

test('accrual stock is already reflected, no cash-method adjustments', () => {
  const f = farm('0.01', { method: 'accrual' });
  expect(estimate(f).t1('14100')).toBe(1);
  for (const extra of [{ expenses: { 9937: '0.01' } }, { expenses: { 9938: '0.01' } }, { inventory: stock(z, '1.00', '0.01') }]) {
    expect(run({ ...f, ...extra })).toMatchObject({ status: 'invalid', problems: [{ field: 'farming' }] });
  }
  expect(run({ ...f, expenses: { 9811: '0.02' } })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_LOSS' }] });
});

test('T4002 ch 3, 9899 loss needs stock before the remaining loss can be judged', () => {
  // $10 of 2024 reversals and $5 paid, $5 earned. MIA is min($10, purchased value).
  const f = farm('5.00', { expenses: { 9937: '7.00', 9938: '3.00', 9664: '5.00' } });
  expect(run(f)).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.inventory' }] });
  for (const value of [z, '9.99']) {
    const a = run({ ...f, inventory: stock(value) });
    expect(a).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_LOSS',
      message: 'A farm loss remains after inventory adjustments. How much you can deduct depends on whether farming was your main source of income. Check Chapter 5 of Guide T4002 or ask the CRA before claiming the loss.' }] });
    expect(a).not.toHaveProperty('result');
  }
  for (const value of ['10.00', '10.01']) {
    const a = estimate({ ...f, inventory: stock(value) });
    expect([a.amount('9899'), a.amount('9942'), a.amount('4C'), a.t1('14100')]).toEqual([-1000, 1000, 0, 0]);
  }
  // $10 loss less $6 purchased stock. FMV $12 leaves at most $6 optional.
  const withChoice = (choice: string) => ({ ...f, inventory: stock('6.00', '12.00', choice) });
  expect(run(withChoice('3.99')).status).toBe('unsupported');
  for (const [choice, net] of [['4.00', 0], ['4.01', 1], ['5.99', 199], ['6.00', 200]] as const) {
    const a = estimate(withChoice(choice));
    expect([a.amount('9942'), a.amount('4C'), a.t1('14100')]).toEqual([600, net, net]);
    expect(a.note('FARM_INVENTORY')).toBeDefined();
  }
  expect(run(withChoice('6.01'))).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.inventory.optional' }] });
});
test('overflow on each printed subtotal and on total income is a field error', () => {
  for (const [field, changes] of [
    ['income', { income: { 9370: max, 9420: '0.01' } }], ['expenses', { expenses: { 9661: max, 9662: '0.01' } }],
    ['homeOffice', { homeOffice: { ...home, heat: max, electricity: '0.01' } }],
    ['homeOffice', { homeOffice: { ...home, heat: max, carriedForward: '0.01' } }],
    ['inventory', { inventory: stock(z, '0.01', '0.01') }],
  ] as const) expect(run(farm(max, changes))).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.' + field }] });
  expect(run(farm(max), { otherInterest: { noSlip: '0.01', creditedNotReceived: z, onTaxRefund: z } }))
    .toMatchObject({ status: 'invalid', problems: [{ field: 'farming' }] });
});

test('farm profit reaches Schedule 8, Schedule 6, medical supplement and both outcomes', () => {
  // 5,000 - 500 = 4,500. S8 Part 4: (4,500 - 3,500) × (9.9% + 2%) = 119.
  // 49.50 base credit and 69.50 deduction, no income tax. D1: 25% × (1,000 - 132.92).
  // CWB: 27% × 1,500. Refund = 405 + 216.77 - 119.
  const f = farm('5000.00', { expenses: { 9811: '500.00' } });
  const a = estimate(f);
  expect([a.t1('14099'), a.t1('14100'), a.t1('27'), a.t1('15000'), a.t1('22200'), a.t1('31000'), a.t1('42100')])
    .toEqual([500000, 450000, 450000, 450000, 6950, 4950, 11900]);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
  const b = estimate(f, {
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: z, advancedDisability: z },
    medicalExpenses: { expenses: '1000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false },
  });
  expect([b.amount('3', 'Schedule 6'), b.t1('23600'), b.t1('45300'), b.t1('45200')]).toEqual([450000, 443050, 40500, 21677]);
  expect(b.outcome).toEqual({ kind: 'refund', amount: 50277 });
});

test.each([
  ['362707.26', '367137.76', 117293], ['362707.36', '367137.86', 117294], ['362707.38', '367137.88', 117295],
] as const)('T691 one cent below, at and above minimum tax with interest %s', (noSlip, interestExpenses, gross) => {
  // Taxable income = 4500 + interest - 69.50 - 22100 = 0. No partnership loss.
  // Row 97 = (half of (22100 + 69.50) - 177882) × 20.5%. Row 98 = half of round(16178.50 × 14.5%).
  const changes = { otherInterest: { noSlip, creditedNotReceived: z, onTaxRefund: z },
    investmentExpenses: { carryingCharges: z, interestExpenses, otherExpenses: z, meetsConditions: true } };
  const f = farm('4500.00');
  if (gross > 117294) {
    const answer = run(f, changes);
    expect(answer).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED' }] });
    expect(answer).not.toHaveProperty('outcome');
    return;
  }
  const a = estimate(f, changes);
  const draft = createDraft(2025);
  draft.lines.push(...a.result.lines);
  expect(checkMinimumTax(draft, rates, false).part1).toMatchObject({ 1: 0, 8: 0, 11: 0, 57: 6950, 58: 0, 97: gross, 98: 117294, 103: 0 });
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
});

test('T929 row 4 counts profit and student row 5 recomputes CPP without taking the claim', () => {
  // 5,000 - 500 = 4,500 earned. CPP deduction 69.50. With 500 interest, net before
  // the claim is 4,930.50. One week adds min(430.50, 375) to 4,500 on row 11.
  const f = farm('5000.00', { expenses: { 9811: '500.00' } });
  for (const [schoolWeeks, claim] of [[0, 450000], [1, 487500]] as const) {
    const a = estimate(f, { disabilitySupports: { paid: '5000.00', reimbursed: z, schoolWeeks, meetsConditions: true, otherEarnedIncome: false },
      otherInterest: { noSlip: '500.00', creditedNotReceived: z, onTaxRefund: z } });
    expect(a.result.lines.find(r => r.ref.form === 'T929' && r.ref.line === '4')).toEqual({
      ref: { form: 'T929', line: '4' }, label: 'Enter your earned income', value: { kind: 'money', amount: 450000 },
      working: '$4,500.00 from employment, taxable awards and business profits. Exclude business losses',
      basis: [{ kind: 'line', ref: { form: 'T1', line: '14100' } }, { kind: 'input', name: 'disabilitySupports.otherEarnedIncome' }],
    });
    if (schoolWeeks) expect(a.amount('5', 'T929')).toBe(493050);
    expect([a.amount('12', 'T929'), a.t1('21500')]).toEqual([claim, claim]);
    const draft = createDraft(2025);
    draft.lines.push(...a.result.lines);
    expect(checkMinimumTax(draft, rates, false).part1[55]).toBe(claim);
  }
});

test('T778 includes the farm and Schedule 7 still uses the CRA limit', () => {
  // 2/3 × 4500 = 3000, under the child limit and expenses. Less 69.50 CPP and 200 RRSP.
  const a = estimate(farm('4500.00'), {
    dependentChildren: [{ netIncome: z, claim: 'none' }],
    childCare: { childrenBorn2019OrLater: 1, childrenBorn2009To2018: 0, expenses: '4000.00', otherPerson: null, meetsConditions: true },
    rrsp: { unusedContributions: z, contributionsMar4ToDec31of2025: '1000.00', contributionsJan1ToMar2of2026: z,
      deductionLimit: '200.00', amountToDeduct: null },
  });
  expect([a.amount('6', 'T778'), a.t1('21400'), a.t1('20800'), a.t1('23600')]).toEqual([300000, 300000, 20000, 123050]);
  expect(a.note('FARM_RRSP')?.message).toBe('Use your CRA deduction limit for 2025 on Schedule 7. Do not add this year’s farm profit to that limit.');
});

test('T1-M row 28 uses new job pay less 22215. Farm at the new location still stops', () => {
  // CPP Part 5: 4,500 job less 3,500 leaves 1,000. 1% = 10. Farm profit adds 119 payable.
  const movingExpenses = {
    oldHomeToNewWorkKm: '60', newHomeToNewWorkKm: '10', transportationAndStorage: '5000.00',
    travel: z, travelAccommodation: z, travelMeals: z, temporaryAccommodation: z, temporaryMeals: z, incidentalCosts: z,
    leaseCancellation: z, vacantHomeCosts: z, realEstateCommission: z, sellingLegalFees: z, advertising: z, otherSellingCosts: z,
    buyingLegalFees: z, transferTaxes: z, soldOldHomeBecauseOfMove: false, reimbursementNotInIncome: z, newWorkIncome: '4500.00',
    newWorkDeductions: z, meetsConditions: true,
  };
  const t4Slips = [{ box10: 'SK', box14: '4500.00', box16: '59.50', box16A: z, box18: null, box20: null, box22: null,
    box24: z, box26: '4500.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false }];
  const f = farm('1000.00');
  const a = estimate(f, { t4Slips, movingExpenses });
  expect([a.amount('28', 'T1-M'), a.t1('21900'), a.t1('42100')]).toEqual([449000, 449000, 11900]);
  expect(run(f, { t4Slips, movingExpenses: { ...movingExpenses, meetsConditions: false } }))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'MOVING_CONDITIONS' }] });
});
