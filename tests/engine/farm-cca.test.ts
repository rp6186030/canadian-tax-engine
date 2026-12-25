// Invented amounts, T2042 E (25) pp. 2, 3, 5, 6, 8 and 9. T4002 chapter 4 and rate chart.
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { farmCcaConditionsQuestion, farmCcaHelp } from '../../engine/input/sections/farmCca';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates } from './federal/helpers';

const files = { federal: rates, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(k => [k, false]));
const z = '0.00';
const max = '90071992547409.91';
const farm = { agriPrograms: false, method: 'cash', income: { 9371: '5000.00' }, expenses: {}, inventory: null,
  homeOffice: null, meetsConditions: true };
type Fields = Record<string, unknown>;
const entries = (farmCca: unknown, changes: Fields = {}) => ({ ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6,
  maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true, questions, farming: farm, farmCca, ...changes });
const sale = (proceeds: string, capitalCost = '200.00', sellingExpenses = z) => ({ proceeds, capitalCost, sellingExpenses });
const item = (number = '10', changes: Fields = {}) => ({ class: number, openingUcc: '100.00', additions: z,
  dispositions: [], hasPropertyAtYearEnd: true, claim: null, ...changes });
const group = (classes: unknown[], days = 365, meetsConditions = true) => ({ classes, days, meetsConditions });
const run = (entry: unknown, changes?: Fields) => calculateReturn(entries(entry, changes), files);
function estimate(entry: unknown, changes?: Fields) {
  const a = run(entry, changes);
  if (a.status !== 'estimate') throw new Error(JSON.stringify(a));
  const amount = (line: string, part?: string) => moneyAt(a.result, part ? { form: 'T2042', part, line } : { form: 'T2042', line });
  return { ...a, amount, t1: (line: string) => moneyAt(a.result, { form: 'T1', line }),
    cols: (n: string, ...lines: string[]) => lines.map(l => amount(l, 'Area A, Class ' + n)),
    note: (code: string) => a.checklist.find(n => n.code === code)?.message };
}

test.each([
  ['6', 5500, 1650], ['8', 5500, 3300], ['10', 5500, 4950], ['12', 0, 11000], ['16', 5500, 6600], ['50', 9000, 11000],
] as const)('new or eligible used property in Class %s', (number, adjustment, claim) => {
  // $110 × 1/2, 0 or 9/11. Multiply the increased base by 10%, 20%, 30%, 100%, 40% or 55%.
  const a = estimate(group([item(number, { openingUcc: z, additions: '110.00' })]));
  expect(a.cols(number, '3', '7', '10', '12', '13', '17', '18', '19', '21', '22'))
    .toEqual([11000, 11000, 11000, 11000, 11000, adjustment, 0, 11000 + adjustment, claim, 11000 - claim]);
  expect(a.amount('9936')).toBe(claim);
  expect(a.result.lines.filter(r => r.ref.part === 'Area A, Class ' + number).map(r => r.ref.line))
    .toEqual(['3', '7', '10', '12', '13', '17', '18', '19', '21', '22']);
});

test.each([
  ['99.99', 10001, 1, 3001], ['100.00', 10000, 0, 3000], ['100.01', 9999, 0, 3000],
] as const)('proceeds %s just below, at or above purchases', (proceeds, balance, extra, claim) => {
  // 7 = 100 + 100 - proceeds. 14 = 5 - 100 + 100. 16 = 14. 17 = half the positive difference
  // rounded ($0.005 → $0.01). 18 = max(0, 100 - 100 - proceeds)/2. 21 = 30% of 7 + 17.
  const a = estimate(group([item('10', { additions: '100.00', dispositions: [sale(proceeds)] })]));
  expect(a.cols('10', '5', '7', '14', '16', '17', '18', '19', '21', '22'))
    .toEqual([20000 - balance, balance, 20000 - balance, 20000 - balance, extra, 0, balance + extra, claim, balance - claim]);
});

test('two trade-ins, including selling expenses, keep the full new price and the allowance separate', () => {
  // $60k opening + $90k purchase - ($10k + $21k - $1k) = $120k.
  // Add half of $60k net purchases. $150k × 30% = $45k. UCC $75k.
  const a = estimate(group([item('10', { openingUcc: '60000.00', additions: '90000.00',
    dispositions: [sale('10000.00', '30000.00'), sale('21000.00', '20000.00', '1000.00')] })]),
  { farming: { ...farm, income: { 9371: '50000.00' } } });
  expect(a.cols('10', '3', '5', '7', '14', '16', '17', '18', '19', '21', '22'))
    .toEqual([9000000, 3000000, 12000000, 3000000, 3000000, 3000000, 0, 15000000, 4500000, 7500000]);
  expect([a.amount('9925', 'Area B'), a.amount('9926', 'Area D'), a.t1('14100')]).toEqual([9000000, 3000000, 500000]);
});

test('recapture even with items left, terminal loss only when empty, neither affected by choosing zero', () => {
  // Sale of $100.01 against $100 recaptures one cent. At $99.99 the last cent is deductible only if empty.
  for (const hasPropertyAtYearEnd of [false, true]) for (const claim of [null, z]) {
    for (const [price, net, ucc] of [['99.99', hasPropertyAtYearEnd ? 0 : -1, hasPropertyAtYearEnd ? 1 : 0],
      ['100.00', 0, 0], ['100.01', 1, 0]] as const) {
      const a = estimate(group([item('10', { dispositions: [sale(price)], hasPropertyAtYearEnd, claim })]));
      expect(a.cols('10', '21', '22')).toEqual([0, ucc]);
      expect(a.t1('14100')).toBe(500000 + net);
    }
  }
  // A fully written-off machine sold for $50 brings back all $50 even with no other farm amounts.
  const only = estimate(group([item('8', { openingUcc: z, dispositions: [sale('50.00')], claim: z })]), { farming: { ...farm, income: {} } });
  expect([only.amount('9600'), only.t1('14099'), only.t1('14100')]).toEqual([5000, 5000, 5000]);
  // A scrapped machine closes the $100 pool. The zero disposal must still reach Area D.
  const scrap = estimate(group([item('8', { dispositions: [sale(z)], hasPropertyAtYearEnd: false })]));
  expect([scrap.amount('9926', 'Area D'), scrap.amount('9790'), scrap.t1('14100')]).toEqual([0, 10000, 490000]);
});

test('T2042 9600, 9790 and 9936 reach CPP, the balance and a refund exactly once', () => {
  // $5,000 + ($10 + $50 recapture) - ($40 + $20 terminal) - $500 Class 8 = $4,500.
  // S8 Part 4: ($4,500 - $3,500) × (9.9% + 2%) = $119. No income tax. T1 47600 $150 leaves $31.
  const entry = group([item('10', { dispositions: [sale('150.00')] }),
    item('16', { dispositions: [sale('80.00')], hasPropertyAtYearEnd: false }), item('8', { openingUcc: '2500.00' })]);
  const farming = { ...farm, income: { ...farm.income, 9600: '10.00' }, expenses: { 9790: '40.00' } };
  const a = estimate(entry, { farming });
  expect([a.amount('9600'), a.amount('9790'), a.amount('9936'), a.t1('14099'), a.t1('14100'), a.t1('27'), a.t1('42100')])
    .toEqual([6000, 6000, 50000, 506000, 450000, 450000, 11900]);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
  expect(estimate(entry, { farming, taxInstalments: '150.00' }).outcome).toEqual({ kind: 'refund', amount: 3100 });
});

test('T691 only sees net farm profit, and one cent of minimum tax still stops the estimate', () => {
  // 5000 - 500 = 4500, less $69.50 CPP deduction. Interest minus expenses leaves row 1 at zero.
  // Row 97 = (half of (22100 + 69.50) - 177882) × 20.5%. Row 98 = half of round(16178.50 × 14.5%) = 1172.94.
  const entry = group([item('8', { openingUcc: '2500.00' })]);
  const changes = (noSlip: string, interestExpenses: string) => ({ otherInterest: { noSlip, creditedNotReceived: z, onTaxRefund: z },
    investmentExpenses: { carryingCharges: z, interestExpenses, otherExpenses: z, meetsConditions: true } });
  const draft = createDraft(2025);
  draft.lines.push(...estimate(entry, changes('362707.36', '367137.86')).result.lines);
  expect(checkMinimumTax(draft, rates, false).part1).toMatchObject({ 1: 0, 5: 0, 7: 0, 8: 0, 41: 0, 57: 6950, 97: 117294, 98: 117294, 103: 0 });
  const stop = run(entry, changes('362707.38', '367137.88'));
  expect(stop).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED' }] });
  expect(stop).not.toHaveProperty('outcome');
});

test('no depreciation or sale leaves the complete estimate unchanged, even with false answers', () => {
  const blank = item('8', { openingUcc: z, hasPropertyAtYearEnd: false, claim: z });
  for (const entry of [group([]), group([blank], 365, false), group([item('8', { claim: z })], 365, false)]) {
    expect(run(entry)).toEqual(run(null));
  }
  const parsed = checkInput(entries(group([blank, item('10')])));
  if (parsed.status !== 'supported' || !parsed.input.farmCca) throw new Error('Expected a farm class');
  expect(farmCcaConditionsQuestion(parsed.input.farmCca)).not.toContain('Class 8');
  expect(farmCcaHelp).toContain('Enter the allowance for the old machine as sale proceeds.');
  expect(run(group([item('10', { openingUcc: max, additions: '0.01' })])))
    .toMatchObject({ status: 'invalid', problems: [{ field: 'farmCca.classes[0]' }] });
});
