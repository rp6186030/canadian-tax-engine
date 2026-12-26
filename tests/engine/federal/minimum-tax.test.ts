// Form T691 E (25). Expected amounts are worked from the form in the comments, never from the engine.
import { expectMinimumTax, expectNegativeBasic } from '../minimum-tax-assertions';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { createDraft } from '../../../engine/draft';
import { checkMinimumTax, T691_OTHER_LINES, T691_T1_LINES } from '../../../engine/federal/minimum-tax';
import { worksheet } from '../../../engine/federal/worksheet';
import { QUESTIONS } from '../../../engine/input/scope';
import { NO_ENTRIES } from '../../../engine/input/sections/index';
import { parseDollars } from '../../../engine/money';
import { parseRateFile } from '../../../engine/rate-file';
import { calculateReturn } from '../../../engine/return';
import { rates as federal } from './helpers';

const saskatchewan = parseRateFile(JSON.parse(readFileSync(fileURLToPath(new URL('../../../data/2025/saskatchewan.json', import.meta.url)), 'utf8')));

// Invented T1 lines, written straight into a draft.
function check(lines: Record<string, string>) {
  // The 24900 probe supplies a matching paragraph 110(1)(d) deduction for row 28.
  const draft = createDraft(2025, lines['24900']
    ? [{ line: '24900', amount: parseDollars(lines['24900']), input: 't4Slips[0].box39' }] : []);
  const t1 = worksheet(2025, 'T1', undefined, draft.lines);
  const all = { '10100': '0.00', '30800': '0.00', '31200': '0.00', '31260': '0.00', '23400': '0.00', '23500': '0.00', '22215': '0.00', '33800': '0.00', '35000': '0.00', '40400': '0.00', ...lines };
  for (const [line, amount] of Object.entries(all)) t1.money(line, 'Invented', parseDollars(amount), 'Invented', [{ input: 'test' }]);
  // The used-line probe below supplies $1,234.00 on 12700, from $2,468.00 on Schedule 3.
  if (lines['12700'] !== undefined) worksheet(2025, 'Schedule 3', undefined, draft.lines)
    .money('19700', 'Total capital gains or losses', parseDollars('2468.00'), 'Invented', [{ input: 'test' }]);
  return checkMinimumTax(draft, federal);
}
const $ = parseDollars;

describe('the starting point, to the cent', () => {
  // Row 93 = 300,000.00. Row 95 = 300,000.00 - 177,882.00 = 122,118.00. Row 97 = 20.5% = 25,034.19.
  // Row 98 = 50% of 2,000.00 = 1,000.00. Row 103 = 24,034.19.
  // Part 3 line 15 = line 40400 - 2,000.00. Part 5 line 11 = 24,034.19 - line 15.
  const lines = { '23400': '300000.00', '33800': '2000.00', '35000': '2000.00' };

  test('one cent over is owed', () => {
    const found = check({ ...lines, '40400': '26034.18' });
    expect(found.part1).toMatchObject({ 93: $('300000.00'), 95: $('122118.00'), 97: $('25034.19'), 98: $('1000.00'), 103: $('24034.19') });
    expect(found.part3[15]).toBe($('24034.18'));
    expect(found.part5[11]).toBe($('0.01'));
    expect(found.owed).toBe(true);
  });

  test('equal is not owed', () => {
    const found = check({ ...lines, '40400': '26034.19' });
    expect(found.part5[11]).toBe(0);
    expect(found.owed).toBe(false);
  });

  test('income at the exemption gives nothing', () => {
    expect(check({ '23400': '177882.00' }).part1[95]).toBe(0);
    // One cent over: 20.5% of $0.01 rounds to $0.00. Three cents: 0.615 cents rounds to $0.01.
    expect(check({ '23400': '177882.01' }).owed).toBe(false);
    expect(check({ '23400': '177882.03' }).part5[11]).toBe($('0.01'));
  });
});

describe('every row', () => {
  // Row 1 = 400,000.00 - 1,000.00 - 4,000.00 = 395,000.00.
  const base = { '23400': '400000.00', '23500': '1000.00', '25700': '4000.00' };

  test('row 1 takes off lines 23500 and 25700', () => {
    expect(check(base).part1[1]).toBe($('395000.00'));
  });

  test('row 1 is not floored at zero', () => {
    expect(check({ '23400': '-500.00', '23500': '100.00', '25700': '20.00' }).part1[1]).toBe($('-620.00'));
  });

  // Rows 51 to 62 and the property and employment rows: each adds back 50%, so $500.00 more on row 82.
  test.each(['21200', '21400', '21500', '21900', '22100', '22200', '22215', '22300', '22900', '23100', '24400', '25500'])(
    'line %s adds back half', line => {
      const found = check({ ...base, [line]: '1000.00' });
      expect(found.part1[80]).toBe($('500.00'));
      expect(found.part1[82]).toBe($('395500.00'));
    });

  test('each kind of add-back has its own row, and row 80 is rounded once', () => {
    // Row 63 = 1.01 + 2.00 + 4.00 = 7.01. Row 68 = 8.00. Row 77 = 16.00. Row 78 = 31.01. Row 80 = 15.505, so 15.51.
    const found = check({ '21200': '1.01', '21400': '2.00', '21500': '4.00', '22100': '8.00', '22900': '16.00' });
    expect(found.part1).toMatchObject({ 51: $('1.01'), 52: $('2.00'), 53: $('3.01'), 63: $('7.01'), 68: $('8.00'), 77: $('16.00'), 78: $('31.01'), 80: $('15.51') });
  });

  test('credits: half of line 33800 and 80% of line 34900', () => {
    // Row 95 = 395,000.00 - 177,882.00 = 217,118.00. Row 97 = 44,509.19.
    // Row 98 = 1,500.00. Row 99 = 800.00. Row 103 = 44,509.19 - 2,300.00 = 42,209.19.
    const found = check({ ...base, '33800': '3000.00', '34900': '1000.00' });
    expect(found.part1).toMatchObject({ 97: $('44509.19'), 98: $('1500.00'), 99: $('800.00'), 102: $('2300.00'), 103: $('42209.19') });
  });

  test('parts 2 and 3: lines 40400, 35000, 41000 and 41400 set the regular tax', () => {
    // Part 2 line 7 = 9,000.00 - 2,000.00 = 7,000.00. Line 15 = 7,000.00 - 650.00 - 750.00 = 5,600.00.
    const found = check({ '40400': '9000.00', '35000': '2000.00', '41000': '650.00', '41400': '750.00' });
    expect(found.part2).toEqual({ 1: $('9000.00'), 2: $('2000.00'), 3: 0, 4: $('2000.00'), 5: $('7000.00'), 7: $('7000.00') });
    expect(found.part3).toEqual({ 7: 0, 9: 0, 10: $('7000.00'), 14: $('1400.00'), 15: $('5600.00') });
  });

  test('a negative basic tax is floored only in part 3', () => {
    const found = check({ '40400': '100.00', '35000': '300.00' });
    expect(found.part2[7]).toBe($('-200.00'));
    expect(found.part3[10]).toBe(0);
  });

  test('line 41200 lowers the regular tax, and Part 5 line 10 takes off only what Form T2038 did not claim', () => {
    // Line 15 = 30,000.00 - 5,000.00 = 25,000.00. Rows 8 and 9 are both line 41200, so line 10 is zero.
    const found = check({ '23400': '300000.00', '40400': '30000.00', '41200': '5000.00' });
    expect(found.part3[15]).toBe($('25000.00'));
    expect(found.part5).toMatchObject({ 3: $('25034.19'), 7: $('34.19'), 10: 0, 11: $('34.19') });
  });
});

describe('the list of T1 lines that Form T691 names', () => {
  // Copied from the pages of T691 E (25), not from the engine. 41200 is Part 3 row 12; 127, 131 and
  // 40500 are the T1 amounts behind Part 3 rows 4, 5 and 7.
  const named = [
    '26000', '23600', '22100', '23200', '12600', '12200', '14100', // pages 1 and 4
    '25600', '12700', '24900', // page 2
    '25100', '25200', '25300', '21200', '21400', // page 3
    '21500', '21900', '22200', '22215', '22300', '23100', '24400', '25500', '22900', // page 4
    '12000', '12010', '25400', '25395', '33800', '34900', '133', '137', // page 5
    '40400', '35000', '40425', '41000', '41400', '41200', '127', '131', '40500', // page 6
    '41700', '42900', // page 8
    '41600', '40427', // pages 9 and 10
    '22400', // page 10
  ];

  test('every one of them is in the engine', () => {
    const listed = [...Object.keys(T691_T1_LINES), ...Object.keys(T691_OTHER_LINES)];
    expect(named.filter(line => !listed.includes(line))).toEqual([]);
  });

  test.each(Object.entries(T691_T1_LINES).filter(([, use]) => use === 'stops').map(([line]) => line))(
    'line %s stops the return', line => {
      expect(() => check({ [line]: '1.00' })).toThrow(`T1 line ${line}`);
      expect(() => check({ [line]: '0.00' })).toThrow(`T1 line ${line}`);
    });

  test.each(['0.00', '1.00'])('line 23200 without a supported source stops even at %s', amount => {
    expect(() => check({ '23200': amount })).toThrow('T1 line 23200 outside T4A(OAS) box 20');
  });

  test('25600 for pensions reaches signed row 1 through 25700 only, never capital gains on row 17', () => {
    // T691 pp1–2: 100 less 15 of treaty-exempt pension. No Schedule 3 gain.
    const lines = { '23400': '100.00', '25700': '15.00' };
    const pension = check({ ...lines, '25600': '15.00' });
    expect(pension).toEqual(check(lines));
    expect(pension.part1[1]).toBe($('85.00'));
    expect(pension.part1[17] ?? 0).toBe(0);
  });

  test('12200 reaches signed row 1 through 23400 only for a partnership outside a tax shelter', () => {
    // Notes 4 and 5 exclude an ordinary loss. Income of 100 less 15 is already on 23400.
    const lines = { '23400': '85.00' };
    const partner = check({ ...lines, '12200': '-15.00' });
    expect(partner).toEqual(check(lines));
    expect(partner.part1[1]).toBe($('85.00'));
    for (const row of [8, 9, 10, 11]) expect(partner.part1[row]).toBeUndefined();
  });

  // Line 23200 is restricted to repayments already taken off at 23400, with no add-back.
  // Lines 23600 and 26000 are rebuilt by row 1 without their floors, so they are not read.
  test.each(Object.entries(T691_T1_LINES).filter(([line, use]) => use === 'used' && line !== '12200' && line !== '23200' && line !== '25600' && line !== '23600' && line !== '26000').map(([line]) => line))(
    'line %s is used', line => {
      const lines = { '23400': '300000.00', '40400': '9000.00' };
      expect(check({ ...lines, [line]: '1234.00' })).not.toEqual(check(lines));
    });
});

// Through calculateReturn. An invented person exempt from CPP and EI, so boxes 24 and 26 are zero.
function withDues(box14: string, box44: string) {
  return calculateReturn({
    taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
    residentOfSaskatchewanAllYear: true, ...NO_ENTRIES,
    questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
    t4Slips: [{
      box10: 'SK', box14, box16: null, box16A: null, box18: null, box20: null, box22: null, box24: '0.00', box26: '0.00',
      box28: { cppQpp: false, ei: false, ppip: false }, box44, box52: null, box55: null, hasOtherBoxesOrCodes: false,
    }],
  }, { federal, saskatchewan });
}

describe('whole returns', () => {
  // Line 30000 is $16,129.00 and line 31260 $1,471.00, so line 33800 = 14.5% of 17,600.00 = 2,552.00.
  // $600,000 with $500,000 dues: row 82 = 100,000 + 250,000. Row 103 = 20.5% of 172,118.00 - 1,276.00 = 34,008.19.
  // $1,000,000 with $900,000: row 82 = 550,000. Row 103 = 20.5% of 372,118.00 - 1,276.00 = 75,008.19.
  // Both have line 42000 = 8,319.38 + 20.5% of (100,000 - 57,375) - 2,552.00 = 14,505.51.
  test.each([['600000.00', '500000.00'], ['1000000.00', '900000.00']])('the issue example %s with dues %s owes minimum tax', (pay, dues) => {
    expectMinimumTax(withDues(pay, dues), (pay === '600000.00' ? 3400819 : 7500819) - 1450551);
  });

  // $400,000 with $250,000: row 103 = 20.5% of 97,118.00 - 1,276.00 = 18,633.19. Line 42000 =
  // 20,081.25 + 26% of (150,000 - 114,750) - 2,552.00 = 26,694.25, so it is not owed.
  test('the issue example that is right stays an estimate', () => {
    const answer = withDues('400000.00', '250000.00');
    expect(answer.status).toBe('estimate');
    if (answer.status !== 'estimate') return;
    expect(answer.result.lines.find(line => line.ref.line === '42000')?.value).toEqual({ kind: 'money', amount: $('26694.25') });
  });

  test('high income with ordinary dues stays an estimate', () => {
    expect(withDues('1000000.00', '1000.00').status).toBe('estimate');
  });

  // $1,000,000 pay, dues d, T = line 26000. Line 33800 = 14.5% of (14,538.00 + 1,471.00) = 2,321.31.
  // Row 82 = T + 50% of d. Row 103 = 20.5% of (row 82 - 177,882.00) - 1,160.66.
  // Line 42000 = 58,399.85 + 33% of (T - 253,414.00) - 2,321.31.
  // d = 593,751.17: T = 406,248.83, row 82 = 703,124.42, row 103 = 106,514.04, line 42000 = 106,514.03.
  // d = 593,751.16: row 103 = 106,514.04, line 42000 = 106,514.04.
  test('both sides of the starting point', () => {
    expectMinimumTax(withDues('1000000.00', '593751.17'), 1);
    expect(withDues('1000000.00', '593751.16').status).toBe('estimate');
  });

  // Line 26000 is $0.00 both times. $600,000 with $900,000: row 1 = -300,000, row 82 = -300,000 +
  // 450,000 = 150,000, under the exemption. Had row 1 been 0, row 82 would be 450,000 and owed.
  test('negative income counts against the dues', () => {
    expect(withDues('600000.00', '900000.00').status).toBe('estimate');
  });

  // $1,000,000 with $1,100,000: row 82 = -100,000 + 550,000 = 450,000. Row 103 is above zero, tax is zero.
  test('minimum tax can be owed on negative income', () => {
    expectNegativeBasic(withDues('1000000.00', '1100000.00'));
  });
});

test('T691 Part 1 row 2 and Part 9 row 1 exclude only OAS and RDSP repayments on 23200', () => {
  // The recovery of 100 is already deducted on line 23400. No film or resource costs.
  function withRecovery(field: string, amount: string, extra = false, source = 't4aOas.box20') {
    const draft = createDraft(2025, [{ line: '23200', input: field, amount: $('100.00') },
      ...(extra ? [{ line: '23200' as const, input: 'unrelated', amount: $('0.00') }] : [])]);
    const t1 = worksheet(2025, 'T1', undefined, draft.lines);
    t1.money('23200', 'Other deductions (specify):', $(amount), 'Recovery', [{ input: source }]);
    for (const line of ['23400', '23500', '33800', '35000', '40400']) {
      t1.money(line, 'Invented', $(line === '23400' ? '299900.00' : '0.00'), 'Invented', [{ input: 'test' }]);
    }
    return checkMinimumTax(draft, federal, false);
  }
  expect(withRecovery('t4aOas.box20', '100.00').part1).toMatchObject({ 1: 29990000, 12: 29990000, 27: 29990000, 93: 29990000 });
  expect(withRecovery('rdspRepayment.amount', '100.00', false, 'rdspRepayment.amount').part1)
    .toMatchObject({ 1: 29990000, 12: 29990000, 27: 29990000, 93: 29990000 });
  expect(() => withRecovery('unrelated', '100.00', false, 'unrelated')).toThrow('T1 line 23200');
  expect(() => withRecovery('rdspRepayment.amount', '100.00')).toThrow('T1 line 23200');
  expect(() => withRecovery('unrelated', '100.00')).toThrow('T1 line 23200');
  expect(() => withRecovery('t4aOas.box20', '100.01')).toThrow('T1 line 23200');
  expect(() => withRecovery('t4aOas.box20', '100.00', true)).toThrow('T1 line 23200');
});
