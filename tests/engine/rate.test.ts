import { describe, expect, test } from 'vitest';
import { type Cents, cents, parseDollars } from '../../engine/money';
import { applyRate, parseRate } from '../../engine/rate';

describe('printed percentages', () => {
  test.each(['14.5', '.5%', '14.%', '-1%', '14.5 %', '', '101%', '100.0001%',
    ' 14.5%', '+1%', '1e1%', '01%', '1%\n'])('rejects %j', text => {
    expect(() => parseRate(text)).toThrow('parseRate.text');
  });

  // Percent means /100; each decimal place adds a factor of 10 to the denominator.
  test.each([
    ['0%', 0n, 100n], ['100%', 100n, 100n], ['14.5%', 145n, 1000n],
    ['83.1933%', 831933n, 1000000n],
    ['0.000000000000000001%', 1n, 100000000000000000000n],
  ] as const)('holds %s exactly', (text, numerator, denominator) => {
    expect(parseRate(text)).toEqual({ text, numerator, denominator });
  });
});

describe('applyRate', () => {
  // CRA proofs quoted in docs/line-map-2025-sk.md §4:
  // 5000-R row 75: $57375 × .145 = $8319.375 -> $8319.38.
  // 5008-C line 7: $53463 × .105 = $5613.615 -> $5613.62.
  test.each([
    ['57375.00', '14.5%', 831_938],
    ['53463.00', '10.5%', 561_362],
  ])('matches the printed proof %s × %s', (dollars, rate, expected) => {
    expect(applyRate(parseDollars(dollars), parseRate(rate))).toBe(expected);
  });

  // At one cent, these rates yield exactly .499999, .500000 and .500001 cents.
  test.each([
    [1, '49.9999%', 0], [1, '50%', 1], [1, '50.0001%', 1],
    [-1, '49.9999%', 0], [-1, '50%', -1], [-1, '50.0001%', -1],
    [3, '50%', 2], [-3, '50%', -2], // ±1.5 cents -> ±2 cents.
    [1_000_000, '83.1933%', 831_933], // 1000000 × 831933/1000000 = 831933.
    [123, '0%', 0], [123, '100%', 123], [0, '100%', 0],
    [9_007_199_254_740_991, '100%', 9_007_199_254_740_991],
    [-9_007_199_254_740_991, '100%', -9_007_199_254_740_991], // ±L × 1 = ±L.
  ])('%s cents at %s gives %s cents', (value, text, expected) => {
    expect(applyRate(cents(value), parseRate(text))).toBe(expected);
  });

  test('reports invalid fields in manually supplied rates', () => {
    expect(() => applyRate(cents(1), { text: 'bad', numerator: 1n, denominator: 0n }))
      .toThrow('applyRate.rate.denominator');
    expect(() => applyRate(cents(1), { text: 'bad', numerator: 1n, denominator: -1n }))
      .toThrow('applyRate.rate.denominator');
    expect(() => applyRate(cents(1), { text: 'bad', numerator: -1n, denominator: 100n }))
      .toThrow('applyRate.rate.numerator');
    expect(() => applyRate(cents(1), { text: 'bad', numerator: 101n, denominator: 100n }))
      .toThrow('applyRate.rate.numerator');
  });
});

test.each([NaN, 0.5, Number.MAX_SAFE_INTEGER + 1])("validates applyRate input %s", n => {
  expect(() => applyRate(n as Cents, parseRate("0%"))).toThrow();
});
test("preserves exact percentage products", () => {
  // 100 * 145/1000 = 14.5, half away from zero.
  expect(applyRate(cents(100), parseRate("14.5%"))).toBe(15);
  // 9007199254740962 * 145/1000 = 1306043891937439.49.
  expect(applyRate(cents(9007199254740962), parseRate("14.5%"))).toBe(1306043891937439);
  expect(Object.isFrozen(parseRate("14.5%"))).toBe(true);
});
