// Invented entries. Expected amounts follow the printed 2025 forms, not return fixtures.
import { expectNegativeBasic } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { NO_ENTRIES } from '../../engine/input/sections';
import { QUESTIONS } from '../../engine/input/scope';
import { CWB_EXEMPT_QUESTION } from '../../engine/input/sections/canadaWorkersBenefit';
import { T4_AMOUNTS_HELP } from '../../engine/input/sections/t4';
import { WAGE_LOSS_QUESTION } from '../../engine/input/sections/wageLossReplacement';
import { costs } from '../../engine/input/sections/movingExpenses';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions };
const z = '0.00';
const max = '90071992547409.91';
const slip = (extra = {}) => ({
  box10: 'SK', box14: '50000.00', box16: null, box16A: null, box18: null, box20: null, box22: '7800.00',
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
const source = (form: string, line: string) => ({ kind: 'line', ref: { form, line } });
const line = (form: string, id: string, amount: number, label: string, working: string, ...basis: unknown[]) =>
  ({ ref: { form, line: id }, value: { kind: 'money', amount }, label, working, basis });
const pay = 'Employment income (box 14 of all T4 slips)';
const expense = 'Other employment expenses (see Guide T4044)';
const exempt = 'Tax-exempt income for emergency services volunteers';
const plan = (changes = {}) => ({ wageLossReplacement: { payments: '9000.00', contributions: '2000.00',
  unusedContributions: '1500.00', meetsConditions: true, ...changes } });
const volunteer = (claim = 'firefighter', receivedExemptPay = true) => ({
  volunteer: { claim, had200EligibleHours: true, receivedExemptPay } });
const cwb = (includeExemptIncome: boolean) => ({ canadaWorkersBenefit: { claimBasic: true,
  claimDisabilitySupplement: false, meetsConditions: true, includeExemptIncome } });
const expenses = (changes = {}) => ({ employmentExpenses: { legalFees: z, lodging: z, parking: z,
  officeSupplies: z, otherExpenses: z, vehicle: null, homeOffice: null, meetsConditions: true, ...changes } });
const commission = (changes = {}) => expenses({ method: 'commission', ...changes });
const rebate = (expensesGst5: string) => ({ employeeGstRebate: { expensesGst5,
  expensesHst13: z, expensesHst14: z, expensesHst15: z, meetsConditions: true } });
function blocked(extra: object, code: string) {
  const answer = run(extra);
  expect(answer).toMatchObject({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });
  expect(answer).not.toHaveProperty('result');
  expect(answer).not.toHaveProperty('outcome');
  return answer;
}
function minimum(a: ReturnType<typeof estimate>) {
  const draft = createDraft(2025);
  draft.lines.push(...a.result.lines);
  return checkMinimumTax(draft, files.federal).part1;
}

// With 50,000 in box 14, T1 42000 = (50,000 - 16,129 - 1,471) × 14.5% = 4,698.
// SK428 = 5,250 - round(19,491 × 10.5%) = 3,203.44. Less 7,800 withheld leaves 101.44.
test('10120 is included in pay. Box 77 is a deduction even if the employer reports no current pay', () => {
  const a = estimate(t4({ box42: '50000.00' }, { box14: '0.01', box42: '0.01', box22: null }));
  expect(a.row('10120')).toEqual(line('T1', '10120', 5000001, 'Commissions included on line 10100 (box 42 of all T4 slips)',
    'Sum of slips: $50,000.00 + $0.01', box(0, 42), box(1, 42)));
  expect(a.amount('15000')).toBe(5000001);
  expect(a.row('22900')).toBeUndefined();
  expect(estimate(t4({ box42: '50000.00' })).outcome).toEqual({ kind: 'balanceOwing', amount: 10144 });
  invalid(t4({ box42: '50000.01' }), 't4Slips[0].box42');
  // 22900 = 600 + 400. Saving 1,000 × (14.5% + 10.5%) changes the balance to a refund.
  const b = estimate(t4({ box77: '600.00' }, { box14: z, box22: null, box77: '400.00' }));
  expect(b.row('22900')).toEqual(line('T1', '22900', 100000, expense, 'T4 box 77: $600.00 + $400.00', box(0, 77), box(1, 77)));
  expect(b.row('17', 'T777')).toBeUndefined();
  expect(b.amount('23600')).toBe(4900000);
  expect(b.outcome).toEqual({ kind: 'refund', amount: 14856 });
  expect(minimum(b)).toMatchObject({ 69: 100000, 71: 0, 76: 0, 77: 100000, 80: 50000 });
});

test('exemption per employer or one federal amount and the matching SK428 credit', () => {
  // The two employers each pay 1,000. 10105 = 2,000. It is not added to 15000.
  const a = estimate(t4({ box87: '1000.00' }, { box14: z, box22: null, box87: '1000.00' }));
  expect(a.row('10105')).toEqual(line('T1', '10105', 200000, exempt, 'Exempt T4 box 87 amounts: $1,000.00 + $1,000.00',
    box(0, 87), box(1, 87), input('volunteer')));
  expect(a.amount('15000')).toBe(5000000);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 10144 });
  expect(a.checklist.filter(n => n.code === 'VOLUNTEER_CHOICE')).toHaveLength(1);
  expect(a.note('VOLUNTEER_CHOICE')?.message).toBe('If you qualify for a federal firefighter or search and rescue amount, compare it with the exemption. Claiming the amount makes all box 87 pay taxable. You may save more with the other choice.');
  invalid(t4({ box87: '1000.01' }), 't4Slips[0].box87');
  expect(estimate(t4({ box87: '999.99' })).amount('10105')).toBe(99999);
  const pay87 = t4({ box87: '1000.00' });
  for (const [claim, fed, province] of [['firefighter', '31220', '58315'], ['searchAndRescue', '31240', '58316']] as const) {
    const b = estimate({ ...pay87, ...volunteer(claim) });
    expect(b.row('10100')).toEqual(line('T1', '10100', 5100000, pay,
      'Sum of slips: $50,000.00 + $1,000.00 (including box 87 because you claimed a federal volunteer amount)',
      box(0, 14), box(0, 87), input('volunteer.claim')));
    expect(b.row('10105')).toBeUndefined();
    expect(b.amount(fed)).toBe(600000);
    expect(b.amount(province, 'SK428')).toBe(300000);
    // Extra tax 250, credits 870 and 315. 101.44 + 250 - 870 - 315 = -833.56.
    expect(b.outcome).toEqual({ kind: 'refund', amount: 83356 });
    expect(estimate(volunteer(claim, false)).amount(fed)).toBe(600000);
  }
  // Saskatchewan alone: 101.44 - 315 = -213.56. No federal volunteer amount.
  const skOnly = estimate({ ...pay87, ...volunteer('medicalFirstResponder') });
  expect(skOnly.amount('10105')).toBe(100000);
  expect(skOnly.amount('58317', 'SK428')).toBe(300000);
  expect(skOnly.outcome).toEqual({ kind: 'refund', amount: 21356 });
  blocked(volunteer(), 'VOLUNTEER_EXEMPT_PAY');
  invalid({ ...pay87, ...volunteer('firefighter', false) }, 'volunteer.receivedExemptPay');
  blocked({ ...pay87, volunteer: { ...volunteer().volunteer, had200EligibleHours: false } }, 'VOLUNTEER_CONDITIONS_NOT_MET');
});

test.each([true, false])('Schedule 6 box 38105 choice %s affects both rows and never taxable pay', yes => {
  // Schedule 6 pp. 2–3: adding 1,000 to both 3,000 totals earns 27% of 1,000.
  const slips = t4({ box14: '3000.00', box87: '1000.00', box22: null });
  const a = estimate({ ...slips, ...cwb(yes) });
  expect(a.note('CWB_EXEMPT_CHOICE')?.message).toBe('Compare both choices for exempt volunteer pay on Schedule 6. Including it changes both working income and adjusted net income, so either choice could give you a larger benefit.');
  expect(a.row('38105', 'Schedule 6')).toEqual({ ref: { form: 'Schedule 6', line: '38105' },
    value: { kind: 'count', count: yes ? 1 : 2 }, label: 'Are you choosing to include tax-exempt income to calculate the CWB? (1)',
    working: yes ? 'Yes, box 1' : 'No, box 2', basis: [input('canadaWorkersBenefit.includeExemptIncome')] });
  for (const [id, label] of [
    ['4', 'Tax-exempt working income earned on a reserve (from line 10000 of Form T90, Income Exempt From Tax under the Indian Act) (1) and the tax-exempt portion of any allowance received as an emergency volunteer (from line 10105 of the return)'],
    ['8', 'Total of net exempt income earned on a reserve (line 10026 of Form T90) and the tax-exempt portion of any allowance received as an emergency volunteer (line 10105 of the return)'],
  ] as const) {
    expect(a.row(id, 'Schedule 6')).toEqual(yes ? line('Schedule 6', id, 100000, label, 'Line 10105 included by choice on line 38105',
      source('T1', '10105'), source('Schedule 6', '38105')) : undefined);
  }
  expect(a.amount('5', 'Schedule 6')).toBe(yes ? 400000 : 300000);
  expect(a.amount('12', 'Schedule 6')).toBe(yes ? 400000 : 300000);
  expect(a.amount('23600')).toBe(300000);
  expect(a.amount('45300')).toBe(yes ? 27000 : 0);
  const b = estimate({ ...slips, ...cwb(yes), ...volunteer() });
  expect(b.row('38105', 'Schedule 6')).toBeUndefined();
  expect(b.amount('5', 'Schedule 6')).toBe(400000);
  expect(b.amount('23600')).toBe(400000);
});

test('10130 reports total contributions. Only the unused part reduces box 14', () => {
  // Total 2,000 including 500 used earlier. 10100 = 50,000 - 1,500, saving 375.
  const a = estimate({ ...t4({}), ...plan() });
  expect(a.row('10130')).toEqual(line('T1', '10130', 200000, 'Wage-loss replacement contributions',
    'Total employee contributions shown on the plan records', input('wageLossReplacement.contributions')));
  expect(a.row('10100')).toEqual(line('T1', '10100', 4850000, pay, 'Sum of slips: $50,000.00 minus unused wage-loss contributions of $1,500.00',
    box(0, 14), input('wageLossReplacement.unusedContributions'), input('wageLossReplacement.payments')));
  expect(a.outcome).toEqual({ kind: 'refund', amount: 27356 });
  expect(estimate({ ...t4({}), ...plan({ unusedContributions: z }) }).amount('10100')).toBe(5000000);
  // Same plan: unused equals, falls 1 cent short of, or exceeds the payments.
  const single = (unusedContributions: string) => ({ ...t4({ box14: '1500.00' }), ...plan({ payments: '1500.00', unusedContributions }) });
  expect(estimate(single('1500.00')).amount('10100')).toBe(0);
  expect(estimate(single('1499.99')).amount('10100')).toBe(1);
  expect(estimate(single('1500.00')).note('WAGE_LOSS_REMAINDER')).toBeUndefined();
  expect(estimate(single('1500.01')).amount('10100')).toBe(0);
  // IT-428 paragraph 25: in 1976, 100 - 140 stops at zero. In 1977,
  // 1,000 - (40 left + 160 new) = 800. Use each as a separate 2025 example.
  const first = estimate({ ...t4({ box14: '100.00' }), ...plan({ payments: '100.00', contributions: '1120.00', unusedContributions: '140.00' }) });
  expect(first.row('10100')).toEqual(line('T1', '10100', 0, pay,
    'Sum of slips: $100.00 minus unused wage-loss contributions of $100.00 ($40.00 left for this plan)',
    box(0, 14), input('wageLossReplacement.unusedContributions'), input('wageLossReplacement.payments')));
  expect(first.note('WAGE_LOSS_REMAINDER')?.message).toBe('Your unused contributions cover all of this year’s plan payments. Keep the remaining contributions shown in the calculation for future payments from this plan.');
  expect(first.amount('10130')).toBe(112000);
  const later = estimate({ ...t4({ box14: '1000.00' }), ...plan({ payments: '1000.00', contributions: '1280.00', unusedContributions: '200.00' }) });
  expect(later.amount('10100')).toBe(80000);
  blocked({ ...t4({}), ...plan({ meetsConditions: false }) }, 'WAGE_LOSS_CONDITIONS');
  invalid({ ...t4({}), ...plan({ unusedContributions: '2000.01' }) }, 'wageLossReplacement.unusedContributions');
  invalid({ ...t4({}), ...plan({ payments: '50000.01' }) }, 'wageLossReplacement.payments');
  invalid(plan(), 'wageLossReplacement.payments');
});

test('D1 page 9 removes remaining plan income and box 77 from earned income', () => {
  // 13,400 less 9,000 plan payments and 10 repaid = 4,390. At the threshold the
  // supplement is 25% of (1,000 - 3% of 11,890) = 160.825, rounded to 160.83.
  const medicalExpenses = { expenses: '1000.00', meetsConditions: true, wageLossPlanIncome: true, attendantOrFacilityCare: false };
  const example = (box14: string) => ({ ...t4({ box14, box77: '10.00' }), ...plan(), medicalExpenses });
  const below = estimate(example('13399.99'));
  expect(below.amount('45200')).toBe(0);
  expect(below.row('45200')?.working).toContain('After excluding wage-loss payments, earned income is below the minimum, so no supplement');
  const a = estimate(example('13400.00'));
  expect(a.amount('45200')).toBe(16083);
  expect(a.row('45200')?.working).toContain('minus $7,500.00 of wage-loss payments still in line 10100');
  // A 40 excess cannot reduce unrelated pay or increase earned income.
  const excess = { ...t4({ box14: '4489.99' }), ...plan({ payments: '100.00', unusedContributions: '140.00' }), medicalExpenses };
  expect(estimate(excess).amount('10100')).toBe(438999);
  expect(estimate(excess).amount('45200')).toBe(0);
  invalid({ ...example('13400.00'), medicalExpenses: { ...medicalExpenses, wageLossPlanIncome: false } }, 'medicalExpenses.wageLossPlanIncome');
});

const home = { utilities: '100.00', maintenance: z, other: z, insurance: '200.00', propertyTaxes: '700.00',
  relatedIncome: '50000.00', relatedDeductions: z, employmentUsePercent: '10' };
const cost = (key: string) => input('employmentExpenses.' + key);
test('commission T777, repayment, home share, GST370 and the T691 bound', () => {
  // T777: 110 + 200 + round((100.01 + 99) / 2) + 10% of 1,000 = 509.51.
  // 22900 adds 90.49, saving 600 × 25% = 150. T691 halves only 90.49.
  const job = { ...t4({ box42: '1000.00', box77: '90.49' }), ...commission({ accountingFees: '100.00', legalFees: '10.00',
    advertising: '200.00', meals: '100.01', entertainment: '99.00', homeOffice: home }) };
  const a = estimate(job);
  expect(a.row('1', 'T777')).toEqual(line('T777', '1', 11000, 'Accounting and legal fees', '$100.00 plus $10.00',
    cost('accountingFees'), cost('legalFees')));
  expect(a.row('2', 'T777')).toEqual(line('T777', '2', 20000, 'Advertising and promotion', 'Amount entered', cost('advertising')));
  expect(a.row('4', 'T777')).toEqual(line('T777', '4', 9951, 'Food, beverages, and entertainment expenses',
    '($100.01 + $99.00) times 50%', cost('meals'), cost('entertainment'),
    { kind: 'rate', year: 2025, jurisdiction: 'federal', id: 'employeeMealsRate' }));
  expect(a.row('44', 'T777')).toEqual(line('T777', '44', 20000, 'Home insurance (commission employees only)',
    'Amount entered', cost('homeOffice.insurance')));
  expect(a.row('45', 'T777')).toEqual(line('T777', '45', 70000, 'Property taxes (commission employees only)',
    'Amount entered', cost('homeOffice.propertyTaxes')));
  expect(a.amount('54', 'T777')).toBe(10000);
  expect(a.amount('17', 'T777')).toBe(50951);
  expect(a.row('22900')).toEqual(line('T1', '22900', 60000, expense,
    'Lesser of T777 line 17 ($509.51) and line 10120 ($1,000.00) plus T4 box 77: $90.49',
    source('T777', '17'), source('T1', '10120'), cost('method'), box(0, 77)));
  expect(a.outcome).toEqual({ kind: 'refund', amount: 4856 });
  expect(minimum(a)).toMatchObject({ 1: 4940000, 69: 60000, 70: 39951, 71: 11000, 76: 50951, 77: 9049, 80: 4525 });
  expect(minimum(a)).not.toHaveProperty('72');
  // GST370 Chart 1 excludes 10% of 900 and the repayment. 419.51 × 5/105 = 19.98.
  expect(estimate({ ...job, ...rebate('419.51') }).amount('45700')).toBe(1998);
  invalid({ ...job, ...rebate('419.52') }, 'employeeGstRebate');
  invalid({ ...job, ...rebate('509.52') }, 'employeeGstRebate');
  invalid({ ...t4({ box77: '1.00' }), ...rebate('0.01') }, 'employeeGstRebate');
});

test('commission cap applies to accounting but stops if legal fees might be outside it', () => {
  // T4044 chapter 2: min(105, commissions). Cost rows stay at 105.
  for (const box42 of ['104.99', '105.00', '105.01']) {
    const slips = t4({ box42 });
    const capped = box42 === '104.99';
    const allowed = capped ? 10499 : 10500;
    const a = estimate({ ...slips, ...commission({ advertising: '105.00' }) });
    expect(a.amount('17', 'T777')).toBe(10500);
    expect(a.row('22900')).toEqual(line('T1', '22900', allowed, expense,
      'Lesser of T777 line 17 ($105.00) and line 10120 ($' + box42 + ')',
      source('T777', '17'), source('T1', '10120'), cost('method')));
    expect(a.note('COMMISSION_LIMIT')?.message).toBe(capped
      ? 'Your commissions limit this deduction. The salaried method may allow more because it has no commission limit. Compare both methods using only the costs each allows.' : undefined);
    expect(minimum(a)).toMatchObject({ 69: allowed, 70: allowed, 71: 0, 77: 0 });
    expect(minimum(estimate({ ...slips, ...commission({ accountingFees: '105.00' }) })))
      .toMatchObject({ 69: allowed, 70: 0, 71: allowed, 77: 0 });
    const fees = { ...slips, ...commission({ legalFees: '0.01', advertising: '104.99' }) };
    if (capped) {
      blocked(fees, 'COMMISSION_LEGAL_FEES');
      invalid({ ...slips, ...commission({ advertising: '105.00' }), ...rebate('105.00') }, 'employeeGstRebate');
    } else expect(estimate(fees).amount('22900')).toBe(10500);
  }
  blocked({ ...t4({ box42: z }), ...commission({ advertising: '1.00' }) }, 'COMMISSION_INCOME_MISSING');
  blocked({ ...t4({ box42: '1.00' }), ...commission({ advertising: '1.00', meetsConditions: false }) }, 'EMPLOYMENT_EXPENSE_CONDITIONS');
});

test('salaried method allows travel meals and can exceed commissions', () => {
  // T777 row 4 takes half of 210, GST370 takes 5/105 of that 105. Add 10 only to 22900.
  const a = estimate({ ...t4({ box42: '1.00', box77: '10.00' }), ...expenses({ method: 'salary', meals: '210.00' }), ...rebate('105.00') });
  expect(a.row('2', 'T777')).toBeUndefined();
  expect(a.amount('4', 'T777')).toBe(10500);
  expect(a.amount('45700')).toBe(500);
  expect(a.row('22900')).toEqual(line('T1', '22900', 11500, expense, 'Form T777 line 17 plus T4 box 77: $10.00',
    source('T777', '17'), box(0, 77)));
  expect(minimum(a)).toMatchObject({ 69: 11500, 76: 0, 77: 11500, 80: 5750 });
  // T691: 500,000 less 500,000 leaves no ordinary tax. Half added back
  // leaves 250,000, above the 177,882 exemption, even after ordinary credits.
  const high = t4({ box14: '500000.00', box42: '1.00' });
  expectNegativeBasic(run({ ...high, ...expenses({ lodging: '500000.00' }) }));
  blocked(t4({ box14: '500000.00', box77: '500000.00' }), 'MINIMUM_TAX_REPAYMENT');
  expect(estimate({ ...t4({ box14: '500000.00', box42: '500000.00' }), ...commission({ lodging: '500000.00' }) }).amount('26000')).toBe(0);
});

test('T1-M takes the capped expenses and box 77 once', () => {
  // T1-M line 28 = 500 - (min(300, 200) + 100). Line 29 = min(1,000, 200).
  const movingExpenses = { ...Object.fromEntries(costs.map(key => [key, z])), oldHomeToNewWorkKm: '60',
    newHomeToNewWorkKm: '10', travel: '1000.00', newWorkIncome: '500.00', newWorkDeductions: z, newWorkExpenses: '300.00',
    reimbursementNotInIncome: z, soldOldHomeBecauseOfMove: false, meetsConditions: true };
  const a = estimate({ ...t4({ box14: '500.00', box42: '200.00', box77: '100.00' }), ...commission({ advertising: '300.00' }), movingExpenses });
  expect(a.amount('22900')).toBe(30000);
  expect(a.amount('28', 'T1-M')).toBe(20000);
  expect(a.amount('21900')).toBe(20000);
});

test('T778 includes exempt pay, while T929 and 31260 use taxable pay only', () => {
  // T778 row 6 = (500 + 1,000) × 2/3 = 1,000 under either choice.
  const slips = t4({ box14: '500.00', box87: '1000.00' });
  const family = { dependentChildren: [{ netIncome: z, claim: 'none' }], childCare: { childrenBorn2019OrLater: 1,
    childrenBorn2009To2018: 0, expenses: '2000.00', otherPerson: null, meetsConditions: true } };
  const a = estimate({ ...slips, ...family });
  expect(a.row('6', 'T778')).toEqual(line('T778', '6', 100000, 'Enter your earned income.',
    '($500.00 + $1,000.00) times 2/3. Exclude business losses', source('T1', '10100'), source('T1', '10105'),
    input('childCare.meetsConditions'), ...['childCareEarnedNumerator', 'childCareEarnedDenominator'].map(id =>
      ({ kind: 'rate', id, year: 2025, jurisdiction: 'federal' }))));
  expect(estimate({ ...slips, ...family, ...volunteer() }).amount('21400')).toBe(100000);
  const supports = { disabilitySupports: { paid: '2000.00', reimbursed: z, schoolWeeks: 0, meetsConditions: true, otherEarnedIncome: false } };
  const b = estimate({ ...slips, ...supports });
  expect(b.amount('4', 'T929')).toBe(50000);
  expect(b.amount('31260')).toBe(50000);
  const c = estimate({ ...slips, ...supports, ...volunteer() });
  expect(c.amount('4', 'T929')).toBe(150000);
  expect(c.amount('31260')).toBe(147100);
});

test('empty and zero fields require no extra confirmations', () => {
  const a = estimate(t4({}));
  expect(estimate({ ...t4({ box42: z, box77: null, box87: z }), ...commission({ advertising: z, accountingFees: z, meals: z,
    entertainment: z, meetsConditions: false }), ...plan({ payments: z, contributions: z, unusedContributions: z, meetsConditions: false }) }))
    .toMatchObject({ result: a.result, checklist: a.checklist, outcome: a.outcome });
  const exemptOnly = estimate(t4({ box14: z, box87: '0.01' }));
  expect(exemptOnly.amount('10105')).toBe(1);
  expect(exemptOnly.amount('10100')).toBe(0);
  const only77 = estimate(t4({ box14: z, box77: '0.01' }));
  expect(only77.amount('22900')).toBe(1);
  const b = estimate({ ...t4({}), ...plan({ contributions: z, unusedContributions: z }) });
  expect(b.row('10130')).toBeUndefined();
  expect(b.amount('10100')).toBe(5000000);
  const { includeExemptIncome, ...claim } = cwb(false).canadaWorkersBenefit;
  expect(estimate({ ...t4({}), canadaWorkersBenefit: claim }).row('38105', 'Schedule 6')).toBeUndefined();
  invalid({ ...t4({ box87: '0.01' }), canadaWorkersBenefit: claim }, 'canadaWorkersBenefit.includeExemptIncome');
  expect(estimate({ ...t4({ box87: '0.01' }), canadaWorkersBenefit: { ...claim, claimBasic: false, meetsConditions: false } })
    .row('38105', 'Schedule 6')).toBeUndefined();
});

test('field errors keep bad entries private, including commission-only costs under the salary method', () => {
  for (const key of ['box42', 'box77', 'box87']) {
    for (const value of ['private', '-9876543.00', 9876543]) invalid(t4({ [key]: value }), 't4Slips[0].' + key);
  }
  for (const key of ['payments', 'contributions', 'unusedContributions', 'meetsConditions']) {
    invalid({ ...t4({}), ...plan({ [key]: 'private' }) }, 'wageLossReplacement.' + key);
  }
  invalid({ ...t4({}), ...plan({ payments: z, unusedContributions: z }) }, 'wageLossReplacement.payments');
  for (const key of ['method', 'advertising', 'accountingFees', 'meals', 'entertainment']) {
    invalid(expenses({ [key]: 'private' }), 'employmentExpenses.' + key);
  }
  for (const key of ['insurance', 'propertyTaxes']) {
    invalid(commission({ homeOffice: { ...home, [key]: 'private' } }), 'employmentExpenses.homeOffice.' + key);
    invalid(expenses({ homeOffice: { ...home, insurance: z, propertyTaxes: z, [key]: '1.00' } }), 'employmentExpenses.method');
  }
  for (const key of ['advertising', 'entertainment']) invalid(expenses({ [key]: '1.00' }), 'employmentExpenses.method');
  invalid({ canadaWorkersBenefit: { ...cwb(true).canadaWorkersBenefit, includeExemptIncome: 'private' } }, 'canadaWorkersBenefit.includeExemptIncome');
});

test('one cent above the whole-cent range gives a field error, including totals outside 15000', () => {
  invalid(t4({ box14: max, box42: max }, { box14: '0.01', box42: '0.01' }), 't4Slips[1].box14');
  invalid({ ...t4({ box14: max, box87: '0.01' }), ...volunteer() }, 't4Slips[0].box87');
  invalid({ ...t4({ box14: max, box87: '0.01' }), ...cwb(true) }, 't4Slips[0].box87');
  invalid(t4({ box77: max }, { box77: '0.01' }), 't4Slips');
  invalid({ ...t4({ box77: max }), ...expenses({ meals: '0.02' }) }, 't4Slips');
  for (const claim of [{ accountingFees: max, legalFees: '0.01' }, { meals: max, entertainment: '0.01' },
    { advertising: max, parking: '0.01' }, { homeOffice: { ...home, insurance: max } }]) {
    invalid({ ...t4({ box42: '1.00' }), ...commission(claim) }, 'employmentExpenses');
  }
});

test('Schedule 6 page 2 and the CRA line 10130 instructions', () => {
  expect(T4_AMOUNTS_HELP.split('\n')).toEqual([
    'Copy boxes 42, 77 and 87 as printed. Leave missing boxes blank. The only exception is taxable volunteer pay in box 87.',
    'Box 87 is taxable if the same employer also paid you as an employee for the same or similar duties. Add it to box 14 and leave box 87 blank. If box 24 or 26 is blank, enter the original box 14 amount there, or 0.00 if there was none.',
    'The exemption is up to $1,000 for each employer, even with two slips.',
    'If box 87 has an amount and you volunteered at least 200 hours, compare the exemption with the federal volunteer amount.',
    'Box 42 is already in box 14. BrightTax adds box 77 to line 22900 automatically. Leave it out of T777 and GST370.',
    'If your slip shows only a repayment or exempt pay, enter 0.00 in box 14. If unsure, check with your employer.',
  ]);
  expect(CWB_EXEMPT_QUESTION.split('\n')).toEqual([
    'Do you want to include your exempt emergency volunteer pay when calculating the Canada workers benefit?',
    '- Yes adds line 10105 to both working income and adjusted net income on Schedule 6. It stays tax-exempt.',
    '- No leaves it out of both. If unsure, compare both choices before deciding.',
  ]);
  expect(WAGE_LOSS_QUESTION.split('\n')).toEqual([
    'Can you confirm all of these statements? Answer no if unsure.',
    '- My employer contributed to the plan. All my taxable wage-loss replacement payments came from this one plan.',
    '- I entered the payments included in box 14 of my 2025 T4 slips, before subtracting contributions.',
    '- I entered my total contributions to this plan from my employer’s or insurer’s records.',
    '- For unused contributions, I entered only the part I have never used on an earlier return. I entered zero if none remain.',
  ]);
  const none = { expenses: z, wageLossPlanIncome: false, attendantOrFacilityCare: false, meetsConditions: false };
  const claim = { ...t4({}), ...plan() };
  expect(estimate({ ...claim, medicalExpenses: none }).outcome).toEqual(estimate(claim).outcome);
});

test('2025 payroll and RRSP limits keep their own sources. Benefit income follows line 23600', () => {
  // Schedule 8 p4 and T2204 p1 both fall back to the original 50,000 in box 14.
  // S7 Part C uses the 500 assessment limit. For the CGEB and CCB, 50,000
  // + 1,000 taxable volunteer pay - 1,500 unused - 100 repayment - 500 RRSP = 48,900.
  const amounts = { box24: null, box26: null };
  const rrsp = { unusedContributions: z, contributionsMar4ToDec31of2025: '2000.00', contributionsJan1ToMar2of2026: z,
    deductionLimit: '500.00', amountToDeduct: null };
  const before = estimate({ ...t4(amounts), rrsp });
  const a = estimate({ ...t4({ ...amounts, box42: '500.00', box77: '100.00', box87: '1000.00' }),
    rrsp, ...volunteer(), ...plan(), benefits: { stable: true, ccb: 'yes', cgeb: 'yes', children: [] } });
  for (const form of ['S8', 'T2204', 'S7']) {
    const rows = (value: typeof a) => value.result.lines.filter(r => r.ref.form === form);
    expect(rows(a).length).toBeGreaterThan(0);
    expect(rows(a)).toEqual(rows(before));
  }
  expect(a.row('10100')).toEqual(line('T1', '10100', 4950000, pay,
    'Sum of slips: $50,000.00 + $1,000.00 minus unused wage-loss contributions of $1,500.00 (including box 87 because you claimed a federal volunteer amount)',
    box(0, 14), box(0, 87), input('wageLossReplacement.unusedContributions'), input('wageLossReplacement.payments'), input('volunteer.claim')));
  expect(a.amount('23600')).toBe(4890000);
  if (a.benefits?.status !== 'estimate') throw new Error('Expected benefit estimate');
  expect(moneyAt(a.benefits.result, { form: 'CCB', part: '2026-07', line: '4' })).toBe(4890000);
});

test('one commission job can have several slips. Only costs actually deducted can enter the rebate', () => {
  // 42 on two slips = 105. T777: 105 ads + 90 home office, limited to 105 at 22900.
  // The full 105 in ads still fits the limit even though the insurance has no GST.
  const job = { ...t4({ box42: '100.00' }, { box14: '5.00', box42: '5.00', box22: z }),
    ...commission({ advertising: '105.00', homeOffice: { ...home, utilities: z } }) };
  const a = estimate({ ...job, ...rebate('105.00') });
  expect(a.amount('17', 'T777')).toBe(19500);
  expect(a.amount('22900')).toBe(10500);
  expect(a.amount('45700')).toBe(500);
  invalid({ ...job, ...rebate('105.01') }, 'employeeGstRebate');
  expect(minimum(a)).toMatchObject({ 69: 10500, 70: 10500, 71: 0, 77: 0 });
});

test('a paid firefighter doing similar volunteer work for the town keeps the original payroll earnings', () => {
  // CRA line 10100: 10,000 in box 14 + 1,000 in box 87 is all taxable.
  // S8 pp. 3–5: (10,000 - 3,500) × 4.95% = 321.75, × 1% = 65.
  // CPP overpayment = 450 - 321.75 - 65 = 63.25. T2204: EI = 10,000 × 1.64%
  // = 164, so 200 - 164 = 36 overpaid. Taxable income of 10,935 is below
  // both basic amounts. With no withholding, T1 p. 8 refunds 63.25 + 36 = 99.25.
  const printed = { box14: '10000.00', box87: '1000.00', box24: null, box26: null,
    box16: '450.00', box18: '200.00', box22: null };
  const entered = { ...printed, box14: '11000.00', box87: null,
    box24: printed.box24 ?? printed.box14, box26: printed.box26 ?? printed.box14 };
  const a = estimate(t4(entered));
  expect(a.amount('10100')).toBe(1100000);
  expect(a.row('10105')).toBeUndefined();
  expect(moneyAt(a.result, { form: 'S8', part: 'Part 3', line: '1' })).toBe(1000000);
  expect(a.amount('30800')).toBe(32175);
  expect(a.amount('22215')).toBe(6500);
  expect(a.amount('44800')).toBe(6325);
  expect(a.amount('1', 'T2204')).toBe(1000000);
  expect(a.amount('31200')).toBe(16400);
  expect(a.amount('45000')).toBe(3600);
  expect(a.amount('26000')).toBe(1093500);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 9925 });
  // Only hours with a different, eligible department count for this credit.
  const otherTown = estimate({ ...t4(entered), ...volunteer('firefighter', false) });
  expect(otherTown.amount('31220')).toBe(600000);
  expect(otherTown.amount('10100')).toBe(1100000);
  expect(otherTown.outcome).toEqual(a.outcome);
});

test('T777 row 4 rounds the combined costs once when both have odd cents', () => {
  // (100.01 + 99.01) × 50% = 99.51. Rounding each half first would give 99.52.
  const a = estimate({ ...t4({ box42: '500.00' }), ...commission({ meals: '100.01', entertainment: '99.01' }) });
  expect(a.amount('4', 'T777')).toBe(9951);
  expect(a.amount('22900')).toBe(9951);
});
