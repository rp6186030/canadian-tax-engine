// Invented entries. Expected amounts are from the 2025 T2125, Schedule 8, T1, SK428 and cited worksheets.
import { expectNegativeBasic } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { commissionMethodQuestion, lateT4aConditionsQuestion, selfEmploymentConditionsQuestion, t4aReportedEarlierQuestion } from '../../engine/input/sections/selfEmployment';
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
const letter = { code: 'T4A_REPORTED_EARLIER', field: 't4aSlips', cra: 'T4002 page 13',
  message: 'Write a letter for the CRA showing the amount and the year you reported it. Identify the T4A slip for each amount. You can include the letter with a paper return. If you file electronically, keep it in case the CRA asks.' };

test('only the full late slip with no current business has the short confirmation', () => {
  const late = business(z, {}, { t4aReportedEarlier: '3.00' });
  const fees = { t4aSlips: [slip({ box048: '1.00' }), slip({ box048: '2.00' })] };
  const ask = (self: Changes, changes: Changes = {}) => {
    const checked = checkInput(entries(self, { ...fees, ...changes }));
    if (checked.status === 'invalid') throw new Error(JSON.stringify(checked));
    return lateT4aConditionsQuestion(checked.status === 'supported' ? checked.input : checked.unsupportedInput);
  };
  const text = `Are these statements true? Answer no if any is false or you are unsure.
- I had no activity in this business in 2025.
- I reported the full amount of my T4A box 048 fees in an earlier year.
- I checked the amount I reported earlier against my previous returns.`;
  expect(ask(late)).toBe(text);
  expect(ask({ ...late, kind: 'commission', commissionMethod: 'accrual' }, { t4aSlips: [slip({ box020: '3.00' })] }))
    .toBe(text.replace('048 fees', '020 commissions'));
  expect(run({ ...late, meetsConditions: false }, fees)).toMatchObject({ status: 'unsupported', reasons: [{
    code: 'BUSINESS_CONDITIONS', message: 'Check the income, any T4A slips and the expense rules that apply to you. BrightTax only handles meals subject to the ordinary limit.',
  }] });
  for (const fields of [{ sales: '0.01' }, { otherIncome: '0.01' }, { expenses: { ...expenses, rent: '0.01' } },
    { goodsSold: { ...stock, openingInventory: '0.01' } }, { homeOffice: { ...home, heat: '0.01' } }, { t4aReportedEarlier: '2.99' }]) {
    expect(ask({ ...late, ...fields })).toBeNull();
  }
  expect(ask(late, { businessCca: { days: 365, classes: [{ class: '8', openingUcc: '1.00', additions: z, claim: z }], meetsConditions: true } })).toBeNull();
  expect(ask(late, { t4aSlips: [slip({ box048: '3.00', box020: '0.01' })] })).toBeNull();
  const farm = { agriPrograms: false, method: 'accrual', expenses: {}, inventory: null, homeOffice: null, meetsConditions: true };
  for (const farming of [{ ...farm, income: { 9371: '0.01' } }, { ...farm, income: {}, t4aReportedEarlier: '3.00' }]) {
    expect(ask(late, { farming })).toBeNull();
    expect(run(late, { ...fees, farming })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MULTIPLE_BUSINESSES' }] });
  }
});

test.each(['business', 'professional', 'commission', 'farm'])('T4002 p. 13, late %s slip alone or with employment', kind => {
  const box = kind === 'commission' ? 'box020' : 'box048';
  const details = kind === 'farm'
    ? { farming: { agriPrograms: false, method: 'accrual', income: {}, expenses: {}, inventory: null, homeOffice: null,
      t4aReportedEarlier: '6000.00', meetsConditions: true } }
    : { selfEmployment: business(z, {}, { kind, commissionMethod: kind === 'commission' ? 'accrual' : null, t4aReportedEarlier: '6000.00' }) };
  for (const t4Slips of [[], [t4('4500.00', '59.50')]]) {
    // Everything was reported earlier. Only box 022 enters this return, just like a withholding-only slip.
    const paid = { box022: '123.45' };
    const base = estimate(null, { t4Slips, t4aSlips: [slip(paid)] });
    const a = estimate(null, { ...details, t4Slips, t4aSlips: [slip({ ...paid, [box]: '6000.00' })] });
    expect(a.result).toEqual(base.result);
    expect(a.outcome).toEqual(base.outcome);
    expect(a.amount('43700')).toBe(12345);
    expect(a.result.lines.some(row => ['T2125', 'T2042'].includes(row.ref.form))).toBe(false);
    expect(a.checklist.filter(n => n.code === letter.code)).toEqual([letter]);
    expect(a.checklist.filter(n => n.code !== letter.code)).toEqual(base.checklist);
  }
});

test.each(['business', 'professional', 'commission'])('T2125 %s, check the slip balance without changing line 8000', kind => {
  const commission = kind === 'commission';
  const box = commission ? 'box020' : 'box048';
  const data = { t4aSlips: [slip({ [box]: '1200.01' }), slip({ [box]: '4799.99' })] };
  const fields = { kind, commissionMethod: commission ? 'accrual' : null };
  const claim = (t4aReportedEarlier: unknown) => business('4500.00', {}, { ...fields, t4aReportedEarlier });
  const base = estimate(business('4500.00', {}, fields));
  // $6,000 paid. $1,500 earned earlier puts the remaining fees exactly at $4,500.
  for (const earlier of ['1500.00', '1500.01', '5999.99', '6000.00']) {
    const a = estimate(claim(earlier), data);
    expect(a.result).toEqual(base.result);
    expect(a.amount('8000', 'T2125')).toBe(450000);
    expect(a.checklist).toContainEqual(letter);
  }
  for (const earlier of [undefined, null, z, '1499.99']) {
    expect(run(claim(earlier), data)).toMatchObject({ status: 'unsupported', reasons: [{
      code: commission ? 'T4A_020_SALES' : 'T4A_048_SALES',
      message: 'Check your T4A slips and sales on line 8000 before GST/HST. ' +
        (commission ? 'If you count income when earned, include all commissions' : 'Include all fees') +
        ' earned in 2025, even if unpaid. Enter any part of the slips you reported in an earlier year separately. Do not count it again.',
    }] });
  }
  // Some income earned in 2025 will appear on a later slip.
  expect(estimate(claim(null), { t4aSlips: [slip({ [box]: '4499.99' })] }).result).toEqual(base.result);
  const field = 'selfEmployment.t4aReportedEarlier';
  expect(run(claim('6000.01'), data)).toEqual({ status: 'invalid', problems: [{ field,
    message: `The amount reported earlier cannot exceed the total of box ${commission ? '020' : '048'} on your T4A slips.` }] });
  expect(run(claim('0.01'), { t4aSlips: [slip({ [commission ? 'box048' : 'box020']: '1.00' })] })).toEqual({
    status: 'invalid', problems: [{ field, message: commission ? 'Enter the T4A slip showing box 020 before entering commissions reported earlier.'
      : 'Enter the T4A slip showing box 048 before entering fees reported earlier.' }] });
});

test('T4002 pp. 13–14, a positive earlier commission needs the accrual method', () => {
  const data = { t4aSlips: [slip({ box020: '2.00' })] };
  const entry = business('1.00', {}, { kind: 'commission' });
  const earlier = { ...entry, t4aReportedEarlier: '1.00' };
  const invalid = (field: string, message: string) => ({ status: 'invalid', problems: [{ field: 'selfEmployment.' + field, message }] });
  for (const commissionMethod of [undefined, null]) {
    expect(run({ ...earlier, commissionMethod }, data)).toEqual(invalid('commissionMethod',
      'Choose how you count commission income before entering commissions reported earlier.'));
  }
  expect(run({ ...earlier, commissionMethod: 'cash' }, data)).toEqual(invalid('t4aReportedEarlier',
    'Leave the amount reported earlier blank if you count income when received.'));
  expect(run({ ...entry, kind: 'business', commissionMethod: 'cash' })).toEqual(invalid('commissionMethod',
    'Use the commission method only for a commission business.'));
  const lead = 'Check your T4A slips and sales on line 8000 before GST/HST.';
  const received = 'If you count income when received, check all commissions received in 2025.';
  const earned = 'If you count income when earned, include all commissions earned in 2025, even if unpaid. Enter any part of the slips you reported in an earlier year separately. Do not count it again.';
  for (const [commissionMethod, message] of [[null, lead + '\n- ' + received + '\n- ' + earned], ['cash', lead + ' ' + received], ['accrual', lead + ' ' + earned]]) {
    expect(run({ ...entry, commissionMethod }, data)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'T4A_020_SALES', message }] });
    for (const t4aReportedEarlier of [null, z]) expect(run({ ...entry, commissionMethod, t4aReportedEarlier })).toEqual(run(entry));
  }
  expect(run(null, data)).toMatchObject({ reasons: [{ message: 'T4A box 020 needs commission income.\n- ' + received + '\n- ' + earned }] });
  expect(run(null, { t4aSlips: [slip({ box048: '1.00' })] })).toMatchObject({ reasons: [{
    message: 'T4A box 048 needs business or professional income, or work done as a side activity of your farm. If you count income when earned, include all fees earned in 2025, even if unpaid. Enter any part of the slips you reported in an earlier year separately. Do not count it again. If the business had no activity or costs in 2025 and you already reported these fees, enter the business with zero income and costs and the amount you reported earlier.',
  }] });
});

test('earlier fees never mask bad amounts, an unknown method, another box or an unsafe total', () => {
  const self = business(z, {}, { t4aReportedEarlier: '1.00' });
  const farm = { agriPrograms: false, method: 'accrual', income: {}, expenses: {}, inventory: null, homeOffice: null, meetsConditions: true };
  for (const value of ['private-string', '-0.01', '0.001', '90071992547409.92', '', 123, true, {}]) {
    for (const [answer, field] of [
      [run({ ...self, t4aReportedEarlier: value }), 'selfEmployment.t4aReportedEarlier'],
      [run(null, { farming: { ...farm, t4aReportedEarlier: value } }), 'farming.t4aReportedEarlier'],
      [run({ ...self, kind: 'commission', commissionMethod: value }), 'selfEmployment.commissionMethod'],
    ] as const) {
      expect(answer).toMatchObject({ status: 'invalid', problems: [{ field }] });
      expect(JSON.stringify(answer)).not.toMatch(/private-string|-0\.01|0\.001|90071992547409|\b123\b/);
    }
  }
  expect(run(self, { t4aSlips: [slip({ box048: '1.00', box020: '1.00' })] })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'T4A_020_SALES' }] });
  expect(run(self, { t4aSlips: [slip({ box048: z })] })).toMatchObject({ status: 'invalid', problems: [{ field: 'selfEmployment.t4aReportedEarlier' }] });
  expect(run({ ...self, t4aReportedEarlier: max }, { t4aSlips: [slip({ box048: max }), slip({ box048: '0.01' })] }))
    .toMatchObject({ status: 'invalid', problems: [{ field: 't4aSlips[1].box048' }] });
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
  expect(a.amount('44800')).toBe(50);
  // $4,500 pay less the $50 loss is below B. Both bases are zero.
  expect([a.cpp('1'), a.cpp('30'), a.cpp('33'), a.cpp('42'), a.cpp('29', 'Part 3a')]).toEqual([-5000, 0, 445000, 0, 50]);
  a.absent('43', 'S8', 'Part 5');
  expect(a.outcome).toEqual({ kind: 'refund', amount: 50 });
});
const canadaWorkersBenefit = { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: z, advancedDisability: z };
const medicalExpenses = { expenses: '1000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false };
// One return. The partner’s 23600 includes their wages, if any. For each case here,
// S5 row 5 = 16129 - 10000. SK428 row 13 = min(19491, 21440 - 10000).
const household = {
  maritalStatus: 'married', partner: { netIncome: '10000.00', claimPartnerAmount: true, meetsConditions: true },
  medicalExpenses: { ...medicalExpenses, expenses: '5000.00' },
};

test.each(['8340', '9060'])('a sole owner pays a spouse as an employee on T2125 line %s', line => {
  // 31000 less 1000 paid once. S8 Part 4: 26500 × 9.9% = 2623.50, plus 530.
  // Deduct half the base plus 530. Own net 28158.25, family net 38158.25.
  // D1 p9: (5000 - 844.75) × 25% less 4864.25 × 5% = 1038.81 - 243.21.
  const self = line === '8340'
    ? business('31000.00', {}, { goodsSold: { ...stock, directWages: '1000.00' } })
    : business('31000.00', { salaries: '1000.00' });
  const a = estimate(self, household);
  expect([a.amount('13500'), a.amount('15000'), a.amount('22200'), a.amount('23600'), a.amount('42100')])
    .toEqual([3000000, 3000000, 184175, 2815825, 315350]);
  expect([a.amount('30300'), a.amount('58120', 'SK428'), a.amount('33200'),
    a.amount('6', '5000-D1', 'Line 45200 worksheet'), a.amount('45200')])
    .toEqual([612900, 1144000, 415525, 3815825, 79560]);
  // 14.5% of 28158.25 less 14.5% of (16129 + 6129 + 1311.75 + 4155.25).
  // SK credits cover the provincial tax. 4082.95 - 4020.13 + 3153.50 - 795.60.
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 242072 });
  expect(run({ ...self, meetsConditions: false }, household)).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'BUSINESS_CONDITIONS', field: 'selfEmployment.meetsConditions' }],
  });
});

test('business loss lowers both medical floors and family income but does not reduce qualifying earnings', () => {
  // 20000 interest + 4390 on 10400 - 390 loss = 24000. D1 earned income stays at 4390.
  // (5000 - 720) × 25% less (34000 - 33294) × 5% = 1070 - 35.30. No tax or CPP.
  const loss = business('100.00', { supplies: '490.00' });
  const income = (tips: string) => ({ ...household, maritalStatus: 'commonLaw', ...interest('20000.00'),
    otherEmploymentIncome: { tips, occasionalEarnings: z, meetsConditions: true } });
  const a = estimate(loss, income('4390.00'));
  expect([a.amount('13500'), a.amount('23600'), a.amount('30300'), a.amount('58120', 'SK428')])
    .toEqual([-39000, 2400000, 612900, 1144000]);
  expect([a.amount('33200'), a.amount('58769', 'SK428'), a.amount('6', '5000-D1', 'Line 45200 worksheet'),
    a.amount('45200')]).toEqual([428000, 428000, 3400000, 103470]);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 103470 });
  // One cent under the earned-income test. Neither interest nor a partner’s income counts.
  expect(estimate(loss, income('4389.99')).amount('45200')).toBe(0);
});

test('co-ownership stops the estimate even without a T5013, unpaid help alone does not', () => {
  const self = business('4500.00');
  expect(run(self, { ...household, questions: { ...questions, selfEmployment: true } })).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'SELF_EMPLOYMENT', field: 'questions.selfEmployment' }],
  });
  expect(estimate(self, household).amount('13500')).toBe(450000);
});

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
    expectNegativeBasic(refused);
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
- I included all regular sales, fees or commissions on line 8000 after removing GST/HST, provincial sales tax, returns, allowances, discounts and GST/HST adjustments. I left out sales of equipment used in the business.`;
  expect(ask(business('1.00', {}, { goodsSold: stock, homeOffice: home }), { box048: z })).toBe(basic);
  const fees = '\n- My T4A box 048 fees were for this business. In sales before GST/HST, I included all fees earned in 2025, even if unpaid. I left out any fees I reported in an earlier year.';
  expect(ask(business('2.00', {}, { kind: 'professional' }), { box048: '1.00' })).toBe(
    basic + '\n- I accounted for work in progress under Guide T4002, Chapter 2.' + fees);
  const earlier = '\n- I checked the amount I reported earlier against my previous returns.';
  expect(ask(business('2.00', {}, { t4aReportedEarlier: '1.00' }), { box048: '3.00' })).toBe(basic + fees + earlier);
  const commissions = basic.replace('I counted income when earned and costs when incurred, even if payment came later.',
    'I earned commissions on my own account. I used either cash or accrual consistently for income and costs.') +
    '\n- My T4A box 020 commissions were for this business.';
  const cash = '\n- If I count income when received, I included all commissions received in 2025 in sales before GST/HST.';
  const accrual = '\n- If I count income when earned, I included all commissions earned in 2025 before GST/HST, even if unpaid, and left out any I reported in an earlier year.';
  const commission = business('2.00', {}, { kind: 'commission' });
  expect(ask(commission, { box020: '1.00' })).toBe(commissions + cash + accrual);
  expect(ask({ ...commission, commissionMethod: 'cash' }, { box020: '1.00' })).toBe(commissions + cash);
  expect(ask({ ...commission, commissionMethod: 'accrual', t4aReportedEarlier: '1.00' }, { box020: '3.00' })).toBe(commissions + accrual + earlier);
  expect(commissionMethodQuestion).toBe('Do you count commissions when you receive them (cash) or when you earn them (accrual)?');
  const help = ' Leave this blank if none. If you are unsure, check your earlier returns and answer no to the income statements until you are sure.';
  expect(t4aReportedEarlierQuestion(false)).toBe('How much of the fees in box 048 on your 2025 T4A slips did you report in an earlier year?' + help +
    ' Do not include fees you earned in an earlier year but did not report. Ask the CRA how to correct that year.');
  expect(t4aReportedEarlierQuestion(true)).toBe('How much of the commissions in box 020 on your 2025 T4A slips did you report in an earlier year?' + help +
    ' Do not include commissions you earned in an earlier year but did not report. Ask the CRA how to correct that year.');
  const costs = `
- I counted each cost once. I used only reasonable costs to earn business income, with the timing and limits in Guide T4002.
- I kept capital costs out of current expenses and excluded any GST/HST remitted or claimed as an input tax credit.
- I reduced costs by any related rebates, grants or assistance. I applied the rules for any prepaid expenses.
- I excluded donations, political contributions, income tax interest and penalties, and any fines I cannot deduct.
- I kept all vehicle costs in the vehicle section and home workspace costs in Part 7. Elsewhere I entered only the business share.`;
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
    'I used outside professional services for the business. I left out capital purchases and objections or appeals about income tax, CPP, QPP or EI.',
    'Management and administration costs were for running the business.',
    'Rent was for property used in the business outside my home.',
    'I included only labour and materials for minor repairs and maintenance. I left out improvements and my own labour.\n- For any daycare repairs, I can show that daily operations caused the damage and insurance did not cover it.',
    'I included only employee pay, benefits and eligible employer contributions. I left out my own pay and drawings.',
    'Property taxes were for business property outside my home.',
    'I travelled to earn business income. I left meals and entertainment out of travel costs.',
    'I used these utilities for the business. I excluded the basic home phone charge and personal calls.',
    'I used this fuel for the business. I left out motor vehicle fuel.',
    'Delivery, freight and express costs were for the business and are outside the cost of goods sold.',
    'I used line 9270 only for eligible costs with no separate line. I applied the limits in Guide T4002 for each cost.',
  ];
  const familyPay = `
- I left out the value of unpaid help and any board or lodging for my spouse, common-law partner or dependent children.
- If I included wages for my spouse, common-law partner or child, I paid them for work needed to earn income. The pay was reasonable for their age and matched what I would pay someone else.
- For any such wages, I reported the pay on a T4 and kept proof of payment. I kept a signed receipt for cash or the cancelled cheque for payment by cheque.
- If I paid a family member with business products, I included their value in both sales and wages.`;
  Object.keys(expenses).forEach((key, i) => expect(ask(business('1.00', { [key]: '1.00' }))).toBe(
    basic + costs + '\n- ' + checks[i] + (key === 'salaries' ? familyPay : '')));
  expect(ask(business('1.00', {}, { goodsSold: { ...stock, directWages: '1.00' } }))).toBe(
    basic + costs + '\n- Direct wages cover employees making the goods. I excluded my pay and withdrawals.' + familyPay);
  const workspace = '\n- Either my home workspace is my main place of business, or I use it only to earn business income and regularly meet clients, customers or patients there on an ongoing basis.';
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
- ` + checks.join('\n- ') + familyPay + workspace + `
- I entered home costs before personal use. I calculated the personal part on a reasonable basis such as floor area.
- For shared rooms I allowed only the business hours out of each day. I adjusted for any part weeks or years.
- I left mortgage principal out of mortgage interest.
- Other home costs, such as rent, relate to the workspace.` + carry);
});

// Compare full rows, including order and the form and part of each source. Each tuple holds
// the printed line, expected cents, label, full working and the expected sources in order.
type Row = [string, number, string, string, string];
function ledger(a: ReturnType<typeof estimate>, form: FormId, part: string | undefined, rows: Row[], subset = false) {
  const actual = a.result.lines.filter(r => r.ref.form === form && r.ref.part === part && (!subset || rows.some(([k]) => k === r.ref.line)));
  const ref = (line: string) => part ? { form, part, line } : { form, line };
  expect(actual).toEqual(rows.map(([line, amount, label, working, keys]) => ({
    ref: ref(line), label, value: { kind: 'money', amount }, working,
    basis: keys.split(' ').map(key => {
      if (key.startsWith('@')) return { kind: 'input', name: key.slice(1) };
      if (key.startsWith('%')) return { kind: 'rate', year: 2025, jurisdiction: 'federal', id: key.slice(1) };
      const [other, id] = key.split('/');
      if (!id) return { kind: 'line', ref: ref(key) };
      return { kind: 'line', ref: other?.startsWith('P') ? { form: 'S8', part: 'Part ' + other.slice(1), line: id } : { form: other, line: id } };
    }),
  })));
}
test('T2125 pages 2 to 4, complete ledger for all costs', () => {
  // Sales 4500 + 100. 5 × 2 - 2 goods. 18 × 1 + half a meal. Home 7 × 3 - 3 + 3.
  const line = (id: string, amount: number, label: string, field: string): Row =>
    [id, amount, label, 'Entered on Form T2125', '@selfEmployment.' + field];
  const sum = (amounts: string) => amounts + '. Any other line in this total is blank';
  const cost = (id: string, label: string, key: string) => line(id, 100, label, 'expenses.' + key);
  const house = (id: string, label: string, key: string) => line(id, 300, label, 'homeOffice.' + key);
  ledger(estimate(full), 'T2125', undefined, [
    line('8000', 450000, 'Adjusted gross sales (amount 3G) or adjusted professional fees (amount 3N)', 'sales'),
    line('8230', 10000, 'Other income (specify):', 'otherIncome'),
    ['3O', 10000, 'Subtotal', 'Line 8230. Line 8290 is blank', '8230'],
    ['8299', 460000, 'Gross business or professional income', sum('$4,500.00 + $100.00'), '8000 3O'],
    ['3P', 460000, 'Gross business income (line 8299 of Part 3C)', 'Line 8299', '8299'],
    line('8300', 200, 'Opening inventory (include raw materials, goods in process, and finished goods)', 'goodsSold.openingInventory'),
    line('8320', 200, 'Purchases during the year (net of returns, allowances, and discounts)', 'goodsSold.purchases'),
    line('8340', 200, 'Direct wage costs', 'goodsSold.directWages'),
    line('8360', 200, 'Subcontracts', 'goodsSold.subcontracts'),
    line('8450', 200, 'Other costs', 'goodsSold.otherCosts'),
    ['3V', 1000, 'Subtotal', sum(Array(5).fill('$2.00').join(' + ')), '8300 8320 8340 8360 8450'],
    line('8500', 200, 'Closing inventory (include raw materials, goods in process, and finished goods)', 'goodsSold.closingInventory'),
    ['8518', 800, 'Cost of goods sold', '$10.00 minus $2.00', '3V 8500'],
    ['8519', 459200, 'Gross profit (or loss)', '$4,600.00 minus $8.00', '3P 8518'],
    ['4A', 459200, 'Gross business or professional income (line 8299 of Part 3C) or Gross profit (line 8519 of Part 3D)', 'Line 8519', '8519'],
    cost('8521', 'Advertising', 'advertising'),
    ['8523', 50, 'Meals and entertainment', '$1.00 times 50%', '@selfEmployment.expenses.meals %businessMealsRate @selfEmployment.meetsConditions'],
    cost('8590', 'Bad debts', 'badDebts'), cost('8690', 'Insurance', 'insurance'),
    cost('8710', 'Interest and bank charges', 'interestAndBankCharges'),
    cost('8760', 'Business taxes, licences, and memberships', 'taxesLicencesMemberships'),
    cost('8810', 'Office expenses', 'office'), cost('8811', 'Office stationery and supplies', 'supplies'),
    cost('8860', 'Professional fees (includes legal and accounting fees)', 'professionalFees'),
    cost('8871', 'Management and administration fees', 'management'), cost('8910', 'Rent', 'rent'),
    cost('8960', 'Repairs and maintenance', 'repairs'),
    cost('9060', "Salaries, wages, and benefits (including employer's contributions)", 'salaries'),
    cost('9180', 'Property taxes', 'propertyTaxes'), cost('9200', 'Travel expenses', 'travel'), cost('9220', 'Utilities', 'utilities'),
    cost('9224', 'Fuel costs (except for motor vehicles)', 'fuel'), cost('9275', 'Delivery, freight, and express', 'delivery'),
    cost('9270', 'Other expenses (specify):', 'other'),
    ['9368', 1850, 'Total expenses', sum(['$1.00', '$0.50', ...Array(17).fill('$1.00')].join(' + ')),
      '8521 8523 8590 8690 8710 8760 8810 8811 8860 8871 8910 8960 9060 9180 9200 9220 9224 9275 9270'],
    ['9369', 457350, 'Net income (loss) before adjustments', '$4,592.00 minus $18.50', '4A 9368'],
    ['5A', 457350, 'Your share of line 9369 or the amount from your T5013 slip, Statement of Partnership Income',
      'Sole owner. Use all of line 9369', '9369 @selfEmployment.meetsConditions'],
    ['5C', 457350, 'Total', 'Amount 5A. Amount 5B and line 9974 are blank', '5A'],
    ['5D', 457350, 'Net income (loss) after adjustments', 'Amount 5C. Line 9943 is blank', '5C'],
    house('7A', 'Heat', 'heat'), house('7B', 'Electricity', 'electricity'), house('7C', 'Insurance', 'insurance'),
    house('7D', 'Maintenance', 'maintenance'), house('7E', 'Mortgage interest', 'mortgageInterest'),
    house('7F', 'Property taxes', 'propertyTaxes'), house('7G', 'Other expenses (specify):', 'other'),
    ['7H', 2100, 'Subtotal', sum(Array(7).fill('$3.00').join(' + ')), '7A 7B 7C 7D 7E 7F 7G'],
    house('7I', 'Personal-use part of the business-use-of-home expenses', 'personalPart'),
    ['7J', 1800, 'Subtotal', '$21.00 minus $3.00', '7H 7I'], house('7L', 'Amount carried forward from previous year', 'carriedForward'),
    ['7M', 2100, 'Subtotal', sum('$18.00 + $3.00'), '7J 7L'],
    ['7N', 457350, 'Net income (loss) after adjustments (amount 5D) (if negative, enter "0")', 'Amount 5D, not below zero', '5D'],
    ['7O', 0, 'Business-use-of-home expenses available to carry forward', '$21.00 minus $4,573.50, not below zero', '7M 7N'],
    ['7P', 2100, 'Allowable claim', 'Lesser of $21.00 and $4,573.50', '7M 7N'],
    ['9945', 2100, 'Business-use-of-home expenses (amount 7P)', 'Amount 7P', '7P'],
    ['9946', 455250, 'Your net income (loss)', '$4,573.50 minus $21.00', '5D 9945'],
  ]);
});
const suffix = ' (complete Schedule 8 or Form RC381, whichever applies)';
const bill = 'CPP contributions payable on self-employment income and other earnings';
const deduction = 'Deduction for CPP or QPP contributions on self-employment income and other earnings';
const credit = 'Base CPP or QPP contributions on self-employment income and other earnings';
const start = (amount: number): Row => ['1', amount, 'Pensionable net self-employment earnings', 'T1 line 27 times 12/12. Line 12200 is blank', 'T1/27 P2/A'];
const req = (line: string, n: number, which: string, working: string, source: string, key: string): Row =>
  [line, n, 'Required ' + which + ' contributions on CPP pensionable earnings', working, source + ' %cppSelf' + key + 'Rate %cppSelf' + key + 'Maximum'];
test('Part 4 full ledger and T1 lines for all three kinds, SK428 row 23', () => {
  // On 4500, the excess over 3500 is 1000, all subject to base and first additional CPP.
  const a = estimate(business('4500.00'));
  ledger(a, 'T2125', undefined, [
    ['8299', 450000, 'Gross business or professional income', 'Line 8000. Any other line in this total is blank', '8000'],
    ['4A', 450000, 'Gross business or professional income (line 8299 of Part 3C) or Gross profit (line 8519 of Part 3D)', 'Line 8299', '8299'],
    ['9368', 0, 'Total expenses', 'No costs entered for this total', '@selfEmployment.expenses'],
    ['9946', 450000, 'Your net income (loss)', 'Amount 5D. Line 9945 is blank', '5D'],
  ], true);
  ledger(a, 'S8', 'Part 4', [
    start(450000),
    ['3', 450000, 'CPP pensionable earnings', 'Line 1, not below zero. Line 2 is blank', '1 @questions.cpt20Election'],
    ['4', 450000, 'Line 4', 'Lesser of $81,200.00 and $4,500.00', 'P2/D 3'],
    ['5', 7130000, 'Amount from line B of Part 2', 'Part 2 line B', 'P2/B'],
    ['6', 0, 'Earnings subject to second additional contributions', '$4,500.00 minus $71,300.00, not below zero', '4 5'],
    ['7', 450000, 'Line 4 minus line 6', '$4,500.00 minus $0.00, not below zero', '4 6'],
    ['8', 350000, 'Amount from line E of Part 2', 'Part 2 line E', 'P2/E'],
    ['9', 100000, 'Earnings subject to base and first additional contributions', '$4,500.00 minus $3,500.00, not below zero', '7 8'],
    req('10', 9900, 'base', '$1,000.00 times 9.9%, maximum $6,712.20', '9', 'Base'),
    req('11', 2000, 'first additional', '$1,000.00 times 2%, maximum $1,356.00', '9', 'First'),
    req('12', 0, 'second additional', '$0.00 times 8%, maximum $792.00', '6', 'Second'),
    ['13', 2000, 'Line 11 plus line 12', '$20.00 plus $0.00', '11 12'],
    ['14', 11900, bill, '$99.00 plus $20.00', '10 13'],
    ['15', 4950, 'Base CPP contributions on self-employment income and other earnings', '$99.00 times 50%', '10 %cppSelfHalf'],
    ['16', 2000, 'Amount from line 13', 'Part 4 line 13', '13'],
    ['17', 6950, 'Deduction for CPP contributions on self-employment income and other earnings', '$49.50 plus $20.00', '15 16'],
  ]);
  for (const [kind, name, gross, net] of [['business','Business','13499','13500'], ['professional','Professional','13699','13700'],
    ['commission','Commission','13899','13900']] as const) {
    const b = estimate(business('4500.00', {}, { kind }));
    ledger(b, 'T1', undefined, [
      [gross, 450000, name + ' income Gross', 'Form T2125, line 8299', 'T2125/8299'],
      [net, 450000, name + ' income Net', 'Form T2125, line 9946', 'T2125/9946'],
      ['27', 450000, 'Net self-employment income', 'Line ' + net + '. Any other line in this total is blank', net],
      ['22200', 6950, deduction + suffix, 'Schedule 8, Part 4, line 17', 'P4/17'],
      ['31000', 4950, credit, 'Schedule 8, Part 4, line 15', 'P4/15'],
      ['42100', 11900, bill + suffix, 'Schedule 8, Part 4, line 14', 'P4/14'],
    ], true);
    ledger(b, 'SK428', undefined, [['58280', 4950, 'CPP or QPP contributions: Amount from line 31000 of your return', 'T1 line 31000', 'T1/31000']], true);
  }
});

const second = 'Self-employment income and other earnings subject to second additional contributions';
const from = (id: string, n: number, src: string, p = '5', label = 'Amount from line ' + src): Row =>
  [id, n, label, 'Part ' + p + ' line ' + src, 'P' + p + '/' + src];
const short = (id: string, n: number, work: string, sources: string): Row => [id, n, 'Line ' + id, work, sources];
const through = 'Base CPP contributions through employment income';
const enhanced = 'Deduction for CPP enhanced contributions on employment income';
test('Part 5 with both employment shortfalls, reallocation, positive bill and every deduction row', () => {
  // T4 actual 48.67 + 9.83 + 1.50, required 49.50 + 10.00 + 0.00. 50 cents of surplus remain.
  // 1000 × 11.9% less 1.00 gives 118 payable. Half base 49.50 plus 20 enhanced less 50 cents.
  const a = estimate(business('1000.00'), { t4Slips: [t4('4500.00', '58.50', '1.50')] });
  ledger(a, 'S8', 'Part 5', [
    start(100000),
    ['4', 100000, 'Add lines 1 to 3.', 'Line 1. Lines 2 and 3 are blank', '1 @questions.cpt20Election'],
    from('5', 5850, '8', '3', 'Total actual base and first additional contributions from line 8 of Part 3'),
    short('6', 0, 'Part 3 line 20, not below zero', 'P3/20'),
    ['7', 5850, 'Line 5 minus line 6', '$58.50 minus $0.00', '5 6'],
    short('8', 100, 'Part 3 line 20 as a positive amount', 'P3/20'),
    short('9', 100, 'Lesser of $1.50 and $1.00', 'P3/23 8'),
    ['10', 5950, 'Line 7 plus line 9', '$58.50 plus $1.00', '7 9'],
    from('11', 150, '21', '3', 'Total actual second additional contributions from line 21 of Part 3'),
    short('12', 150, 'Part 3 line 23, not below zero', 'P3/23'),
    ['13', 0, 'Line 11 minus line 12', '$1.50 minus $1.50', '11 12'],
    short('15', 0, 'No Part 3 line 23 shortfall paired with a line 20 surplus', 'P3/20 P3/23'),
    ['16', 0, 'Line 13 plus line 15', '$0.00 plus $0.00', '13 15'],
    from('17', 7130000, 'B', '2', 'Amount from line B of Part 2'),
    from('18', 350000, 'E', '2', 'Amount from line E of Part 2'),
    ['19', 6780000, 'Line 17 minus line 18', '$71,300.00 minus $3,500.00, not below zero', '17 18'],
    ['20', 100000, 'Amount from line 10', '$59.50 times 16.80672', '10 %cppEarningsFactor'],
    ['21', 6680000, 'Line 19 minus line 20', '$67,800.00 minus $1,000.00, not below zero', '19 20'],
    short('22', 100000, 'Lesser of $1,000.00 and $66,800.00', '4 21'),
    short('29', 0, 'Part 3 line 1 is at least line 18', 'P3/1 18'),
    ['30', 100000, 'Self-employment income and other earnings subject to base and first additional contributions', '$1,000.00 minus $0.00, not below zero', '22 29'],
    from('31', 100000, '4'), from('32', 450000, '2', '3', 'Amount from line 2 of Part 3'),
    ['33', 550000, 'Line 31 plus line 32', '$1,000.00 plus $4,500.00', '31 32'],
    ['42', 0, second, 'Line 33 does not exceed line 17', '33 17'],
    req('43', 9900, 'base', '$1,000.00 times 9.9%, maximum $6,712.20', '30', 'Base'),
    req('44', 2000, 'first additional', '$1,000.00 times 2%, maximum $1,356.00', '30', 'First'),
    req('45', 0, 'second additional', '$0.00 times 8%, maximum $792.00', '42', 'Second'),
    ['46', 2000, 'Line 44 plus line 45', '$20.00 plus $0.00', '44 45'],
    ['47', 11900, 'Line 43 plus line 46', '$99.00 plus $20.00', '43 46'],
    ['48', 100, 'Amount from line 24 of Part 3 (if positive)', '$0.50 times 2', 'P3/24 %cppOverpaymentFactor'],
    ['49', 11800, bill, '$119.00 minus $1.00', '47 48'],
    short('51', 4867, 'Part 3 line 9 because Part 3 line 16 is negative', 'P3/9 P3/16'),
    short('52', 83, 'Part 3 line 16 as a positive amount', 'P3/16'),
    short('53', 0, 'Lesser of -$0.17 and $0.83, not below zero', 'P3/19 52'),
    ['54', 83, 'Line 52 minus line 53', '$0.83 minus $0.00', '52 53'],
    ['55', 4867, 'Line 51 plus line 53', '$48.67 plus $0.00', '51 53'],
    short('56', 83, 'Lesser of $1.50 and $0.83, not below zero', 'P3/23 54'),
    ['57', 4950, through, '$48.67 plus $0.83', '55 56'],
    short('58', 983, 'Part 3 line 10 because Part 3 line 19 is negative', 'P3/10 P3/19'),
    short('59', 17, 'Part 3 line 19 as a positive amount', 'P3/19'),
    short('60', 0, 'Lesser of -$0.83 and $0.17, not below zero', 'P3/16 59'),
    ['61', 17, 'Line 59 minus line 60', '$0.17 minus $0.00', '59 60'],
    ['62', 983, 'Line 58 plus line 60', '$9.83 plus $0.00', '58 60'],
    short('63', 17, 'Lesser of $0.17 and $0.67 remaining from Part 3 line 23, not below zero', '61 P3/23 56'),
    ['64', 1000, 'Line 62 plus line 63', '$9.83 plus $0.17', '62 63'],
    short('65', 0, 'Part 3 line 22 because Part 3 line 23 is positive or zero', 'P3/22 P3/23'),
    short('68', 0, 'Part 3 line 22 because Part 3 line 23 is positive or zero', 'P3/22 P3/23'),
    ['69', 1000, enhanced, '$10.00 plus $0.00', '64 68'],
    ['70', 4950, 'Base CPP contributions through self-employment income and other earnings', '$99.00 times 50%', '43 %cppSelfHalf'],
    ['71', 1000, 'Amount from line 44', '$20.00 times 50%', '44 %cppSelfHalf'],
    ['72', 5950, 'Line 70 plus line 71', '$49.50 plus $10.00', '70 71'],
    short('73', 50, 'Part 3 line 24, not below zero', 'P3/24'),
    ['74', 5900, 'Line 72 minus line 73', '$59.50 minus $0.50', '72 73'],
    ['A', 50, 'Amount A', 'Lesser of $59.50 and $0.50', '72 73'],
    short('75', 42, '$0.50 times 83.1933%', 'A %cppBaseContributionSplitRate'),
    from('76', 42, '75'), ['77', 8, 'Amount A minus line 76', '$0.50 minus $0.42', 'A 76'],
    from('78', 4950, '70'), from('79', 42, '75'), ['80', 4908, 'Line 78 minus line 79', '$49.50 minus $0.42', '78 79'],
    from('81', 1000, '71'), from('82', 8, '77'), ['83', 992, 'Line 81 minus line 82', '$10.00 minus $0.08', '81 82'],
    ['84', 0, 'Amount from line 45', '$0.00 times 50%', '45 %cppSelfHalf'], from('85', 0, '84'),
    ['87', 0, 'Line 85 minus line 86', 'Line 85 because line 74 is positive or zero', '85 74'],
    ['88', 6900, 'Deduction for CPP enhanced contributions on self-employment income and other earnings',
      '$49.08 + $10.00 + $9.92 + $0.00 + $0.00. Any other line in this total is blank', '80 81 83 84 87'],
  ]);
  ledger(a, 'T1', undefined, [
    ['22200', 6900, deduction + suffix, 'Schedule 8, Part 5, line 88', 'P5/88'],
    ['31000', 4950, credit, 'Schedule 8, Part 5, line 70', 'P5/70'],
    ['42100', 11800, bill + suffix, 'Schedule 8, Part 5, line 49', 'P5/49'],
  ], true);
});
test('Part 5 remaining ledger branches, low T4, CPP2, shortages and overpayment', () => {
  // T4 uses 1000 of the exemption. 71000 exceeds 67800 by more than the remaining 2500.
  const low = estimate(business('71000.00'), { t4Slips: [t4('1000.00', z)] });
  ledger(low, 'S8', 'Part 5', [
    short('9', 0, 'No Part 3 line 20 shortfall paired with a line 23 surplus', 'P3/20 P3/23'),
    from('23', 350000, '18'), from('24', 100000, '1', '3', 'Amount from line 1 of Part 3'),
    ['25', 250000, 'Line 23 minus line 24', '$3,500.00 minus $1,000.00, not below zero', '23 24'],
    from('26', 7100000, '4'), from('27', 6780000, '19'),
    ['28', 320000, 'Line 26 minus line 27', '$71,000.00 minus $67,800.00, not below zero', '26 27'],
    ['29', 0, 'Line 25 minus line 28', '$2,500.00 minus $3,200.00, not below zero', '25 28'],
    from('34', 990000, 'C', '2', 'Amount from line C of Part 2'),
    ['35', 0, 'Amount from line 16', '$0.00 divided by 4%', '16 %cppSecondAdditionalRate'],
    ['36', 990000, 'Line 34 minus line 35', '$9,900.00 minus $0.00', '34 35'],
    from('37', 7100000, '4'), from('38', 250000, '25', '5', 'Amount from line 25 (if any)'),
    ['39', 6850000, 'Line 37 minus line 38', '$71,000.00 minus $2,500.00', '37 38'],
    from('40', 6780000, '30'), ['41', 70000, 'Line 39 minus line 40', '$68,500.00 minus $67,800.00', '39 40'],
    ['42', 70000, second, 'Lesser of $9,900.00 and $700.00', '36 41'],
    short('51', 0, 'Part 3 line 11 because Part 3 line 16 is positive or zero', 'P3/11 P3/16'),
    ['57', 0, through, 'Part 3 line 11 because Part 3 line 16 is positive or zero', 'P3/11 P3/16'],
    short('58', 0, 'Part 3 line 12 because Part 3 line 19 is positive or zero', 'P3/12 P3/19'),
    short('64', 0, 'Part 3 line 12 because Part 3 line 19 is positive or zero', 'P3/12 P3/19'),
  ], true);
  const high = estimate(business('1000.00'), { t4Slips: [t4('72300.00', '4039.10', '30.00')] });
  ledger(high, 'S8', 'Part 5', [
    short('14', 1000, 'Part 3 line 23 as a positive amount', 'P3/23'),
    short('15', 500, 'Lesser of $5.00 and $10.00', 'P3/20 14'),
    ['38', 0, 'Amount from line 25 (if any)', 'Line 25 is blank', 'P3/1 18'],
    short('65', 3000, 'Part 3 line 21 because Part 3 line 23 is negative', 'P3/21 P3/23'),
    short('66', 1000, 'Part 3 line 23 as a positive amount', 'P3/23'),
    short('67', 500, 'Lesser of $5.00 and $10.00, not below zero', 'P3/20 66'),
    ['68', 3500, 'Line 65 plus line 67', '$30.00 plus $5.00', '65 67'],
  ], true);
  const over = estimate(business('1000.00'), { t4Slips: [t4('4500.00', '159.50')] });
  ledger(over, 'S8', 'Part 5', [
    ['50', 4050, 'CPP overpayment', '$81.00 times 50%', '49 %cppSelfHalf'],
    short('86', 4050, 'Part 5 line 74 as a positive amount', '74'),
    ['87', 0, 'Line 85 minus line 86', '$0.00 minus $40.50, not below zero', '85 86'],
  ], true);
  ledger(over, 'T1', undefined, [['44800', 4050, 'CPP or QPP overpayment', 'Schedule 8, Part 5, line 50', 'P5/50']], true);
});

test.each([['4500.00', '59.50', z, 4950, 1000], ['72300.00', '4034.10', '40.00', 335610, 71800]] as const)(
  'Part 5 shows a loss or zero without creating a refund with T4 pay %s', (pay, paid, secondPaid, base, extra) => {
    // S8 pages 5 and 9. A -50 on row 41 above B cannot generate a $2 refund.
    // With a cent of profit, 4034.10 × 16.80672 still leaves one cent of room, which rounds to zero CPP.
    const t4Slips = [t4(pay, paid, secondPaid)];
    for (const [sales, net] of [[z, -5000], ['50.00', 0], ['50.01', 1]] as const) {
      const a = estimate(business(sales, { supplies: '50.00' }), { t4Slips });
      expect(a.amount('27')).toBe(net);
      expect(a.amount('15000')).toBe(dollars(pay) + net);
      expect([a.cpp('1'), a.cpp('4'), a.cpp('22'), a.cpp('31'), a.cpp('33')]).toEqual([net, net, net, net, dollars(pay) + net]);
      if (net > 0) expect([a.cpp('30'), a.cpp('42'), a.cpp('49')]).toEqual([1, 0, 0]);
      else {
        expect([a.cpp('30'), a.cpp('42'), a.cpp('36', 'Part 3b')]).toEqual([0, 0, base]);
        a.absent('43', 'S8', 'Part 5');
        if (pay === '72300.00') {
          // $40 ÷ 4% uses $1,000 of the $9,900 limit. Row 41 keeps the signed loss.
          expect([a.cpp('36'), a.cpp('39'), a.cpp('41')]).toEqual([890000, net, net]);
          ledger(a, 'S8', 'Part 5', [
            ['42', 0, second, 'No positive earnings on line 4. A loss cannot reduce CPP on employment income.', '4 36 41'],
          ], true);
        } else a.absent('34', 'S8', 'Part 5');
      }
      expect([a.amount('30800'), a.amount('22215')]).toEqual([base, extra]);
      a.absent('42100');
      a.absent('44800');
    }
  });

test('footnotes 1 and 2 prorate actual earnings before applying the monthly table', () => {
  // June birthday, 2500.01 × 6/12 = 1250.005 -> 1250.01. Alone below 1750.
  // With 1000 of pay, 750 remains exempt. 500.01 × 9.9% and 2% round to 49.50 and 10.
  const birthday = { birthYear: 2007, birthMonth: 6 };
  const alone = estimate(business('2500.01'), birthday);
  const mixed = estimate(business('2500.01'), { ...birthday, t4Slips: [t4('1000.00', z)] });
  expect([alone.cpp('1', 'Part 4'), alone.amount('42100'), mixed.cpp('1'), mixed.cpp('30'), mixed.amount('42100')])
    .toEqual([125001, 0, 125001, 50001, 5950]);
  expect(mixed.amount('27')).toBe(250001);
});

test.each(['box020', 'box048'])('catches oversized totals for %s before the sales check', box => {
  const answer = run(business(max), { t4aSlips: [slip({ [box]: max }), slip({ [box]: '0.01' })] });
  expect(answer).toMatchObject({ status: 'invalid', problems: [{ field: 't4aSlips[1].' + box }] });
});
test.each([['0.99', 0], ['1.00', 0], ['1.01', 100000]] as const)('T2204 footnote 1 uses actual earnings with sales of %s', (sales, expected) => {
  // The $1 cost leaves a loss, zero or one cent. Without positive earnings the small T4 goes to zero.
  const a = estimate(business(sales, { rent: '1.00' }), { t4Slips: [t4('1000.00', z, z, { box24: '1000.00', box18: '16.40' })] });
  expect(a.amount('1', 'T2204')).toBe(expected);
  expect(a.amount('45000')).toBe(1640);
});

const retirement = { box14: '1000.00', box15: null, box16: null, box18: null, box19: null, box20: '1000.00', box22: null };
const election = (status: string, month: number | null = null) => ({ status, month, receivedRetirementPensionAllYear: true });
const retiredOwner = { birthYear: 1959, t4aP: retirement };
const oas = (box18: string, box21: string | null = null) => ({ box18, box20: null, box21, box22: null });
const monthsOnA = (a: ReturnType<typeof estimate>) =>
  a.result.lines.find(r => r.ref.form === 'S8' && r.ref.part === 'Part 2' && r.ref.line === 'A')?.value;

test.each([
  [{ birthYear: 1953 }, 0, 0, 0, 0],
  [{ birthYear: 1953, t4aP: retirement }, 0, 0, 0, 0],
  [{ birthYear: 1959 }, 12, 11900, 4950, 6950],
  [{ ...retiredOwner, cppElection: election('none') }, 12, 11900, 4950, 6950],
  [{ ...retiredOwner, cppElection: election('electedBefore2025') }, 0, 0, 0, 0],
  [{ birthYear: 1963, t4aP: retirement }, 12, 11900, 4950, 6950],
  [{ birthYear: 1955, birthMonth: 6 }, 6, 5950, 2475, 3475],
  [{ birthYear: 1955, birthMonth: 6, t4aP: retirement, cppElection: election('none') }, 6, 5950, 2475, 3475],
] as const)('Schedule 8 Part 2 conditions d, f and g with business income %#', (details, months, due, credit, deduction) => {
  // Part 4 note 1: 4500 × A/12. Full-year 4500 - 3500 = 1000 gives 99 + 20.
  // Through June 2250 - 1750 = 500 gives 49.50 + 10. Half the base is the credit.
  // A continuing election or age 70 all year gives zero. The full profit stays on the T1.
  const a = estimate(business('4500.00'), details);
  expect(monthsOnA(a)).toEqual({ kind: 'count', count: months });
  expect([a.amount('27'), a.cpp('1', 'Part 4'), a.amount('42100'), a.amount('31000'), a.amount('22200')])
    .toEqual([450000, 37500 * months, due, credit, deduction]);
  if ('t4aP' in details) expect(a.amount('11400')).toBe(100000);
  expect(a.outcome).toEqual(due ? { kind: 'balanceOwing', amount: due } : { kind: 'zero' });
});

test.each([
  [1959, 1, 'electedIn2025', 6], [1959, 1, 'revokedIn2025', 6], [1955, 7, 'revokedIn2025', 1],
] as const)('Part 5 CPT30 only, born %i month %i, %s in month %i', (birthYear, birthMonth, status, month) => {
  // c: Jan–Jun. e: Jul–Dec. e + f: Feb–Jul. Each has six months.
  // Part 3 pay of 1750 uses all of E. Part 5 note 2 gives 2000 × 6/12 = 1000.
  // Rows 43 and 44 give 99 and 20. No T4 surplus. No income tax at these amounts.
  const a = estimate(business('2000.00'), { birthYear, birthMonth, t4aP: retirement,
    t4Slips: [t4('1750.00', z)], cppElection: election(status, month) });
  expect(monthsOnA(a)).toEqual({ kind: 'count', count: 6 });
  expect([a.cpp('1'), a.cpp('30'), a.amount('42100'), a.amount('22200'), a.amount('31000')])
    .toEqual([100000, 100000, 11900, 6950, 4950]);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
});

test('age 72 with employment and business returns all T4 CPP via Part 3a', () => {
  // Part 2(g) makes B to E zero. Part 5 rows 30 and 42 are zero. Box 16 is all excess.
  const a = estimate(business('4500.00'), { birthYear: 1953, t4Slips: [t4('4500.00', '59.50')] });
  expect([a.cpp('1'), a.cpp('30'), a.cpp('42'), a.amount('44800')]).toEqual([0, 0, 0, 5950]);
  a.absent('42100');
  expect(a.outcome).toEqual({ kind: 'refund', amount: 5950 });
});

test('no assumed election, disability months, retirement start exemption or separate Part 1 month', () => {
  const start = { ...questions, cppPensionStarted: true };
  const separate = { ...questions, cpt30ElectionOrRevocation: true };
  for (const [detail, code] of [
    [retiredOwner, 'SELF_CPP_ELECTION'],
    [{ ...retiredOwner, cppElection: election('electedIn2025', 6) }, 'SELF_CPP_MONTH'],
    [{ ...retiredOwner, cppElection: election('revokedIn2025', 6) }, 'SELF_CPP_MONTH'],
    [{ ...retiredOwner, questions: separate }, 'CPT30_ELECTION'],
    [{ ...retiredOwner, t4Slips: [t4('1750.00', z)], cppElection: election('electedIn2025', 6), questions: separate }, 'CPT30_ELECTION'],
    [{ ...retiredOwner, questions: start }, 'CPP_PENSION_STARTED'],
    [{ ...retiredOwner, cppElection: { ...election('none'), receivedRetirementPensionAllYear: false } }, 'CPP_PENSION_STARTED'],
    [{ birthYear: 1965, t4aP: retirement }, 'CPP_PENSION_STARTED'],
    [{ birthYear: 1963, t4aP: retirement, questions: start, t4Slips: [t4('1.00', z, z, { box26: z })] }, 'CPP_PENSION_STARTED'],
    [{ birthYear: 1963, t4aP: { ...retirement, box14: null, box16: '1000.00' } }, 'CPP_QPP_DISABILITY'],
    [{ questions: { ...questions, cppDisabilityPension: true } }, 'CPP_QPP_DISABILITY'],
  ] as const) {
    const answer = run(business('4500.00'), detail);
    expect(answer).toMatchObject({ status: 'unsupported', reasons: [{ code }] });
    expect(answer).not.toHaveProperty('outcome');
  }
  // No positive pensionable profit. The 50 loss reduces the pension to 950.
  expect(estimate(business(z, { office: '50.00' }), retiredOwner).amount('15000')).toBe(95000);
  expect(estimate(business('4500.00'), { birthYear: 1953, t4aP: retirement, questions: start }).amount('42100')).toBe(0);
});

test.each([
  ['88958.09', 9345399, 0], ['88958.10', 9345400, 0], ['88958.11', 9345401, 0],
  ['88958.13', 9345403, 0], ['88958.14', 9345404, 1], ['89958.10', 9445400, 15000],
] as const)('business profit %s and OAS recovery at D1 line 23500 row 16', (sales, before, recovery) => {
  // S8 Part 4 row 17 = 3356.10 + 1356 + 792. Add 10000 OAS, deduct 5504.10.
  // D1 rows 17–21: 15% above 93454. Four cents over gives a cent, 1000 over gives 150.
  const a = estimate(business(sales), { birthYear: 1959, t4aOas: oas('10000.00') });
  expect([a.amount('22200'), a.amount('23400'), a.amount('23500'), a.amount('23600')])
    .toEqual([550410, before, recovery, before - recovery]);
  if (recovery) expect(a.amount('42200')).toBe(recovery); else a.absent('42200');
});

test('OAS box 21 follows row 28, while pension boxes and EI precede the business loss', () => {
  const owner = { birthYear: 1953 };
  const loss = business(z, { office: '0.01' });
  const small = estimate(loss, { ...owner, t4aOas: oas('100.00', '1.00'), t4aP: retirement });
  // 100 + 1000 - .01 then add 1 on 14700, deducted at 25000.
  expect(['21', '28', '14700', '15000', '25000'].map(k => small.amount(k))).toEqual([110000,109999,100,110099,100]);
  const one = '0.01';
  for (const extra of [
    { t4aOas: oas(max, one) }, // D1 row 3 overflows even though total income fits.
    { ...interest(max), t4aOas: oas(one) }, { ...interest(max), t4aP: retirement },
    { ...interest(max), t4eSlips: [{ box7: '0%', box14: one, box15: one, hasStoppingBoxes: false }] },
    { t4aOas: oas(z, max), t5007Slips: [{ box10: one, box11NeedsReview: false }] },
  ]) expect(run(loss, { ...owner, ...extra }).status).toBe('invalid');
  // A cent of supplements after a cent of loss fits 15000. D1 then requires CRA advice.
  expect(run(loss, { ...owner, ...interest(max), t4aOas: oas(z, one) })).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'SUPPLEMENT_DEDUCTION' }],
  });
});

const disability = { birthYear: 1963, t4aP: { ...retirement, box14: null, box16: '1000.00' } };
const fourExcluded = { ...disability, t4aP: { ...disability.t4aP, box21: 4 } };
const disabilityYes = { ...questions, cppDisabilityPension: true };

// Schedule 8 p. 6: Part 4 line 3 floors a loss at zero. For a $2,000
// profit, line 1 prorated by A/12 stays below or equal to E for every A.
// A retirement start can change E separately (p. 3, note under the table).
test.each([null, 5, 12])('no T4, both retirement and disability benefits, box 21 = %s', box21 => {
  const both = { t4aP: { ...retirement, box16: '2000.00', box20: '3000.00', box21 }, questions: disabilityYes };
  const june = { ...both, birthYear: 1960, birthMonth: 6 };
  const loss = business(z, { office: '1500.00' });
  const profit = business('2000.00');
  for (const a of [estimate(loss, june), estimate(loss, { ...june, questions: { ...disabilityYes, cppPensionStarted: true } }),
    estimate(profit, { ...both, birthYear: 1963 }), estimate(profit, { ...june, birthMonth: 12 })]) {
    expect(monthsOnA(a)).toBeUndefined();
    expect(['22200','31000','42100'].map(k => a.amount(k))).toEqual([0,0,0]);
  }
  expect(run(profit, june)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'CPP_PENSION_STARTED' }] });
  expect(run(business('9000.00'), { ...both, birthYear: 1963 })).toMatchObject({ status: 'unsupported',
    reasons: [{ message: 'BrightTax cannot tell which months to use when your T4A(P) shows both retirement and disability benefits. Check Schedule 8 and your Service Canada records.' }] });
  const older = estimate(business('40000.00'), { ...both, birthYear: 1953 });
  expect(monthsOnA(older)).toEqual({ kind: 'count', count: 0 });
  expect(['1','14','15','17'].map(k => older.cpp(k, 'Part 4'))).toEqual([0,0,0,0]);
  expect(older.result.lines.find(l => l.ref.form === 'S8' && l.ref.line === 'A')?.working).toBe('Condition g): 70 or older all year');
  expect(older.cpp('8', 'Part 4')).toBe(0);
  expect(older.result.lines.find(l => l.ref.form === 'S8' && l.ref.line === 'E')?.working).toContain('70 or older all year');
});

test('age and conversion conflicts still allow a known zero without assuming any months', () => {
  const loss = business(z, { office: '1500.00' });
  for (const birthYear of [2007,1955,1959]) {
    const entry = { ...fourExcluded, birthYear };
    const small = estimate(business('3500.00'), entry);
    expect(monthsOnA(small)).toBeUndefined();
    expect(small.amount('42100')).toBe(0);
    expect(run(business('9000.00'), entry).status).toBe('unsupported');
  }
  // Keep the business loss within total income so it does not require Form T1A.
  const conversion = { ...fourExcluded, ...interest('2000.00'), birthYear: 1960, birthMonth: 4 };
  expect(monthsOnA(estimate(loss, conversion))).toBeUndefined();
  expect(run(business('1.00'), conversion)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'CPP_PENSION_STARTED' }] });
  const mixed = estimate(loss, { ...disability, t4Slips: [t4('5000.00', z, z, { box26: z })] });
  expect(mixed.result.lines.filter(l => l.ref.form === 'S8' && l.ref.part === 'Part 2')).toEqual([]);
  expect(['30800','22215'].map(k => mixed.amount(k))).toEqual([0,0]);
});

test('missing disability slip directs both workers and business owners to the excluded count', () => {
  for (const answer of [run(null, { questions: disabilityYes, t4Slips: [t4('9000.00', '327.25')] }),
    run(business('9000.00'), { questions: disabilityYes })]) {
    expect(answer).toEqual({ status: 'unsupported', reasons: [{
      field: 'questions.cppDisabilityPension', code: 'CPP_QPP_DISABILITY', cra: 'Schedule 8 Part 2, condition (b)',
      message: 'Enter your T4A(P) slip, including boxes 16, 20 and 21. Box 21 shows the months excluded because of disability. BrightTax cannot calculate this for a QPP disability pension or without the slip.',
    }] });
  }
});

test('Schedule 8 p. 6 note 1, January to April excluded, only a business', () => {
  // 54,000 × 8/12 = 36,000. Subtract table E of 2,333.33, then use 9.9% and 2%.
  const self = business('54000.00');
  const a = estimate(self, { ...fourExcluded, questions: disabilityYes });
  expect(estimate(self, fourExcluded).result).toEqual(a.result);
  expect(monthsOnA(a)).toEqual({ kind: 'count', count: 8 });
  expect(['1','3','4','5','6','7','8','9','10','11','12','13','14','15','16','17'].map(k => a.cpp(k, 'Part 4')))
    .toEqual([3600000,3600000,3600000,4753333,0,3600000,233333,3366667,333300,67333,0,67333,400633,166650,67333,233983]);
  expect(['42100','31000','22200'].map(k => a.amount(k))).toEqual([400633,166650,233983]);
  expect(a.amount('58280', 'SK428')).toBe(166650);
  for (const k of ['22215','30800','44800']) a.absent(k);
  for (const detail of [disability, { ...disability, questions: disabilityYes }, { questions: disabilityYes }]) {
    expect(run(self, detail)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'CPP_QPP_DISABILITY' }] });
  }
  expect(run(self, { ...fourExcluded, questions: { ...disabilityYes, cppBenefits: true } }))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'CPP_BENEFITS' }] });
});

test.each([
  ['1300.00', 24883, 45434, 30717, 0],
  ['1600.00', 54883, -14566, 8000, 7283],
] as const)('Schedule 8 pp. 7–11, four excluded months with pay, business and %s deducted', (paid, excess, due, deduction, refund) => {
  // T4: (20,000 − 2,333.33) × 4.95% and 1% = 874.50 and 176.67.
  // Part 5: 12,000 × 8/12 = 8,000. CPP = 792 + 160 less twice the excess.
  // Row 75 splits 248.83 or 476 at 83.1933% into 207.01 or 396 of base.
  const detail = { ...fourExcluded, t4Slips: [t4('20000.00', paid)] };
  const a = estimate(business('12000.00'), { ...detail, questions: disabilityYes });
  expect(estimate(business('12000.00'), detail).result).toEqual(a.result);
  expect(['1','24'].map(k => a.cpp(k, 'Part 3'))).toEqual([2000000,excess]);
  expect(['1','30','42','43','44','47','48','49','70','88'].map(k => a.cpp(k)))
    .toEqual([800000,800000,0,79200,16000,95200,2*excess,due,39600,deduction]);
  expect(['30800','22215','31000','22200'].map(k => a.amount(k))).toEqual([87450,17667,39600,deduction]);
  expect(a.amount('58240', 'SK428')).toBe(87450);
  expect(a.amount('58280', 'SK428')).toBe(39600);
  if (refund) {
    expect([a.cpp('50'), a.amount('44800')]).toEqual([refund,refund]);
    a.absent('42100');
  } else {
    expect(a.amount('42100')).toBe(due);
    a.absent('44800');
  }
});

test('all year excludes all net earnings and returns mixed income to Part 3a', () => {
  const all = { ...disability, t4aP: { ...disability.t4aP, box21: 12 }, questions: disabilityYes };
  const self = business('90000.00');
  const alone = estimate(self, all);
  expect(['1','14','15','17'].map(k => alone.cpp(k, 'Part 4'))).toEqual([0,0,0,0]);
  const both = estimate(self, { ...all, t4Slips: [t4('75000.00', '4034.10', '148.00')] });
  expect(['1','30','42'].map(k => both.cpp(k))).toEqual([0,0,0]);
  expect(['30800','22215','44800'].map(k => both.amount(k))).toEqual([0,0,418210]);
  for (const k of ['31000','22200','42100']) both.absent(k);
});

test('unknown months with zero T4 pensionable earnings allow only known business amounts', () => {
  const detail = { ...disability, questions: disabilityYes, t4Slips: [t4('5000.00', z, z, { box26: z })] };
  const a = estimate(business('3500.00'), detail);
  expect(monthsOnA(a)).toBeUndefined();
  expect([a.cpp('30'), a.cpp('42'), a.amount('30800'), a.amount('22215')]).toEqual([0,0,0,0]);
  a.absent('44800');
  expect(run(business('3600.00'), detail)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'CPP_QPP_DISABILITY' }] });
});

const unknownWhy = 'CPP months are unknown and do not change the result. There is no T4 pay. '
  + 'Net self-employment income does not exceed the annual basic exemption of $3,500.00. '
  + 'Prorating both by the same months leaves no earnings subject to CPP.';

test('Schedule 8 Part 4 note 1: a profit up to the annual exemption gives zero for every month count', () => {
  // Independently use Part 2(g) then (f) to produce 0–12 known months. Printed E in cents.
  const exemptions = [0, 29167, 58333, 87500, 116667, 145833, 175000, 204167, 233333, 262500, 291667, 320833, 350000];
  for (const [months, exemption] of exemptions.entries()) {
    const person = { birthYear: months ? 1955 : 1954, birthMonth: months || 1 };
    for (const sales of ['2000.00', '3499.99', '3500.00']) {
      // Row 1 = profit × months / 12 to cents. At 3500 this equals E, and below it
      // rounding is monotone, so both earnings bases and the sum on row 14 are zero.
      const a = estimate(business(sales), person);
      expect(monthsOnA(a)).toEqual({ kind: 'count', count: months });
      expect(a.cpp('8', 'Part 4')).toBe(exemption);
      expect(a.cpp('1', 'Part 4')).toBe(Math.floor((dollars(sales) * months + 6) / 12));
      expect(['6', '9', '14'].map(k => a.cpp(k, 'Part 4'))).toEqual([0, 0, 0]);
    }
    // At 3600 the prorated base is 300 per month less E. Round each contribution separately.
    const base = 30000 * months - exemption;
    const due = Math.floor((99 * base + 500) / 1000) + Math.floor((2 * base + 50) / 100);
    expect(estimate(business('3600.00'), person).cpp('14', 'Part 4')).toBe(due);
  }
});

test.each([
  [disability, 't4aP.box16', 'CPP_QPP_DISABILITY'],
  [{ questions: { ...questions, cppDisabilityPension: true } }, 'questions.cppDisabilityPension', 'CPP_QPP_DISABILITY'],
  [retiredOwner, 'cppElection', 'SELF_CPP_ELECTION'],
] as const)('unknown months for %s never appear as a known count', (detail, field, code) => {
  for (const self of [business('2000.00'), business('3500.00'), business('4500.00', { office: '1000.00' })]) {
    const a = estimate(self, detail);
    expect(monthsOnA(a)).toBeUndefined();
    expect(a.result.lines.filter(l => l.ref.form === 'S8')).toHaveLength(3);
    ledger(a, 'S8', 'Part 4', [
      ['14', 0, 'CPP contributions payable on self-employment income and other earnings', unknownWhy,
        'T1/27 %cppBasicExemption @t4Slips @' + field + ' @questions.cppPensionStarted'],
      ['15', 0, 'Base CPP contributions on self-employment income and other earnings', 'No base contribution is payable', '14'],
      ['17', 0, 'Deduction for CPP contributions on self-employment income and other earnings', 'No base or additional contributions are payable', '14'],
    ]);
    expect(['22200', '31000', '42100'].map(k => a.amount(k))).toEqual([0, 0, 0]);
    expect(a.outcome).toEqual({ kind: 'zero' });
    if (field === 't4aP.box16') expect([a.amount('11400'), a.amount('11410')]).toEqual([100000, 100000]);
  }
  // At most five cents above E after proration. Both 9.9% and 2% round to zero.
  // At six cents, 12 months gives one cent of base CPP while zero months gives none.
  for (const sales of ['3500.01', '3500.02', '3500.03', '3500.04', '3500.05']) {
    const a = estimate(business(sales), detail);
    expect(monthsOnA(a)).toBeUndefined();
    expect(['22200', '31000', '42100'].map(k => a.amount(k))).toEqual([0, 0, 0]);
  }
  for (const sales of ['3500.06', '3600.00']) {
    expect(run(business(sales), detail)).toMatchObject({ status: 'unsupported', reasons: [{ field, code }] });
  }
});

test('a business keeps the election check even with explicit zero pensionable T4 earnings', () => {
  const noCpp = { ...retiredOwner, t4Slips: [t4('3500.00', z, z, { box26: z })] };
  expect(run(business('1.00'), noCpp)).toMatchObject({ status: 'invalid', problems: [{ field: 'cppElection' }] });
  expect(run(business('1.00'), { ...noCpp, questions: { ...questions, cpt30ElectionOrRevocation: true } }))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'CPT30_ELECTION' }] });
});

test('a T4 using the exemption still needs months, a T4 with no pay does not', () => {
  const self = business('2000.00');
  const pay = { t4Slips: [t4('3500.00', z)] };
  expect(run(self, { ...disability, ...pay })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'CPP_QPP_DISABILITY' }] });
  expect(run(self, { ...retiredOwner, ...pay })).toMatchObject({ status: 'invalid', problems: [{ field: 'cppElection' }] });
  for (const paid of [z, '5.00']) {
    // Part 5 rows 30/42 = zero. Part 3 has no earnings. Any deduction is all excess.
    const a = estimate(self, { ...disability, t4Slips: [t4(z, paid)] });
    expect(monthsOnA(a)).toBeUndefined();
    if (paid === z) {
      expect([a.cpp('14', 'Part 4'), a.cpp('15', 'Part 4'), a.amount('22215'), a.amount('30800')]).toEqual([0, 0, 0, 0]);
      expect(a.outcome).toEqual({ kind: 'zero' });
      continue;
    }
    expect([a.cpp('30'), a.cpp('42'), a.amount('22215'), a.amount('30800')]).toEqual([0, 0, 0, 0]);
    const sources = 'T1/27 %cppBasicExemption @t4Slips @t4aP.box16 @questions.cppPensionStarted';
    ledger(a, 'S8', 'Part 5', [
      ['30', 0, 'Self-employment income and other earnings subject to base and first additional contributions', unknownWhy, sources],
      ['42', 0, 'Self-employment income and other earnings subject to second additional contributions', unknownWhy, sources],
    ]);
    ledger(a, 'S8', 'Part 3a', [
      ['25', 0, 'Base CPP contributions through employment income', unknownWhy, sources],
      ['28', 0, 'Deduction for CPP enhanced contributions on employment income', unknownWhy, sources],
      ['29', 500, 'CPP overpayment', 'No T4 pay. All CPP in boxes 16 and 16A is excess.',
        '@t4Slips[0].box16 @t4Slips[0].box16A'],
    ]);
    expect(a.outcome).toEqual({ kind: 'refund', amount: 500 });
  }
});

test('the 2025 pension start note still matters below the exemption, even alongside a disability pension', () => {
  for (const detail of [
    { ...disability, questions: { ...questions, cppPensionStarted: true } },
    { ...retiredOwner, questions: { ...questions, cppPensionStarted: true } },
    { ...retiredOwner, cppElection: { ...election('none'), receivedRetirementPensionAllYear: false } },
    { birthYear: 1965, t4aP: retirement },
  ]) expect(run(business('2000.00'), detail)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'CPP_PENSION_STARTED' }] });
});

test('missing CPT30 details come first and separate stop or restart months have a next step', () => {
  const help = 'BrightTax cannot use a separate self-employment election or revocation month on Schedule 8 line 50372 or 50374. Complete Schedule 8 by hand or ask the CRA for help.';
  const employee = { t4Slips: [t4('3500.00', z)], questions: { ...questions, cpt30ElectionOrRevocation: true } };
  expect(run(null, employee)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'CPT30_ELECTION',
    message: 'Check the missing CPP election details. For a CPT30 change, check the month you gave the form to your employer. ' + help }] });
  expect(run(business('4500.00'), { ...retiredOwner, cppElection: election('electedIn2025', 6) }))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'SELF_CPP_MONTH', message: 'The month field is for Form CPT30 given to an employer. ' + help }] });
  expect(run(business('4500.00'), retiredOwner)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'SELF_CPP_ELECTION',
    message: 'Confirm whether a CPP election applies to your self-employment income. Choose none if you made no election. ' + help }] });
});

test.each([
  [1963, 12, 11900, 4950, 6950, 8100],
  [1953, 0, 0, 0, 0, 20000],
])('one T4A with a pension and business fees, born in %i', (birthYear, months, due, credit, deduction, refund) => {
  // 5000-G: box 016 goes to 11500 at either age. Box 048 is already in sales.
  // D1 and SK428 cap the $2,500 pension at $2,000 and $1,000. CPP benefits do not qualify.
  // S8 Part 4 at 62: (4500 - 3500) × (9.9% + 2%) = 119, split 49.50 and 69.50.
  // At 72 there are no CPP months. No income tax either way, so refund $200 less CPP.
  const a = estimate(business('4500.00'), { birthYear, t4aP: retirement,
    t4aSlips: [slip({ box016: '2500.00', box048: '4500.00', box022: '200.00' })] });
  expect(['11400', '11500', '21', '13499', '13500', '15000'].map(k => a.amount(k)))
    .toEqual([100000, 250000, 350000, 450000, 450000, 800000]);
  expect([a.amount('31400'), a.amount('58360', 'SK428')]).toEqual([200000, 100000]);
  expect(monthsOnA(a)).toEqual({ kind: 'count', count: months });
  expect(['42100', '31000', '22200', '23600', '43700'].map(k => a.amount(k)))
    .toEqual([due, credit, deduction, 800000 - deduction, 20000]);
  expect(a.outcome).toEqual({ kind: 'refund', amount: refund });
});

test.each(['box020', 'box048'])('a pension on the same T4A still requires unsigned %s', box => {
  const answer = run(null, { t4aSlips: [slip({ box016: '2500.00', [box]: '-0.01' })] });
  expect(answer).toMatchObject({ status: 'invalid', problems: [{ field: 't4aSlips[0].' + box }] });
});

test.each([1963, 1953])('a business loss offsets RRIF income, born in %i', birthYear => {
  // T4RIF box 16 goes to 13000 at 62 and to 11500 at 72. Only the latter earns
  // the pension amounts. T1 rows 21 + 27 = $1,200 - $250. Refund all of box 28.
  const a = estimate(business(z, { office: '250.00' }), { birthYear,
    t4rifSlips: [{ box16: '1200.00', box22: null, box28: '50.00' }] });
  if (birthYear === 1953) {
    expect([a.amount('11500'), a.amount('31400'), a.amount('58360', 'SK428')]).toEqual([120000, 120000, 100000]);
    a.absent('13000');
  } else {
    expect(a.amount('13000')).toBe(120000);
    a.absent('11500');
    a.absent('31400');
    a.absent('58360', 'SK428');
  }
  expect(['21', '27', '15000', '43700'].map(k => a.amount(k))).toEqual([120000, -25000, 95000, 5000]);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 5000 });
});

const rrif = (box16: string) => ({ box16, box22: null, box28: null });
test.each([
  // A cent above safe cents on 11500, 13000, D1 line 31400 row 8 or T1 row 21.
  // Row 27 would bring each back within range. Schedule 3 includes half the two-cent gain.
  ['t4rifSlips[0].box16', { birthYear: 1953, t4aSlips: [slip({ box016: max })], t4rifSlips: [rrif('0.01')] }],
  ['t4rifSlips[0].box16', { birthYear: 1963, t4aSlips: [slip({ box028: '0.01' })], t4rifSlips: [rrif(max)] }],
  ['t4rspSlips[0].box16', { birthYear: 1953, t4aSlips: [slip({ box016: max })],
    t4rspSlips: [{ box16: '0.01', hasOtherAmounts: false, meetsConditions: true }] }],
  ['t4rifSlips[0].box16', { birthYear: 1963, t4rifSlips: [rrif(max)],
    capitalGains: { meetsConditions: true, dispositions: [{ type: 'shares', proceeds: '1.02', adjustedCostBase: '1.00', outlaysAndExpenses: z }] } }],
] as const)('a business loss cannot hide an oversized pension total at %s, case %#', (field, changes) => {
  const answer = run(business(z, { office: '0.01' }), changes);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  expect(JSON.stringify(answer)).not.toContain(max);
});

const allowance = t4(z, z, z, { box66: '0.01' });
test('Schedule 8 page 1 excludes a retiring allowance from employment income', () => {
  // Part 4 row 9 = 3500.25 - 3500. Rows 10 and 11 round 25 cents × 9.9% and 2%
  // to 2 and 1 cents. Row 14 = 3, row 15 = 2 / 2 = 1, row 17 = 1 + 1 = 2.
  // 3500.25 + .01 + 12628.83 - .02 = 16129.07. At 14.5%, tax 2338.72
  // less credit on 16129.01 (2338.71) leaves .01 plus .03 CPP. SK tax is zero.
  const a = estimate(business('3500.25'), { t4Slips: [allowance], ...interest('12628.83'),
    maritalStatus: 'married', partner: { ...household.partner, netIncome: '16129.00' } });
  expect(['22200', '31000', '42100', '48500'].map(k => a.amount(k))).toEqual([2, 1, 3, 4]);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 4 });
  expect(['9', '10', '11', '14', '15', '17'].map(k => a.cpp(k, 'Part 4'))).toEqual([25, 2, 1, 3, 1, 2]);
});

test.each([['0.00', 1], ['0.02', -1]] as const)('Part 4 with a retiring allowance and %s expenses', (office, net) => {
  // Row 1 keeps the sign. Row 3 floors losses and row 9 is zero below the exemption.
  const a = estimate(business('0.01', { office }), { t4Slips: [allowance] });
  expect([a.cpp('1', 'Part 4'), a.cpp('14', 'Part 4')]).toEqual([net, 0]);
  expect(a.result.lines.some(l => l.ref.form === 'S8' && !['Part 2', 'Part 4'].includes(l.ref.part!))).toBe(false);
});

test.each(['box16', 'box16A'])('CPP in %s beside a retiring allowance still reaches Part 3a', box => {
  // No pensionable earnings. Part 5 rows 30 and 42 are zero, so Part 3a row 29 refunds all CPP.
  const a = estimate(business('0.01'), { t4Slips: [{ ...allowance, [box]: '5.00' }] });
  expect([a.cpp('24', 'Part 3'), a.cpp('29', 'Part 3a'), a.amount('44800')]).toEqual([500, 500, 500]);
});

test.each([[z, 0, 25], ['1.00', 100, 125]] as const)('T4 pay with box 26 of %s still uses Part 5', (box26, pay, excess) => {
  // Rows 25 and 29 leave 3500 or 3499 of exemption. Row 30 subtracts it from 3500.25.
  const a = estimate(business('3500.25'), { t4Slips: [t4('1.00', z, z, { box26 })] });
  expect([a.cpp('1', 'Part 3'), a.cpp('30')]).toEqual([pay, excess]);
});

test.each([
  { cppElection: election('electedIn2025', 3) },
  { cppElection: election('revokedIn2025', 3) },
  { questions: { ...questions, cpt30ElectionOrRevocation: true } },
])('a separate election month is unnecessary only for certain zero CPP %#', details => {
  // For 50372 or 50374, even the full cent of profit is below E in every nonzero month.
  const owner = { ...retiredOwner, ...details, t4Slips: [allowance] };
  const a = estimate(business('0.01'), owner);
  expect(monthsOnA(a)).toBeUndefined();
  expect(a.cpp('14', 'Part 4')).toBe(0);
  expect(run(business('3500.06'), owner).status).toBe('unsupported');
});

test('Part 5 does not invent a month count for a loss or zero with only T4 deductions', () => {
  // Unknown disability months. With no employment pay, the full $5 is excess for every month count.
  for (const sales of [z, '1.00']) {
    const a = estimate(business(sales, { rent: '1.00' }), { ...disability, t4Slips: [t4(z, '5.00')] });
    expect(monthsOnA(a)).toBeUndefined();
    expect(a.result.lines.some(l => l.ref.form === 'S8' && l.ref.part === 'Part 5')).toBe(false);
    expect([a.cpp('29', 'Part 3a'), a.amount('44800')]).toEqual([500, 500]);
  }
});

test('Part 5 rows 28 and 30 floor the largest loss before subtraction can overflow', () => {
  // $1 of wages and MAX less $1 of interest cover the loss. Row 29 = 3500 - 1.
  const a = estimate(business(z, { insurance: max }), { ...interest('90071992547408.91'), t4Slips: [t4('1.00', z)] });
  expect([a.cpp('1'), a.cpp('22'), a.cpp('28'), a.cpp('29'), a.cpp('30'), a.cpp('42')])
    .toEqual([-Number.MAX_SAFE_INTEGER, -Number.MAX_SAFE_INTEGER, 0, 349900, 0, 0]);
  expect(a.outcome).toEqual({ kind: 'zero' });
});

test('non-pensionable wages and a loss need no assumed election for a pension started in 2025', () => {
  // No pensionable pay and no profit. Part 3b has zero contributions for any election.
  const a = estimate(business(z, { rent: '1.00' }), { ...retiredOwner, t4Slips: [t4('100.00', z, z, { box26: z })],
    questions: { ...questions, cppPensionStarted: true } });
  expect(a.result.lines.some(l => l.ref.form === 'S8' && l.ref.part === 'Part 5')).toBe(false);
  expect([a.cpp('36', 'Part 3b'), a.amount('22215'), a.amount('30800')]).toEqual([0, 0, 0]);
});
