// CRA 2025 base year tables, July 2026 to June 2027. Expected money in cents.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type Result } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
const empty = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions };
const child = (birthYear = 2023, birthMonth = 1, sharedCustody = false, disabilityTaxCredit = false) =>
  ({ birthYear, birthMonth, sharedCustody, disabilityTaxCredit });
const partner = (netIncome = '0.00') => ({
  maritalStatus: 'commonLaw', partner: { netIncome, claimPartnerAmount: false, meetsConditions: false },
});
type Fields = Record<string, unknown>;
const interest = (noSlip: string) => ({ noSlip, onTaxRefund: '0.00', creditedNotReceived: '0.00' });
const request = (children: ReturnType<typeof child>[] = []) => ({ children, meetsConditions: true });
const run = (changes: Fields) => calculateReturn({ ...empty, ...changes }, files);
function tax(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
function estimate(income: string, children: ReturnType<typeof child>[] = [], changes: Fields = {}) {
  const { benefits } = tax({ otherInterest: interest(income), benefits: request(children), ...changes });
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
  expect(estimate('0.00', [child()], young).cgeb.annual).toBe(112400);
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
