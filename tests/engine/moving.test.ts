// Expected amounts are worked from the 2025 forms, never from engine output or return fixtures.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';

type Loose = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };
const slip = (changes: Loose = {}) => ({
  box10: 'SK', box14: '50000.00', box16: null, box16A: null, box18: null, box20: null, box22: '7800.00',
  box24: '0.00', box26: '0.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null,
  box52: null, box55: null, hasOtherBoxesOrCodes: false, ...changes,
});
const entries = (movingExpenses: unknown = null, changes: Loose = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false])),
  t4Slips: [slip()], movingExpenses, ...changes,
});
function estimate(raw = entries()) {
  const answer = calculateReturn(raw, files);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
import { createHash } from 'node:crypto';
test('preserves every line in order for the no-move return at 880da66', () => {
  const lines = estimate(entries(null, { otherDues: { amount: '1000.00', meetsConditions: true } })).result.lines;
  expect(createHash('sha256').update(JSON.stringify(lines)).digest('hex')).toBe('7685f0ce51d7163564029777b9554f22326dd660d7f18ee3df73f4a51b454fe8');
});

const empty = {
  oldHomeToNewWorkKm: '0', newHomeToNewWorkKm: '0', transportationAndStorage: '0.00',
  travel: '0.00', travelAccommodation: '0.00', travelMeals: '0.00', temporaryAccommodation: '0.00',
  temporaryMeals: '0.00', leaseCancellation: '0.00', incidentalCosts: '0.00', vacantHomeCosts: '0.00',
  realEstateCommission: '0.00', sellingLegalFees: '0.00', advertising: '0.00', otherSellingCosts: '0.00',
  buyingLegalFees: '0.00', transferTaxes: '0.00', soldOldHomeBecauseOfMove: false,
  reimbursementNotInIncome: '0.00', newWorkIncome: '0.00', newWorkDeductions: '0.00', meetsConditions: false,
};
const move = (changes: Loose = {}) => ({ ...empty, oldHomeToNewWorkKm: '50.1', newHomeToNewWorkKm: '10.1',
  travel: '1000.00', newWorkIncome: '50000.00', meetsConditions: true, ...changes });
const run = (changes: Loose = {}, other: Loose = {}) => calculateReturn(entries(move(changes), other), files);
const money = (value: string) => ({ kind: 'money', amount: dollars(value) });
function value(answer: ReturnType<typeof estimate>, line: string, form = 'T1') {
  return answer.result.lines.find(l => l.ref.form === form && l.ref.line === line)?.value;
}
test('a zero claim with false answers is the same as none', () => {
  expect(estimate(entries(empty))).toEqual(estimate());
});
test('T1 page 4 and Step 6, including the printed deduction order', () => {
  // 50,000 x 14.5% - 17,600 x 14.5% = 4,698. SK 50,000 x 10.5% - 2,046.56 = 3,203.44.
  // Less 7,800 withheld gives 101.44 owing. Moving saves 1,000 x (14.5% + 10.5%) = 250.
  expect(estimate().outcome).toEqual({ kind: 'balanceOwing', amount: dollars('101.44') });
  const answer = estimate(entries(move()));
  expect(value(answer, '23300')).toEqual(money('1000.00'));
  for (const line of ['23400', '23600', '26000']) expect(value(answer, line)).toEqual(money('49000.00'));
  expect(answer.outcome).toEqual({ kind: 'refund', amount: dollars('148.56') });
  const order = answer.result.lines.filter(l => l.ref.form === 'T1').map(l => l.ref.line);
  expect(order.indexOf('21900')).toBeLessThan(order.indexOf('22215'));
});
test.each([['50', 'unsupported'], ['50.1', 'estimate'], ['50.2', 'estimate'], ['0', 'unsupported']])(
  'line 3, %s minus 10.1 must reach 40 km', (old, status) => {
    const answer = run({ oldHomeToNewWorkKm: old });
    expect(answer.status).toBe(status);
    if (status === 'unsupported') expect(answer).toEqual({ status, reasons: [expect.objectContaining({ code: 'MOVING_DISTANCE' })] });
  });
