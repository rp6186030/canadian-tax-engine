import { describe, expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { NO_ENTRIES } from '../../engine/input/sections';
import { QUESTIONS } from '../../engine/input/scope';
import { OUT_OF_SCOPE_BOXES } from '../../engine/input/sections/t4';
import { T4_MEDICAL_REMINDERS } from '../../engine/input/t4-medical';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const slip = (extra = {}) => ({ box10: 'SK', box14: '10000.00', box16: null, box16A: null,
  box18: null, box20: null, box22: null, box24: '0.00', box26: '0.00',
  box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null,
  hasOtherBoxesOrCodes: false, ...extra });
const claim = (expenses: string) => ({ expenses, meetsConditions: true, attendantOrFacilityCare: false, wageLossPlanIncome: false });
function raw(slips: unknown[] = [slip()], medicalExpenses: unknown = null) {
  return { taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
    residentOfSaskatchewanAllYear: true, ...NO_ENTRIES,
    questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])), t4Slips: slips, medicalExpenses };
}
function estimate(slips = [slip()], medicalExpenses: unknown = null) {
  const result = calculateReturn(raw(slips, medicalExpenses), files);
  expect(result.status).toBe('estimate');
  if (result.status !== 'estimate') throw new Error('Expected estimate');
  return result;
}
const reminder = (answer: ReturnType<typeof estimate>) => answer.checklist.filter(item => item.code === 'T4_MEDICAL_PREMIUMS');

describe('T4 box 85 is reminder-only', () => {
  test.each([{}, { box85: null }, { box85: '0.00' }])('omitted, blank and zero change nothing: %j', extra => {
    for (const medical of [null, claim('7000.00'), { ...claim('0.00'), meetsConditions: false }]) {
      expect(estimate([slip(extra)], medical)).toEqual(estimate([slip()], medical));
    }
  });
  test.each([
    [null, 'noClaim'], [{ ...claim('0.00'), meetsConditions: false }, 'noClaim'],
    [claim('699.99'), 'below'], [claim('700.00'), 'claim'], [claim('700.01'), 'claim'],
  ] as const)('a valid box 85 never changes lines or outcome: %#', (medical, kind) => {
    const before = estimate([slip()], medical);
    const after = estimate([slip({ box85: '700.00' })], medical);
    expect(after.result).toEqual(before.result);
    expect(after.outcome).toEqual(before.outcome);
    expect(after.checklist.filter(item => item.code !== 'T4_MEDICAL_PREMIUMS')).toEqual(before.checklist);
    expect(reminder(after)).toEqual([{ code: 'T4_MEDICAL_PREMIUMS', field: 'medicalExpenses.expenses', cra: null, message: T4_MEDICAL_REMINDERS[kind] }]);
    expect(JSON.stringify(reminder(after))).not.toContain('700.00');
    expect(JSON.stringify(reminder(after))).not.toContain('699.99');
    expect(JSON.stringify(reminder(after))).not.toContain('700.01');
  });
  test('two slips are compared together and yield one reminder', () => {
    const after = estimate([slip({ box85: '400.00' }), slip({ box85: '300.00' })], claim('600.00'));
    const before = estimate([slip(), slip()], claim('600.00'));
    expect(after.result).toEqual(before.result); expect(after.outcome).toEqual(before.outcome);
    expect(reminder(after).map(item => item.message)).toEqual([T4_MEDICAL_REMINDERS.below]);
  });
  test('the exact safe total is accepted without changing any line', () => {
    const after = estimate([slip({ box85: '90071992547409.90' }), slip({ box85: '0.01' })]);
    expect(after.result).toEqual(estimate([slip(), slip()]).result);
    expect(reminder(after)).toHaveLength(1);
  });
  test('an oversized combined total is a fixed field error, not a crash', () => {
    const answer = calculateReturn(raw([slip({ box85: '90071992547409.91' }), slip({ box85: '0.01' })]), files);
    expect(answer).toEqual({ status: 'invalid', problems: [{ field: 't4Slips[1].box85', message: 'The total of the T4 box 85 amounts is too large. Check the amounts.' }] });
    expect(JSON.stringify(answer)).not.toContain('90071992547409');
    expect(JSON.stringify(answer)).not.toContain('0.01');
  });
  test.each(['-1.00', '90071992547409.92', 'private-value', 9876, true])('bad individual amounts remain private: %s', value => {
    const answer = calculateReturn(raw([slip({ box85: value })]), files);
    expect(answer.status).toBe('invalid'); expect(JSON.stringify(answer)).not.toContain(String(value));
  });
  test('every other refused T4 box is still refused', () => {
    expect(Object.keys(OUT_OF_SCOPE_BOXES)).toEqual([
      'box17', 'box17A', 'box39', 'box41', 'box42', 'box43', 'box66', 'box67', 'box69', 'box71',
      'box74', 'box75', 'box77', 'box78', 'box79', 'box80', 'box81', 'box82', 'box83', 'box87', 'box88', 'box91', 'box92', 'box94', 'box95',
    ]);
    for (const box of [...Object.keys(OUT_OF_SCOPE_BOXES), 'box55']) {
      expect(calculateReturn(raw([slip({ [box]: '1.00', box85: '700.00' })]), files).status).toBe('unsupported');
    }
  });
  test('the full reminders preserve eligibility, the selected period and counting once', () => {
    expect(T4_MEDICAL_REMINDERS).toEqual({
      noClaim: 'Your T4 box 85 premiums may be eligible medical expenses if they were paid to a private health services plan. Check the CRA eligibility rules and your selected 12-month period. If eligible, include them in your medical expense total, once. They are not added automatically.',
      claim: 'Your T4 box 85 premiums may be eligible medical expenses if they were paid to a private health services plan. Check the CRA eligibility rules and your selected 12-month period. Check that eligible premiums are included in your medical expense total, once. They are not added automatically.',
      below: 'Your medical expense total is less than the total in box 85 of your T4 slips. Your T4 box 85 premiums may be eligible medical expenses if they were paid to a private health services plan. Check the CRA eligibility rules and your selected 12-month period. Check that eligible premiums are included in your medical expense total, once. They are not added automatically.',
    });
  });
});
