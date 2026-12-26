// Invented shares. See docs/joint-investments-2025.md for the printed 2025 forms.
import { expectMinimumTax } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { JOINT_ENTRY_HELP, JOINT_INVESTMENT_QUESTION } from '../../engine/input/sections/jointInvestments';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions,
  t3Conditions: true, foreignIncomeConditions: true, foreignTaxConditions: true };
const zero = '0.00';
const penny = '0.01';
const secret = 'PrivateText';
const slip = { hasOtherBoxesOrCodes: false };
const joint = { joint: true };
const t5 = (fields: Fields) => ({ t5Slips: [{ ...slip, box23: '2', ...fields }] });
const t3 = (fields: Fields) => ({ t3Slips: [{ ...slip, box18: '2', ...fields }] });
const sale = { type: 'shares', proceeds: zero, adjustedCostBase: zero, outlaysAndExpenses: zero };
const sold = (fields: Fields) => ({ capitalGains: { meetsConditions: true, dispositions: [{ ...sale, ...joint, ...fields }] } });
const foreign = { country: 'USA', interest: zero, dividends: zero, taxPaid: zero };
const interest = { noSlip: zero, creditedNotReceived: zero, onTaxRefund: zero };
const run = (changes: Fields) => calculateReturn({ ...base, jointInvestmentConditions: true, ...changes }, files);
function estimate(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1') => moneyAt(answer.result, { form, line });
  return { ...answer, amount };
}
function invalid(changes: Fields, field: string) {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
  expect(JSON.stringify(answer)).not.toContain(secret);
}
function blocked(changes: Fields, code: string) {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'unsupported', reasons: expect.arrayContaining([expect.objectContaining({ code })]) });
  expect(JSON.stringify(answer)).not.toContain(secret);
}

function portfolio(mark: boolean) {
  const owner = mark ? joint : {};
  return {
    maritalStatus: 'married', partner: { netIncome: '50000.00', claimPartnerAmount: false, meetsConditions: false },
    jointInvestmentConditions: mark || null,
    t5Slips: [{ ...slip, box23: mark ? '2' : '1', box13: '60.00', box15: '300.00', box16: '45.00', foreignCountry: 'USA',
      box18: '200.00', box24: '100.00', box25: '138.00', box26: '20.73' }, { ...slip, box13: '10.00' }],
    t3Slips: [{ ...slip, box18: mark ? '2' : '1', box23: '100.00', box32: '115.00', box39: '10.38',
      box21: '200.00', foreignCapitalGains: '100.00', box25: '300.00', box34: '60.00', foreignCountry: 'USA',
      box26: '48244.00', box42: '-1.00' }],
    otherInterest: { ...interest, ...owner, noSlip: '30.00' },
    dividendsWithoutSlip: { ...owner, eligible: '100.00', other: '100.00' },
    foreignIncome: [{ ...owner, ...foreign, dividends: '300.00', taxPaid: '45.00' }],
    capitalGains: { meetsConditions: true, dispositions: [
      { ...sale, ...owner, proceeds: '605.00', adjustedCostBase: '500.00', outlaysAndExpenses: '5.00' },
      { ...sale, ...owner, type: 'bonds', proceeds: '150.00', adjustedCostBase: '100.00' },
      { ...sale, ...owner, type: 'crypto', proceeds: '50.00', adjustedCostBase: '100.00' },
    ] },
  };
}

test('the same shares produce identical complete lines, sources and outcome with every joint marker', () => {
  // D1 pp1,8: 2 × (115 + 138) = 506. Slip credits 10.38 + 20.73 and
  // 115 × 9.0301% + 138 × 15.0198% rounded separately = 62.22 altogether.
  // S3: 605 - 500 - 5 + 50 - 50 + 200 + 200 = 500. Include half.
  // T1 p3: 506 + (60 + 10 + 30 + 3 × 300) + 250 + 48,244 = 50,000.
  // T1 pp5–7: 7,250 - round(16,129 × 14.5%) = 4,911.29 before 40425.
  // SK428: 5,250 - round(19,491 × 10.5%) - round(230 × 2.519%) - 276 × 11% = 3,167.29.
  // T2209: tax 45 + 60 + 45. The $100 taxable footnote is already in 12700.
  // 1,000/50,000 × 4,911.29 = 98.23. T2036: 51.77 left, below 2% of 3,167.29.
  // T1 Step 6: 4,911.29 - 62.22 - 98.23 + 3,167.29 - 51.77 = 7,866.36.
  const own = estimate(portfolio(false));
  const shared = estimate(portfolio(true));
  expect(shared.result).toStrictEqual(own.result);
  expect(shared.outcome).toEqual(own.outcome);
  const { amount } = shared;
  expect(['12010', '12000', '12100', '12700', '13000', '15000', '40425', '40500'].map(n => amount(n)))
    .toEqual([23000, 50600, 100000, 25000, 4824400, 5000000, 6222, 9823]);
  expect(['13199', '13200', '15199', '15300', '15200', '15301', '17400', '17600', '19700', '19900']
    .map(n => amount(n, 'Schedule 3'))).toEqual([60500, 10000, 15000, 5000, 5000, -5000, 20000, 20000, 50000, 25000]);
  expect([amount('43100', 'T2209'), amount('43300', 'T2209'), amount('61520', 'SK428'), amount('70', 'SK428')])
    .toEqual([15000, 100000, 3615, 5177]);
  expect(shared.outcome).toEqual({ kind: 'balanceOwing', amount: 786636 });
  expect(estimate({ ...portfolio(true), taxInstalments: '8000.00' }).outcome).toEqual({ kind: 'refund', amount: 13364 });
  expect(shared.checklist.filter(x => x.code === 'JOINT_INVESTMENT_SHARE')).toEqual([{
    code: 'JOINT_INVESTMENT_SHARE', field: 'jointInvestmentConditions', cra: null,
    message: 'Check that you entered your share only. All owners’ shares must add up to each box on the full slip. Count any rounding cent only once.',
  }]);
  expect(own.checklist.some(x => x.code === 'JOINT_INVESTMENT_SHARE')).toBe(false);
  expect(shared.checklist.map(x => x.code)).toEqual(expect.arrayContaining(['PARTNER_DIVIDENDS_OMITTED', 'T3_COST_BASE']));
  const reminder = estimate({ ...portfolio(true), questions: { ...questions, foreignPropertyReporting: true } });
  expect(reminder.result).toEqual(shared.result);
  expect(reminder.checklist.map(x => x.code)).toContain('FOREIGN_PROPERTY');
});

test('two equal owners reconcile odd cents on the same T5 and T3 without splitting the boxes again', () => {
  // T4015: 3 cents eligible × 138% → 4 cents taxable × 15.0198% → 1 cent credit.
  // One owner takes the odd cents of actual and credit. The other reports the remainder.
  // 101 cents of interest, 99 cents of gains and 3 cents of other income also reconcile.
  const owners = [['0.02', penny, '0.51', '0.50'], [penny, zero, '0.50', '0.49']].map(([actual, credit, box13, box21]) =>
    ({ ...t5({ box13, box24: actual, box25: '0.02', box26: credit }),
      ...t3({ box21, box26: actual, box49: actual, box50: '0.02', box51: credit }) }));
  const shares = owners.map(fields => {
    const checked = checkInput({ ...base, ...fields, jointInvestmentConditions: true });
    if (checked.status !== 'supported') throw new Error(checked.status);
    const { t5Slips, t3Slips } = checked.input;
    const { amount } = estimate(fields);
    return [t5Slips[0]!.box24!, t3Slips[0]!.box49!, amount('12000'), amount('40425'), amount('12100'),
      amount('17600', 'Schedule 3'), amount('13000')];
  });
  expect(shares).toEqual([[2, 2, 4, 2, 51, 50, 2], [1, 1, 4, 0, 50, 49, 1]]);
  expect(shares[0]!.map((value, i) => value + shares[1]![i]!)).toEqual([3, 3, 8, 2, 101, 99, 3]);
});

test('T691 Part 5 line 11 includes a one-cent excess from a joint sale and both joint slips', () => {
  // Schedule 3: 100,000 + 200,000 + 40,569.53 or .54. Both halve to 170,284.77.
  // Regular: 20,081.25 + 26% × (170,284.77 - 114,750) - 2,338.71 = 32,181.58.
  // T691 restores the remainder. (Full gain - 177,882) × 20.5% - 1,169.36
  // (half the basic credit) gives 32,181.58 then 32,181.59.
  const gains = { ...t5({ box18: '100000.00' }), ...t3({ box21: '200000.00' }) };
  expect(estimate({ ...gains, ...sold({ proceeds: '40569.53' }) }).amount('12700')).toBe(17028477);
  expectMinimumTax(run({ ...gains, ...sold({ proceeds: '40569.54' }) }), 1);
});

const active = [
  t5({ box14: penny }), t5({ box30: penny }), t5({ box18: penny }),
  t5({ box15: penny, foreignCountry: 'USA' }), t5({ box23: null, ...joint, box18: penny }),
  t5({ box10: penny, box11: penny, box12: zero }), t5({ box24: penny, box25: penny, box26: zero }),
  t3({ box21: penny }), t3({ box26: penny }), t3({ box42: '-0.01' }), t3({ box18: null, ...joint, box42: penny }),
  t3({ box25: penny, foreignCountry: 'USA' }), t3({ box49: penny, box50: penny, box51: zero }),
  t3({ box23: penny, box32: penny, box39: zero }),
  { foreignIncome: [{ ...foreign, ...joint, interest: penny }] },
  { foreignIncome: [{ ...foreign, ...joint, dividends: penny }] },
  { dividendsWithoutSlip: { ...joint, eligible: penny, other: zero } },
  { dividendsWithoutSlip: { ...joint, eligible: zero, other: penny } },
  sold({ proceeds: penny }), sold({ adjustedCostBase: penny }), sold({ outlaysAndExpenses: penny }),
  sold({ proceeds: penny, adjustedCostBase: penny }),
];

test.each(active)('a nonzero share needs one confirmation, including a break-even sale %#', fields => {
  invalid({ ...fields, jointInvestmentConditions: undefined }, 'jointInvestmentConditions');
  invalid({ ...fields, jointInvestmentConditions: null }, 'jointInvestmentConditions');
  blocked({ ...fields, jointInvestmentConditions: false }, 'JOINT_INVESTMENT_CONDITIONS');
  expect(estimate(fields).checklist.filter(x => x.code === 'JOINT_INVESTMENT_SHARE')).toHaveLength(1);
});

test('Canadian interest alone keeps the optional confirmation, including a T5 with a missing code', () => {
  // CRA 12100: 30% of $200 on a T5 plus 30% of $100 without a slip.
  for (const owner of [{ box23: '2' }, { joint: true }]) {
    const fields = { t5Slips: [{ ...slip, ...owner, box13: '60.00' }], otherInterest: { ...interest, ...joint, noSlip: '30.00' } };
    const old = estimate({ ...fields, jointInvestmentConditions: undefined });
    expect(old.amount('12100')).toBe(9000);
    expect(old.result).toEqual(estimate(fields).result);
    blocked({ ...fields, jointInvestmentConditions: false }, 'JOINT_INVESTMENT_CONDITIONS');
    for (const id of ['partnerInvestments', 'familyTransferInterest', 'sharedDividends'] as const) {
      blocked({ ...fields, jointInvestmentConditions: undefined, questions: { ...questions, [id]: true } }, QUESTIONS[id].code);
    }
  }
  for (const key of ['noSlip', 'creditedNotReceived']) {
    blocked({ otherInterest: { ...interest, ...joint, [key]: penny }, jointInvestmentConditions: false }, 'JOINT_INVESTMENT_CONDITIONS');
  }
  blocked({ ...t5({ box13: penny }), jointInvestmentConditions: false }, 'JOINT_INVESTMENT_CONDITIONS');
});

test('blank, zero and sole amounts do not trigger the joint question or warning', () => {
  const fields = {
    ...t5({ box13: zero, box18: null }), ...t3({ box26: zero, box21: null }), ...sold({}),
    foreignIncome: [{ ...foreign, ...joint }], otherInterest: { ...interest, ...joint },
    dividendsWithoutSlip: { ...joint, eligible: zero, other: zero }, t3Conditions: false,
    foreignIncomeConditions: false, foreignTaxConditions: false, jointInvestmentConditions: false,
  };
  const empty = estimate(fields);
  expect(empty.amount('15000')).toBe(0);
  expect(empty.checklist.map(x => x.code)).not.toContain('JOINT_INVESTMENT_SHARE');
  const solo = portfolio(false);
  expect(estimate({ ...solo, jointInvestmentConditions: false })).toMatchObject({ result: estimate(solo).result });
  expect(estimate({ ...fields, t5Slips: [...fields.t5Slips, { ...slip, box18: '2.00' }] }).amount('12700')).toBe(100);
  expect(estimate({ ...fields, capitalGains: { ...fields.capitalGains, meetsConditions: false } }).amount('15000')).toBe(0);
});

test('recipient type, manual marker and missing answers cannot silently disagree', () => {
  invalid({ jointInvestmentConditions: secret }, 'jointInvestmentConditions');
  for (const [section, code] of [['t5Slips', 'box23'], ['t3Slips', 'box18']] as const) {
    const entry = (values: Fields) => ({ [section]: [{ ...slip, ...values }] });
    for (const value of ['3', '4', '5']) blocked(entry({ [code]: value }),
      section === 't5Slips' ? 'T5_NOT_AN_INDIVIDUAL' : 'T3_NOT_AN_INDIVIDUAL');
    for (const value of [secret, '0', '6', 2]) invalid(entry({ [code]: value }), section + '[0].' + code);
    invalid(entry({ [code]: '2', joint: false }), section + '[0].joint');
    invalid(entry({ [code]: '1', joint: true }), section + '[0].joint');
    invalid(entry({ joint: secret }), section + '[0].joint');
    invalid(entry({ [secret]: secret }), section + '[0]');
    for (const value of [null, undefined, '2']) {
      const box = section === 't5Slips' ? 'box18' : 'box21';
      invalid({ ...entry({ [code]: value, ...joint, [box]: penny }), jointInvestmentConditions: undefined }, 'jointInvestmentConditions');
    }
    expect(estimate(entry({ [code]: '1', joint: false })).result).toEqual(estimate(entry({})).result);
  }
  invalid(sold({ joint: secret }), 'capitalGains.dispositions[0].joint');
  invalid({ foreignIncome: [{ ...foreign, joint: secret }] }, 'foreignIncome[0].joint');
  invalid({ otherInterest: { ...interest, joint: null } }, 'otherInterest.joint');
  invalid({ dividendsWithoutSlip: { eligible: zero, other: zero, joint: 1 } }, 'dividendsWithoutSlip.joint');
});

test.each([
  ['t5Slips', 'box10', 'box11', 'box12'], ['t5Slips', 'box24', 'box25', 'box26'],
  ['t3Slips', 'box23', 'box32', 'box39'], ['t3Slips', 'box49', 'box50', 'box51'],
])('one cent on the two rounded differences only, %s %s', (section, a, t, c) => {
  const group = (actual: string, taxable: string, credit: string | null, marked = true) =>
    ({ [section]: [{ ...slip, joint: marked, [a]: actual, [t]: taxable, [c]: credit }] });
  const field = section + '[0].';
  // Split boxes can round separately. At 0 actual, taxable may be 1 cent, never 2.
  // At 2 actual, taxable may be 2 and credit 1, never 2. Sole slips get no extra cent.
  expect(estimate(group(zero, penny, zero)).amount('12000')).toBe(1);
  expect(estimate(group('0.02', '0.02', penny)).amount('40425')).toBe(1);
  invalid(group(zero, penny, zero, false), field + t);
  invalid(group('0.02', '0.02', penny, false), field + c);
  invalid(group(zero, '0.02', zero), field + t);
  invalid(group('0.02', '0.02', '0.02'), field + c);
  invalid(group('0.02', penny, zero), field + t);
  invalid(group(penny, '0.03', '0.02'), field + c);
  invalid(group(penny, '0.02', null), field + c);
  blocked({ ...group(zero, penny, zero), birthYear: 2008 }, 'DIVIDENDS_UNDER_18');
  expect(estimate({ ...group(zero, penny, zero), birthYear: 2007 }).amount('12000')).toBe(1);
});

test('scope refusals, foreign thresholds and unused tax still apply to the share', () => {
  for (const id of ['sharedDividends', 'partnerInvestments', 'capitalGains', 'capitalGainsSplitIncome', 'splitIncome'] as const) {
    blocked({ ...portfolio(true), questions: { ...questions, [id]: true } }, QUESTIONS[id].code);
  }
  blocked(t5({ box17: penny }), 'T5_ROYALTIES');
  blocked(t3({ box37: '-0.01' }), 'T3_BOX_37');
  blocked({ ...t3({ box42: '1.00' }), t3Conditions: false }, 'T3_CONDITIONS');
  blocked({ capitalGains: { ...sold({ proceeds: penny }).capitalGains, meetsConditions: false } }, 'CAPITAL_GAINS_CONDITIONS_NOT_MET');
  // T2209 p1. Use actual tax for the country threshold, then cap direct tax at 15% of $1,000.
  const tax = (box16: string) => t5({ box15: '1000.00', box16, foreignCountry: 'VARIOUS' });
  for (const [paid, allowed] of [['149.99', 14999], ['150.00', 15000], ['150.01', 15000], ['200.00', 15000]] as const) {
    const answer = estimate(tax(paid));
    expect(answer.amount('43100', 'T2209')).toBe(allowed);
    expect(answer.checklist.map(x => x.code)).toContain('FOREIGN_TAX_UNUSED');
  }
  blocked(tax('200.01'), 'FOREIGN_COUNTRY_SPLIT');
});

test('oversized shares stop at a field, including interest alone and combined gains', () => {
  const max = '90071992547409.91';
  // Adding one cent to the largest safe amount fails. The marker itself adds nothing.
  const otherInterest = { ...interest, ...joint, noSlip: max };
  expect(estimate({ otherInterest }).amount('12100')).toBe(Number.MAX_SAFE_INTEGER);
  invalid({ otherInterest, ...t5({ box13: penny }) }, 'otherInterest.noSlip');
  invalid({ otherInterest, ...sold({ proceeds: penny }) }, 'capitalGains');
  invalid({ ...t5({ box13: max }), ...t3({ box26: penny }) }, 't3Slips[0].box26');
  invalid({ dividendsWithoutSlip: { ...joint, eligible: max, other: zero } }, 'dividendsWithoutSlip.eligible');
  invalid({ foreignIncome: [{ ...foreign, ...joint, dividends: max, interest: penny }] }, 'foreignIncome[0].dividends');
  invalid({ ...sold({ proceeds: max }), ...t5({ box18: penny }) }, 't5Slips');
});

test('each field says whose amount to enter, with one attribution check for all marked investments', () => {
  // T4015 p8 and T4013 box 18. D1 uses taxable boxes and credits as entered.
  expect(JOINT_ENTRY_HELP).toEqual({
    t5013Slips: 'Joint T5013. Enter your share only of each box, including income, tax and expenses.',
    t5Slips: 'Joint T5 (box 23 is 2). Enter your share only of each box, even if both owners received a copy of the full slip. Mark it as joint if the code is missing.',
    t3Slips: 'Joint T3 (box 18 is 2). Enter your share only of each box and footnote, including any cost adjustment. Mark it as joint if the code is missing.',
    dividendsWithoutSlip: 'For joint dividends without a slip, include your share only of the actual dividends in each total.',
    otherInterest: 'For joint interest without a slip, include your share only, generally based on how much you contributed. Enter your own tax refund interest separately.',
    foreignIncome: 'For a joint investment, enter your share only of the foreign income before tax and your share only of the foreign tax.',
    capitalGains: 'For a joint sale, enter your share only of the proceeds, adjusted cost base and selling expenses. Check your own purchase records.',
  });
  // CRA 12000 covers spouses, minors, replacement property and trusts. CRA 12100
  // covers contributions and the exception for CCB deposits in a child's name.
  expect(JOINT_INVESTMENT_QUESTION.split('\n')).toEqual([
    'Can you confirm each point that applies to your joint investments? Answer no if a point is false or you are unsure.',
    '- I know what share of each joint investment to report. I worked it out from what each owner contributed or, if that does not fit, such as after inheriting it together, from records of what each of us owned.',
    '- I entered my share only, in Canadian dollars. My share can be the full amount, such as when I put in all the money or nobody else owned any of it in 2025.',
    '- If we both put our pay into one account, I used our contributions to work out my share. Having two names on the account does not mean we each report half.',
    '- If one person earned and put in all the money, I checked who reports the income. Answer no if you split it just because the account is joint.',
    '- No family gift, loan or transfer could change who reports the income, gain or loss. Check both directions. Include transfers through a trust and anything bought with the money.',
    '  Check transfers to a spouse or common-law partner. For interest and dividends, also check transfers to a relative under 18 at the end of 2025, including a niece or nephew.',
    '  Interest on Canada child benefit payments deposited in a child’s name belongs to the child.',
    '- If there was a slip, all owners’ shares add up to the full amount in each box. If rounding leaves a cent, count it once between you.',
  ]);
  expect(QUESTIONS.familyTransferInterest.ask.split('\n')).toEqual([
    'Does either point apply to interest you have not already checked in the joint investment question? Include joint Canadian interest if you skipped that question. Answer yes if unsure.',
    '- A relative under 18 at the end of 2025 earned interest on money or property you lent or gave them.',
    '- You were under 18 at the end of 2025 and earned interest on money or property a relative lent or gave you.',
    'Include transfers through a trust and anything bought with the money. Leave out interest on Canada child benefit payments deposited in the child’s name. Answer no if neither applies.',
  ]);
});
