import { expect } from 'vitest';
import { moneyAt } from '../../engine/result';
import type { TaxReturn } from '../../engine/return';

// The case supplies the excess from the form. Part 6 transfers the full net
// minimum to T1, not just this excess. SK428 halves the gross difference.
export function expectMinimumTax(answer: TaxReturn, excess?: number) {
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const { result } = answer;
  const row = (n: number, line: string) => moneyAt(result, { form: 'T691', part: 'Part ' + n, line });
  const t1 = (line: string) => moneyAt(result, { form: 'T1', line });
  expect(row(5, '11')).toBeGreaterThan(0);
  if (excess !== undefined) expect(row(5, '11')).toBe(excess);
  expect(row(6, '14')).toBe(row(5, '3'));
  expect(t1('41700')).toBe(row(3, '15') + row(5, '11'));
  expect(t1('41700')).toBe(row(6, '14'));
  expect(moneyAt(result, { form: 'SK428', line: '68' })).toBe(Math.floor((row(7, '1') - row(7, '2') + 1) / 2));
  expect(t1('42800')).toBe(moneyAt(result, { form: 'SK428', line: '82' }));
  const signed = t1('167');
  expect(answer.outcome).toEqual(signed === 0 ? { kind: 'zero' } :
    { kind: signed > 0 ? 'balanceOwing' : 'refund', amount: Math.abs(signed) });
}

export function expectNegativeBasic(answer: TaxReturn) {
  expect(answer).toEqual({ status: 'unsupported', reasons: [{
    code: 'MINIMUM_TAX_NEGATIVE_BASIC', field: 'input', cra: 'Form T691 Part 2 line 7 and T1 line 42900',
    message: 'Your basic federal tax is negative on Form T691 but zero on the return. Ask the CRA which amount to use for Saskatchewan tax and your minimum tax carryover.',
  }] });
}
