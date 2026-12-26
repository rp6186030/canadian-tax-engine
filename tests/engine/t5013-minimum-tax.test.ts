// T691 E (25) notes 1–6, 11 and 12. Amounts in cents.
import { expect, test } from 'vitest';
import { rent } from './farm-land-helpers';
import { expectMinimumTax } from './minimum-tax-assertions';
import { blocked, box, estimate, type Fields, input, invalid, one, prior, rate, run, slip, z } from './t5013-helpers';

const part = 'Part 1';
const t = (n: number) => prior('T691', String(n), part);
const balance = (claimed = z) => ({ minimumTaxCarryover: { available: '2.00', from2018: z, claimed, meetsConditions: true } });
const income = { box128: '50000.00' };
const gain = { box151: '340569.54', rentalCapitalGain: z };
const ten = 'Carrying charges (2) for acquiring an interest in a partnership of which you are a limited or non-active partner, or which owns a rental or leasing property or a film property (included on line 22100 of your return) (6)';

test('an ordinary partnership loss tips regular tax below the minimum by one cent', () => {
  // T1 100 - 100 + 340569.54 / 2 = 170284.77. Federal 34520.29 - 2338.71 = 32181.58.
  // T691 (340569.54 - 177882) x 20.5% - 1169.36 = 32181.59. Without the loss,
  // regular tax rises by 26 and minimum tax by 20.50. With a $99 loss the gap closes by 5 cents.
  // SK 18024.49 + 17534.77 x 14.5% - 2046.56 + 0.01 = 18520.48.
  const funds = { ...gain, box128: '100.00', box168: '50702.06' };
  for (const key of ['box107', 'box104']) {
    for (const loss of [null, '-99.00']) estimate(one({ ...funds, [key]: loss })).blank('1', 'T691', part);
    const a = estimate(one({ ...funds, [key]: '-100.00' }));
    expectMinimumTax(a, 1);
    expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 1 });
    expect(a.amount('41700')).toBe(3218159);
    expect(a.amount('42800')).toBe(1852048);
    expect(a.amount('17', 'T691', 'Part 8')).toBe(1);
    for (const row of ['8', '9', '10', '11']) a.blank(row, 'T691', part);
    if (key === 'box107') expect(a.amount('7', 'T691', part)).toBe(0);
    // One cent less of gain leaves taxable income unchanged after rounding. Row 97 falls a cent.
    estimate(one({ ...funds, [key]: '-100.00', box151: '340569.53' })).blank('1', 'T691', part);
  }
});

test('T691 allocates 212 and 215 once, before the half adjustment on property expenses', () => {
  // Row 1 = 50000 - 35 + 5 - (33 + 10 + 3 + 6) = 49918. Box 151 includes
  // 40 of rent and -30 elsewhere. Row 6 = -35 + 30 - 10 + 20 = 5.
  // Row 10 = max(0,20-5) + max(0,6-10). Excess income cannot cover another partnership.
  const a = estimate({ ...balance(), t5013Slips: [
    slip({ ...income, box107: '-35.00', box040: '25.00', box220: '20.00', box151: '10.00', rentalCapitalGain: '40.00',
      box210: '33.00', box212: '10.00', box215: '20.00', incomeForBox215: '5.00', box211: '3.00', box211Type: 'financing' }),
    slip({ box210: '10.00', box215: '6.00', incomeForBox215: '10.00', box211: '4.00', box211Type: 'interest' }),
    slip({ box210: '3.00', box211: '3.00', box211Type: 'counsel' }),
  ], investmentExpenses: { carryingCharges: '1.00', interestExpenses: '2.00', otherExpenses: '3.00', meetsConditions: true } });
  const check = (n: number, amount: number, label: string, working: string, ...basis: object[]) =>
    a.check('T691', part, String(n), amount, label, working, ...basis);
  a.check('5000-D1', 'Line 22100 worksheet', '1', 4700, 'Total carrying charges', '$1.00 + $33.00 + $10.00 + $3.00',
    input('investmentExpenses.carryingCharges'), box('box210'), box('box210', 1), box('box210', 2));
  check(5, 3000, 'CCA and carrying charges (2) claimed on rental and leasing property (included on line 12600 of your return)',
    'CCA $0.00 plus carrying charges $0.00 plus T5013 box 220 $20.00 plus T5013 box 212 $10.00',
    input('rentalIncome'), box('box220'), box('box212'));
  check(6, 500, 'Net income from rental and leasing property before CCA and carrying charges (if negative, enter "0") (3)',
    '-$35.00 plus $30.00 minus box 212 $10.00 plus $40.00 times 50% for rental gains, not below zero',
    prior('T1', '12600'), t(5), box('box212'), box('rentalCapitalGain'), rate('capitalGainsInclusionRate'));
  check(7, 2500, 'Line 5 minus line 6 (if negative, enter "0")', '$30.00 minus $5.00, not below zero', t(5), t(6));
  check(10, 1500, ten, '$20.00 minus $5.00, not below zero + $6.00 minus $10.00, not below zero',
    box('box215'), box('incomeForBox215'), box('box215', 1), box('incomeForBox215', 1));
  check(11, 1500, 'Add lines 8 to 10.', 'Line 10. Any other line in this total is blank', t(10));
  check(12, 4995800, 'Add lines 1, 4, 7, and 11.', '$49,918.00 + $25.00 + $15.00. Any other line in this total is blank', t(1), t(7), t(11));
  check(64, 600, 'Interest expenses on money borrowed to earn income or to purchase an annuity contract (included on line 22100 of your return)',
    '$2.00 + $4.00', input('investmentExpenses.interestExpenses'), box('box211', 1), box('box211Type', 1));
  check(66, 300, 'Financing expenses on money borrowed to earn income from property (included on line 22100 of your return)',
    '$3.00', box('box211'), box('box211Type'));
  check(67, 400, 'Investment counsel fees (included on line 22100 of your return)',
    '$1.00 + $3.00', input('investmentExpenses.carryingCharges'), box('box211', 2), box('box211Type', 2));
  check(68, 1300, 'Add lines 64 to 67 (11)', '$6.00 + $3.00 + $4.00. Any other line in this total is blank', t(64), t(66), t(67));
  expect(a.amount('80', 'T691', part)).toBe(650);
});

test('T691 row 10 prints zero at and above income cover, or on a printed zero', () => {
  for (const [charge, incomeForBox215, cents] of [[z, null, 0], ['5.00', '4.99', 1], ['5.00', '5.00', 0], ['5.00', '5.01', 0]] as const) {
    const a = estimate({ ...balance(), ...one({ ...income, box210: charge, box215: charge, incomeForBox215 }) });
    for (const row of ['10', '11']) expect(a.amount(row, 'T691', part)).toBe(cents);
    expect(a.amount('68', 'T691', part)).toBe(0);
  }
});

test('the highest possible tax can clear a return, but no uncertain figure is printed', () => {
  for (const [fields, number] of [
    ...[undefined, 'other', 'unsure'].map(box211Type => [{ box210: '5.00', box211: '5.00', box211Type }, '211'] as const),
    [{ box210: '5.00', box215: '5.00', incomeForBox215: 'unsure' }, '215'],
    [{ box040: '5.00', box107: '-5.00' }, '220'],
    [{ box107: '-5.00', box151: '1.00', rentalCapitalGain: 'unsure' }, '151'],
  ] as const) {
    const small = one({ ...income, ...fields });
    estimate(small).blank('1', 'T691', part);
    const unused = estimate({ ...balance(), ...small });
    unused.blank('1', 'T691', part);
    expect(unused.checklist.map(x => x.message)).toContain('You may be able to use some of your earlier minimum tax balance. Confirm the T5013 details with the issuer before claiming it on Form T691.');
    blocked({ ...balance('0.01'), ...small }, 'T5013_MINIMUM_TAX');
    const large = one({ ...fields, box151: '500000.00', ...(number === '151' ? {} : { rentalCapitalGain: z }) });
    blocked(large, 'T5013_MINIMUM_TAX');
    expect(JSON.stringify(run(large))).toContain('box ' + number);
  }
});

test('the bounds themselves matter at the first cent of minimum tax', () => {
  // With $1 deducted against $1 interest the gain at 340569.53 gives equal tax.
  // Adding back 50 cents (211), or a dollar (215, 220 or unknown 151), breaks the tie.
  const funds = { box151: '340569.53', box128: '1.00', rentalCapitalGain: z };
  for (const values of [{ box210: '1.00', box211: '1.00' }, { box210: '1.00', box215: '1.00' },
    { box107: '-1.00', box040: '1.00' }, { box107: '-1.00', box220: '1.00', rentalCapitalGain: 'unsure' }]) {
    blocked(one({ ...funds, ...values }), 'T5013_MINIMUM_TAX');
  }
  estimate(one({ ...funds, box107: '-1.00', box040: '1.00', box220: z })).blank('1', 'T691', part);
  // A breakdown of 215 with full cover also leaves the tie.
  estimate(one({ ...funds, box210: '1.00', box215: '1.00', incomeForBox215: '1.00' })).blank('1', 'T691', part);
  invalid({ t5013Slips: [slip({ box220: '90071992547409.91' }), slip({ box220: '0.01' })] }, 't5013Slips');
});

function needsDetail(fields: Fields, field: string) {
  const a = run(fields);
  expect(a.status).toBe('unsupported');
  if (a.status === 'unsupported') expect(a.reasons).toContainEqual(expect.objectContaining({ code: 'T5013_MINIMUM_TAX', field }));
}

test('gross rent or rental charges beside box 040 can change minimum tax and line 40427 without net rent', () => {
  const own = rent('10000.00').rentalIncome;
  const job = { box10: 'SK', box14: '60000.00', box16: '3361.75', box16A: z, box18: '984.00', box20: null, box22: null,
    box24: '60000.00', box26: '60000.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null,
    box55: null, hasOtherBoxesOrCodes: false };
  const entry = (proceeds: string) => ({
    t4Slips: [job],
    rentalIncome: { ...own, expenses: { ...own.expenses, repairs: '40000.00' }, minimumTaxCarryingCharges: z },
    capitalGains: { meetsConditions: true, dispositions: [{ type: 'shares', proceeds, adjustedCostBase: z, outlaysAndExpenses: z }] },
  });
  const gross = { box117: '60000.00', box040: '40000.00' };
  const claim = { ...entry('300000.00'), minimumTaxCarryover: { available: '4271.93', claimed: '4271.93', from2018: z, meetsConditions: true } };
  const sale = entry('372000.00');
  // Own rent = 10000 - 40000 = -30000. At full rental CCA, T691 rows 5 to 7
  // are 40000, 10000 and 30000. At zero CCA all three are zero. The change
  // costs $9,214.64 including the SK addition. A blank 220 cannot settle either bill.
  const full = one({ ...gross, box220: '40000.00' });
  const none = one({ ...gross, box220: z });
  const a = estimate({ ...sale, ...full });
  expect([5, 6, 7].map(n => a.amount(String(n), 'T691', part))).toEqual([4000000, 1000000, 3000000]);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 7828536 });
  expect(estimate({ ...sale, ...none }).outcome).toEqual({ kind: 'balanceOwing', amount: 6907072 });
  // At $300,000 of gains, the $4,271.93 credit fits only if there is no current minimum tax.
  expect(estimate({ ...claim, ...none }).amount('40427')).toBe(427193);
  blocked({ ...claim, ...full }, 'MINIMUM_TAX_SAME_YEAR');
  // A printed zero in 117 still identifies a rental. Zero charges alone do not.
  const charges = (amount: string) => ({ box040: '40000.00', box210: amount, box212: amount });
  expect(estimate({ ...sale, ...one(charges(z)) }).outcome).toEqual({ kind: 'balanceOwing', amount: 6907072 });
  for (const fields of [gross, { ...gross, box107: z }, { ...gross, box117: z }, charges('0.01')]) {
    for (const example of [sale, claim]) needsDetail({ ...example, ...one(fields) }, 't5013Slips[0].box220');
  }
});

test('an unsure loss in box 151 could offset a known rental gain on another slip', () => {
  // Net gain $340569.53 leaves the taxes tied. Rent -$1 plus $1 CCA gives zero before gains.
  // Half the known $2 rental gain covers the CCA unless the $2 loss is also rental.
  // In that case row 6 is zero and the $1 on row 7 triggers minimum tax.
  const pair = (rentalCapitalGain: string) => ({ t5013Slips: [
    slip({ box151: '340571.53', rentalCapitalGain: '2.00', box107: '-1.00', box128: '1.00', box220: '1.00' }),
    slip({ box151: '-2.00', rentalCapitalGain }),
  ] });
  estimate(pair(z)).blank('1', 'T691', part);
  const a = estimate(pair('-2.00'));
  expect(a.amount('6', 'T691', part)).toBe(0);
  expect(a.amount('7', 'T691', part)).toBe(100);
  needsDetail(pair('unsure'), 't5013Slips[1].rentalCapitalGain');
});

test('Part 4 uses only taxed income and the allowed part of box 171', () => {
  const a = estimate(one({ box151: '500000.00', foreign: [{ country: 'USA', box135: '100.00', box171: '20.00' },
    { country: 'GBR', box135: '90.00' }] }));
  a.check('T691', 'Part 4', '2', 10000, 'Foreign non-business income (on which non-business income tax was paid to a foreign country (12))',
    'Income on which foreign tax was paid, before the T2209 income ceiling',
    input('foreignIncome'), input('t3Slips'), input('t5Slips'), input('t5013Slips'));
  // T2209 caps $20 at 15% of $100. T691 page 7 applies 66.6666% to that $15, rounding to $10.
  expect(a.amount('43100', 'T2209')).toBe(1500);
  a.check('T691', 'Part 4', '7', 1000, 'Total non-business income tax paid to a foreign country (12)',
    '$15.00 times 66.6666%', prior('T2209', '43100'), rate('minimumTaxForeignTaxRate'));
});
