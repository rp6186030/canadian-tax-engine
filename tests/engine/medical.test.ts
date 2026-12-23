import { describe, expect, test } from 'vitest';
import federalJson from '../../data/2025/federal.json';
import skJson from '../../data/2025/saskatchewan.json';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { MEDICAL_CARE_QUESTION, MEDICAL_CONDITIONS_QUESTION, MEDICAL_ELIGIBLE_EXPENSES_URL, MEDICAL_EXPENSES_QUESTION, MEDICAL_WAGE_LOSS_QUESTION } from '../../engine/input/sections/medicalExpenses';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';
import type { FormId } from '../../engine/result';

const files = { federal: parseRateFile(federalJson), saskatchewan: parseRateFile(skJson) };
const claim = (expenses = '7000.00', changes = {}) => ({ expenses, meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false, ...changes });
const entries = (pay = '10000.00', changes = {}) => ({
  taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, ...NO_ENTRIES,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
  t4Slips: [{ box10: 'SK', box14: pay, box16: null, box16A: null, box18: null, box20: null, box22: null,
    box24: '0.00', box26: '0.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null,
    box52: null, box55: null, hasOtherBoxesOrCodes: false }], medicalExpenses: claim(), ...changes,
});
function estimate(raw = entries()) {
  const answer = calculateReturn(raw, files);
  expect(answer.status).toBe('estimate');
  if (answer.status !== 'estimate') throw new Error('Expected estimate');
  return answer;
}
const row = (raw: ReturnType<typeof entries>, line: string, form: FormId = 'T1', part?: string) =>
  estimate(raw).result.lines.find(r => r.ref.form === form && r.ref.line === line && r.ref.part === part);
const amount = (raw: ReturnType<typeof entries>, line: string, form: FormId = 'T1') => row(raw, line, form)?.value;

describe('medical expense thresholds from the printed forms', () => {
  // T1 rows 108-110 / SK428 rows 46-48: max(0, expenses - min(3% net, limit)).
  test.each([
    ['10000.00', '299.99', '0.00', '0.00'], ['10000.00', '300.00', '0.00', '0.00'],
    ['10000.00', '300.01', '0.01', '0.01'], ['100000.00', '5000.00', '2166.00', '2319.00'],
    ['94466.49', '5000.00', '2166.01', '2319.00'], ['94466.50', '5000.00', '2166.00', '2319.00'],
    ['94466.67', '5000.00', '2166.00', '2319.00'],
    ['89366.49', '5000.00', '2319.01', '2319.01'], ['89366.50', '5000.00', '2319.00', '2319.00'],
    ['89366.67', '5000.00', '2319.00', '2319.00'],
  ])('%s income, %s expenses', (pay, expenses, fed, sk) => {
    const raw = entries(pay, { medicalExpenses: claim(expenses) });
    expect(amount(raw, '33200')).toEqual({ kind: 'money', amount: dollars(fed!) });
    expect(amount(raw, '58769', 'SK428')).toEqual({ kind: 'money', amount: dollars(sk!) });
  });

  test('null and a zero claim with false answers are identical', () => {
    const none = estimate(entries('10000.00', { medicalExpenses: null }));
    const zero = estimate(entries('10000.00', { medicalExpenses: claim('0.00', { meetsConditions: false }) }));
    expect(zero).toEqual(none);
  });

  // A $10,000 income has $300 threshold. 25% of $6,700 = $1,675, capped at $1,504.
  test('the refundable supplement reaches the refund', () => {
    expect(estimate().outcome).toEqual({ kind: 'refund', amount: dollars('1504.00') });
  });
  // At $50,000: 3% = $1,500; $3,500 eligible. Federal 14.5% = $507.50,
  // SK 10.5% = $367.50; supplement = 875 - (50,000 - 33,294)*5% = $39.70.
  test('both credits and the supplement reduce the balance by $914.70', () => {
    const base = estimate(entries('50000.00', { medicalExpenses: null }));
    const medical = estimate(entries('50000.00', { medicalExpenses: claim('5000.00') }));
    expect(base.outcome.kind).toBe('balanceOwing'); expect(medical.outcome.kind).toBe('balanceOwing');
    if (base.outcome.kind === 'balanceOwing' && medical.outcome.kind === 'balanceOwing') {
      expect(base.outcome.amount - medical.outcome.amount).toBe(dollars('914.70'));
    }
  });
});

describe('refundable supplement eligibility and boundaries', () => {
  // 5000-D1 p9: earned >=4390, AFNI <63374, threshold 33294, maximum 1504,
  // 25% of eligible medical expenses, reduced by 5% of excess AFNI.
  test.each([
    ['4389.99', '7000.00', '0.00'], ['4390.00', '7000.00', '1504.00'], ['4390.01', '7000.00', '1504.00'],
    ['33293.99', '10000.00', '1504.00'], ['33294.00', '10000.00', '1504.00'],
    ['33294.10', '10000.00', '1503.99'], ['63373.80', '10000.00', '0.01'],
    ['63374.00', '10000.00', '0.00'], ['63374.01', '10000.00', '0.00'],
    ['10000.00', '6315.97', '1503.99'], ['10000.00', '6316.00', '1504.00'], ['10000.00', '6316.01', '1504.00'],
    ['50000.00', '1501.00', '0.00'],
  ])('%s income and %s expenses yield %s', (pay, expenses, expected) => {
    expect(amount(entries(pay, { medicalExpenses: claim(expenses) }), '45200')).toEqual({ kind: 'money', amount: dollars(expected) });
  });
  test.each([2007, 2008])('age boundary: born %s', birthYear => {
    expect(amount(entries('10000.00', { birthYear }), '45200')).toEqual({ kind: 'money', amount: dollars(birthYear === 2007 ? '1504.00' : '0.00') });
  });
  test('no T4 means no supplement, while medical credits are still built', () => {
    const raw = entries('0.00', { t4Slips: [], otherInterest: { creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip: '10000.00' } });
    expect(amount(raw, '45200')).toEqual({ kind: 'money', amount: dollars('0.00') });
    expect(amount(raw, '33200')).toEqual({ kind: 'money', amount: dollars('6700.00') });
  });
  test('RPP and dues reduce earned income; RRSP does not', () => {
    const raw = entries('5000.00');
    const slip = raw.t4Slips[0]!;
    expect(amount({ ...raw, t4Slips: [{ ...slip, box20: '300.00', box44: '310.01' }] } as unknown as ReturnType<typeof entries>, '45200')).toEqual({ kind: 'money', amount: 0 });
    expect(amount({ ...raw, t4Slips: [{ ...slip, box20: '300.00', box44: '310.00' }] } as unknown as ReturnType<typeof entries>, '45200')).toEqual({ kind: 'money', amount: dollars('1504.00') });
  });
});

describe('refusals and privacy', () => {
  test.each(['expenses', 'meetsConditions', 'wageLossPlanIncome', 'attendantOrFacilityCare'])('missing %s is invalid', key => {
    const medical: Record<string, unknown> = claim(); delete medical[key];
    expect(calculateReturn(entries('10000.00', { medicalExpenses: medical }), files).status).toBe('invalid');
  });
  test.each([undefined, {}, 'private-value', { ...claim(), expenses: null }, { ...claim(), expenses: '-1.00' },
    { ...claim(), expenses: '90071992547409.92' }, { ...claim(), expenses: 100 },
    { ...claim(), meetsConditions: 'private-value' }, { ...claim(), 'private-field': 'private-value' }])('invalid input is not repeated', medicalExpenses => {
    const result = calculateReturn(entries('10000.00', { medicalExpenses }), files);
    expect(result.status).toBe('invalid'); expect(JSON.stringify(result)).not.toContain('private-value'); expect(JSON.stringify(result)).not.toContain('private-field');
  });
  test('a safe individual amount that overflows a total gives a field error', () => {
    expect(calculateReturn(entries('10000.00', { medicalExpenses: claim('90071992547409.91') }), files)).toMatchObject({ status: 'invalid', problems: [{ field: 'medicalExpenses.expenses' }] });
  });
  test.each([{ meetsConditions: false }, { attendantOrFacilityCare: true }, { wageLossPlanIncome: true }])('unsupported circumstances have no number', changes => {
    const answer = calculateReturn(entries('10000.00', { medicalExpenses: claim('7000.00', changes) }), files);
    expect(answer.status).toBe('unsupported'); expect(answer).not.toHaveProperty('result'); expect(answer).not.toHaveProperty('outcome');
  });
  test.each(['4389.99', '63374.00'])('wage loss cannot change an already ineligible claim at %s', pay => {
    expect(estimate(entries(pay, { medicalExpenses: claim('7000.00', { wageLossPlanIncome: true }) }))).toHaveProperty('result');
  });
  test('AMT still refuses a medical claim', () => {
    // $600,000 pay, $500,000 dues: T691 adjusted income $350,000. Medical claim
    // $6,166 raises 33800 by $894.07; half enters row 98, still far below gross AMT.
    const raw = entries('600000.00', { medicalExpenses: claim('9000.00') });
    const answer = calculateReturn({ ...raw, t4Slips: [{ ...raw.t4Slips[0], box44: '500000.00' }] }, files);
    expect(answer).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED' }] });
    expect(answer).not.toHaveProperty('outcome');
  });
  test('residence and medical expenses for others remain blocked', () => {
    expect(checkInput(entries('10000.00', { residentOfSaskatchewanAllYear: false })).status).toBe('unsupported');
    const raw = entries();
    expect(checkInput({ ...raw, questions: { ...raw.questions, medicalExpensesForOthers: true } }).status).toBe('unsupported');
  });
});

test('medical questions are complete, plain sentence lists with an unsure answer', () => {
  expect(MEDICAL_CONDITIONS_QUESTION.split('\n')).toEqual([
    '- Answer yes only if every statement below is true. Answer no if you are unsure; BrightTax will give a reason and no estimate for a positive claim.',
    '- You paid these expenses for yourself.',
    '- All the expenses were paid in one period of 12 months in a row ending in 2025.',
    '- Neither you nor anyone else claimed these expenses for 2024, and no one else is claiming them for 2025.',
    '- Each expense meets the CRA rules for that expense. Check the CRA list of eligible medical expenses and its required documents before answering.',
    '- You excluded amounts that you or someone else were or will be reimbursed for, unless the reimbursement is included in income and is not deducted anywhere else on the return.',
    '- You have receipts showing who was paid, and any prescription, written certification or CRA-approved Form T2201 required for each expense. Keep these records; do not enter personal details here.',
    '- None of these expenses is also claimed as a disability supports deduction or for the multigenerational home renovation tax credit.',
    '- This is not a return for someone who died. BrightTax does not yet handle the special medical expense period for a death.',
  ]);
  expect(MEDICAL_ELIGIBLE_EXPENSES_URL).toMatch(/^https:\/\/www.canada.ca\//);
  expect(MEDICAL_EXPENSES_QUESTION).toBe('Enter the total eligible medical expenses you paid for yourself in one period of 12 months in a row ending in 2025, after reimbursements. Enter each expense once, including any eligible health plan premiums. Enter "0.00" if zero, or say that you have no claim.');
  expect(MEDICAL_CARE_QUESTION).toBe('Does this claim include attendant care, or care in a nursing home, group home, school, institution or other facility? Answer yes if you are unsure. BrightTax cannot yet apply the rules linking these expenses and the disability amount.');
  expect(MEDICAL_WAGE_LOSS_QUESTION).toBe('Does any employment income on your T4 slips come from a wage-loss replacement plan? Answer yes if you are unsure. BrightTax gives no estimate if excluding that income could affect the refundable medical expense supplement.');
});
