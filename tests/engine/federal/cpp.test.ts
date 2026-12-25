// Expected answers are worked by hand from Schedule 8 (5000-S8 E (25)) pages 3 to 6, using the
// rounding and zero-month decisions in DECISIONS.md. None were copied from the engine.
import { describe, expect, test } from 'vitest';
import { calculateCpp } from '../../../engine/federal/cpp';
import { cents, formatDollars } from '../../../engine/money';
import { parseRateFile } from '../../../engine/rate-file';
import { createResult } from '../../../engine/result';
import { person, rates, rawRates, shown, sources, workings } from './helpers';

function cpp(...args: Parameters<typeof person>) {
  const result = calculateCpp(person(...args), rates);
  if (result.baseContributions === null || result.enhancedDeduction === null) throw new Error("Expected T4 contribution lines");
  createResult(result.lines); // every line cites an earlier line, a rate or an input
  return {
    lines: shown(result.lines),
    base: formatDollars(result.baseContributions.amount),
    enhanced: formatDollars(result.enhancedDeduction.amount),
    overpaid: result.overpayment === null ? null : formatDollars(result.overpayment.amount),
  };
}

describe('Part 3b: nothing overpaid', () => {
  test('one employer, $50,000, exact contributions', () => {
    const { lines, ...carried } = cpp([{ box26: '50000.00', box16: '2766.75' }]);
    expect(lines).toEqual({
      A: 12, B: '$71,300.00', C: '$9,900.00', D: '$81,200.00', E: '$3,500.00',
      1: '$50,000.00', 2: '$50,000.00', 3: '$71,300.00', 4: '$0.00', 5: '$50,000.00', 6: '$3,500.00', 7: '$46,500.00',
      8: '$2,766.75', 9: '$2,301.75', 10: '$465.00', 11: '$2,301.75', 12: '$465.00', 13: '$2,766.75',
      14: '$2,301.75', 15: '$2,301.75', 16: '$0.00', 17: '$465.00', 18: '$465.00', 19: '$0.00', 20: '$0.00',
      21: '$0.00', 22: '$0.00', 23: '$0.00', 24: '$0.00',
      30: '$2,301.75', 36: '$2,301.75', 37: '$465.00', 43: '$465.00', 44: '$0.00', 47: '$0.00', 48: '$465.00',
    });
    expect(carried).toEqual({ base: '$2,301.75', enhanced: '$465.00', overpaid: null });
  });

  test('one employer above both limits pays exactly the maximums', () => {
    const { lines, ...carried } = cpp([{ box14: '90000.00', box26: '81200.00', box16: '4034.10', box16A: '396.00' }]);
    expect(lines).toMatchObject({
      1: '$81,200.00', 4: '$9,900.00', 5: '$71,300.00', 7: '$67,800.00', 9: '$3,356.10', 10: '$678.00',
      11: '$3,356.10', 12: '$678.00', 22: '$396.00', 24: '$0.00',
    });
    expect(carried).toEqual({ base: '$3,356.10', enhanced: '$1,074.00', overpaid: null });
  });

  // Each employer gave the full exemption, so too little was taken off in total.
  test('two small jobs, both kinds short', () => {
    const slip = { box26: '20000.00', box16: '981.75' };
    const { lines, ...carried } = cpp([slip, slip]);
    expect(lines).toMatchObject({
      1: '$40,000.00', 7: '$36,500.00', 8: '$1,963.50', 9: '$1,633.50', 10: '$330.00', 11: '$1,806.75', 12: '$365.00',
      16: '-$173.25', 19: '-$35.00', 20: '-$208.25', 24: '-$208.25',
      30: '$1,633.50', 31: '$173.25', 32: '$0.00', 33: '$173.25', 34: '$1,633.50', 35: '$0.00', 36: '$1,633.50',
      37: '$330.00', 38: '$35.00', 39: '$0.00', 40: '$35.00', 41: '$330.00', 42: '$0.00', 43: '$330.00',
      44: '$0.00', 47: '$0.00', 48: '$330.00',
    });
    expect(carried).toEqual({ base: '$1,633.50', enhanced: '$330.00', overpaid: null });
  });

  test('second additional excess fills only part of the base shortfall', () => {
    const { lines } = cpp([{ box26: '40000.00', box16: '1963.50', box16A: '100.00' }]);
    expect(lines).toMatchObject({
      23: '$100.00', 24: '-$108.25', 33: '$173.25', 35: '$100.00', 36: '$1,733.50',
      40: '$35.00', 42: '$0.00', 43: '$330.00', 44: '$0.00', 47: '$0.00', 48: '$330.00',
    });
  });

  test('second additional excess left after line 35 goes to line 42', () => {
    const { lines } = cpp([{ box26: '40000.00', box16: '1963.50', box16A: '190.00' }]);
    expect(lines).toMatchObject({
      24: '-$18.25', 35: '$173.25', 36: '$1,806.75', 42: '$16.75', 43: '$346.75', 48: '$346.75',
    });
  });

  test('two jobs: base and first additional excess covers part of missing CPP2', () => {
    const { lines, ...carried } = cpp([
      { box26: '45000.00', box16: '2469.25' }, { box26: '35000.00', box16: '1874.25' },
    ]);
    expect(lines).toMatchObject({
      1: '$80,000.00', 4: '$8,700.00', 7: '$67,800.00', 8: '$4,343.50', 9: '$3,613.50', 10: '$730.00',
      16: '$257.40', 19: '$52.00', 20: '$309.40', 22: '$348.00', 23: '-$348.00', 24: '-$38.60',
      30: '$3,356.10', 36: '$3,356.10', 37: '$678.00', 43: '$678.00',
      44: '$0.00', 45: '$348.00', 46: '$309.40', 47: '$309.40', 48: '$987.40',
    });
    expect(carried).toEqual({ base: '$3,356.10', enhanced: '$987.40', overpaid: null });
  });

  // $185.67 x 83.1933% = $154.4650..., one cent over the required base and one under the first additional.
  test('one cent of base excess moves to the first additional amount', () => {
    const { lines } = cpp([{ box26: '6620.50', box16: '185.67' }]);
    expect(lines).toMatchObject({
      7: '$3,120.50', 9: '$154.47', 10: '$31.20', 11: '$154.46', 12: '$31.21', 16: '$0.01', 19: '-$0.01', 24: '$0.00',
      36: '$154.46', 37: '$31.20', 38: '$0.01', 39: '$0.01', 40: '$0.00', 41: '$31.21', 42: '$0.00', 43: '$31.21',
    });
  });

  // Line 32 needs base short and first additional over. The real 2025 split does not produce that,
  // so this uses an INVENTED 80% split only to check the form's instruction.
  test('first additional excess moves to the base shortfall (invented split rate)', () => {
    const raw = rawRates();
    raw.values['cppBaseContributionSplitRate'] = { ...raw.values['cppBaseContributionSplitRate'], rate: '80%' };
    const lines = shown(calculateCpp(person([{ box26: '40000.00', box16: '1963.50' }]), parseRateFile(raw)).lines);
    expect(lines).toMatchObject({
      16: '-$235.95', 19: '$27.70', 24: '-$208.25', 30: '$1,570.80', 31: '$235.95', 32: '$27.70', 33: '$208.25',
      34: '$1,598.50', 35: '$0.00', 36: '$1,598.50', 37: '$365.00', 43: '$365.00', 48: '$365.00',
    });
  });

  test('lines the form skips are not shown', () => {
    const { lines } = cpp([{ box26: '50000.00', box16: '2766.75' }]);
    for (const line of [25, 29, 31, 35, 38, 42, 45, 46]) expect(lines).not.toHaveProperty(String(line));
  });
});

describe('Part 3a: overpaid', () => {
  test('two employers at $60,000 each, no CPP2 taken off', () => {
    const slip = { box26: '60000.00', box16: '3361.75' };
    const { lines, ...carried } = cpp([slip, slip]);
    expect(lines).toMatchObject({
      1: '$120,000.00', 2: '$81,200.00', 4: '$9,900.00', 5: '$71,300.00', 7: '$67,800.00', 8: '$6,723.50',
      9: '$5,593.50', 10: '$1,130.00', 16: '$2,237.40', 19: '$452.00', 20: '$2,689.40', 23: '-$396.00', 24: '$2,293.40',
      25: '$3,356.10', 26: '$678.00', 27: '$396.00', 28: '$1,074.00', 29: '$2,293.40',
    });
    expect(lines).not.toHaveProperty('30');
    expect(carried).toEqual({ base: '$3,356.10', enhanced: '$1,074.00', overpaid: '$2,293.40' });
  });

  test('one cent over is an overpayment', () => {
    expect(cpp([{ box26: '50000.00', box16: '2766.76' }])).toMatchObject({ base: '$2,301.75', enhanced: '$465.00', overpaid: '$0.01' });
  });

  test('exempt all year: CPP taken off by mistake is all overpaid', () => {
    expect(cpp([{ box14: '30000.00', box26: '0.00', box16: '500.00' }])).toMatchObject({ base: '$0.00', enhanced: '$0.00', overpaid: '$500.00' });
  });
});

describe('line 1 earnings', () => {
  test('a blank box 26 uses box 14; a printed zero does not', () => {
    expect(cpp([{ box14: '42000.00', box26: null }]).lines[1]).toBe('$42,000.00');
    expect(cpp([{ box14: '42000.00', box26: '0.00' }]).lines[1]).toBe('$0.00');
  });

  test('the $81,200 cap is per slip, before adding', () => {
    expect(cpp([{ box26: '90000.00' }, { box26: '5000.00' }]).lines[1]).toBe('$86,200.00');
    expect(cpp([{ box14: '90000.00', box26: null }]).lines[1]).toBe('$81,200.00');
  });

  test('the limits: $3,500 exemption and $71,300', () => {
    expect(cpp([{ box26: '3500.00' }]).lines[7]).toBe('$0.00');
    expect(cpp([{ box26: '3499.99' }]).lines[7]).toBe('$0.00');
    expect(cpp([{ box26: '3500.01' }]).lines[7]).toBe('$0.01');
    expect(cpp([{ box26: '71300.00' }]).lines).toMatchObject({ 4: '$0.00', 7: '$67,800.00' });
    expect(cpp([{ box26: '71300.01' }]).lines).toMatchObject({ 4: '$0.01', 7: '$67,800.00' });
  });

  test('earnings but no contributions gives no credit and no overpayment', () => {
    expect(cpp([{ box26: '50000.00' }])).toMatchObject({ base: '$0.00', enhanced: '$0.00', overpaid: null });
  });
});

describe('Part 2 months', () => {
  const months = (birthYear: number, birthMonth: number) => cpp([{}], { birthYear, birthMonth }).lines['A'];

  test('conditions a), f) and g), and 12 otherwise', () => {
    expect(months(2007, 1)).toBe(11);
    expect(months(2007, 11)).toBe(1);
    expect(months(2007, 12)).toBe(0);
    expect(months(2006, 12)).toBe(12);
    expect(months(1960, 1)).toBe(12); // turns 65
    expect(months(1956, 12)).toBe(12); // turns 69
    expect(months(1955, 1)).toBe(1);
    expect(months(1955, 12)).toBe(12);
    expect(months(1954, 12)).toBe(0);
  });

  test('turned 18 in March: 9 months', () => {
    const { lines, ...carried } = cpp([{ box26: '10000.00', box16: '438.81' }], { birthYear: 2007, birthMonth: 3 });
    expect(lines).toMatchObject({
      A: 9, B: '$53,475.00', C: '$7,425.00', D: '$60,900.00', E: '$2,625.00',
      7: '$7,375.00', 9: '$365.06', 10: '$73.75', 11: '$365.06', 12: '$73.75', 24: '$0.00',
    });
    expect(carried).toEqual({ base: '$365.06', enhanced: '$73.75', overpaid: null });
  });

  test('turned 70 in April: 4 months', () => {
    const { lines, ...carried } = cpp([{ box26: '30000.00', box16: '1344.70', box16A: '132.00' }], { birthYear: 1955, birthMonth: 4 });
    expect(lines).toMatchObject({
      A: 4, 2: '$27,066.67', 4: '$3,300.00', 5: '$23,766.67', 6: '$1,166.67', 7: '$22,600.00',
      11: '$1,118.70', 12: '$226.00', 22: '$132.00', 24: '$0.00',
    });
    expect(carried).toEqual({ base: '$1,118.70', enhanced: '$358.00', overpaid: null });
  });

  test('70 or older all year: everything taken off is overpaid', () => {
    const { lines, ...carried } = cpp([{ box26: '10000.00', box16: '386.75' }], { birthYear: 1950 });
    expect(lines).toMatchObject({
      A: 0, B: '$0.00', C: '$0.00', D: '$0.00', E: '$0.00', 1: '$10,000.00', 2: '$0.00', 7: '$0.00',
      9: '$321.75', 10: '$65.00', 11: '$0.00', 24: '$386.75', 25: '$0.00', 28: '$0.00', 29: '$386.75',
    });
    expect(carried).toEqual({ base: '$0.00', enhanced: '$0.00', overpaid: '$386.75' });
  });

  test('under 18 all year with no CPP taken off gives nothing', () => {
    expect(cpp([{ box14: '9000.00', box26: null }], { birthYear: 2008 })).toMatchObject({ base: '$0.00', enhanced: '$0.00', overpaid: null });
  });
});

// Typed from the form: the lines, rates and slips each instruction names.
describe('each line names what it really used', () => {
  const R = 'rate:2025:federal:';
  const P3 = (line: number) => `Part 3/${line}`;
  const P3b = (line: number) => `Part 3b/${line}`;
  const linesOf = (...args: Parameters<typeof person>) => calculateCpp(person(...args), rates).lines;
  const table = `Part 2/A, ${R}cppMonthlyProrationTable`;
  const parts2and3 = {
    A: 'input:birthYear, input:birthMonth', B: table, C: table, D: table, E: table,
    2: `Part 2/D, ${P3(1)}`, 3: 'Part 2/B', 4: `${P3(2)}, ${P3(3)}`, 5: `${P3(2)}, ${P3(4)}`, 6: 'Part 2/E',
    7: `${P3(5)}, ${P3(6)}, ${R}cppMaxContributoryEarnings`,
    9: `${P3(8)}, ${R}cppBaseContributionSplitRate`, 10: `${P3(8)}, ${P3(9)}`,
    11: `${P3(7)}, ${R}cppBaseRate, ${R}cppMaxBaseContribution`,
    12: `${P3(7)}, ${R}cppFirstAdditionalRate, ${R}cppMaxFirstAdditionalContribution`,
    13: `${P3(11)}, ${P3(12)}`, 14: P3(9), 15: P3(11), 16: `${P3(14)}, ${P3(15)}`,
    17: P3(10), 18: P3(12), 19: `${P3(17)}, ${P3(18)}`, 20: `${P3(16)}, ${P3(19)}`,
    22: `${P3(4)}, ${R}cppSecondAdditionalRate, ${R}cppMaxSecondAdditionalContribution`,
    23: `${P3(21)}, ${P3(22)}`, 24: `${P3(20)}, ${P3(23)}`,
  };
  const cap = `${R}cppPerSlipMaxPensionableEarnings`;

  test('Part 3a, two slips, one with box 26 blank', () => {
    const slip = { box14: '60000.00', box26: '60000.00', box16: '3361.75' };
    expect(sources(linesOf([slip, { ...slip, box26: null }]))).toEqual({
      ...parts2and3,
      1: `input:t4Slips[0].box26, input:t4Slips[1].box14, ${cap}`,
      8: 'input:t4Slips[0].box16, input:t4Slips[1].box16', 21: 'input:t4Slips[0].box16A, input:t4Slips[1].box16A',
      25: P3(15), 26: P3(18), 27: P3(22), 28: 'Part 3a/26, Part 3a/27', 29: P3(24),
    });
  });

  const oneSlip = { 1: `input:t4Slips[0].box26, ${cap}`, 8: 'input:t4Slips[0].box16', 21: 'input:t4Slips[0].box16A' };

  test('Part 3b with lines 16 and 19 negative', () => {
    expect(sources(linesOf([{ box26: '40000.00', box16: '1963.50', box16A: '100.00' }]))).toEqual({
      ...parts2and3, ...oneSlip,
      30: `${P3(14)}, ${P3(16)}`, 31: P3(16), 32: `${P3(19)}, ${P3b(31)}`, 33: `${P3b(31)}, ${P3b(32)}`,
      34: `${P3b(30)}, ${P3b(32)}`, 35: `${P3(23)}, ${P3b(33)}`, 36: `${P3b(34)}, ${P3b(35)}`,
      37: `${P3(17)}, ${P3(19)}`, 38: P3(19), 39: `${P3(16)}, ${P3b(38)}`, 40: `${P3b(38)}, ${P3b(39)}`,
      41: `${P3b(37)}, ${P3b(39)}`, 42: `${P3(23)}, ${P3b(35)}, ${P3b(40)}`, 43: `${P3b(41)}, ${P3b(42)}`,
      44: `${P3(22)}, ${P3(23)}`, 47: `${P3(22)}, ${P3(23)}`, 48: `${P3b(43)}, ${P3b(47)}`,
    });
  });

  test('Part 3b with only line 23 negative', () => {
    expect(sources(linesOf([{ box26: '80000.00', box16: '4343.50' }]))).toEqual({
      ...parts2and3, ...oneSlip,
      30: `${P3(15)}, ${P3(16)}`, 36: `${P3(15)}, ${P3(16)}`, 37: `${P3(18)}, ${P3(19)}`, 43: `${P3(18)}, ${P3(19)}`,
      44: `${P3(21)}, ${P3(23)}`, 45: P3(23), 46: `${P3(20)}, ${P3b(45)}`, 47: `${P3b(44)}, ${P3b(46)}`,
      48: `${P3b(43)}, ${P3b(47)}`,
    });
  });

  // Line 35 is blank when line 16 is positive or zero, so line 42 cannot cite it.
  test('Part 3b with only line 19 negative', () => {
    expect(sources(linesOf([{ box26: '6620.50', box16: '185.67' }]))[42]).toBe(`${P3(23)}, ${P3b(40)}`);
  });

  test('the working states the printed maximums and rates', () => {
    expect(workings(linesOf([{ box14: '90000.00', box26: null, box16: '4034.10', box16A: '396.00' }]))).toMatchObject({
      1: 'Sum of slips, each at most $81,200.00: $81,200.00 (box 26 blank, box 14 used)',
      2: 'Lesser of $81,200.00 and $81,200.00', 4: '$81,200.00 minus $71,300.00, not below zero',
      7: '$71,300.00 minus $3,500.00, not below zero, maximum $67,800.00',
      9: '$4,034.10 times 83.1933%', 11: '$67,800.00 times 4.95%, maximum $3,356.10',
      12: '$67,800.00 times 1%, maximum $678.00', 22: '$9,900.00 times 4%, maximum $396.00', 24: '$0.00 plus $0.00',
      30: 'Part 3 line 15, because line 16 is positive or zero', 48: '$678.00 plus $396.00',
    });
  });

  const table12 = 'Monthly proration table, row 12';
  test('full working: every Part 3b step with lines 16 and 19 negative', () => {
    expect(workings(linesOf([{ box26: '40000.00', box16: '1963.50', box16A: '190.00' }]))).toEqual({
      A: 'No condition applies', B: table12, C: table12, D: table12, E: table12,
      1: 'Sum of slips, each at most $81,200.00: $40,000.00', 2: 'Lesser of $81,200.00 and $40,000.00',
      3: 'Part 2 line B', 4: '$40,000.00 minus $71,300.00, not below zero', 5: '$40,000.00 minus $0.00, not below zero',
      6: 'Part 2 line E', 7: '$40,000.00 minus $3,500.00, not below zero, maximum $67,800.00',
      8: 'Sum of slips: $1,963.50', 9: '$1,963.50 times 83.1933%', 10: '$1,963.50 minus $1,633.50',
      11: '$36,500.00 times 4.95%, maximum $3,356.10', 12: '$36,500.00 times 1%, maximum $678.00',
      13: '$1,806.75 plus $365.00', 14: 'Line 9', 15: 'Line 11', 16: '$1,633.50 minus $1,806.75',
      17: 'Line 10', 18: 'Line 12', 19: '$330.00 minus $365.00', 20: '-$173.25 plus -$35.00',
      21: 'Sum of slips: $190.00', 22: '$0.00 times 4%, maximum $396.00', 23: '$190.00 minus $0.00', 24: '-$208.25 plus $190.00',
      30: 'Part 3 line 14, because line 16 is negative', 31: 'Part 3 line 16 is -$173.25',
      32: 'Not both positive: -$35.00 and $173.25', 33: '$173.25 minus $0.00', 34: '$1,633.50 plus $0.00',
      35: 'Lesser of $190.00 and $173.25', 36: '$1,633.50 plus $173.25',
      37: 'Part 3 line 17, because line 19 is negative', 38: 'Part 3 line 19 is -$35.00',
      39: 'Not both positive: -$173.25 and $35.00', 40: '$35.00 minus $0.00', 41: '$330.00 plus $0.00',
      42: 'Lesser of $35.00 and $16.75', 43: '$330.00 plus $16.75',
      44: 'Part 3 line 22, because line 23 is positive or zero', 47: 'Part 3 line 22, because line 23 is positive or zero',
      48: '$346.75 plus $0.00',
    });
  });

  test('full working: the other Part 3b path, line 42 with nothing to move, and Part 3a', () => {
    expect(workings(linesOf([{ box26: '80000.00', box16: '4343.50' }]))).toMatchObject({
      30: 'Part 3 line 15, because line 16 is positive or zero', 36: 'Part 3 line 15, because line 16 is positive or zero',
      37: 'Part 3 line 18, because line 19 is positive or zero', 43: 'Part 3 line 18, because line 19 is positive or zero',
      44: 'Part 3 line 21, because line 23 is negative', 45: 'Part 3 line 23 is -$348.00',
      46: 'Lesser of $309.40 and $348.00', 47: '$0.00 plus $309.40', 48: '$678.00 plus $309.40',
    });
    expect(workings(linesOf([{ box26: '40000.00', box16: '1963.50' }]))[42]).toBe('Lines 23 and 40 are not both positive: $0.00 and $35.00');
    expect(workings(linesOf([{ box26: '120000.00', box16: '6723.50' }]))).toMatchObject({
      25: 'Part 3 line 15', 26: 'Part 3 line 18', 27: 'Part 3 line 22', 28: '$678.00 plus $396.00', 29: 'Part 3 line 24',
    });
  });

  test('line A says which condition applied', () => {
    const lineA = (birthYear: number) => workings(linesOf([{}], { birthYear }))['A'];
    expect(lineA(2007)).toBe('Condition a): months after the month of turning 18');
    expect(lineA(1955)).toBe('Condition f): months up to and including the month of turning 70');
    expect(lineA(1954)).toBe('Condition g): 70 or older all year');
    expect(lineA(2008)).toBe('Under 18 all year, so CPP did not apply, and no CPP was deducted');
  });

  test('zero months: only 70 or older all year is credited to the project decision', () => {
    const rowB = (changes: Parameters<typeof person>[1]) => workings(linesOf([{ box14: '9000.00' }], changes))['B'];
    expect(rowB({ birthYear: 1954 })).toBe('Zero months. The CRA prints no row for zero months; $0.00 is a project decision for people 70 or older all year (DECISIONS.md)');
    const young = 'Zero months. The CRA prints no row for zero months; $0.00 is used because no CPP was deducted, so nothing carried to the return depends on it';
    expect(rowB({ birthYear: 2008 })).toBe(young);
    expect(rowB({ birthYear: 2007, birthMonth: 12 })).toBe(young);
    expect(rowB({ birthYear: 2007, birthMonth: 11 })).toBe('Monthly proration table, row 1');
  });
});

describe('refuses what it cannot calculate', () => {
  test.each([
    ['UNDER_18_WITH_CPP', [{ box16: '10.00' }], { birthYear: 2008 }],
    ['TURNED_18_IN_DECEMBER_WITH_CPP', [{ box16: '10.00' }], { birthYear: 2007, birthMonth: 12 }],
    ['QUEBEC_QPP', [{ box17: '10.00' }], {}],
    ['QUEBEC_EMPLOYMENT', [{ box10: 'QC' }], {}],
    ['NOT_SASKATCHEWAN_ALL_YEAR', [{}], { residentOfSaskatchewanAllYear: false }],
    ['TAX_YEAR_NOT_COVERED', [{}], { taxYear: 2024 }],
    ['QUEBEC_QPP', [{ box17: '10.00' }], { birthYear: 1950 }],
  ])('%s', (code, slips, changes) => {
    expect(() => cpp(slips, changes)).toThrow(code);
  });

  test('an invalid entry, and the wrong rate file', () => {
    expect(() => cpp([{ box16: 'x' }])).toThrow('invalid');
    expect(() => calculateCpp(person([{}]), { ...rates, year: 2024 })).toThrow('2025 federal');
    expect(() => calculateCpp(person([{}]), { ...rates, jurisdiction: 'saskatchewan' })).toThrow('2025 federal');
    expect(() => calculateCpp(person([{}]), { ...rates, values: {} })).toThrow('cppMonthlyProrationTable');
  });
});

// The form only moves money around: what was paid is credited, deducted or refunded.
test('every dollar taken off is accounted for', () => {
  const amounts = ['0.00', '0.01', '185.67', '981.75', '2766.75', '4034.10', '4500.01'];
  const seconds = ['0.00', '55.55', '396.00', '700.00'];
  for (const box26 of ['0.00', '3500.00', '6620.50', '40000.00', '71300.00', '76000.00', '81200.00']) {
    for (const box16 of amounts) for (const box16A of seconds) {
      const check = person([{ box26, box16, box16A }]);
      const { baseContributions, enhancedDeduction, overpayment } = calculateCpp(check, rates);
      if (baseContributions === null || enhancedDeduction === null) throw new Error("Expected T4 contribution lines");
      const paid = Math.round(Number(box16) * 100) + Math.round(Number(box16A) * 100);
      expect(baseContributions.amount + enhancedDeduction.amount + (overpayment?.amount ?? 0), `${box26} ${box16} ${box16A}`).toBe(paid);
      expect(enhancedDeduction.amount).toBeLessThanOrEqual(cents(107400)); // 5000-R page 4, line 22215
      expect(baseContributions.amount).toBeLessThanOrEqual(cents(335610));
    }
  }
});
