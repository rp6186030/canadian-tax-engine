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
  // T691 E (25), page 4. Each of these deductions is copied before
  // the total is halved. Check the whole line in each claim's boundary test.
  for (const [n, source, label] of [
    ['52', '21400', 'Child care expenses (line 21400 of your return)'],
    ['55', '21500', 'Disability supports deduction from line 21500 of your return'],
    ['56', '21900', 'Moving expenses deduction from line 21900 of your return'],
    ['60', '23100', 'Clergy residence deduction from line 23100 of your return'],
    ['62', '25500', 'Northern residents deductions from line 25500 of your return'],
  ] as const) {
    const from = result.lines.find(r => r.ref.form === 'T1' && r.ref.line === source);
    const ref = { form: 'T691', part: 'Part 1', line: n };
    const printed = result.lines.find(r => r.ref.form === ref.form && r.ref.line === n && r.ref.part === ref.part);
    expect(printed).toEqual(from && { ref, label, value: from.value, working: 'T1 line ' + source, basis: [{ kind: 'line', ref: from.ref }] });
  }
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
