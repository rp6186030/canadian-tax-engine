// Worked from GST370 E (25), T4044 chapter 11 and 5000-R E (25), pages 4–8.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax, T691_T1_LINES } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { EMPLOYEE_GST_AMOUNTS, EMPLOYEE_GST_CONDITIONS } from '../../engine/input/sections/employeeGstRebate';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };
const zero = '0.00';
const empty = { expensesGst5: zero, expensesHst13: zero, expensesHst14: zero, expensesHst15: zero, meetsConditions: true };
const mixed = { expensesGst5: '105.00', expensesHst13: '226.00', expensesHst14: '342.00', expensesHst15: '460.00', meetsConditions: true };
const gst = (expensesGst5 = '105.00') => ({ ...empty, expensesGst5 });
const slip = (changes: Fields = {}) => ({
  box10: 'SK', box14: '31133.00', box16: null, box16A: null, box18: null, box20: null, box22: null,
  box24: zero, box26: zero, box28: { cppQpp: false, ei: false, ppip: false }, box44: null,
  box52: null, box55: null, hasOtherBoxesOrCodes: false, ...changes,
});
const expenses = (changes: Fields = {}) => ({
  legalFees: zero, lodging: zero, parking: zero, officeSupplies: zero, otherExpenses: zero,
  vehicle: null, homeOffice: null, meetsConditions: true, ...changes,
});
const dues = (amount: string) => ({ amount, meetsConditions: true });
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const run = (employeeGstRebate: unknown, changes: Fields = {}) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, t4Slips: [slip()], employeeGstRebate, ...changes,
}, files);
function estimate(claim: unknown, changes: Fields) {
  const answer = run(claim, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
type Estimate = ReturnType<typeof estimate>;
const value = (answer: Estimate, line: string) =>
  answer.result.lines.find(r => r.ref.form === 'T1' && r.ref.line === line)?.value;
const money = (amount: string) => ({ kind: 'money', amount: dollars(amount) });
const t1 = (line: string) => ({ kind: 'line', ref: { form: 'T1', line } });
const entry = (key: string) => ({ kind: 'input', name: 'employeeGstRebate.' + key });
const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
const ref = (line: string, part = 'Part B') => ({ form: 'GST370', part, line });
const source = (line: string, part?: string) => ({ kind: 'line', ref: ref(line, part) });
const row = (line: string, label: string, amount: string, working: string, ...basis: unknown[]) =>
  ({ ref: ref(line), label, value: money(amount), working, basis });
const r1 = 'Eligible expenses, other than capital cost allowance (CCA), on which you paid the GST (total of column 3A of Chart 1 on page 4)';
const r5 = 'Eligible expenses, other than CCA, on which you paid the HST (totals of each of columns 3B, 3C and 3D of Chart 1 on page 4)';
const r7 = 'Total (add lines 5 and 6 in each of columns 3B, 3C and 3D)';
const sums = '. Any other line in this total is blank';
const both = { otherDues: dues('105.00'), employmentExpenses: expenses({ lodging: '1028.00' }) };

test('Chart 1, Part B in printed order and 45700, at the exact combined deduction limit', () => {
  // GST370 3A–D: 105, 2 × 113, 3 × 114, 4 × 115. Line 8 = 1,028.
  // Lines 4,9,10,11 = 5,26,42,60. Line 12 = 128. Line 15 = 133.
  const answer = estimate(mixed, both);
  const chart = (col: string, key: string, amount: string) => ({
    ref: ref(col, 'Chart 1'), label: 'Total eligible expenses (other than CCA) in each of columns 3A, 3B, 3C and 3D',
    value: money(amount), working: 'Column ' + col + ' total after excluding ineligible expenses',
    basis: [entry(key), entry('meetsConditions'), t1('21200'), t1('22900')],
  });
  expect(answer.result.lines.filter(r => r.ref.form === 'GST370' || r.ref.line === '45700')).toEqual([
    chart('3A', 'expensesGst5', '105.00'), chart('3B', 'expensesHst13', '226.00'),
    chart('3C', 'expensesHst14', '342.00'), chart('3D', 'expensesHst15', '460.00'),
    row('1', r1, '105.00', 'Chart 1 column 3A', source('3A', 'Chart 1')),
    row('3', 'Total eligible expenses for the GST rebate (line 1 plus line 2)', '105.00', 'Line 1' + sums, source('1')),
    row('4', 'Eligible GST – multiply line 3 by 5/105', '5.00', '$105.00 times 5/105', source('3'), rate('employeeGst3A')),
    row('5 3B', r5, '226.00', 'Chart 1 column 3B', source('3B', 'Chart 1')),
    row('5 3C', r5, '342.00', 'Chart 1 column 3C', source('3C', 'Chart 1')),
    row('5 3D', r5, '460.00', 'Chart 1 column 3D', source('3D', 'Chart 1')),
    row('7 3B', r7, '226.00', 'Line 5, column 3B. Line 6 is blank', source('5 3B')),
    row('7 3C', r7, '342.00', 'Line 5, column 3C. Line 6 is blank', source('5 3C')),
    row('7 3D', r7, '460.00', 'Line 5, column 3D. Line 6 is blank', source('5 3D')),
    row('8', 'Total eligible expenses for the HST rebate (add the totals of columns 3B, 3C and 3D together from line 7)',
      '1028.00', '$226.00 + $342.00 + $460.00' + sums, source('7 3B'), source('7 3C'), source('7 3D')),
    row('9', 'Multiply line 7 in column 3B by 13/113', '26.00', '$226.00 times 13/113', source('7 3B'), rate('employeeGst3B')),
    row('10', 'Multiply line 7 in column 3C by 14/114', '42.00', '$342.00 times 14/114', source('7 3C'), rate('employeeGst3C')),
    row('11', 'Multiply line 7 in column 3D by 15/115', '60.00', '$460.00 times 15/115', source('7 3D'), rate('employeeGst3D')),
    row('12', 'Total (add lines 9, 10 and 11)', '128.00', '$26.00 + $42.00 + $60.00' + sums, source('9'), source('10'), source('11')),
    row('15', 'Employee and partner GST/HST rebate (add lines 4, 12 and 14)', '133.00', '$5.00 + $128.00' + sums, source('4'), source('12')),
    { ref: { form: 'T1', line: '45700' }, label: 'Employee and partner GST/HST rebate (complete Form GST370)',
      value: money('133.00'), working: 'Form GST370 Part B line 15', basis: [source('15')] },
  ]);
  // Net = 31,133 - 1,133 = 30,000. Federal (30,000 - 16,129 - 1,471) × 14.5% = 1,798.
  // SK428 3,150 - round(19,491 × 10.5%) = 1,103.44. T1 167 = 2,901.44 - 133.
  expect(value(answer, '43500')).toEqual(money('2901.44'));
  expect(value(answer, '48200')).toEqual(money('133.00'));
  expect(value(answer, '167')).toEqual(money('2768.44'));
  expect(value(answer, '48500')).toEqual(money('2768.44'));
  expect(answer.outcome).toEqual({ kind: 'balanceOwing', amount: dollars('2768.44') });
  expect(value(answer, '10400')).toBeUndefined();
  expect(value(answer, '22900')).toEqual(money('1028.00'));
  // Withholding equal to regular tax: refund the entire rebate. Withhold $133 less for nil.
  const refund = estimate(mixed, { ...both, t4Slips: [slip({ box22: '2901.44' })] });
  expect(value(refund, '48200')).toEqual(money('3034.44'));
  expect(value(refund, '48400')).toEqual(money('133.00'));
  expect(refund.outcome).toEqual({ kind: 'refund', amount: dollars('133.00') });
  expect(estimate(mixed, { ...both, t4Slips: [slip({ box22: '2768.44' })] }).outcome).toEqual({ kind: 'zero' });
});

test('a married employee can claim the rebate without being a partner in a business', () => {
  // 31133 less 105 is below the two personal amounts on each form.
  // GST370 Part B row 4: 105 × 5/105 = 5, refunded in full.
  const household = { maritalStatus: 'married', partner: { netIncome: zero, claimPartnerAmount: true, meetsConditions: true },
    t4Slips: [slip({ box44: '105.00' })] };
  const answer = estimate(gst(), household);
  expect(value(answer, '30300')).toEqual(money('16129.00'));
  expect(value(answer, '45700')).toEqual(money('5.00'));
  expect(answer.outcome).toEqual({ kind: 'refund', amount: dollars('5.00') });
  expect(run(gst(), { ...household, questions: { ...questions, gstHstRebate: true } })).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'GST_HST_REBATE', field: 'questions.gstHstRebate' }],
  });
});

test('T4044 situation 1 skips Chart 1 for dues alone, including receipts without a T4', () => {
  const answer = estimate(mixed, { t4Slips: [], otherDues: dues('1133.00') });
  const direct = (line: string, label: string, amount: string, key: string) =>
    row(line, label, amount, 'Eligible professional dues from receipts', entry(key), entry('meetsConditions'), t1('21200'));
  expect(answer.result.lines.filter(l => l.ref.form === 'GST370' && (l.ref.part === 'Chart 1'
    || l.ref.line === '1' || l.ref.line.startsWith('5')))).toEqual([
    direct('1', r1, '105.00', 'expensesGst5'), direct('5 3B', r5, '226.00', 'expensesHst13'),
    direct('5 3C', r5, '342.00', 'expensesHst14'), direct('5 3D', r5, '460.00', 'expensesHst15'),
  ]);
  expect(answer.outcome).toEqual({ kind: 'refund', amount: dollars('133.00') });
  // Box 44 alone can contain professional dues. Eligibility comes from the receipt confirmation.
  expect(value(estimate(gst(), { t4Slips: [slip({ box44: '105.00' })] }), '45700')).toEqual(money('5.00'));
});

const limitProblem = { status: 'invalid', problems: [{ field: 'employeeGstRebate',
  message: 'The four expenses together cannot exceed the deductions on lines 21200 and 22900. Leave out unused home office costs.' }] };

test.each([
  // First cent earned when 2 × cents × numerator >= denominator. Nearest cents on
  // 4, 9, 10, 11 are independent. No fraction can produce an exact half-cent.
  ['expensesGst5', '0.10', '0.11'], ['expensesHst13', '0.04', '0.05'],
  ['expensesHst14', '0.04', '0.05'], ['expensesHst15', '0.03', '0.04'],
] as const)('%s rounding threshold, missing deduction, eligibility and malformed amounts', (key, low, high) => {
  const claim = { ...empty, [key]: high };
  const changes = { employmentExpenses: expenses({ officeSupplies: high }) };
  expect(value(estimate({ ...empty, [key]: low }, changes), '45700')).toEqual(money(zero));
  expect(value(estimate(claim, changes), '45700')).toEqual(money('0.01'));
  expect(run(claim)).toEqual(limitProblem);
  expect(run(claim, { t4Slips: [] })).toEqual(limitProblem);
  expect(run({ ...claim, meetsConditions: false }, changes)).toEqual({
    status: 'unsupported', reasons: [{ code: 'EMPLOYEE_GST_CONDITIONS', field: 'employeeGstRebate.meetsConditions',
      cra: 'T1 line 45700, Form GST370',
      message: 'The employee rebate needs confirmation of the conditions shown. Check the expenses, receipts and employer eligibility with the CRA.' }],
  });
  for (const bad of [undefined, null, '', 1, '0.1', '0.001', '-0.01', 'private-text', '90071992547409.92']) {
    invalid({ ...empty, [key]: bad }, '.' + key);
  }
});

function invalid(claim: unknown, suffix = '') {
  const result = run(claim);
  expect(result).toEqual({ status: 'invalid', problems: [{ field: 'employeeGstRebate' + suffix, message: expect.any(String) }] });
  expect(JSON.stringify(result)).not.toContain('private-text');
}

test('blank, zero, wrong shape, missing confirmation and extra fields', () => {
  for (const changes of [{}, both]) {
    const absent = estimate(null, changes);
    expect(value(absent, '45700')).toBeUndefined();
    expect(absent.result.lines.some(l => l.ref.form === 'GST370')).toBe(false);
    for (const meetsConditions of [true, false]) expect(run({ ...empty, meetsConditions }, changes)).toEqual(absent);
  }
  for (const bad of [undefined, [], 'private-text', { ...empty, 'private-text': true }, { ...empty, sin: 'private-text' }]) invalid(bad);
  for (const bad of [undefined, null, 'private-text', 0]) invalid({ ...empty, meetsConditions: bad }, '.meetsConditions');
});

test('round each row before adding and compare unrounded expenses to actual deductions', () => {
  // Below half a cent per row gives $0.00 even though the exact sum exceeds 1 cent.
  // Just over half a cent per row gives $0.04 even though exact tax totals less than 3 cents.
  const low = { ...empty, expensesGst5: '0.10', expensesHst13: '0.04', expensesHst14: '0.04', expensesHst15: '0.03' };
  const high = { ...empty, expensesGst5: '0.11', expensesHst13: '0.05', expensesHst14: '0.05', expensesHst15: '0.04' };
  expect(value(estimate(low, both), '45700')).toEqual(money(zero));
  expect(value(estimate(high, both), '45700')).toEqual(money('0.04'));
  // 1,133.01 > 105 + 1,028, even though line 15 would still be $133.
  expect(run({ ...mixed, expensesHst15: '460.01' }, both)).toEqual(limitProblem);
  // T777 lines 48,53,54,55: 1,100 × 10% = 110, capped at 105. Exclude the $5 carried forward.
  const home = { employmentExpenses: expenses({ homeOffice: { utilities: '1100.00', maintenance: zero, other: zero,
    relatedIncome: '105.00', relatedDeductions: zero, employmentUsePercent: '10' } }) };
  expect(value(estimate(gst(), home), '45700')).toEqual(money('5.00'));
  expect(run(gst('105.01'), home)).toEqual(limitProblem);
});

test('Chart 1 black cells cannot support a claim, including a mixed vehicle reimbursement', () => {
  // T777 line 32 = (210 + 100 + 20) / 2 - 10 = 155. At most 105 can qualify.
  // The $10 reimbursement could relate to insurance, leaving the whole $105 of fuel.
  const vehicle = { fuel: '210.00', maintenance: zero, insurance: '100.00', licence: '20.00',
    other: zero, reimbursements: '10.00', workKm: '1', totalKm: '2' };
  const car = { employmentExpenses: expenses({ vehicle }) };
  expect(value(estimate(gst(), car), '45700')).toEqual(money('5.00'));
  const problem = { status: 'invalid', problems: [{ field: 'employeeGstRebate',
    message: 'Leave out vehicle insurance, licence and registration costs. They do not qualify on GST370 Chart 1.' }] };
  expect(run(gst('105.01'), car)).toEqual(problem);
  expect(run(gst('0.01'), { employmentExpenses: expenses({ vehicle: { ...vehicle, fuel: zero } }) })).toEqual(problem);
  // Half a cent of insurance rounds to one cent on T777, still wholly ineligible.
  const insurance = { ...vehicle, fuel: zero, insurance: '0.01', licence: zero, reimbursements: zero };
  expect(run(gst('0.01'), { employmentExpenses: expenses({ vehicle: insurance }) })).toEqual(problem);
  // With other expenses, do not round the insurance share up and deny a possible cent of fuel.
  const fractional = { ...insurance, fuel: '0.21' };
  expect(value(estimate(gst('0.11'), { employmentExpenses: expenses({ vehicle: fractional }) }), '45700')).toEqual(money('0.01'));
});

test('largest representable expense, aggregate overflow and Step 6 overflow', () => {
  // floor((2 × 9,007,199,254,740,991 × 15 + 115) / 230) = 1,174,852,076,705,347 cents.
  const max = '90071992547409.91';
  const largest = { ...empty, expensesHst15: max };
  const answer = estimate(largest, { t4Slips: [], otherDues: dues(max) });
  expect(value(answer, '45700')).toEqual(money('11748520767053.47'));
  expect(run({ ...largest, expensesHst14: '0.01' })).toEqual({ status: 'invalid', problems: [{
    field: 'employeeGstRebate', message: 'The expenses total too much to calculate safely. Check all four amounts.',
  }] });
  // 43700 at the limit plus one cent on 45700.
  expect(run(gst('0.11'), { otherDues: dues('0.11'), t4Slips: [slip({ box22: max })] })).toEqual({
    status: 'invalid', problems: [{ field: 'input', message: 'The total tax deducted and credits are too large. Check the slips and payments.' }],
  });
});

test('unsupported rebate requests and rebates received in 2025 still stop the return', () => {
  for (const claim of [null, empty, mixed]) {
    for (const key of ['gstHstRebate', 'otherLine10400Income'] as const) {
      const { code, message, cra } = QUESTIONS[key];
      expect(run(claim, { ...both, questions: { ...questions, [key]: true } })).toEqual({
        status: 'unsupported', reasons: [{ field: 'questions.' + key, code, message, cra }],
      });
    }
  }
});

test('a possible missed claim and a partial claim get different reminders', () => {
  const notes = (answer: Estimate) => answer.checklist.filter(i => i.field === 'employeeGstRebate');
  expect(notes(estimate(null, {}))).toEqual([]);
  for (const inputs of [{ otherDues: dues('105.00') }, { t4Slips: [slip({ box44: '105.00' })] },
    { employmentExpenses: expenses({ officeSupplies: '105.00' }) }]) {
    expect(notes(estimate(null, inputs))).toEqual([{
      code: 'CHECK_EMPLOYEE_GST', cra: 'T1 line 45700, Form GST370', field: 'employeeGstRebate',
      message: 'No employee GST/HST rebate is included. If you paid GST or HST on deductible employment expenses or professional dues, check Form GST370. You may get more back. Trade-union dues do not qualify.',
    }]);
  }
  expect(notes(estimate(gst(), both))).toEqual([{
    code: 'EMPLOYEE_GST_REBATE', cra: 'T1 lines 45700 and 10400, Form GST370', field: 'employeeGstRebate',
    message: 'Missing eligible expenses could reduce your rebate. Check them before you send Form GST370 with your return. You can apply only once for 2025. Keep your receipts. When you receive the rebate, include it in your income for the year you received it. Report it on line 10400.',
  }]);
});

test('45700 changes no Schedule 6, medical supplement or T691 row', () => {
  const changes = { ...both, t4Slips: [slip({ box14: '6000.00' })],
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true,
      advancedBasic: zero, advancedDisability: zero },
    medicalExpenses: { expenses: '7000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false } };
  const before = estimate(null, changes);
  const after = estimate(mixed, changes);
  // Schedule 6 lines 6,15,28: 6,000 working, net 4,867, (6,000 - 3,000) × 27% = 810.
  // D1 p9: 4,867 exceeds 4,390. (7,000 - 146.01) × 25% exceeds 1,504, no reduction.
  // No tax payable. Only the rebate changes the refund: 810 + 1,504 + 133 = 2,447.
  for (const answer of [before, after]) {
    expect(value(answer, '45300')).toEqual(money('810.00'));
    expect(value(answer, '45200')).toEqual(money('1504.00'));
  }
  expect(before.outcome).toEqual({ kind: 'refund', amount: dollars('2314.00') });
  expect(after.outcome).toEqual({ kind: 'refund', amount: dollars('2447.00') });
  const unaffected = (answer: Estimate) => answer.result.lines.filter(l => l.ref.form !== 'GST370'
    && !(l.ref.form === 'T1' && ['45700', '48200', '167', '48400'].includes(l.ref.line)));
  expect(unaffected(after)).toEqual(unaffected(before));
  const minimum = (answer: Estimate) => {
    const draft = createDraft(2025);
    draft.lines.push(...answer.result.lines);
    return checkMinimumTax(draft, files.federal);
  };
  expect(T691_T1_LINES).not.toHaveProperty('45700');
  expect(minimum(after)).toEqual(minimum(before));
  // T691 Part 1 rows 51/69 still use full deductions. Row 80 = 1,133 × 50%.
  expect(minimum(after).part1).toMatchObject({ 51: dollars('105.00'), 69: dollars('1028.00'), 80: dollars('566.50') });
});

test('one cent of minimum tax still stops an otherwise valid rebate', () => {
  // $1m pay less dues $593,751.16 / .17. T691 row 82 = $703,124.42 in both cases.
  // (703,124.42 - 177,882) × 20.5% - 1,160.66 = 106,514.04 after rounding.
  // Regular = 58,399.85 + (net - 253,414) × 33% - 2,321.31 = 106,514.04 / .03.
  const t4Slips = [slip({ box14: '1000000.00' })];
  expect(value(estimate(gst(), { t4Slips, otherDues: dues('593751.16') }), '45700')).toEqual(money('5.00'));
  expect(run(gst(), { t4Slips, otherDues: dues('593751.17') })).toEqual({ status: 'unsupported', reasons: [{
    code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
  }] });
});

test('the amounts and confirmation cover T4044 chapter 11 and the CRA rebate restrictions in full sentences', () => {
  expect(EMPLOYEE_GST_AMOUNTS).toBe(`How much of your 2025 deductions on lines 22900 and 21200 qualifies for the employee GST/HST rebate?
- Enter the expenses including tax, not just the tax. Enter zero for each unused rate.
- Use Form GST370, Chart 1. Subtract ineligible costs in column 2 from the costs in column 1.
- Enter the totals for 3A (5% GST), 3B (13% HST), 3C (14% HST) and 3D (15% HST). Count each expense once.
- Leave out T4 box 77. For commission expenses, count only the part you deducted after the commission limit.
- For meals and entertainment, use the reduced amount from T777 line 4. Do not reduce it again.
- If you deducted only dues, skip the charts. Enter eligible dues by rate directly from your receipts.`);
  expect(EMPLOYEE_GST_CONDITIONS).toBe(`Can you confirm all of the following for the amounts you entered? Answer no if unsure and check with your employer or the CRA.
- I am claiming as an employee for 2025. I included only costs I deducted this year. I left out personal use and costs I can only deduct in a later year.
- Each employer for these costs is registered for GST/HST and was registered when I incurred the costs.
- None of those employers was a listed financial institution at any time in 2025. Examples include banks, credit unions, investment dealers, trust companies, insurance companies and corporations mainly in the business of lending money.
- I paid GST or HST at the rate shown for each amount. Provincial sales tax (PST) alone does not qualify.
- I included any PST on purchases with GST. I included tips only if they were on the bill and I paid GST or HST on them.
- I excluded exempt and zero-rated items, including insurance, interest, vehicle licences and registration, property taxes, residential rent, salaries and basic groceries.
- I excluded purchases from unregistered suppliers and suppliers using simplified GST/HST registration. Most costs outside Canada do not qualify.
- I left out trade-union dues. If I counted dues from line 21200, they are professional dues and the receipt shows GST or HST.
- I left out any amount my employer reimbursed or must reimburse. None of these costs relates to an allowance I received, including an unreasonable allowance requiring Part C.
- I left out costs where the tax was already rebated, refunded, credited or remitted, or I can recover it another way.
- I excluded amounts covered by a credit note I received or a debit note I issued.
- This is my only GST370 application for 2025. I am within four years of the end of the year the expenses relate to.`);
});
