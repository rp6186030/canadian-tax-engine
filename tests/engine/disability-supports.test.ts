// Invented examples worked from T929 E (24) and the 2025 T1, SK428, 5000-D1 and T691.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { getLine, moneyAt } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
const z = '0.00';
const max = '90071992547409.91';
type Fields = Record<string, unknown>;
const claim = { paid: '1000.00', reimbursed: z, schoolWeeks: 0, meetsConditions: true, otherEarnedIncome: false };
const school = { ...claim, schoolWeeks: 1 };
const medical = (expenses = z, wageLossPlanIncome = false) =>
  ({ expenses, meetsConditions: true, attendantOrFacilityCare: false, wageLossPlanIncome });
const tips = (tips: string) => ({ tips, occasionalEarnings: z, meetsConditions: true });
const interest = (noSlip: string) => ({ noSlip, creditedNotReceived: z, onTaxRefund: z });
const t4 = (box14: string) => ({
  box10: 'SK', box14, box16: null, box16A: null, box18: null, box20: null, box22: null,
  box24: z, box26: z, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null,
  box55: null, hasOtherBoxesOrCodes: false,
});
const run = (disabilitySupports: unknown, changes: Fields = {}) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, otherEmploymentIncome: tips('10000.00'), disabilitySupports, ...changes,
}, files);
const t = (line: string) => ({ form: 'T1' as const, line });
const f = (line: string) => ({ form: 'T929' as const, line });
const w = (line: string) => ({ form: '5000-D1' as const, part: 'Line 45200 worksheet', line });
function estimate(entry: unknown, changes?: Fields) {
  const answer = run(entry, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string) => moneyAt(answer.result, t(line));
  const row = (line: string) => moneyAt(answer.result, f(line));
  const note = (code: string) => answer.checklist.find(item => item.code === code)?.message;
  const ledger = answer.result.lines.filter(({ ref }) => ref.form === 'T929' || ref.line === '21500');
  return { ...answer, row, amount, ledger, note };
}
const src = (name: string) => ({ kind: 'input', name });
const field = (key: string) => src('disabilitySupports.' + key);
const prior = (ref: object) => ({ kind: 'line', ref });
const rate = (id: string) => ({ kind: 'rate', jurisdiction: 'federal', year: 2025, id });
const money = (ref: object, label: string, amount: number, working: string, ...basis: object[]) =>
  ({ ref, label, value: { kind: 'money', amount }, working, basis });
const ten = 'Enter the amount from line 7 or line 9, whichever is less (maximum $15,000)';
const four = 'Enter your earned income';
const detail = ' from employment, taxable awards and business profits. Exclude business losses';
const add = '. Any other line in this total is blank';
const d1 = 'Refundable medical expense supplement (use Federal Worksheet)';
const age = [src('birthYear'), src('residentOfSaskatchewanAllYear'), rate('medicalSupplementBornBy')];

test('T929 all twelve rows, earlier sources only, no duplicate return for row 5', () => {
  // Costs 1200 − 200 = 1000. Before deduction 10000 + 600 = 10600.
  // Lesser of 600, one week at 375 and 15000 gives 375. 10375 covers the 1000.
  const a = estimate({ ...school, paid: '1200.00', reimbursed: '200.00' }, { otherInterest: interest('600.00') });
  expect(a.ledger).toEqual([
    money(f('1'), 'Enter the total of all amounts in column 2', 120000, 'Your eligible costs before reimbursements', field('paid'), field('meetsConditions')),
    money(f('2'), 'Enter the total of all amounts in column 3', 20000, 'Non-taxable reimbursements and assistance received or due', field('reimbursed')),
    money(f('3'), 'Subtract line 2 from line 1. This amount is your net disability supports expenses', 100000,
      '$1,200.00 minus $200.00', prior(f('1')), prior(f('2'))),
    money(f('4'), four, 1000000, '$10,000.00' + detail, prior(t('10400')), field('otherEarnedIncome')),
    money(f('5'), 'Enter your net income', 1060000,
      'Recalculate T1 line 23600 without line 21500: $10,600.00 minus $0.00 in deductions minus $0.00 in benefit repayments, not below zero',
      src('questions.oldAgeSecurity'), src('t4eSlips'), prior(t('20800')), prior(t('15000'))),
    money(f('6'), 'Enter your earned income from line 4', 1000000, 'Line 4', prior(f('4'))),
    money(f('7'), 'Line 5 minus line 6 (if negative, enter "0")', 60000, '$10,600.00 minus $10,000.00, not below zero', prior(f('5')), prior(f('6'))),
    { ref: f('8'), label: 'Enter the number of weeks in the year that you attended the institution or secondary school',
      value: { kind: 'count', count: 1 }, working: 'Weeks of attendance in 2025', basis: [field('schoolWeeks')] },
    money(f('9'), 'Line 8 multiplied by $375', 37500, '1 times $375.00', prior(f('8')), rate('disabilitySupportsWeekly')),
    money(f('10'), ten, 37500, 'Least of $600.00, $375.00 and $15,000.00', prior(f('7')), prior(f('9')), rate('disabilitySupportsMaximum')),
    money(f('11'), 'Add lines 4 and 10', 1037500, '$10,000.00 + $375.00' + add, prior(f('4')), prior(f('10'))),
    money(f('12'), 'Enter the amount from line 3 or line 11, whichever is less', 100000,
      'Lesser of $1,000.00 and $10,375.00', prior(f('3')), prior(f('11'))),
    money(t('21500'), 'Disability supports deduction (complete Form T929)', 100000, 'Form T929, line 12', prior(f('12'))),
  ]);
  expect(a.amount('23600')).toBe(960000);
  expect(a.note('DISABILITY_SUPPORTS_RECORDS')).toBe('Keep Form T929 and your receipts. Compare a medical expense claim or a split if the costs qualify for both. Count each dollar once.');
  expect(a.note('DISABILITY_SUPPORTS_LIMIT')).toBeUndefined();
});

test('non-student, no medical expenses, lines 9 and 11, supplement and outcome', () => {
  // No income tax below both basic amounts. 1000 × 25% = 250 with no reduction.
  const a = estimate(claim);
  expect(a.ledger.map(l => l.ref.line)).toEqual(['1', '2', '3', '4', '10', '11', '12', '21500']);
  expect(a.ledger[4]).toEqual(money(f('10'), ten, 0, 'No weeks of attendance, so enter zero', field('schoolWeeks')));
  expect(getLine(a.result, w('9'))).toEqual(money(w('9'), 'Amount from line 21500 of your return', 100000,
    'T1 line 21500', prior(t('21500'))));
  expect(a.result.lines.map(l => l.ref)).not.toContainEqual(w('10'));
  expect(getLine(a.result, w('11'))).toEqual(money(w('11'), 'Line 9 plus line 10', 100000, 'Line 9' + add, prior(w('9'))));
  expect(getLine(a.result, t('45200'))).toEqual(money(t('45200'), d1, 25000,
    '5000-D1, Line 45200 worksheet, line 16. Earned income: $10,000.00 minus $0.00 for lines 20700, 21200, 22900 and 23100, not below zero, is $10,000.00; at least $4,390.00. Age and full-year residence tests met',
    prior(w('16')), ...age, prior(t('21500')), prior(t('23600')), rate('medicalSupplementNetLimit'), prior(t('10400')), rate('medicalSupplementEarnedMinimum')));
  expect(a.outcome).toEqual({ kind: 'refund', amount: 25000 });
  expect(estimate(null).outcome).toEqual({ kind: 'zero' });
});

test('a split uses row 9 plus only the allowed medical amount on row 10', () => {
  // 1000 allocated here, 500 medical, medical threshold 3% × 9000 = 270.
  // (1000 + 230) × 25% = 307.50.
  const a = estimate(claim, { medicalExpenses: medical('500.00') });
  expect(a.amount('33200')).toBe(23000);
  expect(getLine(a.result, w('11'))).toEqual(money(w('11'), 'Line 9 plus line 10', 123000,
    '$1,000.00 + $230.00' + add, prior(w('9')), prior(w('10'))));
  expect(a.outcome).toEqual({ kind: 'refund', amount: 30750 });
});

test('tax and reduction use the new net income', () => {
  // 50000 less 10000. Fed 14.5% × (40000 − 16129 − 1471) = 3248.
  // SK 4200 − round(19491 × 10.5%) = 2153.44. 1504 − 5% × (40000 − 33294) = 1168.70.
  const changes = { otherEmploymentIncome: tips('50000.00') };
  const a = estimate({ ...claim, paid: '10000.00' }, changes);
  expect(a.amount('42000')).toBe(324800);
  expect(a.amount('42800')).toBe(215344);
  expect(a.amount('45200')).toBe(116870);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 423274 });
  // Before the claim both taxes together are 2500 higher, with no supplement.
  expect(estimate(null, changes).outcome).toEqual({ kind: 'balanceOwing', amount: 790144 });
});

function blocked(entry: Fields, changes: Fields, code: string) {
  const answer = run(entry, changes);
  expect(answer).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });
  expect(JSON.stringify(answer)).not.toContain(entry.paid);
}

test('T691 Part 1 row 55 and the first cent owed', () => {
  // 1500 tips less 1000 on 21500 plus half the gain rounded up = 169573.77 in both cases.
  // Tax 20081.25 + 26% × (169573.77 − 114750) = 34335.43. Credits (16129 + 1471) × 14.5% = 2552.
  // T691 adds the other half and 50% of 1000. (Gain + 1000 − 177882) × 20.5% − 1276
  // gives 31783.43 then 31783.44 against regular 31783.43. Part 5 line 11 becomes a cent.
  const gain = (box18: string) => ({ otherEmploymentIncome: tips('1500.00'), t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
  const draft = createDraft(2025);
  draft.lines.push(...estimate(claim, gain('338147.53')).result.lines);
  const check = checkMinimumTax(draft, files.federal, false);
  expect(check.part1).toMatchObject({ 1: 16957377, 54: 0, 55: 100000, 63: 100000, 78: 100000, 80: 50000, 98: 127600, 103: 3178343 });
  expect(check.part2).toMatchObject({ 1: 3433543, 2: 255200 });
  expect(check.part3[15]).toBe(3178343);
  expect(check.part5[11]).toBe(0);
  blocked(claim, gain('338147.54'), 'MINIMUM_TAX_OWED');
});

test('wage-loss question is shared and matters only when excluding T4 pay could change 45200', () => {
  const changes = { otherEmploymentIncome: null, t4Slips: [t4('10000.00')] };
  expect(run(claim, changes)).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'medicalExpenses' })] });
  blocked(claim, { ...changes, medicalExpenses: medical(z, true) }, 'MEDICAL_WAGE_LOSS_PLAN');
  expect(estimate(claim, { ...changes, medicalExpenses: medical() }).amount('45200')).toBe(25000);
  // 4390 in tips already meets the minimum. 4389.99 needs T4 pay. With only 4389.99 total even the best case fails.
  expect(estimate(claim, { t4Slips: changes.t4Slips, otherEmploymentIncome: tips('4390.00') }).amount('45200')).toBe(25000);
  blocked(claim, { t4Slips: changes.t4Slips, otherEmploymentIncome: tips('4389.99'), medicalExpenses: medical(z, true) }, 'MEDICAL_WAGE_LOSS_PLAN');
  expect(estimate(claim, { ...changes, t4Slips: [t4('4389.99')] }).amount('45200')).toBe(0);
  // With a very small deduction the 5% reduction completely removes the supplement.
  expect(estimate({ ...claim, paid: '1.00' }, { ...changes, t4Slips: [t4('50000.00')] }).amount('45200')).toBe(0);
});

test('school weeks around both caps, no earnings and no carryforward', () => {
  const changes = { otherEmploymentIncome: null, otherInterest: interest('20000.00') };
  // max 15000 binds at week 40, 39 × 375 = 14625. The full 53 weeks still print 19875.
  for (const [schoolWeeks, weekly, allowed] of [[1, 37500, 37500], [39, 1462500, 1462500], [40, 1500000, 1500000],
    [41, 1537500, 1500000], [53, 1987500, 1500000]] as const) {
    const a = estimate({ ...claim, paid: max, schoolWeeks }, changes);
    expect(a.row('9')).toBe(weekly);
    expect(a.row('10')).toBe(allowed);
    expect(a.amount('21500')).toBe(allowed);
    expect(a.amount('45200')).toBe(0);
    expect(a.note('DISABILITY_SUPPORTS_LIMIT')).toBe('The income limit left some disability support costs unused. You cannot carry them forward. Check whether the unused part qualifies as a medical expense.');
  }
  // One week caps the excess over earnings at 375. Zero earnings do not disqualify students.
  for (const [income, allowed] of [['374.99', 37499], ['375.00', 37500], ['375.01', 37500]] as const) {
    const a = estimate(school, { ...changes, otherInterest: interest(income) });
    expect(a.row('10')).toBe(allowed);
    expect(a.amount('21500')).toBe(allowed);
  }
});
