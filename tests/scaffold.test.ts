import { expect, test } from 'vitest';

test('BigInt arithmetic preserves integers beyond Number precision', () => {
  expect(9_007_199_254_740_992n + 1n).toBe(9_007_199_254_740_993n);
});
