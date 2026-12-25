// 2025 T1 pp5–6, D1 pp7 and 9, SK428 pp1–2, S11 p2 and T691. Invented amounts in cents.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
const z = '0.00';
const person = (tuitionTransferred = z, medicalExpenses = z, line109 = z) => ({ tuitionTransferred, medicalExpenses, line109 });
const both = person('5000.00', '4000.00', '500.00');
const own = (expenses = z, wageLossPlanIncome = false) => ({
  expenses, wageLossPlanIncome, meetsConditions: expenses !== z, attendantOrFacilityCare: false,
});
const base = {
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions,
  otherInterest: { noSlip: '50000.00', creditedNotReceived: z, onTaxRefund: z },
};
const pay = (box14: string) => ({ otherInterest: null, t4Slips: [{
  box10: 'SK', box14, box16: null, box16A: null, box18: null, box20: null, box22: null, box24: z, box26: z,
  box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false,
}] });
const run = (otherDependants: unknown, changes = {}) =>
  calculateReturn({ ...base, otherDependants, otherDependantsConditions: true, ...changes }, files);
function estimate(people: unknown[], changes = {}) {
  const answer = run(people, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
function invalid(people: unknown, field: string, changes = {}) {
  const answer = run(people, changes);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  expect(JSON.stringify(answer)).not.toMatch(/PrivateMarker|900719925|5000\.01|2834\.01|12345\.67/);
}
const t = (line: string) => ({ form: 'T1' as const, line });
const s = (line: string) => ({ form: 'SK428' as const, line });
const w = (line: string, i?: number) => ({ form: '5000-D1' as const,
  part: 'Line 33199 worksheet' + (i ? ', dependant ' + i : ''), line });
const src = (name: string) => ({ kind: 'input', name });
const prev = (ref: object) => ({ kind: 'line', ref });
const rate = (id: string) => ({ kind: 'rate', id, year: 2025, jurisdiction: 'federal' });
const money = (ref: object, label: string, amount: number, working: string, ...basis: object[]) =>
  ({ ref, label, value: { kind: 'money', amount }, working, basis });
const confirmed = src('otherDependantsConditions');
const tuitionLabel = 'Tuition amount transferred from a child or grandchild';
const totalLabel = 'Add the amounts from line 3 of columns 1, 2, and 3 (and others, if any). Enter this amount on line 33199 of your return.';

test('one student and two medical columns including a negative difference', () => {
  // 4000 - 500 = 3500. 100 - 200 floors to 0 before adding. No 33099, so 110 and 48 are zero.
  const { result, outcome } = estimate([both, person(z, '100.00', '200.00')]);
  const rows = [
    money(t('32400'), tuitionLabel, 500000, '2025 Schedule 11 line 32700 amounts designated to you: $5,000.00',
      src('otherDependants[0].tuitionTransferred'), confirmed, rate('tuitionTransferMaximum')),
    money(t('110'), 'Line 107 minus line 109 (if negative, enter "0")', 0,
      'Line 107 is blank, so the difference cannot exceed zero', prev(t('109')), src('medicalExpenses')),
    money(w('1', 1), 'Medical expenses for other dependant', 400000, 'Eligible expenses for this dependant in the selected 12-month period',
      src('otherDependants[0].medicalExpenses'), confirmed),
    money(w('2', 1), "For provinces and territories other than Quebec: amount from line 109 of the dependant's return For Quebec: amount from line 113 of the dependant's return",
      50000, 'Dependant’s federal income threshold from line 109 or, for Quebec, line 113', src('otherDependants[0].line109'), rate('medicalIncomeMaximum')),
    money(w('3', 1), 'Line 1 minus line 2 (if negative, enter "0")', 350000, '$4,000.00 minus $500.00, not below zero', prev(w('1', 1)), prev(w('2', 1))),
    money(w('3', 2), 'Line 1 minus line 2 (if negative, enter "0")', 0, '$100.00 minus $200.00, not below zero', prev(w('1', 2)), prev(w('2', 2))),
    money(w('4'), totalLabel, 350000, '$3,500.00 + $0.00. Any other line in this total is blank', prev(w('3', 1)), prev(w('3', 2))),
    money(t('33199'), 'Allowable amount of medical expenses for other dependants (use Federal Worksheet)', 350000,
      '5000-D1, Line 33199 worksheet, line 4', prev(w('4'))),
    money(t('33200'), 'Line 110 plus line 111', 350000, '$0.00 + $3,500.00. Any other line in this total is blank', prev(t('110')), prev(t('33199'))),
    money(s('48'), 'Line 43 minus line 47 (if negative, enter "0")', 0,
      'Line 43 is blank, so the difference cannot exceed zero', prev(s('47')), src('medicalExpenses')),
    money(s('58729'), 'Allowable amount of medical expenses for other dependants from line 33199 of your return', 350000,
      'T1 line 33199', prev(t('33199'))),
    money(s('58769'), 'Line 48 plus line 49', 350000, '$0.00 + $3,500.00. Any other line in this total is blank', prev(s('48')), prev(s('58729'))),
  ];
  expect(result.lines).toEqual(expect.arrayContaining(rows));
  for (const ref of [t('33099'), s('58689')]) expect(result.lines).not.toContainEqual(expect.objectContaining({ ref }));
  for (const ref of [t('108'), t('109'), s('46'), s('47')]) expect(moneyAt(result, ref)).toBe(150000);
  // Interest only. 50000 × 14.5% - (16129 + 5000 + 3500) × 14.5% = 3678.79.
  // SK: 5250 - (19491 + 3500) × 10.5% = 2835.94. No earned income for 45200.
  expect(moneyAt(result, t('15000'))).toBe(5000000);
  expect(moneyAt(result, t('33800'))).toBe(357121);
  expect(moneyAt(result, s('58840'))).toBe(241406);
  expect(moneyAt(result, t('45200'))).toBe(0);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 651473 });
});

test('33099 and 33199 coexist, with a fourth column and a tuition-only first person', () => {
  // Own expenses 5000 - 1500 plus 1000 + 1000 + 1000 + 500. Same SK threshold here.
  const relative = person(z, '1500.00', '500.00');
  const { result, outcome } = estimate([person('5000.00'), relative, relative, relative, person(z, '500.00')], { medicalExpenses: own('5000.00') });
  expect(moneyAt(result, t('33099'))).toBe(500000);
  expect(moneyAt(result, s('58689'))).toBe(500000);
  expect(moneyAt(result, w('3', 5))).toBe(50000);
  expect(moneyAt(result, t('33200'))).toBe(700000);
  expect(moneyAt(result, s('58769'))).toBe(700000);
  // Another 3500 × (14.5% + 10.5%) = 875 less than 6514.73.
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 563973 });
});

test('each student has their own Schedule 11 limit, including a listed child', () => {
  const student = person('5000.00');
  const { result, outcome } = estimate([student, student], { dependentChildren: [{ netIncome: z, claim: 'none' }] });
  expect(result.lines).toContainEqual(money(t('32400'), tuitionLabel, 1000000,
    '2025 Schedule 11 line 32700 amounts designated to you: $5,000.00 + $5,000.00',
    src('otherDependants[0].tuitionTransferred'), src('otherDependants[1].tuitionTransferred'), confirmed, rate('tuitionTransferMaximum')));
  for (const ref of [t('33199'), t('33200'), s('58729'), t('45200')]) expect(result.lines).not.toContainEqual(expect.objectContaining({ ref }));
  // 8114.73 before tuition less 10000 × 14.5%. No provincial transfer.
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 666473 });
  expect(moneyAt(estimate([person('4999.99')]).result, t('32400'))).toBe(499999);
  invalid([student, person('5000.01')], 'otherDependants[1].tuitionTransferred');
});

test('non-refundable transfer can exceed the remaining tax', () => {
  // 17000 is less than the 16129 + 5000 federal credits and the 19491 provincial base.
  const { result, outcome, checklist } = estimate([person('5000.00')], { otherInterest: { ...base.otherInterest, noSlip: '17000.00' } });
  expect(moneyAt(result, t('32400'))).toBe(500000);
  expect(outcome).toEqual({ kind: 'zero' });
  expect(checklist).toContainEqual(expect.objectContaining({ code: 'TUITION_TRANSFER_CHECK',
    message: 'Transferred tuition can only reduce your federal tax to zero. If you cannot use it all, the student may be able to transfer less and carry the rest forward. Keep their signed certificate. If you lived in different provinces or territories on December 31, check the transfer with the CRA.' }));
});

// D1 p7, rows 1–4. The threshold belongs to the dependant and can never exceed 2834.
test.each([['2833.99', 0], ['2834.00', 0], ['2834.01', 1]] as const)('medical expenses of %s at the maximum threshold', (expenses, amount) => {
  const { result } = estimate([person(z, expenses, '2834.00')]);
  expect(result.lines).toContainEqual(money(w('4'), totalLabel, amount, 'Line 3. Any other line in this total is blank', prev(w('3', 1))));
  for (const ref of [t('33199'), t('33200'), s('58729'), s('58769')]) expect(moneyAt(result, ref)).toBe(amount);
});

const large = person(z, '6016.00');
// D1 p9: 6016 × 25% = 1504, less 5% over 33294. At 63373.99 the reduction
// rounds to 1504, while at 63374 the strict AFNI test fails before the worksheet.
test.each([
  ['4389.99', 0], ['4390.00', 150400], ['4390.01', 150400], ['33294.00', 150400],
  ['33294.10', 150399], ['63373.89', 1], ['63373.90', 0], ['63373.99', 0], ['63374.00', 0], ['63374.01', 0],
] as const)('other medical expenses alone at employment income %s', (income, amount) => {
  const { result } = estimate([large], { ...pay(income), medicalExpenses: own() });
  expect(moneyAt(result, t('45200'))).toBe(amount);
  if (income.startsWith('6337')) expect(result.lines.some(r => r.ref.part === 'Line 45200 worksheet')).toBe(income < '63374.00');
});

test('combined claims reach D1 row 10 and the refund', () => {
  // 10000 × 3% = 300. 3000 - 300 + 3500 = 6200. 25% is 1550, capped at 1504.
  const { outcome, result } = estimate([both], { ...pay('10000.00'), medicalExpenses: own('3000.00') });
  expect(moneyAt(result, { form: '5000-D1', part: 'Line 45200 worksheet', line: '10' })).toBe(620000);
  expect(outcome).toEqual({ kind: 'refund', amount: 150400 });
});

test('both partners count towards the supplement, including unknown adjustments', () => {
  // Family income 10000 + 30000 = 40000. 875 - 6706 × 5% = 539.70.
  const couple = { ...pay('10000.00'), maritalStatus: 'married', medicalExpenses: own(),
    partner: { netIncome: '30000.00', claimPartnerAmount: false, meetsConditions: false } };
  expect(estimate([both], couple).outcome).toEqual({ kind: 'refund', amount: 53970 });
  const unknown = { ...couple, questions: { ...questions, partnerMedicalAdjustments: true } };
  invalid([both], 'medicalExpenses', { ...unknown, medicalExpenses: null });
  expect(run([both], unknown)).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'PARTNER_MEDICAL_ADJUSTMENTS' })] });
  expect(moneyAt(estimate([both], { ...unknown, ...pay('63374.00') }).result, t('45200'))).toBe(0);
});

test('the wage-loss answer is required only if it can affect 45200', () => {
  // At 4390, excluding even a cent can remove the full 1504 supplement.
  const wages = pay('4390.00');
  expect(run([large], wages)).toEqual({ status: 'invalid', problems: [{ field: 'medicalExpenses',
    message: 'Enter 0.00 for your own medical expenses on line 33099, then answer the wage-loss replacement plan question. Your answer can change the refundable medical expense supplement on line 45200.' }] });
  expect(run([large], { ...wages, medicalExpenses: own(z, true) })).toEqual({ status: 'unsupported',
    reasons: [expect.objectContaining({ field: 'medicalExpenses.wageLossPlanIncome', code: 'MEDICAL_WAGE_LOSS_PLAN' })] });
  expect(estimate([large], { ...wages, medicalExpenses: own() }).outcome).toEqual({ kind: 'refund', amount: 150400 });
  // Below the earned minimum, below age 18, at the AFNI ceiling, or already reduced to zero.
  for (const changes of [pay('4389.99'), { ...wages, birthYear: 2008 }, pay('63374.00'), pay('63373.99')]) {
    expect(moneyAt(estimate([large], changes).result, t('45200'))).toBe(0);
  }
  for (const p of [person(z, '1.00', '1.00'), person(z, '0.01')]) {
    expect(moneyAt(estimate([p], wages).result, t('45200'))).toBe(0);
  }
  // Tips alone pass the earned minimum. A T4 answer cannot affect eligibility.
  const otherEmploymentIncome = { tips: '4390.00', occasionalEarnings: z, meetsConditions: true };
  for (const changes of [{ ...wages, otherEmploymentIncome }, { otherInterest: null, otherEmploymentIncome }]) {
    const { result, outcome } = estimate([large], changes);
    expect(outcome).toEqual({ kind: 'refund', amount: 150400 });
    const hasT4 = 't4Slips' in changes;
    const note = hasT4 ? 'Even excluding all T4 pay, the earned-income test is met. ' : '';
    expect(result.lines).toContainEqual(money(t('45200'), 'Refundable medical expense supplement (use Federal Worksheet)', 150400,
      `5000-D1, Line 45200 worksheet, line 16. ${note}Earned income: $4,390.00 minus $0.00 for lines 20700, 21200, 22900 and 23100, not below zero, is $4,390.00; at least $4,390.00. Age and full-year residence tests met`,
      prev({ form: '5000-D1', part: 'Line 45200 worksheet', line: '16' }), src('birthYear'), src('residentOfSaskatchewanAllYear'),
      rate('medicalSupplementBornBy'), prev(t('33200')), prev(t('23600')), rate('medicalSupplementNetLimit'), prev(t('10400')),
      ...(hasT4 ? [prev(t('20700')), prev(t('21200'))] : []), rate('medicalSupplementEarnedMinimum')));
  }
});

test('old entries, an empty list and zero claims do not change tax or trigger a refusal', () => {
  const legacy: Record<string, unknown> = { ...base };
  delete legacy.otherDependants;
  delete legacy.otherDependantsConditions;
  expect(calculateReturn(legacy, files)).toEqual(estimate([]));
  for (const p of [person(), person(z, z, '2833.99')]) {
    const zero = estimate([p], { otherDependantsConditions: false });
    expect(zero.result).toEqual(estimate([]).result);
    expect(zero.checklist).toContainEqual(expect.objectContaining({ code: 'OTHER_DEPENDANT_CREDITS',
      message: 'Check whether you can claim someone outside your dependent children list on line 30400 or 58160. Also check the caregiver and infirm dependant amounts on lines 30425, 30450, 58200 and 58400. This estimate leaves those claims out.' }));
  }
  for (const key of ['otherDependants', 'otherDependantsConditions']) {
    const raw: Record<string, unknown> = { ...base };
    delete raw[key];
    expect(calculateReturn(raw, files)).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: key })] });
  }
});

test('invalid values, missing fields, sparse lists and identifying data give field errors', () => {
  for (const bad of [undefined, null, 'PrivateMarker', {}]) invalid(bad, 'otherDependants');
  for (const bad of [undefined, null, 'PrivateMarker', 1]) invalid([], 'otherDependantsConditions', { otherDependantsConditions: bad });
  for (const bad of [Array(1), [null], [{ ...both, PrivateMarker: 'PrivateMarker' }]]) invalid(bad, 'otherDependants[0]');
  for (const key of Object.keys(both)) {
    for (const bad of [null, undefined, '', 'PrivateMarker', '-0.01', '0.001', 12345.67, '90071992547409.92']) {
      invalid([{ ...both, [key]: bad }], 'otherDependants[0].' + key);
    }
  }
  invalid([person(z, '4000.00', '2834.01')], 'otherDependants[0].line109');
});

test('conditions apply only to positive claims and refusal messages never echo data', () => {
  for (const p of [person('0.01'), person(z, '12345.67'), both]) {
    const answer = run([p], { otherDependantsConditions: false });
    expect(answer).toEqual({ status: 'unsupported', reasons: [{ code: 'OTHER_DEPENDANTS_CONDITIONS',
      field: 'otherDependantsConditions', cra: 'Schedule 11 page 2 and 5000-D1 page 7',
      message: 'Confirm the conditions for each tuition transfer and medical expense you entered, or remove the unconfirmed claim.' }] });
  }
  for (const [key, code] of [['medicalExpensesForOthers', 'MEDICAL_EXPENSES_FOR_OTHERS'], ['tuitionTransferredToYou', 'TUITION_TRANSFER']] as const) {
    expect(run([both], { questions: { ...questions, [key]: true } })).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });
  }
  expect(run([both], { hasDependants: true })).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'DEPENDANTS' })] });
  expect(estimate([both]).checklist).toContainEqual(expect.objectContaining({ code: 'OTHER_MEDICAL_CHECK',
    message: 'Compare eligible 12-month periods and, if you have a partner, check who should claim the medical expenses. Your choice can change your tax and the refundable supplement.' }));
});

test('unsafe D1, T1 and SK totals return field errors even when each amount fits', () => {
  // Maximum safe cents, then one more. Leave 18000 of room to pass the federal base but fail the SK base.
  const maximum = '90071992547409.91';
  invalid([person(z, maximum), person(z, '0.01')], 'otherDependants[1].medicalExpenses');
  invalid([person(z, maximum)], 'otherDependants');
  invalid([person(z, '90071992529409.91')], 'otherDependants');
  invalid([both], 'otherDependants', { medicalExpenses: own(maximum) });
  invalid([person('5000.00')], 'otherDependants', { studentLoanInterest: '90071992527409.91' });
  // Leave 24000 of room. 16129 + 5000 + 5000 from Schedule 2 exceeds it only in combination.
  const common = { ageAmount: z, pensionIncomeAmount: z, disabilityAmount: z, basicPersonalAmount: z, tuitionUsed: z };
  invalid([person('5000.00')], 'otherDependants', {
    studentLoanInterest: '90071992523409.91', maritalStatus: 'commonLaw',
    partner: { netIncome: z, claimPartnerAmount: false, meetsConditions: false },
    partnerTransfers: { taxableIncome: z, federal: { ...common, tuitionTransferred: '5000.00', line96: z },
      saskatchewan: { ...common, dependentChildren: z, seniorSupplementary: z, line31: z } },
  });
});

test('T691 Part 5 line 11 one cent below, level and one cent owing', () => {
  // S3 rows 21–26 tax half the gain. T1 row 76 = 20081.25 + 26% over 114750.
  // 33800 = (16129 + 5000 + 3500) × 14.5% = 3571.21. T691 row 98 = 1785.61.
  // Rows 23 and 97 restore the full gain and take 20.5% over 177882.
  const gain = (box18: string) => ({ otherInterest: null, t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
  for (const [value, gross, tax, regular] of [
    ['332352.75', 3166650, 3345211, 2988090], ['332352.85', 3166652, 3345212, 2988091],
  ] as const) {
    const draft = createDraft(2025);
    draft.lines.push(...estimate([both], gain(value)).result.lines);
    const check = checkMinimumTax(draft, files.federal, false);
    expect(check.part1).toMatchObject({ 97: gross, 98: 178561, 103: gross - 178561 });
    expect(check.part2).toMatchObject({ 1: tax, 2: 357121 });
    expect(check.part3[15]).toBe(regular);
    expect(check.part5[11]).toBe(0);
  }
  // At .86 gross is 31666.53, less 1785.61 = 29880.92 against unchanged regular tax of 29880.91.
  expect(run([both], gain('332352.86'))).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })] });
  for (const p of [person('5000.00'), person(z, '3500.00')]) expect(estimate([p], gain('332352.86')).status).toBe('estimate');
});

test('T691 uses 33800 before the top-up and 35000 after it', () => {
  // 16129 + 5000 + 38871 = 60000. 14.5% gives 8700. D1 p7 takes 3.45% of 8700 - 8319.38 = 13.13.
  const { result } = estimate([person('5000.00', '38871.00')]);
  expect(moneyAt(result, t('34990'))).toBe(1313);
  const draft = createDraft(2025);
  draft.lines.push(...result.lines);
  const check = checkMinimumTax(draft, files.federal, false);
  expect(check.part1[98]).toBe(435000);
  expect(check.part2[2]).toBe(871313);
});
