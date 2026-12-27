// Invented examples worked from T929 E (24) and the 2025 T1, SK428, 5000-D1 and T691.
import { expectMinimumTax } from './minimum-tax-assertions';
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
  expectMinimumTax(run(claim, gain('338147.54')), 1);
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

function sameReturn(changes: Fields, before: number, net: number) {
  // When earned income already covers the costs, adding a school week changes
  // only T929. Compare the entire main return including sources and reminders.
  const withSchool = estimate(school, changes);
  const withoutSchool = estimate(claim, changes);
  expect(estimate(null, changes).amount('23600')).toBe(before);
  expect(withSchool.row('5')).toBe(before);
  expect(withSchool.amount('23600')).toBe(net);
  const actual = (a: typeof withSchool) => a.result.lines.filter(line => line.ref.form !== 'T929');
  expect(actual(withSchool)).toEqual(actual(withoutSchool));
  expect(withSchool.outcome).toEqual(withoutSchool.outcome);
  expect(withSchool.checklist).toEqual(withoutSchool.checklist);
  return withSchool;
}

test('row 5 includes the original EI repayment even when the actual return has none', () => {
  // T4E (25) 30% × min(3000, 83125 − 82125) = 300. Net 82825.
  // After 1000 supports, 82125 is at the threshold and no repayment remains.
  const changes = { otherEmploymentIncome: tips('80125.00'),
    t4eSlips: [{ box7: '30%', box14: '3000.00', box15: '3000.00', hasStoppingBoxes: false }] };
  const a = sameReturn(changes, 8282500, 8212500);
  expect(a.row('4')).toBe(8012500);
  expect(a.row('7')).toBe(270000);
  expect(a.amount('23500')).toBe(0);
  expect(a.result.lines.some(l => l.ref.form === 'T4E')).toBe(false);
  expect(getLine(a.result, f('5')).basis).toContainEqual(rate('eiRepaymentRate'));
});

test('row 5 recomputes the OAS recovery, including when both passes owe it', () => {
  // 5000-D1 p2. OAS 6000 plus 89454. 15% × (95454 − 93454) = 300.
  // After supports 94454 − 150 = 94304. Row 5 stays 95454 − 300 = 95154.
  const a = sameReturn({ birthYear: 1950, otherEmploymentIncome: tips('89454.00'),
    t4aOas: { box18: '6000.00', box20: null, box21: null, box22: null } }, 9515400, 9430400);
  expect(a.row('7')).toBe(570000);
  expect(a.amount('23500')).toBe(15000);
  expect(a.amount('42200')).toBe(15000);
  expect(getLine(a.result, f('5')).basis).toContainEqual(rate('oasRepaymentRate'));
});

test('federal supplements: only the income after the claim is checked on the line 25000 worksheet', () => {
  // OAS 6000 + supplements 1000 + 87000 = 94000. Row 5 is 94000 − 15% × (94000 − 93454) = 93918.10.
  // A 1000 claim leaves 23400 at 93000, so nothing is repaid and 25000 is 1000. Taxable 92000.
  const changes = { birthYear: 1950, otherEmploymentIncome: tips('87000.00'),
    t4aOas: { box18: '6000.00', box20: null, box21: '1000.00', box22: null } };
  const a = estimate(school, changes);
  expect([a.row('5'), a.row('6'), a.row('7'), a.row('12')]).toEqual([9391810, 8700000, 691810, 100000]);
  expect(['23400', '23500', '23600', '25000', '26000'].map(a.amount)).toEqual([9300000, 0, 9300000, 100000, 9200000]);
  expect(a.result.lines.filter(l => l.ref.line === '25000' && l.ref.form === 'T1')).toHaveLength(1);
  // 23400 at exactly 93454.00 is allowed. One cent more still stops the return.
  expect(estimate({ ...school, paid: '546.00' }, changes).amount('23400')).toBe(9345400);
  expect(run({ ...school, paid: '545.99' }, changes)).toMatchObject({ status: 'unsupported',
    reasons: [{ code: 'SUPPLEMENT_DEDUCTION' }] });
});

test('T778 compares incomes again without 21500 and uses the real deduction on the final pass', () => {
  // Without supports 51000 > 50500, so one week limits child care to 5000 × 2.5% = 125.
  // With supports 50000 < 50500. Costs of 2500 are covered and leave net 47500.
  const changes = { otherEmploymentIncome: tips('50000.00'), otherInterest: interest('1000.00'),
    dependentChildren: [{ netIncome: z, claim: 'none' }],
    childCare: { childrenBorn2019OrLater: 0, childrenBorn2009To2018: 1, expenses: '2500.00', meetsConditions: true,
      otherPerson: { netIncome: '50500.00', claimed: z, situation: { weeks: 1, partTimeMonths: 0 } } } };
  const a = sameReturn(changes, 5087500, 4750000);
  expect(a.amount('21400')).toBe(250000);
  expect(a.amount('23300')).toBe(350000);
  expect(a.row('7')).toBe(87500);
  expect(getLine(a.result, f('5')).basis).toContainEqual(src('childCare.otherPerson.situation.weeks'));
});

const business = (kind: string, sales: string, supplies: string) => ({
  kind, sales, otherIncome: z, goodsSold: null, homeOffice: null, meetsConditions: true,
  expenses: { advertising: z, meals: z, badDebts: z, insurance: z, interestAndBankCharges: z, taxesLicencesMemberships: z,
    office: z, supplies, professionalFees: z, management: z, rent: z, repairs: z, salaries: z, propertyTaxes: z,
    travel: z, utilities: z, fuel: z, delivery: z, other: z },
});

test.each(['business', 'professional', 'commission'])('row 4 uses positive %s profit and ignores losses', kind => {
  // 900 − 300 plus 300 tips. Loss of 500 reduces 15000 but never 4. Negative row 7 floors to zero.
  const a = estimate(school, { otherEmploymentIncome: tips('300.00'), selfEmployment: business(kind, '900.00', '300.00') });
  expect(a.row('4')).toBe(90000);
  expect(a.amount('21500')).toBe(90000);
  const b = estimate(school, { selfEmployment: business(kind, z, '500.00') });
  expect(b.row('4')).toBe(1000000);
  expect(b.row('5')).toBe(950000);
  expect(b.row('7')).toBe(0);
  expect(b.row('10')).toBe(0);
});

test('employment and taxable awards count once. Other slip amounts stay out', () => {
  // 100 T4 + 300 tips + 30 occasional + (800 − 500) taxable award. No CPP disability,
  // apprenticeship grant, RESP, interest, EI or automatic addition of T4E boxes 17 and 33.
  const a = estimate(school, { t4Slips: [t4('100.00')], otherEmploymentIncome: { ...tips('300.00'), occasionalEarnings: '30.00' },
    t4aSlips: [{ box105: '800.00', box042: '700.00', box130: '90.00', hasOtherBoxes: false }],
    t4eSlips: [{ box7: '0%', box14: '400.00', box17: '30.00', box33: '50.00', hasStoppingBoxes: false }],
    otherInterest: interest('500.00') });
  expect(a.ledger[3]).toEqual(money(f('4'), four, 73000, '$100.00 + $330.00 + $300.00' + detail,
    prior(t('10100')), prior(t('10400')), prior(t('13010')), field('otherEarnedIncome')));
  expect(a.amount('21500')).toBe(100000);
  expect(a.amount('45200')).toBe(0);
  const t4aP = { box14: null, box15: '600.00', box16: '900.00', box18: null, box19: null, box20: '1500.00', box22: null };
  // T929 E (24) p. 2, checked 2026-12-26. “Your earned income is the total of the following amounts:”
  // https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t929/t929-24e.pdf#page=2
  // The list includes employment income and omits CPP disability and survivor pensions.
  // Row 4 = $100 T4 + $10,000 tips. Zero in box 26 leaves CPP at zero for every month count.
  expect(estimate(school, { t4aP, t4Slips: [t4('100.00')] }).row('4')).toBe(1010000);
  blocked(school, { t4aP, t4Slips: [{ ...t4('5000.00'), box26: '5000.00', box16: '89.25' }] }, 'CPP_QPP_DISABILITY');
  expect(estimate(school, { t4aP, otherEmploymentIncome: null }).row('4')).toBe(0);
  // At the basic exemption there is no taxable award.
  expect(estimate(claim, { otherEmploymentIncome: null, t4aSlips: [{ box105: '500.00', hasOtherBoxes: false }] }).row('4')).toBe(0);
});

test('line 12 honours the net cost and income limit down to the cent', () => {
  // 1000 pay, with net costs just below, equal to, or above earnings.
  for (const [reimbursed, amount, limited] of [['0.02', 99999, false], ['0.01', 100000, false], [z, 100000, true]] as const) {
    const a = estimate({ ...claim, paid: '1000.01', reimbursed }, { otherEmploymentIncome: tips('1000.00') });
    expect(a.amount('21500')).toBe(amount);
    expect(!!a.note('DISABILITY_SUPPORTS_LIMIT')).toBe(limited);
  }
  const noPay = { otherEmploymentIncome: null };
  const a = estimate(claim, noPay);
  expect(a.ledger[3]).toEqual(money(f('4'), four, 0, '$0.00' + detail, field('otherEarnedIncome')));
  expect(a.amount('21500')).toBe(0);
  expect(getLine(a.result, t('45200'))).toEqual(money(t('45200'), d1, 0,
    'Line 21500 is zero, so no supplement', ...age, prior(t('21500'))));
  const both = estimate(claim, { ...noPay, otherInterest: interest('1000.00'), medicalExpenses: medical('30.00') });
  expect(getLine(both.result, t('45200'))).toEqual(money(t('45200'), d1, 0,
    'Lines 21500 and 33200 are zero, so no supplement', ...age, prior(t('21500')), prior(t('33200'))));
});

test('minor and older claimants can deduct supports. The age restriction is on 45200 and the existing disability credit', () => {
  const minor = estimate(claim, { birthYear: 2008 });
  expect(minor.amount('21500')).toBe(100000);
  expect(getLine(minor.result, t('45200'))).toEqual(money(t('45200'), d1, 0,
    'You were under 18 at the end of 2025, so no supplement', ...age));
  expect(minor.note('DISABILITY_SUPPORTS_CARE')).toBe('If you deducted attendant care, tell anyone claiming your unused disability amount how much of line 21500 was for care after limits. It can reduce the supplement for children.');
  const disabilityAmount = { meetsConditions: true };
  blocked(claim, { birthYear: 2008, disabilityAmount }, 'DISABILITY_UNDER_18');
  for (const birthYear of [2007, 1955, 1954]) {
    const a = estimate(claim, { birthYear, disabilityAmount });
    expect(a.note('DISABILITY_SUPPORTS_CARE')).toBeUndefined();
    expect(a.amount('21500')).toBe(100000);
    expect(a.amount('31600')).toBe(1013800);
    expect(moneyAt(a.result, { form: 'SK428', line: '58440' })).toBe(1398600);
    expect(a.amount('45200')).toBe(25000);
  }
  blocked(claim, { medicalExpenses: { ...medical('100.00'), attendantOrFacilityCare: true } }, 'MEDICAL_ATTENDANT_OR_FACILITY_CARE');
});

test('no claim, zero costs and full reimbursement give the identical return, including all notes', () => {
  const empty = estimate(null);
  expect(empty.ledger).toEqual([]);
  for (const paid of [z, '1000.00']) {
    const zero = { ...school, paid, reimbursed: paid, meetsConditions: false };
    expect(run(zero)).toEqual(run(null));
    expect(run({ ...zero, otherEarnedIncome: true })).toEqual(run(null));
  }
});

test('unconfirmed costs and unsupported employment income still prevent an estimate', () => {
  expect(run({ ...claim, meetsConditions: false })).toEqual({ status: 'unsupported', reasons: [{
    code: 'DISABILITY_SUPPORTS_CONDITIONS', field: 'disabilitySupports.meetsConditions', cra: 'Form T929, page 2',
    message: 'Check the eligible expenses, reimbursements and receipts for your disability supports. Confirm the conditions or choose no claim. If one cost does not meet the rules, take it out and answer for the rest.',
  }] });
  blocked(claim, { questions: { ...questions, otherLine10400Income: true } }, 'OTHER_LINE_10400_INCOME');
});

function invalid(entry: unknown, field: string, changes?: Fields) {
  const answer = run(entry, changes);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  expect(JSON.stringify(answer)).not.toMatch(/PrivateMarker|90071992547409|1000\.01/);
}

test('missing, wrong and unknown entries never echo personal text', () => {
  for (const bad of [undefined, 'PrivateMarker', [], { ...claim, PrivateMarker: 'PrivateMarker' }]) invalid(bad, 'disabilitySupports');
  for (const key of Object.keys(claim)) {
    const missing: Fields = { ...claim };
    delete missing[key];
    invalid(missing, 'disabilitySupports.' + key);
    for (const value of [null, 'PrivateMarker']) invalid({ ...claim, [key]: value }, 'disabilitySupports.' + key);
  }
  for (const schoolWeeks of [-1, 0.5, 54, NaN, Infinity, '1']) invalid({ ...claim, schoolWeeks }, 'disabilitySupports.schoolWeeks');
  for (const key of ['paid', 'reimbursed']) {
    for (const value of ['-0.01', '0.001', '90071992547409.92', 5, '']) invalid({ ...claim, [key]: value }, 'disabilitySupports.' + key);
  }
  invalid({ ...claim, reimbursed: '1000.01' }, 'disabilitySupports.reimbursed');
});

test('large costs are capped. Oversized row 4 and deduction totals give field errors', () => {
  expect(estimate({ ...claim, paid: max }).amount('21500')).toBe(1000000);
  const rentalIncome = { grossRents: z, otherIncome: z, personalPortion: z, meetsConditions: true, expenses: {
    advertising: '100.00', insurance: z, interestAndBankCharges: z, office: z, professionalFees: z, management: z,
    repairs: z, salaries: z, propertyTaxes: z, travel: z, utilities: z, other: z,
  } };
  // The $100 rental loss hides a cent of excess pay plus taxable awards on 15000.
  invalid(claim, 't4aSlips', { otherEmploymentIncome: tips(max), rentalIncome, t4aSlips: [{ box105: '500.01', hasOtherBoxes: false }] });
  invalid(claim, 'input', { investmentExpenses: { carryingCharges: z, interestExpenses: z, otherExpenses: max, meetsConditions: true } });
  // 21500 exceeds the basic personal credit total. The medical expenses alone
  // fit under the safe limit for 33200 but their sum with 21500 no longer does.
  invalid({ ...claim, paid: '50000.00' }, 'disabilitySupports.paid',
    { otherEmploymentIncome: tips('50000.00'), medicalExpenses: medical('90071992517409.91') });
});

test('supplement guards use both claims, family income and rounding to the cent', () => {
  const couple = { maritalStatus: 'married', partner: { netIncome: '30000.00', claimPartnerAmount: false, meetsConditions: false } };
  // 9000 + 30000 = 39000. 5% of 5706 exceeds 250. With unknown adjustments
  // the partner share may fall to zero, leaving up to 250.
  expect(estimate(claim, couple).amount('45200')).toBe(0);
  const unknown = { ...couple, questions: { ...questions, partnerMedicalAdjustments: true } };
  blocked(claim, unknown, 'PARTNER_MEDICAL_ADJUSTMENTS');
  // A cent × 25% rounds down, two cents × 25% rounds up.
  expect(estimate({ ...claim, paid: '0.01' }, unknown).amount('45200')).toBe(0);
  blocked({ ...claim, paid: '0.02' }, unknown, 'PARTNER_MEDICAL_ADJUSTMENTS');
  expect(estimate({ ...claim, paid: '0.02' }).amount('45200')).toBe(1);
  // 6016 × 25% is the maximum. 63374 is excluded. Just below, the reduction
  // rounds to 1504 at 63373.90 and 1503.99 one cent before it.
  for (const [pay, expected] of [['69389.89', 1], ['69389.90', 0], ['69390.00', 0]] as const) {
    const a = estimate({ ...claim, paid: '6016.00' }, { otherEmploymentIncome: tips(pay) });
    expect(a.amount('45200')).toBe(expected);
    expect(a.result.lines.map(l => l.ref).some(r => r.part === w('9').part)).toBe(pay !== '69390.00');
  }
});

const program = {
  code: 'DISABILITY_SUPPORTS_INCOME', field: 'disabilitySupports.otherEarnedIncome', cra: 'Form T929, line 4',
};
const programNote = { ...program,
  message: 'Line 4 of your own Form T929 also needs any program support, earnings supplements or COVID-19 payments that count as earned income. Add them to line 4 and rework the lines that use it. Line 12 and your deduction stay the same, because your costs are already within the limit.',
};
const programStop = { ...program,
  message: 'BrightTax cannot tell how much of your program support, earnings supplements or COVID-19 payments counts as earned income. That income could raise the limit on your disability supports claim. You can leave out this claim to see an estimate without it.',
};
const training = {
  otherEmploymentIncome: null, t4Slips: [t4('40000.00')], medicalExpenses: medical(),
  t4eSlips: [{ box7: '0%', box14: '2000.00', box17: '2000.00', hasStoppingBoxes: false }],
};

test.each([
  [0, '40099.99', '40100.00', '40100.01', 4000000],
  [2, '40849.99', '40850.00', '40850.01', 4075000],
] as const)('uncertain program income with %i weeks compares net cost with row 11 to the cent', (schoolWeeks, below, equal, above, limit) => {
  // T929: $40,000 in pay, with $2,000 of training support already in 23600.
  // Two weeks add min(2000, 2 × 375, 15000) = 750. Subtract $100 in row 3.
  const entry = { ...claim, reimbursed: '100.00', schoolWeeks, otherEarnedIncome: true };
  for (const [paid, cost] of [[below, limit - 1], [equal, limit]] as const) {
    const a = estimate({ ...entry, paid }, training);
    expect(a.row('3')).toBe(cost);
    expect(a.row('4')).toBe(4000000);
    expect(a.row('11')).toBe(limit);
    expect(a.row('12')).toBe(cost);
    expect(a.amount('21500')).toBe(cost);
    expect(a.note('DISABILITY_SUPPORTS_LIMIT')).toBeUndefined();
    const known = estimate({ ...entry, paid, otherEarnedIncome: false }, training);
    expect(a.result).toEqual(known.result);
    expect(a.outcome).toEqual(known.outcome);
    expect(a.checklist.filter(n => n.code === program.code)).toEqual([programNote]);
    expect(known.note(program.code)).toBeUndefined();
  }
  expect(run({ ...entry, paid: above }, training)).toEqual({ status: 'unsupported', reasons: [programStop] });
  expect(estimate({ ...entry, paid: above, otherEarnedIncome: false }, training).amount('21500')).toBe(limit);
  // The same answer with a fully reimbursed bill produces neither a refusal nor a note.
  expect(run({ ...entry, paid: '100.00' }, training)).toEqual(run(null, training));
});

test('a worker with a $900 device and training support gets the full deduction and a reminder', () => {
  const a = estimate({ ...claim, paid: '900.00', otherEarnedIncome: true }, training);
  expect(a.amount('21500')).toBe(90000);
  expect(a.checklist).toContainEqual(programNote);
  expect(a.amount('23600')).toBe(4110000); // 40000 + 2000 − 900
});

test('taxable FHSA income reaches row 5 but neither 12905 nor 12906 is earned income on row 4', () => {
  // T4FHSA boxes 22 and 28 add 200 + 100 to net income. One week allows
  // the smaller of 375 and that 300 excess. Employment alone contributes 10000.
  const fhsa = { openedFirstIn2025: false, contributions2025: z, amountToDeduct: null, statement: null,
    withdrawals: { slips: [{ box22: '200.00', box28: '100.00' }] } };
  const a = estimate({ ...school, paid: '11000.00' }, { fhsa });
  expect(a.amount('12905')).toBe(20000);
  expect(a.amount('12906')).toBe(10000);
  expect(a.row('4')).toBe(1000000);
  expect(a.row('5')).toBe(1030000);
  expect(a.row('10')).toBe(30000);
  expect(a.amount('21500')).toBe(1030000);
  expect(a.amount('23600')).toBe(0);
});

test('one $5,000 bill split between 21500 and 33099 can be confirmed on both claims', () => {
  // $10,000 pay less $3,000 leaves $7,000. $2,000 less 3% × $7,000 = $1,790.
  // The supplement is 25% × (3000 + 1790) = 1197.50.
  const entry = { ...claim, paid: '3000.00' };
  const medicalExpenses = medical('2000.00');
  const a = estimate(entry, { medicalExpenses });
  expect(a.amount('21500')).toBe(300000);
  expect(a.amount('33099')).toBe(200000);
  expect(a.amount('33200')).toBe(179000);
  expect(a.amount('45200')).toBe(119750);
  blocked(entry, { medicalExpenses: { ...medicalExpenses, meetsConditions: false } }, 'MEDICAL_CONDITIONS_NOT_MET');
});
