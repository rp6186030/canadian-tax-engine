// Invented examples from the 2025 forms listed in docs/rrsp-income-2025.md.
import { expectMinimumTax } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { OTHER_AMOUNTS, WITHDRAWAL_CONDITIONS } from '../../engine/input/sections/t4rsp';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const run = (changes: Fields) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, ...changes,
}, files);
function estimate(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const slip = (fields: Fields = {}) => ({ hasOtherAmounts: false, meetsConditions: true, ...fields });
const t4a = (box028: unknown) => ({ box028, hasOtherBoxes: false });
const t4 = (fields: Fields) => ({
  box10: 'SK', box14: '0.00', box16: null, box16A: null, box18: null, box20: null, box22: null,
  box24: '0.00', box26: '0.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null,
  box52: null, box55: null, hasOtherBoxesOrCodes: false, ...fields,
});
const t1 = (line: string) => ({ form: 'T1' as const, line });
const money = (amount: number) => ({ kind: 'money', amount });
const source = (name: string) => ({ kind: 'input', name });
const label = 'Registered retirement savings plan (RRSP) income (from all T4RSP slips)';
const repayment = { hbpRequired: '50.00', hbpDesignated: '0.00', llpRequired: '25.00', llpDesignated: '0.00' };

test('T4RSP page 2 adds all taxable boxes and both Schedule 7 Part B shortfalls once', () => {
  // 100 + 200 + 300 + 400 + 50 + 25 = 1,075. Below both basic amounts, so all $105 is refunded.
  const { result, outcome, checklist } = estimate({ rrspRepayments: repayment, t4rspSlips: [
    slip({ box16: '100.00', box22: '200.00', box30: '5.00' }),
    slip({ box26: '300.00', box28: '400.00', box30: '100.00' }),
  ] });
  expect(result.lines).toContainEqual({ ref: t1('12900'), label, value: money(107500),
    working: 'T4RSP amounts: $100.00 + $200.00 + $300.00 + $400.00. Add repayment shortfalls. HBP: $50.00 minus $0.00, not below zero, is $50.00. LLP: $25.00 minus $0.00, not below zero, is $25.00. Add the two shortfalls',
    basis: ['t4rspSlips[0].box16', 't4rspSlips[0].box22', 't4rspSlips[1].box26', 't4rspSlips[1].box28',
      'rrspRepayments.hbpRequired', 'rrspRepayments.hbpDesignated', 'rrspRepayments.llpRequired', 'rrspRepayments.llpDesignated'].map(source) });
  expect(result.lines).toContainEqual({ ref: t1('43700'), label: 'Total income tax deducted (amounts from all Canadian slips)',
    value: money(10500), working: 'Sum of slips: $5.00 + $100.00', basis: [source('t4rspSlips[0].box30'), source('t4rspSlips[1].box30')] });
  expect(moneyAt(result, t1('15000'))).toBe(107500);
  expect(outcome).toEqual({ kind: 'refund', amount: 10500 });
  expect(checklist).toContainEqual({ code: 'RRSP_UNUSED_REFUND', field: 't4rspSlips[0].box22', cra: null,
    message: 'If box 22 includes a refund of contributions you did not deduct, check Form T746. You may be able to claim a deduction on line 23200. This estimate includes no such deduction.' });
  expect(checklist).toContainEqual({ code: 'NO_RRSP', field: 'rrsp', cra: 'Schedule 7; T1 line 20800',
    message: 'No RRSP contributions are entered. Add any contributions from March 4, 2025, to March 2, 2026, or unused contributions from earlier years.' });
});

test('retiring allowances and T4A other income share 13000 and stay outside employment', () => {
  // 2,000 + 3,000 + 5,000 on 13000, 20,000 on 12900. T1 30,000 x .145 - 2,338.71
  // + SK428 30,000 x .105 - 2,046.56 = 3,114.73. Less 500 + 100 + 1,000 withheld.
  const { result, outcome } = estimate({ t4Slips: [t4({ box66: '2000.00', box67: '3000.00', box22: '500.00' })],
    t4aSlips: [{ ...t4a('5000.00'), box022: '100.00' }], t4rspSlips: [slip({ box22: '20000.00', box30: '1000.00' })] });
  expect(result.lines).toContainEqual({ ref: t1('13000'), label: 'Other income (specify):', value: money(1000000),
    working: 'Sum of slips: $2,000.00 + $3,000.00 + $5,000.00',
    basis: ['t4Slips[0].box66', 't4Slips[0].box67', 't4aSlips[0].box028'].map(source) });
  expect(result.lines).toContainEqual({ ref: t1('12900'), label, value: money(2000000),
    working: 'T4RSP amounts: $20,000.00', basis: [source('t4rspSlips[0].box22')] });
  expect(result.lines).toContainEqual({ ref: t1('43700'), label: 'Total income tax deducted (amounts from all Canadian slips)',
    value: money(160000), working: 'Sum of slips: $500.00 + $100.00 + $1,000.00',
    basis: ['t4Slips[0].box22', 't4aSlips[0].box022', 't4rspSlips[0].box30'].map(source) });
  expect(moneyAt(result, t1('10100'))).toBe(0);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 151473 });
});

test('Part E alone, rows 24 and 26, address reminder once, no checkbox or taxable amount', () => {
  // 2025 Schedule 7 p.4 adds 500 + 200 HBP and 100 + 25 LLP independently.
  const { result, checklist } = estimate({ t4rspSlips: [slip({ box27: '500.00', box25: '100.00' }),
    slip({ box27: '200.00', box25: '25.00' })] });
  expect(result.lines.filter(r => r.ref.form === 'S7')).toEqual([
    { ref: { form: 'S7', part: 'Part E', line: '24700' }, label: 'HBP: Amount from box 27 from all of your 2025 T4RSP slips',
      working: 'Sum of slips: $500.00 + $200.00', value: money(70000), basis: [source('t4rspSlips[0].box27'), source('t4rspSlips[1].box27')] },
    { ref: { form: 'S7', part: 'Part E', line: '26300' }, label: 'LLP: Amount from box 25 from all of your 2025 T4RSP slips',
      working: 'Sum of slips: $100.00 + $25.00', value: money(12500), basis: [source('t4rspSlips[0].box25'), source('t4rspSlips[1].box25')] },
  ]);
  expect(result.lines.map(r => r.ref)).not.toContainEqual(t1('12900'));
  expect(moneyAt(result, t1('15000'))).toBe(0);
  expect(result.lines.find(r => r.ref.line === '20800')?.working).toBe('No RRSP contributions were entered');
  expect(checklist.filter(item => item.code === 'HBP_ADDRESS')).toEqual([{ code: 'HBP_ADDRESS', field: 't4rspSlips[0].box27', cra: null,
    message: 'When you file, answer line 25900 on Schedule 7 yourself. Tick this box if the address on page 1 of your return is the same as the address of the home you purchased under the HBP.' }]);
});

test('Part E does not change a fully deductible contribution or imply that no schedule is needed', () => {
  // Schedule 7 p.1 requires only Part E. All $100 contributed within room still goes to 20800.
  const { result, checklist } = estimate({ t4rspSlips: [slip({ box25: '1.00' })],
    rrsp: { unusedContributions: '0.00', contributionsMar4ToDec31of2025: '100.00', contributionsJan1ToMar2of2026: '0.00',
      deductionLimit: '500.00', amountToDeduct: null } });
  expect(result.lines.find(r => r.ref.line === '20800')).toMatchObject({ value: money(10000),
    working: '$0.00 unused plus $100.00 plus $0.00, all deducted within the limit of $500.00, so only Part E of Schedule 7 is completed' });
  expect(checklist.some(item => item.code === 'HBP_ADDRESS')).toBe(false);
});

test('blank slips, explicit zeros, and false answers with no applicable withdrawal', () => {
  expect(estimate({ t4rspSlips: [slip(), slip({ box16: null, box22: null, box25: null, box26: null, box27: null,
    box28: null, box30: null, meetsConditions: false })], t4aSlips: [t4a(null)] })).toEqual(estimate({}));
  const { result, checklist } = estimate({ t4rspSlips: [slip({ box16: '0.00', box22: '0.00', box25: '0.00',
    box26: '0.00', box27: '0.00', box28: '0.00', box30: '0.00', meetsConditions: false })], t4aSlips: [t4a('0.00')] });
  expect(result.lines.some(r => r.ref.form === 'S7' || r.ref.line === '12900')).toBe(false);
  expect(moneyAt(result, t1('13000'))).toBe(0);
  expect(moneyAt(result, t1('43700'))).toBe(0);
  expect(checklist).toEqual(estimate({}).checklist);
  // No confirmation applies to deregistration, other positive income or tax withheld.
  const only = estimate({ t4rspSlips: [slip({ box26: '0.01', box28: '0.01', box30: '0.01', meetsConditions: false })] });
  expect(moneyAt(only.result, t1('12900'))).toBe(2);
});

test.each([
  ['box27', '24700', '59999.99', 6000000], ['box25', '26300', '9999.99', 1000000],
] as const)('%s totals one cent below, at and above the plan limit', (box, line, below, limit) => {
  // CRA HBP after April 16, 2024 and calendar-year LLP. No automatic reclassification of excess.
  for (const [extra, expected] of [['0.00', limit - 1], ['0.01', limit]] as const) {
    const { result } = estimate({ t4rspSlips: [slip({ [box]: below }), slip({ [box]: extra })] });
    expect(moneyAt(result, { form: 'S7', part: 'Part E', line })).toBe(expected);
  }
  invalid(`t4rspSlips[1].${box}`, { t4rspSlips: [slip({ [box]: below }), slip({ [box]: '0.02' })] });
});

const secret = 'private-entry';
const max = '90071992547409.91';
function invalid(field: string, changes: Fields) {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  expect(JSON.stringify(answer)).not.toContain(secret);
  expect(JSON.stringify(answer)).not.toContain(max);
}
test.each(['box16', 'box22', 'box25', 'box26', 'box27', 'box28', 'box30', 'hasOtherAmounts', 'meetsConditions',
  'box12', 'box14', 'box18', 'box20', 'box24', 'box34', 'box35', 'box36', 'box37', 'box40', 'box60', 'box61'])(
  'wrong or unaccepted %s is private', box => invalid(`t4rspSlips[0].${box}`, { t4rspSlips: [slip({ [box]: secret })] }));
test.each<[string, Fields]>([
  ['t4rspSlips', { t4rspSlips: undefined }], ['t4rspSlips', { t4rspSlips: null }],
  ['t4rspSlips[0]', { t4rspSlips: Array(1) }], ['t4rspSlips[0]', { t4rspSlips: [slip({ [secret]: secret })] }],
  ['t4rspSlips[0].hasOtherAmounts', { t4rspSlips: [{ meetsConditions: true }] }],
  ['t4rspSlips[0].meetsConditions', { t4rspSlips: [{ hasOtherAmounts: false }] }],
  ['t4rspSlips[0].box28', { t4rspSlips: [slip({ box28: '-0.01' })] }],
  ['t4aSlips[0].box028', { t4aSlips: [t4a(secret)] }],
  ['t4Slips[0].box66', { t4Slips: [t4({ box66: secret })] }],
  ['t4Slips[0].box67', { t4Slips: [t4({ box67: '-0.01' })] }],
  // One cent past safe cents on 12900, 13000, 15000 or 43700. Schedule 3 adds half a two-cent gain.
  ['t4rspSlips[1].box28', { t4rspSlips: [slip({ box26: max }), slip({ box28: '0.01' })] }],
  ['t4rspSlips[0].box22', { t4rspSlips: [slip({ box22: max })], rrspRepayments: repayment }],
  ['t4Slips[0].box67', { t4Slips: [t4({ box66: max, box67: '0.01' })] }],
  ['t4aSlips[0].box028', { t4Slips: [t4({ box67: max })], t4aSlips: [t4a('0.01')] }],
  ['t4Slips[0].box66', { t4Slips: [t4({ box66: max, box14: '0.01' })] }],
  ['t4aSlips[0].box028', { t4rspSlips: [slip({ box16: max })], t4aSlips: [t4a('0.01')] }],
  ['t4rspSlips[0].box30', { t4rspSlips: [slip({ box30: max })], t4Slips: [t4({ box22: '0.01' })] }],
  ['capitalGains', { t4aSlips: [t4a(max)], t5Slips: [{ box18: '0.02', hasOtherBoxesOrCodes: false }] }],
  ['t4rspSlips[0].box16', { t4rspSlips: [slip({ box16: max })], t5Slips: [{ box18: '0.02', hasOtherBoxesOrCodes: false }] }],
])('invalid %s returns a field problem only', invalid);

test.each(['box16', 'box22', 'box25', 'box27'])('unconfirmed %s blocks just that slip', box => {
  expect(run({ t4rspSlips: [slip(), slip({ [box]: '0.01', meetsConditions: false })] })).toEqual({
    status: 'unsupported', reasons: [{ code: 'T4RSP_CONDITIONS', field: 't4rspSlips[1].meetsConditions',
      cra: 'T1 lines 12900, 23200 and 31400 and Schedule 7 Part E',
      message: 'Check the annuity, unused contributions or plan withdrawal conditions for this T4RSP before BrightTax can show an estimate.' }],
  });
});
test('other T4RSP boxes give no number even with no supported amounts', () => {
  expect(run({ t4rspSlips: [slip({ hasOtherAmounts: true })] })).toEqual({
    status: 'unsupported', reasons: [{ code: 'T4RSP_OTHER_AMOUNTS', field: 't4rspSlips[0].hasOtherAmounts', cra: 'T4RSP, page 2',
      message: 'BrightTax cannot handle the other boxes or deductions on this T4RSP.' }],
  });
});
test.each(['rrspTransfer', 'pensionIncome', 'rrspWithdrawals', 'selfEmployment', 'otherIncome', 'hbpOrLlpActivity',
  'rrspContributionsBeforeWithdrawal'])('%s still stops a return with covered slips', key => {
  expect(run({ t4aSlips: [t4a('100.00')], t4rspSlips: [slip({ box27: '1.00' })], t4Slips: [t4({ box66: '100.00' })],
    questions: { ...questions, [key]: true } })).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ field: `questions.${key}` })] });
});

test('questions match T4RSP and T4A page 2, D1 line 31400 and Schedule 7 Parts C and E', () => {
  expect(OTHER_AMOUNTS).toBe(`Does any of this appear on your T4RSP? Answer yes if you are unsure.
Leave out box 35, a direct transfer after a marriage or common-law relationship ended. Leave out the annuity purchase in box 37 and do not claim a deduction for it.
- An amount in box 18, 20, 34 or 40.
- An amount in brackets in box 28. Leave that amount out of the entry.
Mark a spousal plan separately. Boxes 24 and 36 alone do not count here. Never enter a SIN or account number.`);
  expect(WITHDRAWAL_CONDITIONS).toBe(`Answer yes if all the statements for boxes with amounts apply to you. Answer no if you are unsure.
- If box 16 has an amount, the annuity was unrelated to the death of a spouse or common-law partner.
- If box 22 has an amount, I am not claiming a deduction on line 23200 for a refund of unused contributions from that amount.
- If box 27 has an amount, my withdrawal met the Home Buyers’ Plan conditions.
- If box 25 has an amount, my withdrawal met the Lifelong Learning Plan conditions and I was the student.
- If box 25 has an amount, my LLP withdrawals across all slips were no more than $10,000.00 in any year and $20,000.00 in total for this participation period. Leave out taxable amounts already in box 22.`);
  expect(QUESTIONS.selfEmployment.ask).toBe(`Does any of this apply to your self-employment in 2025? Answer yes if any item applies or you are unsure. Leave out investments entered on T5013 slips when counting businesses. Still answer yes for an agreement for EI special benefits.
- You had fishing income or losses, more than one farm, a farm and a separate business, or two or more other businesses.
- You ran the business through a corporation, partnership or joint venture, or co-owned it, including with your spouse or common-law partner. This can apply without a written agreement or a T5013 slip. Help alone does not make someone a co-owner.
- You left out income you must report or costs you want to claim on Form T2125, T2042 or T1163.
- Your business was still running at the end of 2025, but its business year did not end on December 31, 2025, or you filed Form T1139 with your 2024 return.
- You deducted a reserve last year.
- You used the GST/HST quick method or a tax shelter.
- Your business claimed carrying charges on certified film property covered by Form T691.
- You want to claim depreciation (CCA) on your home workspace, leasehold improvements, goodwill, farm quota, a building or anything outside Classes 8, 10, 10.1, 12, 50 and 54. These cover most furniture, tools, computers, phones, software and ordinary cars, vans and pickups. Do not count anything you entered under farm depreciation. If you leave out the claim, answer no.
- You want to claim depreciation (CCA) on equipment you owned before using it in the business, bought from a relative, a connected business or anyone else you did not deal with at arm's length, or bought before 2025 but first had ready to use in 2025. If you leave this claim out, answer no.
- You want to claim lease costs for a vehicle outside the passenger vehicle group. You can leave out the lease claim and still enter separate running costs.
- You want to claim costs for more than one business vehicle. Count only vehicles that need their own chart. Leave out trucks if you claim only farm depreciation on them. You can leave out the extra claims.
- You want to claim interest on a passenger vehicle bought before 2001. You can leave out the interest claim.
- You sold, traded in or gave away a business vehicle, equipment, building, quota or other capital property, received proceeds for it, or started using it personally instead. Leave out sales and trade-ins entered under rental sales, farm land sales, farm depreciation or business equipment depreciation. Count other disposals even if you claim no CCA. You may have to add past CCA back to income (recapture). Ordinary sales of crops or livestock, payments for repairs fully spent in time and changes in kilometres do not count. Leave out a home you entered in the home and land section if its rental or business use was minor, you made no structural changes for that use and nobody claimed CCA on it.
- You threw out or lost business property, or it was stolen or destroyed, you got nothing for it, its class still had a balance, and you own nothing else in that class. You may be able to deduct that balance (terminal loss). Leave out scrapped items reported under farm or business equipment depreciation. If you still own something else in the class, or the class had no balance, answer no.
- In 2025 you started using something you already owned in the business, and it was worth more at that time than you paid for it. If it was worth the same or less, such as an older laptop or your own car, answer no and leave out CCA on it.
- You flipped a property or ran a short-term rental.
- Your business had a permanent establishment outside Saskatchewan, such as an office, shop or other fixed place of business. Customers or online sales elsewhere do not count by themselves.
- You had an agreement for optional EI special benefits in 2025 (Schedule 13).
- Any T4A box 028 was for work or services you provided on your own account.`);
  expect(QUESTIONS.rrspTransfer.ask).toBe(`Do any of these transfers apply to your 2025 return? Answer yes if you are unsure.
Leave out ordinary RRSP contributions within your limit, even if the money came from severance. Enter them in the RRSP section.
- You transferred a pension payment or other income apart from a retiring allowance to an RRSP, PRPP or SPP.
- You moved money from T4 box 66 to your RRSP, PRPP or SPP and want to deduct it on top of your normal RRSP limit.
- You moved any part of a retiring allowance to a registered pension plan.`);
});

test('Schedule 6, line 45200 and Schedule 9 use net income but keep working income separate', () => {
  // 30,000 pay + 4,000 + 3,000 + 2,000 + 1,000 = 40,000, above the single $37,742 CWB limit.
  // D1 p.9: (5,000 - 3% x 40,000) x 25% - (40,000 - 33,294) x 5% = 614.70.
  // Schedule 9 rows 6 to 10: 75% of 40,000 limits the 31,000 gift to 30,000.
  const { result } = estimate({ t4Slips: [t4({ box14: '30000.00', box66: '4000.00', box67: '3000.00', box46: '31000.00' })],
    t4aSlips: [t4a('2000.00')], t4rspSlips: [slip({ box22: '1000.00' })],
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true },
    medicalExpenses: { expenses: '5000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false } });
  expect(moneyAt(result, { form: 'Schedule 6', line: '5' })).toBe(3000000);
  expect(moneyAt(result, { form: 'Schedule 6', line: '7' })).toBe(4000000);
  expect(moneyAt(result, t1('45300'))).toBe(0);
  expect(moneyAt(result, t1('45200'))).toBe(61470);
  expect(moneyAt(result, { form: 'Schedule 9', line: '34000' })).toBe(3000000);
});

test('withdrawals and other income cannot meet the medical earned income minimum', () => {
  // D1 p.9 requires $4,390 of qualifying pay. Neither line 12900 nor 13000 qualifies.
  const { result } = estimate({ t4Slips: [t4({ box66: '5000.00' })], t4aSlips: [t4a('5000.00')],
    t4rspSlips: [slip({ box22: '5000.00' })],
    medicalExpenses: { expenses: '5000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false } });
  expect(moneyAt(result, t1('45200'))).toBe(0);
});

test.each([['124.99', 0], ['125.00', 0], ['125.01', 0], ['125.02', 1]] as const)('T4E chart with %s of RRSP income', (box16, cents) => {
  // 80,000 allowance + 1,000 box 028 + 1,000 EI + box 16. Chart row 4 is 30% of
  // the excess over 82,125, up to 1,000 of regular benefits. 0.006 rounds to 0.01.
  const { result } = estimate({ t4Slips: [t4({ box67: '80000.00' })], t4aSlips: [t4a('1000.00')],
    t4rspSlips: [slip({ box16 })], t4eSlips: [{ box7: '30%', box14: '1000.00', box15: '1000.00', hasStoppingBoxes: false }] });
  expect(moneyAt(result, t1('23500'))).toBe(cents);
  // As in the T4E tests, Step 6 leaves the payment line blank if there is nothing to repay.
  if (cents === 0) expect(result.lines.map(r => r.ref)).not.toContainEqual(t1('42200'));
  else expect(moneyAt(result, t1('42200'))).toBe(cents);
});

// T1 p.5: 20,081.25 + 26% x (half the gain rounded to cents + 1,000 - 114,750)
// less 2,338.71. T691 pp.5–8: 20.5% x (gain + 1,000 - 177,882) less 1,169.36.
// Box 30 is a payment after the comparison. The last gain gives 32,536.92 vs 32,536.91.
const minimumCase = (box18: string) => ({
  t5Slips: [{ box18, hasOtherBoxesOrCodes: false }], t4rspSlips: [slip({ box22: '600.00', box30: '100.00' })],
  t4aSlips: [t4a('400.00')],
});
test.each([['341302.75', 3253690, 3253689], ['341302.85', 3253691, 3253691]] as const)(
  'T691 minimum is one cent below or equal to ordinary tax for %s', (gain, regular, minimum) => {
    const draft = createDraft(2025);
    draft.lines.push(...estimate(minimumCase(gain)).result.lines);
    const check = checkMinimumTax(draft, files.federal, false);
    expect(check.part1[103]).toBe(minimum);
    expect(check.part3[15]).toBe(regular);
    expect(check.part5[11]).toBe(0);
  });
test('T691 Part 5 row 11 of one cent is payable', () => {
  expectMinimumTax(run(minimumCase('341302.86')), 1);
});

test('T4040 Chart 8 allows an ordinary contribution from box 67 within RRSP room', () => {
  // T1 10100 + 13000 = 50,000 + 30,000. No CPP or EI earnings in this example.
  // Schedule 7 p.1: deduct the full 10,000 within 18,000 of room on 20800. No 24640.
  // T1 pp.5–7: 8,319.38 + (70,000 - 57,375) x 20.5% - (16,129 + 1,471) x 14.5% = 8,355.51.
  // SK428: 5,613.62 + (70,000 - 53,463) x 12.5% - 19,491 x 10.5% = 5,634.19 after rounding each product.
  // T1 p.8: 15,000 withheld - 8,355.51 - 5,634.19 = 1,010.30 refund.
  const { result, outcome } = estimate({
    t4Slips: [t4({ box14: '50000.00', box67: '30000.00', box22: '15000.00' })],
    rrsp: { unusedContributions: '0.00', contributionsMar4ToDec31of2025: '10000.00',
      contributionsJan1ToMar2of2026: '0.00', deductionLimit: '18000.00', amountToDeduct: null },
    questions: { ...questions, rrspTransfer: false },
  });
  for (const [line, cents] of [['13000', 3000000], ['20800', 1000000], ['26000', 7000000],
    ['42000', 835551], ['42800', 563419]] as const) expect(moneyAt(result, t1(line))).toBe(cents);
  expect(result.lines.some(row => row.ref.line === '24640')).toBe(false);
  expect(outcome).toEqual({ kind: 'refund', amount: 101030 });
});

test('T4A box 028 honorarium belongs in one place only', () => {
  // CRA line 13000 excludes amounts already on 10400. The entered slip accounts for all $500.
  const slips = { t4aSlips: [t4a('500.00')] };
  const { result } = estimate(slips);
  expect(moneyAt(result, t1('15000'))).toBe(50000);
  expect(moneyAt(result, t1('13000'))).toBe(50000);
  expect(result.lines.map(r => r.ref)).not.toContainEqual(t1('10400'));
  expect(run({ ...slips, otherEmploymentIncome: { tips: '0.00', occasionalEarnings: '500.00', meetsConditions: false } }))
    .toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'TIPS_CONDITIONS_NOT_MET' })] });
});

test.each([
  ['box27', 'hbpRequired', 'HBP', '60000.01', 'Check your HBP withdrawal and required repayment. To participate again in 2025, your HBP balance had to be zero on January 1, 2025.'],
  ['box25', 'llpRequired', 'LLP', '10000.01', 'Check your LLP withdrawal and required repayment. You cannot make another withdrawal for the same period of participation once repayments are due.'],
] as const)('%s only reminds about a required repayment of the same plan', (box, field, plan, over, message) => {
  // Schedule 7 Parts B and E. A $1 withdrawal is excluded. The two shortfalls remain $50 + $25.
  const t4rspSlips = [slip({ [box]: '1.00' })];
  const answer = estimate({ t4rspSlips, rrspRepayments: repayment });
  const code = `${plan}_WITHDRAWAL_AND_REPAYMENT`;
  expect(answer.checklist.filter(item => item.code.endsWith('_WITHDRAWAL_AND_REPAYMENT'))).toEqual([
    { code, cra: 'Schedule 7 Parts B and E', field: `rrspRepayments.${field}`, message },
  ]);
  expect(moneyAt(answer.result, t1('12900'))).toBe(7500);
  expect(answer.outcome).toEqual(estimate({ rrspRepayments: repayment }).outcome);
  expect(estimate({ t4rspSlips, rrspRepayments: { ...repayment, [field]: '0.00' } }).checklist.map(i => i.code)).not.toContain(code);
  expect(run({ t4rspSlips: [slip({ [box]: over })] })).toEqual({ status: 'invalid', problems: [{
    field: `t4rspSlips[0].${box}`, message: `The ${plan} withdrawals exceed the limit. The issuer should report the excess in box 22. Ask the issuer if you need a corrected T4RSP.`,
  }] });
});
