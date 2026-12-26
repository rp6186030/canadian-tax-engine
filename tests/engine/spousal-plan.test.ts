// Invented examples from T2205, T4RSP, T4RIF, 5000-D1, T1032, T1 and SK428 (25).
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const zero = '0.00';
const partner = { netIncome: '8000.00', claimPartnerAmount: false, meetsConditions: false };
const run = (changes: Fields) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1960, birthMonth: 12, maritalStatus: 'married', partner,
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, ...changes,
}, files);
function estimate(changes: Fields) {
  const result = run(changes);
  if (result.status !== 'estimate') throw new Error(JSON.stringify(result));
  return result;
}
const rsp = (box22: string | null, extra: Fields = {}) => ({ spousal: true, hasOtherAmounts: false, meetsConditions: true, box22, ...extra });
const rif = (box16: string | null, box24: string | null, extra: Fields = {}) =>
  ({ spousal: true, box16, box22: null, box24, box28: null, ...extra });
const plan = (received: Fields | null, extra: Fields = {}) => ({ received, line10: zero, line21: zero, meetsConditions: true, ...extra });
const paid = (contributions2025: string, extra: Fields = {}) => ({ contributions2023: zero, contributions2024: zero, contributions2025, prior: null, ...extra });
const prior = { available2021: '1000.00', available2022: '3000.00', attributed2023: '2000.00', attributed2024: '5000.00' };
const received = paid('2000.00', { contributions2023: '8000.00', contributions2024: '1000.00', prior });
const both = {
  spousalPlan: plan(received, { line10: '200.00', line21: '250.00' }),
  t4rspSlips: [rsp('3000.00', { box16: '50.00', box25: '200.00', box27: '300.00', box30: '700.00' }),
    rsp('1000.00'), rsp('100.00', { spousal: false })],
  t4rifSlips: [rif('6500.00', '5000.00', { box28: '400.00' }), rif('500.00', null), rif('100.00', '50.00', { spousal: false })],
};
const t1 = (line: string) => ({ form: 'T1' as const, line });
const form = (line: string) => ({ form: 'T2205' as const, line });
const credit = { form: '5000-D1' as const, part: 'Line 31400 worksheet', line: '8' };
const source = (name: string) => ({ kind: 'input', name });
const row = (line: string) => ({ kind: 'line', ref: form(line) });
const confirmed = source('spousalPlan.meetsConditions');
const scope = source('questions.spousalPlanIncome');
const age = [source('birthYear'), { kind: 'rate', jurisdiction: 'federal', year: 2025, id: 'seniorLatestBirthDate' }, source('pensionFromSpouseDeath')];

test('both roles, more than one plan, minimum and ordinary slips, Schedule 7 and all withholding', () => {
  // In 2023 use 1,000 from each older year. In 2024 use the remaining 2,000 from
  // 2022 and 3,000 from 2023. Of 11,000 less 3,000, use 4,000 for RRSPs first,
  // then 4,000 of the 5,000 RRIF excess. Keep 7,000 - 4,000, plus ordinary and
  // copied amounts. Below the basic credits, refund 700 + 400.
  const { result, outcome } = estimate(both);
  expect(moneyAt(result, t1('12900'))).toBe(35000);
  expect(moneyAt(result, t1('11500'))).toBe(335000);
  expect(moneyAt(result, t1('15000'))).toBe(370000);
  expect(moneyAt(result, credit)).toBe(340000);
  expect(moneyAt(result, t1('31400'))).toBe(200000);
  expect(moneyAt(result, { form: 'SK428', line: '58360' })).toBe(100000);
  expect(moneyAt(result, { form: 'S7', part: 'Part E', line: '24700' })).toBe(30000);
  expect(moneyAt(result, { form: 'S7', part: 'Part E', line: '26300' })).toBe(20000);
  expect(moneyAt(result, t1('43700'))).toBe(110000);
  expect(outcome).toEqual({ kind: 'refund', amount: 110000 });
  expect(result.lines).toContainEqual({ ref: t1('11500'), label: 'Other pensions and superannuation',
    value: { kind: 'money', amount: 335000 }, working: '$100.00 + T2205 line 22 ($3,000.00) + Partner’s T2205 line 21 ($250.00)',
    basis: [source('t4rifSlips[2].box16'), row('22'), source('spousalPlan.line21'), confirmed, scope, ...age] });
  expect(result.lines).toContainEqual({ ref: t1('12900'), label: 'Registered retirement savings plan (RRSP) income (from all T4RSP slips)',
    value: { kind: 'money', amount: 35000 }, working: '$50.00 + $100.00 + Partner’s T2205 line 10 ($200.00)',
    basis: [source('t4rspSlips[0].box16'), source('t4rspSlips[2].box22'), source('spousalPlan.line10'), confirmed, scope] });
});

test('T2205 page 2 example uses only the 2023 part of the previous withdrawal on line 7', () => {
  // 2024 used 3,000 from 2022, then 2,000 from 2023. 8,000 - 2,000 > 4,000.
  const history = { ...prior, available2021: zero, attributed2023: zero };
  const { result } = estimate({ t4rspSlips: [rsp('4000.00')], spousalPlan: plan(paid(zero, { contributions2023: '8000.00', prior: history })) });
  expect(result.lines.filter(l => l.ref.form === 'T2205').map(l => [l.ref.line, l.value])).toEqual(
    [['1', 400000], ['3', 400000], ['5', 400000], ['6', 800000], ['7', 200000], ['8', 600000], ['9', 400000], ['10', 400000], ['11', 0]]
      .map(([line, amount]) => [line, { kind: 'money', amount }]));
  expect(result.lines.some(l => l.ref.line === '12900')).toBe(false);
  expect(moneyAt(result, t1('15000'))).toBe(0);
});

test('T691 refuses even one cent of minimum tax with a shared RRSP and RRIF', () => {
  // Before 65: $600 employer pension, $400 RRSP fully attributed and $400 RRIF
  // retained. Add half the gain rounded up. T1 20,081.25 + 26% above 114,750
  // less 14.5% of (16,129 + 600). T691 20.5% of (full gain + 1,000 - 177,882)
  // less half of 2,425.71. At .85 both give 32,374.51, at .86 T691 adds a cent.
  const sample = (box18: string) => ({ birthYear: 1961, t4aSlips: [{ box016: '600.00', hasOtherBoxes: false }],
    t4rspSlips: [rsp('400.00')], t4rifSlips: [rif('400.00', '200.00', { box28: '40.00' })],
    spousalPlan: plan(paid('400.00')), t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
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
