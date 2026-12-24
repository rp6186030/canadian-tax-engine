// Political contribution credits. Every expected amount is worked by hand from 5000-D1 E (25)
// page 8 (federal) and Worksheet SK428, 5008-D E (25) page 3 (Saskatchewan).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import { QUESTIONS } from '../../engine/input/scope';
import { formatDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { lineKey, moneyAt, type FormId, type LineRef, type Result, type ResultLine } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Loose = Record<string, unknown>;

const read = (path: string): unknown => JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8'));
const rateFiles = { federal: parseRateFile(read('data/2025/federal.json')), saskatchewan: parseRateFile(read('data/2025/saskatchewan.json')) };

// An invented person with one T4.
const entries = (politicalContributions: unknown, slip: Loose = {}, changes: Loose = {}): Loose => ({
  ...NO_ENTRIES,
  taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
  t4Slips: [{
    box10: 'SK', box14: '60000.00', box16: '3361.75', box16A: null, box18: '984.00', box20: null, box22: '9000.00',
    box24: null, box26: null, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null,
    hasOtherBoxesOrCodes: false, ...slip,
  }],
  politicalContributions,
  ...changes,
});
const gave = (federal: string, saskatchewan: string): Loose => ({ federal, saskatchewan });

function estimate(contributions: unknown, slip: Loose = {}) {
  const answer = calculateReturn(entries(contributions, slip), rateFiles);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const find = (result: Result, form: FormId, line: string, part?: string): ResultLine | undefined =>
  result.lines.find(found => lineKey(found.ref) === lineKey(part === undefined ? { form, line } : { form, part, line }));
const money = (line: ResultLine | undefined): string | null =>
  line === undefined || line.value.kind !== 'money' ? null : formatDollars(line.value.amount);

const FEDERAL = ['5000-D1', 'Line 41000 worksheet'] as const;
const SASKATCHEWAN = ['5008-D', 'Line 73 worksheet'] as const;
const rowsOf = (result: Result, [form, part]: readonly [FormId, string]): Record<string, string | null> =>
  Object.fromEntries(result.lines.filter(line => line.ref.form === form && line.ref.part === part).map(line => [line.ref.line, money(line)]));
const rows = (l1: string, l2: string, l3: string, l5: string, l6: string, l7: string) => ({ 1: l1, 2: l2, 3: l3, 5: l5, 6: l6, 7: l7 });

describe('the columns and their edges', () => {
  // Row 2 and row 6 are the printed amounts of the column: 0/0, 400/300 or 750/475.
  // Row 5 is row 3 times 75%, 50% or 33.33%, to the nearest cent with half a cent up.
  test.each([
    // one cent: 0.01 x 75% = 0.0075 -> 0.01
    ['0.01', rows('$0.01', '$0.00', '$0.01', '$0.01', '$0.00', '$0.01')],
    // 100 x 75% = 75
    ['100.00', rows('$100.00', '$0.00', '$100.00', '$75.00', '$0.00', '$75.00')],
    // "$400 or less": 400 x 75% = 300
    ['400.00', rows('$400.00', '$0.00', '$400.00', '$300.00', '$0.00', '$300.00')],
    // second column: 0.01 x 50% = 0.005 -> 0.01
    ['400.01', rows('$400.01', '$400.00', '$0.01', '$0.01', '$300.00', '$300.01')],
    // "not more than $750": 350 x 50% = 175
    ['750.00', rows('$750.00', '$400.00', '$350.00', '$175.00', '$300.00', '$475.00')],
    // third column: 0.01 x 33.33% = 0.003333 -> 0.00
    ['750.01', rows('$750.01', '$750.00', '$0.01', '$0.00', '$475.00', '$475.00')],
    // 250 x 33.33% = 83.325 -> 83.33
    ['1000.00', rows('$1,000.00', '$750.00', '$250.00', '$83.33', '$475.00', '$558.33')],
    // 524.99 x 33.33% = 174.979167 -> 174.98
    ['1274.99', rows('$1,274.99', '$750.00', '$524.99', '$174.98', '$475.00', '$649.98')],
  ])('%s gives the same worksheet for both governments', (given, expected) => {
    const { result } = estimate(gave(given, given));
    expect(rowsOf(result, FEDERAL)).toEqual(expected);
    expect(rowsOf(result, SASKATCHEWAN)).toEqual(expected);
    expect(money(find(result, 'T1', '40900'))).toBe(expected[1]);
    expect(money(find(result, 'SK428', '63554'))).toBe(expected[1]);
    expect(money(find(result, 'T1', '41000'))).toBe(expected[7]);
    expect(money(find(result, 'SK428', '73'))).toBe(expected[7]);
  });

  // Federal: "$1,275 or more, enter $650". Saskatchewan: "more than $1,275, enter $650".
  // At exactly $1,275 Saskatchewan still uses the third column: 525 x 33.33% = 174.9825 -> 174.98.
  test('exactly $1,275.00 differs between the two', () => {
    const { result } = estimate(gave('1275.00', '1275.00'));
    expect(rowsOf(result, FEDERAL)).toEqual({});
    expect(money(find(result, 'T1', '41000'))).toBe('$650.00');
    expect(rowsOf(result, SASKATCHEWAN)).toEqual(rows('$1,275.00', '$750.00', '$525.00', '$174.98', '$475.00', '$649.98'));
    expect(money(find(result, 'SK428', '73'))).toBe('$649.98');
  });

  test.each(['1275.01', '50000.00'])('%s gives the maximum for both, with no worksheet rows', given => {
    const { result } = estimate(gave(given, given));
    expect(rowsOf(result, FEDERAL)).toEqual({});
    expect(rowsOf(result, SASKATCHEWAN)).toEqual({});
    expect(money(find(result, 'T1', '41000'))).toBe('$650.00');
    expect(money(find(result, 'SK428', '73'))).toBe('$650.00');
  });
});

describe('blank and zero', () => {
  const CHANGED: readonly (readonly [FormId, string])[] = [['T1', '40900'], ['T1', '41000'], ['T1', '41600'], ['SK428', '63554'], ['SK428', '73']];

  test.each([['none', null], ['zero', gave('0.00', '0.00')]])('%s leaves every political line blank', (_name, given) => {
    const { result } = estimate(given);
    for (const [form, line] of CHANGED) expect(find(result, form, line), line).toBeUndefined();
    expect(rowsOf(result, FEDERAL)).toEqual({});
    expect(rowsOf(result, SASKATCHEWAN)).toEqual({});
    expect(find(result, 'T1', '41700')!.working).toContain('Line 138 is blank');
    expect(find(result, 'SK428', '74')!.working).toContain('Line 73 is blank');
  });

  test('federal only', () => {
    const { result } = estimate(gave('200.00', '0.00'));
    expect(money(find(result, 'T1', '41000'))).toBe('$150.00'); // 200 x 75%
    expect(find(result, 'SK428', '63554')).toBeUndefined();
    expect(find(result, 'SK428', '73')).toBeUndefined();
    expect(rowsOf(result, SASKATCHEWAN)).toEqual({});
  });

  test('Saskatchewan only', () => {
    const { result } = estimate(gave('0.00', '200.00'));
    expect(money(find(result, 'SK428', '73'))).toBe('$150.00');
    expect(find(result, 'T1', '40900')).toBeUndefined();
    expect(find(result, 'T1', '41000')).toBeUndefined();
    expect(find(result, 'T1', '41600')).toBeUndefined();
    expect(rowsOf(result, FEDERAL)).toEqual({});
  });
});

// 5008-PC: receipts are issued only for contributions of at least $25. The amount is still worked out.
describe('a Saskatchewan total under $25', () => {
  const warned = (answer: ReturnType<typeof estimate>) => answer.checklist.filter(item => item.code === 'SK_POLITICAL_UNDER_25');

  // 0.01 x 75% = 0.0075 -> 0.01. 24.99 x 75% = 18.7425 -> 18.74. 25 x 75% = 18.75.
  test.each([
    ['0.00', null, false],
    ['0.01', '$0.01', true],
    ['24.99', '$18.74', true],
    ['25.00', '$18.75', false],
  ] as const)('%s', (given, credit, warns) => {
    const answer = estimate(gave('0.00', given));
    expect(money(find(answer.result, 'SK428', '73'))).toBe(credit);
    expect(warned(answer)).toEqual(warns
      ? [{ code: 'SK_POLITICAL_UNDER_25', field: 'politicalContributions.saskatchewan', cra: null, message: expect.stringContaining('at least $25') }]
      : []);
  });

  test('a small federal total has no such warning', () => {
    expect(warned(estimate(gave('10.00', '0.00')))).toEqual([]);
  });
});

describe('the effect on the return', () => {
  const at = (result: Result, form: FormId, line: string): number => moneyAt(result, { form, line } as LineRef);

  // $60,000 of pay: CPP base 2,796.75 and enhanced 565.00, EI 984.00, taxable income 59,435.00.
  // Federal: tax 8,319.38 + 2,060 x 20.5% = 8,741.68. Credits (16,129 + 2,796.75 + 984 + 1,471) x 14.5% = 3,100.21.
  // Line 40600 = 5,641.47. Political 500: 100 x 50% + 300 = 350, so line 41700 = 5,291.47.
  // Saskatchewan: tax 5,613.62 + 5,972 x 12.5% = 6,360.12. Credits (19,491 + 2,796.75 + 984) x 10.5% = 2,443.53.
  // Line 71 = 3,916.59. Political 1,000: 558.33, so line 74 = 3,358.26.
  // Payable 5,291.47 + 3,358.26 = 8,649.73, less 9,000.00 deducted = a refund of 350.27.
  test('both credits reach the refund', () => {
    const answer = estimate(gave('500.00', '1000.00'));
    const { result } = answer;
    expect(money(find(result, 'T1', '41600'))).toBe('$350.00');
    expect(at(result, 'T1', '40600')).toBe(564147);
    expect(at(result, 'T1', '41700')).toBe(529147);
    expect(at(result, 'T1', '42000')).toBe(529147);
    expect(at(result, 'SK428', '71')).toBe(391659);
    expect(at(result, 'SK428', '74')).toBe(335826);
    expect(at(result, 'T1', '43500')).toBe(864973);
    expect(at(result, 'T1', '167')).toBe(-35027);
    expect(answer.outcome).toEqual({ kind: 'refund', amount: 35027 });
  });

  // $20,000 of pay: federal tax 2,876.08 (19,835 x 14.5%) less credits 2,717.99 leaves 158.09.
  // Saskatchewan 19,835 x 10.5% = 2,082.68 less (19,491 + 816.75 + 328) x 10.5% = 2,166.75 leaves 0.
  // Neither credit is refunded: the refund is only the tax deducted.
  test('the credits are not refundable', () => {
    const answer = estimate(gave('5000.00', '5000.00'), { box14: '20000.00', box16: '981.75', box18: '328.00', box22: '500.00' });
    const { result } = answer;
    expect(at(result, 'T1', '40600')).toBe(15809);
    expect(money(find(result, 'T1', '41000'))).toBe('$650.00');
    expect(money(find(result, 'SK428', '73'))).toBe('$650.00');
    expect(at(result, 'T1', '41700')).toBe(0);
    expect(at(result, 'T1', '42000')).toBe(0);
    expect(at(result, 'SK428', '74')).toBe(0);
    expect(at(result, 'T1', '42800')).toBe(0);
    expect(answer.outcome).toEqual({ kind: 'refund', amount: 50000 });
  });
});

describe('labels, workings and sources', () => {
  const basis = (line: ResultLine | undefined): string => line!.basis.map(source => {
    if (source.kind === 'rate') return `${source.jurisdiction}:${source.id}`;
    if (source.kind === 'input') return source.name;
    return source.ref.line;
  }).join(', ');

  test('the return lines', () => {
    const { result } = estimate(gave('500.00', '500.00'));
    const line = (form: FormId, name: string) => find(result, form, name)!;
    expect(line('T1', '40900').label).toBe('Total federal political contributions (attach receipts)');
    expect(line('T1', '41000').label).toBe('Federal political contribution tax credit (use Federal Worksheet)');
    expect(line('SK428', '63554').label).toBe('Saskatchewan political contributions made in 2025');
    expect(line('SK428', '73').label).toBe('Saskatchewan political contribution tax credit (use Worksheet SK428)');
    expect(basis(line('T1', '40900'))).toBe('politicalContributions.federal');
    expect(basis(line('SK428', '63554'))).toBe('politicalContributions.saskatchewan');
    expect(basis(line('T1', '41000'))).toBe('7');
    expect(line('T1', '41000').working).toBe('Line 41000 worksheet line 7');
    expect(line('SK428', '73').working).toBe('Line 73 worksheet line 7');
  });

  test('the worksheet rows', () => {
    const { result } = estimate(gave('500.00', '500.00'));
    const row = (name: string) => find(result, '5000-D1', name, 'Line 41000 worksheet')!;
    const sk = (name: string) => find(result, '5008-D', name, 'Line 73 worksheet')!;
    expect(['1', '2', '3', '5', '6', '7'].map(name => row(name).label)).toEqual([
      'Total federal political contributions from line 40900 of your return', 'Line 2',
      'Line 1 minus line 2 (if negative, enter "0")', 'Line 3 multiplied by the percentage from line 4',
      'Line 6', 'Line 5 plus line 6',
    ]);
    expect(sk('1').label).toBe('Enter your total political contributions from line 63554 of your Form SK428.');
    expect(sk('3').label).toBe('Line 1 minus line 2 (cannot be negative)');
    expect([sk('2').label, sk('6').label]).toEqual(['Line 2', 'Line 6']);
    expect(row('5').working).toBe('$100.00 times 50%');
    expect(sk('5').working).toBe('$100.00 times 50%');
    expect(basis(row('1'))).toBe('40900');
    expect(basis(row('5'))).toBe('3, federal:politicalCreditColumns');
    expect(basis(sk('5'))).toBe('3, saskatchewan:politicalCreditColumns');
    expect(basis(sk('1'))).toBe('63554');
  });

  // 500 is in the second column: 500 - 400 = 100, x 50% = 50, plus 300 = 350.
  test.each([
    ['federal', '5000-D1', 'Line 41000 worksheet', '40900'],
    ['saskatchewan', '5008-D', 'Line 73 worksheet', '63554'],
  ] as const)('%s rows 2, 3, 6 and 7 show where they came from', (jurisdiction, form, part, total) => {
    const { result } = estimate(gave('500.00', '500.00'));
    const row = (name: string) => find(result, form, name, part)!;
    const column = `Line ${total} is more than $400.00 but not more than $750.00`;
    expect(['2', '3', '6', '7'].map(name => [basis(row(name)), row(name).working])).toEqual([
      [`1, ${jurisdiction}:politicalCreditColumns`, `Amount subtracted from line 1, printed in the column: ${column}`],
      ['1, 2', '$500.00 minus $400.00'],
      [`${jurisdiction}:politicalCreditColumns`, `Amount added to line 5, printed in the column: ${column}`],
      ['5, 6', '$50.00 plus $300.00'],
    ]);
  });

  test('the maximum says which rule applied', () => {
    const { result } = estimate(gave('1275.00', '1275.01'));
    expect(find(result, 'T1', '41000')!.working).toBe('Line 40900 is $1,275.00 or more, so enter $650.00');
    expect(find(result, 'SK428', '73')!.working).toBe('Line 63554 is more than $1,275.00, so enter $650.00');
    expect(basis(find(result, 'T1', '41000'))).toBe('40900, federal:politicalCreditMaximumAt, federal:politicalCreditMaximum');
    expect(basis(find(result, 'SK428', '73'))).toBe('63554, saskatchewan:politicalCreditMaximumAt, saskatchewan:politicalCreditMaximum');
  });
});

describe('wrong entries and returns with no numbers', () => {
  const problems = (raw: unknown): string[] => {
    const answer = calculateReturn(raw, rateFiles);
    if (answer.status !== 'invalid') throw new Error(`expected invalid, got ${answer.status}`);
    return answer.problems.map(problem => problem.field);
  };

  test('a missing entry is not the same as none', () => {
    const raw = entries(null);
    delete raw['politicalContributions'];
    expect(problems(raw)).toEqual(['politicalContributions']);
  });

  test.each([
    ['not a group', 'none', ['politicalContributions']],
    ['a list', [], ['politicalContributions']],
    ['negative', gave('-1.00', '0.00'), ['politicalContributions.federal']],
    ['a number', { federal: '0.00', saskatchewan: 100 }, ['politicalContributions.saskatchewan']],
    ['one decimal', gave('0.00', '1.5'), ['politicalContributions.saskatchewan']],
    ['a comma', gave('1,000.00', '0.00'), ['politicalContributions.federal']],
    ['blank', { federal: null, saskatchewan: '0.00' }, ['politicalContributions.federal']],
    ['one left out', { federal: '0.00' }, ['politicalContributions.saskatchewan']],
    ['an unknown field', { ...gave('0.00', '0.00'), party: 'x' }, ['politicalContributions']],
  ])('%s', (_name, given, fields) => expect(problems(entries(given))).toEqual(fields));

  // Made-up personal text, in a field name and in a value. It must never come back.
  const marker = 'Zzyzx Invented Person 000 000 000';
  test.each([
    ['an unknown field', { ...gave('0.00', '0.00'), [marker]: marker }, 'politicalContributions'],
    ['a badly formed value', gave(marker, '0.00'), 'politicalContributions.federal'],
  ])('%s with personal text is not repeated back', (_name, given, field) => {
    const answer = calculateReturn(entries(given), rateFiles);
    expect(problems(entries(given))).toEqual([field]);
    expect(JSON.stringify(answer)).not.toContain('Zzyzx');
  });

  test('a married person is still blocked, because a spouse\'s receipts are not handled', () => {
    const answer = calculateReturn(entries(gave('100.00', '100.00'), {}, { maritalStatus: 'married' }), rateFiles);
    expect(answer).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ field: 'maritalStatus' })] });
  });

  test('a return that is not covered still shows no number', () => {
    const answer = calculateReturn(entries(gave('100.00', '100.00'), {}, { birthYear: 1960, hasDependants: true }), rateFiles);
    expect(answer).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'DEPENDANTS' })] });
  });
});
