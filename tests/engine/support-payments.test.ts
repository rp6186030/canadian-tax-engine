// Invented 2025 entries. Expectations in cents from the forms in docs/support-payments-2025.md.
import { expectMinimumTax } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseDollars } from '../../engine/money';
import { SUPPORT_QUESTIONS, supportConditionsQuestion } from '../../engine/input/sections/supportPayments';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'divorced',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions };
type Fields = Record<string, unknown>;
const z = '0.00';
const payment = (total: string, childSupport = z) => ({ total, childSupport });
const support = (paid: unknown = null, received: unknown = null, meetsConditions = true) => ({ paid, received, meetsConditions });
const interest = (box13: string) => ({ t5Slips: [{ box13, hasOtherBoxesOrCodes: false }] });
const tips = (tips: string) => ({ otherEmploymentIncome: { tips, occasionalEarnings: z, meetsConditions: true } });
const run = (supportPayments: unknown, changes: Fields = {}) => calculateReturn({ ...base, supportPayments, ...changes }, files);
function estimate(supportPayments: unknown, changes: Fields = {}) {
  const answer = run(supportPayments, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1') => moneyAt(answer.result, { form, line });
  return { ...answer, amount };
}
function invalid(value: unknown, field: string, changes: Fields = {}) {
  const answer = run(value, changes);
  expect(answer).toEqual({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
  expect(JSON.stringify(answer)).not.toContain('PrivateMarker');
}
function blocked(value: unknown, code: string, changes: Fields = {}) {
  const answer = run(value, changes);
  expect(answer).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });
  expect(JSON.stringify(answer)).not.toMatch(/987654321|987,654,321/);
}
const ref = (line: string) => ({ form: 'T1', line });
const input = (name: string) => ({ kind: 'input', name: 'supportPayments.' + name });
const from = (line: string) => ({ kind: 'line', ref: ref(line) });

test('both directions, every T1 row and its sources, through a balance and refund', () => {
  // CRA 12799 example: 12 x (1,000 child + 500 spousal) = 18,000 with 6,000 taxable.
  // Pay another person 2,000 spousal. Net 40,000 + 6,000 - 2,000 = 44,000.
  // T1: 44,000 x 14.5% - 16,129 x 14.5% = 4,041.29. SK428: 44,000 x 10.5% - 19,491 x 10.5% = 2,573.44.
  const value = support(payment('2000.00'), { ...payment('18000.00', '12000.00'), ownSupportDue: null });
  const { result, amount, outcome, checklist } = estimate(value, interest('40000.00'));
  const received = 'Support payments received (go to canada.ca/taxes-support-payments)';
  const paid = 'Support payments made (go to canada.ca/taxes-support-payments)';
  expect(result.lines.filter(row => ['12799', '12800', '21999', '22000'].includes(row.ref.line))).toEqual([
    { ref: ref('12799'), label: received + ' Total', value: { kind: 'money', amount: 1800000 },
      working: 'Child and spousal support received in 2025', basis: [input('received.total')] },
    { ref: ref('12800'), label: received + ' Taxable amount', value: { kind: 'money', amount: 600000 },
      working: '$18,000.00 minus $12,000.00 for child support, not below zero',
      basis: [from('12799'), input('received.childSupport'), input('meetsConditions')] },
    { ref: ref('21999'), label: paid + ' Total', value: { kind: 'money', amount: 200000 },
      working: 'Child and spousal support paid in 2025', basis: [input('paid.total')] },
    { ref: ref('22000'), label: paid + ' Allowable deduction', value: { kind: 'money', amount: 200000 },
      working: '$2,000.00 minus $0.00 for child support, not below zero',
      basis: [from('21999'), input('paid.childSupport'), input('meetsConditions')] },
  ]);
  expect(result.lines.some(row => row.ref.line === '13000')).toBe(false);
  expect(['21', '15000', '23300', '23400', '23600', '26000'].map(line => amount(line)))
    .toEqual([4600000, 4600000, 200000, 4400000, 4400000, 4400000]);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 661473 });
  expect(estimate(value, { ...interest('40000.00'), taxInstalments: '7000.00' }).outcome)
    .toEqual({ kind: 'refund', amount: 38527 });
  expect(checklist).toContainEqual({ code: 'SUPPORT_REGISTRATION', field: 'supportPayments', cra: null,
    message: 'If an order or agreement includes spousal support, register it with the CRA using a separate Form T1158 for each one. Do not register one for child support alone. Keep your payment records. Check for any deductions you left out, including eligible fees or repayments. They could lower your tax.' });
});

test('null, missing, empty and zero payments need no confirmation and leave the return unchanged', () => {
  const old: Fields = { ...base };
  delete old.supportPayments;
  const empty = calculateReturn(old, files);
  expect(empty.status).toBe('estimate');
  for (const value of [null, undefined, support(), support(null, null, false), support(payment(z), payment(z), false)]) {
    expect(run(value)).toEqual(empty);
  }
});

test.each([
  ['99.99', 9999, 0], ['100.00', 10000, 0], ['100.01', 10001, 1],
] as const)('child support due $100, total %s, on both sides', (total, gross, net) => {
  // The gross box is retained. Subtract 100 on each side and floor at zero.
  const side = payment(total, '100.00');
  const { amount } = estimate(support(side, { ...side, ownSupportDue: false }));
  expect(['12799', '12800', '21999', '22000'].map(line => amount(line))).toEqual([gross, net, gross, net]);
  expect(amount('23600')).toBe(0);
});

test('Folio 3.18 example 1 counts earlier support toward child support first', () => {
  // First year: 13,200 - 9,000 = 4,200 deductible. The legally overdue 3,000 was covered for tax.
  // Next year: 21,600 - 12,000 = 9,600. Do not add the same 3,000 again.
  expect(estimate(support(payment('13200.00', '9000.00'))).amount('22000')).toBe(420000);
  expect(estimate(support(payment('21600.00', '12000.00'))).amount('22000')).toBe(960000);
  // Instead, if only 8,000 covered 9,000, carry 1,000 into the next year’s 12,000.
  expect(estimate(support(payment('21600.00', '13000.00'))).amount('22000')).toBe(860000);
  // With 1,800 actually paid and 4,800 due, all 1,800 goes to child support.
  const { amount } = estimate(support(payment('1800.00', '4800.00')));
  expect(amount('21999')).toBe(180000);
  expect(amount('22000')).toBe(0);
});

test('only a recipient shortfall needs the extra answer, and conflicting guidance stops the estimate', () => {
  const short = payment('1800.00', '4800.00');
  for (const ownSupportDue of [true, false, null, undefined]) {
    for (const total of ['4800.00', '4800.01']) {
      expect(run(support(null, { ...short, total, ownSupportDue }))).toEqual(run(support(null, { ...short, total })));
    }
  }
  for (const ownSupportDue of [null, undefined, 'PrivateMarker', 1]) {
    invalid(support(null, { ...short, ownSupportDue }), 'supportPayments.received.ownSupportDue');
  }
  const childOnly = estimate(support(null, { ...short, ownSupportDue: false }));
  expect(childOnly.amount('12800')).toBe(0);
  expect(childOnly.result.lines.find(row => row.ref.line === '12800')?.basis).toEqual([
    from('12799'), input('received.childSupport'), input('meetsConditions'), input('received.ownSupportDue'),
  ]);
  expect(run(support(null, { ...short, ownSupportDue: true }))).toEqual({ status: 'unsupported', reasons: [{
    code: 'SUPPORT_RECEIVED_SHORTFALL', field: 'supportPayments.received.ownSupportDue',
    cra: 'T1 line 12800 and Income Tax Folio S1-F3-C3, paragraph 3.16',
    message: 'CRA guidance disagrees about how much support to report when child support was not fully paid and support was also due for you. Ask the CRA how much to report on line 12800.',
  }] });
});

test('reject malformed amounts, groups and answers without echoing the entry', () => {
  for (const raw of [[], 'PrivateMarker', { ...support(), PrivateMarker: true }]) invalid(raw, 'supportPayments');
  for (const side of ['paid', 'received']) {
    const field = 'supportPayments.' + side;
    for (const raw of [undefined, [], 'PrivateMarker', { ...payment(z), PrivateMarker: 1 }]) {
      invalid({ ...support(), [side]: raw }, field);
    }
    for (const key of ['childSupport', 'total']) {
      for (const raw of [undefined, null, 123, '', '-0.01', '1.005', '90071992547409.92', 'PrivateMarker']) {
        invalid({ ...support(), [side]: { ...payment(z), [key]: raw } }, field + '.' + key);
      }
    }
  }
  invalid(support({ ...payment(z), ownSupportDue: false }), 'supportPayments.paid');
  for (const raw of [undefined, null, 1, 'PrivateMarker']) {
    invalid({ ...support(payment('1.00')), meetsConditions: raw }, 'supportPayments.meetsConditions');
  }
});

test('unsupported payments and uncovered deductions give only reasons', () => {
  const entry = payment('987654321.00');
  for (const value of [support(entry, null, false), support(null, entry, false)]) {
    blocked(value, 'SUPPORT_CONDITIONS');
  }
  blocked(null, 'SUPPORT_PAID', { questions: { ...questions, supportPaid: true } });
  blocked(null, 'SUPPORT_RECEIVED', { questions: { ...questions, supportReceived: true } });
});

const expenses = (interestExpenses: string) => ({ investmentExpenses: {
  interestExpenses, carryingCharges: z, otherExpenses: z, meetsConditions: true,
} });

test('only net amounts enter the income and deduction overflow checks', () => {
  const max = '90071992547409.91';
  const gross = payment(max, max);
  // Gross totals at the cents limit contribute nothing. One cent above the limit is unsafe.
  const { amount } = estimate(support(gross, gross), { ...interest('0.01'), ...expenses('0.01') });
  expect(amount('15000')).toBe(1);
  expect(amount('23300')).toBe(1);
  invalid(support(null, payment(max)), 'supportPayments.received.total', interest('0.01'));
  // Schedule 3: half of box 18 is one cent.
  invalid(support(null, payment(max)), 'supportPayments.received.total', {
    t5Slips: [{ box18: '0.02', hasOtherBoxesOrCodes: false }],
  });
  invalid(support(payment(max)), 'input', expenses('0.01'));
});

const parent = { dependentChildren: [{ netIncome: z, claim: 'none' }] };
test('support affects adjusted net income for Schedule 6 and 45200, but is not earnings', () => {
  const value = support(null, payment('15000.00'));
  const medical = { medicalExpenses: { expenses: '9000.00', meetsConditions: true,
    wageLossPlanIncome: false, attendantOrFacilityCare: false } };
  const { amount } = estimate(value, { ...parent, ...tips('20000.00'), ...medical,
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false,
      meetsConditions: true, hasEligibleDependant: true } });
  // Schedule 6: lesser of 2,813 and 27% × (20,000 − 3,000), less 15% × (35,000 − 30,639).
  expect(amount('6', 'Schedule 6')).toBe(2000000);
  expect(amount('15', 'Schedule 6')).toBe(3500000);
  expect(amount('45300')).toBe(215885);
  // D1: 25% × (9,000 − 3% × 35,000) capped at 1,504, less 5% × (35,000 − 33,294).
  expect(amount('45200')).toBe(141870);
  expect(estimate(value, medical).amount('45200')).toBe(0);
});

test('support changes the T778 income comparison but not earned income', () => {
  const changes = { ...tips('6000.00'), ...parent,
    childCare: { childrenBorn2019OrLater: 1, childrenBorn2009To2018: 0, expenses: '5000.00',
      otherPerson: { netIncome: '7000.00', claimed: z, situation: { weeks: 0, partTimeMonths: 0 } },
      meetsConditions: true } };
  // 6,000 + 2,000 > 7,000 and no Part C weeks. With a 2,000 deduction the lower earner
  // gets the least of 8,000, 5,000 and 2/3 × 6,000 = 4,000 before the other person's zero claim.
  const side = payment('2000.00');
  const higher = estimate(support(null, side), changes);
  expect(higher.amount('6', 'T778')).toBe(400000);
  expect(higher.amount('21400')).toBe(0);
  const lower = estimate(support(side, side), changes);
  expect(lower.amount('21400')).toBe(400000);
  expect(lower.amount('23600')).toBe(200000);
});

test('the eligible dependant question is about required support for the child claimed', () => {
  const eligible = { dependentChildren: [{ netIncome: z, claim: 'eligibleDependant' }], eligibleDependantConditions: true };
  const child = payment('1000.00', '1000.00');
  // Schedule 5 and SK428: no dependant income, so full amounts when receiving or paying for a different child.
  for (const value of [support(child), support(null, child)]) {
    const { amount } = estimate(value, eligible);
    expect(amount('30400')).toBe(1612900);
    expect(amount('58160', 'SK428')).toBe(1949100);
  }
  // SK428 row 18: one qualifying child × 7,704. A former partner and a new partner can coexist.
  const remarried = { maritalStatus: 'married', partner: { netIncome: '30000.00', claimPartnerAmount: false,
    meetsConditions: false }, dependentChildren: [{ netIncome: z, claim: 'childAmount' }] };
  expect(estimate(support(null, child), remarried).amount('58210', 'SK428')).toBe(770400);
  blocked(support(child), 'CHILD_SUPPORT_PAYABLE', { ...eligible, questions: { ...questions, childSupportPayable: true } });
  blocked(support(child), 'PARTNER_STATUS_CHANGED', { statusChangedIn2025: true });
});

test('support changes the OAS and EI repayments on 23500 and 42200', () => {
  const senior = { ...interest('85454.00'), birthYear: 1958,
    t4aOas: { box18: '9000.00', box20: null, box21: null, box22: null } };
  const ei = { ...interest('78125.00'),
    t4eSlips: [{ box7: '30%', box14: '4000.00', box15: '4000.00', hasStoppingBoxes: false }] };
  // OAS: 15% × (94,454 − 93,454) disappears. EI: 30% × (83,125 − 82,125) becomes due.
  const side = payment('1000.00');
  for (const line of ['23500', '42200']) {
    expect(estimate(null, senior).amount(line)).toBe(15000);
    expect(estimate(support(null, side), ei).amount(line)).toBe(30000);
  }
  // With no repayment, T1 enters zero on 23500 and leaves 42200 blank.
  for (const answer of [estimate(support(side), senior), estimate(null, ei)]) {
    expect(answer.amount('23500')).toBe(0);
    expect(answer.result.lines.some(row => row.ref.line === '42200')).toBe(false);
  }
});

function minimum(value: unknown, changes: Fields = {}) {
  const draft = createDraft(2025);
  draft.lines.push(...estimate(value, changes).result.lines);
  return checkMinimumTax(draft, files.federal, false);
}

test('the deduction can exceed income and T691 starts before the zero floor', () => {
  const value = support(payment('1000.00'), payment('100.00'));
  // 100 − 1,000 = −900. T1 floors 23600 but T691 Part 1 keeps the loss.
  const { amount } = estimate(value);
  expect(amount('23400')).toBe(-90000);
  expect(amount('23600')).toBe(0);
  expect(minimum(value).part1[1]).toBe(-90000);
});

test('T691 includes taxable support, keeps the deduction and adds the first cent owed', () => {
  const value = support(payment('2000.00'), payment('6000.00'));
  const changes = (cents: string) => ({ ...interest('350721.' + cents), ...expenses('329721.' + cents) });
  // T1: 350,721.xx + 6,000 − 2,000 − 329,721.xx = 25,000. Tax 3,625 − 2,338.71 = 1,286.29.
  // T691 rows 80 and 93: add half of investment interest only. Row 97: 20.5% over 177,882.
  // Row 98: half of 14.5% × 16,129 rounded to cents. Row 103: deduct that 1,169.36.
  for (const [suffix, addBack, tax] of [['41', 16486071, 245564], ['51', 16486076, 245565]] as const) {
    const check = minimum(value, changes(suffix));
    expect(check.part1).toMatchObject({ 1: 2500000, 80: addBack, 93: 2500000 + addBack,
      97: tax, 98: 116936, 103: tax - 116936 });
    expect(check.part3[15]).toBe(128629);
    expect(check.part5[11]).toBe(0);
  }
  // (189,860.81 − 177,882) × 20.5% = 2,455.66. Less 1,169.36 leaves 1,286.30, one cent over.
  expectMinimumTax(run(value, changes('61')), 1);
});

test('the entry distinguishes payments, child support due, earlier years and the disputed case', () => {
  // CRA lines 12799 and 21999, Amount you can claim or report, folio 3.16–18 and 3.34–36.
  expect(SUPPORT_QUESTIONS.total).toBe([
    'How much support did you pay or receive in 2025? Enter payments made and received separately. Leave a side blank if there were none.',
    '- Add all support actually paid under a court order or written agreement, even if it was only child support.',
    '- Leave out money under only a verbal agreement, gifts and anything above the set amount.',
    '- Leave out money that went to someone else, such as a landlord or daycare, or had to be spent a certain way. If you paid it, you may be missing a deduction. Payments through a support enforcement office count.',
    '- Include a lump sum if it caught up overdue regular payments or a court order set it for a past period. If it replaced future payments or cancelled what was owing, check with the CRA.',
    '- If you received support, count a cheque in the year you got it. Include support assigned to a province for social assistance.',
    '- Leave interest on late payments out of support. If you paid interest, you cannot deduct it. If you received interest, report it as income.',
  ].join('\n'));
  expect(SUPPORT_QUESTIONS.childSupport).toBe([
    'How much child support was due for 2025, paid or not? Enter 0.00 if none.',
    '- If only child support was ever due, under orders or agreements made after April 1997, enter the total again and skip the next step. None of it is taxable or deductible.',
    '- If one amount covers a child and a former partner together, count all of it as child support.',
    '- If you left payments to someone else out of the total, leave them out here too.',
  ].join('\n'));
  expect(SUPPORT_QUESTIONS.earlierYears).toBe([
    'Was child support short in any year before 2025? If not, skip this step. If unsure, check with the CRA.',
    '- For each former partner, add up all the earlier years: the child support due, plus the support you could deduct on line 22000 or reported on line 12800. Subtract all the support paid in those years. If the answer is above zero, add it to the child support due for 2025.',
    '- For example, $9,000 due plus $4,200 deducted, minus $13,200 paid, is zero. Add nothing.',
  ].join('\n'));
  expect(SUPPORT_QUESTIONS.ownSupportDue).toBe('You received less than the child support due. Was any support also due for you personally? Answer no if only child support was due. Answer yes if unsure.');
  expect(run(support(null, payment('1.00', '1.01')))).toEqual({ status: 'invalid', problems: [
    { field: 'supportPayments.received.ownSupportDue', message: SUPPORT_QUESTIONS.ownSupportDue },
  ] });
});

test('the conditions follow the five CRA tests, then only relevant exceptions', () => {
  // April 30 is before the change, May 1 is included. Older orders can still qualify.
  const common = [
    'Is all of this true for the support you entered? Answer no if unsure.',
    "- If you were a couple, you lived apart because your relationship had broken down. Otherwise, the payer was a legal parent of the recipient's child and a court order set the support.",
    '- The order or agreement set regular payments, or a court order set support for a past period. It said how much was only for the living costs of the former partner or other parent.',
    '- The money went to the recipient, a support enforcement office or a province, and the recipient could spend it freely.',
    '- Any lump sum caught up overdue regular payments without cancelling any, or covered a past period set by a court order.',
    '- If you counted payments made before the order or agreement, it says they count. They were made in the same year or the year before.',
    '- If either of you lived outside Canada, you checked that a tax treaty does not change the result.',
  ];
  const children = [
    '- Any child support came from an order or agreement made on or after May 1, 1997, or you checked that it is not taxable.',
  ];
  const spouse = '- You are not also claiming the spouse or common-law partner amount for the person you paid.';
  const side = (total: string, due = z) => ({ total: parseDollars(total), childSupport: parseDollars(due) });
  const equal = side('6000.00', '6000.00');
  const short = side('5999.99', '6000.00');
  const mixed = side('6000.01', '6000.00');
  const adult = side('0.01');
  for (const value of [null, equal]) {
    expect(supportConditionsQuestion(value, null)).toBeNull();
    expect(supportConditionsQuestion(value, equal)).toBeNull();
  }
  expect(supportConditionsQuestion(null, adult)).toBe(common.join('\n'));
  expect(supportConditionsQuestion(adult, null)).toBe([...common, spouse].join('\n'));
  expect(supportConditionsQuestion(null, mixed)).toBe([...common, ...children].join('\n'));
  expect(supportConditionsQuestion(mixed, null)).toBe([...common, ...children, spouse].join('\n'));
  expect(supportConditionsQuestion(short, equal)).toBe([...common, ...children].join('\n'));
  expect(supportConditionsQuestion(equal, short)).toBe([...common, ...children].join('\n'));
  expect(supportConditionsQuestion(adult, equal)).toBe([...common, ...children, spouse].join('\n'));
  expect(run(support(payment('100.00'), null, false))).toEqual({ status: 'unsupported', reasons: [{
    code: 'SUPPORT_CONDITIONS', field: 'supportPayments.meetsConditions', cra: 'T1 lines 12799, 12800, 21999 and 22000',
    message: 'Check these support payments with the CRA. If you paid the support, you can leave your payments out and get an estimate without the deduction. If you received it, do not leave out taxable support.',
  }] });
});

test('the remaining questions separate income that must be reported from optional deductions', () => {
  expect(QUESTIONS.supportReceived).toEqual({
    code: 'SUPPORT_RECEIVED', cra: 'T1 lines 12799 and 12800', lines: [],
    ask: [
      'Did any of these happen in 2025? Answer yes if unsure. Answer no if none apply.',
      '- You received child support under an order or agreement made before May 1997. Answer no if you know it is not taxable. Child support under a later one is not taxable.',
      '- You left out other support that may be taxable. Money under only a verbal agreement is not taxable.',
      '- You received a court-ordered refund of support you deducted this year or earlier.',
      '- Money meant only for you under the order or agreement went to someone else, such as your landlord, or had to be spent a certain way. Ignore child support and payments through a support enforcement office.',
      '- Only if more than one person paid you, did one pay less than the child support they owed while another paid more than theirs? Count zero if no child support was due.',
    ].join('\n'),
    message: 'Ask the CRA how to report these payments. Do not leave out taxable income. A court-ordered reimbursement of support you deducted can also be taxable.',
  });
  expect(QUESTIONS.supportPaid).toEqual({
    code: 'SUPPORT_PAID', cra: 'T1 lines 21999 and 22000', lines: [],
    ask: [
      'Do you want to claim any of these deductions for 2025? Answer yes if unsure. Answer no if none apply.',
      '- Support outside the support payments section, including deductible child support under older rules.',
      '- Support paid to a third party or for a specific expense. Ignore payments through an agency collecting support.',
      '- A court-ordered repayment of support you received.',
      '- Legal or accounting fees you can deduct as a support recipient.',
      '- Only if you paid more than one person, did one get less than the child support due to them while another got more than theirs? Count zero if no child support was due.',
    ].join('\n'),
    message: 'These deductions need a separate review. You can leave the deductions out of this estimate. Still report all taxable support you received.',
  });
});

test('only child support, including parents who never lived together, needs no confirmation', () => {
  // 12 × 500 = 6,000 entered twice. Both net lines are zero with no conditions answer.
  const child = payment('6000.00', '6000.00');
  for (const value of [support(child, null, false), support(null, child, false), support(child, child, false)]) {
    const { result, checklist } = estimate(value, { maritalStatus: 'single' });
    for (const row of result.lines.filter(row => ['12800', '22000'].includes(row.ref.line))) {
      expect(row.value).toEqual({ kind: 'money', amount: 0 });
      expect(row.basis).not.toContainEqual(input('meetsConditions'));
    }
    expect(checklist.some(item => item.code.startsWith('SUPPORT_T1198'))).toBe(false);
  }
  for (const meetsConditions of [null, undefined]) {
    expect(run({ paid: child, received: null, meetsConditions })).toEqual(run(support(child, null, false)));
  }
  blocked(support(null, child, false), 'SUPPORT_RECEIVED', { questions: { ...questions, supportReceived: true } });
  const short = payment('5999.99', '6000.00');
  blocked(support(short, child, false), 'SUPPORT_CONDITIONS');
  blocked(support(child, { ...short, ownSupportDue: false }, false), 'SUPPORT_CONDITIONS');
  // The payer cannot confirm if also claiming 30300 for the same person (Schedule 5 p2).
  blocked(support(payment('4000.00'), null, false), 'SUPPORT_CONDITIONS', {
    maritalStatus: 'married', partner: { netIncome: z, claimPartnerAmount: true, meetsConditions: true },
  });
  expect(QUESTIONS.childSupportPayable.message).toBe('If only you had to pay support for this child, you generally cannot claim them. Remove the eligible dependant claim to get an estimate. If someone else also had to pay, or you separated in 2025, check with the CRA.');
});

test('separate payers or recipients can hide a shortfall even when the totals match', () => {
  // Folio 3.16 and 3.34–35. One paid 500 against 1,000 due for the child.
  // Another paid 500 for the recipient alone. Pooling gives 1,000 − 1,000 = 0
  // and loses the second 500. The separate question must still stop both directions.
  const pooled = payment('1000.00', '1000.00');
  const value = support(null, pooled, false);
  blocked(value, 'SUPPORT_RECEIVED', { questions: { ...questions, supportReceived: true } });
  blocked(support(pooled, null, false), 'SUPPORT_PAID', { questions: { ...questions, supportPaid: true } });
  // One person paying each way is a separate comparison in each direction.
  const { amount } = estimate(support(payment('500.00', '1000.00'), payment('500.00')));
  expect(amount('12800')).toBe(50000);
  expect(amount('22000')).toBe(0);
});

test('prior support reported despite a shortfall does not enter income twice', () => {
  // Folio 3.16: 2024 carry = 4,800 due + 600 reported − 1,800 paid = 3,600.
  // Add 4,800 for 2025. Of 10,800 received, 10,800 − 8,400 = 2,400 is taxable.
  const { amount } = estimate(support(null, payment('10800.00', '8400.00')));
  expect(amount('12799')).toBe(1080000);
  expect(amount('12800')).toBe(240000);
  expect(amount('15000')).toBe(240000);
});

test('T1198 is a reminder for each positive net line, never a change to the annual amounts', () => {
  const paid = { code: 'SUPPORT_T1198_PAID', field: 'supportPayments.paid.total', cra: null,
    message: 'If you made one catch-up payment of at least $3,000 that you can deduct, give the recipient a filled-out Form T1198.' };
  const received = { code: 'SUPPORT_T1198_RECEIVED', field: 'supportPayments.received.total', cra: null,
    message: 'Report all taxable support in the year you received it. If at least $3,000 of a lump sum was for earlier years, not counting interest, and you were resident in Canada, you can send Form T1198 with your return and ask the CRA to tax that part as if you got it in those years. This estimate leaves that out.' };
  // The two $3,000 tests apply to individual payments or their prior-year part, not the total.
  for (const total of ['0.01', '2999.99', '3000.00', '3000.01', '4000.00']) {
    const side = payment(total);
    for (const [value, expected] of [[support(side), [paid]], [support(null, side), [received]],
      [support(side, side), [paid, received]]] as const) {
      const { checklist } = estimate(value);
      expect(checklist.filter(item => item.code.startsWith('SUPPORT_T1198'))).toEqual(expected);
    }
  }
  const { amount, checklist } = estimate(support(null, payment('4000.00')));
  expect(amount('12800')).toBe(400000);
  expect(estimate(support(payment('4000.00'))).amount('22000')).toBe(400000);
  expect(checklist).toContainEqual(expect.objectContaining({ code: 'SUPPORT_REGISTRATION', field: 'supportPayments' }));
});

test('an RRSP shortfall plus taxable support or T3 box 26 can exceed the cents limit', () => {
  // One cent of HBP income on line 12900 plus the maximum on 12800 or 13000.
  const max = '90071992547409.91';
  const rrspRepayments = { hbpRequired: '0.01', hbpDesignated: z, llpRequired: z, llpDesignated: z };
  invalid(support(null, payment(max)), 'supportPayments.received.total', { rrspRepayments });
  invalid(null, 't3Slips[0].box26', { rrspRepayments, t3Conditions: true,
    t3Slips: [{ box26: max, hasOtherBoxesOrCodes: false }] });
});
