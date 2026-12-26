import { expectMinimumTax } from './minimum-tax-assertions';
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
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';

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
    ['33294.01', '10000.00', '1504.00'], ['33294.10', '10000.00', '1503.99'], ['63373.80', '10000.00', '0.01'],
    ['63373.99', '10000.00', '0.00'],
    ['63374.00', '10000.00', '0.00'], ['63374.01', '10000.00', '0.00'],
    ['10000.00', '6315.97', '1503.99'], ['10000.00', '6315.98', '1504.00'], ['10000.00', '6315.99', '1504.00'],
    ['10000.00', '6316.00', '1504.00'], ['10000.00', '6316.01', '1504.00'],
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
    expect(estimate(entries('0.00', { t4Slips: [] })).outcome).toEqual({ kind: 'zero' });
  });
  test('RPP and dues reduce earned income; RRSP does not', () => {
    const raw = entries('5000.00');
    const slip = raw.t4Slips[0]!;
    expect(amount({ ...raw, t4Slips: [{ ...slip, box20: '300.00', box44: '310.01' }] } as unknown as ReturnType<typeof entries>, '45200')).toEqual({ kind: 'money', amount: 0 });
    expect(amount({ ...raw, t4Slips: [{ ...slip, box20: '300.00', box44: '310.00' }] } as unknown as ReturnType<typeof entries>, '45200')).toEqual({ kind: 'money', amount: dollars('1504.00') });
    const negative = entries('10000.00', { rrsp: { unusedContributions: '20000.00', contributionsMar4ToDec31of2025: '0.00', contributionsJan1ToMar2of2026: '0.00', deductionLimit: '20000.00', amountToDeduct: '20000.00' } });
    expect(amount(negative, '45200')).toEqual({ kind: 'money', amount: dollars('1504.00') });
    expect(row(negative, '1', '5000-D1', 'Line 45200 worksheet')?.value).toEqual({ kind: 'money', amount: dollars('-10000.00') });
    expect(row(negative, '5', '5000-D1', 'Line 45200 worksheet')?.value).toEqual({ kind: 'money', amount: 0 });
  });
});

describe('refusals and privacy', () => {
  test.each(['expenses', 'meetsConditions', 'wageLossPlanIncome', 'attendantOrFacilityCare'])('missing %s is invalid', key => {
    const medical: Record<string, unknown> = claim(); delete medical[key];
    expect(calculateReturn(entries('10000.00', { medicalExpenses: medical }), files).status).toBe('invalid');
  });
  test.each([undefined, {}, 'private-value', { ...claim(), expenses: null }, { ...claim(), expenses: '-1.00' },
    { ...claim(), expenses: '90071992547409.92' }, { ...claim(), expenses: 100 },
    { ...claim(), meetsConditions: 'private-value' }, { ...claim(), wageLossPlanIncome: 'private-value' },
    { ...claim(), attendantOrFacilityCare: 'private-value' }, { ...claim(), 'private-field': 'private-value' }])('invalid input is not repeated', medicalExpenses => {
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
  test('a supplement fully removed by the reduction is unaffected by wage-loss income', () => {
    // 25% of ($1,501 - $1,500) is $0.25; reduction is $835.30, so zero either way.
    expect(amount(entries('50000.00', { medicalExpenses: claim('1501.00', { wageLossPlanIncome: true }) }), '45200')).toEqual({ kind: 'money', amount: 0 });
  });
  test('a supplement rounded to zero does not attribute the zero to an income reduction', () => {
    // $300.01 expenses less 3% of $10,000 leaves $0.01; 25% rounds to zero.
    // Income is below the reduction threshold, so worksheet row 15 is also zero.
    const raw = entries('10000.00', { medicalExpenses: claim('300.01', { wageLossPlanIncome: true }) });
    expect(amount(raw, '33200')).toEqual({ kind: 'money', amount: dollars('0.01') });
    expect(row(raw, '15', '5000-D1', 'Line 45200 worksheet')?.value).toEqual({ kind: 'money', amount: 0 });
    expect(row(raw, '45200')).toMatchObject({
      value: { kind: 'money', amount: 0 },
      working: '5000-D1, Line 45200 worksheet, line 16. The supplement comes to zero even when all of your T4 pay is counted, so wage-loss replacement plan income does not change it.',
    });
  });
  test('a zero supplement does not claim wage-loss pay met the earned-income test', () => {
    const raw = entries('50000.00', { medicalExpenses: claim('1800.00') });
    const slips = [{ ...raw.t4Slips[0], box16: '2766.75', box18: '820.00', box24: '50000.00', box26: '50000.00' }];
    const regular = estimate(entries('50000.00', { t4Slips: slips, medicalExpenses: claim('1800.00') }));
    const wageLoss = estimate(entries('50000.00', { t4Slips: slips, medicalExpenses: claim('1800.00', { wageLossPlanIncome: true }) }));
    // 5000-D1 row 16 is already zero after the income reduction. Changing only the
    // wage-loss flag must change the explanation, not any monetary row or final amount.
    expect(wageLoss.result.lines.map(({ ref, value }) => ({ ref, value }))).toEqual(regular.result.lines.map(({ ref, value }) => ({ ref, value })));
    expect(wageLoss.outcome).toEqual(regular.outcome);
    const supplement = wageLoss.result.lines.find(line => line.ref.form === 'T1' && line.ref.line === '45200')!;
    expect(supplement.value).toEqual({ kind: 'money', amount: 0 });
    expect(supplement.working).toBe('5000-D1, Line 45200 worksheet, line 16. The supplement comes to zero even when all of your T4 pay is counted, so wage-loss replacement plan income does not change it.');
    expect(supplement.working).not.toContain('Earned income:');
    expect(supplement.working).not.toContain('at least');
    expect(supplement.working).not.toContain('tests met');
  });
  test('wage-loss yes cannot affect an under-age, zero-medical or no-employment claim', () => {
    for (const changes of [
      { birthYear: 2008, medicalExpenses: claim('7000.00', { wageLossPlanIncome: true }) },
      { medicalExpenses: claim('1.00', { wageLossPlanIncome: true }) },
      { t4Slips: [], medicalExpenses: claim('7000.00', { wageLossPlanIncome: true }) },
    ]) expect(amount(entries('10000.00', changes), '45200')).toEqual({ kind: 'money', amount: 0 });
  });
  test('AMT with a medical claim', () => {
    // $600,000 pay, $500,000 dues: T691 adjusted income $350,000. Medical claim
    // $6,166 raises 33800 by $894.07; half enters row 98, still far below gross AMT.
    const raw = entries('600000.00', { medicalExpenses: claim('9000.00') });
    const answer = calculateReturn({ ...raw, t4Slips: [{ ...raw.t4Slips[0], box44: '500000.00' }] }, files);
    // Subtract 3,446.07 from 17,057.51 and 1,723.04 from 35,284.19.
    expectMinimumTax(answer, 3356115 - 1361144);
  });
  test('residence and medical expenses for others remain blocked', () => {
    expect(checkInput(entries('10000.00', { residentOfSaskatchewanAllYear: false })).status).toBe('unsupported');
    const raw = entries();
    expect(checkInput({ ...raw, questions: { ...raw.questions, medicalExpensesForOthers: true } }).status).toBe('unsupported');
  });
  test('unsupported messages never repeat the entered expense total', () => {
    for (const changes of [{ meetsConditions: false }, { attendantOrFacilityCare: true }, { wageLossPlanIncome: true }]) {
      const answer = calculateReturn(entries('10000.00', { medicalExpenses: claim('8765.43', changes) }), files);
      expect(answer.status).toBe('unsupported'); expect(JSON.stringify(answer)).not.toContain('8765');
    }
  });
});

describe('interaction with other claims and minimum tax rows', () => {
  test('the same fertility expenses can be claimed without adding them twice to medical', () => {
    // 5008-PC fertility rules: eligible expenses are claimable on 33099. SK479 grants
    // 50% of $7,000 = $3,500 independently. Medical supplement remains $1,504.
    const raw = entries('10000.00', { skFertility: { expenses: '7000.00', meetsConditions: true } });
    expect(amount(raw, '33099')).toEqual({ kind: 'money', amount: dollars('7000.00') });
    expect(amount(raw, '47900')).toEqual({ kind: 'money', amount: dollars('3500.00') });
    expect(estimate(raw).outcome).toEqual({ kind: 'refund', amount: dollars('5004.00') });
  });
  test('ordinary medical expenses can coexist with the disability amount', () => {
    const raw = entries('10000.00', { disabilityAmount: { meetsConditions: true } });
    expect(amount(raw, '33099')).toEqual({ kind: 'money', amount: dollars('7000.00') });
    expect(amount(raw, '31600')).toEqual({ kind: 'money', amount: dollars('10138.00') });
    const blocked = calculateReturn({ ...raw, medicalExpenses: claim('7000.00', { attendantOrFacilityCare: true }) }, files);
    expect(blocked).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MEDICAL_ATTENDANT_OR_FACILITY_CARE' }] });
  });
  test('MHRTC can coexist for separately confirmed expenses', () => {
    expect(estimate(entries('10000.00', { multigenerationalRenovations: [{ expenses: '5000.00', reimbursed: '0.00', claimedByOthers: '0.00', meetsConditions: true }] })).status).toBe('estimate');
  });
  test('T4 box 85 gives a reminder without double counting medical expenses', () => {
    const raw = entries();
    const before = estimate(raw);
    const after = estimate(entries('10000.00', { t4Slips: [{ ...raw.t4Slips[0], box85: '700.00' }] }));
    expect(after.result).toEqual(before.result);
    expect(after.outcome).toEqual(before.outcome);
    expect(after.checklist).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'T4_MEDICAL_PREMIUMS' })]));
  });
  test('medical expenses feed T691 row 98 and Part 2 row 2', () => {
    // $10,000 pay: base $16,129 + employment $1,471 + medical $6,700 = $24,300.
    // 33800 = $24,300 * 14.5% = $3,523.50. T691 row 98 = 50% = $1,761.75.
    const answer = estimate();
    const draft = createDraft(2025); draft.lines.push(...answer.result.lines);
    const amt = checkMinimumTax(draft, files.federal);
    expect(amt.part1[98]).toBe(dollars('1761.75'));
    expect(amt.part2[2]).toBe(dollars('3523.50'));
    expect(amt.owed).toBe(false);
  });
});

test('medical questions are complete, plain sentence lists with an unsure answer', () => {
  expect(MEDICAL_CONDITIONS_QUESTION.split('\n')).toEqual([
    '- Answer yes only if every statement below is true. Answer no if you are unsure; BrightTax will give a reason and no estimate for a positive claim.',
    '- You or your spouse or common-law partner paid these expenses for yourself, your spouse or common-law partner, or dependent children of either of you under 18 at the end of 2025.',
    '- All the expenses were paid in one period of 12 months in a row ending in 2025.',
    '- Neither you nor anyone else claimed these expenses for 2024, and no one else is claiming them for 2025.',
    '- Each expense meets the CRA rules for that expense. Check the CRA list of eligible medical expenses and its required documents before answering.',
    '- You excluded amounts that you or someone else were or will be reimbursed for, unless the reimbursement is included in income and is not deducted anywhere else on the return.',
    '- You have the records the CRA requires for each expense and the method you used. Where receipts are required, they show who was paid.',
    '- For eligible meals and vehicle travel under the simplified method, detailed expense receipts are not required, but you must keep supporting records, including a kilometre log for vehicle travel.',
    '- Accommodation still requires receipts.',
    '- You have any prescription, written certification or CRA-approved Form T2201 required for each expense. Keep these records; do not enter personal details here.',
    '- None of these expenses is also claimed for the multigenerational home renovation tax credit.',
    '- The amount you entered leaves out every dollar claimed as a disability supports deduction on line 21500. If you split an expense with line 21500, you entered only the rest here.',
    '- This is not a return for someone who died. BrightTax does not yet handle the special medical expense period for a death.',
  ]);
  expect(MEDICAL_ELIGIBLE_EXPENSES_URL).toMatch(/^https:\/\/www.canada.ca\//);
  expect(MEDICAL_EXPENSES_QUESTION).toBe([
    'How much are you claiming on line 33099?',
    '- Include eligible expenses for yourself, your spouse or common-law partner and dependent children of either of you under 18 at the end of 2025.',
    '- Use one period of 12 months in a row ending in 2025. Enter expenses for other dependants separately on line 33199.',
    '- Exclude amounts that you or someone else were or will be reimbursed for, unless the reimbursement is included in income and is not deducted anywhere else on the return, as explained in the conditions below.',
    '- Enter each expense once, including any eligible health plan premiums.',
    '- If you have T4 pay and claim line 21500 or 33199 without a line 33099 claim, enter "0.00" here and answer the wage-loss question.',
    '- Otherwise, enter "0.00" if zero or say you have no claim. If unsure, check the conditions below.',
  ].join('\n'));
  expect(MEDICAL_CARE_QUESTION).toBe('Does this claim include attendant care, full-time care in a nursing home, care or supervision in a group home, or specialized care or training in a school, institution or other place? Answer yes if you are unsure. BrightTax cannot yet apply the rules linking these expenses and the disability amount.');
  expect(MEDICAL_WAGE_LOSS_QUESTION).toBe('Does any employment income on your T4 slips come from a wage-loss replacement plan? Answer yes if you are unsure. Enter the plan payments and contributions in the wage-loss section so BrightTax can exclude that income from the refundable medical expense supplement test.');
});

test('simplified medical travel can be confirmed without detailed meal or vehicle receipts', () => {
  expect(MEDICAL_CONDITIONS_QUESTION).toContain('For eligible meals and vehicle travel under the simplified method, detailed expense receipts are not required, but you must keep supporting records, including a kilometre log for vehicle travel.');
  expect(MEDICAL_CONDITIONS_QUESTION).toContain('Where receipts are required, they show who was paid.');
  expect(MEDICAL_CONDITIONS_QUESTION).toContain('Accommodation still requires receipts.');
  // CRA 2025 simplified meal method: one eligible meal is $23 without a receipt.
  // At $10,000 net income, $300 other expenses plus $23 meal less 3% of income
  // leaves $23 on 33200; worksheet row 13 is $23 * 25% = $5.75, with no reduction.
  const raw = entries('10000.00', { medicalExpenses: claim('323.00') });
  expect(amount(raw, '33200')).toEqual({ kind: 'money', amount: dollars('23.00') });
  expect(amount(raw, '45200')).toEqual({ kind: 'money', amount: dollars('5.75') });
});

test('the amount prompt preserves taxable reimbursements before a person chooses no claim', () => {
  expect(MEDICAL_EXPENSES_QUESTION).toContain('Exclude amounts that you or someone else were or will be reimbursed for, unless the reimbursement is included in income and is not deducted anywhere else on the return, as explained in the conditions below.');
  // Total T4 pay already includes the reimbursement. The eligible expense is entered
  // once; $2,000 - 3% of $10,000 = $1,700, and 25% gives a $425 supplement.
  const raw = entries('10000.00', { medicalExpenses: claim('2000.00') });
  expect(amount(raw, '33099')).toEqual({ kind: 'money', amount: dollars('2000.00') });
  expect(amount(raw, '45200')).toEqual({ kind: 'money', amount: dollars('425.00') });
});

// Expected amounts below follow the printed rows with net income $10,000 and expenses $7,000:
// 3% = $300; eligible expenses $6,700; 25% = $1,675, capped at $1,504; reduction zero.
// Printed percentage-only rows (SK428 45 and worksheet 12) are represented by their rate sources.
describe('every new line has its complete label, working and sources', () => {
  const expected = [
    ['T1 33099', 'Medical expenses for self, spouse or common-law partner and your dependent children under 18 years of age', '7000.00', 'Your eligible medical expenses for the selected 12-month period', 'medicalExpenses.expenses'],
    ['T1 108', 'Amount from line 23600', '300.00', '$10,000.00 times 3%', 'T1 23600, federal:medicalIncomeRate'],
    ['T1 109', 'Enter whichever is less: $2,834 or the amount from line 108.', '300.00', 'Lesser of $2,834.00 and $300.00', 'federal:medicalIncomeMaximum, T1 108'],
    ['T1 110', 'Line 107 minus line 109 (if negative, enter "0")', '6700.00', '$7,000.00 minus $300.00, not below zero', 'T1 33099, T1 109'],
    ['T1 33200', 'Line 110 plus line 111', '6700.00', 'Line 110. Any other line in this total is blank', 'T1 110'],
    ['SK428 58689', 'Amount from line 33099 of your return', '7000.00', 'T1 line 33099; the same expenses and 12-month period', 'T1 33099'],
    ['SK428 44', 'Amount from line 23600 of your return', '10000.00', 'T1 line 23600', 'T1 23600'],
    ['SK428 46', 'Line 44 multiplied by the percentage from line 45', '300.00', '$10,000.00 times 3%', 'SK428 44, saskatchewan:medicalIncomeRate'],
    ['SK428 47', 'Enter whichever is less: $2,681 or the amount on line 46.', '300.00', 'Lesser of $2,681.00 and $300.00', 'saskatchewan:medicalIncomeMaximum, SK428 46'],
    ['SK428 48', 'Line 43 minus line 47 (if negative, enter "0")', '6700.00', '$7,000.00 minus $300.00, not below zero', 'SK428 58689, SK428 47'],
    ['SK428 58769', 'Line 48 plus line 49', '6700.00', 'Line 48. Any other line in this total is blank', 'SK428 48'],
    ['W 1', 'Net income amount from line 23600 of the return (or the amount you would have entered if the instructions on line 23600 said "if negative, show in brackets")', '10000.00', 'T1 line 23400 minus line 23500, keeping a negative result', 'T1 23400, T1 23500'],
    ['W 3', 'Line 1 plus line 2', '10000.00', 'Line 1. Any other line in this total is blank', 'W 1'],
    ['W 5', 'Line 3 minus line 4 (if negative, enter "0")', '10000.00', 'Line 3, not below zero. Line 4 is blank', 'W 3'],
    ['W 6', 'Adjusted family net income', '10000.00', 'Line 5, column 1. There is no spouse or common-law partner', 'W 5, maritalStatus'],
    ['W 7', 'Income threshold', '33294.00', 'Printed amount: $33,294.00', 'federal:medicalSupplementThreshold'],
    ['W 8', 'Line 6 minus line 7 (if negative, enter "0")', '0.00', '$10,000.00 minus $33,294.00, not below zero', 'W 6, W 7'],
    ['W 10', 'Amount from line 33200 of your return', '6700.00', 'T1 line 33200', 'T1 33200'],
    ['W 11', 'Line 9 plus line 10', '6700.00', 'Line 10. Any other line in this total is blank', 'W 10'],
    ['W 13', 'Line 11 multiplied by the percentage from line 12', '1675.00', '$6,700.00 times 25%', 'W 11, federal:medicalSupplementRate'],
    ['W 14', 'Enter whichever is less: amount from line 13 or $1,504', '1504.00', 'Lesser of $1,675.00 and $1,504.00', 'W 13, federal:medicalSupplementMaximum'],
    ['W 15', 'Amount from line 8', '0.00', '$0.00 times 5%', 'W 8, federal:medicalSupplementReductionRate'],
    ['W 16', 'Line 14 minus line 15 (if negative, enter "0") Enter this amount on line 45200 of your return.', '1504.00', '$1,504.00 minus $0.00, not below zero', 'W 14, W 15'],
    ['T1 45200', 'Refundable medical expense supplement (use Federal Worksheet)', '1504.00', '5000-D1, Line 45200 worksheet, line 16. Earned income: $10,000.00 minus $0.00 for lines 20700, 21200, 22900 and 23100, not below zero, is $10,000.00; at least $4,390.00. Age and full-year residence tests met', 'W 16, birthYear, residentOfSaskatchewanAllYear, federal:medicalSupplementBornBy, T1 33200, T1 23600, federal:medicalSupplementNetLimit, T1 10100, T1 20700, T1 21200, federal:medicalSupplementEarnedMinimum, medicalExpenses.wageLossPlanIncome'],
  ] as const;
  const key = (ref: { form: string; line: string; part?: string }) => `${ref.form === '5000-D1' && ref.part === 'Line 45200 worksheet' ? 'W' : ref.form} ${ref.line}`;
  const sourceNames = (value: NonNullable<ReturnType<typeof row>>) => value.basis.map(b => b.kind === 'input' ? b.name : b.kind === 'rate' ? `${b.jurisdiction}:${b.id}` : key(b.ref)).join(', ');
  test.each(expected)('%s', (name, label, value, working, sources) => {
    const found = estimate().result.lines.find(line => key(line.ref) === name);
    expect(found).toBeDefined(); if (!found) return;
    expect(found.label).toBe(label); expect(found.value).toEqual({ kind: 'money', amount: dollars(value) });
    expect(found.working).toBe(working); expect(sourceNames(found)).toBe(sources);
  });
  test.each([
    [entries('10000.00', { birthYear: 2008 }), 'You were under 18 at the end of 2025, so no supplement', 'birthYear, residentOfSaskatchewanAllYear, federal:medicalSupplementBornBy'],
    [entries('10000.00', { medicalExpenses: claim('300.00') }), 'Line 33200 is zero, so no supplement', 'birthYear, residentOfSaskatchewanAllYear, federal:medicalSupplementBornBy, T1 33200'],
    [entries('63374.00'), 'Adjusted family net income is at or above the supplement limit, so no supplement', 'birthYear, residentOfSaskatchewanAllYear, federal:medicalSupplementBornBy, T1 33200, T1 23600, federal:medicalSupplementNetLimit'],
    [entries('0.00', { t4Slips: [] }), 'There are no T4 slips and no supported earned income, so no supplement', 'birthYear, residentOfSaskatchewanAllYear, federal:medicalSupplementBornBy, T1 33200, T1 23600, federal:medicalSupplementNetLimit, t4Slips'],
    [entries('4389.99'), 'Employment income less lines 20700, 21200, 22900 and 23100 is below the earned-income minimum, so no supplement', 'birthYear, residentOfSaskatchewanAllYear, federal:medicalSupplementBornBy, T1 33200, T1 23600, federal:medicalSupplementNetLimit, T1 10100, T1 20700, T1 21200, federal:medicalSupplementEarnedMinimum, medicalExpenses.wageLossPlanIncome'],
  ] as const)('zero supplement wording and sources: %#', (raw, working, sources) => {
    const found = row(raw, '45200')!;
    expect(found.label).toBe('Refundable medical expense supplement (use Federal Worksheet)');
    expect(found.value).toEqual({ kind: 'money', amount: 0 });
    expect(found.working).toBe(working); expect(sourceNames(found)).toBe(sources);
  });
});
