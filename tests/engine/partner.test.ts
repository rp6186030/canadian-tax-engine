// Invented amounts, 2025 T1, Schedule 5, SK428, 5000-D1 and T691. All expectations in cents.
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

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
const partner = (netIncome = '0.00', claimPartnerAmount = true, meetsConditions = true) =>
  ({ netIncome, claimPartnerAmount, meetsConditions });
const interest = (noSlip = '50000.00') => ({ creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip });
const run = (changes: Fields = {}) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'married', partner: partner(),
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, ...changes,
}, files);
function estimate(changes: Fields = {}) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
function blocked(changes: Fields, code: string) {
  expect(run(changes)).toEqual({ status: 'unsupported', reasons: expect.arrayContaining([expect.objectContaining({ code })]) });
}
const t1 = (line: string) => ({ form: 'T1' as const, line });
const province = (line: string) => ({ form: 'SK428' as const, line });
const s5 = (line: string) => ({ form: 'Schedule 5', part: 'Line 30300', line });
const page = (line: string) => ({ form: 'T1', part: 'Step 1 – Identification and other information', line });
const net = page('Partner net income');
const source = (name: string) => ({ kind: 'input', name });
const prior = (ref: object) => ({ kind: 'line', ref });
const rate = (id: string, jurisdiction = 'federal') => ({ kind: 'rate', year: 2025, jurisdiction, id });
const money = (ref: object, label: string, amount: number, working: string, ...basis: object[]) =>
  ({ ref, label, value: { kind: 'money', amount }, working, basis });

test.each([
  ['married', 1, 'Married'], ['commonLaw', 2, 'Living common-law'], ['widowed', 3, 'Widowed'],
  ['divorced', 4, 'Divorced'], ['separated', 5, 'Separated'],
] as const)('T1 page 1 box for %s and no change to other lines for those without a partner', (maritalStatus, count, label) => {
  const otherInterest = interest();
  const answer = estimate({ maritalStatus, partner: count <= 2 ? partner() : null, otherInterest });
  expect(answer.result.lines[0]).toEqual({ ref: page('Marital status'), label: 'Marital status on December 31, 2025:',
    value: { kind: 'count', count }, working: `Box ${count} – ${label}`, basis: [source('maritalStatus')] });
  if (count > 2) {
    const single = estimate({ maritalStatus: 'single', partner: null, otherInterest });
    expect(answer.result.lines.slice(1)).toEqual(single.result.lines);
    expect(answer.checklist).toEqual(single.checklist);
    expect(answer.outcome).toEqual(single.outcome);
    blocked({ maritalStatus, partner: null, statusChangedIn2025: true }, 'PARTNER_STATUS_CHANGED');
  }
});

test('the whole year, with both claims and no caregiver line 51090', () => {
  // S5 line 5 = 16129 - 1949. SK428 13 = min(19491, 21440 - 1949).
  const { result, outcome } = estimate({ otherInterest: interest(), partner: partner('1949.00') });
  const claim = [source('partner.claimPartnerAmount'), source('partner.meetsConditions')];
  const label = "Your spouse's or common-law partner's net income from line 23600 of their return";
  expect(result.lines.filter(({ ref }) => ref.form === 'Schedule 5' || ['Partner net income', '30300', '58120'].includes(ref.line)
    || (ref.form === 'SK428' && ['11', '12'].includes(ref.line)))).toEqual([
    money(net, 'Net income from line 23600 of their return (or the amount that it would be if they filed a return, even if the amount is "0")',
      194900, 'Your partner’s net income for all of 2025', prior(page('Marital status')), source('partner.netIncome')),
    money(s5('1'), 'Basic personal amount from line 30000 of your return', 1612900, 'T1 line 30000', prior(t1('30000'))),
    money(s5('3'), 'Line 1 plus line 2', 1612900, 'Line 1. No Canada caregiver amount on line 2', prior(s5('1')), source('questions.partnerInfirmity')),
    money(s5('4'), label + ' (1)', 194900, 'Partner’s net income from T1 page 1', prior(net)),
    money(s5('5'), 'Line 3 minus line 4 (if negative, enter "0") Enter this amount on line 30300 of your return.',
      1418000, '$16,129.00 minus $1,949.00, not below zero', prior(s5('3')), prior(s5('4'))),
    money(t1('30300'), 'Spouse or common-law partner amount (complete Schedule 5)', 1418000, 'Schedule 5, line 5', prior(s5('5')), ...claim),
    money(province('11'), 'Base amount', 2144000, 'Printed base amount', rate('partnerBase', 'saskatchewan')),
    money(province('12'), label, 194900, 'Partner’s net income from T1 page 1', prior(net)),
    money(province('58120'), 'Spouse or common-law partner amount', 1949100, '$21,440.00 minus $1,949.00, not below zero and at most $19,491.00',
      prior(province('11')), prior(province('12')), rate('partnerMaximum', 'saskatchewan'), ...claim),
  ]);
  // T1: 7250 - 14.5% of 30309 = 2855.19. SK: 5250 - 10.5% of 38982 = 1156.89.
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 401208 });
});

// S5 floors 16129 minus income. SK has a plateau through 21440 - 19491, then a dollar-for-dollar fall.
test.each([
  ['0.00', 1612900, 1949100], ['0.01', 1612899, 1949100],
  ['1948.99', 1418001, 1949100], ['1949.00', 1418000, 1949100], ['1949.01', 1417999, 1949099],
  ['16128.99', 1, 531101], ['16129.00', 0, 531100], ['16129.01', 0, 531099],
  ['21439.99', 0, 1], ['21440.00', 0, 0], ['21440.01', 0, 0], ['90071992547409.91', 0, 0],
] as const)('whole-year partner income %s is never part of total income', (income, fed, provincial) => {
  const { result } = estimate({ maritalStatus: 'commonLaw', otherInterest: interest(), partner: partner(income) });
  expect(moneyAt(result, t1('15000'))).toBe(5000000);
  expect(moneyAt(result, t1('30300'))).toBe(fed);
  expect(moneyAt(result, province('58120'))).toBe(provincial);
});

test('use the actual line 30000 even partway through the reduction and at age 65', () => {
  // D1 page 3: midpoint (215648 - 177882) / 75532 reduces 16129 by half of 1591.
  for (const [income, amount] of [['177882.00', 1612900], ['215648.00', 1533350], ['253414.00', 1453800]] as const) {
    const { result } = estimate({ birthYear: 1960, otherInterest: interest(income) });
    expect(moneyAt(result, t1('30300'))).toBe(amount);
    expect(moneyAt(result, province('58120'))).toBe(1949100);
    expect(moneyAt(result, province('58220'))).toBe(202800);
  }
  const { result } = estimate({ birthYear: 1960 });
  expect(moneyAt(result, t1('84'))).toBe(1612900 + 902800 + 1612900);
  expect(moneyAt(result, province('20'))).toBe(1949100 + 578500 + 1949100 + 202800);
});

test('opting out leaves both claims blank and warns up to the provincial limit', () => {
  // With no partner credits: 7250 - 2338.71 + 5250 - 2046.56.
  for (const income of ['0.00', '21439.99', '21440.00']) {
    const { result, checklist, outcome } = estimate({ otherInterest: interest(), partner: partner(income, false, false) });
    expect(result.lines.filter(({ ref }) => ref.form === 'Schedule 5' || ['30300', '58120'].includes(ref.line))).toEqual([]);
    expect(outcome).toEqual({ kind: 'balanceOwing', amount: 811473 });
    expect(checklist.some(item => item.code === 'PARTNER_AMOUNT_OMITTED')).toBe(income !== '21440.00');
  }
  blocked({ partner: partner('21439.99', true, false) }, 'PARTNER_CONDITIONS');
  expect(estimate({ partner: partner('21440.00', true, false) }).outcome).toEqual({ kind: 'zero' });
});

test('Schedule 9 and federal political receipts can come from either partner', () => {
  // Tax before gifts: 7250 - 4677.41 + 5250 - 4093.11. S9 200 × 14.5% + 100 × 29%,
  // SK 200 × 10.5% + 100 × 14.5%. Federal political contribution 100 × 75%.
  const { result, outcome } = estimate({ otherInterest: interest(), donations: { charities: '300.00', governments: '0.00',
    foreignUniversities: '0.00', unitedNationsAndForeignCharities: '0.00', ecologicalAndCultural: '0.00', ecologicalFeb2014To2015: '0.00' },
    politicalContributions: { federal: '100.00', saskatchewan: '0.00' } });
  expect(result.lines).toContainEqual(money(t1('40900'), 'Total federal political contributions (attach receipts)', 10000,
    'Eligible amount on federal receipts from either of you', source('politicalContributions.federal'), source('maritalStatus')));
  expect(moneyAt(result, t1('34900'))).toBe(5800);
  expect(moneyAt(result, province('58969'))).toBe(3550);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 372948 - 5800 - 3550 - 7500 });
});

test('T691 Part 5 line 11 on both sides of zero and at equality', () => {
  // S3 × 50%. For .12, .17, .18 the taxable halves are 162489.06, .09, .09.
  // T1 40400 = 20081.25 + 26% of the excess over 114750 = 32493.41 in all three.
  // 33800 and 35000 = 32258 × 14.5% = 4677.41. Regular tax 27816.00.
  // T691 97 = (full gain - 177882) × 20.5%. Subtract 2338.71 (50% of 33800).
  const gain = (box18: string) => ({ t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
  for (const [amount, minimum] of [['324978.12', 2781599], ['324978.17', 2781600]] as const) {
    const { result } = estimate(gain(amount));
    const draft = createDraft(2025);
    draft.lines.push(...result.lines);
    const check = checkMinimumTax(draft, files.federal, false);
    expect(check.part1).toMatchObject({ 98: 233871, 103: minimum });
    expect(check.part2).toMatchObject({ 1: 3249341, 2: 467741 });
    expect(check.part3[15]).toBe(2781600);
    expect(check.part5[11]).toBe(0);
  }
  // .18 gives 30154.72 - 2338.71 = 27816.01, a cent more than regular tax.
  blocked(gain('324978.18'), 'MINIMUM_TAX_OWED');
  expect(estimate({ ...gain('324978.18'), partner: partner('0.00', false) }).status).toBe('estimate');
});
