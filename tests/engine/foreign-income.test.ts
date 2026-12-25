// Invented 2025 amounts. Expectations from 5000-D1 p1, T1 pp3–7, T2209 pp1–5,
// SK428 pp1–3, T2036 and T691 pp5–8. All amounts below are cents unless quoted.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { FOREIGN_INCOME_QUESTION } from '../../engine/input/sections/foreignIncome';
import { foreignTotals } from '../../engine/federal/foreign-income';
import { checkInput } from '../../engine/input/check-input';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
const zero = '0.00';
type Fields = Record<string, unknown>;
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions };
const run = (changes: Fields) => calculateReturn({ ...base, foreignIncomeConditions: true, ...changes }, files);
const entry = (interest: string, taxPaid = zero, country = 'USA', dividends = zero) => ({ country, interest, dividends, taxPaid });
const slip = (fields: Fields = {}) => ({ hasOtherBoxesOrCodes: false, ...fields });
const domestic = (box13: string) => ({ t5Slips: [slip({ box13 })] });
const rrsp = (amount: string) => ({ unusedContributions: amount, deductionLimit: amount,
  contributionsMar4ToDec31of2025: zero, contributionsJan1ToMar2of2026: zero });
const fees = (interestExpenses: string, meetsConditions = true) =>
  ({ interestExpenses, meetsConditions, carryingCharges: zero, otherExpenses: zero });
const ref = (form: FormId, line: string, part?: string) => ({ form, line, ...(part ? { part } : {}) });
const input = (name: string) => ({ kind: 'input', name });
const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
const prior = (form: FormId, line: string, part?: string) => ({ kind: 'line', ref: ref(form, line, part) });
const t1 = (line: string) => prior('T1', line);
const fed = (line: string) => prior('T2209', line);
const prov = (line: string) => prior('T2036', line);
const sheet = 'Line 12100 worksheet';
function estimate(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1', part?: string) => moneyAt(answer.result, ref(form, line, part));
  const check = (form: FormId, line: string, value: number, label: string, working: string, ...basis: object[]) => {
    expect(answer.result.lines).toContainEqual({ ref: ref(form, line, form === '5000-D1' ? sheet : undefined),
      value: { kind: 'money', amount: value }, label, working, basis });
  };
  const checked = checkInput({ ...base, foreignIncomeConditions: true, ...changes });
  if (checked.status !== 'supported') throw new Error(checked.status);
  return { ...answer, amount, check, taxed: foreignTotals(checked.input).income };
}
function blocked(changes: Fields, code: string) {
  expect(run(changes)).toEqual({ status: 'unsupported', reasons: expect.arrayContaining([expect.objectContaining({ code })]) });
}
function invalid(changes: Fields, field: string) {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
  expect(JSON.stringify(answer)).not.toContain('987654321');
}

// 50,000 x 14.5% - round(16,129 x 14.5%) = 4,911.29. Saskatchewan
// 50,000 x 10.5% - round(19,491 x 10.5%) = 3,203.44. 2% of each = 98.23 and 64.07.
// The first credit leaves 150 - 98.23 = 51.77, all used on SK428 before the political credit.
test('mixed slip and no-slip entries through every worksheet row and final refund', () => {
  const changes = { t5Slips: [slip({ box13: '49000.00', box15: '400.00', box16: '60.00', foreignCountry: 'USA' })],
    foreignIncome: [entry('200.00', '90.00', 'GBR', '400.00')] };
  const { amount, check, result, outcome, checklist } = estimate(changes);
  check('5000-D1', '2', 4940000, 'Boxes 13, 14, 15, and 30 of all T5 slips', 'Sum of slips: $49,000.00 + $400.00',
    input('t5Slips[0].box13'), input('t5Slips[0].box15'));
  check('5000-D1', '6', 60000, 'Income from foreign sources, including foreign dividends, in Canadian dollars',
    '$200.00 + $400.00', input('foreignIncome[0].interest'), input('foreignIncome[0].dividends'));
  check('5000-D1', '9', 5000000, 'Add lines 1 to 8.', '$49,400.00 + $600.00. Any other line in this total is blank',
    prior('5000-D1', '2', sheet), prior('5000-D1', '6', sheet));
  expect(amount('12100')).toBe(5000000);
  expect(result.lines.filter(x => ['12000', '12010', '40425', '61520', '43700', '23200'].includes(x.ref.line))).toEqual([]);
  const fields = ['t5Slips[0].foreignCountry', 't5Slips[0].box15', 'foreignIncome[0].country',
    'foreignIncome[0].interest', 'foreignIncome[0].dividends'].map(input);
  check('T2209', '43100', 15000, 'Non-business income tax paid to a foreign country (1)',
    'Lesser of $60.00 and 15% of $400.00 + Lesser of $90.00 and 15% of $600.00', ...fields,
    input('t5Slips[0].box16'), input('foreignIncome[0].taxPaid'), rate('foreignPropertyTaxRate'), rate('foreignTaxCountryThreshold'));
  check('T2209', '43300', 100000, 'Net foreign non-business income (2)',
    'Lesser of $1,000.00 and net income after deductions, $50,000.00', ...fields, t1('23600'));
  check('T2209', '2', 9823, 'Line 2', '$1,000.00 divided by ($50,000.00) times $4,911.29', fed('43300'), t1('23600'), t1('42900'));
  check('T2209', '3', 9823, 'Federal non-business foreign tax credit',
    'Lesser of $150.00 and $98.23, limited to line 42900, $4,911.29', fed('43100'), fed('2'), t1('42900'));
  check('T2209', '12', 9823, 'Enter the amount from line 3, if any.',
    'Line 3 amounts: $98.23, limited to line 42900, $4,911.29', fed('3'), t1('42900'));
  check('T2209', '13', 9823, 'Federal foreign tax credit', 'Line 12. Line 11 is blank', fed('12'));
  check('T1', '40500', 9823, 'Federal foreign tax credit (complete Form T2209)', 'Form T2209 line 13', fed('13'));
  check('T2036', '1', 15000, 'Enter the amount from line 1 of Form T2209.', 'Form T2209 line 43100', fed('43100'));
  check('T2036', '2', 9823, 'Enter the amount from line 3 of Form T2209, unless you have to pay minimum tax.(1)',
    'Form T2209 line 3', fed('3'));
  check('T2036', '3', 5177, 'Line 1 minus line 2', '$150.00 minus $98.23', prov('1'), prov('2'));
  check('T2036', '4', 6407, 'Line 4', '$1,000.00 divided by ($50,000.00) times $3,203.44',
    fed('43300'), t1('23600'), prior('SK428', '69'));
  check('T2036', '5', 5177, 'Provincial or territorial foreign tax credit', 'Lesser of $51.77 and $64.07', prov('3'), prov('4'));
  check('SK428', '70', 5177, 'Provincial foreign tax credit (complete Form T2036)',
    'Form T2036 line 5 amounts: $51.77, limited to line 69, $3,203.44', prov('5'), prior('SK428', '69'));
  expect(checklist.map(x => x.code)).not.toContain('FOREIGN_TAX_UNUSED');
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 796473 });
  // $100 SK receipt x 75% after the $51.77 credit. 8,000 - (7964.73 - 75) = 110.27.
  const paid = estimate({ ...changes, politicalContributions: { federal: zero, saskatchewan: '100.00' }, taxInstalments: '8000.00' });
  expect(['69', '70', '71', '73', '74', '82'].map(line => paid.amount(line, 'SK428'))).toEqual([320344, 5177, 315167, 7500, 307667, 307667]);
  expect(paid.outcome).toEqual({ kind: 'refund', amount: 11027 });
});

test.each(['200.00', '200.01'])('one country stays together at %s', tax => {
  // $2,000 x 15% = $300. T2209 row 2 = 4% x 4911.29 = 196.45.
  const { amount } = estimate({ ...domestic('48000.00'), foreignIncome: [entry('2000.00', tax)] });
  expect(amount('3', 'T2209')).toBe(19645);
  expect(amount('5', 'T2036')).toBe(tax === '200.00' ? 355 : 356);
});

test('the $200.01 split uses actual tax, groups repeated countries and rounds each share once', () => {
  // $1,000 + $2,000. Combined federal limit $294.68, so all $200 fits.
  // Above $200, USA gets min(150,98.23) and GBR gets min(50.01,196.45).
  // SK receives min(51.77,64.07) and min(0,128.14). A penny over the property limit still triggers splitting.
  const both = (tax: string, other = '50.00') => ({ t5Slips: [slip({ box13: '47000.00', foreignCountry: 'USA',
    box15: '500.00', box16: tax })], foreignIncome: [entry('500.00', '75.00'), entry('2000.00', other, 'GBR')] });
  expect(estimate(both('75.00')).amount('3', 'T2209')).toBe(20000);
  const { amount, check } = estimate(both('75.00', '50.01'));
  expect(['43100', '43300', '2', '3'].map(line => amount(line, 'T2209', 'Country 1'))).toEqual([15000, 100000, 9823, 9823]);
  expect(['43100', '43300', '2', '3'].map(line => amount(line, 'T2209', 'Country 2'))).toEqual([5001, 200000, 19645, 5001]);
  expect(['1', '2', '3', '4', '5'].map(line => amount(line, 'T2036', 'Country 2'))).toEqual([5001, 5001, 0, 12814, 0]);
  check('T2209', '12', 14824, 'Enter the amount from line 3, if any.',
    'Line 3 amounts: $98.23 + $50.01, limited to line 42900, $4,911.29',
    prior('T2209', '3', 'Country 1'), prior('T2209', '3', 'Country 2'), t1('42900'));
  check('SK428', '70', 5177, 'Provincial foreign tax credit (complete Form T2036)',
    'Form T2036 line 5 amounts: $51.77 + $0.00, limited to line 69, $3,203.44',
    prior('T2036', '5', 'Country 1'), prior('T2036', '5', 'Country 2'), prior('SK428', '69'));
  expect(estimate(both('75.01')).amount('40500')).toBe(14823);
});

test('VARIOUS up to $200 only, even when the tax would be capped or there is no tax owing', () => {
  expect(estimate({ foreignIncome: [entry('1000.00', '200.00', 'VARIOUS')] }).amount('43100', 'T2209')).toBe(15000);
  for (const changes of [{ foreignIncome: [entry('1000.00', '200.01', 'VARIOUS')] },
    { t5Slips: [slip({ foreignCountry: 'VARIOUS', box15: '3000.00', box16: '200.01' })] }]) {
    blocked(changes, 'FOREIGN_COUNTRY_SPLIT');
  }
});

test.each(['149.99', '150.00', '150.01'])('property cap at %s before pooling with a lower-rate investment', tax => {
  // The second investment cannot absorb the first investment's excess. At 50,000 net
  // the credit limit on 2,000 is 196.45, above both 149.99 + 5 and 150 + 5.
  const { amount, checklist } = estimate({ ...domestic('48000.00'),
    foreignIncome: [entry('1000.00', tax), entry('1000.00', '5.00')] });
  expect(amount('40500')).toBe(tax === '149.99' ? 15499 : 15500);
  expect(checklist.some(item => item.code === 'FOREIGN_TAX_UNUSED')).toBe(tax === '150.01');
});

test('the tax cap rounds at half a cent and does not change gross income', () => {
  // .10 x .15 = .015. .09 x .15 = .0135. No Canadian tax.
  for (const [income, limit] of [['0.10', 2], ['0.09', 1]] as const) {
    const { amount, outcome } = estimate({ foreignIncome: [entry(income, '0.02')] });
    expect(amount('43100', 'T2209')).toBe(limit);
    expect(amount('40500')).toBe(0);
    expect(amount('70', 'SK428')).toBe(0);
    expect(outcome).toEqual({ kind: 'zero' });
  }
});

test('social assistance, RRSP and domestic-only interest charges change the ratio', () => {
  // 50,000 + 5,000 assistance - 1,000 RRSP - 500 interest = 53,500.
  // Less 25000 leaves 48,500. 14.5% x 48,500 - 2338.71 = 4693.79.
  // 10.5% x 48,500 - 2046.56 = 3045.94. The shares are 1/10.
  const { amount, check } = estimate({ ...domestic('45150.00'), foreignIncome: [entry('4850.00', '700.00')],
    rrsp: rrsp('1000.00'), investmentExpenses: fees('500.00'), t5007Slips: [{ box11: '5000.00', box11NeedsReview: false }] });
  expect(amount('25000')).toBe(500000);
  check('T2209', '2', 46938, 'Line 2', '$4,850.00 divided by ($53,500.00 minus $5,000.00) times $4,693.79',
    fed('43300'), t1('23600'), t1('25000'), t1('42900'));
  check('T2036', '4', 30459, 'Line 4', '$4,850.00 divided by ($53,500.00 minus $5,000.00) times $3,045.94',
    fed('43300'), t1('23600'), t1('25000'), prior('SK428', '69'));
  expect(amount('70', 'SK428')).toBe(23062);
});

test('Canadian dividend credit is added back only to the T2209 ratio base. Both limits bind', () => {
  // Taxable Canadian dividend 1,380 + 51,000 foreign - 2,380 RRSP = 50,000.
  // Federal 4,911.29 - 207.27 = 4,704.02. The ratio stops at one, then row 3 at 42900.
  const { amount, check } = estimate({ foreignIncome: [entry('51000.00', '7650.00')], rrsp: rrsp('2380.00'),
    t5Slips: [slip({ box24: '1000.00', box25: '1380.00', box26: '207.27' })] });
  expect(amount('43300', 'T2209')).toBe(5000000);
  check('T2209', '2', 491129, 'Line 2',
    '$50,000.00 divided by ($50,000.00) times $4,911.29. Basic federal tax includes the dividend credit of $207.27',
    fed('43300'), t1('23600'), t1('42900'), t1('40425'));
  expect(amount('40500')).toBe(470402);
  expect(amount('40600')).toBe(0);
});

test('sum of country amounts cannot exceed the tax available', () => {
  // Two 25,000 investments less RRSP 25,000. Each ratio is one. Each 3,750 tax
  // exceeds both tax limits together. Federal = 3625 - 2338.71, SK = 2625 - 2046.56.
  const { amount, outcome } = estimate({ rrsp: rrsp('25000.00'),
    foreignIncome: [entry('25000.00', '3750.00'), entry('25000.00', '3750.00', 'GBR')] });
  expect(amount('40500')).toBe(128629);
  expect(amount('70', 'SK428')).toBe(57844);
  expect(outcome).toEqual({ kind: 'zero' });
});

test('both partners’ basic amounts reduce the tax before the credit', () => {
  // T1 7,250 - 14.5% x 32,258 = 2,572.59, SK 5,250 - 10.5% x 38,982 = 1,156.89.
  // 2% of each = 51.45 and 23.14. There is still unused foreign tax.
  const { amount, checklist } = estimate({ ...domestic('49000.00'), foreignIncome: [entry(zero, '150.00', 'USA', '1000.00')],
    maritalStatus: 'married', partner: { netIncome: zero, meetsConditions: true, claimPartnerAmount: true } });
  expect(amount('40500')).toBe(5145);
  expect(amount('70', 'SK428')).toBe(2314);
  expect(checklist).toContainEqual({ code: 'FOREIGN_TAX_UNUSED', cra: 'T1 line 23200 and Form T2209', field: 'foreignIncome',
    message: 'Some foreign tax was left out of your credits. You may be able to deduct part of it on line 23200, including tax above the 15% limit. BrightTax did not claim this deduction. Check it before filing.' });
});

test.each(['1000.00', '1000.01', '2000.01'])('zero or negative denominator with RRSP %s', amount => {
  // 1,000 income + 1,000 assistance less deduction, then subtract the assistance.
  // Includes a negative signed 23600. No division and neither credit is usable.
  const answer = estimate({ foreignIncome: [entry('1000.00', '150.00')], rrsp: rrsp(amount),
    t5007Slips: [{ box11: '1000.00', box11NeedsReview: false }] });
  const wording = 'Net income after the T2209 note (3) deductions is zero or less. No tax to allocate';
  answer.check('T2209', '2', 0, 'Line 2', wording, fed('43300'), t1('23600'), t1('25000'), t1('42900'));
  answer.check('T2036', '4', 0, 'Line 4', wording, fed('43300'), t1('23600'), t1('25000'), prior('SK428', '69'));
  expect(answer.amount('43300', 'T2209')).toBe(0);
  expect(answer.amount('40500')).toBe(0);
  expect(answer.amount('70', 'SK428')).toBe(0);
});

function minimum(answer: ReturnType<typeof estimate>) {
  const draft = createDraft(2025);
  draft.lines.push(...answer.result.lines);
  return checkMinimumTax(draft, files.federal, false, answer.taxed);
}

test('T691 uses only taxed income, and the amount eligible after 20(11) before Canadian limits', () => {
  // The untaxed $300 belongs in 12100. $150 x 66.6666% rounds to $100.
  // The ordinary $60 credit on a separate $1,000 exceeds the special $40.
  const first = estimate({ foreignIncome: [entry('1000.00', '175.00'), entry('300.00')] });
  expect(first.amount('12100')).toBe(130000);
  const draft = createDraft(2025);
  draft.lines.push(...first.result.lines);
  expect(() => checkMinimumTax(draft, files.federal, false)).toThrow('Form T691 Part 4 needs the income');
  const check = minimum(first);
  expect(check.part4).toEqual({ 1: 0, 2: 100000, 3: 0, 4: 100000, 6: 20500, 7: 10000, 8: 0, 9: 10000, 10: 10000, 11: 10000 });
  expect(check.part5[3]).toBe(0);
  const second = estimate({ ...domestic('49000.00'), foreignIncome: [entry('1000.00', '60.00')] });
  expect(minimum(second).part4).toMatchObject({ 7: 4000, 10: 4000, 11: 6000 });
  // $15,000 x 66.6666% = $9,999.99. A two-thirds shortcut would give $10,000.
  const split = estimate({ foreignIncome: [entry('50000.00', '7500.00'), entry('50000.00', '7500.00', 'GBR')] });
  expect(minimum(split).part4[7]).toBe(999999);
});

test('one cent below, at and above T691 Part 5 after the special credit', () => {
  // 25,000 net. Regular 1,286.29 - round(1,286.29 x 1/25) = 1,234.84.
  // Row 93 = 25,000 + half the domestic interest expense. Row 103 =
  // (row 93 - 177,882) x 20.5% - round(2,338.71 / 2). Subtract $100 special credit.
  // .16 / .26 / .27 give $1,234.83 / $1,234.84 / $1,234.85.
  const near = (suffix: string) => ({ ...domestic('354195.' + suffix), foreignIncome: [entry('1000.00', '150.00')],
    investmentExpenses: fees('330195.' + suffix) });
  for (const [suffix, minimumAfterCredit] of [['16', 123483], ['26', 123484]] as const) {
    const checked = minimum(estimate(near(suffix)));
    expect(checked.part3).toMatchObject({ 7: 5145, 9: 5145, 10: 123484, 15: 123484 });
    expect(checked.part5).toMatchObject({ 1: minimumAfterCredit + 10000, 2: 10000, 3: minimumAfterCredit, 4: 123484, 6: 123484, 7: 0, 11: 0 });
  }
  blocked(near('27'), 'MINIMUM_TAX_OWED');
});

test('old entries, blank boxes and false conditions on zero income', () => {
  const old: Fields = { ...base };
  delete old.foreignIncome;
  delete old.foreignIncomeConditions;
  const empty = calculateReturn(old, files);
  expect(empty.status).toBe('estimate');
  expect(run({ foreignIncome: [entry(zero)], foreignIncomeConditions: false })).toEqual(empty);
  expect(run({ t5Slips: [slip({ box15: null, box16: null })], foreignIncomeConditions: false })).toEqual(empty);
  const explicit = estimate({ t5Slips: [slip({ box15: zero, box16: zero })], foreignIncomeConditions: false });
  expect(explicit.amount('12100')).toBe(0);
  expect(explicit.result.lines.some(x => x.ref.form === 'T2209')).toBe(false);
});

test('foreign interest and dividends without tax only enter 12100, alongside rows 4, 5 and 7', () => {
  // T5 200 + reinvestment 1 + CRA 2 + dividend 300 + bank 3 = 506, no credit.
  const { result, amount, checklist, check } = estimate({ foreignIncome: [entry(zero, zero, 'GBR', '300.00')],
    otherInterest: { creditedNotReceived: '1.00', onTaxRefund: '2.00', noSlip: '3.00' },
    t5Slips: [slip({ box15: '200.00', foreignCountry: 'USA' })], investmentExpenses: fees(zero, false) });
  check('5000-D1', '6', 30000, 'Income from foreign sources, including foreign dividends, in Canadian dollars',
    '$300.00', input('foreignIncome[0].dividends'));
  expect(result.lines.filter(x => x.ref.part === sheet).map(x => x.ref.line)).toEqual(['2', '4', '5', '6', '7', '9', '11']);
  expect(amount('12100')).toBe(50600);
  expect(result.lines.filter(({ ref: x }) => x.form === 'T2209' || x.form === 'T2036' ||
    (x.form === 'SK428' && x.line === '70') || x.line === '40500')).toEqual([]);
  expect(checklist.some(x => x.code === 'FOREIGN_TAX_UNUSED')).toBe(false);
});

test('T1135 is a filing reminder only, including for a shareholder with no income', () => {
  for (const income of [[], [entry('50000.00', '1500.00')]]) {
    const plain = estimate({ foreignIncome: income });
    const reminded = estimate({ foreignIncome: income, questions: { ...questions, foreignPropertyReporting: true } });
    expect(reminded.outcome).toEqual(plain.outcome);
    expect(reminded.result).toEqual(plain.result);
    expect(plain.checklist.map(x => x.code)).not.toContain('FOREIGN_PROPERTY');
    expect(reminded.checklist).toContainEqual({ code: 'FOREIGN_PROPERTY', field: 'questions.foreignPropertyReporting',
      cra: 'T1 line 26600; Form T1135',
      message: 'If you owned or held specified foreign property with a total cost of more than CAN$100,000 at any time in 2025, complete Form T1135, Foreign Income Verification Statement. There are substantial penalties for not filing Form T1135 by the due date. BrightTax does not prepare this form.' });
  }
});

test('the T5, foreign claim and existing expense and eligibility screens give reasons with no estimate', () => {
  const t5 = slip({ box15: '987654321.00', foreignCountry: 'XYZ' });
  const foreignIncome = [entry('987654321.00', '100.00', 'XYZ')];
  blocked({ t5Slips: [{ ...t5, box23: '2' }] }, 'T5_JOINT_ACCOUNT');
  blocked({ t5Slips: [{ ...t5, box27: 'USD' }] }, 'T5_FOREIGN_CURRENCY');
  blocked({ t5Slips: [{ ...t5, hasOtherBoxesOrCodes: true }] }, 'T5_OTHER_BOX');
  blocked({ t5Slips: [t5], foreignIncomeConditions: false }, 'FOREIGN_INCOME_CONDITIONS');
  blocked({ foreignIncome, foreignIncomeConditions: false }, 'FOREIGN_INCOME_CONDITIONS');
  blocked({ foreignIncome, investmentExpenses: fees('1.00', false) }, 'INVESTMENT_EXPENSES_CONDITIONS_NOT_MET');
  blocked({ foreignIncome, questions: { ...questions, foreignIncomeTax: true } }, 'FOREIGN_TAX');
  blocked({ foreignIncome, questions: { ...questions, otherInvestmentIncome: true } }, 'OTHER_INVESTMENT_INCOME');
  for (const answer of [run({ foreignIncome, foreignIncomeConditions: false }), estimate({ foreignIncome }).checklist]) {
    expect(JSON.stringify(answer)).not.toMatch(/XYZ|987654321|987,654,321/);
  }
});

test.each([undefined, null, 'us', 'usa', 'USD1', 'CAN', 'US ', 'US1', 'USA\n', '987654321', true])(
  'checks both country fields without echoing input %#', country => {
    invalid({ t5Slips: [slip({ box15: '1.00', foreignCountry: country })] }, 't5Slips[0].foreignCountry');
    invalid({ foreignIncome: [{ ...entry('1.00'), country }] }, 'foreignIncome[0].country');
  });

test('missing, malformed, unknown and contradictory entries', () => {
  for (const foreignIncome of [null, {}, '987654321']) invalid({ foreignIncome }, 'foreignIncome');
  invalid({ foreignIncome: Array(1) }, 'foreignIncome[0]');
  invalid({ foreignIncome: [{ ...entry(zero), '987654321': true }] }, 'foreignIncome[0]');
  for (const field of ['interest', 'dividends', 'taxPaid']) {
    for (const value of [null, undefined, -1, '-0.01', '0.001', '987654321']) {
      invalid({ foreignIncome: [{ ...entry('2.00'), [field]: value }] }, 'foreignIncome[0].' + field);
    }
  }
  for (const field of ['box15', 'box16']) {
    for (const value of [true, '-0.01', '0.001', '987654321']) {
      invalid({ t5Slips: [slip({ [field]: value })] }, 't5Slips[0].' + field);
    }
  }
  for (const foreignIncomeConditions of [null, undefined, '987654321']) {
    invalid({ foreignIncome: [entry('1.00')], foreignIncomeConditions }, 'foreignIncomeConditions');
    invalid({ t5Slips: [slip({ box15: '1.00', foreignCountry: 'GBR' })], foreignIncomeConditions }, 'foreignIncomeConditions');
  }
  invalid({ foreignIncome: [entry(zero, '0.01')] }, 'foreignIncome[0].taxPaid');
  invalid({ t5Slips: [slip({ box16: '0.01', foreignCountry: 'USA' })] }, 't5Slips[0].box16');
});

test('the largest safe income works and a cent more is an entry problem', () => {
  const max = '90071992547409.91';
  const t5 = slip({ box15: max, foreignCountry: 'USA' });
  expect(estimate({ t5Slips: [t5] }).amount('12100')).toBe(Number.MAX_SAFE_INTEGER);
  invalid({ t5Slips: [{ ...t5, box13: '0.01' }] }, 't5Slips[0].box15');
  invalid({ t5Slips: [t5], foreignIncome: [entry('0.01')] }, 't5Slips[0].box15');
  invalid({ foreignIncome: [entry(max, zero, 'USA', '0.01')] }, 'foreignIncome[0].dividends');
  invalid({ foreignIncome: [entry(max)], ...domestic('0.01') }, 't5Slips[0].box13');
  invalid({ t5Slips: [{ ...t5, box16: max }], foreignIncome: [entry('1.00', '0.01')] }, 'foreignIncome');
  invalid({ t5Slips: [{ ...t5, box18: '0.01' }] }, 'capitalGains');
});

test('every condition and the direction of both answers', () => {
  expect(FOREIGN_INCOME_QUESTION).toBe([
    'Do your foreign interest and dividends on T5 slips or without a Canadian slip meet all the conditions that apply? Check T3 amounts in the T3 question instead. Answer no if unsure. Skip this question if you have none.',
    '- Include only your own taxable interest and dividends for 2025 outside registered plans. Answer no if any of this income was from a joint account, even if you know your share.',
    '- Enter the full income before foreign tax. Enter the foreign income tax separately, including tax withheld. Enter zero if none.',
    '- Use Canadian dollars. For foreign amounts, generally use the Bank of Canada rate on the day the income arose. Use the same rate for the tax. For payments at different times, you can use the annual average where allowed.',
    '- Enter foreign income in T5 box 15 and foreign tax in box 16 only if shown on that slip. Enter income without a Canadian slip in the foreign income list. Count each amount once.',
    '- Enter the source country code in three capital letters. Use VARIOUS only for several countries on one statement. If total foreign tax paid exceeds $200, split those amounts by country using the statement notes.',
    '- The credit counts tax up to 15% of income from each investment. Enter the full tax even if it is higher. Use annual amounts for each investment.',
    '- Separate taxed and untaxed income. Split investments with tax above 15% from those below it. When splitting a T5, enter its other boxes only once.',
    '- If you paid foreign tax, include only tax you owed for 2025 on that income. Exclude tax refunded or refundable to you. Answer no if anyone else received or can recover any of that tax. The tax must have gone to the source country or one of its regional or local governments.',
    '- Answer no if you claim any expense for this income, including interest on borrowed money or investment fees. Expenses only for Canadian income are fine.',
    '- If you paid foreign tax, answer no if foreign capital gains or losses outside the T3 footnotes must enter your foreign credit calculation. Check the country where the sale took place and any treaty exemption. Ask the CRA if unsure.',
    '- If you paid foreign tax, check for interest or dividends that a treaty exempts in the source country. Answer no for such income from any country you paid tax to. If total foreign tax was $200 or less, also check countries where you paid no tax and answer no for such income there.',
    '- BrightTax leaves out the optional deduction for tax on these investments on line 23200. It does not apply to tax in T3 box 34. Check that deduction before filing.',
  ].join('\n'));
  expect(QUESTIONS.foreignIncomeTax.ask).toBe([
    'Did any of these apply in 2025? Answer yes if unsure. Ignore investments inside registered plans.',
    '- You paid foreign tax on Canadian income or on anything other than the foreign interest, dividends and T3 foreign amounts entered here.',
    '- A tax treaty exempted your foreign income in Canada, or you paid more tax than a treaty allowed.',
    '- You need a business foreign tax credit, a credit from another year or a treaty credit for tax you did not pay.',
  ].join('\n'));
});
