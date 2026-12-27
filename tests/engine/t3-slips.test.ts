// Invented entries. Expected cents worked from the 2025 forms in docs/t3-slips-2025.md.
import { expectMinimumTax } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { foreignTotals } from '../../engine/federal/foreign-income';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { T3_OTHER_BOX_QUESTION, t3ConditionsQuestion } from '../../engine/input/sections/t3';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
type Fields = Record<string, unknown>;
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, t3Conditions: true, foreignTaxConditions: true };
const zero = '0.00';
const slip = (values: Fields = {}) => ({ hasOtherBoxesOrCodes: false, ...values });
const one = (values: Fields) => ({ t3Slips: [slip(values)] });
const sale = (adjustedCostBase: string) => ({ capitalGains: { meetsConditions: true,
  dispositions: [{ type: 'shares', proceeds: zero, adjustedCostBase, outlaysAndExpenses: zero }] } });
const run = (changes: Fields) => calculateReturn({ ...base, ...changes }, files);
const ref = (form: FormId, line: string, part?: string) => ({ form, line, ...(part ? { part } : {}) });
const input = (name: string) => ({ kind: 'input', name });
const box = (key: string, index = 0) => input(`t3Slips[${index}].${key}`);
const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
const prior = (form: FormId, line: string, part?: string) => ({ kind: 'line', ref: ref(form, line, part) });
const div = 'Lines 12000 and 12010 worksheet';
const credit = 'Line 40425 worksheet';
const interest = 'Line 12100 worksheet';
function estimate(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1', part?: string) => moneyAt(answer.result, ref(form, line, part));
  const check = (form: FormId, part: string | undefined, line: string, value: number, label: string, working: string, ...basis: object[]) =>
    expect(answer.result.lines).toContainEqual({ ref: ref(form, line, part), label, value: { kind: 'money', amount: value }, working, basis });
  const minimum = () => {
    const checked = checkInput({ ...base, ...changes });
    if (checked.status !== 'supported') throw new Error(checked.status);
    const draft = createDraft(2025);
    draft.lines.push(...answer.result.lines);
    const foreign = foreignTotals(checked.input);
    return checkMinimumTax(draft, files.federal, false, foreign.income, foreign.nonTaxableGains);
  };
  return { ...answer, amount, check, minimum };
}
function invalid(changes: Fields, field: string) {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
  expect(JSON.stringify(answer)).not.toContain('PrivateText');
}
function blocked(changes: Fields, code: string) {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'unsupported', reasons: expect.arrayContaining([expect.objectContaining({ code })]) });
  expect(JSON.stringify(answer)).not.toContain('987654321');
}

const other = { box23: '100.00', box32: '115.00', box39: '10.38' };
const eligible = { box49: '100.00', box50: '138.00', box51: '20.73' };
const fund = { ...other, ...eligible, box21: '2000.00', box25: '900.00', box26: '47847.00', box34: '175.00',
  foreignCapitalGains: '100.00', foreignCountry: 'VARIOUS', box42: '-5.00' };

test('all supported boxes through the worksheets, T1, SK428 and final payment', () => {
  // T1 p3: 115 + 138 + 900 + 1,000 + 47,847 = 50,000. The footnote is already in 1,000.
  // T1 pp5–7: 7,250 - round(16,129 x 14.5%) = 4,911.29 before the two slip credits.
  // SK428: 5,250 - round(19,491 x 10.5%) - round(115 x 2.519%) - round(138 x 11%) = 3,185.36.
  // T2209 and T2036: 2% of 4,911.29 and 3,185.36 = 98.23 and 63.71, below the $175 paid.
  // 4,911.29 - 31.11 - 98.23 + 3,185.36 - 63.71 = 7,903.60. Paying 8,000 leaves 96.40.
  const { check, amount, outcome, checklist, minimum } = estimate(one(fund));
  check('5000-D1', div, '1', 11500, 'Box 32 of all T3 slips', 'Sum of slips: $115.00', box('box32'));
  check('5000-D1', div, '6', 25300, 'Boxes 32 and 50 of all T3 slips', 'Sum of slips: $115.00 + $138.00', box('box32'), box('box50'));
  check('5000-D1', credit, '1', 3111, 'Boxes 39 and 51 of all T3 slips', 'Sum of slips: $10.38 + $20.73', box('box39'), box('box51'));
  check('5000-D1', interest, '1', 90000, 'Box 25 of all T3 slips', 'Sum of slips: $900.00', box('box25'));
  check('Schedule 3', undefined, '17600', 200000, 'Capital gains or losses from your T3 slips', 'T3 box 21 amounts: $2,000.00', box('box21'));
  check('T1', undefined, '13000', 4784700, 'Other income (specify):', 'Sum of slips: $47,847.00', box('box26'));
  const fields = [box('foreignCountry'), box('box25'), box('foreignCapitalGains')];
  check('T2209', undefined, '43100', 17500, 'Non-business income tax paid to a foreign country (1)',
    'T3 box 34: $175.00', ...fields, box('box34'), rate('foreignTaxCountryThreshold'));
  check('T2209', undefined, '43300', 100000, 'Net foreign non-business income (2)',
    'Lesser of $1,000.00 and net income after deductions, $50,000.00', ...fields, prior('T1', '23600'));
  expect(['12010', '12000', '12100', '12700', '15000', '40425', '40500'].map(x => amount(x)))
    .toEqual([11500, 25300, 90000, 100000, 5000000, 3111, 9823]);
  expect(['61520', '69', '70'].map(x => amount(x, 'SK428'))).toEqual([1808, 318536, 6371]);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 790360 });
  expect(estimate({ ...one(fund), taxInstalments: '8000.00' }).outcome).toEqual({ kind: 'refund', amount: 9640 });
  expect(checklist.some(x => x.message.includes('23200'))).toBe(false);
  // T691 p5 removes 13.0435% of 115 and 27.5362% of 138. Part 4 adds the
  // $100 non-taxable foreign part. $1,100 x 20.5%, $175 x 66.6666%.
  const amt = minimum();
  expect(amt.part1).toMatchObject({ 15: 200000, 21: 100000, 23: 100000, 84: 1500, 85: 3800, 93: 5094700 });
  expect(amt.part2[3]).toBe(3111);
  expect(amt.part3[7]).toBe(9823);
  expect(amt.part4).toEqual({ 1: 0, 2: 100000, 3: 10000, 4: 110000, 6: 22550, 7: 11667, 8: 0, 9: 11667, 10: 11667, 11: 11667 });
});

test('three T3 slips, one T5, direct holdings and a sale use the same printed totals', () => {
  // Schedule 3: -5 + 1 + 2 + 3 = 1. D1: 115 + 138 + 115, credits 10.38 + 20.73 + 10.38.
  // 12100 = 100 + 200 + 300. T2209 = full $20 + min(40,30) + min(60,45).
  const { check, amount, checklist } = estimate({ ...sale('5.00'), foreignIncomeConditions: true,
    t3Slips: [slip({ ...other, box21: '2.00' }), slip({ box21: '3.00', box25: '100.00', box34: '20.00', foreignCountry: 'USA' }), slip(eligible)],
    t5Slips: [slip({ box10: '100.00', box11: '115.00', box12: '10.38', box18: '1.00', box15: '200.00', box16: '40.00', foreignCountry: 'USA' })],
    foreignIncome: [{ country: 'USA', interest: '300.00', dividends: zero, taxPaid: '60.00' }] });
  check('Schedule 3', undefined, '17600', 500, 'Capital gains or losses from your T3 slips',
    'T3 box 21 amounts: $2.00 + $3.00', box('box21'), box('box21', 1));
  check('5000-D1', div, '10', 36800, 'Add lines 6 to 9. Enter this amount on line 12000 of your return.',
    '$253.00 + $115.00. Any other line in this total is blank', prior('5000-D1', '6', div), prior('5000-D1', '8', div));
  check('T2209', undefined, '43100', 9500, 'Non-business income tax paid to a foreign country (1)',
    'T3 box 34: $20.00 + Lesser of $40.00 and 15% of $200.00 + Lesser of $60.00 and 15% of $300.00',
    box('foreignCountry', 1), box('box25', 1), input('t5Slips[0].foreignCountry'), input('t5Slips[0].box15'),
    input('foreignIncome[0].country'), input('foreignIncome[0].interest'), input('foreignIncome[0].dividends'),
    box('box34', 1), input('t5Slips[0].box16'), input('foreignIncome[0].taxPaid'), rate('foreignPropertyTaxRate'), rate('foreignTaxCountryThreshold'));
  expect(['12010', '12000', '12100', '12700', '40425'].map(x => amount(x))).toEqual([23000, 36800, 60000, 50, 4149]);
  expect(checklist).toContainEqual({ code: 'FOREIGN_TAX_UNUSED', field: 'foreignIncome', cra: 'T1 line 23200 and Form T2209',
    message: 'Some foreign tax was left out of your credits. Check whether you can deduct any unused tax from T5 slips or direct investments on line 23200. Exclude tax in T3 box 34. BrightTax did not claim this deduction.' });
});

test('optional keys, blanks, printed zeros and negative cost adjustments', () => {
  const old: Fields = { ...base };
  delete old.t3Slips;
  delete old.t3Conditions;
  const empty = calculateReturn(old, files);
  expect(empty.status).toBe('estimate');
  expect(run({ t3Conditions: false })).toEqual(empty);
  const keys = ['box21', 'box23', 'box25', 'box26', 'box32', 'box34', 'box39', 'box42', 'box49', 'box50', 'box51', 'foreignCapitalGains'];
  const all = (value: unknown) => one(Object.fromEntries(keys.map(key => [key, value])));
  expect(run({ ...all(null), t3Conditions: false })).toEqual(empty);
  const printed = estimate({ ...all(zero), t3Conditions: false, foreignIncomeConditions: false, birthYear: 2008 });
  for (const line of ['12010', '12000', '12100', '13000', '40425']) expect(printed.amount(line)).toBe(0);
  expect(printed.amount('17600', 'Schedule 3')).toBe(0);
  expect(printed.result.lines.some(x => x.ref.form === 'T2209' || x.ref.line === '12700')).toBe(false);
  expect(printed.checklist.some(x => x.code === 'T3_COST_BASE')).toBe(false);
  for (const box42 of ['-0.01', '0.01']) {
    const answer = estimate(one({ box42 }));
    expect(answer.result).toEqual(estimate({}).result);
    expect(answer.checklist).toContainEqual({ field: 't3Slips[0].box42', code: 'T3_COST_BASE', cra: null,
      message: 'Check the adjusted cost base of these units against the T3 notes before reporting a sale. Subtract a positive box 42 amount or add the size of a negative amount, once only. Keep the adjusted cost for a later sale. If it went below zero, you have a gain to report this year.' });
    blocked({ ...one({ box42 }), t3Conditions: false }, 'T3_CONDITIONS');
  }
});

test.each([22, 24, 30, 31, 33, 35, 37, 38, 40, 41, 43, 45, 46, 47, 48, 55, 57])('T3 box %i stops only for a non-zero amount', number => {
  const key = 'box' + number;
  for (const value of [null, zero]) expect(run({ ...one({ [key]: value }), t3Conditions: false })).toEqual(run({}));
  const answer = run(one({ [key]: number === 37 ? '-987654321.00' : '987654321.00' }));
  expect(answer).toEqual({ status: 'unsupported', reasons: [{ code: 'T3_BOX_' + number, field: 't3Slips[0].' + key,
    cra: 'T3 box ' + number, message: expect.stringContaining('T3 box ' + number) }] });
  expect(JSON.stringify(answer)).not.toContain('987654321');
});

test('incorrect types, missing answers, identifiers and income without a country', () => {
  invalid({ t3Slips: null }, 't3Slips');
  invalid({ t3Slips: new Array(1) }, 't3Slips[0]');
  invalid({ t3Slips: [{}] }, 't3Slips[0].hasOtherBoxesOrCodes');
  invalid({ ...one({ box26: '1.00' }), t3Conditions: undefined }, 't3Conditions');
  invalid({ t3Conditions: 'PrivateText' }, 't3Conditions');
  for (const key of ['box12', 'box14', 'box99']) invalid(one({ [key]: 'PrivateText' }), 't3Slips[0].' + key);
  invalid(one({ PrivateText: 'PrivateText' }), 't3Slips[0]');
  for (const key of ['box21', 'box23', 'box25', 'box26', 'box32', 'box34', 'box39', 'box49', 'box50', 'box51', 'foreignCapitalGains']) {
    invalid(one({ [key]: '-0.01' }), 't3Slips[0].' + key);
  }
  invalid(one({ box42: '-0.001' }), 't3Slips[0].box42');
  invalid(one({ box26: 10 }), 't3Slips[0].box26');
  for (const foreignCountry of [undefined, null, 'usa', 'CAN', 'PrivateText', 'US', 123]) {
    invalid(one({ box25: '1.00', foreignCountry }), 't3Slips[0].foreignCountry');
  }
  invalid(one({ box21: '1.00', foreignCapitalGains: '0.50' }), 't3Slips[0].foreignCountry');
  invalid(one({ box34: '0.01', foreignCountry: 'USA' }), 't3Slips[0].box34');
  blocked(one({ hasOtherBoxesOrCodes: true }), 'T3_OTHER_BOX');
  blocked({ ...one({ box26: '987654321.00' }), t3Conditions: false }, 'T3_CONDITIONS');
  for (const id of ['dividends', 'otherInvestmentIncome', 'foreignIncomeTax', 'capitalGains'] as const) {
    blocked({ ...one(fund), questions: { ...questions, [id]: true } }, QUESTIONS[id].code);
  }
});

test.each([['box23', 'box32', 'box39'], ['box49', 'box50', 'box51']])('check the whole %s group without repricing it', (a, t, c) => {
  const group = { [a]: '100.00', [t]: a === 'box23' ? '115.01' : '137.99', [c]: a === 'box23' ? '10.39' : '20.72' };
  for (const field of [a, t, c]) invalid(one({ ...group, [field]: null }), 't3Slips[0].' + field);
  for (const value of [zero, '99.99', '200.01']) invalid(one({ ...group, [t]: value }), 't3Slips[0].' + t);
  invalid(one({ ...group, [a]: zero }), 't3Slips[0].' + t);
  invalid(one({ ...group, [t]: '101.00', [c]: '1.01' }), 't3Slips[0].' + c);
  // Issuer rounding stands, including a one-cent payment with no gross-up or credit.
  const answer = estimate({ ...one(group), birthYear: 2007 });
  expect(answer.amount('12000')).toBe(a === 'box23' ? 11501 : 13799);
  expect(answer.amount('40425')).toBe(a === 'box23' ? 1039 : 2072);
  expect(estimate(one({ [a]: '0.01', [t]: '0.01', [c]: zero })).amount('40425')).toBe(0);
  blocked({ ...one(group), birthYear: 2008 }, 'DIVIDENDS_UNDER_18');
  expect(estimate({ ...one({ box26: '1.00' }), birthYear: 2008 }).amount('13000')).toBe(100);
});

test('footnote already taxable, with a cent of rounding tolerance and no second inclusion', () => {
  // T4013 box 21: $10 x 50% = $5. T2209 gets the printed amount, not half of it.
  const note = (foreignCapitalGains: string, box21 = '10.00') => one({ box21, foreignCapitalGains, foreignCountry: 'USA',
    box34: '1.00', box26: '100.00' });
  for (const [value, cents] of [['4.99', 499], ['5.00', 500], ['5.01', 501]] as const) {
    const { result, amount } = estimate(note(value));
    expect(amount('43300', 'T2209')).toBe(cents);
    expect(amount('15000')).toBe(10500);
    expect(result.lines.some(x => x.ref.line === '12100')).toBe(false);
  }
  invalid(note('5.02'), 't3Slips[0].foreignCapitalGains');
  invalid(note('0.01', zero), 't3Slips[0].foreignCapitalGains');
  invalid(note('0.02', '0.01'), 't3Slips[0].foreignCapitalGains');
  const noTax = estimate(one({ box25: '1.00', foreignCountry: 'USA' }));
  expect(noTax.amount('12100')).toBe(100);
  expect(noTax.result.lines.some(x => x.ref.form === 'T2209')).toBe(false);
});

test('T2209 and T2036 use tax before credits to test the $200 boundary', () => {
  const income = (box34: string, foreignCountry = 'VARIOUS') => slip({ box25: '1000.00', box34, foreignCountry });
  // T3 is not capped at $150.00. At $200.01, even a penny on another slip forces a split.
  for (const [tax, cents] of [['149.99', 14999], ['150.00', 15000], ['150.01', 15001], ['200.00', 20000]] as const) {
    expect(estimate({ t3Slips: [income(tax)] }).amount('43100', 'T2209')).toBe(cents);
  }
  expect(run({ t3Slips: [income('200.00'), income('0.01', 'USA')] })).toEqual({ status: 'unsupported', reasons: [{
    field: 't3Slips[0].foreignCountry', code: 'FOREIGN_COUNTRY_SPLIT', cra: 'Forms T2209 and T2036',
    message: 'Your total foreign tax is more than $200.00, so Form T2209 needs the income and tax for each country. Enter one line for each country instead of VARIOUS. If your slip does not show the countries, ask the fund company or payer.',
  }] });
  const { amount } = estimate({ t3Slips: [income('200.00', 'USA'), income('0.01', 'GBR')] });
  expect(amount('43100', 'T2209', 'Country 1')).toBe(20000);
  expect(amount('1', 'T2036', 'Country 2')).toBe(1);
});

test('T3 questions cover the ordinary case, conditional checks and what to do when unsure', () => {
  const question = (values: Fields) => {
    const checked = checkInput({ ...base, ...one(values) });
    if (checked.status !== 'supported') throw new Error(checked.status);
    return t3ConditionsQuestion(checked.input.t3Slips);
  };
  const ordinary = [
    'Are these your own 2025 T3 slips from Canadian mutual funds, exchange-traded funds or other Canadian investment trusts? Answer yes only if all these points are true. Answer no if unsure.',
    '- Each slip is in your name alone or with the other owners. You held the units outside a registered plan. For a joint T3, enter your share only of every amount.',
    '- None came from an estate, a family trust or a trust linked to a business that you or a relative own or take part in.',
    '- You used only the latest valid slips. You entered each amount once in Canadian dollars. Do not add reinvested distributions again if they are already on the slip.',
  ];
  const gain = '- Enter box 21 only on the T3. For foreign gains, enter your share of the taxable amount in the footnote. It is already half the foreign gain. Do not halve it again.';
  const cost = '- Box 42 did not bring the cost of your units below zero in 2025. If you sold any of them, you first adjusted their cost using box 42 from every year you owned them.';
  const foreign = [
    '- Enter the source country in three capital letters. You are not claiming expenses for this foreign income, such as fees or loan interest.',
    '- Use VARIOUS for several countries or an unnamed country while your total foreign tax is $200 or less. Count tax from all slips and investments and the pension tax that counts for your Canadian credit. Above that, ask the fund company for the income and tax for each country and enter one line for each. If box 21 has a foreign gain footnote, put each country’s share of box 21 on its line. Enter everything else on the slip only once.',
  ];
  expect(question(eligible)).toBe(ordinary.join('\n'));
  expect(question({ box21: '1.00' })).toBe([...ordinary, gain].join('\n'));
  expect(question({ box25: '1.00', foreignCountry: 'USA' })).toBe([...ordinary, ...foreign].join('\n'));
  const held = { ...eligible, box21: '1.00', box42: '12.00' };
  expect(question(held)).toBe([...ordinary, gain, cost].join('\n'));
  expect(estimate(one(held)).checklist.some(x => x.code === 'T3_COST_BASE')).toBe(true);
  expect(question(fund)).toBe([...ordinary, gain,
    '- Box 26 has no special instructions for rental or self-employment income.',
    cost,
    ...foreign,
    '- Outside registered plans, you did not sell anything on a stock exchange outside Canada and the United States in 2025.',
  ].join('\n'));
  expect(T3_OTHER_BOX_QUESTION).toBe('Does this T3 have any other amount, code or special instruction you have not covered here? Ignore identification and account numbers, dates, and the usual codes for an original or amended slip issued to you alone or jointly. Answer yes if unsure.');
});

test('T691 Part 4 row 3 follows the last cent left after Schedule 3 losses', () => {
  // Box 21 is $100, all foreign. At $99.98 loss, 19700 is 2 cents, 12700 is
  // 1 cent and Part 1 row 23 leaves 1 cent for 67940. A further cent of loss
  // leaves the same rounded 12700 but nothing on row 23. A net loss also gives zero.
  for (const [loss, gain, cap] of [['99.98', 2, 1], ['99.99', 1, 0], ['100.00', 0, 0], ['100.01', -1, 0]] as const) {
    const answer = estimate({ ...sale(loss), ...one({ box21: '100.00', foreignCapitalGains: '50.00',
      box34: '20.00', foreignCountry: 'USA', box26: '100.00' }) });
    expect(answer.amount('19700', 'Schedule 3')).toBe(gain);
    expect(answer.amount('43300', 'T2209')).toBe(5000);
    const amt = answer.minimum();
    expect(amt.part1[23]).toBe(cap);
    expect(amt.part4).toMatchObject({ 2: 5000, 3: cap, 4: 5000 + cap, 6: 1025, 7: 1333, 10: 1025 });
  }
  // No loss: ($50 + $50) x 20.5% = $20.50. The $13.33 tax limit now binds.
  expect(estimate(one({ box21: '100.00', foreignCapitalGains: '50.00', box34: '20.00', foreignCountry: 'USA' }))
    .minimum().part4).toMatchObject({ 3: 5000, 6: 2050, 10: 1333 });
});

test('T3 gains alone or with dividends and foreign tax can put minimum tax one cent above regular tax', () => {
  // Let G be 17600. T1 p5: 20,081.25 + 26% x (round(G/2) + 1,153 - 114,750).
  // Subtract 2,338.71 basic, 31.11 dividend and 175 foreign credits. T691:
  // (G + 1,100 - 177,882) x 20.5% - 1,169.36 - max(175,116.67).
  // .04: 32,350.07 vs 32,350.06. .09: equal. .10: 32,350.07 vs 32,350.08.
  const near = (box21: string) => one({ ...fund, box26: null, box21 });
  for (const [gain, minimum] of [['341145.04', 3235006], ['341145.09', 3235007]] as const) {
    const check = estimate(near(gain)).minimum();
    expect(check.part5).toMatchObject({ 2: 17500, 3: minimum, 4: 3235007, 11: 0 });
  }
  expectMinimumTax(run(near('341145.10')), 1);
  // Without dividends or foreign income the same columns give 32,181.58 vs
  // 32,181.58 at 340,569.53 and 32,181.58 vs 32,181.59 at 340,569.54.
  expect(estimate(one({ box21: '340569.53' })).minimum().part5).toMatchObject({ 3: 3218158, 4: 3218158, 11: 0 });
  expectMinimumTax(run(one({ box21: '340569.54' })), 1);
});

test('taxable dividends reach OAS repayment and the age amount', () => {
  // D1 pp2,4: 9,000 + 85,316 + 138 = 94,454. Repay (94,454 - 93,454) x 15%.
  // 9,028 - (94,304 - 45,522) x 15% = 1,710.70.
  const { amount } = estimate({ ...one({ ...eligible, box26: '85316.00' }), birthYear: 1958,
    t4aOas: { box18: '9000.00', box20: null, box21: null, box22: null } });
  expect(['23400', '23500', '42200', '23600', '30100'].map(x => amount(x))).toEqual([9445400, 15000, 15000, 9430400, 171070]);
});

test('T3 amounts change Schedule 6 adjusted income but not working income', () => {
  // Schedule 6 pp2–4. Wages 20,000 plus 115 dividend, 1,000 taxable gain and
  // 8,885 other income. 1,633 - (30,000 - 26,855) x 15% = 1,161.25.
  const { amount } = estimate({ ...one({ ...other, box21: '2000.00', box26: '8885.00' }),
    t4Slips: [slip({ box10: 'SK', box14: '20000.00', box16: null, box16A: null, box18: null, box20: null, box22: null,
      box24: zero, box26: zero, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null })],
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true,
      advancedBasic: zero, advancedDisability: zero } });
  expect(amount('5', 'Schedule 6')).toBe(2000000);
  expect(amount('15', 'Schedule 6')).toBe(3000000);
  expect(amount('45300')).toBe(116125);
});

test('partner credits and Canadian borrowing costs reduce the tax available on foreign income', () => {
  // Deduct $100 domestic interest to reach $50,000. Partner has no income.
  // Federal 7,250 - round(32,258 x 14.5%) = 2,572.59. SK 5,250 - round(38,982 x 10.5%) = 1,156.89.
  // 2% of these limits the two credits to $51.45 and $23.14. T691 adds back $50.
  const claim = { ...one({ box26: '49100.00', box25: '1000.00', box34: '150.00', foreignCountry: 'USA' }),
    maritalStatus: 'married', partner: { netIncome: zero, meetsConditions: true, claimPartnerAmount: true },
    investmentExpenses: { interestExpenses: '100.00', carryingCharges: zero, otherExpenses: zero, meetsConditions: true } };
  const { amount, minimum } = estimate(claim);
  expect(amount('40500')).toBe(5145);
  expect(amount('70', 'SK428')).toBe(2314);
  expect(minimum().part1).toMatchObject({ 68: 10000, 80: 5000 });
  blocked({ ...claim, investmentExpenses: { ...claim.investmentExpenses, meetsConditions: false } }, 'INVESTMENT_EXPENSES_CONDITIONS_NOT_MET');
  blocked({ ...claim, t3Conditions: false }, 'T3_CONDITIONS');
});

test('a cent above the safe range returns a field error, including when a loss hides a subtotal', () => {
  const max = '90071992547409.91';
  const penny = '0.01';
  // Representation bounds only. Exactly MAX_SAFE_INTEGER cents fits on 13000.
  expect(estimate(one({ box26: max })).amount('15000')).toBe(Number.MAX_SAFE_INTEGER);
  invalid({ t3Slips: [slip({ box26: max }), slip({ box26: penny })] }, 't3Slips[1].box26');
  invalid({ ...one({ box21: penny, box26: max }) }, 't3Slips[0].box26');
  invalid(one({ box25: max, foreignCountry: 'USA', box26: penny }), 't3Slips[0].box26');
  invalid({ t3Slips: [slip({ box21: max }), slip({ box21: penny })], ...sale('1.00') }, 't3Slips');
  invalid({ ...one({ box21: max }), t5Slips: [slip({ box18: penny })] }, 't3Slips');
  invalid({ t3Slips: [slip({ box25: '1.00', box34: max, foreignCountry: 'USA' })],
    t5Slips: [slip({ box15: '1.00', box16: penny, foreignCountry: 'USA' })], foreignIncomeConditions: true }, 'foreignIncome');
  invalid({ ...one({ box21: '2.00', foreignCapitalGains: '1.00', box25: max, foreignCountry: 'USA' }),
    ...sale('2.00') }, 't3Slips[0].foreignCapitalGains');
  invalid({ t3Slips: [slip({ box23: max, box32: max, box39: zero }),
    slip({ box49: penny, box50: penny, box51: zero })] }, 't3Slips[1].box50');
});

test('a tiny box 34 needs neither a T5 tax answer nor a separate foreign income answer', () => {
  const foreign = { box25: '1000.00', foreignCountry: 'USA' };
  for (const foreignTaxConditions of [null, undefined, false]) {
    const answer = estimate({ ...one(foreign), foreignIncomeConditions: null, foreignTaxConditions });
    expect(answer.amount('12100')).toBe(100000);
    expect(answer.result.lines.some(x => x.ref.form === 'T2209')).toBe(false);
  }
  // T3 p3: all $1.23 reaches 43100. Tax on a T5 or direct holding still needs confirmation.
  const taxed = one({ ...foreign, box34: '1.23' });
  for (const foreignTaxConditions of [undefined, null, false]) {
    const answer = estimate({ ...taxed, foreignIncomeConditions: null, foreignTaxConditions });
    expect(answer.amount('43100', 'T2209')).toBe(123);
    expect(answer.amount('43300', 'T2209')).toBe(100000);
  }
  for (const entry of [
    { t5Slips: [slip({ box15: '1.00', box16: '0.10', foreignCountry: 'USA' })] },
    { foreignIncome: [{ country: 'USA', interest: '1.00', dividends: zero, taxPaid: '0.10' }] },
  ]) {
    const both = { ...taxed, ...entry, foreignIncomeConditions: true };
    expect(run({ ...both, foreignTaxConditions: null })).toEqual({ status: 'invalid', problems: [
      { field: 'foreignTaxConditions', message: 'Answer the foreign tax question, including for a T5.' },
    ] });
    blocked({ ...both, foreignTaxConditions: false }, 'FOREIGN_INCOME_CONDITIONS');
  }
  invalid(one({ ...foreign, box34: '150.00', treatyExempt: true }), 't3Slips[0].treatyExempt');
});

test.each(['USA', 'VARIOUS'])('claim-country and treaty checks work across slips for %s', foreignCountry => {
  // T2209 p3 and note 2. All $1,500 is in Canada’s income. The untaxed $500
  // enters 43300 only for a taxed country when that country has no treaty exemption.
  const taxed = slip({ box15: '1000.00', box16: '150.00', foreignCountry });
  const untaxed = { box25: '500.00', foreignCountry };
  const both = { t5Slips: [taxed], foreignIncomeConditions: true };
  invalid({ ...both, ...one({ ...untaxed, treatyExempt: 'PrivateText' }) }, 't3Slips[0].treatyExempt');
  for (const treatyExempt of [true, false, undefined, null]) {
    const answer = estimate({ ...both, ...one({ ...untaxed, treatyExempt }) });
    expect(answer.amount('12100')).toBe(150000);
    expect(answer.amount('43300', 'T2209')).toBe(treatyExempt ? 100000 : 150000);
    expect(answer.minimum().part4[2]).toBe(100000);
  }
  const otherCountry = estimate({ ...both, ...one({ ...untaxed, foreignCountry: 'GBR' }) });
  expect(otherCountry.amount('43300', 'T2209')).toBe(100000);
  expect(otherCountry.amount('12100')).toBe(150000);
  const t3 = one({ ...untaxed, box34: '75.00' });
  invalid({ ...t3, foreignIncomeConditions: true, t5Slips: [slip({ foreignCountry, box15: '1.00' })] },
    't5Slips[0].treatyExempt');
  // An exempt $500 taxable gain stays on 12700 but leaves 43300.
  const gain = { box21: '1000.00', foreignCapitalGains: '500.00', foreignCountry };
  expect(estimate({ ...both, ...one(gain) }).amount('43300', 'T2209')).toBe(150000);
  const exempt = estimate({ ...both, ...one({ ...gain, treatyExempt: true }) });
  expect(exempt.amount('12700')).toBe(50000);
  expect(exempt.amount('43300', 'T2209')).toBe(100000);
});

test('a prior loss uses T3 gains once and changes the foreign credit denominator', () => {
  // Schedule 3: (2,500 - 500) x 50% = 1,000. T1 row 63 deducts $1,000
  // after net income. T2209 note 3: 51,000 - 1,000 = 50,000. Tax is 4,911.29
  // before the foreign credit, so 2% = 98.23. T2036 uses the remaining 51.77.
  const entry = { ...sale('500.00'), ...one({ box21: '2500.00', box26: '49000.00', box25: '1000.00',
    foreignCountry: 'USA', box34: '150.00' }) };
  const losses = (claimed: string) => ({ netCapitalLosses: { available: '2000.00', claimed, meetsConditions: true } });
  const { amount, check, minimum } = estimate({ ...entry, ...losses('1000.00') });
  expect(['12700', '15000', '23600', '25300', '26000', '40500'].map(line => amount(line)))
    .toEqual([100000, 5100000, 5100000, 100000, 5000000, 9823]);
  check('T2209', undefined, '2', 9823, 'Line 2', '$1,000.00 divided by ($51,000.00 minus $1,000.00) times $4,911.29',
    prior('T2209', '43300'), prior('T1', '23600'), prior('T1', '25300'), prior('T1', '42900'));
  expect(amount('70', 'SK428')).toBe(5177);
  // T691 p3 row 42: no difference at the same inclusion rate. Row 23 still restores the untaxed half.
  expect(minimum().part1).toMatchObject({ 1: 5000000, 23: 100000, 42: 0, 44: 5100000 });
  invalid({ ...entry, ...losses('1000.01') }, 'netCapitalLosses.claimed');
});

test('two VARIOUS funds with only one taxed need no treaty answer', () => {
  // T3 p3 and T2209 note 2: 25 + 75 enters 12100 and 43300. Only $25 bore tax on T691 row 2.
  const taxed = slip({ box25: '25.00', box34: '1.23', foreignCountry: 'VARIOUS' });
  const untaxed = slip({ box25: '75.00', foreignCountry: 'VARIOUS' });
  const entry = { t3Slips: [taxed, untaxed], foreignTaxConditions: null };
  const answer = estimate(entry);
  expect(answer.amount('12100')).toBe(10000);
  expect(answer.amount('43300', 'T2209')).toBe(10000);
  expect(answer.amount('43100', 'T2209')).toBe(123);
  expect(answer.minimum().part4[2]).toBe(2500);
  expect(estimate({ ...entry, t3Slips: [taxed, { ...untaxed, treatyExempt: true }] }).amount('43300', 'T2209')).toBe(2500);
  // A direct holding with no tax in that same country still needs a treaty answer.
  invalid({ ...entry, foreignIncomeConditions: true,
    foreignIncome: [{ country: 'VARIOUS', interest: '1.00', dividends: zero, taxPaid: zero }] }, 'foreignIncome[0].treatyExempt');
});

test('the T3 scope reason explains which conditions to review', () => {
  expect(run({ ...one({ box42: '12.00' }), t3Conditions: false })).toEqual({ status: 'unsupported', reasons: [{
    code: 'T3_CONDITIONS', field: 't3Conditions', cra: 'T3 slip, Schedule 3 and Form T2209',
    message: 'Check the ownership, trust, cost base and foreign income conditions for your T3 slips. All applicable conditions must be met for an estimate.',
  }] });
});

test('T691 row 67940 only includes non-exempt gains from countries that charged tax', () => {
  // T691 p7 and folio 1.71. With $1,000 taxed in the USA and $500 taxable gain,
  // only an eligible US gain adds the other $500 on 67940. Row 2 stays at $1,000.
  const taxed = slip({ box25: '1000.00', box34: '600.00', foreignCountry: 'USA' });
  const pair = (box21: string, foreignCapitalGains: string, foreignCountry: string, treatyExempt?: boolean) => ({
    t3Slips: [taxed, slip({ box21, foreignCapitalGains, foreignCountry, treatyExempt })],
  });
  for (const [country, exempt, included] of [['USA', undefined, 50000], ['USA', true, 0], ['GBR', false, 0]] as const) {
    const part = estimate(pair('1000.00', '500.00', country, exempt)).minimum().part4;
    expect(part).toMatchObject({ 2: 100000, 3: included, 4: 100000 + included });
  }
  // 12700 = $170,754.16. T1 p5: 20,081.25 + 26% x (171,754.16 - 114,750)
  // less 2,338.71 = 32,563.62. T2209 credits 1,000 / 171,754.16 of that = 189.59.
  // Regular tax 32,374.03. AMT = 20.5% x (342,508.32 - 177,882) - 1,169.36
  // - min(205, 400) = 32,374.04. Counting the untaxed gain would hide the cent owed.
  // Two cents less in box 21 lowers AMT by a cent and leaves regular tax unchanged.
  expect(estimate(pair('341508.30', '170754.15', 'GBR')).minimum().part5)
    .toMatchObject({ 3: 3237403, 4: 3237403, 11: 0 });
  expectMinimumTax(run(pair('341508.32', '170754.16', 'GBR')), 1);
  expectMinimumTax(run(pair('341508.32', '170754.16', 'USA', true)), 1);
});
