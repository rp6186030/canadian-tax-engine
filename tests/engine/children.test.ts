// Invented amounts in cents. Schedule 5, SK428, SK(S2), T1 and T691 E (25).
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
const interest = (noSlip = '50000.00') => ({ noSlip, onTaxRefund: '0.00', creditedNotReceived: '0.00' });
const child = (claim = 'eligibleDependant', netIncome = '0.00') => ({ claim, netIncome });
const none = child('none');
const counted = child('childAmount');
const eligible = { dependentChildren: [child()], eligibleDependantConditions: true };
const couple = (netIncome = '60000.00') => ({
  maritalStatus: 'commonLaw', partner: { netIncome, claimPartnerAmount: false, meetsConditions: false },
});
type Fields = Record<string, unknown>;
const run = (changes: Fields = {}) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, otherInterest: interest(), ...changes,
}, files);
function estimate(changes: Fields = {}) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
function blocked(changes: Fields, code: string) {
  expect(run(changes)).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });
}
function invalid(changes: Fields, field: string) {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  expect(JSON.stringify(answer)).not.toContain('PrivateMarker');
}
const t = (line: string) => ({ form: 'T1' as const, line });
const p = (line: string) => ({ form: 'SK428' as const, line });
const s = (line: string) => ({ form: 'Schedule 5' as const, part: 'Line 30400', line });
const tr = (line: string) => ({ form: 'Schedule SK(S2)' as const, line });
const source = (name: string) => ({ kind: 'input', name });
const prior = (ref: object) => ({ kind: 'line', ref });
const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'saskatchewan', id });
const money = (ref: object, label: string, amount: number, working: string, ...basis: object[]) =>
  ({ ref, label, value: { kind: 'money', amount }, working, basis });

test('each printed row, including 51106 and the child count, uses the selected children only', () => {
  const { result, outcome } = estimate({ eligibleDependantConditions: true,
    dependentChildren: [child('childAmount', '30000.00'), child('eligibleDependant', '1949.01'), none, counted] });
  const restrictions = [source('questions.childSupportPayable'), source('questions.sharedCustodyDisagreement')];
  const choice = [source('dependentChildren[1].claim'), source('eligibleDependantConditions'), source('maritalStatus'), ...restrictions];
  const income = source('dependentChildren[1].netIncome');
  // 16129 - 1949.01 = 14179.99. 21440 - 1949.01 = 19490.99. Two more children × 7704.
  expect(result.lines.filter(({ ref }) => ref.form === 'Schedule 5' || ref.line === '30400' ||
    ref.form === 'SK428' && ['14', '15', '58160', '58209', '58210'].includes(ref.line))).toEqual([
    money(s('1'), 'Basic personal amount from line 30000 of your return', 1612900, 'T1 line 30000', prior(t('30000'))),
    money(s('3'), 'Line 1 plus line 2', 1612900, 'Line 1. No Canada caregiver amount on line 2', prior(s('1')), source('questions.childInfirmity')),
    money(s('51106'), "Dependant's net income from line 23600 of their return", 194901, 'Child’s net income for all of 2025', income),
    money(s('5'), 'Line 3 minus line 4 (if negative, enter "0") Enter this amount on line 30400 of your return.',
      1417999, '$16,129.00 minus $1,949.01, not below zero', prior(s('3')), prior(s('51106'))),
    money(t('30400'), 'Amount for an eligible dependant (complete Schedule 5)', 1417999, 'Schedule 5, line 5', prior(s('5')), ...choice),
    money(p('14'), 'Base amount', 2144000, 'Printed base amount', rate('eligibleDependantBase')),
    money(p('15'), "Your eligible dependant's net income from line 23600 of their return", 194901, 'Child’s net income for all of 2025', income),
    money(p('58160'), 'Amount for an eligible dependant', 1949099, '$21,440.00 minus $1,949.01, not below zero and at most $19,491.00',
      prior(p('14')), prior(p('15')), rate('eligibleDependantMaximum'), ...choice),
    { ref: p('58209'), label: 'Number of children', value: { kind: 'count', count: 2 }, working: 'Count only children claimed on line 58210',
      basis: [source('dependentChildren[0].claim'), source('dependentChildren[3].claim'), source('questions.childAmountExceptions'), ...restrictions] },
    money(p('58210'), 'Amount for dependent children born in 2007 or later (complete the chart on the last page)',
      1540800, '2 times $7,704.00', prior(p('58209')), rate('dependentChildAmount')),
  ]);
  // T1 rows 84 to 113 = 30308.99 × 14.5% = 4394.80. SK row 20 = 54389.99 × 10.5% = 5710.95, more than 5250.
  expect(moneyAt(result, t('15000'))).toBe(5000000);
  for (const row of ['84', '85', '98', '101', '106', '33500']) expect(moneyAt(result, t(row))).toBe(3030899);
  for (const row of ['33800', '35000']) expect(moneyAt(result, t(row))).toBe(439480);
  for (const row of ['20', '21', '32', '35', '38', '42', '58800']) expect(moneyAt(result, p(row))).toBe(5438999);
  for (const row of ['58840', '61500', '63', '66']) expect(moneyAt(result, p(row))).toBe(571095);
  for (const row of ['67', '69', '71', '74', '78', '80', '82']) expect(moneyAt(result, p(row))).toBe(0);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 285520 }); // 7250 - 4394.80
});

// Schedule 5 row 5 floors 16129 - income. SK row 16 floors 21440 - income and caps it at 19491.
test.each([
  ['0.00', 1612900, 1949100], ['1948.99', 1418001, 1949100], ['1949.00', 1418000, 1949100],
  ['1949.01', 1417999, 1949099], ['16128.99', 1, 531101], ['16129.00', 0, 531100],
  ['16129.01', 0, 531099], ['21439.99', 0, 1], ['21440.00', 0, 0], ['21440.01', 0, 0],
  ['90071992547409.91', 0, 0],
] as const)('child income %s affects each credit separately', (income, fed, province) => {
  const { result } = estimate({ ...eligible, dependentChildren: [child('eligibleDependant', income)] });
  expect(moneyAt(result, t('30400'))).toBe(fed);
  expect(moneyAt(result, p('58160'))).toBe(province);
  expect(result.lines.some(({ ref }) => ['58209', '58210', '51100'].includes(ref.line))).toBe(false);
});

// 5000-D1: halfway through the 75532 span the reduction is 1591 / 2 = 795.50. At the top only 14538 remains.
test.each([['177882.00', 1612900], ['215648.00', 1533350], ['253414.00', 1453800]] as const)(
  'reduced line 30000 at %s flows to Schedule 5', (income, basic) => {
    const { result } = estimate({ ...eligible, otherInterest: interest(income), dependentChildren: [child('eligibleDependant', '1.00')] });
    expect(moneyAt(result, s('1'))).toBe(basic);
    expect(moneyAt(result, t('30400'))).toBe(basic - 100);
    expect(moneyAt(result, p('58160'))).toBe(1949100);
  });

// On 50000 the taxes before credits are 7250 and 5250. For an eligible dependant, federal tax after credits
// is 2572.59. SK tax is 5250 less 10.5% of (38982 + 7704 per additional child), floored at zero.
test.each([
  [[child()], 372948], [[child(), counted], 292056], [[child(), counted, counted], 257259],
  // No eligible dependant: 4911.29 federal plus 5250 less 10.5% of (19491 + count × 7704).
  [[counted], 730581], [[counted, counted], 649689], [[counted, counted, counted], 568797],
] as const)('single parent choices %j reach both Step 6 outcomes', (dependentChildren, amount) => {
  const entries = { dependentChildren, eligibleDependantConditions: dependentChildren[0].claim === 'eligibleDependant' };
  expect(estimate(entries).outcome).toEqual({ kind: 'balanceOwing', amount });
  expect(estimate({ ...entries, taxInstalments: '8000.00' }).outcome).toEqual({ kind: 'refund', amount: 800000 - amount });
});

test('the lower-income partner can claim a December birth and a child who turned 18 in 2025', () => {
  // No birth dates are collected. Both are under 18 at some point, so 2 × 7704, even with an older child’s income.
  const { result, outcome } = estimate({ ...couple(), dependentChildren: [counted, child('childAmount', '18000.00')] });
  expect(moneyAt(result, p('58210'))).toBe(1540800);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 649689 });
  expect(result.lines.some(({ ref }) => ['30400', '58160'].includes(ref.line))).toBe(false);
  // Equal incomes do not preclude one partner claiming. A partner claim for the spouse is independent.
  expect(estimate({ ...couple('50000.00'), dependentChildren: [counted] }).outcome).toEqual({ kind: 'balanceOwing', amount: 730581 });
  const both = estimate({ ...couple(), partner: { netIncome: '60000.00', claimPartnerAmount: true, meetsConditions: false },
    dependentChildren: [counted] });
  expect(moneyAt(both.result, p('58210'))).toBe(770400);
});

const zero = { ageAmount: '0.00', pensionIncomeAmount: '0.00', disabilityAmount: '0.00', tuitionUsed: '0.00' };
const transfer = (dependentChildren = '7704.00', taxableIncome = '21000.00') => ({
  taxableIncome, federal: { ...zero, tuitionTransferred: '0.00', basicPersonalAmount: '16129.00', line96: '0.00' },
  saskatchewan: { ...zero, dependentChildren, seniorSupplementary: '0.00', basicPersonalAmount: '19491.00', line31: '0.00' },
});
const higher = { ...couple('21000.00'), maritalStatus: 'married', dependentChildren: [none], partnerTransfers: transfer() };

test('higher-income partner uses SK(S2) row 1 only, less the amount used on the other return', () => {
  // 21000 - 19491 = 1509 used. 7704 - 1509 = 6195 transferred. 25686 × 10.5% = 2697.03.
  const { result, outcome } = estimate(higher);
  expect(result.lines.filter(({ ref }) => ref.form === 'Schedule SK(S2)' && ['59010', '6', '13'].includes(ref.line))).toEqual([
    money(tr('59010'), 'Amount for dependent children born in 2007 or later:', 770400, 'Partner’s SK428 line 58210',
      source('partnerTransfers.saskatchewan.dependentChildren')),
    money(tr('6'), 'Add lines 1 to 5.', 770400, '$7,704.00 + $0.00 + $0.00 + $0.00 + $0.00. Any other line in this total is blank',
      ...['59010', '59020', '59030', '59050', '59070'].map(row => prior(tr(row)))),
    money(tr('13'), 'Provincial amounts transferred from your spouse or common-law partner', 619500,
      '$7,704.00 minus $1,509.00, not below zero', prior(tr('6')), prior(tr('59120'))),
  ]);
  expect(moneyAt(result, p('58640'))).toBe(619500);
  expect(moneyAt(result, t('32600'))).toBe(0);
  expect(moneyAt(result, p('61500'))).toBe(269703);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 746426 }); // 4911.29 + 5250 - 2697.03
  expect(estimate({ ...higher, taxInstalments: '8000.00' }).outcome).toEqual({ kind: 'refund', amount: 53574 });
});

// Subtract only taxable income above 19491, until the whole 7704 is used at 27195.
test.each([['19490.99', 770400], ['19491.00', 770400], ['19491.01', 770399],
  ['27194.99', 1], ['27195.00', 0], ['27195.01', 0]] as const)('partner income %s', (income, amount) => {
  const { result } = estimate({ ...higher, ...couple(income), partnerTransfers: transfer('7704.00', income) });
  expect(moneyAt(result, p('58640'))).toBe(amount);
});

test('T691 Part 5 row 11 changes from zero to one cent with an eligible dependant', () => {
  // Half the gain is taxable. T1 tax = 20081.25 + 26% above 114750 = 32493.41 in all cases.
  // 32258 × 14.5% = 4677.41. T691 row 98 takes half, 2338.71. Regular tax is 27816.
  // Row 97 is 20.5% of the full gain less 177882. Row 103 subtracts 2338.71.
  const gain = (box18: string) => ({ ...eligible, otherInterest: null, t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
  for (const [amount, minimum] of [['324978.12', 2781599], ['324978.17', 2781600]] as const) {
    const draft = createDraft(2025);
    draft.lines.push(...estimate(gain(amount)).result.lines);
    const check = checkMinimumTax(draft, files.federal, false);
    expect(check.part1).toMatchObject({ 98: 233871, 103: minimum });
    expect(check.part2).toMatchObject({ 1: 3249341, 2: 467741 });
    expect(check.part3[15]).toBe(2781600);
    expect(check.part5[11]).toBe(0);
  }
  blocked(gain('324978.18'), 'MINIMUM_TAX_OWED'); // 30154.72 - 2338.71 = 27816.01
  expect(estimate({ ...gain('324978.18'), dependentChildren: [counted] }).status).toBe('estimate');
});

test('no choice leaves the credits blank, including a false answer without a claim', () => {
  const empty = estimate();
  expect(estimate({ dependentChildren: [], eligibleDependantConditions: true })).toEqual(empty);
  expect(estimate({ dependentChildren: [none] }).result).toEqual(empty.result);
  expect(estimate({ dependentChildren: [none] }).outcome).toEqual({ kind: 'balanceOwing', amount: 811473 });
  // The higher of the two bases is 21440. Below that, a provincial cent still needs confirmation.
  const no = (income: string) => ({ dependentChildren: [child('eligibleDependant', income)], eligibleDependantConditions: false });
  blocked(no('21439.99'), 'ELIGIBLE_DEPENDANT_CONDITIONS');
  expect(estimate(no('21440.00')).outcome).toEqual(empty.outcome);
  expect(estimate(no('21440.01')).outcome).toEqual(empty.outcome);
  blocked(no('0.00'), 'ELIGIBLE_DEPENDANT_CONDITIONS'); // zero income gives both maximum credits
});

test('invalid entries identify the field without echoing a value or personal key', () => {
  for (const value of [null, undefined, {}, 'PrivateMarker', 0]) {
    invalid({ dependentChildren: value }, 'dependentChildren');
    invalid({ eligibleDependantConditions: value }, 'eligibleDependantConditions');
  }
  for (const value of [null, undefined, '', false, 'PrivateMarker', '-0.01', '0.001', '90071992547409.92']) {
    invalid({ dependentChildren: [none, { claim: value, netIncome: '0.00' }] }, 'dependentChildren[1].claim');
    invalid({ dependentChildren: [none, { claim: 'none', netIncome: value }] }, 'dependentChildren[1].netIncome');
  }
  for (const value of [null, undefined, [], 'PrivateMarker', { ...none, PrivateMarker: 'PrivateMarker' },
    { ...none, birthYear: 2007 }, { ...none, sin: 'PrivateMarker' }, { ...none, name: 'PrivateMarker' }]) {
    invalid({ dependentChildren: [value] }, 'dependentChildren[0]');
  }
  invalid({ dependentChildren: new Array(4) }, 'dependentChildren[0]');
  invalid({ dependentChildren: [Object.assign(Object.create(none) as object, { claim: 'none' })] }, 'dependentChildren[0].netIncome');
  invalid({ dependentChildren: [child(), none, child()] }, 'dependentChildren[2].claim');
  const value = run({ ...eligible, dependentChildren: [child('none', '12345.67'), child('eligibleDependant', '21234.56')],
    questions: { ...questions, childSupportPayable: true } });
  expect(value.status).toBe('unsupported');
  expect(JSON.stringify(value)).not.toMatch(/12345\.67|21234\.56/);
});

test('child scope stops are specific and give no numbers', () => {
  for (const [id, code] of [
    ['childInfirmity', 'CHILD_INFIRMITY'], ['childSupportPayable', 'CHILD_SUPPORT_PAYABLE'],
    ['sharedCustodyDisagreement', 'SHARED_CUSTODY_DISAGREEMENT'], ['childAmountExceptions', 'CHILD_AMOUNT_EXCEPTIONS'],
    ['tuitionTransferredToYou', 'TUITION_TRANSFER'], ['disabilityAmount', 'DISABILITY_AMOUNT'],
    ['medicalExpensesForOthers', 'MEDICAL_EXPENSES_FOR_OTHERS'],
  ] as const) {
    const answers = { ...questions, [id]: true };
    blocked({ dependentChildren: [counted], questions: answers }, code);
    if (id !== 'childAmountExceptions') blocked({ ...eligible, questions: answers }, code);
    invalid({ questions: { ...questions, [id]: 'PrivateMarker' } }, 'questions.' + id);
  }
  blocked({ ...higher, questions: { ...questions, childAmountExceptions: true } }, 'CHILD_AMOUNT_EXCEPTIONS');
  blocked({ ...eligible, hasDependants: true }, 'DEPENDANTS');
  for (const maritalStatus of ['commonLaw', 'married']) {
    blocked({ ...eligible, ...couple(), maritalStatus }, 'ELIGIBLE_DEPENDANT_PARTNER');
  }
  for (const maritalStatus of ['divorced', 'widowed', 'separated']) {
    expect(estimate({ ...eligible, maritalStatus }).outcome).toEqual({ kind: 'balanceOwing', amount: 372948 });
  }
});

test('children exclude either CWB claim, including for a young parent, but RC210 alone is harmless', () => {
  const payments = { claimBasic: false, claimDisabilitySupplement: false, meetsConditions: false, advancedBasic: '100.00' };
  for (const withPartner of [{}, couple()]) {
    const base = { dependentChildren: [none], birthYear: 2007, ...withPartner };
    for (const key of ['claimBasic', 'claimDisabilitySupplement']) {
      blocked({ ...base, canadaWorkersBenefit: { ...payments, [key]: true, meetsConditions: true } }, 'CWB_CHILDREN');
    }
  }
  // Schedule 6 row 43 is zero with no claim. Row 49 cannot exceed it.
  const { result } = estimate({ ...eligible, canadaWorkersBenefit: payments });
  expect(moneyAt(result, t('41500'))).toBe(0);
  // Neither Step 2 row 28 nor Step 3 row 42 is claimed. Only Step 4 applies.
  expect(result.lines.some(({ ref }) => ref.line === '45300')).toBe(false);
});

test('listed children get reminders without adding child care or active families amounts', () => {
  const { checklist, result } = estimate({ ...eligible, questions: { ...questions, childCare: true } });
  expect(result).toEqual(estimate(eligible).result);
  expect(result.lines.some(({ ref }) => ['21400', '59800'].includes(ref.line))).toBe(false);
  expect(checklist.filter(item => item.field === 'dependentChildren').map(item => item.message)).toEqual([
    'Child care expenses are left out. Check Form T778 and line 21400. A deduction could lower your tax.',
    'The Saskatchewan active families benefit is left out. Check your activity receipts and Form SK479, line 59800.',
    'File on time for the Canada child benefit, even with no income. Your spouse or common-law partner must file too if you have one.',
    'Check for missed child amounts. If you had no partner at year-end, compare lines 30400 and 58160 with line 58210 for each qualifying child. A different choice may lower your tax. Complete the child chart on SK428 for line 58210.',
  ]);
  expect(checklist.find(item => item.code === 'CANADA_WORKERS_BENEFIT')?.message)
    .toBe('The Canada workers benefit is not included. If you worked and your income was low, check Schedule 6, because you may get more money back than shown.');
  expect(estimate().checklist.some(item => item.field === 'dependentChildren')).toBe(false);
  blocked({ questions: { ...questions, childCare: true } }, 'CHILD_CARE');
});

test('medical expenses of a child under 18 at year-end stay on 33099 and 58689', () => {
  const medicalExpenses = { expenses: '2000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false };
  const { result } = estimate({ ...eligible, medicalExpenses });
  // 3% of the parent’s 50000 = 1500, below both caps. 2000 - 1500 = 500 on each form.
  expect(moneyAt(result, t('33099'))).toBe(200000);
  expect(moneyAt(result, p('58689'))).toBe(200000);
  expect(moneyAt(result, t('33200'))).toBe(50000);
  expect(moneyAt(result, p('58769'))).toBe(50000);
});

test('SK(S2) needs whole claims and cannot count the same children twice', () => {
  const field = 'partnerTransfers.saskatchewan.dependentChildren';
  for (const amount of ['0.01', '7703.99', '7704.01', '15408.00', '90071992547409.91']) {
    invalid({ ...higher, partnerTransfers: transfer(amount) }, field);
  }
  invalid({ ...higher, dependentChildren: [counted, none] }, field);
  invalid({ ...higher, dependentChildren: [] }, field);
  const blank = transfer('0.00');
  const { dependentChildren, ...legacy } = blank.saskatchewan;
  expect(dependentChildren).toBe('0.00');
  const old = { ...blank, saskatchewan: legacy };
  invalid({ ...higher, partnerTransfers: old }, field);
  expect(estimate({ ...couple(), partnerTransfers: old })).toEqual(estimate({ ...couple(), partnerTransfers: blank }));
  // Two children × 7704, less 1509 of room used = 13899. The federal transfer is unchanged.
  const { result } = estimate({ ...higher, dependentChildren: [none, none], partnerTransfers: transfer('15408.00') });
  expect(moneyAt(result, p('58640'))).toBe(1389900);
  expect(moneyAt(result, t('32600'))).toBe(0);
  // The partner used all available room before tuition (SK(S11) row 4).
  invalid({ ...higher, partnerTransfers: { ...transfer(), saskatchewan: { ...transfer().saskatchewan, tuitionUsed: '0.01' } } },
    'partnerTransfers.saskatchewan.tuitionUsed');
});

test('excessive combined credits stop at the responsible field, even without a transfer', () => {
  // At 38982 of headroom SK row 42 fits exactly. One cent more interest overflows only that row.
  const limit = '90071992508427.91';
  expect(moneyAt(estimate({ ...eligible, studentLoanInterest: limit }).result, p('42'))).toBe(Number.MAX_SAFE_INTEGER);
  invalid({ ...eligible, studentLoanInterest: '90071992508427.92' }, 'studentLoanInterest');
  invalid({ ...eligible, studentLoanInterest: '90071992515151.92' }, 'studentLoanInterest');
  invalid({ ...higher, studentLoanInterest: '90071992527409.91' }, 'partnerTransfers');
  invalid({ ...eligible, medicalExpenses: { expenses: '90071992547409.91', meetsConditions: true, wageLossPlanIncome: false,
    attendantOrFacilityCare: false } }, 'medicalExpenses.expenses');
});
