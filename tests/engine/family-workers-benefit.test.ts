// 5000-S6 E (25). With tips alone, lines 5 and 15 equal pay for a single parent.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { CWB_DEPENDANT_QUESTION } from '../../engine/input/sections/canadaWorkersBenefit';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const zero = '0.00';
const max = '90071992547409.91';
const child = { netIncome: zero, claim: 'none' };
const basic = { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true };
const both = { claimDisabilitySupplement: true };
const spouse = { isEligibleSpouse: true, workingIncome: '5000.00', hasDisabilityTaxCredit: true };
const couple = { maritalStatus: 'married', partner: { netIncome: '5000.00', claimPartnerAmount: false, meetsConditions: false } };
type Fields = Record<string, unknown>;
function run(pay = '14000.00', claim: Fields = {}, extra: Fields = {}) {
  return calculateReturn({
    ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 12, maritalStatus: 'single',
    hasDependants: false, residentOfSaskatchewanAllYear: true, questions, dependentChildren: [child],
    otherEmploymentIncome: { tips: pay, occasionalEarnings: zero, meetsConditions: true },
    canadaWorkersBenefit: { ...basic, hasEligibleDependant: true, ...claim }, ...extra,
  }, files);
}
function estimate(...args: Parameters<typeof run>) {
  const answer = run(...args);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const row = (line: string, form = line.length === 5 && !line.startsWith('381') ? 'T1' : 'Schedule 6') =>
    answer.result.lines.find(r => r.ref.form === form && r.ref.line === line);
  const amount = (line: string) => {
    const value = row(line)?.value;
    return value?.kind === 'money' ? value.amount : null;
  };
  return { ...answer, row, amount };
}

test('page 1 child definition and Step 2 limit on the basic claimant', () => {
  expect(CWB_DEPENDANT_QUESTION.split('\n')).toEqual([
    'Did at least one child meet all these conditions for the Canada workers benefit? If unsure, check with the CRA before answering.',
    '- They were your child or your spouse’s or common-law partner’s child. Include a child in your custody and control who depended entirely on you for support.',
    '- They were under 19 and lived with you on December 31, 2025. If they died after June 30, 2025, they must have lived with you when they died and would have been under 19 on December 31.',
    '- They did not qualify for their own Canada workers benefit for 2025. A child who qualified but chose not to claim it cannot count.',
    'A child you lived with and cared for under a federal, provincial, territorial or Indigenous government kinship or close relationship program can qualify. Payments under the program are allowed unless they were a children’s special allowance for that child.',
    'Only one person can claim the basic benefit for the same child, even with shared custody or if you live together and are not a couple. Agree on who will claim. If you cannot agree, the CRA will decide. Report a disputed claim in the shared custody question.',
  ]);
});

const line = (line: string) => ({ kind: 'line', ref: { form: 'Schedule 6', line } });
const rate = (id: string) => ({ kind: 'rate', id, year: 2025, jurisdiction: 'federal' });
const input = (key: string) => ({ kind: 'input', name: 'canadaWorkersBenefit.' + key });

test.each([true, false])('box 38100 = %s selects the printed bases without a second column', hasEligibleDependant => {
  // $14,000 work gives $2,970 before the basic cap and over $843 before
  // the supplement cap. Neither reduction applies. The child claim is separate.
  const { row, amount, outcome } = estimate('14000.00', { ...both, hasEligibleDependant });
  expect(row('38100')).toEqual({
    ref: { form: 'Schedule 6', line: '38100' }, label: 'Do you have an eligible dependant?',
    value: { kind: 'count', count: hasEligibleDependant ? 1 : 2 },
    working: hasEligibleDependant ? 'Yes, box 1' : 'No, box 2', basis: [input('hasEligibleDependant')],
  });
  const bases = hasEligibleDependant ? [
    ['21', 'familyCwbBasicMaximum', 281300, '$2,813.00'],
    ['24', 'familyCwbBasicReductionBase', 3063900, '$30,639.00'],
    ['36', 'familyCwbDisabilityReductionBase', 4938900, '$49,389.00'],
  ] as const : [
    ['21', 'cwbBasicMaximum', 163300, '$1,633.00'],
    ['24', 'cwbBasicReductionBase', 2685500, '$26,855.00'],
    ['36', 'cwbDisabilityReductionBase', 3774000, '$37,740.00'],
  ] as const;
  for (const [number, id, cents, printed] of bases) {
    expect(row(number)).toEqual({
      ref: { form: 'Schedule 6', line: number }, label: number === '21' ? 'Maximum benefit' : 'Base amount',
      value: { kind: 'money', amount: cents }, working: 'Printed amount: ' + printed, basis: [rate(id), line('38100')],
    });
  }
  for (const n of ['14', '38108', '38110']) expect(row(n)).toBeUndefined();
  for (const n of ['5', '6', '13', '15', '15000']) expect(amount(n)).toBe(1400000);
  expect(outcome).toEqual({ kind: 'refund', amount: hasEligibleDependant ? 365600 : 247600 });
});

test('an ineligible spouse cannot add income or lower the 15% reduction but their advance still counts', () => {
  // Page 4 row 36 = 49,389. Row 39 = 100 x 15% = 15. Row 40 = 843 - 15.
  const { amount } = estimate('49489.00', { ...both,
    partner: { ...spouse, isEligibleSpouse: false, workingIncome: max, advancedBasic: '80.00' } }, couple);
  for (const n of ['38108', '38110', '14', '28']) expect(amount(n)).toBeNull();
  expect(amount('15')).toBe(4948900);
  expect(amount('39')).toBe(1500);
  expect(amount('45300')).toBe(82800);
  expect(amount('41500')).toBe(8000);
});
