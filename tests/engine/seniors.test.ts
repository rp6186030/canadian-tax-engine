// Form checks for #105. All amounts are invented. Workings below follow the E (25) forms.
import { expectMinimumTax } from './minimum-tax-assertions';
import { describe, expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { checkInput } from '../../engine/input/check-input';
import { CPP_ELECTION_QUESTION, needsCppElection } from '../../engine/input/sections/seniors';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { getLine, moneyAt, type Basis, type LineRef, type Result } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const entries = (changes: Fields = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1958, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, ...changes,
});
const run = (changes: Fields = {}) => calculateReturn(entries(changes), files);
function estimate(changes: Fields = {}) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const oas = (changes: Fields = {}) => ({ box18: null, box20: null, box21: null, box22: null, ...changes });
const cpp = (changes: Fields = {}) => ({ box14: null, box15: null, box16: null, box18: null, box19: null, box20: null, box22: null, ...changes });
const interest = (noSlip: string) => ({ creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip });
const t1 = (line: string): LineRef => ({ form: 'T1', line });
const sk428 = (line: string): LineRef => ({ form: 'SK428', line });
const chart = (id: string) => (line: string): LineRef => ({
  form: id === '58080' ? '5008-D' : '5000-D1', part: `Line ${id} worksheet`, line,
});
const input = (name: string): Basis => ({ kind: 'input', name });
const rate = (id: string, jurisdiction: 'federal' | 'saskatchewan' = 'federal'): Basis => ({ kind: 'rate', year: 2025, jurisdiction, id });
const from = (ref: LineRef): Basis => ({ kind: 'line', ref });
const source = (line: string) => from(t1(line));
function check(result: Result, ref: LineRef, amount: string, label: string, working: string, ...basis: Basis[]) {
  expect(getLine(result, ref)).toEqual({ ref, label, value: { kind: 'money', amount: dollars(amount) }, working, basis });
}
function blocked(changes: Fields, code: string) {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'unsupported', reasons: expect.arrayContaining([expect.objectContaining({ code })]) });
}
function invalid(changes: Fields, field: string) {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
  expect(JSON.stringify(answer)).not.toContain('PrivateText');
}
const ageSources = [input('birthYear'), rate('seniorLatestBirthDate')];
const fedAge = 'Age amount (if you were born in 1960 or earlier) (use Federal Worksheet) (maximum $9,028)';
const skAge = 'Age amount (if you were born in 1960 or earlier) (use Worksheet SK428) (maximum $5,785)';
const skRate = (id: string) => rate(id, 'saskatchewan');

describe('5000-D1 page 4 and 5008-D page 1', () => {
  test.each([1, 6, 12])('turning 65 in month %i qualifies for the full annual amounts', birthMonth => {
    const { result, checklist } = estimate({ birthYear: 1960, birthMonth });
    check(result, t1('30100'), '9028.00', fedAge, 'Line 23600 is at or below $45,522.00, so claim $9,028.00',
      ...ageSources, source('23600'), rate('ageThreshold'), rate('ageMaximum'));
    check(result, sk428('58080'), '5785.00', skAge, 'Line 23600 is at or below $43,066.00, so claim $5,785.00',
      ...ageSources, source('23600'), skRate('ageThreshold'), skRate('ageMaximum'));
    check(result, sk428('58220'), '2028.00', 'Senior supplementary amount (if you were born in 1960 or earlier)',
      'Born in 1960 or earlier, so claim $2,028.00', ...ageSources, skRate('seniorSupplement'));
    expect(checklist).toContainEqual({ code: 'GIS_RENEWAL', cra: '5000-G, Who has to file a return', field: null,
      message: 'File a 2025 return if you want to begin or continue receiving the Guaranteed Income Supplement (GIS).' });
  });
  test('born in January 1961 has none of these lines or reminders', () => {
    const { result, checklist } = estimate({ birthYear: 1961, birthMonth: 1 });
    expect(result.lines.filter(r => ['30100', '58080', '58220'].includes(r.ref.line))).toEqual([]);
    expect(checklist.some(item => item.code === 'GIS_RENEWAL')).toBe(false);
  });
  // Each worksheet takes off 15% of the excess, rounded half up. 10 cents over
  // gives a 2-cent reduction. At 60 cents in each last dollar only one cent remains.
  test.each([
    ['43065.99', '9028.00', '5785.00'], ['43066.00', '9028.00', '5785.00'], ['43066.01', '9028.00', '5785.00'],
    ['45521.99', '9028.00', '5416.60'], ['45522.00', '9028.00', '5416.60'], ['45522.01', '9028.00', '5416.60'],
    ['45522.10', '9027.98', '5416.58'], ['81632.60', '3611.41', '0.01'], ['81632.99', '3611.35', '0.00'],
    ['81633.00', '3611.35', '0.00'], ['81633.01', '3611.35', '0.00'], ['105708.60', '0.01', '0.00'],
    ['105708.99', '0.00', '0.00'], ['105709.00', '0.00', '0.00'], ['105709.01', '0.00', '0.00'],
  ])('net income %s', (net, f, s) => {
    const { result } = estimate({ otherInterest: interest(net) });
    expect(moneyAt(result, t1('30100'))).toBe(dollars(f));
    expect(moneyAt(result, sk428('58080'))).toBe(dollars(s));
    expect(moneyAt(result, sk428('58220'))).toBe(202800);
    for (const [line, lo, hi] of [['30100', 4552200, 10570900], ['58080', 4306600, 8163300]] as const) {
      expect(result.lines.some(r => r.ref.part === `Line ${line} worksheet`)).toBe(dollars(net) > lo && dollars(net) < hi);
    }
  });
  test('printed upper limits skip the worksheets', () => {
    const { result } = estimate({ otherInterest: interest('105709.00') });
    check(result, t1('30100'), '0.00', fedAge, 'Line 23600 is at or above $105,709.00, so zero',
      ...ageSources, source('23600'), rate('ageCutoff'), rate('ageMaximum'));
    check(result, sk428('58080'), '0.00', skAge, 'Line 23600 is at or above $81,633.00, so zero',
      ...ageSources, source('23600'), skRate('ageCutoff'), skRate('ageMaximum'));
  });
  // 50,000 x 14.5% less 14.5% of (16,129 + 8,356.30) = 3,699.63.
  // SK 5,250 less 10.5% of (19,491 + 4,744.90 + 2,028) = 2,492.29.
  test('every intermediate row, rate source and balance at $50,000', () => {
    const { result, outcome } = estimate({ otherInterest: interest('50000.00') });
    for (const [line, r, max, lower, excess, reduction, amount, region, form] of [
      ['30100', rate, '9028.00', '45522.00', '4478.00', '671.70', '8356.30', 'return', 'Federal Worksheet'],
      ['58080', skRate, '5785.00', '43066.00', '6934.00', '1040.10', '4744.90', 'Form SK428', 'Worksheet SK428'],
    ] as const) {
      const ref = chart(line);
      const row = (n: string) => from(ref(n));
      const fed = line === '30100';
      check(result, ref('1'), max, 'Maximum amount', 'Printed maximum', r('ageMaximum'));
      check(result, ref('2'), '50000.00', 'Amount from line 23600 of your return', 'T1 line 23600', source('23600'));
      check(result, ref('3'), lower, 'Income threshold', 'Printed threshold', r('ageThreshold'));
      check(result, ref('4'), excess, 'Line 2 minus line 3 (if negative, enter "0")',
        fed ? '$50,000.00 minus $45,522.00, not below zero' : '$50,000.00 minus $43,066.00, not below zero', row('2'), row('3'));
      check(result, ref('6'), reduction, 'Line 4 multiplied by the percentage from line 5',
        fed ? '$4,478.00 times 15%' : '$6,934.00 times 15%', row('4'), r('ageReductionRate'));
      check(result, ref('7'), amount, `Line 1 minus line 6 (if negative, enter "0") Enter this amount on line ${line} of your ${region}.`,
        fed ? '$9,028.00 minus $671.70, not below zero' : '$5,785.00 minus $1,040.10, not below zero', row('1'), row('6'));
      check(result, fed ? t1(line) : sk428(line), amount, fed ? fedAge : skAge, `${form} for line ${line}, line 7`,
        ...ageSources, row('7'), r('ageCutoff'));
    }
    expect(outcome).toEqual({ kind: 'balanceOwing', amount: 619192 });
  });
});

const supplementLabel = 'Net federal supplements paid (box 21 of the T4A(OAS) slip)';
const deductionLabel = 'Other payments deduction (enter the amount from line 14700 if you did not enter an amount on line 14600; otherwise, use Federal Worksheet)';
const uccb = input('questions.universalChildCareBenefit');
const rdsp = input('questions.rdspIncome');
const other = input('questions.otherDeductions');
const ei = { box7: '30%', box14: '4000.00', box15: '4000.00', hasStoppingBoxes: false };
const w = chart('23500');
const row = (n: string) => from(w(n));

describe('5000-R pp. 3–5, 7–8 and 5000-D1 pp. 2–3', () => {
  test('T4A(OAS) box 23 alone is tax deducted outside Quebec, including a printed zero', () => {
    const slip = (box23: unknown) => ({ t4aOas: oas({ box23 }) });
    expect(estimate(slip(null))).toEqual(estimate({ t4aOas: oas() }));
    for (const amount of ['0.00', '123.45']) {
      const { result } = estimate(slip(amount));
      check(result, t1('43700'), amount, 'Total income tax deducted (amounts from all Canadian slips)',
        'Sum of slips: $' + amount, input('t4aOas.box23'));
    }
    expect(estimate(slip('123.45')).outcome).toEqual({ kind: 'refund', amount: 12345 });
    blocked({ ...slip('123.45'), residentOfSaskatchewanAllYear: false }, 'NOT_SASKATCHEWAN_ALL_YEAR');
    for (const bad of ['-0.01', '0.001', 1, '90071992547409.92']) invalid(slip(bad), 't4aOas.box23');
    invalid({ t4aOas: oas({ box22: '90071992547409.91', box23: '0.01' }) }, 't4aOas.box23');
  });

  test('box 23 never changes OAS recovery, supplements or the repayment worksheet', () => {
    for (const [box18, box20, box21, box22, noSlip] of [
      ['9000.00', '800.00', '6000.00', '200.00', '0.00'],
      ['9800.00', '800.00', null, '200.00', '92000.00'],
      ['0.00', null, '0.00', null, '100000.00'],
    ] as const) {
      const sample = (box23: string | null) => estimate({
        t4aOas: oas({ box18, box20, box21, box22, box23 }), otherInterest: interest(noSlip),
      });
      const before = sample(null);
      const after = sample('40.01');
      const unaffected = ({ result }: typeof before) => result.lines.filter(({ ref }) =>
        ref.form !== 'T1' || !['43700', '48200', '167', '48400', '48500'].includes(ref.line));
      expect(unaffected(after)).toEqual(unaffected(before));
      if (box22) check(after.result, t1('43700'), '240.01', 'Total income tax deducted (amounts from all Canadian slips)',
        'Sum of slips: $200.00 + $40.01', input('t4aOas.box22'), input('t4aOas.box23'));
    }
  });

  // 9,000 OAS + 5,000 CPP (4,800 retirement + 200 post-retirement) + 6,000 supplements
  // + 100 social assistance = 20,100. 25000 removes 6,100. Both taxes zero, refund both boxes 22.
  test('low-income supplements, tax withheld and CPP detail counted once', () => {
    const { result, outcome } = estimate({
      t4aOas: oas({ box18: '9000.00', box21: '6000.00', box22: '200.00' }),
      t4aP: cpp({ box14: '4800.00', box19: '200.00', box20: '5000.00', box22: '300.00' }),
      t5007Slips: [{ box11: '100.00', box11NeedsReview: false }],
    });
    check(result, t1('11300'), '9000.00', 'Old age security (OAS) pension (box 18 of the T4A(OAS) slip)',
      'Sum of slips: $9,000.00', input('t4aOas.box18'));
    check(result, t1('11400'), '5000.00', 'CPP or QPP benefits (box 20 of the T4A(P) slip)',
      'T4A(P) box 20 includes the individual benefits', input('t4aP.box20'));
    check(result, t1('14600'), '6000.00', supplementLabel, 'T4A(OAS) box 21', input('t4aOas.box21'));
    check(result, t1('23500'), '0.00', 'Social benefits repayment', 'Line 23400 does not exceed any applicable repayment threshold, so zero',
      source('23400'), source('11300'), source('14600'), rate('oasBase'));
    const d = chart('25000');
    check(result, d('1'), '20100.00', 'Amount from line 23400 of your return (if negative, enter "0")',
      'T1 line 23400, not below zero', source('23400'));
    check(result, d('4'), '0.00', 'Line 2 plus line 3', 'No UCCB or RDSP income', uccb, rdsp);
    check(result, d('5'), '20100.00', 'Line 1 minus line 4', 'Line 1 minus line 4', from(d('1')), from(d('4')));
    check(result, d('8'), '0.00', 'Line 6 plus line 7', 'No UCCB or RDSP repayment', uccb, other);
    check(result, d('9'), '20100.00', 'Line 5 plus line 8', 'Line 5 plus line 8', from(d('5')), from(d('8')));
    check(result, t1('25000'), '6100.00', deductionLabel, 'Line 14700 because worksheet line 9 is at or below $93,454.00',
      source('14700'), from(d('9')), rate('oasBase'));
    expect(moneyAt(result, t1('26000'))).toBe(1400000);
    check(result, t1('43700'), '500.00', 'Total income tax deducted (amounts from all Canadian slips)',
      'Sum of slips: $200.00 + $300.00', input('t4aOas.box22'), input('t4aP.box22'));
    expect(outcome).toEqual({ kind: 'refund', amount: 50000 });
  });
  test('disability and survivor benefits on a T4A(P) without pay', () => {
    const { result } = estimate({ birthYear: 1980, t4aP: cpp({ box15: '500.00', box16: '900.00', box20: '1400.00' }) });
    check(result, t1('11410'), '900.00', 'Disability benefits included on line 11400 (box 16 of the T4A(P) slip)',
      'T4A(P) box 16, already in box 20', input('t4aP.box16'));
    expect(moneyAt(result, t1('15000'))).toBe(140000);
  });
  test('negative net supplements enter zero even at high income and never reduce other income', () => {
    const { result } = estimate({ t4aOas: oas({ box21: '-100.00' }), otherInterest: interest('100000.00') });
    check(result, t1('14600'), '0.00', supplementLabel, 'T4A(OAS) box 21 is negative, so enter zero', input('t4aOas.box21'));
    check(result, t1('25000'), '0.00', deductionLabel, 'Line 14700. Line 14600 is zero', source('14700'), source('14600'));
    expect(moneyAt(result, t1('26000'))).toBe(10000000);
    check(result, w('1'), '0.00', 'Old age security (OAS) pension from line 11300 of your return', 'Line 11300 is blank', input('t4aOas.box18'));
    check(result, w('2'), '0.00', 'Net federal supplements paid from line 14600 of your return', 'T1 line 14600', source('14600'));
    check(result, w('4'), '0.00', 'Overpayment of OAS benefits recovered (box 20 of your T4A(OAS) slip)', 'Box 20 is blank', input('t4aOas.box20'));
    check(result, w('7'), '0.00', 'EI benefits repayment from line 4 of the repayment chart on your T4E slip, if any',
      'No EI repayment applies', input('t4eSlips'), source('23400'), rate('eiRepaymentThreshold'), rate('eiRepaymentRate'));
  });
  // 9,800 + 4,000 + 88,000 = 101,800. Deduct 800 once to reach 101,000.
  // EI = 30% x 4,000. OAS = lesser of 9,800 - 800 and 15% x (101,000 - 1,200 - 93,454).
  // Net 98,848.10 gives federal age 1,029.08. T1 76 less 14.5% of 17,158.08 = 14,333.45.
  // SK row 8 less 10.5% of 21,519 = 9,027.26. Add the 2,151.90 repayment only once.
  test('both repayments, OAS recovery, every applicable D1 row and final balance', () => {
    const { result, outcome } = estimate({ t4aOas: oas({ box18: '9800.00', box20: '800.00' }),
      otherInterest: interest('88000.00'), t4eSlips: [ei] });
    check(result, t1('23200'), '800.00', 'Other deductions (specify):', 'Sum of slips: $800.00', input('t4aOas.box20'));
    expect(moneyAt(result, t1('23400'))).toBe(10100000);
    check(result, w('1'), '9800.00', 'Old age security (OAS) pension from line 11300 of your return', 'T1 line 11300', source('11300'));
    check(result, w('2'), '0.00', 'Net federal supplements paid from line 14600 of your return', 'Line 14600 is blank', input('t4aOas.box21'));
    check(result, w('3'), '9800.00', 'Line 1 plus line 2', '$9,800.00 plus $0.00', row('1'), row('2'));
    check(result, w('4'), '800.00', 'Overpayment of OAS benefits recovered (box 20 of your T4A(OAS) slip)', 'T4A(OAS) box 20', input('t4aOas.box20'));
    check(result, w('5'), '9000.00', 'Line 3 minus line 4 (if negative, enter "0")', '$9,800.00 minus $800.00, not below zero', row('3'), row('4'));
    check(result, w('6'), '101000.00', 'Net income before adjustments from line 23400 of your return', 'T1 line 23400', source('23400'));
    check(result, w('7'), '1200.00', 'EI benefits repayment from line 4 of the repayment chart on your T4E slip, if any',
      'T4E repayment chart, line 4', from({ form: 'T4E', part: 'Repayment chart', line: '4' }));
    check(result, w('10'), '1200.00', 'Add lines 7 to 9.', 'Line 7. Lines 8 and 9 are blank', row('7'), uccb, rdsp);
    check(result, w('11'), '99800.00', 'Line 6 minus line 10', '$101,000.00 minus $1,200.00', row('6'), row('10'));
    check(result, w('14'), '0.00', 'Line 12 plus line 13', 'No UCCB or RDSP repayment', uccb, other);
    check(result, w('15'), '99800.00', 'Adjusted net income', 'Line 11 plus line 14', row('11'), row('14'));
    check(result, w('16'), '93454.00', 'OAS benefits base amount', 'Printed base amount', rate('oasBase'));
    check(result, w('17'), '6346.00', 'Line 15 minus line 16 (if negative, enter "0")', '$99,800.00 minus $93,454.00, not below zero', row('15'), row('16'));
    check(result, w('18'), '951.90', 'Amount from line 17', '$6,346.00 times 15%', row('17'), rate('oasRepaymentRate'));
    check(result, w('19'), '951.90', 'Enter whichever is less: amount from line 5 or line 18.', 'Lesser of $9,000.00 and $951.90', row('5'), row('18'));
    check(result, w('20'), '1200.00', 'Amount from line 7, if any', 'Line 7', row('7'));
    check(result, w('21'), '2151.90', 'Line 19 plus line 20. Enter this amount on line 23500 and line 42200 of your return.',
      '$951.90 plus $1,200.00', row('19'), row('20'));
    check(result, t1('23500'), '2151.90', 'Social benefits repayment', 'Federal Worksheet for line 23500, line 21', row('21'));
    check(result, t1('42200'), '2151.90', 'Social benefits repayment (amount from line 23500)', 'Line 23500', source('23500'));
    expect(moneyAt(result, t1('23600'))).toBe(9884810);
    expect(moneyAt(result, t1('30100'))).toBe(102908);
    expect(outcome).toEqual({ kind: 'balanceOwing', amount: 2551261 });
  });
  // Add $1,000 OAS. 15% of one cent rounds to zero, four cents gives one, ten cents gives two.
  test.each([['92453.99', 0, false], ['92454.00', 0, false], ['92454.01', 0, true],
    ['92454.04', 1, true], ['92454.10', 2, true], ['110000.00', 100000, true]] as const)(
    'repayment with interest %s', (noSlip, amount, worksheet) => {
      const { result } = estimate({ t4aOas: oas({ box18: '1000.00' }), otherInterest: interest(noSlip) });
      expect(moneyAt(result, t1('23500'))).toBe(amount);
      expect(result.lines.some(r => r.ref.part === w('1').part)).toBe(worksheet);
      expect(result.lines.some(r => r.ref.line === '42200')).toBe(amount > 0);
    });
  // Just below, at and above the 15% x $10 = $1.50 cap after OAS recovery.
  test.each([['1.49', 149], ['1.50', 150], ['1.51', 150], ['0.00', 0]] as const)('net OAS %s', (net, amount) => {
    const { result } = estimate({ t4aOas: oas({ box18: net, box20: '0.00' }), otherInterest: interest(
      ({ '1.49': '93462.51', '1.50': '93462.50', '1.51': '93462.49', '0.00': '93464.00' })[net]) });
    expect(moneyAt(result, t1('23500'))).toBe(amount);
  });
  test('the recovery also limits the repayment even when income is very high', () => {
    // 15% of the excess exceeds $1,000. Limit = 1,000 - 300. Negative differences floor at zero.
    for (const [box20, amount] of [['300.00', 70000], ['1000.00', 0], ['1000.01', 0]] as const) {
      const { result } = estimate({ t4aOas: oas({ box18: '1000.00', box20 }), otherInterest: interest('110000.00') });
      expect(moneyAt(result, t1('23500'))).toBe(amount);
    }
  });
  test('EI opens the chart below the OAS base, including when box 21 is the only OAS amount', () => {
    // 89,000 + 4,000 + 454 = 93,454. EI 1,200 leaves no OAS repayment. 25000 still uses 23400.
    const base = { t4eSlips: [ei], t4aOas: oas({ box21: '454.00' }) };
    for (const noSlip of ['88999.99', '89000.00']) {
      const { result } = estimate({ ...base, otherInterest: interest(noSlip) });
      expect(moneyAt(result, w('3'))).toBe(45400);
      expect(moneyAt(result, w('17'))).toBe(0);
      expect(moneyAt(result, t1('23500'))).toBe(120000);
      expect(moneyAt(result, t1('25000'))).toBe(45400);
    }
    blocked({ ...base, otherInterest: interest('89000.01') }, 'SUPPLEMENT_DEDUCTION');
  });
  test('negative 23400 floors at D1 line 25000 row 1', () => {
    const { result } = estimate({ t4aOas: oas({ box20: '100.00', box21: '50.00' }) });
    expect(moneyAt(result, chart('25000')('1'))).toBe(0);
    expect(moneyAt(result, t1('25000'))).toBe(5000);
  });
});

const wages = (box14 = '12000.00', changes: Fields = {}) => ({
  box10: 'SK', box14, box16: '505.75', box16A: null, box18: null, box20: null, box22: null, box24: '0.00', box26: null,
  box28: { cppQpp: false, ei: true, ppip: false }, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false, ...changes,
});
const retired = { t4Slips: [wages()], t4aP: cpp({ box14: '1000.00', box20: '1000.00' }) };
const election = (status = 'none', month: number | null = null, receivedRetirementPensionAllYear = true) =>
  ({ status, month, receivedRetirementPensionAllYear });
const part2 = (line: string): LineRef => ({ form: 'S8', part: 'Part 2', line });

describe('Schedule 8 p. 3(b), disability months in T4A(P) box 21', () => {
  const pension = cpp({ box16: '6000.00', box15: '1500.00', box20: '7500.00' });
  const job = { birthYear: 1980, t4Slips: [wages('40600.00', { box16: '2400.00' })] };
  const yes = { ...questions, cppDisabilityPension: true };
  const p3 = (line: string): LineRef => ({ form: 'S8', part: 'Part 3', line });

  test('the slip controls for yes and no, including the prorated CPP2 band', () => {
    const sample = { ...job, t4aP: { ...pension, box21: 6 } };
    const answer = estimate({ ...sample, questions: yes });
    expect(estimate(sample)).toEqual(answer);
    const { result } = answer;
    expect(getLine(result, part2('A'))).toEqual({
      ref: part2('A'), label: 'Number of months that CPP applied in 2025', value: { kind: 'count', count: 6 },
      working: 'Condition b): 12 months minus the 6 excluded for disability in T4A(P) box 21',
      basis: [input('birthYear'), input('birthMonth'), input('t4aP.box16'), input('t4aP.box21')],
    });
    // Table row 6. Full T4 pay (26 blank), base on 35,650 − 1,750 and CPP2 on 4,950.
    expect(['B','C','D','E'].map(k => moneyAt(result, part2(k)))).toEqual([3565000,495000,4060000,175000]);
    expect(['1','4','7','11','12','22','24'].map(k => moneyAt(result, p3(k))))
      .toEqual([4060000,495000,3390000,167805,33900,19800,18495]);
    expect(['11400','11410','15000','30800','22215','44800'].map(k => moneyAt(result, t1(k))))
      .toEqual([750000,600000,4810000,167805,53700,18495]);
    expect(moneyAt(result, sk428('58240'))).toBe(167805);
  });

  test('all 12 possible disability counts select the printed limits or the project zero row', () => {
    const exemption = [0,29167,58333,87500,116667,145833,175000,204167,233333,262500,291667,320833];
    for (const [count, amount] of exemption.entries()) {
      const { result } = estimate({ ...job, t4aP: { ...pension, box21: 12 - count } });
      expect(getLine(result, part2('A'))?.value).toEqual({ kind: 'count', count });
      expect(moneyAt(result, part2('E'))).toBe(amount);
      expect(moneyAt(result, part2('C'))).toBe(count * 82500);
    }
  });

  test('full year through a December 65th birthday refunds every T4 deduction exactly once', () => {
    const { result } = estimate({ birthYear: 1960, birthMonth: 12, t4aP: { ...pension, box21: 12 }, questions: yes,
      t4Slips: [wages('81200.00', { box16: '4034.10', box16A: '396.00' }), wages()] });
    for (const line of ['B','C','D','E']) {
      expect(getLine(result, part2(line))).toMatchObject({
        value: { kind: 'money', amount: 0 },
        working: 'Zero months. The CRA prints no row for zero months; the disability pension covered all 12 months, so BrightTax uses $0.00 for each limit',
        basis: [from(part2('A')), rate('cppMonthlyProrationTable')],
      });
    }
    expect(['30800','22215','44800'].map(k => moneyAt(result, t1(k)))).toEqual([0,0,493585]);
    expect(moneyAt(result, p3('24'))).toBe(493585);
  });

  test('yes without a slip, uncertainty, earlier years and out-of-scope CPP details stop', () => {
    blocked({ ...job, questions: yes }, 'CPP_QPP_DISABILITY');
    blocked({ ...job, questions: yes, t4aP: cpp({ box20: '500.00' }) }, 'CPP_QPP_DISABILITY');
    for (const answers of [questions, yes]) {
      expect(run({ ...job, questions: answers, t4aP: { ...pension, box21: null } })).toEqual({
        status: 'unsupported', reasons: [{ code: 'CPP_QPP_DISABILITY', field: 't4aP.box16',
          cra: 'Schedule 8 Part 2, condition (b)',
          message: 'Check box 21 of your T4A(P) slip. BrightTax needs the number of months excluded because of disability to calculate your CPP contributions.' }],
      });
      const filled = { ...job, t4aP: { ...pension, box21: 12 } };
      blocked({ ...filled, questions: { ...answers, cppBenefits: true } }, 'CPP_BENEFITS');
      blocked({ ...filled, questions: { ...answers, cpt20Election: true } }, 'CPT20_ELECTION');
      blocked({ ...filled, questions: { ...answers, cpt30ElectionOrRevocation: true } }, 'CPT30_ELECTION');
    }
    expect(QUESTIONS.cppBenefits.ask).toContain('You received a payment for an earlier year.');
  });

  test('overlapping pensions with a deduction but no pay leave Part 2 blank', () => {
    const { result } = estimate({ birthYear: 1963,
      t4aP: cpp({ box14: '1000.00', box16: '6000.00', box20: '7000.00', box21: 5 }),
      t4Slips: [wages('0.00', { box16: '15.00' })] });
    // Schedule 8 pp. 3–6. No earnings, so all of box 16 is an overpayment for any month count.
    expect(result.lines.some(l => l.ref.form === 'S8' && l.ref.part === 'Part 2')).toBe(false);
    expect(moneyAt(result, t1('44800'))).toBe(1500);
  });

  test('blank months and zero pensionable earnings leave unknown limits blank', () => {
    for (const box16 of [null, '15.00']) {
      const zero = { ...job, t4Slips: [wages('5000.00', { box16, box26: '0.00' })], t4aP: pension };
      const answer = estimate({ ...zero, questions: yes });
      expect(estimate(zero)).toEqual(answer);
      const { result } = answer;
      expect(result.lines.some(l => l.ref.part === 'Part 2' && l.ref.form === 'S8')).toBe(false);
      expect(['2','4','7'].map(k => moneyAt(result, p3(k)))).toEqual([0,0,0]);
      expect(['30800','22215'].map(k => moneyAt(result, t1(k)))).toEqual([0,0]);
      if (box16) expect(moneyAt(result, t1('44800'))).toBe(1500);
      else expect(result.lines.some(l => l.ref.line === '44800')).toBe(false);
      blocked({ ...zero, t4Slips: [...zero.t4Slips, wages()] }, 'CPP_QPP_DISABILITY');
    }
  });

  test('use a whole count with a positive benefit and refuse overlapping age or pension conditions', () => {
    for (const box21 of [0,-1,13,1.5,NaN,Infinity,'12',true,{},[],undefined]) {
      invalid({ ...job, t4aP: { ...pension, box21 } }, 't4aP.box21');
    }
    for (const box16 of [null, '0.00']) invalid({ ...job, t4aP: { ...pension, box16, box21: 1 } }, 't4aP.box21');
    const work = { ...job, t4aP: { ...pension, box21: 6 } };
    blocked({ ...work, birthYear: 2007 }, 'CPP_QPP_DISABILITY');
    for (const birthYear of [1954,1955,1959,1960]) blocked({ ...work, birthYear, birthMonth: 5 }, 'CPP_DISABILITY_AGE');
    blocked({ ...work, birthYear: 1960, birthMonth: 6 }, 'CPP_PENSION_STARTED');
    const conversion = { ...work, birthYear: 1960, birthMonth: 6, t4aP: { ...work.t4aP, box14: '400.00' } };
    blocked(conversion, 'CPP_DISABILITY_RETIREMENT');
    for (const box21 of [null, 6]) {
      expect(run({ ...conversion, t4aP: { ...conversion.t4aP, box21 } })).toMatchObject({
        status: 'unsupported', reasons: [{ message: 'BrightTax cannot tell which months to use when your T4A(P) shows both retirement and disability benefits. Check Schedule 8 and your Service Canada records.' }],
      });
    }
    blocked({ ...conversion, questions: { ...yes, cppPensionStarted: true } }, 'CPP_PENSION_STARTED');
    blocked({ ...conversion, cppElection: election('electedIn2025', 9, false) }, 'CPP_PENSION_STARTED');
    blocked({ ...conversion, birthYear: 1962 }, 'CPP_DISABILITY_RETIREMENT');
  });
});

describe('CPT30 page 2 and Schedule 8 pages 3–6, employment with no pensionable earnings', () => {
  const exempt = (changes: Fields = {}) => wages('9000.00', { box16: null, box26: '0.00', ...changes });
  const two = { ...retired, t4Slips: [exempt(), exempt({ box14: '4000.00', box16: '0.00', box16A: '0.00' })] };
  const missing = { ...questions, cpt30ElectionOrRevocation: true };
  const p3 = (line: string): LineRef => ({ form: 'S8', part: 'Part 3', line });
  const visible = (changes: Fields) => {
    const checked = checkInput(entries(changes));
    if (checked.status === 'invalid') throw new Error(JSON.stringify(checked.problems));
    return needsCppElection(checked.status === 'supported' ? checked.input : checked.unsupportedInput);
  };

  test.each([1955, 1958, 1960])('born in %i, unknown months and exemption, known zeros', birthYear => {
    const sample = { ...two, birthYear };
    expect(visible(sample)).toBe(false);
    const answer = estimate(sample);
    expect(estimate({ ...sample, questions: missing })).toEqual(answer);
    expect(estimate({ ...sample, questions: { ...missing, cppPensionStarted: true } })).toEqual(answer);
    const { result } = answer;
    const rows = result.lines.filter(r => r.ref.form === 'S8');
    expect(rows.map(r => r.ref)).toEqual([
      ...'1 2 4 5 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24'.split(' ').map(p3),
      ...'30 36 37 43 44 47 48'.split(' ').map(line => ({ form: 'S8', part: 'Part 3b', line })),
    ]);
    for (const r of rows) expect(r.value).toEqual({ kind: 'money', amount: 0 });
    check(result, p3('2'), '0.00', 'Lesser of Part 2 line D and line 1',
      'Every T4 shows zero pensionable earnings in box 26 and no CPP or CPP2 deductions. The election month and basic exemption cannot change your CPP.',
      from(p3('1')), input('t4Slips[0].box16'), input('t4Slips[0].box16A'), input('t4Slips[1].box16'), input('t4Slips[1].box16A'));
    check(result, p3('4'), '0.00', 'Earnings subject to second additional contributions',
      'Line 2 is zero for every month count', from(p3('2')));
    check(result, p3('7'), '0.00', 'Earnings subject to base and first additional contributions',
      'Line 5 is zero before subtracting any basic exemption', from(p3('5')));
    expect(moneyAt(result, t1('10100'))).toBe(1300000);
    for (const ref of [t1('30800'), t1('22215'), sk428('58240')]) expect(moneyAt(result, ref)).toBe(0);
    expect(result.lines.map(r => r.ref)).not.toContainEqual(t1('44800'));
  });

  test('a supplied election still determines Part 2 and must be valid', () => {
    const noSchedule = (a: ReturnType<typeof estimate>) => a.result.lines.filter(r => r.ref.form !== 'S8');
    const omitted = estimate(two);
    for (const [status, month, count] of [
      ['none', null, 12], ['electedBefore2025', null, 0], ['electedIn2025', 5, 5], ['revokedIn2025', 5, 7],
    ] as const) {
      const answer = estimate({ ...two, cppElection: election(status, month) });
      expect(getLine(answer.result, part2('A')).value).toEqual({ kind: 'count', count });
      expect(noSchedule(answer)).toEqual(noSchedule(omitted));
    }
    invalid({ ...two, cppElection: election('electedIn2025', 13) }, 'cppElection.month');
    blocked({ ...two, cppElection: election(), questions: missing }, 'CPT30_ELECTION');
  });

  test('one blank or positive 26, or a cent deducted on either slip, restores the election', () => {
    for (const detail of [{ box26: null }, { box26: '0.01' }, { box16: '0.01' }, { box16A: '0.01' },
      { box26: null, box14: '0.00', box28: { cppQpp: true, ei: true, ppip: false } }]) {
      for (const t4Slips of [[exempt(detail), exempt()], [exempt(), exempt(detail)]]) {
        const sample = { ...retired, t4Slips };
        invalid(sample, 'cppElection');
        blocked({ ...sample, questions: missing }, 'CPT30_ELECTION');
        expect(visible({ ...sample, cppElection: election() })).toBe(true);
      }
    }
  });

  test('the exception does not apply to a farm or either partnership business box', () => {
    const farm = { agriPrograms: false, method: 'cash', income: { 9371: '1.00' },
      expenses: {}, inventory: null, homeOffice: null, meetsConditions: true };
    const partnership = (key: 'box104' | 'box116') => ({ t5013Conditions: true,
      t5013Slips: [{ box002: key === 'box104' ? '0' : '1', hasOtherBoxesOrCodes: false, [key]: '1.00' }] });
    for (const detail of [{ farming: farm }, partnership('box104'), partnership('box116')]) {
      invalid({ ...two, ...detail }, 'cppElection');
      blocked({ ...two, ...detail, questions: missing }, 'CPT30_ELECTION');
      expect(visible({ ...two, ...detail, cppElection: election() })).toBe(true);
    }
  });

  test('other CPP stops, work and age checks still apply', () => {
    blocked({ ...two, questions: { ...missing, cpt20Election: true } }, 'CPT20_ELECTION');
    blocked({ ...two, questions: { ...questions, cppDisabilityPension: true } }, 'CPP_QPP_DISABILITY');
    blocked({ ...two, questions: { ...questions, cppBenefits: true } }, 'CPP_BENEFITS');
    const disability = { ...retired, t4aP: cpp({ box14: '1000.00', box16: '1.00', box20: '1001.00' }) };
    expect(visible(disability)).toBe(false);
    blocked({ ...disability, t4Slips: two.t4Slips }, 'CPP_QPP_DISABILITY');
    for (const detail of [{ birthYear: 1954 }, { birthYear: 1961 }, { t4aP: null }, { t4Slips: [] }]) {
      expect(visible({ ...retired, ...detail })).toBe(false);
      blocked({ ...two, ...detail, questions: missing }, 'CPT30_ELECTION');
    }
  });
});

describe('Schedule 8 pp. 2–3, employment only', () => {
  // c includes the election month, d gives 0, e excludes the revocation month.
  // f ends contributions after the birthday month, even when combined with e.
  test.each([
    [1960, 1, 'electedIn2025', 1, 1, 'Condition c): months up to and including the election month'],
    [1960, 6, 'electedIn2025', 6, 6, 'Condition c): months up to and including the election month'],
    [1960, 12, 'electedIn2025', 12, 12, 'Condition c): months up to and including the election month'],
    [1959, 12, 'electedBefore2025', null, 0, 'Condition d): the earlier election stayed in effect'],
    [1959, 1, 'revokedIn2025', 1, 11, 'Condition e): months after the revocation month'],
    [1959, 1, 'revokedIn2025', 12, 0, 'Condition e): months after the revocation month'],
    [1955, 7, 'revokedIn2025', 1, 6, 'Conditions e) and f): months after revocation through the month of turning 70'],
    [1955, 7, 'revokedIn2025', 7, 0, 'Conditions e) and f): months after revocation through the month of turning 70'],
    [1955, 6, 'electedIn2025', 4, 4, 'Condition c): months up to and including the election month'],
    [1955, 1, 'none', null, 1, 'Condition f): months up to and including the month of turning 70'],
    [1955, 12, 'none', null, 12, 'Condition f): months up to and including the month of turning 70'],
    [1960, 6, 'none', null, 12, 'No condition applies'],
  ] as const)('born %i month %i, %s month %s', (birthYear, birthMonth, status, month, count, working) => {
    const { result } = estimate({ ...retired, birthYear, birthMonth, cppElection: election(status, month) });
    expect(getLine(result, part2('A'))).toEqual({
      ref: part2('A'), label: 'Number of months that CPP applied in 2025', working, value: { kind: 'count', count },
      basis: [input('birthYear'), input('birthMonth'), input('t4aP.box14'), input('cppElection.receivedRetirementPensionAllYear'),
        input('cppElection.status'), input('cppElection.month'), input('questions.cppPensionStarted'),
        rate('seniorLatestBirthDate'), rate('cppTurningSeventy')],
    });
    if (count === 6 || count === 0) {
      const why = count ? 'Monthly proration table, row 6'
        : 'Zero months. The CRA prints no row for zero months; the election leaves no contributory months, so the zero-month table amounts are used';
      for (const [line, label, value] of [
        ['B', 'Maximum pensionable earnings', '35650.00'], ['C', 'Maximum amount subject to second additional contributions', '4950.00'],
        ['D', 'Additional maximum pensionable earnings', '40600.00'], ['E', 'Maximum basic exemption', '1750.00'],
      ] as const) check(result, part2(line), count ? value : '0.00', label, why, from(part2('A')), rate('cppMonthlyProrationTable'));
    }
  });
  test('no applicable months refunds all CPP, no election leaves the full-year amount', () => {
    // 5.95% of (12,000 - 3,500) = 505.75. With no months all of box 16 goes to 44800.
    // T1 30800 / 22215 are then zero. The ordinary annual split is 420.75 / 85.00.
    const full = estimate({ ...retired, cppElection: election() });
    expect(full.outcome).toEqual({ kind: 'zero' });
    expect(moneyAt(full.result, t1('30800'))).toBe(42075);
    expect(moneyAt(full.result, t1('22215'))).toBe(8500);
    for (const detail of [{ cppElection: election('electedBefore2025') }, { birthYear: 1954 }]) {
      const { result, outcome } = estimate({ ...retired, ...detail });
      expect(moneyAt(result, t1('30800'))).toBe(0);
      expect(moneyAt(result, t1('22215'))).toBe(0);
      expect(moneyAt(result, t1('44800'))).toBe(50575);
      expect(outcome).toEqual({ kind: 'refund', amount: 50575 });
    }
  });
  test('ages 60 and 64 still use all 12 months without an election or start in the year', () => {
    for (const birthYear of [1961, 1965]) {
      const { result } = estimate({ ...retired, birthYear, birthMonth: 1, ...(birthYear === 1965 ? { t4aP: null } : {}) });
      expect(getLine(result, part2('A')).value).toEqual({ kind: 'count', count: 12 });
    }
  });
  test('a pension started in January is still a start, even with 12 months in box 23', () => {
    for (const birthYear of [1965, 1961, 1960, 1955]) {
      blocked({ ...retired, birthYear, questions: { ...questions, cppPensionStarted: true } }, 'CPP_PENSION_STARTED');
    }
    blocked({ ...retired, cppElection: election('none', null, false) }, 'CPP_PENSION_STARTED');
    blocked({ ...retired, cppElection: election(), questions: { ...questions, cppPensionStarted: true } }, 'CPP_PENSION_STARTED');
  });
  test('age 60 proves a retirement start, but an explicit zero in box 26 makes any proration immaterial', () => {
    blocked({ ...retired, birthYear: 1965 }, 'CPP_PENSION_STARTED');
    const noEarnings = { ...retired, t4Slips: [wages('5000.00', { box26: '0.00', box16: null })],
      questions: { ...questions, cppPensionStarted: true } };
    expect(estimate({ ...noEarnings, birthYear: 1965 }).outcome).toEqual({ kind: 'zero' });
    expect(estimate({ ...noEarnings, cppElection: election('none', null, false) }).outcome).toEqual({ kind: 'zero' });
  });
  test('disability with pay is refused even if the question was missed', () => {
    blocked({ birthYear: 1980, t4Slips: [wages()], t4aP: cpp({ box16: '500.00', box20: '500.00' }) }, 'CPP_QPP_DISABILITY');
    blocked({ t4Slips: [wages()], questions: { ...questions, cppDisabilityPension: true } }, 'CPP_QPP_DISABILITY');
  });
  test.each([[], [wages('0.00', { box16: null })]].map(t4Slips => ({ t4Slips })))('no pay cannot change CPP', ({ t4Slips }) => {
    expect(estimate({ ...retired, t4Slips, questions: { ...questions, cppPensionStarted: true } }).outcome).toEqual({ kind: 'zero' });
    expect(estimate({ t4Slips, birthYear: 1980, t4aP: cpp({ box16: '10.00', box20: '10.00' }),
      questions: { ...questions, cppDisabilityPension: true } }).outcome).toEqual({ kind: 'zero' });
  });
  test('election must fit both age and slip and month must fit the status', () => {
    invalid(retired, 'cppElection');
    for (const fields of [{ t4aP: null }, { t4Slips: [] }, { birthYear: 1954 }, { birthYear: 1961 },
      { t4aP: cpp({ box15: '1000.00', box20: '1000.00' }) }]) {
      invalid({ ...retired, ...fields, cppElection: election() }, 'cppElection');
    }
    for (const [birthYear, status, month] of [
      [1960, 'electedIn2025', 5], [1955, 'revokedIn2025', 7], [1955, 'electedIn2025', 7],
      [1958, 'electedIn2025', null], [1958, 'revokedIn2025', 0], [1958, 'revokedIn2025', 13],
      [1958, 'electedIn2025', 3.5], [1958, 'electedBefore2025', 5], [1958, 'none', 1],
    ] as const) invalid({ ...retired, birthYear, cppElection: election(status, month) }, 'cppElection.month');
    for (const e of [election('electedBefore2025'), election('revokedIn2025', 6), election('PrivateText')]) {
      invalid({ ...retired, birthYear: 1960, cppElection: e }, 'cppElection.status');
    }
    for (const key of ['status', 'month', 'receivedRetirementPensionAllYear']) {
      invalid({ ...retired, cppElection: { ...election(), [key]: undefined } }, 'cppElection.' + key);
    }
  });
});

test('the complete CPT30 instructions use the delivery month, including for a revocation', () => {
  expect(CPP_ELECTION_QUESTION).toBe(`Did you receive a CPP retirement pension all year? Check T4A(P) box 23. If you are unsure, answer yes to the question about missing CPP details.
- Choose none if you had no election to stop CPP contributions.
- Choose electedBefore2025 if an earlier election stayed in effect.
- If you started a job after electing on self-employment income alone, you needed Form CPT30 to keep that election in effect.
- Choose electedIn2025 if you used Form CPT30 to stop in 2025.
- Choose revokedIn2025 if you used Form CPT30 to withdraw an earlier election in 2025.
- For a change on Form CPT30, enter the month you gave it to your employer. Otherwise leave the month blank.
- For a change on Schedule 8 line 50372 or 50374, leave the election entry blank and answer yes to the question about missing CPP details.
- If you are unsure about the election or month, answer yes to the question about missing CPP details.`);
});

describe('slip validation and scope', () => {
  test('null slips and blank boxes leave the same lines blank, explicit zeros are harmless', () => {
    expect(estimate({ t4aP: cpp(), t4aOas: oas() })).toEqual(estimate());
    const zero = (slip: Fields) => Object.fromEntries(Object.keys(slip).map(key => [key, '0.00']));
    const { outcome, result } = estimate({ t4aP: zero(cpp()), t4aOas: zero(oas()) });
    expect(outcome).toEqual({ kind: 'zero' });
    for (const id of ['11300', '11400', '11410', '14600', '23200', '23500', '25000', '43700']) {
      expect(moneyAt(result, t1(id))).toBe(0);
    }
  });
  test('unknown fields, omitted boxes, wrong types and secrets stay out of messages', () => {
    for (const section of ['t4aOas', 't4aP', 'cppElection']) {
      invalid({ [section]: undefined }, section);
      invalid({ [section]: 'PrivateText' }, section);
      invalid({ [section]: { PrivateText: 'PrivateText' } }, section);
    }
    for (const [name, slip] of [['t4aP', cpp()], ['t4aOas', oas()]] as const) {
      for (const key of Object.keys(slip)) {
        for (const value of [undefined, 'PrivateText', 1, '0.001', '90071992547409.92', ...(name === 't4aOas' && ['box18', 'box21'].includes(key) ? [] : ['-0.01'])]) {
          invalid({ [name]: { ...slip, [key]: value } }, name + '.' + key);
        }
      }
    }
    invalid({ t4aP: cpp({ box17: 'PrivateText' }) }, 't4aP.box17');
    invalid({ t4aOas: oas({ box23: 'PrivateText' }) }, 't4aOas.box23');
    invalid({ t4aP: cpp({ box16: '1.00' }) }, 't4aP.box20');
    invalid({ birthYear: 1966, t4aP: cpp({ box14: '1.00', box20: '1.00' }) }, 't4aP.box14');
    invalid({ birthYear: 1961, t4aOas: oas({ box18: '1.00' }) }, 't4aOas.box18');
  });
  test('a recovery can change CPP box 20, so do not force the gross components to match', () => {
    const { result } = estimate({ t4aP: cpp({ box14: '5000.00', box20: '4900.00' }) });
    expect(moneyAt(result, t1('11400'))).toBe(490000);
  });
  test('no number for an estate decision, negative OAS pension or recent separation', () => {
    blocked({ t4aP: cpp({ box18: '500.00', box20: '500.00' }) }, 'CPP_DEATH');
    blocked({ t4aOas: oas({ box18: '-0.01' }) }, 'NEGATIVE_OAS');
    blocked({ maritalStatus: 'separated', statusChangedIn2025: true }, 'PARTNER_STATUS_CHANGED');
  });
  test('step 2, 3 and 6 totals are checked before converting to cents', () => {
    const max = '90071992547409.91';
    invalid({ t4aOas: oas({ box18: max }), t4aP: cpp({ box14: '0.01', box20: '0.01' }) }, 't4aP.box20');
    invalid({ t4aOas: oas({ box21: '0.01', box18: max }) }, 't4aOas.box21');
    invalid({ t4aOas: oas({ box21: max }), t5Slips: [{ box18: '0.02', hasOtherBoxesOrCodes: false }] }, 't4aOas.box21');
    invalid({ t4aOas: oas({ box22: max }), t4aP: cpp({ box22: '0.01' }) }, 't4aP.box22');
    invalid({ t4aOas: oas({ box20: max }), t4Slips: [wages()] }, 'input');
    invalid({ t4aOas: oas({ box18: max }), rrspRepayments: { hbpRequired: '0.01', hbpDesignated: '0.00',
      llpRequired: '0.00', llpDesignated: '0.00' } }, 'rrspRepayments');
  });
  test('each positive answer keeps out-of-scope amounts out of the return', () => {
    for (const [key, code] of Object.entries({ cppBenefits: 'CPP_BENEFITS', oldAgeSecurity: 'OLD_AGE_SECURITY',
      cpt30ElectionOrRevocation: 'CPT30_ELECTION', otherDeductions: 'OTHER_DEDUCTIONS', pensionIncome: 'PENSION_INCOME' })) {
      blocked({ t4Slips: [wages()], questions: { ...questions, [key]: true } }, code);
    }
  });
  test('complete slip and deduction questions, with an explicit answer when uncertain', () => {
    expect(QUESTIONS.oldAgeSecurity.ask).toBe(`Does any of this apply to your Old Age Security (OAS) pension, Guaranteed Income Supplement or Allowance? Answer yes if you are unsure.
Enter Quebec income tax deducted in T4A(OAS) box 23 separately from box 22. Both count on line 43700.
- You have an OAS benefit, supplement, repayment or tax deduction you could not enter, including a missing slip.
- You received a payment for an earlier year.`);
    expect(QUESTIONS.cppBenefits.ask).toBe(`Does any of this apply to your Canada Pension Plan (CPP) or Quebec Pension Plan (QPP) benefits? Answer yes if you are unsure.
- You received QPP benefits.
- You received a child benefit in T4A(P) box 17 or a death benefit in box 18.
- You received a payment for an earlier year.
- You have a CPP benefit, repayment or tax deduction you could not enter, including a missing slip.`);
    expect(QUESTIONS.cppPensionStarted.ask).toBe('Did you have employment or self-employment income in 2025 and start a CPP or QPP retirement pension in 2025? Include a January start. Answer yes if you had either kind of income and are unsure when the pension started.');
    expect(QUESTIONS.cppDisabilityPension.ask).toBe('Did you have employment or self-employment income in 2025 and receive a CPP or QPP disability pension in any month of 2025? Answer yes if you had either kind of income and are unsure.');
    expect(QUESTIONS.cpt30ElectionOrRevocation.ask).toBe(`Are any CPP election details missing for your employment or self-employment in 2025? Answer yes if you are unsure.
- Include an earlier election still in effect or a decision to stop or restart contributions in 2025.
- Answer yes if you need a month on Schedule 8 line 50372 or 50374, even if you also gave your employer Form CPT30.
- Answer no if there was no election or you entered all the details and both lines are blank.`);
    expect(QUESTIONS.otherDeductions.ask).toBe(`Do you want any other deduction that these questions do not cover? Answer yes if unsure.
- Include any amount on line 23200 except the recovery in T4A(OAS) box 20 and the RDSP income repayment you entered.
- Include any amount on line 25600 except the foreign pension treaty deduction calculated here. Examples include a vow of perpetual poverty, pay from a prescribed international organization and adult basic education tuition assistance.`);
  });
});

describe('other forms', () => {
  const rrsp = (changes: Fields = {}) => ({
    unusedContributions: '0.00', contributionsMar4ToDec31of2025: '0.00', contributionsJan1ToMar2of2026: '0.00',
    deductionLimit: '1000.00', amountToDeduct: null, ...changes,
  });
  const repayments = { hbpRequired: '100.00', hbpDesignated: '0.00', llpRequired: '0.00', llpDesignated: '0.00' };
  test('RRSP and HBP at age 71 and later', () => {
    // Designate 100 of 300 in the last contribution year. Afterwards include the 100
    // minimum on line 12900 and allow 200 of previously unused contributions at 20800.
    const last = rrsp({ contributionsMar4ToDec31of2025: '300.00' });
    const { result } = estimate({ birthYear: 1954, rrsp: last, rrspRepayments: { ...repayments, hbpDesignated: '100.00' } });
    expect(moneyAt(result, t1('20800'))).toBe(20000);
    const after = estimate({ birthYear: 1953, rrsp: rrsp({ unusedContributions: '200.00' }), rrspRepayments: repayments });
    expect(moneyAt(after.result, t1('20800'))).toBe(20000);
    expect(moneyAt(after.result, t1('12900'))).toBe(10000);
    blocked({ birthYear: 1953, rrsp: last }, 'RRSP_AFTER_71');
    const next = rrsp({ contributionsJan1ToMar2of2026: '1.00' });
    blocked({ birthYear: 1954, rrsp: next }, 'RRSP_AFTER_71');
    expect(moneyAt(estimate({ birthYear: 1955, rrsp: next }).result, t1('20800'))).toBe(100);
    const fhsa = { openedFirstIn2025: true, contributions2025: '0.00', amountToDeduct: null, statement: null };
    // Schedule 15 Step 2 only skips a period that ended in a prior year (#183).
    blocked({ birthYear: 1953, fhsa }, 'FHSA_END');
    expect(estimate({ birthYear: 1954, fhsa }).status).toBe('estimate');
    expect(estimate({ birthYear: 1955, fhsa }).status).toBe('estimate');
    for (const [birthYear, message] of [
      [1954, 'Check for unused contributions and contributions from March 4 to December 31, 2025. You cannot contribute to your own RRSP after the year you turn 71.'],
      [1953, 'Check for unused contributions from earlier years. You may still be able to deduct them within your RRSP deduction limit.'],
    ] as const) expect(estimate({ birthYear }).checklist).toContainEqual({ code: 'NO_RRSP', field: 'rrsp', cra: 'Schedule 7; T1 line 20800', message });
  });
  test('Schedule 6 and line 45200 count benefits in net income only', () => {
    // 5,000 pay + 9,000 OAS + 6,100 CPP - 100 recovered = 20,000. CWB = 27% of 2,000.
    // Medical expenses 1,600 less 3% of 20,000 = 1,000. D1 p.9 gives 25% of 1,000.
    const medicalExpenses = { expenses: '1600.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false };
    const base = { birthYear: 1953, t4aOas: oas({ box18: '9000.00', box20: '100.00' }),
      t4aP: cpp({ box14: '6100.00', box20: '6100.00' }), medicalExpenses };
    const { result } = estimate({ ...base, t4Slips: [wages('5000.00', { box16: null })],
      canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: '0.00', advancedDisability: '0.00' } });
    expect(moneyAt(result, { form: 'Schedule 6', line: '5' })).toBe(500000);
    expect(moneyAt(result, { form: 'Schedule 6', line: '15' })).toBe(2000000);
    expect(moneyAt(result, t1('45300'))).toBe(54000);
    expect(moneyAt(result, t1('45200'))).toBe(25000);
    expect(moneyAt(estimate(base).result, t1('45200'))).toBe(0);
    blocked({ ...base, medicalExpenses: { ...medicalExpenses, attendantOrFacilityCare: true } }, 'MEDICAL_ATTENDANT_OR_FACILITY_CARE');
  });
  test('at 65 the claimant can qualify for both renovations on separate costs without the disability credit', () => {
    // D1 line 31285 row 4 takes 500. Schedule 12 gives 14.5% of a separate 1,000.
    const { result } = estimate({ birthYear: 1960, birthMonth: 12,
      homeAccessibility: { expenses: '500.00', claimedByOthers: '0.00', meetsConditions: true },
      multigenerationalRenovations: [{ expenses: '1000.00', reimbursed: '0.00', claimedByOthers: '0.00', meetsConditions: true }] });
    expect(moneyAt(result, t1('31285'))).toBe(50000);
    expect(moneyAt(result, t1('45355'))).toBe(14500);
  });
  test('T691 applies to a senior with a large capital gain, even with OAS recovery', () => {
    // 500,000 gain, taxable half 250,000. OAS 9,000 - 500 recovered is fully repaid.
    // Part 1 row 93 = 500,000. 20.5% of 322,118 before row 98 exceeds even
    // regular gross tax of 36,495.57 + 29% x 72,118. D1 line 30000 gives
    // 16,129 − 1,591 × 72,118 / 75,532 = 14,609.91. Credit 2,118.44.
    expectMinimumTax(run({ t4aOas: oas({ box18: '9000.00', box20: '500.00' }),
      t5Slips: [{ box18: '500000.00', hasOtherBoxesOrCodes: false }] }), 6497497 - 5529135);
  });
});

test('T4E chart threshold when OAS is also present, including a slip with no repayment rate', () => {
  // 1,000 OAS plus 4,000 EI. At 82,125 enter zero, two cents over gives 0.6 cents of EI.
  for (const [noSlip, due, chartNeeded] of [['77124.99', 0, false], ['77125.00', 0, false], ['77125.01', 0, true], ['77125.02', 1, true]] as const) {
    const { result } = estimate({ t4aOas: oas({ box18: '1000.00' }), t4eSlips: [ei], otherInterest: interest(noSlip) });
    expect(moneyAt(result, t1('23500'))).toBe(due);
    expect(result.lines.some(item => item.ref.part === w('1').part)).toBe(chartNeeded);
    if (!chartNeeded) check(result, t1('23500'), '0.00', 'Social benefits repayment',
      'Line 23400 does not exceed any applicable repayment threshold, so zero', source('23400'), source('11300'),
      input('t4aOas.box21'), rate('oasBase'), source('11900'), rate('eiRepaymentThreshold'));
  }
  // 95,000 - 93,454 = 1,546. 15% gives 231.90 without an EI repayment.
  const { result } = estimate({ t4aOas: oas({ box18: '1000.00' }), t4eSlips: [{ ...ei, box7: '0%' }], otherInterest: interest('90000.00') });
  expect(moneyAt(result, t1('23500'))).toBe(23190);
});

test('Schedule 9 still limits gifts to 75% of net income with federal supplements', () => {
  // 1,000 CPP + 500 supplements = 1,500 net. The 500 deduction only affects taxable income.
  const { result, checklist } = estimate({ t4aP: cpp({ box14: '1000.00', box20: '1000.00' }), t4aOas: oas({ box21: '500.00' }),
    donations: { charities: '2000.00', governments: '0.00', foreignUniversities: '0.00',
      unitedNationsAndForeignCharities: '0.00', ecologicalAndCultural: '0.00', ecologicalFeb2014To2015: '0.00' } });
  expect(moneyAt(result, { form: 'Schedule 9', line: '34000' })).toBe(112500);
  expect(checklist.some(item => item.message.includes('may waste the credit'))).toBe(true);
});

test('an all-zero OAS slip leaves worksheets unchanged with or without EI repayment', () => {
  const t4aOas = oas({ box18: '0.00', box20: '0.00', box21: '0.00', box22: '0.00' });
  for (const t4eSlips of [[], [ei]]) {
    const details = { otherInterest: interest('93454.01'), t4eSlips };
    const without = estimate(details);
    const withZeros = estimate({ ...details, t4aOas });
    const worksheets = (result: Result) => result.lines.filter(l => l.ref.form !== 'T1');
    expect(worksheets(withZeros.result)).toEqual(worksheets(without.result));
    expect(withZeros.outcome).toEqual(without.outcome);
  }
});
