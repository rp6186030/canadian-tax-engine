import { describe, expect, test } from 'vitest';
import {
  add, cents, floorAtZero, formatDollars, maxCents, minCents,
  multiplyDivide, parseDollars, subtract, ZERO,
} from '../../engine/money';

const limit = 9_007_199_254_740_991;

describe('whole cents', () => {
  test.each([0.5, NaN, Infinity, -Infinity, 9_007_199_254_740_992, -9_007_199_254_740_992])(
    'rejects %s', value => expect(() => cents(value)).toThrow('cents.value'),
  );

  test('normalizes negative zero and retains both safe integer endpoints', () => {
    // Both endpoints are 2^53 - 1 in magnitude; zero has no monetary sign.
    expect(Object.is(cents(-0), 0)).toBe(true);
    expect(cents(limit)).toBe(limit);
    expect(cents(-limit)).toBe(-limit);
    expect(ZERO).toBe(0);
  });
});

describe('dollar text', () => {
  test.each(['1', '1.5', '1.234', '1,000.00', '$1.00', '', ' 1.00', '+1.00', '1e3',
    '01.00', '-01.00', '1.00\n', '1.00 ', '--1.00'])('rejects %j', text => {
    expect(() => parseDollars(text)).toThrow('parseDollars.text');
  });

  // Move the decimal two places to obtain cents; grouping and currency are display only.
  test.each([
    ['0.00', 0, '$0.00'], ['-0.00', 0, '$0.00'],
    ['0.05', 5, '$0.05'], ['-0.05', -5, '-$0.05'],
    ['57375.00', 5_737_500, '$57,375.00'], ['-12.05', -1_205, '-$12.05'],
    ['90071992547409.91', limit, '$90,071,992,547,409.91'],
    ['-90071992547409.91', -limit, '-$90,071,992,547,409.91'],
  ] as const)('parses and formats %s', (text, expected, display) => {
    const value = parseDollars(text);
    expect(value).toBe(expected);
    expect(formatDollars(value)).toBe(display);
    // Parsing deliberately excludes currency and grouping characters.
    expect(parseDollars(display.replace(/[$,]/g, ''))).toBe(value);
  });

  test.each(['90071992547409.92', '-90071992547409.92', '999999999999999999999999.99'])(
    'rejects overflow %s', text => expect(() => parseDollars(text)).toThrow('parseDollars.text'),
  );
});

describe('money helpers', () => {
  test('adds and subtracts signed cents exactly', () => {
    // Empty sum = 0; 12 - 5 + 3 = 10; -5 - 12 = -17.
    expect(add()).toBe(ZERO);
    expect(add(cents(12), cents(-5), cents(3))).toBe(10);
    expect(subtract(cents(-5), cents(12))).toBe(-17);
    // An exact intermediate sum may exceed the Number range: L + 2 - L = 2.
    expect(add(cents(limit), cents(2), cents(-limit))).toBe(2);
  });

  test('rejects sums and differences outside either safe boundary', () => {
    // L + 1 and -L - 1 exceed the safe range; subtraction has the same boundaries.
    expect(() => add(cents(limit), cents(1))).toThrow('cents.value');
    expect(() => add(cents(-limit), cents(-1))).toThrow('cents.value');
    expect(() => subtract(cents(limit), cents(-1))).toThrow('cents.value');
    expect(() => subtract(cents(-limit), cents(1))).toThrow('cents.value');
  });

  test('selects extremes and floors only negative amounts', () => {
    // Ordering: -5 < 0 < 12; a singleton is its own minimum and maximum.
    expect(minCents(cents(12), ZERO, cents(-5))).toBe(-5);
    expect(maxCents(cents(-5), ZERO, cents(12))).toBe(12);
    expect(minCents(cents(-5))).toBe(-5);
    expect(maxCents(cents(-5))).toBe(-5);
    expect(floorAtZero(cents(-5))).toBe(0);
    expect(floorAtZero(ZERO)).toBe(0);
    expect(floorAtZero(cents(12))).toBe(12);
  });
});

describe('multiplyDivide', () => {
  // Each row is (value × multiplier) / divisor in cents; ties go away from zero.
  test.each([
    [49, 1, 100, 0], [50, 1, 100, 1], [51, 1, 100, 1], // .49, .50, .51
    [-49, 1, 100, 0], [-50, 1, 100, -1], [-51, 1, 100, -1],
    [5, -1, 2, -3], [5, 1, -2, -3], [-5, -1, 2, 3],
    [-5, 1, -2, 3], [5, -1, -2, 3], [-5, -1, -2, -3], // |5 / 2| = 2.5
    [0, 1, -2, 0], [5, 0, 2, 0],
    [1, 1000, 3, 333], // 1000/3 = 333 1/3 cents; rounding 1/3 to .33 first gives 330.
    [limit, limit, limit, limit], // L² / L = L, although L² exceeds 2^53.
    [limit, 2, 3, 6_004_799_503_160_661], // 2L / 3 = 6004799503160660 + 2/3.
    [-limit, 2, 3, -6_004_799_503_160_661],
  ])('%s × %s / %s = %s', (value, multiplier, divisor, expected) => {
    expect(multiplyDivide(cents(value), cents(multiplier), cents(divisor))).toBe(expected);
  });

  test('rejects zero divisors and unsafe results', () => {
    expect(() => multiplyDivide(cents(1), cents(1), ZERO)).toThrow('multiplyDivide.divisor');
    // ±L × 2 exceeds the safe range, despite all three inputs being safe.
    expect(() => multiplyDivide(cents(limit), cents(2), cents(1))).toThrow('cents.value');
    expect(() => multiplyDivide(cents(-limit), cents(2), cents(1))).toThrow('cents.value');
  });
});
