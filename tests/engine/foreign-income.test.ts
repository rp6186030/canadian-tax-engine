// Invented 2025 amounts. Expectations from 5000-D1 p1, T1 pp3–7, T2209 pp1–5,
// SK428 pp1–3, T2036 and T691 pp5–8. All amounts below are cents unless quoted.
import { expectMinimumTax } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { T5_OTHER_BOX_QUESTION } from '../../engine/input/sections/t5';
import { FOREIGN_INCOME_QUESTION, FOREIGN_TAX_QUESTION, TREATY_EXEMPT_QUESTION } from '../../engine/input/sections/foreignIncome';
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
const run = (changes: Fields) => calculateReturn({ ...base, foreignIncomeConditions: true, foreignTaxConditions: true, ...changes }, files);
const entry = (interest: string, taxPaid = zero, country = 'USA', dividends = zero) => ({ country, interest, dividends, taxPaid });
const slip = (fields: Fields = {}) => ({ hasOtherBoxesOrCodes: false, ...fields });
const job = (box14: string, box16: string, box18: string) => ({
  box10: 'SK', box14, box16, box16A: null, box18, box20: null, box22: zero, box24: null, box26: null,
  box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false,
});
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
  const checked = checkInput({ ...base, foreignIncomeConditions: true, foreignTaxConditions: true, ...changes });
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

test('only countries that charged tax enter the combined claim, including at $200', () => {
  // Schedule 8: (22,000 - 3,500) x 4.95% and 1% = 915.75 and 185. T2204: 22,000 x 1.64% = 360.80.
  // 26,000 - 185 = 25,815. Federal 14.5% less 14.5% of (16,129 + 1,471 + 915.75 + 360.80) = 1,006.08.
  // SK 10.5% less 10.5% of (19,491 + 915.75 + 360.80) = 529.99. The UK interest stays on 12100.
  // 1,000 / 25,815 times those taxes = 38.97 and 20.53. 1,006.08 + 529.99 - 38.97 - 20.53 = 1,476.57.
  const t4Slips = [job('22000.00', '1100.75', '360.80')];
  for (const [tax, paid, unpaid] of [['150.00', 'USA', 'GBR'], ['200.00', 'VARIOUS', 'GBR'], ['200.00', 'USA', 'VARIOUS']]) {
    const result = estimate({ t4Slips, foreignIncome: [entry(zero, tax, paid, '1000.00'), entry('3000.00', zero, unpaid)] });
    expect(result.amount('12100')).toBe(400000);
    expect(result.amount('43100', 'T2209')).toBe(15000);
    result.check('T2209', '43300', 100000, 'Net foreign non-business income (2)',
      'Lesser of $1,000.00 and net income after deductions, $25,815.00', input('foreignIncome[0].country'),
      input('foreignIncome[0].interest'), input('foreignIncome[0].dividends'), t1('23600'));
    expect(result.amount('40500')).toBe(3897);
    expect(result.amount('70', 'SK428')).toBe(2053);
    expect(minimum(result).part4[2]).toBe(100000);
    expect(result.outcome).toEqual({ kind: 'balanceOwing', amount: 147657 });
  }
});

test.each(['USA', 'VARIOUS'])('treaty exemption on either kind of entry in a country that charged tax (%s)', country => {
  // $40 dividends with $6 tax, plus $500 interest. Only non-exempt income enters 43300.
  const taxed = entry(zero, '6.00', country, '40.00');
  const taxedSlip = slip({ foreignCountry: country, box15: '40.00', box16: '6.00' });
  const bank = (treatyExempt: unknown) => ({ ...entry('500.00', zero, country), treatyExempt });
  const bankSlip = (treatyExempt: unknown) => slip({ foreignCountry: country, box15: '500.00', treatyExempt });
  for (const value of [undefined, null, '987654321']) {
    invalid({ t5Slips: [taxedSlip], foreignIncome: [bank(value)] }, 'foreignIncome[0].treatyExempt');
    invalid({ t5Slips: [bankSlip(value)], foreignIncome: [taxed] }, 't5Slips[0].treatyExempt');
  }
  invalid({ foreignIncome: [{ ...taxed, treatyExempt: true }] }, 'foreignIncome[0].treatyExempt');
  invalid({ t5Slips: [{ ...taxedSlip, treatyExempt: true }] }, 't5Slips[0].treatyExempt');
  for (const exempt of [false, true]) {
    for (const changes of [
      { t5Slips: [taxedSlip], foreignIncome: [bank(exempt)] },
      { t5Slips: [bankSlip(exempt)], foreignIncome: [taxed] },
      { t5Slips: [bankSlip(exempt), taxedSlip] },
      { foreignIncome: [taxed, bank(exempt)] },
    ]) {
      const result = estimate(changes);
      expect(result.amount('12100')).toBe(54000);
      expect(result.amount('43300', 'T2209')).toBe(exempt ? 4000 : 54000);
      // T691 Part 4 row 2 specifically asks for income on which tax was paid.
      expect(minimum(result).part4[2]).toBe(4000);
    }
  }
  expect(estimate({ t5Slips: [taxedSlip, slip({ box15: zero, foreignCountry: country })],
    foreignIncome: [entry(zero, zero, country)] }).amount('43300', 'T2209')).toBe(4000);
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

test('T2209 note 3 subtracts net capital losses claimed on 25300 from both credit denominators', () => {
  // Schedule 3: (9,000 - 4,000 - 10) / 2 = 2,495. Schedule 8: 51,500 x 4.95% and 1% = 2,549.25 and 515.
  // 23600 = 55,000 + 1,000 + 2,495 - 515 = 57,980. Note 3 deducts 2,000, leaving 55,980.
  // Federal: 14.5% of 55,980 less 14.5% of (16,129 + 1,471 + 2,549.25 + 902) = 5,064.67.
  // SK: 5,613.62 + 12.5% of (55,980 - 53,463) less 10.5% of (19,491 + 2,549.25 + 902) = 3,519.31.
  // Multiply each by 1,000 / 55,980. T2036 takes the lesser of 62.87 and 150 - 90.47 = 59.53.
  const { amount, check, outcome } = estimate({
    t4Slips: [job('55000.00', '3064.25', '902.00')], foreignIncome: [entry('1000.00', '150.00')],
    capitalGains: { meetsConditions: true, dispositions: [
      { type: 'shares', proceeds: '9000.00', adjustedCostBase: '4000.00', outlaysAndExpenses: '10.00' },
    ] },
    netCapitalLosses: { claimed: '2000.00', available: '2000.00', meetsConditions: true },
  });
  expect(amount('25300')).toBe(200000);
  check('T2209', '2', 9047, 'Line 2', '$1,000.00 divided by ($57,980.00 minus $2,000.00) times $5,064.67',
    fed('43300'), t1('23600'), t1('25300'), t1('42900'));
  check('T2036', '4', 6287, 'Line 4', '$1,000.00 divided by ($57,980.00 minus $2,000.00) times $3,519.31',
    fed('43300'), t1('23600'), t1('25300'), prior('SK428', '69'));
  expect(amount('40500')).toBe(9047);
  expect(amount('70', 'SK428')).toBe(5953);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 843398 });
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
  check('T2209', '3', 470402, 'Federal non-business foreign tax credit',
    'Lesser of $7,650.00 and $4,911.29, limited to line 42900, $4,704.02', fed('43100'), fed('2'), t1('42900'));
  expect(amount('2', 'T2036')).toBe(470402);
  expect(amount('3', 'T2036')).toBe(294598);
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
  const first = estimate({ foreignIncome: [entry('1000.00', '175.00'), { ...entry('300.00'), treatyExempt: true }] });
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
  expectMinimumTax(run(near('27')), 1);
});

test('old entries, blank boxes and false conditions on zero income', () => {
  const old: Fields = { ...base };
  delete old.foreignIncome;
  delete old.foreignIncomeConditions;
  delete old.foreignTaxConditions;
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
  blocked({ t5Slips: [{ ...t5, box23: '2' }], jointInvestmentConditions: false }, 'JOINT_INVESTMENT_CONDITIONS');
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

test('tax conditions apply only to positive tax, including on a T5', () => {
  for (const changes of [{ foreignIncome: [entry('40.00', '6.00')] },
    { t5Slips: [slip({ box15: '40.00', box16: '6.00', foreignCountry: 'VARIOUS' })] }]) {
    for (const foreignTaxConditions of [undefined, null, '987654321']) {
      invalid({ ...changes, foreignTaxConditions }, 'foreignTaxConditions');
    }
    for (const field of ['foreignIncomeConditions', 'foreignTaxConditions']) {
      expect(run({ ...changes, [field]: false })).toEqual({ status: 'unsupported', reasons: [{
        code: 'FOREIGN_INCOME_CONDITIONS', field, cra: 'T1 line 12100 and Form T2209',
        message: 'Check the conditions in the foreign income questions. Expenses for foreign income and foreign gains or losses outside the T3 footnotes that affect the credit need a separate calculation.',
      }] });
    }
  }
  for (const foreignTaxConditions of [undefined, null, false]) {
    expect(estimate({ foreignIncome: [entry('500.00')], foreignTaxConditions }).amount('12100')).toBe(50000);
    expect(estimate({ t5Slips: [slip({ box15: '500.00', box16: zero, foreignCountry: 'USA' })],
      foreignTaxConditions }).amount('12100')).toBe(50000);
    expect(run({ foreignIncome: [entry(zero)], foreignIncomeConditions: false, foreignTaxConditions })).toEqual(run({}));
  }
  expect(run({ t5Slips: [slip({ box15: '40.00', box16: '6.00' })] })).toEqual({
    status: 'invalid', problems: [{ field: 't5Slips[0].foreignCountry',
      message: 'Enter a foreign country code in three capital letters. Enter VARIOUS if the statement covers several countries or does not name the country.' }],
  });
});

test('a joint account without a T5 can report a share of interest and tax', () => {
  const joint = estimate({ foreignIncome: [entry('500.00', '10.00', 'GBR')] });
  expect(joint.amount('12100')).toBe(50000);
  expect(joint.amount('43100', 'T2209')).toBe(1000);
  expect(joint.checklist).toContainEqual({ code: 'JOINT_INTEREST_SHARE', field: 'foreignIncome[0].interest', cra: null,
    message: 'For a joint account or investment, enter only your share, generally based on how much you contributed.' });
  const dividends = { foreignIncome: [entry(zero, '6.00', 'USA', '40.00')] };
  expect(estimate(dividends).checklist.map(x => x.code)).not.toContain('JOINT_INTEREST_SHARE');
  blocked({ ...dividends, questions: { ...questions, sharedDividends: true } }, 'SHARED_DIVIDENDS');
});

test('the currency message leads to a converted T5, including one without a country', () => {
  const converted = slip({ box15: '40.00', box16: '6.00', foreignCountry: 'VARIOUS' });
  expect(run({ t5Slips: [{ ...converted, box27: 'USD' }] })).toEqual({ status: 'unsupported', reasons: [{
    field: 't5Slips[0].box27', code: 'T5_FOREIGN_CURRENCY', cra: 'T5 box 27',
    message: 'This slip is in a foreign currency. Convert each amount to Canadian dollars, generally at the Bank of Canada rate for the day the income arose. For several payments in the year, you can use the annual average rate. Then enter the converted amounts and leave box 27 blank.',
  }] });
  const answer = estimate({ t5Slips: [converted] });
  expect(answer.amount('12100')).toBe(4000);
  expect(answer.amount('43100', 'T2209')).toBe(600);
});

test('a share gain exempt in the US stays on Schedule 3 and out of the foreign credit', () => {
  // Schedule 3: half of 2,000 - 1,000 goes on 12700. Only the $40 dividend enters 43300.
  const answer = estimate({ foreignIncome: [entry(zero, '6.00', 'USA', '40.00')],
    capitalGains: { meetsConditions: true, dispositions: [
      { type: 'shares', proceeds: '2000.00', adjustedCostBase: '1000.00', outlaysAndExpenses: zero },
    ] } });
  expect(answer.amount('12700')).toBe(50000);
  expect(answer.amount('43300', 'T2209')).toBe(4000);
});

test('every condition and the direction of both answers', () => {
  expect(FOREIGN_INCOME_QUESTION).toBe([
    'Is all of this true for your foreign interest and dividends on T5 slips or without a Canadian slip? Answer no if unsure. Skip this if you have none. Check T3 income in the T3 question.',
    '- It is your own 2025 income from outside registered plans such as an RRSP or TFSA. For joint investments, enter your share only of the income and foreign tax, with or without a T5.',
    '- You entered each amount once, in Canadian dollars and before foreign tax. Generally use the Bank of Canada rate on the day the income arose, and the same rate for the tax. For several payments in the year, you can use the annual average rate.',
    '- You are not claiming any expense for earning this income, such as interest on borrowed money or investment fees.',
  ].join('\n'));
  expect(FOREIGN_TAX_QUESTION).toBe([
    'You entered foreign tax from a T5 or without a Canadian slip. Is all of this true for it? Answer no if unsure.',
    '- The country the income came from, or one of its regional or local governments, charged the tax on this income.',
    '- You left out any tax that was or can be refunded to you, and any tax above the limit in the tax treaty. For U.S. dividends, the limit is generally 15%. Nobody else received or can recover any of the tax you entered.',
    '- If any one investment was charged more than 15%, you entered it on its own line.',
    '- Each line has only taxed income or only untaxed income. Enter income that had no foreign tax, such as interest from a U.S. bank account, on its own line, even if it came from the same country as taxed income. If a T5 mixes them, enter it as two slips and enter its other boxes only once.',
    '- You entered income from different countries on separate lines. If one statement covers several countries or does not name the country, you can enter VARIOUS while your total foreign tax, including T3 box 34, is $200 or less. Count tax from all slips and investments and the pension tax that counts for your Canadian credit.',
    '- Leave out gains reported in T3 footnotes for this point. You did not sell investments in a country that charged this tax, or a tax treaty exempts any gain on them there. The Canada–U.S. treaty generally does this for shares sold on a U.S. stock exchange. It does not cover U.S. real estate interests.',
  ].join('\n'));
  expect(TREATY_EXEMPT_QUESTION).toBe(
    'Does a tax treaty exempt this income from tax in the country it came from? Interest from a U.S. bank account is generally exempt there. Its income still counts on your Canadian return. If unsure, check with the CRA before answering.');
  expect(T5_OTHER_BOX_QUESTION).toBe(
    'Does this slip show any box or code with something in it that you have not entered here? Ignore your SIN (box 22), the transit number (box 28) and your account number (box 29). Also ignore box 27 if you converted every amount to Canadian dollars.');
  expect(QUESTIONS.foreignIncomeTax.message).toBe(
    'Foreign tax on other income, treaty exemptions outside the foreign pension entries, business credits, carryovers and tax deemed paid need a separate review.');
  expect(QUESTIONS.foreignIncomeTax.ask).toBe([
    'Did any of these apply in 2025? Answer yes if unsure. Ignore investments inside registered plans.',
    '- You paid foreign tax on Canadian income or on anything other than the foreign pensions, interest, dividends and T3 foreign amounts entered here. Count T5013 box 135 as foreign interest and dividends.',
    '- A treaty exempted any of your foreign income from Canadian tax. Leave out the foreign pension treaty deduction calculated here.',
    '- You need a business foreign tax credit, a credit from another year or a treaty credit for tax you did not pay.',
  ].join('\n'));
});
