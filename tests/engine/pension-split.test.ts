// Invented 2025 cases. T1032 E (25), 5000-R, 5000-D1, SK428, Schedule 9 and T691.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const zero = '0.00';
const run = (changes: Fields) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1961, birthMonth: 12, maritalStatus: 'married',
  partner: { netIncome: '35000.00', claimPartnerAmount: false, meetsConditions: false },
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, ...changes,
}, files);
function estimate(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return { ...answer, amount: (line: string, form: FormId = 'T1') => moneyAt(answer.result, { form, line }) };
}
const give = (splitAmount: string, monthsTogether = 12) => ({ role: 'transferring', splitAmount, monthsTogether, meetsConditions: true });
const receive = (splitAmount: string, taxDeducted = zero, pensionAmountFromSplit = splitAmount) =>
  ({ role: 'receiving', splitAmount, taxDeducted, pensionAmountFromSplit, meetsConditions: true });
const pension = (box016: string, other: Fields = {}) => ({ box016, hasOtherBoxes: false, ...other });
const rrsp = (other: Fields) => ({ hasOtherAmounts: false, meetsConditions: true, ...other });

// Step 2 rounds line 18 to cents and then line 21. $0.01 × 6/12 gives $0.01,
// and half of that rounds to $0.01. The full year skips line 18.
test.each([
  [12, '4000.01', '2000.01', '2000.02', '$2,000.01'],
  [6, '4000.00', '1000.00', '1000.01', '$1,000.00'],
  [6, '0.01', '0.01', '0.02', '$0.01'],
  [1, '1200.00', '50.00', '50.01', '$50.00'],
  [1, '0.05', zero, '0.01', '$0.00'],
  [12, zero, zero, '0.01', '$0.00'],
] as const)('maximum and one cent above, %i months on %s', (months, income, limit, above, shown) => {
  const entry = (amount: string) => ({ t4aSlips: [pension(income)], pensionSplit: give(amount, months) });
  const answer = estimate(entry(limit));
  if (limit !== zero) {
    expect(answer.amount('21', 'T1032')).toBe(Number(limit.replace('.', '')));
    expect(answer.amount('21000')).toBe(answer.amount('21', 'T1032'));
  }
  expect(run(entry(above))).toEqual({ status: 'invalid', problems: [{ field: 'pensionSplit.splitAmount',
    message: `The most you can split on Form T1032, line 21, is ${shown}. Check the eligible pension income and months.` }] });
});

// T1032 page 3. Line 31 is 11500 less 1,000. Line 34 is 32 plus 1,000.
// Apply the two printed ceilings only AFTER adjusting the pension credit base.
test.each([
  ['1999.99', '2999.99', '999.99', 199999, 100000],
  ['2000.00', '3000.00', '1000.00', 200000, 100000],
  ['2000.01', '3000.01', '1000.01', 200000, 100000],
] as const)('both sides of the $2,000 limit, base %s', (base, before, other, credit, provincial) => {
  for (const [income, election, row] of [[before, give('1000.00'), '31'], [other, receive('1000.00'), '34']] as const) {
    const { amount } = estimate({ t4aSlips: [pension(income)], pensionSplit: election });
    expect(amount(row, 'T1032')).toBe(Number(base.replace('.', '')));
    expect(amount('31400')).toBe(credit);
    expect(amount('58360', 'SK428')).toBe(provincial);
    expect(amount('43700')).toBe(0);
  }
});

test('under 65 receiving only a senior’s RRIF split, no pension credit under Step 4 note 1', () => {
  // Removing the entire RRIF leaves zero qualifying income. Line 36 is copied
  // ($400 tax × $1,000 / $4,000). Income below the basic amounts refunds all $100.
  const { amount, outcome } = estimate({ maritalStatus: 'commonLaw', pensionSplit: receive('1000.00', '100.00', zero) });
  expect([amount('11600'), amount('15000'), amount('23600'), amount('31400'), amount('58360', 'SK428')])
    .toEqual([100000, 100000, 100000, 0, 0]);
  expect(outcome).toEqual({ kind: 'refund', amount: 10000 });
});

test.each(['transferring', 'receiving'])('T691 Part 5 line 11 goes from zero to one cent, %s', role => {
  // Either side leaves $600 eligible + $400 other income + half the gain.
  // T1 20,081.25 + 26% of (171,361.43 - 114,750) less 14.5% of (16,129 + 600)
  // = 32,374.51. T691 20.5% of (gain + 1,000 - 177,882) less half of 2,425.71
  // rounded at rows 97 and 98 gives 32,374.51 then 32,374.52.
  const giving = role === 'transferring';
  const sample = (box18: string) => ({
    t4aSlips: [pension(giving ? '800.00' : '400.00', { box022: '100.00' })],
    pensionSplit: giving ? give('200.00') : receive('200.00', '25.00'),
    t4rspSlips: [rrsp({ box22: '400.00' })], t5Slips: [{ box18, hasOtherBoxesOrCodes: false }],
  });
  const draft = createDraft(2025);
  draft.lines.push(...estimate(sample('340722.85')).result.lines);
  const check = checkMinimumTax(draft, files.federal, false);
  expect(check.part1).toMatchObject({ 1: 17136143, 98: 121286, 103: 3237451 });
  expect(check.part2).toMatchObject({ 1: 3480022, 2: 242571 });
  expect(check.part3[15]).toBe(3237451);
  expect(check.part5[11]).toBe(0);
  expect(run(sample('340722.86'))).toEqual({ status: 'unsupported', reasons: [{
    code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
  }] });
});
