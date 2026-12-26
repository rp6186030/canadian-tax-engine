// Invented entries. Amounts in cents from 5000-R, D1, T1032, T2209, T2036, T1A, T691 and SK428 E (25).
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { FOREIGN_PENSION_QUESTIONS } from '../../engine/input/sections/foreignPensions';
import { expenseKeys } from '../../engine/input/sections/rentalIncome';
import { parseRateFile } from '../../engine/rate-file';
import { getLine, moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const zero = '0.00';
const max = '90071992547409.91';
const us = (amount: string, longTerm: boolean | null = false) =>
  ({ country: 'USA', kind: 'socialSecurity', amount, longTerm, meetsConditions: true });
const other = (amount: string, exemptAmount: string | null = zero, country = 'GBR') =>
  ({ country, kind: 'other', amount, exemptAmount, meetsConditions: true });
const tax = (country = 'USA', taxPaid = '150.00') => ({ foreignIncomeConditions: true, foreignTaxConditions: true,
  foreignIncome: [{ country, interest: zero, dividends: '1000.00', taxPaid }] });
const married = { maritalStatus: 'married', partner: { netIncome: '35000.00', claimPartnerAmount: false, meetsConditions: false } };
const give = (splitAmount: string) => ({ ...married, pensionSplit: { role: 'transferring', splitAmount, monthsTogether: 12, meetsConditions: true } });
const interest = (noSlip: string) => ({ otherInterest: { noSlip, onTaxRefund: zero, creditedNotReceived: zero } });
const run = (foreignPensions: unknown, changes = {}) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1961, birthMonth: 1, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, foreignPensions, ...changes,
}, files);
const ref = (line: string, form: FormId = 'T1', part?: string) => ({ form, line, ...(part ? { part } : {}) });
const field = (key: string, index = 0) => ({ kind: 'input', name: `foreignPensions[${index}].${key}` });
const rate = (id: string) => ({ kind: 'rate', id, jurisdiction: 'federal', year: 2025 });
const prior = (line: string, form: FormId = 'T1') => ({ kind: 'line', ref: ref(line, form) });
const sheet = 'Line 31400 worksheet';
function estimate(pensions: unknown[], changes = {}) {
  const answer = run(pensions, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1', part?: string) => moneyAt(answer.result, ref(line, form, part));
  const check = (line: string, form: FormId, value: number, label: string, working: string, basis: object[]) => {
    const key = ref(line, form, form === '5000-D1' ? sheet : undefined);
    expect(getLine(answer.result, key)).toEqual({ ref: key, value: { kind: 'money', amount: value }, label, working, basis });
  };
  return { ...answer, amount, check, d1: (id: string) => amount(id, '5000-D1', sheet),
    blank: (line: string, form: FormId = 'T1') => expect(answer.result.lines.some(r => r.ref.form === form && r.ref.line === line)).toBe(false) };
}
function invalid(entries: unknown, path: string, changes = {}) {
  const answer = run(entries, changes);
  expect(answer).toEqual({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field: path })]) });
  expect(JSON.stringify(answer)).not.toContain('private');
}
function blocked(entries: unknown[], code: string, changes = {}) {
  expect(run(entries, changes)).toEqual({ status: 'unsupported', reasons: expect.arrayContaining([expect.objectContaining({ code })]) });
}

test('CRA 11500 gross, 25600 continuity and survivor tests, T2209 note 2 and the supported payment types', () => {
  expect(FOREIGN_PENSION_QUESTIONS).toEqual({
    country: 'Which country paid this pension? Enter its three-letter code, such as USA. If unsure, check with the payer.',
    kind: 'Is this a social security pension or another pension? Choose social security for U.S. Social Security. Choose other for a pension from an employer, including a government or military employer. If unsure, check with the payer.',
    amount: `Enter your gross pension for 2025 in Canadian dollars before tax. Enter each amount only once.
- Use the Bank of Canada rate for the day you received it. For payments at different times in the year, use the annual average rate.
- For U.S. Social Security, include Medicare premiums paid on your behalf. Leave out benefits paid to your children, even if you received the money.
- Leave out amounts an allied country paid for disability or death of a war veteran due to war service if that country does not tax them. You do not report them on your return. If unsure, check with the CRA.
- If unsure, check your statement with the payer.`,
    meetsConditions: `Are all these statements true for this pension? Answer no if unsure.
- These were regular pension payments to me. They were not a lump sum or a death benefit. A regular survivor pension counts.
- I paid no foreign tax on this pension and none was withheld. U.S. Medicare premiums do not count as tax.
- I did not transfer this pension to a registered plan or an annuity.
- This was not a U.S. IRA, 401(k) or railroad retirement payment.`,
    longTerm: `Does either rule apply? Choose unsure if you cannot tell.
- You lived in Canada as a tax resident and received U.S. Social Security continuously from before January 1, 1996 through 2025.
- For benefits related to someone who died, all three statements below are true.
  - You were their spouse or common-law partner immediately before they died.
  - From before January 1, 1996 until just before death, they were continuously a Canadian tax resident receiving benefits covered by Article XVIII, paragraph 5 of the Canada–U.S. treaty.
  - From their death through 2025, you were continuously a Canadian tax resident receiving benefits.`,
    exemptAmount: `How much of this pension is tax-free in Canada under a tax treaty? Enter the tax-free amount in Canadian dollars. Do not enter the taxable part or a percentage.
- This is about Canadian tax only. A pension can be tax-free in the country that pays it and still be fully taxable in Canada.
- Enter 0.00 only if you have checked that all of it is taxable in Canada.
- For a German social security pension, the CRA explains how to work out the amount. Use its instructions.
- If you do not know, choose unsure and contact the CRA.`,
    sourceExempt: 'For the part taxable in Canada, does a treaty exempt it from tax in the country that paid the pension? Having no tax withheld does not settle this. Choose unsure if you cannot tell.',
  });
});

test('empty and zero entries leave every result, source and note unchanged', () => {
  for (const changes of [{}, { t4aSlips: [{ box016: '3000.00', hasOtherBoxes: false }] }]) {
    const original = run([], changes);
    expect(original.status).toBe('estimate');
    expect(run([{ ...us(zero), meetsConditions: false }, { ...other(zero, null), sourceExempt: false, meetsConditions: false }], changes)).toEqual(original);
  }
  estimate([]).blank('11500');
  estimate([]).blank('25600');
});

test('missing and malformed entries are field errors and never quoted', () => {
  for (const raw of [undefined, null, 'private', {}]) invalid(raw, 'foreignPensions');
  for (const raw of [[null], Array(1), [{ ...us('1.00'), private: 1 }]]) invalid(raw, 'foreignPensions[0]');
  for (const [key, values] of Object.entries({
    country: ['CA', 'CAN', 'VARIOUS', 'usa', 'private', undefined], kind: ['private', undefined],
    amount: [null, undefined, 1, '-0.01', '1.0', '90071992547409.92', 'private'],
    meetsConditions: [null, undefined, 'private'], longTerm: [undefined, 'private'], exemptAmount: ['0.01', 'private'],
    sourceExempt: ['private'],
  })) for (const value of values) invalid([{ ...us('1.00'), [key]: value }], 'foreignPensions[0].' + key);
  for (const value of [undefined, 0, 'private', '-0.01', '1.01']) {
    invalid([{ ...other('1.00'), exemptAmount: value }], 'foreignPensions[0].exemptAmount');
  }
  invalid([{ ...other('1.00'), longTerm: true }], 'foreignPensions[0].longTerm');
  const { longTerm, ...noHistory } = us('1.00');
  const { exemptAmount, ...noAmount } = other('1.00');
  invalid([noHistory], 'foreignPensions[0].longTerm');
  invalid([noAmount], 'foreignPensions[0].exemptAmount');
  invalid([other('1.00')], 'foreignPensions[0].sourceExempt', tax('GBR'));
});

test('scope and uncertainty give reasons, with no figures or demands for inapplicable follow-ups', () => {
  const stopped = { country: 'USA', kind: 'other', amount: '12.00', meetsConditions: false };
  expect(run([stopped], tax())).toEqual({ status: 'unsupported', reasons: [{
    code: 'FOREIGN_PENSION_CONDITIONS', field: 'foreignPensions[0].meetsConditions', cra: 'T1 line 11500 and Form T2209',
    message: 'BrightTax cannot calculate a foreign tax credit for pensions yet. If foreign tax was withheld or paid, check Form T2209. Lump sums, death benefits, transfers, U.S. IRAs, 401(k) plans and railroad payments need separate review.',
  }] });
  blocked([{ ...stopped, kind: 'socialSecurity' }], 'FOREIGN_PENSION_CONDITIONS');
  blocked([us('1.00', null)], 'US_SOCIAL_SECURITY_HISTORY');
  blocked([us('1.00'), us('2.00', true)], 'US_SOCIAL_SECURITY_HISTORY');
  blocked([us('1.00', true), us('2.00')], 'US_SOCIAL_SECURITY_HISTORY');
  expect(run([other('1.00', null)], tax('GBR'))).toEqual({ status: 'unsupported', reasons: [{
    code: 'FOREIGN_PENSION_EXEMPTION', field: 'foreignPensions[0].exemptAmount', cra: 'T1 lines 11500 and 25600',
    message: 'Contact the CRA to check how much of this pension is tax-free in Canada under a treaty. Then enter that amount in Canadian dollars.',
  }] });
  blocked([{ ...other('1.00'), sourceExempt: null }], 'FOREIGN_PENSION_SOURCE', tax('GBR'));
  blocked([{ ...other('1.00'), sourceExempt: false }], 'FOREIGN_PENSION_SPLIT', { ...tax('GBR'), ...give('0.50') });
  expect(run([us('1.00')], { residentOfSaskatchewanAllYear: false })).toMatchObject({ status: 'unsupported', reasons: [{ field: 'residentOfSaskatchewanAllYear' }] });
  for (const key of ['pensionIncome', 'otherDeductions', 'otherInvestmentIncome', 'foreignIncomeTax']) {
    blocked([us('1.00')], QUESTIONS[key as keyof typeof QUESTIONS].code, { questions: { ...questions, [key]: true } });
  }
});

// 5000-D1 p5. Rows 3 and 4 are zero. Both 31400 age tables allow taxable foreign pensions.
const deductionLabel = 'Foreign pension income included in the amount on line 11500 of your return and deducted on line 25600 of your return';
const usBasis = (i: number) => ['country', 'kind', 'amount', 'longTerm'].map(key => field(key, i));
const otherBasis = (i: number) => ['country', 'kind', 'exemptAmount'].map(key => field(key, i));
const rates = (long: boolean) => [rate(long ? 'usSocialSecurityLongTermRate' : 'usSocialSecurityExemptionRate'), rate('usSocialSecurityContinuityDate')];

test.each([
  // 15% of 3 cents rounds to zero. 15% of 10 cents is 1.5 cents. Two 2-cent entries round once, to 1.
  [false, '0.03', zero, 0, 3, '15% of $0.03'],
  [false, '0.10', zero, 2, 8, '15% of $0.10'],
  [false, '0.02', '0.02', 1, 3, '15% of $0.04'],
  // 50% of 1 cent rounds up. Two 1-cent entries still give 1 cent in total.
  [true, '0.01', zero, 1, 0, '50% of $0.01'],
  [true, '0.01', '0.01', 1, 1, '50% of $0.02'],
] as const)('annual Social Security deduction, long term %s, %s plus %s', (long, a, b, deducted, left, text) => {
  const e = estimate([us(a, long), us(b, b === zero ? !long : long)]);
  const basis = [...usBasis(0), ...(b === zero ? [] : usBasis(1)), ...rates(long)];
  const working = 'Foreign pension treaty exemption: ' + text + ' in U.S. Social Security';
  e.check('25600', 'T1', deducted, 'Additional deductions (specify):', working, [prior('11500'), ...basis]);
  e.check('2', '5000-D1', deducted, deductionLabel, working, basis);
  expect(e.amount('25700')).toBe(deducted);
  expect(e.amount('31400')).toBe(left);
  expect(e.amount('58360', 'SK428')).toBe(left);
  expect(e.amount('26000')).toBe(left);
});

test('Canadian, German and U.S. amounts together, with a paper filing note for each foreign pension', () => {
  // 250 + 1,000 + 500 = 1,750. Deduct 150 + 200. Federal credit base 1,400, SK limit 1,000.
  const e = estimate([us('1000.00'), { ...other('500.00', '200.00', 'DEU'), kind: 'socialSecurity' }],
    { t4aSlips: [{ box016: '250.00', box022: '50.00', hasOtherBoxes: false }] });
  e.check('11500', 'T1', 175000, 'Other pensions and superannuation', 'Pension income before treaty deductions: $250.00 + $1,000.00 + $500.00', [
    { kind: 'input', name: 't4aSlips[0].box016' }, field('amount'), field('amount', 1), field('meetsConditions'), field('meetsConditions', 1),
    { kind: 'input', name: 'birthYear' }, rate('seniorLatestBirthDate'), { kind: 'input', name: 'pensionFromSpouseDeath' },
  ]);
  const working = 'Foreign pension treaty exemption: 15% of $1,000.00 in U.S. Social Security + $200.00';
  const basis = [...usBasis(0), ...otherBasis(1), ...rates(false)];
  e.check('25600', 'T1', 35000, 'Additional deductions (specify):', working, [prior('11500'), ...basis]);
  e.check('2', '5000-D1', 35000, deductionLabel, working, basis);
  expect(['1','2','3','4','5','6','7','8'].map(e.d1)).toEqual([175000,35000,0,0,35000,140000,0,140000]);
  expect(e.amount('31400')).toBe(140000);
  expect(e.amount('58360', 'SK428')).toBe(100000);
  expect(e.outcome).toEqual({ kind: 'refund', amount: 5000 });
  expect(e.checklist.filter(n => n.code === 'FOREIGN_PENSION_NOTE').map(n => n.message)).toEqual([
    'On a paper return, attach a note naming the country and type of social security pension. Specify the U.S. Social Security deduction on line 25600.',
    'On a paper return, attach a note naming the country and type of social security pension. Check the treaty and CRA line 25600 for any tax-free part. Specify any deduction on line 25600.',
  ]);
});

test('zero, partial and full treaty exemption on a private U.S. pension', () => {
  // 1,000 less 0, 999.99 or 1,000 gives 1,000, one cent or zero on both credits.
  for (const [exempt, deduction, left, shown] of [[zero, 0, 100000, '$0.00'], ['999.99', 99999, 1, '$999.99'], ['1000.00', 100000, 0, '$1,000.00']] as const) {
    const e = estimate([other('1000.00', exempt, 'USA')]);
    const working = 'Foreign pension treaty exemption: ' + shown;
    e.check('11500', 'T1', 100000, 'Other pensions and superannuation', 'Pension income before treaty deductions: $1,000.00',
      [field('amount'), field('meetsConditions')]);
    e.check('2', '5000-D1', deduction, deductionLabel, working, otherBasis(0));
    if (deduction) e.check('25600', 'T1', deduction, 'Additional deductions (specify):', working, [prior('11500'), ...otherBasis(0)]);
    else { e.blank('25600'); e.blank('25700'); }
    expect(e.amount('31400')).toBe(left);
    expect(e.amount('58360', 'SK428')).toBe(left);
    expect(e.checklist.find(n => n.code === 'FOREIGN_PENSION_NOTE')?.message).toBe(
      'On a paper return, attach a note naming the country and type of pension. Check the treaty and CRA line 25600 for any tax-free part. Specify any deduction on line 25600.');
  }
});

test.each([
  // D1 row 8 after a $500 deduction, either side of the SK428 and federal maxima.
  ['1499.99', 99999, 99999], ['1500.00', 100000, 100000], ['1500.01', 100001, 100000],
  ['2499.99', 199999, 100000], ['2500.00', 200000, 100000], ['2500.01', 200000, 100000],
] as const)('pension caps for %s', (amount, federal, sk) => {
  for (const birthYear of [1960, 1961]) {
    const e = estimate([other(amount, '500.00')], { birthYear });
    expect(e.amount('31400')).toBe(federal);
    expect(e.amount('58360', 'SK428')).toBe(sk);
  }
});

test('T1032 election on U.S. Social Security alone, on both returns', () => {
  // Gross 4,000 less 600 on D1 row 2 gives 3,400 on T1032 line 1. Half is 1,700.
  // Giver 23600 = 2,300, 25600 stays 600. Each partner has 1,700 taxable and eligible.
  const p = [us('4000.00')];
  const giver = estimate(p, { ...give('1700.00'), partner: { ...married.partner, netIncome: '1700.00' } });
  expect(['1','17','21','22','31','35','36','39'].map(id => giver.amount(id, 'T1032'))).toEqual([340000,340000,170000,170000,170000,0,0,0]);
  giver.check('35', 'T1032', 0, "Enter the total tax deducted from the transferring spouse's or common-law partner's pension income entered on line 17.",
    'Round once per slip, then add. No tax deducted from foreign pensions', [prior('17', 'T1032'), { kind: 'input', name: 'foreignPensions' }]);
  expect(['11500','21000','23600','25600','26000','31400','43700'].map(line => giver.amount(line))).toEqual([400000,170000,230000,60000,170000,170000,0]);
  invalid(p, 'pensionSplit.splitAmount', give('1700.01'));
  invalid([other('1.00', '1.00')], 'pensionSplit.splitAmount', give('0.01'));
  const receiver = estimate([], { ...married, partner: { ...married.partner, netIncome: '2300.00' },
    pensionSplit: { role: 'receiving', splitAmount: '1700.00', taxDeducted: zero, pensionAmountFromSplit: '1700.00', meetsConditions: true } });
  receiver.blank('25600');
  expect(['11600','23600','26000','31400','43700'].map(line => receiver.amount(line))).toEqual([170000,170000,170000,170000,0]);
});

test('OAS repayment on gross income, with age credits and benefits before the treaty deduction', () => {
  // D1 23500 row 15 = 94,454. Excess 1,000 × 15% = 150. 23600 = 94,304.
  // 25600 = 13,500. Age = 9,028 − 15% × (94,304 − 45,522). SK is over 81,633.
  const e = estimate([us('90000.00')], { birthYear: 1960, t4aOas: { box18: '4454.00', box20: null, box21: null, box22: null } });
  expect(['23400','23500','42200','23600','25600','26000','30100'].map(id => e.amount(id))).toEqual([9445400,15000,15000,9430400,1350000,8080400,171070]);
  expect(e.amount('58080', 'SK428')).toBe(0);
  // At 50,000, age amounts use 50,000, even though 25,000 is exempt. D1 and SK worksheet reduce by 15%.
  const b = estimate([us('50000.00', true)], { birthYear: 1950, benefits: { stable: true, ccb: 'no', cgeb: 'yes', children: [] } });
  expect(b.amount('30100')).toBe(835630);
  expect(b.amount('58080', 'SK428')).toBe(474490);
  if (b.benefits?.status !== 'estimate') throw new Error('Expected benefits');
  expect(moneyAt(b.benefits.result, ref('10', 'CGEB', '2026-07'))).toBe(5000000);
});

// T2209 pp1,3,4 and T2036 pp1–2. Net income 31,500 less 1,500 = 30,000.
// Federal = 4,350 − (16,129 + 2,000) × 14.5% = 1,721.29. Saskatchewan =
// 3,150 − (19,491 + 1,000) × 10.5% = 998.44. Tax paid abroad 150.
// At 1/30, credits 57.38 and 33.28. At 2/30, 114.75 and the remaining 35.25.
test.each([
  [true, 100000, '$1,000.00', 5738, 3328, 262907],
  [false, 200000, '$2,000.00', 11475, 3525, 256973],
] as const)('source exemption %s affects only the numerator, Canadian exemption always reduces net income', (sourceExempt, income, text, fed, sk, balance) => {
  const pensions = [{ ...other('2500.00', '1500.00'), sourceExempt }, other('28000.00', zero, 'FRA')];
  const e = estimate(pensions, tax('GBR'));
  const fields = ['country', 'interest', 'dividends'].map(key => ({ kind: 'input', name: 'foreignIncome[0].' + key }));
  e.check('43300', 'T2209', income, 'Net foreign non-business income (2)',
    'Lesser of ' + text + ' and net income after deductions, $30,000.00',
    [...fields, ...['country','kind','amount','exemptAmount','sourceExempt'].map(k => field(k)), prior('23600'), prior('25600')]);
  e.check('2', 'T2209', fed, 'Line 2', text + ' divided by ($31,500.00 minus $1,500.00) times $1,721.29',
    [prior('43300', 'T2209'), prior('23600'), prior('25600'), prior('42900')]);
  expect(e.amount('40500')).toBe(fed);
  expect(e.amount('70', 'SK428')).toBe(sk);
  expect(e.outcome).toEqual({ kind: 'balanceOwing', amount: balance });
  expect(e.checklist.some(n => n.code === 'FOREIGN_TAX_UNUSED')).toBe(sourceExempt);
});

test('Article XVIII(5) keeps even the Canadian taxable portion off 43300. No claim for untaxed countries', () => {
  // Same 30,000 as above. US 10,000 × 85% + Canadian interest 20,500 + US dividends 1,000.
  const e = estimate([us('10000.00')], { ...tax(), ...interest('20500.00') });
  expect(e.amount('43300', 'T2209')).toBe(100000);
  expect(e.amount('40500')).toBe(5738);
  expect(e.amount('70', 'SK428')).toBe(3328);
  expect(e.outcome).toEqual({ kind: 'balanceOwing', amount: 262907 });
  // Entirely exempt pension, no source question. The 1,000 of dividends remains.
  expect(estimate([other('100.00', '100.00')], tax('GBR')).amount('43300', 'T2209')).toBe(100000);
  // Source-exempt amounts never need an allocation of split pension income to T2209.
  for (const p of [us('100.00'), { ...other('100.00', zero, 'USA'), sourceExempt: true }]) {
    expect(estimate([p], { ...tax(), ...give('1.00') }).amount('43300', 'T2209')).toBe(100000);
  }
});

test.each(['200.00', '200.01'])('T2209 groups only the matching taxable pension at total tax %s', total => {
  // Two 1,000 dividends, only one country gets a taxable pension of 400 − 100.
  const combined = total === '200.00';
  const e = estimate([{ ...other('400.00', '100.00'), sourceExempt: false }, us('100.00')], {
    ...tax(), foreignIncome: [...tax('USA', '100.00').foreignIncome, ...tax('GBR', combined ? '100.00' : '100.01').foreignIncome],
  });
  if (combined) expect(e.amount('43300', 'T2209')).toBe(230000);
  else {
    expect(e.amount('43300', 'T2209', 'Country 1')).toBe(100000);
    expect(e.amount('43300', 'T2209', 'Country 2')).toBe(130000);
  }
});

test('T691 with no minimum tax. Signed taxable income can be negative even when T1 stops at zero', () => {
  // T1A B = 100 and E includes a 1 RRSP deduction. 23600 = 99.
  // T691 Part 1 row 1 = −1. No adjusted taxable income, so no AMT and no additional SK tax.
  const e = estimate([other('100.00', '100.00')], {
    rrsp: { unusedContributions: '1.00', deductionLimit: '1.00', contributionsMar4ToDec31of2025: zero, contributionsJan1ToMar2of2026: zero },
    minimumTaxCarryover: { available: '1.00', from2018: zero, claimed: zero, meetsConditions: true },
  });
  expect(['23600','25600','26000','41700'].map(id => e.amount(id))).toEqual([9900,10000,0,0]);
  expect(e.amount('1', 'T691', 'Part 1')).toBe(-100);
  expect(e.amount('103', 'T691', 'Part 1')).toBe(0);
  expect(e.amount('17', 'T691', 'Part 8')).toBe(100);
  e.blank('68', 'SK428');
  expect(e.outcome).toEqual({ kind: 'zero' });
  expect(e.checklist.find(n => n.code === 'TREATY_PENSION_LOSS')?.message).toBe(
    'Your deductions including the foreign pension treaty amount exceed your net income. Check Part 2 of Form T1A for a possible non-capital loss to carry to another year.');
});

test('T691 with minimum tax and an ordinary share gain. The treaty deduction never becomes exempt capital gains', () => {
  // 600,000 gain × 50% + 10,000 − 1,500 = 308,500. T691 23 restores the other 300,000.
  // Part 1 row 97 = (608,500 − 177,882) × 20.5% = 88,276.69.
  // (14,538 + 2,000) × 14.5% = 2,398.01. Half = 1,199.01. Minimum = 87,077.68.
  // Regular = 58,399.85 + (308,500 − 253,414) × 33% − 2,398.01 = 74,180.22.
  // SK = 18,024.49 + (308,500 − 152,750) × 14.5% − (19,491 + 1,000) × 10.5%
  // = 38,456.68 before adding half of the 12,897.46 excess. Total 131,983.09.
  const e = estimate([us('10000.00')], { capitalGains: { meetsConditions: true, dispositions: [
    { type: 'shares', proceeds: '600000.00', adjustedCostBase: zero, outlaysAndExpenses: zero },
  ] } });
  const row = (part: number, line: string) => e.amount(line, 'T691', 'Part ' + part);
  expect(['1','15','19','23','93','97','98','103'].map(id => row(1, id))).toEqual(
    [30850000,60000000,0,30000000,60850000,8827669,119901,8707768]);
  expect(e.result.lines.some(l => l.ref.form === 'T691' && l.ref.part === 'Part 1' && l.ref.line === '17')).toBe(false);
  expect([row(2,'7'),row(3,'15'),row(5,'11'),row(6,'14'),row(7,'14'),row(8,'17')]).toEqual(
    [7418022,7418022,1289746,8707768,1289746,1289746]);
  expect(e.amount('41700')).toBe(8707768);
  expect(e.amount('68', 'SK428')).toBe(644873);
  expect(e.outcome).toEqual({ kind: 'balanceOwing', amount: 13198309 });
  // Substitute 1,000 in dividends with 150 tax for 1,000 of taxable pension.
  // Part 4 counts only the taxed dividend. Special credit uses the higher of 100 or the federal credit.
  const mixed = estimate([us('8000.00'), other('700.00', zero, 'DEU')], {
    ...tax(), capitalGains: { meetsConditions: true, dispositions: [
      { type: 'shares', proceeds: '600000.00', adjustedCostBase: zero, outlaysAndExpenses: zero },
    ] },
  });
  expect(['2','6','7','11'].map(id => mixed.amount(id, 'T691', 'Part 4'))).toEqual([100000,20500,10000,15000]);
  expect(mixed.amount('41700')).toBe(8692768);
});

test('T1A Part 2 includes treaty amounts in B at the loss boundary', () => {
  // A = 100. B = loss of 85 + treaty 15. Another cent of loss leaves G = 0.01.
  const rent = (insurance: string) => ({ rentalIncome: { grossRents: zero, otherIncome: zero,
    expenses: { ...Object.fromEntries(expenseKeys.map(k => [k, zero])), insurance }, personalPortion: zero, meetsConditions: true } });
  const abil = (grossLoss: string) => ({ businessInvestmentLoss: { grossLoss, priorDeductions: zero, priorReductions: zero, election: false, meetsConditions: true } });
  const p = [us('100.00')];
  expect(estimate(p, rent('85.00')).amount('26000')).toBe(0);
  blocked(p, 'RENTAL_LOSS_CARRY', rent('85.01'));
  // 170 × 50% = 85. 170.02 × 50% = 85.01.
  expect(estimate(p, abil('170.00')).amount('26000')).toBe(0);
  blocked(p, 'BUSINESS_INVESTMENT_LOSS_CARRY', abil('170.02'));
  // A = 100 plus taxable gain of 10, B = 85.01 + 10 + 15. Neither later deduction alone causes the stop.
  const losses = { t5Slips: [{ box18: '20.00', hasOtherBoxesOrCodes: false }],
    netCapitalLosses: { available: '10.00', claimed: '10.00', meetsConditions: true } };
  expect(run(p, { ...rent('85.01'), ...losses })).toMatchObject({ status: 'unsupported', reasons: [{
    field: 'netCapitalLosses.claimed', code: 'RENTAL_LOSS_CARRY',
    message: 'This claim and your rental or business loss may leave a loss to carry over. Check Form T1A. You can claim less on line 25300 so your deductions on lines 24400, 24900, 25000, 25300 and 25600 together do not exceed your net income.',
  }] });
  const farming = { agriPrograms: false, method: 'accrual', income: {}, expenses: { 9811: '85.01' },
    inventory: null, homeOffice: null, meetsConditions: true, lossType: 'restricted' };
  expect(run(p, { farming, ...losses })).toMatchObject({ status: 'unsupported', reasons: [{
    field: 'netCapitalLosses.claimed', code: 'FARM_LOSS_CARRY', message: expect.stringContaining('25300 and 25600'),
  }] });
  // A = 110. B without 25300 = 95.01 + 15. Even dropping the claim cannot help.
  expect(run(p, { ...rent('95.01'), ...losses })).toMatchObject({ status: 'unsupported', reasons: [{
    field: 'rentalIncome', code: 'RENTAL_LOSS_CARRY',
  }] });
});

test('overflow is a field error on gross income, mixed slips and deductions, including when the pension is entirely exempt', () => {
  // Maximum safe cents plus one cent must fail even if line 26000 would be zero.
  invalid([us(max), us('0.01')], 'foreignPensions[1].amount');
  invalid([other('0.01', '0.01')], 'foreignPensions[0].amount', { t4aSlips: [{ box016: max, hasOtherBoxes: false }] });
  invalid([other(max, max)], 'otherInterest.noSlip', interest('0.01'));
  invalid([other('0.01', '0.01')], 'foreignPensions', {
    nonCapitalLosses: { available: max, claimed: max, meetsConditions: true, rentalOrResource: false },
  });
  expect(estimate([other(max, max)]).amount('25600')).toBe(Number.MAX_SAFE_INTEGER);
});
