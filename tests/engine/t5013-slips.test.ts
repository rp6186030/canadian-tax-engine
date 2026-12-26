import { expect, test } from 'vitest';
import { blocked, box, estimate, input, invalid, one, prior, questions, rate, run, slip, z } from './t5013-helpers';

const dividends = { box129: '100.00', box130: '115.00', box131: '10.38', box132: '100.00', box133: '138.00', box134: '20.73' };
const div = 'Lines 12000 and 12010 worksheet';
const costs = 'Line 22100 worksheet';
const usa = { country: 'USA', box135: '100.00', box171: '16.00' };
const charges = { box210: '12.00', box211: '12.00', box211Type: 'interest' };
const max = '90071992547409.91';

test('D1, Schedule 3, T2209 and withholding copy the issuer amounts once', () => {
  // D1 115 + 138, credit 10.38 + 20.73. Interest 20 + 30 + 100. T2209 caps 16 at 15.
  // Schedule 3 nets 80 - 20 then halves. 253 + 150 + 30 - 12 is below the basic amount.
  const { check, amount, outcome } = estimate({ t5013Slips: [slip({ ...dividends, ...charges, box128: '20.00', box146: '30.00',
    box147: 'ordinary', foreign: [usa], box151: '80.00', box030: '80.00', box168: '70.00', box169: '15.00', box170: '4.00' }),
    slip({ box151: '-20.00' })] });
  check('5000-D1', div, '4', 11500, 'Box 130 of all T5013 slips', 'Sum of slips: $115.00', box('box130'));
  check('5000-D1', div, '9', 25300, 'Boxes 130 and 133 of all T5013 slips', 'Sum of slips: $115.00 + $138.00', box('box130'), box('box133'));
  check('5000-D1', 'Line 40425 worksheet', '4', 3111, 'Boxes 131 and 134 of all T5013 slips',
    'Sum of slips: $10.38 + $20.73', box('box131'), box('box134'));
  check('5000-D1', 'Line 12100 worksheet', '3', 15000, 'Boxes 128, 135, and 146 of all T5013 slips',
    'Sum of slips: $20.00 + $30.00 + $100.00', box('box128'), box('box146'), box('foreign[0].box135'));
  check('5000-D1', costs, '1', 1200, 'Total carrying charges', '$12.00', box('box210'));
  check('5000-D1', costs, '2', 0, 'Total interest expenses', 'No separate expenses entered', input('investmentExpenses'));
  check('5000-D1', costs, '3', 0, 'Total other expenses', 'No separate expenses entered', input('investmentExpenses'));
  check('Schedule 3', undefined, '17400', 6000, 'Capital gains or losses from your T5, T5013, and T4PS slips',
    'T5013 box 151 amounts: $80.00 + -$20.00', box('box151'), box('box151', 1));
  check('T1', undefined, '43700', 7000, 'Total income tax deducted (amounts from all Canadian slips)', 'Sum of slips: $70.00', box('box168'));
  const fields = [box('foreign[0].country'), box('foreign[0].box135')];
  check('T2209', undefined, '43100', 1500, 'Non-business income tax paid to a foreign country (1)',
    'Lesser of $16.00 and 15% of $100.00', ...fields, box('foreign[0].box171'), rate('foreignPropertyTaxRate'), rate('foreignTaxCountryThreshold'));
  check('T2209', undefined, '43300', 10000, 'Net foreign non-business income (2)',
    'Lesser of $100.00 and net income after deductions, $421.00', ...fields, prior('T1', '23600'));
  expect(['12010', '12000', '12100', '12700', '15000', '22100', '23600', '40425'].map(x => amount(x)))
    .toEqual([11500, 25300, 15000, 3000, 43300, 1200, 42100, 3111]);
  expect(amount('61520', 'SK428')).toBe(1808);
  expect(outcome).toEqual({ kind: 'refund', amount: 7000 });
});

test('T1032 adds transferred withholding to box 168 without changing the pension split', () => {
  const a = estimate({ ...one({ box168: '70.00' }), maritalStatus: 'married',
    partner: { netIncome: '35000.00', claimPartnerAmount: false, meetsConditions: false },
    pensionSplit: { role: 'receiving', splitAmount: '1000.00', taxDeducted: '100.00', pensionAmountFromSplit: z, meetsConditions: true } });
  // T1032 Step 5, receiving spouse. $70 of own tax plus $100 transferred on line 36.
  expect(a.amount('43700')).toBe(17000);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 17000 });
});

test('T2209 groups countries through $200 of tax, caps before grouping and requires treaty answers', () => {
  const two = (box171: string) => one({ box128: '50000.00', foreign: [usa, { country: 'GBR', box135: '2000.00', box171 }] });
  // 16 + 184 = 200. Allowed 15 + 184. One cent more needs separate forms.
  expect(estimate(two('184.00')).amount('43100', 'T2209')).toBe(19900);
  const split = estimate(two('184.01'));
  expect(split.amount('43100', 'T2209', 'Country 1')).toBe(1500);
  expect(split.amount('43100', 'T2209', 'Country 2')).toBe(18401);
  expect(split.checklist.map(x => x.message)).toContain('Some foreign tax was left out of your credits. Check with the CRA whether you can deduct any unused tax, including T5013 box 171, on line 23200. Exclude tax in T3 box 34. BrightTax did not claim this deduction.');
  const same = { country: 'USA', box135: '1.00' };
  invalid(one({ foreign: [usa, same] }), 't5013Slips[0].foreign[1].treatyExempt');
  for (const treatyExempt of [true, false]) expect(estimate(one({ foreign: [usa, { ...same, treatyExempt }] })).amount('43300', 'T2209'))
    .toBe(treatyExempt ? 10000 : 10100);
});

test('blank and printed zero, including false confirmations and a slip without a partner code', () => {
  expect(run({ t5013Slips: undefined, t5013Conditions: null })).toEqual(run({}));
  const empty = estimate({ ...one({ box002: null, box104: null, box151: null }), t5013Conditions: false });
  for (const line of ['12000', '12100', '12200', '12599', '12600', '12700', '13499', '22100', '43700']) empty.blank(line);
  const zero = estimate({ ...one({ box104: z, box107: z, box117: z, box118: z, box130: z, foreign: [{ country: 'USA', box135: z }],
    box151: z, box168: z, box210: z, joint: true }), t5013Conditions: false, jointInvestmentConditions: false });
  for (const line of ['12000', '12100', '12200', '12599', '12600', '13499', '43700']) expect(zero.amount(line)).toBe(0);
  expect(zero.amount('17400', 'Schedule 3')).toBe(0);
  for (const line of ['12700', '13500', '27', '22100']) zero.blank(line);
});

test('loss ceilings apply separately per slip and never net a profit or repeat an issuer restriction', () => {
  // A profit of 20 does not reduce a 10 loss for boxes 105 and 106. A negative ceiling permits zero loss.
  const loss = { box104: '20.00', box107: '-10.00', box108: '-2.00', box109: '3.00', box113: '5.00' };
  for (const key of ['box105', 'box106']) {
    for (const value of ['9.99', '-1.00', z]) blocked(one({ ...loss, [key]: value }), 'T5013_AT_RISK');
    expect(estimate(one({ ...loss, [key]: '10.00' })).amount('15000')).toBe(1000);
    expect(estimate(one({ box104: '1.00', [key]: '-1.00' })).amount('12200')).toBe(100);
    blocked(one({ box104: '-2.00', box107: '-1.00', [key]: '2.99' }), 'T5013_AT_RISK');
  }
  const a = estimate(one(loss));
  expect(a.amount('15000')).toBe(1000);
  expect(a.checklist.map(x => x.code)).toEqual(expect.arrayContaining(['T5013_LOSS', 'T5013_PRIOR_LOSS', 'T5013_COST', 'T5013_RECORDS']));
  blocked({ ...one(loss), questions: { ...questions, limitedPartnership: true } }, 'LIMITED_PARTNERSHIP');
  blocked(one({ box104: '-0.01' }), 'BUSINESS_LOSS_CARRY');
  blocked(one({ box107: '-0.01' }), 'RENTAL_LOSS_CARRY');
  // T1A checks the signed amount after 22100, even when 23600 prints zero.
  expect(estimate(one({ box104: '-1.00', box128: '13.00', ...charges })).amount('23600')).toBe(0);
  blocked(one({ box104: '-1.00', box128: '12.99', ...charges }), 'BUSINESS_LOSS_CARRY');
});

test('excluded partners, special instructions, uncertain investments, split income and missing confirmations', () => {
  for (const box002 of ['2', '3', '4', '5', '6']) blocked(one({ box002, box128: '987654321.00' }), 'T5013_PARTNER');
  for (const fields of [{ box003: 'USA' }, { box004: '3' }, { box004: '4' }]) blocked(one(fields), 'T5013_RECIPIENT');
  for (const box147 of ['other', 'unsure']) blocked(one({ box146: '1.00', box147 }), 'T5013_INVESTMENT');
  blocked(one({ hasOtherBoxesOrCodes: true, box128: '987654321.00' }), 'T5013_OTHER_BOX');
  blocked({ ...one(dividends), birthYear: 2008 }, 'DIVIDENDS_UNDER_18');
  blocked({ ...one(dividends), t5013Conditions: false }, 'T5013_CONDITIONS');
  invalid({ ...one(dividends), t5013Conditions: null }, 't5013Conditions');
  const joint = one({ joint: true, box129: '0.01', box130: '0.03', box131: '0.01' });
  invalid(joint, 'jointInvestmentConditions');
  blocked({ ...joint, jointInvestmentConditions: false }, 'JOINT_INVESTMENT_CONDITIONS');
  // #227 permits a single cent of rounding when splitting each box.
  expect(estimate({ ...joint, jointInvestmentConditions: true }).amount('12010')).toBe(3);
  invalid(one({ ...joint.t5013Slips[0], joint: false }), 't5013Slips[0].box130');
});

test('invalid entries never quote the typed value', () => {
  for (const t5013Slips of [null, {}, [null], Array(1), [{}]]) invalid({ t5013Slips });
  for (const fields of [{ box002: undefined, rentalCapitalGain: '1.00' }, { box002: undefined, incomeForBox215: '1.00' },
    { PrivateText: 'PrivateText' }, { box101: z }, { box002: undefined, box128: '1.00' }, { box002: '7' },
    { box003: 'PrivateText' }, { box004: '2' }, { box104: 'PrivateText' }, { box128: '-0.01' }, { box146: '1.00' },
    { box010: '1.00' }, { box020: '1.00' }, { box030: '-1.00' }, { box116: '1.00' }, { box110: '1.00' },
    { box002: '1', box104: '1.00' }, { box040: z, box220: '0.01' }, { box210: '1.00' }, { box211: '1.00' },
    { incomeForBox215: '1.00' }, { rentalCapitalGain: '-1.00' }, { box130: '1.00' }, { ...dividends, box134: '50.00' },
    { foreign: 'PrivateText' }, { foreign: Array(1) }, { foreign: [{ ...usa, treatyExempt: true }] },
    { foreign: [{ country: 'USA', box171: '0.01' }] }, ...['CAN', 'VARIOUS', 'PrivateText'].map(country => ({ foreign: [{ ...usa, country }] }))]) invalid(one(fields));
});

test('whole-cent ranges are checked on each printed total and across the return', () => {
  for (const key of ['box104', 'box107', 'box117', 'box118', 'box128', 'box146', 'box151', 'box168']) {
    invalid({ t5013Slips: [slip({ [key]: max, box147: 'ordinary' }), slip({ [key]: '0.01', box147: 'ordinary' })] });
  }
  invalid(one({ box128: max, box104: '0.01' }));
  invalid(one({ box128: max, foreign: [usa] }));
  invalid({ ...one(charges), investmentExpenses: { meetsConditions: true, carryingCharges: max, interestExpenses: z, otherExpenses: z } });
  invalid(one({ box210: max, box211: max, box215: '0.01' }));
  invalid({ t5013Slips: [slip({ box104: '-' + max }), slip({ box104: '-0.01' })] });
});
