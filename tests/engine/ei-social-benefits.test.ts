// Independent examples from T4E, T5007, 5000-R, 5000-D1, SK428 and T691 (25).
import { expectMinimumTax } from './minimum-tax-assertions';
import { describe, expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { T4E_STOPPING_BOXES_QUESTION, T5007_BOX11_QUESTION } from '../../engine/input/sections/eiSocialBenefits';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type Basis, type Result } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const run = (changes: Fields) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, ...changes,
}, files);
function estimate(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const ei = (fields: Fields = {}) => ({ box7: '30%', hasStoppingBoxes: false, ...fields });
const benefits = (fields: Fields = {}) => ({ box11NeedsReview: false, ...fields });
const interest = (noSlip: string) => ({ creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip });
const t4 = (box22: string) => ({
  box10: 'SK', box14: '100.00', box16: null, box16A: null, box18: null, box20: null, box22, box24: '0.00', box26: '0.00',
  box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false,
});
const t1 = (line: string) => ({ form: 'T1' as const, line });
const chart = (line: string) => ({ form: 'T4E' as const, part: 'Repayment chart', line });
const input = (name: string): Basis => ({ kind: 'input', name });
const rate = (id: string): Basis => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
const source = (line: string): Basis => ({ kind: 'line', ref: t1(line) });
const row = (line: string): Basis => ({ kind: 'line', ref: chart(line) });
function check(result: Result, ref: ReturnType<typeof t1 | typeof chart>, amount: string, label: string, working: string, ...basis: Basis[]) {
  expect(result.lines.find(r => r.ref.form === ref.form && r.ref.line === ref.line)).toEqual({
    ref, label, value: { kind: 'money', amount: dollars(amount) }, working, basis,
  });
}
const chartRows = (result: Result) => result.lines.filter(r => r.ref.form === 'T4E');
const repayment = 'Social benefits repayment';
const withholding = 'Total income tax deducted (amounts from all Canadian slips)';

describe('T4E chart and T1 Steps 2 to 6', () => {
  // T4E 3,000 + 12,000 and interest 80,000 = 95,000. T5007 3,500 + 1,500 brings
  // 23400 to 100,000. Only the second slip has 30%. 30% x min(4,000, 17,875) = 1,200.
  const combined = {
    t4eSlips: [
      ei({ box7: '0%', box14: '3000.00', box15: '2000.00', box22: '500.00', box37: '1000.00' }),
      ei({ box14: '12000.00', box15: '4000.00', box17: '1000.00', box20: '700.00', box33: '2000.00',
        box37: '5000.00', box22: '2000.00', box23: '500.00' }),
    ],
    t5007Slips: [benefits({ box10: '2500.00', box11: '750.00' }), benefits({ box10: '1000.00', box11: '750.00' })],
    otherInterest: interest('80000.00'), taxInstalments: '12000.00',
  };

  test('every printed label, amount, working and source, including the nested boxes', () => {
    const { result } = estimate(combined);
    check(result, t1('11905'), '6000.00', 'EI maternity and parental benefits, and provincial parental insurance plan (PPIP) benefits',
      'Sum of slips: $1,000.00 + $5,000.00', input('t4eSlips[0].box37'), input('t4eSlips[1].box37'));
    check(result, t1('11900'), '15000.00', 'Employment insurance (EI) and other benefits (box 14 of the T4E slip)',
      'Sum of slips: $3,000.00 + $12,000.00', input('t4eSlips[0].box14'), input('t4eSlips[1].box14'));
    check(result, t1('14400'), '3500.00', "Workers' compensation benefits (box 10 of the T5007 slip)",
      'Sum of slips: $2,500.00 + $1,000.00', input('t5007Slips[0].box10'), input('t5007Slips[1].box10'));
    check(result, t1('14500'), '1500.00', 'Social assistance payments',
      'Sum of slips: $750.00 + $750.00', input('t5007Slips[0].box11'), input('t5007Slips[1].box11'));
    check(result, t1('14700'), '5000.00', 'Add lines 29 to 31 (see line 25000 in Step 4).',
      '$3,500.00 + $1,500.00. Any other line in this total is blank', source('14400'), source('14500'));
    expect(chartRows(result).map(r => r.ref.line)).toEqual(['0', '1', '2', '3', '4']);
    check(result, chart('0'), '4000.00', 'Enter the amount from box 15 minus any amount from box 30 (if negative, enter "0").',
      'Box 15, with box 30 blank', input('t4eSlips[1].box15'), input('t4eSlips[1].hasStoppingBoxes'));
    check(result, chart('1'), '100000.00', 'Total of amounts on lines 21300 and 23400 plus the amount of RDSP included on line 23200 of your return, minus the amounts on lines 11700 and 12500',
      'T1 line 23400. Lines 21300, 23200 (RDSP), 11700 and 12500 are blank', source('23400'),
      input('questions.universalChildCareBenefit'), input('questions.otherDeductions'), input('questions.rdspIncome'));
    check(result, chart('2'), '17875.00', 'Line 1 minus $82,125 (if negative, enter "0")',
      '$100,000.00 minus $82,125.00', row('1'), rate('eiRepaymentThreshold'));
    check(result, chart('3'), '4000.00', 'Enter the amount from line 0 or 2, whichever is less.',
      'Lesser of $4,000.00 and $17,875.00', row('0'), row('2'));
    check(result, chart('4'), '1200.00', 'Multiply the amount on line 3 by 30%.',
      '$4,000.00 times 30%', row('3'), input('t4eSlips[1].box7'), rate('eiRepaymentRate'));
    check(result, t1('23500'), '1200.00', repayment, 'T4E repayment chart, line 4', row('4'));
    check(result, t1('25000'), '5000.00',
      'Other payments deduction (enter the amount from line 14700 if you did not enter an amount on line 14600; otherwise, use Federal Worksheet)',
      'Line 14700. Line 14600 is blank', source('14700'));
    check(result, t1('25700'), '5000.00', 'Add lines 58 to 67.', 'Line 25000. Any other line in this total is blank', source('25000'));
    check(result, t1('42200'), '1200.00', 'Social benefits repayment (amount from line 23500)', 'Line 23500', source('23500'));
    check(result, t1('43700'), '3000.00', withholding, 'Sum of slips: $500.00 + $2,000.00 + $500.00',
      input('t4eSlips[0].box22'), input('t4eSlips[1].box22'), input('t4eSlips[1].box23'));
    expect(result.lines.filter(({ ref }) => ref.form === 'T1' && ['23400', '23500', '23600'].includes(ref.line))
      .map(({ ref }) => ref.line)).toEqual(['23400', '23500', '23600']);
  });

  test('5000-D1 p2 would give the same answer, even above the OAS threshold', () => {
    // D1 rows 1–5 zero. Row 6 = 100,000, row 7 = 1,200. Rows 8, 9, 12 and 13 blank.
    // Rows 11 and 15 = 98,800. Row 17 = 98,800 - 93,454 = 5,346. Row 18 = 15% x 5,346.
    // Row 19 = lesser of 0 and 801.90. Row 20 = row 7. Row 21 = 0 + 1,200.
    const { result } = estimate(combined);
    const d1row7 = moneyAt(result, chart('4'));
    const adjusted = moneyAt(result, t1('23400')) - d1row7;
    const excess = Math.max(0, adjusted - 9_345_400);
    const d1row18 = Number((BigInt(excess) * 15n + 50n) / 100n);
    expect(d1row18).toBe(80_190);
    const d1row21 = Math.min(0, d1row18) + d1row7;
    expect(d1row21).toBe(120_000);
    for (const line of ['23500', '42200']) expect(moneyAt(result, t1(line))).toBe(d1row21);
    // D1 p3 applies only with 14600. Neither worksheet is printed in this case.
    expect(result.lines.filter(r => r.ref.form === '5000-D1' && /23500|25000/.test(r.ref.part ?? ''))).toEqual([]);
  });

  // Net 100,000 - 1,200 = 98,800. Taxable 98,800 - 5,000 = 93,800.
  // Federal 8,319.38 + (93,800 - 57,375) x 20.5% - 16,129 x 14.5% = 13,447.80.
  // SK 5,613.62 + (93,800 - 53,463) x 12.5% - 19,491 x 10.5% = 8,609.19.
  // Payable = both taxes + 1,200 = 23,256.99. Less 3,000 withheld and instalments.
  test.each([['12000.00', 'balanceOwing', '8256.99'], ['22000.00', 'refund', '1743.01']])(
    'instalments %s give a %s after both taxes and the repayment', (taxInstalments, kind, amount) => {
      const { result, outcome } = estimate({ ...combined, taxInstalments });
      for (const [line, value] of Object.entries({ 15000: '100000.00', 23400: '100000.00', 23600: '98800.00',
        26000: '93800.00', 42000: '13447.80', 42800: '8609.19', 43500: '23256.99' })) {
        expect(moneyAt(result, t1(line))).toBe(dollars(value));
      }
      expect(outcome).toEqual({ kind, amount: dollars(amount) });
      const draft = createDraft(2025);
      draft.lines.push(...result.lines);
      expect(checkMinimumTax(draft, files.federal, false).part1[1]).toBe(9_380_000);
    });

  test('a T4 and T4E use one withholding total', () => {
    // Income below both basic amounts. All 10 + 15 + 8 is refunded.
    const { result, outcome } = estimate({ t4Slips: [t4('10.00')], t4eSlips: [ei({ box14: '100.00', box22: '15.00', box23: '8.00' })] });
    check(result, t1('43700'), '33.00', withholding, 'Sum of slips: $10.00 + $15.00 + $8.00',
      input('t4Slips[0].box22'), input('t4eSlips[0].box22'), input('t4eSlips[0].box23'));
    expect(outcome).toEqual({ kind: 'refund', amount: 3300 });
  });

  test('T691 keeps a negative result after the T5007 deduction', () => {
    // 100 in box 11 less 150 of dues gives -50 on 23400. Both 23600 and 26000
    // floor at zero, but T691 row 1 uses -50 - 100 = -150 before the dues add-back.
    const { result } = estimate({ t5007Slips: [benefits({ box11: '100.00' })], otherDues: { amount: '150.00', meetsConditions: true } });
    expect(moneyAt(result, t1('23400'))).toBe(-5000);
    expect(moneyAt(result, t1('23600'))).toBe(0);
    expect(moneyAt(result, t1('26000'))).toBe(0);
    const draft = createDraft(2025);
    draft.lines.push(...result.lines);
    expect(checkMinimumTax(draft, files.federal, false).part1[1]).toBe(-15000);
  });

  test('T691 includes minimum tax on EI income', () => {
    // 597,000 + 10,000 + 3,000 - 500,000 dues = 110,000. Deduct 3,000 EI and 3,000 T5007.
    // T691 row 1 = 104,000. Row 82 adds 50% of dues = 354,000. Row 103 = 20.5% x
    // (354,000 - 177,882) - half of 2,338.71 = 34,934.83. Regular tax =
    // 8,319.38 + 20.5% x (104,000 - 57,375) - 2,338.71 = 15,538.80. Part 5 line 11 > 0.
    expectMinimumTax(run({
      otherInterest: interest('597000.00'), otherDues: { amount: '500000.00', meetsConditions: true },
      t4eSlips: [ei({ box14: '10000.00', box15: '10000.00', box22: '500.00' })],
      t5007Slips: [benefits({ box10: '1000.00', box11: '2000.00' })],
    }), 3493483 - 1553880);
  });
});

describe('T4E and T5007 questions and reasons', () => {
  test('the stopping question follows both sides of the T4E, including unlisted codes', () => {
    // T4E p2: 18 changes 11900, 21 needs 25600, 24 is non-resident tax, 26 and 27
    // make up 30 (23200 and chart row 0), 36 is PPIP. Code 35 has no printed note.
    expect(T4E_STOPPING_BOXES_QUESTION.split('\n')).toEqual([
      'Does this T4E show an amount in any of these boxes, or any other box or code that is not asked for here?',
      '- Box 18 (tax-exempt benefits) or 21 (non-taxable tuition assistance).',
      '- Box 24 (non-resident tax deducted).',
      '- Box 26 (overpayment recovered or repaid), 27 (tax deduction reversed) or 30 (total repayment).',
      '- Box 36 (provincial parental insurance benefits).',
      'Ignore box 12. Never enter your SIN. Answer yes if you are unsure.',
    ]);
    expect(run({ t4eSlips: [ei({ box7: null }), ei({ hasStoppingBoxes: true, box14: '6543.21' })] })).toEqual({
      status: 'unsupported', reasons: [{ code: 'T4E_STOPPING_BOXES', field: 't4eSlips[1].hasStoppingBoxes', cra: 'T4E, page 2',
        message: 'This T4E has a box or code that BrightTax cannot handle yet. Check the slip before calculating your return.' }],
    });
  });

  test('T5007 p2 looks at the date of payment and includes supplements', () => {
    expect(T5007_BOX11_QUESTION.split('\n')).toEqual([
      'Does either statement apply to box 11 on this T5007?',
      '- You lived with a spouse or common-law partner when you received any of these payments, even if you were single at year-end.',
      '- Any of the money was paid for someone else.',
      'Include provincial or territorial supplements. Answer yes if you are unsure.',
    ]);
    expect(run({ t5007Slips: [benefits({ box11: '6543.21', box11NeedsReview: true })] })).toEqual({
      status: 'unsupported', reasons: [{ code: 'T5007_BOX11_REVIEW', field: 't5007Slips[0].box11NeedsReview',
        cra: 'T5007 box 11, T1 lines 14500 and 25000',
        message: 'BrightTax cannot determine who should report these payments. Check box 11 with the CRA.' }],
    });
  });

  test('the slip entries do not open other benefits or repayments', () => {
    expect(QUESTIONS.benefitsOutsideSlips.ask.split('\n')).toEqual([
      'Did you receive any of these benefits in 2025 that you have not entered, or repay any of them without already entering the repayment? Answer yes if you are unsure. Leave out repayments of salary or wages you already entered under T4 code 77, including repayments related to workers’ compensation. Still enter the full workers’ compensation amount from T5007 box 10.',
      '- Employment insurance or other T4E benefits, including maternity and parental benefits.',
      '- Provincial parental insurance benefits.',
      "- Workers' compensation benefits.",
      '- Social assistance payments or provincial or territorial supplements.',
    ]);
    for (const key of ['benefitsOutsideSlips', 'oldAgeSecurity', 'universalChildCareBenefit', 'rdspIncome', 'otherDeductions', 'indianActExemptIncome']) {
      expect(run({ t4eSlips: [ei({ box14: '1.00' })], questions: { ...questions, [key]: true } })).toEqual({
        status: 'unsupported', reasons: [expect.objectContaining({ field: `questions.${key}` })],
      });
    }
  });
});

describe('several 30% T4Es at line 23400', () => {
  const first = ei({ box14: '100.00', box15: '100.00', box22: '10.00' });
  const second = ei({ box14: '200.00', box15: '200.00', box22: '15.00' });
  const refused = {
    status: 'unsupported', reasons: [{ field: 't4eSlips', code: 'T4E_MULTIPLE_REPAYMENTS', cra: 'T4E repayment chart, lines 0 to 4',
      message: 'More than one T4E shows the repayment rate. BrightTax cannot combine those charts using one income threshold yet.' }],
  };

  // T1 p4 and 5000-D1 p2. $300 EI plus interest and any OAS. Neither chart
  // applies through $82,125. One cent more requires the per-slip chart even
  // though 30% of one cent would round to zero. OAS starts above $93,454.
  test.each([
    [false, '81824.99', '82124.99'], [false, '81825.00', '82125.00'], [false, '81825.01', '82125.01'],
    [true, '80824.99', '82124.99'], [true, '80825.00', '82125.00'], [true, '80825.01', '82125.01'],
  ] as const)('OAS %s, interest %s, line 23400 %s', (oas, interestAmount, income) => {
    const pension = oas ? { birthYear: 1958, t4aOas: { box18: '1000.00', box20: null, box21: null, box22: null } } : {};
    for (const t4eSlips of [[first, second], [second, first]]) {
      const entries = { ...pension, otherInterest: interest(interestAmount), t4eSlips };
      if (income === '82125.01') {
        expect(run(entries)).toEqual(refused);
        continue;
      }
      const { result } = estimate(entries);
      expect(moneyAt(result, t1('23400'))).toBe(dollars(income));
      expect(chartRows(result)).toEqual([]);
      expect(result.lines.some(r => r.ref.line === '42200' || r.ref.part === 'Line 23500 worksheet')).toBe(false);
      if (oas) check(result, t1('23500'), '0.00', repayment,
        'Line 23400 does not exceed any applicable repayment threshold, so zero',
        source('23400'), source('11300'), input('t4aOas.box21'), rate('oasBase'), source('11900'), rate('eiRepaymentThreshold'));
      else check(result, t1('23500'), '0.00', repayment, 'Line 23400 is at or below $82,125.00, so zero',
        source('23400'), rate('eiRepaymentThreshold'));
    }
  });

  test('blank box 15 or withholding alone still counts above the threshold', () => {
    const taxOnly = ei({ box22: '1.00' });
    for (const t4eSlips of [[first, ei({ box14: '200.00' })], [taxOnly, taxOnly]]) {
      expect(run({ otherInterest: interest('90000.00'), t4eSlips })).toEqual(refused);
    }
  });

  test('both slips contribute to income and the refund', () => {
    // T1 11900 = 100 + 200, below both basic amounts. Step 6 refunds all $10 + $15.
    const { result, outcome } = estimate({ t4eSlips: [first, second] });
    expect(moneyAt(result, t1('11900'))).toBe(dollars('300.00'));
    expect(moneyAt(result, t1('43700'))).toBe(dollars('25.00'));
    expect(outcome).toEqual({ kind: 'refund', amount: dollars('25.00') });
  });

  test('an empty second slip cannot trigger a second chart with OAS', () => {
    // $81,125 + $1,000 OAS + $100 EI = $82,225. T4E row 4 = 30% of $100.
    // D1 row 19 is zero, so row 21 carries only the $30 EI repayment.
    const entries = { birthYear: 1958, t4aOas: { box18: '1000.00', box20: null, box21: null, box22: null },
      otherInterest: interest('81125.00') };
    const single = estimate({ ...entries, t4eSlips: [first] });
    expect(moneyAt(single.result, t1('23500'))).toBe(dollars('30.00'));
    for (const empty of [ei(), ei({ box14: '0.00', box15: '0.00' })]) {
      expect(run({ ...entries, t4eSlips: [first, empty] })).toEqual(single);
    }
  });

  test('deductions take income below the EI threshold but minimum tax still applies', () => {
    // 579,700 + 300 - 500,000 dues = 80,000 on 23400 and 26000. T691 Part 1
    // adds back half the dues. 20.5% of (330,000 - 177,882) exceeds even
    // regular tax before credits (8,319.38 + 20.5% of 22,625), so Part 5 line 11 > 0.
    // Subtract 1,169.36 and 2,338.71 respectively.
    expectMinimumTax(run({ t4eSlips: [first, second], otherInterest: interest('579700.00'),
      otherDues: { amount: '500000.00', meetsConditions: true } }), 3001483 - 1061880);
  });
});

describe('cent boundaries, blank boxes and zero entries', () => {
  // $82,000 interest + $125 EI, adjusted by cents. The chart starts strictly above
  // $82,125. Line 3 is capped at box 15 ($1). Line 4 rounds half a cent up.
  test.each([
    ['124.99', null, '0.00'], ['125.00', null, '0.00'],
    ['125.01', '0.01', '0.00'], ['125.02', '0.02', '0.01'], ['125.05', '0.05', '0.02'],
    ['125.99', '0.99', '0.30'], ['126.00', '1.00', '0.30'], ['126.01', '1.00', '0.30'],
  ] as const)('box 14 of %s and box 15 of $1', (box14, base, expected) => {
    const { result } = estimate({ otherInterest: interest('82000.00'), t4eSlips: [ei({ box14, box15: '1.00' })] });
    if (base === null) {
      expect(chartRows(result)).toEqual([]);
      check(result, t1('23500'), '0.00', repayment, 'Line 23400 is at or below $82,125.00, so zero',
        source('23400'), rate('eiRepaymentThreshold'));
    } else {
      expect(moneyAt(result, chart('3'))).toBe(dollars(base));
      expect(moneyAt(result, chart('4'))).toBe(dollars(expected));
      expect(moneyAt(result, t1('23500'))).toBe(dollars(expected));
    }
    if (expected === '0.00') expect(result.lines.some(r => r.ref.line === '42200')).toBe(false);
    else expect(moneyAt(result, t1('42200'))).toBe(dollars(expected));
  });

  test('the threshold uses income after deductions and before the other payments deduction', () => {
    // 82,000 + 200 EI + 100 workers' comp - 175 dues = 82,125. One cent less dues
    // opens the chart. It would stay closed if 25000 were taken off first.
    const withDues = (amount: string) => estimate({
      otherInterest: interest('82000.00'), t4eSlips: [ei({ box14: '200.00', box15: '200.00' })],
      t5007Slips: [benefits({ box10: '100.00' })], otherDues: { amount, meetsConditions: true },
    }).result;
    expect(chartRows(withDues('175.00'))).toEqual([]);
    expect(moneyAt(withDues('174.99'), chart('1'))).toBe(8_212_501);
  });

  test('a blank rate or 0% keeps the chart blank even above the threshold', () => {
    const { result } = estimate({
      t4eSlips: [ei({ box7: null, box14: '1000.00', box15: '800.00' }), ei({ box7: '0%', box14: '200.00', box15: '200.00' })],
      otherInterest: interest('90000.00'),
    });
    expect(chartRows(result)).toEqual([]);
    check(result, t1('23500'), '0.00', repayment, 'No T4E with amounts shows 30% in box 7, so zero',
      input('t4eSlips[0].box7'), input('t4eSlips[1].box7'), rate('eiRepaymentRate'));
  });

  test.each([null, '0.00', undefined])('box 15 of %s gives zero, never box 14', box15 => {
    const { result } = estimate({ t4eSlips: [ei({ box14: '1000.00', box15 })], otherInterest: interest('90000.00') });
    for (const line of ['0', '3', '4']) expect(moneyAt(result, chart(line))).toBe(0);
    expect(moneyAt(result, t1('23500'))).toBe(0);
  });

  test('no slips, omitted amounts and null amounts leave the benefit rows blank', () => {
    for (const fields of [{}, { t4eSlips: [ei({ box7: null })], t5007Slips: [benefits()] }, {
      t4eSlips: [ei({ box7: null, box14: null, box15: null, box17: null, box20: null, box22: null, box23: null, box33: null, box37: null })],
      t5007Slips: [benefits({ box10: null, box11: null })],
    }]) {
      const { result, outcome } = estimate(fields);
      expect(outcome).toEqual({ kind: 'zero' });
      check(result, t1('23500'), '0.00', repayment, 'No EI benefits, OAS pension or federal supplements, so zero',
        input('questions.oldAgeSecurity'), input('t4eSlips'));
      expect(result.lines.filter(r => r.ref.form === 'T4E' || (r.ref.form === 'T1' &&
        ['11900', '11905', '14400', '14500', '14700', '25000', '25700', '42200', '43700'].includes(r.ref.line)))).toEqual([]);
    }
  });

  test.each(['0%', '30%'])('a T4E at %s without amounts has no effect', box7 => {
    // T4E pp. 1–2. No benefits, withholding or regular EI means no entries
    // on 11900, 11905 or 43700 and no repayment chart of its own (#103).
    const real = ei({ box14: '200.00', box15: '150.00', box22: '12.00' });
    const high = { otherInterest: interest('83000.00') };
    for (const blank of [ei({ box7 }), ei({ box7, box14: null, box15: null, box22: null }),
      ei({ box7, box14: '0.00', box15: '0.00', box17: '0.00', box20: '0.00',
        box22: '0.00', box23: '0.00', box33: '0.00', box37: '0.00' })]) {
      for (const slips of [[], [real], [{ ...real, box7: '0%' }]]) {
        expect(estimate({ ...high, t4eSlips: [...slips, blank] })).toEqual(estimate({ ...high, t4eSlips: slips }));
      }
      // $83,200 - $82,125 = $1,075. Only slip 2 contributes, so chart
      // row 4 = 30% × min($150, $1,075) = $45. Box 22 supplies $12.
      const { result } = estimate({ ...high, t4eSlips: [blank, real] });
      for (const line of ['23500', '42200']) expect(moneyAt(result, t1(line))).toBe(dollars('45.00'));
      expect(moneyAt(result, t1('43700'))).toBe(dollars('12.00'));
      expect(chartRows(result)[0]?.basis).toContainEqual(input('t4eSlips[1].box15'));
      expect(result.lines.find(line => line.ref.line === '43700')?.basis).toEqual([input('t4eSlips[1].box22')]);
    }
  });

  test('the mixed check refund survives an empty second 30% T4E', () => {
    // T1 23400 = $10,000 pay + $0.03 tips + $2 EI + $1 T5007 = $10,003.03.
    // Below $82,125, T4E p. 1 gives no chart. T1 23500 is zero and 42200 blank.
    // Both basic personal amounts cover taxable income. S6 caps CWB at $1,633.
    // D1 p. 9 caps 25% of ($8,400.10 - $300.09) at $1,504. T1 p. 8
    // refunds $1,633 + $1,504 less $140.13 advanced CWB = $2,996.87.
    const { result, outcome } = estimate({
      t4Slips: [{ ...t4('0.00'), box14: '10000.00' }],
      otherEmploymentIncome: { tips: '0.03', occasionalEarnings: '0.00', meetsConditions: true },
      t4eSlips: [ei({ box14: '2.00', box15: '2.00' }), ei({ box14: '0.00', box15: '0.00' })],
      t5007Slips: [benefits({ box10: '0.73', box11: '0.27' })],
      medicalExpenses: { expenses: '8400.10', wageLossPlanIncome: false, attendantOrFacilityCare: false, meetsConditions: true },
      canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, advancedBasic: '140.13',
        advancedDisability: '0.00', meetsConditions: true },
    });
    expect(moneyAt(result, t1('23400'))).toBe(dollars('10003.03'));
    expect(chartRows(result)).toEqual([]);
    expect(moneyAt(result, t1('23500'))).toBe(0);
    expect(result.lines.some(line => line.ref.line === '42200')).toBe(false);
    expect(outcome).toEqual({ kind: 'refund', amount: dollars('2996.87') });
  });

  test('an empty T4E leaves benefit and withholding rows blank alongside a zero T5007', () => {
    const { result, outcome } = estimate({
      t4eSlips: [ei({ box7: '0%', box14: '0.00', box15: '0.00', box17: '0.00', box20: '0.00', box22: '0.00', box23: '0.00', box33: '0.00', box37: '0.00' })],
      t5007Slips: [benefits({ box10: '0.00', box11: '0.00' })],
    });
    expect(outcome).toEqual({ kind: 'zero' });
    // T5007 boxes 10 and 11 still sum to zero on 14700 and transfer to 25000.
    expect(result.lines.filter(r => ['11900', '11905', '43700'].includes(r.ref.line))).toEqual([]);
    for (const line of ['14400', '14500', '14700', '23500', '25000', '25700']) {
      expect(moneyAt(result, t1(line))).toBe(0);
    }
  });

  test.each([['box10', '14400'], ['box11', '14500']] as const)('%s alone gives an equal deduction even above $93,454', (box, line) => {
    // 93,454.01 enters income and comes off in full at 25000. No income tax.
    const { result, outcome } = estimate({ t5007Slips: [benefits({ [box]: '93454.01' })] });
    check(result, t1('14700'), '93454.01', 'Add lines 29 to 31 (see line 25000 in Step 4).',
      `Line ${line}. Any other line in this total is blank`, source(line));
    for (const name of [line, '23600', '25000']) expect(moneyAt(result, t1(name))).toBe(9_345_401);
    expect(moneyAt(result, t1('26000'))).toBe(0);
    expect(outcome).toEqual({ kind: 'zero' });
  });
});

describe('invalid entries stop with a field and no copy of the entry', () => {
  const secret = 'private-value-998877';
  const invalid = (changes: Fields, field: string) => {
    const answer = run(changes);
    expect(answer).toEqual({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
    expect(JSON.stringify(answer)).not.toContain(secret);
  };
  test.each(['t4eSlips', 't5007Slips'])('%s must be an explicit dense list with no personal data', key => {
    for (const value of [undefined, null, false, {}, secret]) invalid({ [key]: value }, key);
    for (const value of [new Array(1), [null], [secret], [[]], [undefined]]) invalid({ [key]: value }, `${key}[0]`);
    const slip = key === 't4eSlips' ? ei() : benefits();
    for (const name of ['box12', 'accountNumber', 'businessNumber', 'sin', 'name', secret]) {
      invalid({ [key]: [{ ...slip, [name]: secret }] }, `${key}[0]${name === 'box12' ? '.box12' : ''}`);
    }
  });

  test('box 7 requires printed rate text or an explicit blank', () => {
    for (const box7 of [undefined, 30, 0, '30', '0', '31%', ' 30%', '30%\n', '', false, secret]) {
      invalid({ t4eSlips: [ei({ box7 })] }, 't4eSlips[0].box7');
    }
  });
  test('both questions require yes or no', () => {
    for (const value of [undefined, null, 0, 'false', secret]) {
      invalid({ t4eSlips: [ei({ hasStoppingBoxes: value })] }, 't4eSlips[0].hasStoppingBoxes');
      invalid({ t5007Slips: [benefits({ box11NeedsReview: value })] }, 't5007Slips[0].box11NeedsReview');
    }
  });
  test.each(['box14', 'box15', 'box17', 'box20', 'box22', 'box23', 'box33', 'box37', 'box10', 'box11'])(
    'rejects invalid money in %s', box => {
      for (const value of [secret, -1, false, '1', '0.0', '0.001', '-0.01', '1,000.00', '90071992547409.92']) {
        if (box === 'box10' || box === 'box11') invalid({ t5007Slips: [benefits({ [box]: value })] }, `t5007Slips[0].${box}`);
        else invalid({ t4eSlips: [ei({ [box]: value })] }, `t4eSlips[0].${box}`);
      }
    });
  test.each(['box15', 'box17', 'box33', 'box37'])('%s is part of box 14', box => {
    for (const box14 of [null, '0.00', '1.00']) {
      invalid({ t4eSlips: [ei({ box14, [box]: '1.01' })] }, `t4eSlips[0].${box}`);
    }
    // Equality and one cent under are possible. Do not reject overlapping amounts.
    for (const value of ['0.99', '1.00']) {
      expect(estimate({ t4eSlips: [ei({ box14: '1.00', [box]: value })] }).outcome).toEqual({ kind: 'zero' });
    }
  });
  test('only explicit box 14 inclusions are compared, and each is checked separately', () => {
    // T4E p2: box 20 refers to 17 or 33. Neither 20 nor tax withheld enters the box 14 check.
    const { result, outcome } = estimate({ t4eSlips: [ei({
      box14: '1.00', box17: '1.00', box20: '2.00', box33: '1.00', box22: '3.00', box23: '4.00',
    })] });
    expect(moneyAt(result, t1('15000'))).toBe(100);
    expect(outcome).toEqual({ kind: 'refund', amount: 700 });
  });

  test('no extra box is silently consumed', () => {
    for (const number of [18, 21, 24, 26, 27, 30, 35, 36, 99]) {
      invalid({ t4eSlips: [ei({ [`box${number}`]: secret })] }, `t4eSlips[0].box${number}`);
    }
    invalid({ t5007Slips: [benefits({ box13: secret })] }, 't5007Slips[0].box13');
  });

  // One cent above MAX_SAFE_INTEGER cannot be held in cents. Include other kinds
  // of income, a later HBP shortfall and Step 6 credits, not just a single box.
  const max = '90071992547409.91';
  test('large slip and combined totals are field errors', () => {
    invalid({ t4eSlips: [ei({ box14: max }), ei({ box14: '0.01' })] }, 't4eSlips[1].box14');
    invalid({ t4eSlips: [ei({ box14: max }), ei({ box7: null, box14: '0.01' })] }, 't4eSlips[1].box14');
    invalid({ t5007Slips: [benefits({ box10: max }), benefits({ box10: '0.01' })] }, 't5007Slips[1].box10');
    invalid({ t5007Slips: [benefits({ box10: max, box11: '0.01' })] }, 't5007Slips[0].box11');
    invalid({ t4eSlips: [ei({ box14: max })], t5007Slips: [benefits({ box11: '0.01' })] }, 't5007Slips[0].box11');
    invalid({ t4eSlips: [ei({ box14: max })], otherInterest: interest('0.01') }, 't4eSlips[0].box14');
    invalid({ t4eSlips: [ei({ box14: max })], t4Slips: [t4('0.00')] }, 't4eSlips[0].box14');
    invalid({ t5007Slips: [benefits({ box11: max })], rrspRepayments: {
      hbpRequired: '0.01', hbpDesignated: '0.00', llpRequired: '0.00', llpDesignated: '0.00',
    } }, 't5007Slips[0].box11');
    invalid({ t4eSlips: [ei({ box22: max, box23: '0.01' })] }, 't4eSlips[0].box23');
    invalid({ t4eSlips: [ei({ box22: max })], t4Slips: [t4('0.01')] }, 't4eSlips[0].box22');
    invalid({ t4eSlips: [ei({ box23: max })], taxInstalments: '0.01' }, 'input');
  });
  test('a total at the exact safe-cent limit still works', () => {
    // One cent below MAX plus one cent. T5007 cancels in full, so all tax withheld is refunded.
    const almost = '90071992547409.90';
    const { result, outcome } = estimate({ t4eSlips: [ei({ box22: almost, box23: '0.01' })],
      t5007Slips: [benefits({ box10: almost, box11: '0.01' })] });
    for (const line of ['14700', '25000', '43700', '48200']) expect(moneyAt(result, t1(line))).toBe(Number.MAX_SAFE_INTEGER);
    expect(outcome).toEqual({ kind: 'refund', amount: Number.MAX_SAFE_INTEGER });
  });
});
