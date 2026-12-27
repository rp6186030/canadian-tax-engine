// Invented entries. Amounts in cents from 5000-R, D1, T1032, T2209, T2036, T1A, T691 and SK428 E (25).
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { FOREIGN_PENSION_QUESTIONS } from '../../engine/input/sections/foreignPensions';
import { pensionTaxHelp } from '../../engine/input/sections/foreignPensionTax';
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
    taxPaid: 'How much foreign income tax did you pay on this pension for 2025? Include tax taken off your payments. Count it only once, before refunds. Leave this blank or enter 0.00 if there was none. Leave out Medicare premiums and pension plan contributions. Use Canadian dollars and the same exchange rate as for the pension.',
    eligibleTax: 'How much of that foreign tax counts for the Canadian credit? Enter it in Canadian dollars. Enter 0.00 if none counts. Choose unsure if you cannot tell.',
    taxConditions: 'Are these statements true for this pension? Answer no if unsure.',
    meetsConditions: `Are all these statements true for this pension? Answer no if unsure.
- These were regular pension payments to me. They were not a lump sum or a death benefit. A regular survivor pension counts.
- I included all foreign income tax paid or withheld on this pension. If I left the tax box blank or entered zero, there was none.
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
    sourceExempt: 'For the part taxable in Canada, does a treaty exempt it from tax in the country that paid the pension? Having no tax withheld does not settle this. Choose unsure if you cannot tell. If only part of that amount is exempt there, enter the parts separately. Ask the CRA if you cannot separate them.',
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
    message: 'BrightTax covers regular foreign pensions, including regular survivor pensions. Lump sums, death benefits, transfers, U.S. IRAs, 401(k) plans and railroad payments need separate review. If you answered no only because foreign tax was taken off, enter that tax and answer again.',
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

// #278. XYZ stands for an invented source country. Its final tax and treaty amounts are inputs.
const paid = (eligibleTax: string | null = '400.00', taxPaid = '500.00', country = 'XYZ') => ({
  ...other('2500.00', '500.00', country), sourceExempt: false, taxPaid, eligibleTax, taxConditions: true,
});
const creditFields = ['country', 'kind', 'amount', 'exemptAmount', 'sourceExempt'];
const taxFields = [...creditFields, 'taxPaid', 'eligibleTax', 'taxConditions'].map(key => field(key));

test('pension-only claim uses final tax without the investment cap or a 23200 deduction', () => {
  // T1 30,500 less treaty 500. Federal 30,000 × 14.5% less 2,628.71 = 1,721.29.
  // SK428 30,000 × 10.5% less 2,151.56 = 998.44. T2209 and T2036 use 2,000/30,000.
  const e = estimate([paid()], interest('28000.00'));
  expect(['11500','23600','25600','26000','31400'].map(id => e.amount(id))).toEqual([250000,3050000,50000,3000000,200000]);
  e.blank('23200');
  e.blank('43700');
  e.check('43100', 'T2209', 40000, 'Non-business income tax paid to a foreign country (1)',
    'Eligible pension tax: $400.00 of $500.00 paid or withheld', [...taxFields, rate('foreignTaxCountryThreshold')]);
  e.check('43300', 'T2209', 200000, 'Net foreign non-business income (2)',
    'Lesser of $2,000.00 and net income after deductions, $30,000.00',
    [...creditFields.map(k => field(k)), prior('23600'), prior('25600')]);
  e.check('2', 'T2209', 11475, 'Line 2', '$2,000.00 divided by ($30,500.00 minus $500.00) times $1,721.29',
    [prior('43300','T2209'), prior('23600'), prior('25600'), prior('42900')]);
  expect(['3','12','13'].map(id => e.amount(id, 'T2209'))).toEqual([11475,11475,11475]);
  expect(e.amount('40500')).toBe(11475);
  expect(['1','2','3','4','5'].map(id => e.amount(id, 'T2036'))).toEqual([40000,11475,28525,6656,6656]);
  expect(e.amount('70','SK428')).toBe(6656);
  expect(e.outcome).toEqual({ kind: 'balanceOwing', amount: 253842 });
  expect(e.checklist.map(n => n.code)).not.toContain('FOREIGN_TAX_UNUSED');
  expect(e.checklist.map(n => n.message)).toContain('Keep proof of your pension and the foreign tax paid. For a paper return, include Form T2209, your calculations, supporting documents and Form T2036 if applicable. Check page 2 of T2209 for U.S. records and translation rules. Tell the CRA if the tax changes.');
  const low = estimate([paid()]);
  expect([low.amount('40500'), low.amount('70','SK428')]).toEqual([0,0]);
  expect(low.outcome.kind).toBe('zero');
});

// Same forms as above. Federal share 114.75, combined maximum 114.75 + 66.56 = 181.31.
test.each([
  ['114.74',11474,0], ['114.75',11475,0], ['114.76',11475,1],
  ['181.30',11475,6655], ['181.31',11475,6656], ['181.32',11475,6656],
] as const)('Canadian limits at %s of qualifying pension tax', (amount, fed, sk) => {
  const e = estimate([paid(amount)], interest('28000.00'));
  expect([e.amount('40500'),e.amount('70','SK428')]).toEqual([fed,sk]);
  expect(e.outcome).toEqual({ kind: 'balanceOwing', amount: 271973 - fed - sk });
});

test('Article XVIII(2)(a) uses gross regular payments. No silent reduction or credit for a refund', () => {
  // 2,500 gross × 15% = 375.00, even though only 2,000 is taxable here.
  for (const amount of ['374.99','375.00']) {
    const e = estimate([paid(amount,'500.00','USA')]);
    e.check('43100','T2209', amount === '374.99' ? 37499 : 37500, 'Non-business income tax paid to a foreign country (1)',
      'Eligible pension tax: $' + amount + ' of $500.00 paid or withheld',
      [...taxFields,rate('usPeriodicPensionTaxRate'),rate('foreignTaxCountryThreshold')]);
  }
  expect(run([paid('375.01','500.00','USA')])).toEqual({ status: 'invalid', problems: [{
    field: 'foreignPensions[0].eligibleTax', message: 'Count no more than $375.00 here. That is 15% of the U.S. pension you entered. A difference of a few cents can come from rounding. If clearly more than 15% was taken off, ask the U.S. tax authority whether you can get the rest back.',
  }] });
  for (const amount of ['499.99','500.00']) expect(estimate([paid(amount)]).amount('43100','T2209')).toBe(amount === '499.99' ? 49999 : 50000);
  invalid([paid('500.01')], 'foreignPensions[0].eligibleTax');
  estimate([paid(zero)]).blank('40500');
  const cent = estimate([paid('0.01')], interest('28000.00'));
  expect(cent.amount('40500')).toBe(1);
  expect(cent.amount('70','SK428')).toBe(0);
});

test('tax withheld on an exempt pension never earns a credit, even with dividends from the same country', () => {
  const full = { ...other('500.00','500.00','USA'), taxPaid: '40.00' };
  const source = { ...other('500.00',zero,'USA'), sourceExempt: true, taxPaid: '40.00', taxConditions: true };
  const social = { ...us('1000.00'), taxPaid: '50.00', taxConditions: true };
  const e = estimate([full,source,social], tax());
  // T1 11500 500+500+1,000. 25600 = 500+150. Only the $1,000 dividend with $150 tax remains.
  expect([e.amount('11500'),e.amount('25600'),e.amount('43300','T2209'),e.amount('43100','T2209')]).toEqual([200000,65000,100000,15000]);
  expect(e.checklist.filter(n => n.code === 'FOREIGN_PENSION_TAX_EXEMPT').map(n => n.message)).toEqual([
    'This pension is tax-free in Canada under the treaty. You cannot claim a Canadian credit for tax paid on it.',
    ...Array(2).fill('The tax treaty leaves this income out of your Canadian foreign tax credit. Ask the foreign tax authority about any tax it should return.'),
  ]);
  for (const p of [full,source,social]) estimate([p]).blank('43100','T2209');
  estimate([{ ...paid('0.01'), exemptAmount: '2499.99' }]).check('43300','T2209',1,'Net foreign non-business income (2)',
    'Lesser of $0.01 and net income after deductions, $0.01', [...creditFields.map(k => field(k)), prior('23600'),prior('25600')]);
  invalid([{ ...paid(), exemptAmount: '2500.01' }], 'foreignPensions[0].exemptAmount');
});

test('one country combines regular pensions, direct dividends, T3, T5 and T5013 only once', () => {
  const e = estimate([paid(),paid(zero),{ ...other('100.00',zero,'XYZ'), sourceExempt: true }], {
    ...tax('XYZ'), ...interest('20000.00'),
    t3Conditions: true, t3Slips: [{ hasOtherBoxesOrCodes: false, foreignCountry: 'XYZ', box25: '100.00', box34: '20.00' }],
    t5Slips: [{ hasOtherBoxesOrCodes: false, foreignCountry: 'XYZ', box15: '200.00', box16: '40.00' }],
    t5013Conditions: true, t5013Slips: [{ box002: '0', hasOtherBoxesOrCodes: false, foreign: [{ country: 'XYZ', box135: '300.00', box171: '60.00' }] }],
  });
  // T2209 note 1: full 400 pension and 20 allocated, 150 + 30 + 45 limited investments.
  // Note 2: 2 × 2,000 + 1,000 + 100 + 200 + 300. No credit on the refunded 500.
  expect([e.amount('43100','T2209'),e.amount('43300','T2209')]).toEqual([64500,560000]);
  expect(e.checklist.find(n => n.code === 'FOREIGN_TAX_UNUSED')?.message).toBe(
    'Some foreign tax was left out of your credits. Check with the CRA whether any unused tax on direct investments, T5 slips or T5013 box 171 qualifies for line 23200. Leave out pension tax and T3 box 34. BrightTax did not claim this deduction.');
});

test('the first cent of pension tax brings untaxed income from the same country into the treaty checks', () => {
  const t3 = { box25: '300.00', foreignCountry: 'XYZ', hasOtherBoxesOrCodes: false };
  const slip = (treatyExempt?: boolean | null) => ({ t3Conditions: true, t3Slips: [{ ...t3, treatyExempt }] });
  const p = paid('0.01');
  for (const t of [undefined,null]) {
    invalid([p], 't3Slips[0].treatyExempt', slip(t));
    estimate([paid(zero)], slip(t)).blank('40500');
  }
  for (const t of [true,false]) {
    // 2,000 pension plus 300 only if not treaty-exempt, for a new or previously taxed country.
    expect(estimate([p], slip(t)).amount('43300','T2209')).toBe(t ? 200000 : 230000);
  }
  invalid([p,other('1.00',zero,'XYZ')], 'foreignPensions[1].sourceExempt');
  invalid([p], 'foreignIncome[0].treatyExempt', tax('XYZ',zero));
  invalid([p], 't5Slips[0].treatyExempt', { foreignIncomeConditions: true, t5Slips: [{ foreignCountry: 'XYZ', box15: '300.00', hasOtherBoxesOrCodes: false }] });
  estimate([p], { t3Conditions: true, t3Slips: [{ ...t3, foreignCountry: 'USA' }] }).blank('23200');
});

test.each(['49.99','50.00','50.01'])('country sheets depend on final pension tax %s, never on withholding', amount => {
  const e = estimate([paid(amount),other('100.00',zero,'FRA')], tax());
  // 150 + 49.99/50/50.01. Country with no tax stays outside even in the combined amount.
  if (amount === '50.01') {
    for (const [country, income, tax] of [['Country 1',100000,15000],['Country 2',200000,5001]] as const) {
      expect(e.amount('43300','T2209',country)).toBe(income);
      expect(e.amount('1','T2036',country)).toBe(tax);
    }
    blocked([paid(amount)],'FOREIGN_COUNTRY_SPLIT',tax('VARIOUS'));
  } else {
    expect(e.amount('43300','T2209')).toBe(300000);
    expect(e.amount('43100','T2209')).toBe(amount === '49.99' ? 19999 : 20000);
    expect(estimate([paid(amount)],tax('VARIOUS')).amount('43300','T2209')).toBe(300000);
  }
});

test('T691 includes tax-bearing pension payments before the 43300 ceiling, excluding a separate untaxed payment', () => {
  // T1 taxable 427,000 interest − 400,000 domestic interest costs + 2,000 + 1,000 = 30,000.
  // Part 1 adds back 200,000. (230,000 − 177,882) × .205
  // less half of 2,628.71 = 9,369.83. Regular 1,721.29 × 3,000/30,000 = 172.13 credit.
  const expenses = { ...interest('427000.00'), investmentExpenses: {
    interestExpenses: '400000.00', carryingCharges: zero, otherExpenses: zero, meetsConditions: true,
  } };
  const untaxed = { ...other('1000.00',zero,'XYZ'), sourceExempt: false };
  const amt = (tax: string) => estimate([paid(tax,tax),untaxed], expenses);
  // Part 4 row 6 = 2,000 × 20.5% = 410. 66.6666% of 614.99, 615, 615.01 rounds to 409.99, 410 and 410.01.
  for (const [amount, weighted] of [['614.99',40999],['615.00',41000],['615.01',41001]] as const) {
    const e = amt(amount);
    expect(['7','11'].map(id => e.amount(id,'T691','Part 4'))).toEqual([weighted,Math.min(41000,weighted)]);
  }
  const e = amt('700.00');
  const row = (part: number, id: string) => e.amount(id,'T691','Part ' + part);
  expect(e.amount('40500')).toBe(17213);
  expect(['2','4','6','7','9','10','11'].map(id => row(4,id))).toEqual([200000,200000,41000,46667,46667,41000,41000]);
  expect(getLine(e.result,ref('2','T691','Part 4')).basis).toContainEqual({ kind: 'input', name: 'foreignPensions' });
  // Part 5: 9,369.83 − 410 − (1,721.29 − 172.13) = 7,410.67. Part 7: offset 237.87 × 466.67/700.
  expect([row(5,'11'),row(7,'12'),row(7,'14'),e.amount('41700')]).toEqual([741067,15858,748996,895983]);
  // SK adds 3,824.27. 10% × 4,822.71 exceeds 700 − 410. Final 8,959.83 + 4,822.71 − 290.
  expect([e.amount('2','T2036'),e.amount('70','SK428')]).toEqual([41000,29000]);
  expect(e.outcome).toEqual({ kind: 'balanceOwing', amount: 1349254 });
  blocked([paid('700.00','700.00'),paid('1.00','1.00','ABC')], 'MINIMUM_TAX_FOREIGN_SPLIT', expenses);
});

const regional = `Are these statements true for this pension? Answer no if unsure.
- Apart from Canadian tax, I paid income tax on it only to the national government of the country that paid the pension. No state, province, city or other local government in that country taxed it.`;
const confirmed = regional + '\n- I checked the final tax on this pension against any treaty limit. I left out tax on the tax-free part and any tax anyone can get back.';
const ownUS = '\n- These were regular U.S. pension payments for my own benefit. I counted no more than 15% of the pension before tax. If I am a U.S. citizen, I also counted no more than the U.S. tax I would owe on this pension if I were not a citizen.';
const separated = `
- If some payments had tax taken off and others did not, I entered them as separate pensions.
- I am not claiming expenses or other deductions against this pension, apart from the part that is tax-free in Canada.
- If I sold property or investments in that country outside a registered plan, a treaty exempts any gain there. Leave out gains reported in T3 notes.`;

test('the treaty example follows the documents and the U.S. limit is only explained for U.S. pensions', () => {
  const help = [
    'Start with your foreign tax assessment and proof of payment. If the tax taken off was final, use the pension tax slip.',
    'For example, if the treaty allows 15% of a $10,000 pension, the most you can count is $1,500. If $2,000 was taken off and your final tax was $1,200, enter $1,200.',
    'Count only income tax you paid for 2025 on the part of this pension taxed in both countries. Leave out any tax returned to you or anyone else, or that anyone can get back.',
    'Check the pension section of Canada’s tax treaty with that country. If it sets a limit, use no more than that limit, even if more was taken off. Ask the foreign tax authority whether you can get the rest back.',
    'Enter payments separately if the treaty limit or the share taken off changed.',
    'If your assessment covers other income, ask the foreign tax authority or your tax preparer for the amount for this pension for 2025.',
    "If that country's tax year is not January to December, the tax may need to be divided between the years to match 2025. Ask your tax preparer or the CRA if you are unsure how.",
    'If you are unsure about the treaty or the tax on the taxable part, check with the CRA.',
  ];
  expect(pensionTaxHelp('XYZ')).toBe(help.join('\n'));
  help.splice(4, 0, 'For a regular U.S. pension, count no more than 15% of each payment before tax. If you are a U.S. citizen, also count no more than the U.S. tax you would owe on it if you were not a citizen. Check with the CRA if you are unsure.');
  expect(pensionTaxHelp('USA')).toBe(help.join('\n'));
});

test('only applicable statements in the missing or failed pension tax box, including the regional-only stop', () => {
  const cases = [
    [paid(), confirmed + separated], [paid(zero), confirmed], [paid('1.00','2.00','USA'), confirmed + ownUS + separated],
    [{ ...us('1000.00'), taxPaid: '20.00' }, regional], [{ ...paid(null), sourceExempt: true }, regional],
  ] as const;
  for (const [p, prompt] of cases) {
    const blank: Record<string, unknown> = { ...p };
    delete blank.taxConditions;
    expect(run([blank])).toEqual({ status: 'invalid', problems: [{ field: 'foreignPensions[0].taxConditions', message: prompt }] });
    for (const taxConditions of [false,null]) {
      expect(run([{ ...p, taxConditions }])).toEqual({ status: 'unsupported', reasons: [{
        field: 'foreignPensions[0].taxConditions', code: 'FOREIGN_PENSION_TAX_CONDITIONS', cra: 'Form T2209 notes 1 and 2',
        message: 'Check the foreign tax confirmation for this pension. ' + (prompt === regional
          ? 'A state, province or local tax can change how the treaty applies. Ask the CRA how to report it on Form T2209.'
          : 'BrightTax needs confirmed pension tax from the paying country. Tax charged by another government, unclear treaty amounts, mixed payments, related deductions or sales may need a separate calculation. Check Form T2209 with the CRA.') + '\n' + prompt,
      }] });
    }
  }
});

test('unknown, incomplete, contradictory and unsafe tax amounts cannot produce an estimate', () => {
  const start = { ...other('1000.00'), taxPaid: '20.00' };
  invalid([start], 'foreignPensions[0].sourceExempt');
  blocked([{ ...start, sourceExempt: null }], 'FOREIGN_PENSION_SOURCE');
  const next = { ...start, sourceExempt: false };
  expect(run([next])).toEqual({ status: 'invalid', problems: [{
    field: 'foreignPensions[0].eligibleTax', message: FOREIGN_PENSION_QUESTIONS.eligibleTax,
  }] });
  expect(run([{ ...next, eligibleTax: null }])).toEqual({ status: 'unsupported', reasons: [{
    field: 'foreignPensions[0].eligibleTax', code: 'FOREIGN_PENSION_TAX_UNKNOWN', cra: 'Form T2209 note 1',
    message: 'Check your final tax and the treaty limit with the foreign tax authority or the CRA. BrightTax needs the amount for the part of this pension taxed in both countries.',
  }] });
  for (const key of ['taxPaid','eligibleTax']) for (const value of ['private',-1,'-0.01','90071992547409.92','1.0']) {
    invalid([{ ...paid(), [key]: value }], 'foreignPensions[0].' + key);
  }
  invalid([{ ...paid(), taxConditions: 'private' }], 'foreignPensions[0].taxConditions');
  invalid([paid(max,max),paid('0.01')], 'foreignPensions[1].eligibleTax');
  for (const taxPaid of [null,zero]) expect(run([{ ...other('10.00'), taxPaid, taxConditions: false }])).toEqual(run([other('10.00')]));
  expect(run([{ ...start, meetsConditions: false }])).toEqual({ status: 'unsupported', reasons: [{
    code: 'FOREIGN_PENSION_CONDITIONS', field: 'foreignPensions[0].meetsConditions', cra: 'T1 line 11500 and Form T2209',
    message: 'BrightTax covers regular foreign pensions, including regular survivor pensions. Lump sums, death benefits, transfers, U.S. IRAs, 401(k) plans and railroad payments need separate review.\n' + FOREIGN_PENSION_QUESTIONS.meetsConditions,
  }] });
});

test('monthly U.S. withholding can exceed the yearly credit limit by pennies', () => {
  // US$904.45 and US$135.67 × 12 × 1.4014 give $15,209.78 and $2,281.51.
  // Article XVIII(2)(a). 15% × $15,209.78 = $2,281.467, rounded to $2,281.47.
  const p = { ...paid('2281.51','2281.51','USA'), amount: '15209.78', exemptAmount: zero };
  expect(run([p])).toEqual({ status: 'invalid', problems: [{
    field: 'foreignPensions[0].eligibleTax',
    message: 'Count no more than $2,281.47 here. That is 15% of the U.S. pension you entered. A difference of a few cents can come from rounding. If clearly more than 15% was taken off, ask the U.S. tax authority whether you can get the rest back.',
  }] });
  expect(estimate([{ ...p, eligibleTax: '2281.47' }]).amount('43100','T2209')).toBe(228147);
});

test('leftover pension tax points to the visible answer that made the earlier amount inapplicable', () => {
  const noPension = 'Enter the gross pension or clear both the foreign tax paid and the amount that counts for the Canadian credit.';
  const cleared = 'The foreign tax paid box is blank or zero. Enter the tax paid or clear the earlier amount that counts for the Canadian credit.';
  for (const [p,key,message] of [
    [{ ...us(zero), taxPaid: '0.01' }, 'amount', noPension],
    [{ ...us(zero), eligibleTax: '0.01' }, 'amount', noPension],
    [paid('0.01',zero), 'taxPaid', cleared],
    [{ ...paid(), taxPaid: null }, 'taxPaid', cleared],
    [{ ...us('500.00'), taxPaid: '0.01', eligibleTax: '0.01' }, 'kind', 'You chose U.S. Social Security as the pension type. Clear the earlier amount that counts for the Canadian credit.'],
    [{ ...paid(), exemptAmount: '2500.00' }, 'exemptAmount', 'You entered the whole pension as tax-free in Canada. Clear the earlier amount that counts for the Canadian credit.'],
    [{ ...paid(), sourceExempt: true }, 'sourceExempt', 'You answered yes to the treaty exemption in the paying country. Clear the earlier amount that counts for the Canadian credit.'],
  ] as const) {
    expect(run([p])).toEqual({ status: 'invalid', problems: [{ field: 'foreignPensions[0].' + key, message }] });
  }
});

test('T1032 can split a pension excluded from T2209 or with all its tax refunded', () => {
  // T2209 p1 and folio 1.33. No tax left on 43100. T1032 row 35 never includes foreign tax.
  const split = { ...give('100.00'), ...interest('30000.00') };
  for (const [p,withholding] of [
    [us('500.00'), { taxPaid: '10.00' }],
    [{ ...other('500.00'), sourceExempt: true }, { taxPaid: '10.00' }],
    [{ ...other('2500.00','500.00','XYZ'), sourceExempt: false }, { taxPaid: '500.00', eligibleTax: zero }],
  ] as const) {
    const before = estimate([p], split);
    const after = estimate([{ ...p, ...withholding, taxConditions: true }], split);
    after.blank('43100','T2209');
    expect(after.amount('35','T1032')).toBe(0);
    expect(after.amount('21000')).toBe(10000);
    expect(after.result.lines.map(({ref,value}) => [ref,value])).toEqual(before.result.lines.map(({ref,value}) => [ref,value]));
    expect(after.outcome).toEqual(before.outcome);
  }
  // A taxed dividend leaves a treaty-exempt pension out of 43300, as does a different country.
  for (const p of [{ ...us('500.00'), taxPaid: '10.00', taxConditions: true }, { ...paid(null,'10.00','USA'), sourceExempt: true }, paid(zero)]) {
    expect(estimate([p], { ...split, ...tax() }).amount('43300','T2209')).toBe(100000);
  }
});

test('a transfer stops when the pension is on 43300 or the tax or treaty answer is unsure', () => {
  const split = give('100.00');
  const reason = {
    field: 'pensionSplit.splitAmount', code: 'FOREIGN_PENSION_SPLIT', cra: 'Form T2209, page 1 and note 2',
    message: 'BrightTax cannot split your pension because foreign tax on a foreign pension or other income from the same country counts for your Canadian credit. The split may change that credit. Check Forms T1032 and T2209 with the CRA.',
  };
  expect(run([paid()], split)).toEqual({ status: 'unsupported', reasons: [reason] });
  expect(run([paid(zero)], { ...split, ...tax('XYZ') })).toEqual({ status: 'unsupported', reasons: [reason] });
  blocked([paid(zero),paid()], 'FOREIGN_PENSION_SPLIT', split);
  blocked([{ ...paid(null), sourceExempt: null }], 'FOREIGN_PENSION_SOURCE', split);
  blocked([paid(null)], 'FOREIGN_PENSION_TAX_UNKNOWN', split);
});

test('a receiving partner keeps their own qualifying pension tax on T2209', () => {
  const e = estimate([paid()], { ...married, ...interest('30000.00'),
    pensionSplit: { role: 'receiving', splitAmount: '100.00', taxDeducted: zero, pensionAmountFromSplit: '100.00', meetsConditions: true } });
  // The $100 received is on 11600. Only the recipient’s own $2,500 less $500 exempt goes on 43300.
  expect([e.amount('11600'),e.amount('43300','T2209'),e.amount('43100','T2209')]).toEqual([10000,200000,40000]);
});
