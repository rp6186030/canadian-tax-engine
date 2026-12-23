import { describe, expect, test } from 'vitest';
import {
  type Cents, add, cents, floorAtZero, formatDollars, maxCents, minCents,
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

 test.each([NaN, 0.5, Number.MAX_SAFE_INTEGER + 1])("validates all arithmetic inputs %s", n => {
  const bad = n as Cents;
  const good = cents(1);
  for (const run of [() => add(bad), () => subtract(bad, good), () => subtract(good, bad),
    () => minCents(bad), () => minCents(good, bad), () => maxCents(bad), () => maxCents(good, bad),
    () => floorAtZero(bad), () => multiplyDivide(bad, good, good),
    () => multiplyDivide(good, bad, good), () => multiplyDivide(good, good, bad)]) expect(run).toThrow();
});

test("keeps exact products until the final rounding", () => {
  // Long division: 351897380000 = 7553200 * 46589 + 1345200.
  // 2211800 * 159100 / 7553200 = 46589.178096700... cents; rounding the ratio first gives 46139.
  expect(multiplyDivide(cents(2211800), cents(159100), cents(7553200))).toBe(46589);
  // 944150 / 7553200 = 1/8; 159100/8 = 19887.5 cents.
  expect(multiplyDivide(cents(944150), cents(159100), cents(7553200))).toBe(19888);
  // (2^27-1)(2^27+1)/2 = 2^53 - 0.5; rounding exceeds the safe range.
  expect(() => multiplyDivide(cents(134217727), cents(134217729), cents(2))).toThrow();
  // 100 * 145 / 1000 = 14.5 cents.
  expect(multiplyDivide(cents(100), cents(145), cents(1000))).toBe(15);
  // 9007199254740962 * 145 / 1000 = 1306043891937439.49 cents.
  expect(multiplyDivide(cents(9007199254740962), cents(145), cents(1000))).toBe(1306043891937439);
});
