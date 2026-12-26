// CRA 2025 base year tables, July 2026 to June 2027. Expected money in cents.
import { expectMinimumTax } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { createBenefitResult, createResult, getLine, moneyAt, type Result } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
const empty = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions };
const child = (birthYear = 2023, birthMonth = 1, sharedCustody = false, disabilityTaxCredit = false) =>
  ({
    birthYear, birthMonth, sharedCustody,
    ccb: birthYear * 100 + birthMonth >= 200807, cgeb: birthYear * 100 + birthMonth >= 200707,
    ...(birthYear * 100 + birthMonth >= 200807 && { disabilityTaxCredit: disabilityTaxCredit ? 'all' : 'none' }),
    ...([200707, 200710, 200801, 200804].includes(birthYear * 100 + birthMonth) && { birthdayOnFirst: 'no' }),
  });
const partner = (netIncome = '0.00') => ({
  maritalStatus: 'commonLaw', partner: { netIncome, claimPartnerAmount: false, meetsConditions: false },
});
type Fields = Record<string, unknown>;
const interest = (noSlip: string) => ({ noSlip, onTaxRefund: '0.00', creditedNotReceived: '0.00' });
const request = (children: ReturnType<typeof child>[] = []) => ({ stable: true, ccb: 'yes', cgeb: 'yes', children });
const run = (changes: Fields) => calculateReturn({ ...empty, ...changes }, files);
function tax(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
function estimate(income: string, children: ReturnType<typeof child>[] = [], changes: Fields = {}) {
  const young = !changes.maritalStatus && Number(changes.birthYear) * 100 + Number(changes.birthMonth) >= 200707;
  const entry = { ...request(children), ...(changes.partner ? { partnerSplitIncome: 'no', cgebPartner: 'yes' } : {}),
    ...(young && { under19Exception: 'no' }) };
  const { benefits } = tax({ otherInterest: interest(income), benefits: entry, ...changes });
  if (benefits?.status !== 'estimate' || benefits.ccb.status !== 'estimate' || benefits.cgeb.status !== 'estimate') {
    throw new Error('Expected both benefits');
  }
  return { ...benefits, ccb: benefits.ccb, cgeb: benefits.cgeb };
}
const row = (result: Result, form: 'CCB' | 'CGEB', line: string, part = '2026-07') => moneyAt(result, { form, part, line });
const dates = ['2026-07-20', '2026-08-20', '2026-09-18', '2026-10-20', '2026-11-20', '2026-12-11',
  '2027-01-20', '2027-02-19', '2027-03-19', '2027-04-20', '2027-05-20', '2027-06-18'];
const quarters = ['2026-07-03', '2026-10-05', '2027-01-05', '2027-04-05'];

// All eight CRA examples. In particular 17153 × 3.2% = 548.896 → 548.89,
// 21763 × 13.5% = 2938.005 → 2938.00 and 117153 × 9.5% = 11129.535 → 11129.53.
test.each([
  [1, '45000.00', 47341, 768359, 64029], [1, '100000.00', 367189, 448511, 37375],
  [2, '60000.00', 293800, 1337600, 111466], [2, '125000.00', 842472, 788928, 65744],
  [3, '50000.00', 223497, 1841403, 153450], [3, '150000.00', 1384824, 680076, 56673],
  [4, '45000.00', 155549, 2597651, 216470], [4, '200000.00', 2138953, 614247, 51187],
] as const)('CCB example, %i children and %s AFNI', (n, net, reduction, annual, amount) => {
  const { result, ccb } = estimate(net, Array(n).fill(child(n <= 2 ? 2023 : 2015)));
  expect(row(result, 'CCB', '12')).toBe(reduction);
  expect(ccb.annual).toBe(annual);
  expect(ccb.payments).toEqual(dates.map(date => ({ date, amount })));
});

// CRA chart, left to right for 0, 1, 2, 3, 4 children. The first row represents the whole range below the threshold.
const singles = [
  [0, 44500, 112400, 135800, 159200, 182600],
  [14000, 49372, 112400, 135800, 159200, 182600],
  [15000, 51372, 112400, 135800, 159200, 182600],
  [20000, 61372, 112400, 135800, 159200, 182600],
  ...[25000, 30000, 35000, 40000, 45000].map(n => [n, 67900, 112400, 135800, 159200, 182600]),
  [50000, 50060, 94560, 117960, 141360, 164760],
  [55000, 25060, 69560, 92960, 116360, 139760],
  [60000, 60, 44560, 67960, 91360, 114760],
  [65000, 0, 19560, 42960, 66360, 89760],
  [70000, 0, 0, 17960, 41360, 64760],
  [75000, 0, 0, 0, 16360, 39760],
  [80000, 0, 0, 0, 0, 14760],
  [85000, 0, 0, 0, 0, 0],
];
const couples = [
  [0, 89000, 112400, 135800, 159200, 182600],
  [48000, 81160, 104560, 127960, 151360, 174760],
  [50000, 71160, 94560, 117960, 141360, 164760],
  [55000, 46160, 69560, 92960, 116360, 139760],
  [60000, 21160, 44560, 67960, 91360, 114760],
  ...singles.slice(-5), // identical rows from $65,000 through $85,000
];
for (const [group, table, fields] of [['single', singles, {}], ['couple', couples, partner()]] as const) {
  for (const [net, ...annual] of table) test(`CGEB chart, ${group}, ${net}`, () => {
    expect(annual.map((_, n) => estimate(net + '.00', Array(n).fill(child()), fields).cgeb.annual)).toEqual(annual);
  });
}

// $44,610 × each first rate through the threshold. Above it use the printed whole-dollar constant.
test.each([
  [1, 7, [312263, 312269, 312270, 312300, 312303]],
  [2, 13, [602221, 602234, 602235, 602200, 602205]],
  [3, 19, [847571, 847589, 847590, 847600, 847608]],
  [4, 23, [1026007, 1026029, 1026030, 1026000, 1026009]],
  [5, 23, [1026007, 1026029, 1026030, 1026000, 1026009]],
] as const)('CCB thresholds with %i children', (n, firstDollar, second) => {
  const reduction = (net: string) => row(estimate(net, Array(n).fill(child())).result, 'CCB', '12');
  expect(['38236.00', '38236.99', '38237.00', '38237.01', '38238.00'].map(reduction)).toEqual([0, 0, 0, 0, firstDollar]);
  expect(['82846.00', '82846.99', '82847.00', '82847.01', '82848.00'].map(reduction)).toEqual(second);
});

test('CDB counts approvals separately. 3.2% or 5.7% of 17153 drops to 548.89 or 977.72', () => {
  const approved = child(2023, 1, false, true);
  for (const [list, last, reduction, maximum] of [
    [[approved, child()], 3, 54889, 348000], [[approved, approved], 5, 97772, 696000],
    [[approved, approved, approved], 5, 97772, 1044000],
  ] as const) {
    const amount = (net: string, line = '18') => row(estimate(net, [...list]).result, 'CCB', line);
    expect(['82846.00', '82846.99', '82847.00', '82847.01', '82848.00'].map(n => amount(n))).toEqual([0, 0, 0, 0, last]);
    expect(amount('100000.00', '19')).toBe(maximum - reduction);
    expect(amount('1000000.00', '19')).toBe(0);
  }
});

test('CGEB 2% from 11564 up to 234 at 23264, 5% from 46432 to zero at 60012, half-up', () => {
  const amount = (net: string) => estimate(net).cgeb.annual;
  expect(['11563.00','11563.99','11564.00','11564.01','11564.25','11565.00'].map(amount)).toEqual([44500,44500,44500,44500,44501,44502]);
  expect(['23263.00','23263.99','23264.00','23264.01','23265.00'].map(amount)).toEqual([67898,67900,67900,67900,67900]);
  expect(['46431.00','46431.99','46432.00','46432.01','46432.10','46433.00'].map(amount)).toEqual([67900,67900,67900,67900,67899,67895]);
  expect(['60011.00','60011.99','60012.00','60012.01','60013.00'].map(amount)).toEqual([5,0,0,0,0]);
  expect(estimate('11565.00').cgeb.payments).toEqual(quarters.map(date => ({ date, amount: 11126 }))); // 445.02 / 4
  expect(estimate('0.00', Array(5).fill(child())).cgeb.annual).toBe(206000); // 445 + 445 + 234 + 4 × 234
});

test('birthdays change the next payment month, including the 6, 18 and 19 examples', () => {
  // March 2027 birthday, 9 × 8157/12 + 3 × 6883/12. December 2026 birthday, 6 × 6883/12.
  const six = estimate('0.00', [child(2021, 3)]).ccb;
  expect(six.annual).toBe(783850);
  expect(six.payments).toEqual(dates.map((date, i) => ({ date, amount: i < 9 ? 67975 : 57358 })));
  const adult = estimate('0.00', [child(2008, 12)]);
  expect(adult.ccb.annual).toBe(344150);
  expect(adult.ccb.payments).toEqual(dates.slice(0, 6).map(date => ({ date, amount: 57358 })));
  expect(adult.cgeb.annual).toBe(112400);
  // RC4210, two children and a partner. August birthday leaves one in October.
  expect(estimate('0.00', [child(2007, 8), child()], partner()).cgeb.payments)
    .toEqual(quarters.map((date, i) => ({ date, amount: i ? 28100 : 33950 })));
  expect(estimate('0.00', [child(2007, 10)]).cgeb.payments)
    .toEqual(quarters.map((date, i) => ({ date, amount: i < 2 ? 28100 : 11125 })));
  // RC4210, claimant turns 19 in January. One quarter of $445, no July entitlement.
  const young = { birthYear: 2008, birthMonth: 1 };
  expect(estimate('0.00', [], young).cgeb).toMatchObject({ annual: 11125, payments: [{ date: '2027-04-05', amount: 11125 }] });
  expect(estimate('0.00', [child()], { ...young, benefits: { ...request([child()]), under19Exception: 'yes' } }).cgeb.annual).toBe(112400);
  expect(estimate('0.00', [], { ...young, ...partner() }).cgeb.annual).toBe(89000);
  expect(estimate('0.00', [], { ...young, maritalStatus: 'widowed' }).cgeb.annual).toBe(44500);
});

test('small payments and zero. CCB = 8157 − 3123 − 3.2% above 82847, CGEB = 679 − 5% above 46432', () => {
  const ccb = (net: string) => estimate(net, [child()]).ccb;
  expect(ccb('232659.82').payments).toEqual([{ date: dates[0], amount: 23999 }]);
  expect(ccb('232659.50').payments).toEqual(dates.map(date => ({ date, amount: 2000 })));
  expect(ccb('232659.19').annual).toBe(24001);
  expect(ccb('240159.19').payments).toEqual([{ date: dates[0], amount: 1 }]);
  expect(ccb('240159.50')).toMatchObject({ annual: 0, payments: [] });
  expect(estimate('56012.20').cgeb.payments).toEqual([{ date: quarters[0], amount: 19999 }]);
  expect(estimate('56012.00').cgeb.payments).toEqual(quarters.map(date => ({ date, amount: 5000 })));
  expect(estimate('56011.80').cgeb.annual).toBe(20001);
  expect(estimate('0.00').ccb).toMatchObject({ annual: 0, payments: [] });
  expect(estimate('900000.00').cgeb).toMatchObject({ annual: 0, payments: [] });
});

const omitted = 'The Canada Groceries and Essentials Benefit (the former GST/HST credit) and the Saskatchewan low-income tax credit are left out. The CRA works out both after you file.';
const shown = 'The Canada Groceries and Essentials Benefit (the former GST/HST credit) is shown separately. The Saskatchewan low-income tax credit is left out. The CRA works out both after you file.';
const after = (answer: ReturnType<typeof tax>) => answer.checklist.find(item => item.code === 'CREDITS_AFTER_FILING')?.message;

test('absent, null, no conditions and separate estimates leave 15000, 23600, refund and balance untouched', () => {
  const { benefits: _none, ...legacy } = empty;
  expect(calculateReturn(legacy, files)).toEqual(run({ benefits: null }));
  expect(tax({})).not.toHaveProperty('benefits');
  for (const fields of [{}, { otherInterest: interest('50000.00') }, { taxInstalments: '200.00' }]) {
    const before = tax(fields);
    const refused = tax({ ...fields, benefits: { ...request(), stable: false } });
    const withBenefits = tax({ ...fields, benefits: request([child()]) });
    expect(refused.benefits).toEqual({ status: 'unsupported', reasons: [{
      code: 'BENEFITS_CONDITIONS', field: 'benefits.stable', cra: 'Canada child benefit and Canada Groceries and Essentials Benefit',
      message: 'BrightTax estimates benefits for a household whose circumstances stay the same. Tell the CRA about changes such as a separation. You can still see your tax estimate.',
    }] });
    for (const answer of [refused, withBenefits]) {
      expect(answer.outcome).toEqual(before.outcome);
      expect(answer.result).toEqual(before.result);
      expect(answer.result.lines.some(({ ref }) => ['CCB', 'CGEB'].includes(ref.form))).toBe(false);
    }
    expect(after(before)).toBe(omitted);
    expect(after(refused)).toBe(omitted);
    expect(after(withBenefits)).toBe(shown);
  }
  // No income and $200 instalments. For $50,000 interest, subtract rounded credits, not the bases.
  // T1 rows 76, 115: $7250 less 16129 × 14.5% = $2338.71. SK428 rows 8, 53: $5250 less 19491 × 10.5% = $2046.56.
  expect(tax({ taxInstalments: '200.00', benefits: request() }).outcome).toEqual({ kind: 'refund', amount: 20000 });
  expect(tax({ otherInterest: interest('50000.00'), benefits: request() }).outcome)
    .toEqual({ kind: 'balanceOwing', amount: 725000 - 233871 + 525000 - 204656 });
});

test('T691 E (25) Part 5 row 11 also applies to a return with benefits', () => {
  // 20.5% × (324978.18 - 177882) - 2338.71 = 27816.01 vs regular 32493.41 - 4677.41 = 27816.00.
  const fields = { dependentChildren: [{ claim: 'eligibleDependant', netIncome: '0.00' }], eligibleDependantConditions: true,
    t5Slips: [{ box18: '324978.18', hasOtherBoxesOrCodes: false }] };
  const answer = run({ ...fields, benefits: request([child()]) });
  expectMinimumTax(answer, 1);
  const { result, outcome } = tax(fields);
  expect(answer).toMatchObject({ result, outcome });
  expect(answer).toHaveProperty('benefits.status', 'estimate');
  for (const key of ['universalChildCareBenefit', 'rdspIncome']) {
    const blocked = run({ questions: { ...questions, [key]: true }, benefits: request() });
    expect(blocked.status).toBe('unsupported');
    expect(blocked).not.toHaveProperty('benefits');
  }
});

test('use line 23600 after the zero floor. Do not offset a partner’s income with a loss', () => {
  const result = estimate('10000.00', [child()], { ...partner('45000.00'), rrsp: {
    unusedContributions: '20000.00', contributionsMar4ToDec31of2025: '0.00', contributionsJan1ToMar2of2026: '0.00',
    deductionLimit: '20000.00', amountToDeduct: '20000.00',
  } });
  expect(row(result.result, 'CCB', '4')).toBe(4500000);
  expect(row(result.result, 'CGEB', '10')).toBe(4500000);
  expect(result.ccb.annual).toBe(768359); // first CRA example
});

test('partner adjustments, oversize AFNI and post-2025 births stop benefits only', () => {
  const both = 'Canada child benefit and Canada Groceries and Essentials Benefit';
  const reason = (fields: Fields, code: string, field: string, message: string) =>
    expect(tax({ benefits: { ...request(), partnerSplitIncome: 'no', cgebPartner: 'yes' }, ...fields }).benefits).toEqual({ status: 'unsupported', reasons: [{ code, field, cra: both, message }] });
  reason({ ...partner(), questions: { ...questions, partnerMedicalAdjustments: true } },
    'BENEFITS_ADJUSTMENTS', 'questions.partnerMedicalAdjustments',
    'Your partner’s universal child care benefit or registered disability savings plan amounts could change both benefits. Check with the CRA.');
  reason({ ...partner('90071992547409.91'), otherInterest: interest('0.01') }, 'BENEFITS_INCOME', 'partner.netIncome',
    'These amounts make a total too large to calculate safely. Check the entries.');
  // Safe maximum combined, no rounding overflow even in a percentage product.
  expect(estimate('0.00', [child()], partner('90071992547409.91')).ccb.annual).toBe(0);
  for (const c of [child(2026), child(2027, 3), child(9999)]) reason({ benefits: request([child(), c]) },
    'BENEFITS_LATER_BIRTH', 'benefits.children[1].birthYear',
    'BrightTax cannot estimate these benefits for a household with a child born after 2025. You can still see your tax estimate. Check with the CRA about applying for child benefits when the child is born.');
  expect(estimate('0.00', [child(2025, 12)]).ccb.annual).toBe(815700);
});

test('shared CCB includes disability, and mixed custody, CGEB and aged-out children are checked separately', () => {
  const shared = child(2022, 3, true, true);
  const cgeb = { code: 'CGEB_SHARED_CUSTODY', field: 'benefits.children', cra: 'Canada Groceries and Essentials Benefit',
    message: 'BrightTax cannot work out your share of the Canada Groceries and Essentials Benefit for a child in shared custody. Check with the CRA.' };
  const ccb = { code: 'CCB_MIXED_CUSTODY', field: 'benefits.children', cra: 'Canada child benefit',
    message: 'BrightTax cannot split the Canada child benefit when you share custody of some qualifying children and have full custody of others. Keep the children on your list and check with the CRA.' };
  const answer = tax({ otherInterest: interest('45000.00'), benefits: request([shared]) });
  expect(after(answer)).toBe(omitted);
  const b = answer.benefits;
  if (b?.status !== 'estimate') throw new Error('Expected CCB');
  expect(b.cgeb).toEqual({ status: 'unsupported', reasons: [cgeb] });
  expect(b.result.lines.every(line => line.ref.form === 'CCB')).toBe(true);
  // (7683.59 + 3480) × 50% = 5581.795 → 5581.79. Per month 465.14.
  expect(b.ccb).toEqual({ status: 'estimate', annual: 558179, payments: dates.map(date => ({ date, amount: 46514 })) });
  expect(tax({ benefits: request([shared, child()]) }).benefits).toEqual({ status: 'unsupported', reasons: [ccb, cgeb] });
  // A child already 18 in June affects only CGEB, one already 19 affects neither.
  expect(tax({ benefits: request([child(2008, 6, true), child()]) }).benefits)
    .toMatchObject({ status: 'estimate', ccb: { annual: 815700 }, cgeb: { status: 'unsupported', reasons: [cgeb] } });
  expect(estimate('0.00', [child(2007, 6, true), child()]).cgeb.annual).toBe(112400);
});

test('bad shapes, missing fields, unknown data and wrong types report only safe paths', () => {
  const bad = (benefits: unknown, field: string) => {
    const answer = run({ benefits });
    expect(answer).toMatchObject({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
    expect(JSON.stringify(answer)).not.toContain('PrivateMarker');
  };
  for (const raw of [undefined, [], false, 'PrivateMarker', { ...request(), PrivateMarker: true }]) bad(raw, 'benefits');
  for (const raw of [undefined, null, {}, 'PrivateMarker']) bad({ ...request(), children: raw }, 'benefits.children');
  for (const raw of [undefined, null, 0, 'PrivateMarker']) bad({ ...request(), stable: raw }, 'benefits.stable');
  for (const list of [Array(1), [null], [{ ...child(), PrivateMarker: 'PrivateMarker' }]]) {
    bad({ ...request(), children: list }, 'benefits.children[0]');
  }
  for (const [key, values] of Object.entries({
    birthYear: [999, 10000, 2020.5], birthMonth: [0, 13, 1.5], sharedCustody: [0, 1], disabilityTaxCredit: [0, 1, false, true], ccb: [0, 1], cgeb: [0, 1],
  })) {
    for (const value of [...values, undefined, null, 'PrivateMarker']) {
      bad({ ...request(), children: [{ ...child(), [key]: value }] }, 'benefits.children[0].' + key);
    }
  }
});

const input = (name: string) => ({ kind: 'input', name });
const rate = (id: string) => ({ kind: 'rate', jurisdiction: 'federal', year: 2025, id });
const prior = (form: string, line: string, part?: string) => ({ kind: 'line', ref: { form, line, ...(part && { part }) } });
const children = input('benefits.children');
const status = input('maritalStatus');
const conditions = input('benefits.stable');
const adjustments = [status, conditions, input('questions.universalChildCareBenefit'), input('questions.rdspIncome')];
const net = [prior('T1', '23600'), prior('T1', 'Partner net income', 'Step 1 – Identification and other information'),
  input('questions.partnerMedicalAdjustments'), input('benefits.partnerSplitIncome'), ...adjustments];
const money = (label: string, amount: number, working: string, ...basis: object[]) =>
  ({ label, value: { kind: 'money', amount }, working, basis });

test('complete household ledger, including cross-return sources, yearly totals and each dated payment', () => {
  // AFNI 20000 + 30000. 15040 - (11763 × 13.5% truncated) + 3480 = 16932.
  // 445 + 445 + 468 - 5% × 3568 = 1179.60.
  const b = estimate('20000.00', [child(2023, 2, false, true), child(2016)], partner('30000.00'));
  expect(b.notice).toBe('The CRA decides what you receive, and this estimate assumes your marital status, custody, residence and other benefits stay the same through June 2027. One-time payments are excluded. Rounding can make payments differ from the yearly amount and the CRA’s figures by a few cents.');
  const afni = money('Adjusted family net income', 5000000, 'Both amounts on line 23600, with no UCCB or RDSP adjustments', ...net);
  const age = rate('cgeb202627Age');
  const band = [children, input('benefits.ccb'), rate('ccb202627AgeEnd'), rate('ccb202627AgeChange')];
  for (const form of ['CCB', 'CGEB'] as const) {
    const monthly = form === 'CCB';
    const calendar = monthly ? dates : quarters;
    const expected = calendar.flatMap(date => {
      const part = date.slice(0, 7);
      const p = (n: number) => prior(form, String(n), part);
      const rows = monthly ? [
        money('For each qualified dependant under age 6', 815700, '1 times $8,157.00', ...band, rate('ccb202627Young')),
        money('For each qualified dependant aged 6 to 17', 688300, '1 times $6,883.00', ...band, rate('ccb202627Older')),
        money('Subtotal', 1504000, 'Add lines 1 and 2', p(1), p(2)),
        afni,
        money('Base amount', 3823700, '2025 base year', rate('ccb202627First')),
        money('Income over threshold', 1176300, '$50,000.00 minus $38,237.00, not below zero', p(4), p(5)),
        money('Reduction in the first income range', 158800, '13.5% of line 6, dropping fractions of a cent',
          p(1), p(2), p(6), rate('ccb202627Second'), rate('ccb202627Low2')),
        afni,
        money('Base amount', 8284700, '2025 base year', rate('ccb202627Second')),
        money('Income over threshold', 0, '$50,000.00 minus $82,847.00, not below zero', p(8), p(9)),
        money('Reduction above the second threshold', 0, 'No eligible children or no income above the second threshold', p(1), p(2), p(10)),
        money('Total benefit reduction', 158800, 'Add lines 7 and 11', p(7), p(11)),
        money('Annual CCB', 1345200, '$15,040.00 minus $1,588.00, not below zero', p(3), p(12)),
        money('Maximum child disability benefit', 348000, '1 times $3,480.00', children, input('benefits.ccb'), rate('ccb202627AgeEnd'), rate('cdb202627Maximum')),
        afni,
        money('Base amount', 8284700, '2025 base year', rate('cdb202627Threshold')),
        money('Income over threshold', 0, '$50,000.00 minus $82,847.00, not below zero', p(15), p(16)),
        money('Child disability benefit reduction', 0, '3.2% of line 17, dropping fractions of a cent', p(14), p(17), rate('cdb202627One')),
        money('Annual child disability benefit', 348000, '$3,480.00 minus $0.00, not below zero', p(14), p(18)),
        money('Annual Canada child benefit including the child disability benefit', 1693200, 'Add lines 13 and 19 at full custody', p(13), p(19)),
        money('Monthly Canada child benefit', 141100, 'Line 20 divided by 12, dropping fractions of a cent', p(20), children),
      ] : [
        money('Amount for an eligible individual', 44500, 'Eligible for this quarter', rate('cgeb202627Base'), age,
          status, input('birthYear'), input('birthMonth'), input('benefits.cgeb')),
        money('Amount for an eligible spouse', 44500, 'One spouse or common-law partner', rate('cgeb202627Partner'), status, input('benefits.cgebPartner')),
        money('Amount for the first eligible child in a single parent family', 0, 'No single parent amount',
          rate('cgeb202627FirstChild'), p(1), status, children, age),
        money('Amount for each eligible child under 19', 46800, '2 times $234.00, excluding line 3', p(3), children, age, rate('cgeb202627Child')),
        afni,
        money('Phase-in threshold for the additional amount for single individual without children', 1156400, '2025 base year', rate('cgeb202627Start')),
        money('Income over threshold', 3843600, '$50,000.00 minus $11,564.00, not below zero', p(5), p(6)),
        money('Additional amount for single individual', 0, 'No additional amount this quarter', p(1), p(2), p(3), p(7),
          rate('cgeb202627Additional'), rate('cgeb202627Increase')),
        money('Subtotal', 135800, 'Add lines 1 to 4 and line 8', p(1), p(2), p(3), p(4), p(8)),
        afni,
        money('Phase-out threshold', 4643200, '2025 base year', rate('cgeb202627End')),
        money('Income over threshold', 356800, '$50,000.00 minus $46,432.00, not below zero', p(10), p(11)),
        money('Benefit reduction', 17840, '5% of line 12', p(12), rate('cgeb202627Decrease')),
        money('Annual Canada Groceries and Essentials Benefit', 117960, '$1,358.00 minus $178.40, not below zero', p(9), p(13)),
        money('Quarterly Canada Groceries and Essentials Benefit', 29490, 'Line 14 divided by 4, rounded to the nearest cent', p(14)),
      ];
      return rows.map((item, i) => ({ ref: { form, part, line: String(i + 1) }, ...item }));
    });
    const annual = { ref: { form, line: 'Annual' }, ...money('July 2026 to June 2027 entitlement', monthly ? 1693200 : 117960,
      monthly ? 'Average the 12 annual amounts on line 20, dropping fractions of a cent'
        : 'Average the four annual amounts on line 14, rounding to the nearest cent',
      ...calendar.map(date => prior(form, monthly ? '20' : '14', date.slice(0, 7))), ...(monthly ? [children] : [])) };
    const payments = calendar.map((date, i) => ({ ref: { form, line: date },
      ...money(form + ' payment', monthly ? 141100 : 29490, 'Scheduled payment for ' + date.slice(0, 7),
        prior(form, monthly ? '21' : '15', date.slice(0, 7)), rate(form.toLowerCase() + '202627Date' + (i + 1)),
        rate(form.toLowerCase() + '202627Lump'), monthly ? prior(form, 'Annual') : prior(form, '14', '2026-07')) }));
    expect(b.result.lines.filter(l => l.ref.form === form)).toEqual([...expected, annual, ...payments]);
  }
  // The new ledger cannot import arbitrary references, repeat lines or include a tax line.
  const first = b.result.lines[0]!;
  expect(() => createBenefitResult(createResult([]), b.result.lines)).toThrow(/earlier line/);
  expect(() => createBenefitResult(createResult([]), [first, first])).toThrow(/duplicate/);
  expect(() => createBenefitResult(createResult([]), [{ ...first, ref: { form: 'T1', line: '23600' } }])).toThrow(/benefit lines/);
});

test('other workings and sources for single people, parents, high incomes, shared custody and lump sums', () => {
  const month = '2026-07';
  const p = (line: number) => prior('CCB', String(line), month);
  const q = (line: number) => prior('CGEB', String(line), month);
  const check = (result: Result, form: 'CCB' | 'CGEB', line: string, item: object) => {
    const ref = { form, line, ...(line.length < 3 && { part: month }) };
    expect(getLine(result, ref)).toEqual({ ref, ...item });
  };
  const single = estimate('14000.00').result;
  check(single, 'CCB', '4', money('Adjusted family net income', 1400000,
    'Line 23600, with no UCCB or RDSP adjustments', prior('T1', '23600'), ...adjustments));
  check(single, 'CCB', '18', money('Child disability benefit reduction', 0,
    'No child with an approved Form T2201', p(14), p(17)));
  check(single, 'CGEB', '2', money('Amount for an eligible spouse', 0, 'No spouse or common-law partner', rate('cgeb202627Partner'), status));
  const extra = [q(1), q(2), q(3), q(7), rate('cgeb202627Additional'), rate('cgeb202627Increase')];
  check(single, 'CGEB', '8', money('Additional amount for single individual', 4872, '2% of line 7, at most $234.00', ...extra));
  const young = estimate('0.00', [], { birthYear: 2008, birthMonth: 1 }).result;
  check(young, 'CGEB', '1', money('Amount for an eligible individual', 0, 'Payments start in the quarter after your 19th birthday',
    rate('cgeb202627Base'), rate('cgeb202627Age'), status, input('birthYear'), input('birthMonth'), input('benefits.cgeb'), input('benefits.under19Exception')));
  const parent = estimate('100000.00', [child(), child()]).result;
  check(parent, 'CGEB', '3', money('Amount for the first eligible child in a single parent family', 44500,
    'One child at the single parent amount', rate('cgeb202627FirstChild'), q(1), status, children, rate('cgeb202627Age')));
  check(parent, 'CGEB', '8', money('Additional amount for single individual', 23400, 'Full additional amount for a single parent', ...extra));
  check(single, 'CCB', '7', money('Reduction in the first income range', 0,
    'No eligible children', p(1), p(2), p(6), rate('ccb202627Second')));
  // Fixed $6,022 on row 7, then 17153 × 5.7% = 977.721 on row 11.
  check(parent, 'CCB', '7', money('Reduction in the first income range', 602200,
    'Fixed reduction of $6,022.00 because income exceeds $82,847.00', p(1), p(2), p(4), rate('ccb202627Second'), rate('ccb202627Fixed2')));
  check(parent, 'CCB', '11', money('Reduction above the second threshold', 97772,
    '5.7% of line 10, dropping fractions of a cent', p(1), p(2), p(10), rate('ccb202627High2')));
  check(parent, 'CCB', '12', money('Total benefit reduction', 699972, 'Add lines 7 and 11', p(7), p(11)));
  const shared = tax({ benefits: request([child(2020, 1, true)]) }).benefits;
  if (shared?.status !== 'estimate') throw new Error('Expected shared CCB');
  check(shared.result, 'CCB', '20', money('Annual Canada child benefit including the child disability benefit', 688300,
    'Add lines 13 and 19 at full custody', p(13), p(19)));
  check(shared.result, 'CCB', '21', money('Monthly Canada child benefit', 28679,
    'Your shared custody amount is 50% of line 20 divided by 12, dropping fractions of a cent once', p(20), children, rate('ccb202627Shared')));
  check(shared.result, 'CCB', 'Annual', money('July 2026 to June 2027 entitlement', 344150,
    'Your shared custody amount is 50% of the average of the 12 line 20 amounts, dropping fractions of a cent once',
    ...dates.map(date => prior('CCB', '20', date.slice(0, 7))), children, rate('ccb202627Shared')));
  check(estimate('232659.82', [child()]).result, 'CCB', dates[0]!, money('CCB payment', 23999,
    'One July payment because the yearly amount is below $240.00', prior('CCB', 'Annual'), rate('ccb202627Date1'), rate('ccb202627Lump')));
  check(estimate('56012.20').result, 'CGEB', quarters[0]!, money('CGEB payment', 19999,
    'One July payment because the July quarterly amount is below $50.00', prior('CGEB', 'Annual'), rate('cgeb202627Date1'), rate('cgeb202627Lump'), q(14)));
});

test('turning 18 changes the child count and the disability rate together, starting the following month', () => {
  // July to December: 15040 - (6022 + 977.72) + 6960 - 977.72 = 14022.56.
  // January to June: 8157 - (3123 + 548.89) + 3480 - 548.89 = 7416.22.
  const list = [child(2023, 1, false, true), child(2008, 12, false, true)];
  const { ccb, result } = estimate('100000.00', list);
  expect(ccb.annual).toBe(1071939);
  expect(ccb.payments).toEqual(dates.map((date, i) => ({ date, amount: i < 6 ? 116854 : 61801 })));
  expect(row(result, 'CCB', '18', '2026-12')).toBe(97772);
  expect(row(result, 'CCB', '18', '2027-01')).toBe(54889);
  // One approved child loses the last cent at 82847 + 3480 / 3.2%.
  const last = (n: string) => row(estimate(n, [list[0]!]).result, 'CCB', '19');
  expect(['191596.00','191596.99','191597.00','191597.01','191598.00'].map(last)).toEqual([4,1,0,0,0]);
});

test('first and last months, and the last quarter before a birthday', () => {
  for (const [year, month, payments] of [[2008, 6, 0], [2008, 7, 1], [2009, 6, 12]] as const) {
    expect(estimate('0.00', [child(year, month)]).ccb.payments).toHaveLength(payments);
  }
  expect(estimate('0.00', [child(2007, 10)]).cgeb.annual).toBe(78450); // (1124 + 445) / 2
  for (const [year, month, payments] of [[2007, 6, 4], [2007, 7, 3], [2008, 3, 1], [2008, 4, 0]] as const) {
    expect(estimate('0.00', [], { birthYear: year, birthMonth: month }).cgeb.payments).toHaveLength(payments);
  }
  // One completely shared sibling group, $8,157 + $6,883 at 50% = $7,520.
  const shared = request([child(2022, 7, true), child(2015, 8, true)]);
  expect(tax({ benefits: shared }).benefits).toMatchObject({ ccb: { annual: 752000 } });
});

test('income around the lump sum cutoffs, including the fractional cents before division', () => {
  // $239.97 to $240.04 after dropping fractions of a cent in the 3.2% reduction.
  const ccb = ['232658.50','232659.49','232659.50','232659.51','232660.50'].map(n => estimate(n, [child()]).ccb);
  expect(ccb.map(b => b.annual)).toEqual([24004,24001,24000,24000,23997]);
  expect(ccb.map(b => b.payments.length)).toEqual([12,12,12,12,1]);
  // At $56012, $679 - 5% × $9580 = $200. Compare before rounding individual payments.
  const cgeb = ['56011.00','56011.99','56012.00','56012.01','56013.00'].map(n => estimate(n).cgeb);
  expect(cgeb.map(b => b.annual)).toEqual([20005,20000,20000,20000,19995]);
  expect(cgeb.map(b => b.payments.length)).toEqual([4,4,4,4,1]);
});

test('the shared annual entitlement keeps half cents across an August sixth birthday', () => {
  // $45,000 AFNI gives a $473.41 reduction. The two full-custody amounts are $7,683.59 and $6,409.59.
  // (2 × 768359 + 10 × 640959) / 24 gives 331096 cents. Truncating each half first gives 331095.
  const b = tax({ otherInterest: interest('45000.00'), benefits: request([child(2020, 8, true)]) }).benefits;
  if (b?.status !== 'estimate') throw new Error('Expected shared CCB');
  expect(row(b.result, 'CCB', '20', '2026-08')).toBe(768359);
  expect(row(b.result, 'CCB', '20', '2026-09')).toBe(640959);
  expect(b.ccb).toEqual({ status: 'estimate', annual: 331096,
    payments: dates.map((date, i) => ({ date, amount: i < 2 ? 32014 : 26706 })) });
  // Turning 18 in December leaves six full-custody rows of $6,883 and six zero rows.
  const adult = tax({ benefits: request([child(2008, 12, true)]) }).benefits;
  expect(adult).toMatchObject({ ccb: { annual: 172075, payments: dates.slice(0, 6).map(date => ({ date, amount: 28679 })) } });
});

const fileReturn = 'File your 2025 return even if you had no income.';
const coupleApply = 'If you and your partner live with the child, one parent applies. If your household has yet to apply, check which parent should apply.';
const sharedApply = 'In shared custody, each eligible caregiver should apply.';
const newcomer = 'New to Canada and filing your first Canadian return later? You can apply for the groceries benefit before you file. If you apply for the child benefit using Form RC66, that application also covers the groceries benefit. Otherwise, use Form RC151.';
const apply = 'Apply for the child benefit if you haven’t already.';
const groceries = 'The CRA usually considers the groceries benefit when you file.';
const register = 'You may need to register children who aren’t covered by the child benefit.';
const notRequested = { status: 'not requested' };

test('T1206 Part 1, lines 4–6 matter even without a partner credit. Yes and unsure keep the tax estimate', () => {
  const fields = { ...partner('15000.00'), otherInterest: interest('25000.00') };
  const before = tax(fields);
  const calculate = (partnerSplitIncome: string) => tax({ ...fields, benefits: { ...request([child()]), partnerSplitIncome, cgebPartner: 'yes' } });
  // No adjustment: $8,157 − 7% × ($40,000 − $38,237) = $8,033.59. CGEB $445 + $445 + $234.
  expect(calculate('no').benefits).toMatchObject({
    ccb: { annual: 803359 }, cgeb: { annual: 112400 },
    filingNote: `${fileReturn} For the child benefit, your spouse or common-law partner also needs to file. ${coupleApply} Report your partner’s information and income on your return. ${groceries}`,
  });
  // A $20,000 split deduction would instead mean AFNI $60,000, CCB $6,633.59,
  // CGEB $1,124 − 5% × $13,568 = $445.60. We do not know the deduction.
  for (const answer of ['yes', 'unsure']) {
    const withSplit = calculate(answer);
    expect(withSplit.result).toEqual(before.result);
    expect(withSplit.outcome).toEqual(before.outcome);
    expect(withSplit.benefits).toEqual({ status: 'unsupported', reasons: [{
      code: 'BENEFITS_SPLIT_INCOME', field: 'benefits.partnerSplitIncome', cra: 'Canada child benefit and Canada Groceries and Essentials Benefit',
      message: 'BrightTax needs your partner’s adjusted income from Form T1206 to estimate these benefits. Check with the CRA. You can still see your tax estimate.',
    }] });
  }
});

test('a household can decline either estimate or fail only one set of conditions', () => {
  const onlyGroceries = { birthYear: 2023, birthMonth: 5, sharedCustody: false, cgeb: true };
  const onlyChild = { ...child(), cgeb: false };
  for (const answer of ['no', 'unsure', 'skip']) {
    const ccb = tax({ benefits: { ...request([onlyChild]), cgeb: answer } });
    const cgeb = tax({ benefits: { ...request(), ccb: answer, children: [onlyGroceries], newcomerInfo: true } });
    // Zero AFNI. Under six gives $8,157. A single parent gets $445 + $445 + $234.
    expect(ccb.benefits).toMatchObject({ ccb: { annual: 815700 }, filingNote: fileReturn + ' ' + apply });
    expect(cgeb.benefits).toMatchObject({ cgeb: { annual: 112400 },
      filingNote: `${fileReturn} ${groceries} ${newcomer} ${register}` });
    expect(after(ccb)).toBe(omitted);
    expect(after(cgeb)).toBe(shown);
    for (const [result, key, name] of [[ccb, 'cgeb', 'Canada Groceries and Essentials Benefit'], [cgeb, 'ccb', 'Canada child benefit']] as const) {
      const b = result.benefits;
      if (b?.status !== 'estimate') throw new Error('Expected a partial estimate');
      expect(b.result.lines.some(line => line.ref.form === key.toUpperCase())).toBe(false);
      expect(b[key]).toEqual(answer === 'skip' ? notRequested : { status: 'unsupported', reasons: [{
        code: key.toUpperCase() + '_CONDITIONS', field: 'benefits.' + key, cra: name,
        message: `BrightTax cannot estimate the ${name} with these answers. Check the CRA’s eligibility rules for that benefit. You can still see your tax estimate.`,
      }] });
    }
  }
  // An unfiled partner return can prevent a CCB estimate without disqualifying CGEB.
  expect(tax({ ...partner(), benefits: { ...request(), ccb: 'no', partnerSplitIncome: 'no', cgebPartner: 'yes', children: [onlyGroceries] } }).benefits)
    .toMatchObject({ ccb: { status: 'unsupported' }, cgeb: { annual: 112400 },
      filingNote: `${fileReturn} Report your partner’s information and income on your return. ${groceries} ${register}` });
  expect(tax({ benefits: { ...request(), ccb: 'skip', cgeb: 'skip' } }).benefits).toEqual(notRequested);
  expect(tax({ benefits: { ...request(), ccb: 'skip', cgeb: 'unsure' } }).benefits)
    .toMatchObject({ status: 'unsupported', ccb: notRequested, cgeb: { status: 'unsupported' } });
  expect(tax({ benefits: { ...request(), ccb: 'no', cgeb: 'skip' } }).benefits)
    .toMatchObject({ status: 'unsupported', ccb: { status: 'unsupported' }, cgeb: notRequested });
  expect(tax({ benefits: request() }).benefits).toMatchObject({ filingNote: fileReturn + ' ' + groceries });
});

test('custody and eligibility follow each child’s separate selections', () => {
  const sharedCcb = { ...child(2023, 1, true), cgeb: false };
  const groceriesOnly = { birthYear: 2014, birthMonth: 2, sharedCustody: false, ccb: false, cgeb: true };
  // $8,157 × 50% and a single parent with one other child, $1,124.
  expect(tax({ benefits: { ...request(), children: [sharedCcb, groceriesOnly] } }).benefits)
    .toMatchObject({ ccb: { annual: 407850 }, cgeb: { annual: 112400 } });
  // Only the older child has a shared CGEB claim. Full CCB stays $8,157.
  expect(tax({ benefits: { ...request(), children: [child(), { ...groceriesOnly, sharedCustody: true }] } }).benefits)
    .toMatchObject({ ccb: { annual: 815700 }, cgeb: { status: 'unsupported' } });
  // A child who has lived with their own child can still qualify for CCB. No CGEB parent increment.
  expect(estimate('0.00', [{ ...child(2010), cgeb: false }])).toMatchObject({
    ccb: { annual: 688300 }, cgeb: { annual: 44500 }, filingNote: `${fileReturn} ${apply} ${groceries}`,
  });
});

test('RC4210 claimant age exception is independent of the child list and changes no CCB amount', () => {
  const young = { birthYear: 2008, birthMonth: 1 };
  const evaluate = (under19Exception: string, children: ReturnType<typeof child>[]) =>
    tax({ ...young, benefits: { ...request(children), under19Exception } }).benefits;
  // A former partner or a parent who lived with their child already qualifies for $445 / 4 each quarter.
  expect(evaluate('yes', [])).toMatchObject({ cgeb: { annual: 44500, payments: quarters.map(date => ({ date, amount: 11125 })) } });
  // Without the exception only April counts, even with a dependent child. ($445 + $445 + $234) / 4.
  const b = evaluate('no', [child()]);
  expect(b).toMatchObject({ ccb: { annual: 815700 }, cgeb: { annual: 28100, payments: [{ date: '2027-04-05', amount: 28100 }] } });
  if (b?.status !== 'estimate') throw new Error('Expected CCB and CGEB');
  for (const line of ['1', '3', '4', '8', '14']) expect(row(b.result, 'CGEB', line)).toBe(0);
  // The shared child turns 19 in August, well before April. Only the filer's quarter of $445 remains.
  expect(evaluate('no', [child(2007, 8, true)])).toMatchObject({ cgeb: { annual: 11125 } });
  expect(evaluate('unsure', [child()])).toMatchObject({ ccb: { annual: 815700 }, cgeb: { status: 'unsupported', reasons: [{
    code: 'CGEB_AGE', field: 'benefits.under19Exception', cra: 'Canada Groceries and Essentials Benefit',
    message: 'Check with the CRA whether you qualify for the groceries benefit before you turn 19. You can still see your tax estimate.',
  }] } });
  expect(tax({ ...young, benefits: { ...request(), cgeb: 'skip' } }).benefits).toMatchObject({ cgeb: notRequested });
});

test('Form T2201 approval must cover all or none of the eligible months', () => {
  const calculate = (disabilityTaxCredit: string) =>
    tax({ benefits: request([{ ...child(), disabilityTaxCredit }]) }).benefits;
  // $8,157 + $3,480 for all twelve months. Six months would add $1,740 and cannot be estimated here.
  expect(calculate('all')).toMatchObject({ ccb: { annual: 1163700 } });
  expect(calculate('none')).toMatchObject({ ccb: { annual: 815700 } });
  for (const answer of ['some', 'unsure']) {
    const b = calculate(answer);
    if (b?.status !== 'estimate') throw new Error('Expected CGEB');
    expect(b.ccb).toEqual({ status: 'unsupported', reasons: [{
      code: 'CCB_APPROVAL', field: 'benefits.children[0].disabilityTaxCredit', cra: 'Canada child benefit',
      message: 'BrightTax cannot estimate the child disability benefit with the approval dates given. Check the months covered by your CRA approval. You can still see your tax estimate and any groceries benefit estimate.',
    }] });
    expect(b.result.lines.every(line => line.ref.form === 'CGEB')).toBe(true);
    expect(b.cgeb).toMatchObject({ annual: 112400 });
  }
});

test('RC4210 children must be under 19 at both month boundaries for every payment', () => {
  // With a child ($445 + $445 + $234) / 4 = $281. Without a child $445 / 4 = $111.25.
  for (const [i, month] of [7, 10, 1, 4].entries()) {
    const c = child(month < 7 ? 2008 : 2007, month);
    for (const birthdayOnFirst of ['yes', 'no']) {
      const payments = i + (birthdayOnFirst === 'yes' ? 0 : 1);
      const b = estimate('0.00', [{ ...c, birthdayOnFirst }]);
      expect(b.cgeb.payments).toEqual(quarters.map((date, q) => ({ date, amount: q < payments ? 28100 : 11125 })));
      expect(b.cgeb.annual).toBe(payments * 28100 + (4 - payments) * 11125);
    }
  }
  // A shared child who turned 19 on July 1 is already out, so no shared payment has to be split.
  expect(estimate('0.00', [{ ...child(2007, 7, true), birthdayOnFirst: 'yes' }]).cgeb.annual).toBe(44500);
  expect(tax({ benefits: request([child(), { ...child(2007, 7), birthdayOnFirst: 'unsure' }]) }).benefits)
    .toMatchObject({ ccb: { annual: 815700 }, cgeb: { status: 'unsupported', reasons: [{
      code: 'CGEB_BIRTHDAY', field: 'benefits.children[1].birthdayOnFirst', cra: 'Canada Groceries and Essentials Benefit',
      message: 'Check whether this child turns 19 on the first day of the payment month. BrightTax needs that answer to estimate the groceries benefit.',
    }] } });
});

test('a change after the July lump sum keeps the annual entitlement without a dated promise', () => {
  // $1,124 − 5% × ($66,000 − $46,432) = $145.60 in July, zero after August. $145.60 / 4 = $36.40.
  const g = estimate('66000.00', [child(2007, 8)]);
  // $8,157 − $3,123 − truncated 3.2% × ($232,659.82 − $82,847) = $239.99.
  // A sixth birthday in December leaves six months at zero, so truncate $239.99 / 2 to $119.99.
  const b = estimate('232659.82', [child(2020, 12)]);
  for (const [form, estimate, result, annual, birthday] of [
    ['CGEB', g.cgeb, g.result, 3640, '19th birthday'], ['CCB', b.ccb, b.result, 11999, 'birthday'],
  ] as const) {
    expect(estimate).toEqual({ status: 'estimate', annual, payments: [],
      timingNote: `This yearly estimate accounts for your child’s ${birthday}. The CRA may make a July lump payment and adjust it later. Use your CRA notice for the payment amounts and dates.` });
    expect(result.lines.filter(l => l.ref.form === form && !l.ref.part).map(l => l.ref.line)).toEqual(['Annual']);
    expect(moneyAt(result, { form, line: 'Annual' })).toBe(annual);
  }
  // A birthday outside the period leaves all four quarters at $36.40. July pays $145.60.
  expect(estimate('66000.00', [child(2008, 6)]).cgeb).toEqual({ status: 'estimate', annual: 14560,
    payments: [{ date: '2026-07-03', amount: 14560 }] });
});

test('missing, unexpected and unrecognised conditional answers are field errors without private input', () => {
  const bad = (benefits: unknown, field: string, changes: Fields = {}) => {
    const answer = run({ benefits, ...changes });
    expect(answer).toMatchObject({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field: 'benefits.' + field })]) });
    expect(JSON.stringify(answer)).not.toContain('PrivateMarker');
  };
  const young = { birthYear: 2008, birthMonth: 1 };
  bad({ ...request(), cgebPartner: 'yes' }, 'partnerSplitIncome', partner());
  bad({ ...request(), partnerSplitIncome: 'no' }, 'cgebPartner', partner());
  bad({ ...request(), cgebPartner: 'yes' }, 'cgebPartner');
  bad({ ...request(), cgeb: 'skip', partnerSplitIncome: 'no', cgebPartner: 'yes' }, 'cgebPartner', partner());
  bad(request(), 'under19Exception', young);
  bad({ ...request(), partnerSplitIncome: 'no' }, 'partnerSplitIncome');
  bad({ ...request(), under19Exception: 'yes' }, 'under19Exception');
  bad({ ...request(), cgeb: 'skip', newcomerInfo: true }, 'newcomerInfo');
  bad({ ...request([child()]), ccb: 'skip' }, 'children[0].ccb');
  bad({ ...request([child()]), cgeb: 'skip' }, 'children[0].cgeb');
  bad(request([{ ...child(), ccb: false }]), 'children[0].disabilityTaxCredit');
  bad(request([{ ...child(2008, 6), ccb: true }]), 'children[0].ccb');
  bad(request([{ ...child(2007, 6), cgeb: true }]), 'children[0].cgeb');
  for (const c of [child(), child(2007, 8), { ...child(2007, 7), cgeb: false }]) {
    bad(request([{ ...c, birthdayOnFirst: 'no' }]), 'children[0].birthdayOnFirst');
  }
  for (const value of [undefined, null, 1, 'PrivateMarker']) {
    for (const key of ['ccb', 'cgeb', 'newcomerInfo']) bad({ ...request(), [key]: value }, key);
    bad({ ...request(), partnerSplitIncome: value, cgebPartner: 'yes' }, 'partnerSplitIncome', partner());
    bad({ ...request(), partnerSplitIncome: 'no', cgebPartner: value }, 'cgebPartner', partner());
    bad({ ...request(), under19Exception: value }, 'under19Exception', young);
    bad({ ...request(), children: [{ ...child(2007, 7), birthdayOnFirst: value }] }, 'children[0].birthdayOnFirst');
  }
  bad({ ...request(), children: [{ birthYear: 2007, birthMonth: 7, sharedCustody: false, cgeb: true }] }, 'children[0].birthdayOnFirst');
});

test('RC4210 ignores first-day answers before the claimant’s first eligible quarter', () => {
  // A February 2027 birthday means April only, $445 / 4 = $111.25. The relative was 19 in October.
  const filer = { birthYear: 2008, birthMonth: 2 };
  const relative = { birthYear: 2007, birthMonth: 10, sharedCustody: false, cgeb: true };
  const calculate = (extra: Fields) => run({ ...filer, benefits: {
    ...request(), under19Exception: 'no', children: [{ ...relative, ...extra }],
  } });
  for (const fields of [{}, { birthdayOnFirst: 'yes' }, { birthdayOnFirst: 'no' }, { birthdayOnFirst: 'unsure' }]) {
    expect(calculate(fields)).toMatchObject({ status: 'estimate', benefits: { cgeb: {
      status: 'estimate', annual: 11125, payments: [{ date: '2027-04-05', amount: 11125 }],
    } } });
  }
  // April itself still matters. A first-day birthday leaves $111.25, a later one gives ($445 + $445 + $234) / 4.
  const april = { birthYear: 2008, birthMonth: 4 };
  expect(calculate(april)).toMatchObject({ status: 'invalid', problems: [{ field: 'benefits.children[0].birthdayOnFirst' }] });
  expect(calculate({ ...april, birthdayOnFirst: 'unsure' })).toMatchObject({ benefits: { cgeb: { status: 'unsupported' } } });
  expect(calculate({ ...april, birthdayOnFirst: 'yes' })).toMatchObject({ benefits: { cgeb: { annual: 11125 } } });
  expect(calculate({ ...april, birthdayOnFirst: 'no' })).toMatchObject({ benefits: { cgeb: { annual: 28100 } } });
});

test('No or Unsure on stable ends the entry before any further benefit fields are checked', () => {
  const expected = { status: 'unsupported', reasons: [{
    code: 'BENEFITS_CONDITIONS', field: 'benefits.stable', cra: 'Canada child benefit and Canada Groceries and Essentials Benefit',
    message: 'BrightTax estimates benefits for a household whose circumstances stay the same. Tell the CRA about changes such as a separation. You can still see your tax estimate.',
  }] };
  for (const fields of [{}, partner()]) {
    const before = tax(fields);
    for (const stable of [false, 'unsure']) {
      for (const benefits of [
        { stable }, { stable, ccb: 'skip', cgeb: 'skip' },
        { stable, ccb: 'yes', cgeb: 'yes', children: [{ birthYear: 2025 }] },
        { stable, PrivateMarker: true, ccb: 'PrivateMarker', cgebPartner: 0, children: [null] },
      ]) {
        const after = tax({ ...fields, benefits });
        expect(after.benefits).toEqual(expected);
        expect(after.result).toEqual(before.result);
        expect(after.outcome).toEqual(before.outcome);
      }
    }
  }
});

test('a partner who may not count stops only the groceries estimate', () => {
  const fields = partner();
  const before = tax(fields);
  const entry = { ...request([child(2025, 12)]), partnerSplitIncome: 'no' };
  // At zero income the baby qualifies for $8,157. With an eligible partner CGEB is $445 + $445 + $234.
  expect(tax({ ...fields, benefits: { ...entry, cgebPartner: 'yes' } }).benefits)
    .toMatchObject({ ccb: { annual: 815700 }, cgeb: { annual: 112400 } });
  for (const cgebPartner of ['no', 'unsure']) {
    const answer = tax({ ...fields, benefits: { ...entry, cgebPartner } });
    expect(answer.result).toEqual(before.result);
    expect(answer.outcome).toEqual(before.outcome);
    const b = answer.benefits;
    if (b?.status !== 'estimate') throw new Error('Expected CCB');
    expect(b.ccb).toMatchObject({ annual: 815700 });
    expect(b.cgeb).toEqual({ status: 'unsupported', reasons: [{
      code: 'CGEB_PARTNER', field: 'benefits.cgebPartner', cra: 'Canada Groceries and Essentials Benefit',
      message: 'You may still qualify if your partner cannot be included. BrightTax cannot estimate this household’s groceries benefit. Check with the CRA. You can still see your tax estimate.',
    }] });
    expect(b.result.lines.every(l => l.ref.form === 'CCB')).toBe(true);
    expect(b.filingNote).toBe(`${fileReturn} For the child benefit, your spouse or common-law partner also needs to file. ${coupleApply}`);
  }
  const ccbOnly = { ...entry, cgeb: 'skip', children: [{ ...child(), cgeb: false }] };
  expect(tax({ ...fields, benefits: ccbOnly }).benefits).toMatchObject({ ccb: { annual: 815700 }, cgeb: notRequested });
});

test('filing guidance distinguishes a household application, shared custody and the two newcomer routes', () => {
  const shared = request([child(2025, 1, true)]);
  expect(tax({ benefits: shared }).benefits).toMatchObject({ filingNote: `${fileReturn} ${sharedApply}` });
  expect(tax({ ...partner(), benefits: { ...shared, partnerSplitIncome: 'no', cgebPartner: 'yes' } }).benefits)
    .toMatchObject({ filingNote: `${fileReturn} For the child benefit, your spouse or common-law partner also needs to file. ${coupleApply} ${sharedApply}` });
  const entry = request([child(2025, 12)]);
  const original = tax({ benefits: entry }).benefits;
  expect(tax({ benefits: { ...entry, newcomerInfo: true } }).benefits)
    .toEqual({ ...original, filingNote: `${fileReturn} ${apply} ${groceries} ${newcomer}` });
});
