// Invented cases worked from Schedule 3, T1, SK428 and T691 E (25). No return fixtures.
import { describe, expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax, T691_T1_LINES } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';
import type { ResultLine } from '../../engine/result';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
const entries = (capitalGains: unknown, changes = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, capitalGains, ...changes,
});
const sale = (proceeds = '0.00', adjustedCostBase = '0.00', outlaysAndExpenses = '0.00', type = 'shares') =>
  ({ type, proceeds, adjustedCostBase, outlaysAndExpenses });
const claim = (...dispositions: unknown[]) => ({ dispositions, meetsConditions: true });
const t5 = (box18: unknown, changes = {}) => ({ box18, hasOtherBoxesOrCodes: false, ...changes });
const run = (value: unknown, changes = {}) => calculateReturn(entries(value, changes), files);
function estimate(value: unknown, changes = {}) {
  const answer = run(value, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const row = (lines: readonly ResultLine[], line: string, form = 'T1') =>
  lines.find(r => r.ref.form === form && r.ref.line === line);
const money = (amount: string) => ({ kind: 'money', amount: dollars(amount) });
const input = (name: string) => ({ kind: 'input', name });
const ref = (line: string) => ({ form: 'Schedule 3', line });
const from = (line: string) => ({ kind: 'line', ref: ref(line) });
const schedule = (line: string, label: string, amount: string, working: string, ...basis: unknown[]) =>
  ({ ref: ref(line), label, value: money(amount), working, basis });
const proceeds = (i: number) => [input(`capitalGains.dispositions[${i}].type`), input(`capitalGains.dispositions[${i}].proceeds`)];
const costs = (i: number) => [input(`capitalGains.dispositions[${i}].adjustedCostBase`), input(`capitalGains.dispositions[${i}].outlaysAndExpenses`)];
const totalLabel = 'Total gains or losses of qualified properties and other properties';
const finalLabel = 'Total taxable capital gains or net capital losses for 2025';
const rate = { kind: 'rate', jurisdiction: 'federal', year: 2025, id: 'capitalGainsInclusionRate' };

describe('Schedule 3, pages 3 and 4', () => {
  test('every amount, printed label, working and source, including repeated dispositions and slips', () => {
    // Part 3 col. 5: shares 77 - .10, bonds -55, crypto 16.95. Line 11 = 38.85.
    // Part 4 adds box 18 twice (10 + .05). Part 5: 48.90 x 50% = 24.45.
    const { lines } = estimate(claim(sale('100.01', '22.01', '1.00'), sale('50.00', '100.00', '5.00', 'bonds'),
      sale('20.00', '3.00', '0.05', 'crypto'), sale('0.50', '0.60')),
    { t5Slips: [t5('10.00'), t5(null), t5('0.05')] }).result;
    expect(lines.filter(r => r.ref.form === 'Schedule 3' || r.ref.line === '12700')).toEqual([
      schedule('13199', 'Total proceeds of disposition', '100.51', '$100.01 + $0.50', ...proceeds(0), ...proceeds(3)),
      schedule('13200', 'Total gain or loss', '76.90', '$100.01 minus $22.01 minus $1.00 = $77.00. $0.50 minus $0.60 minus $0.00 = -$0.10', from('13199'), ...costs(0), ...costs(3)),
      schedule('15199', 'Total proceeds of disposition', '50.00', '$50.00', ...proceeds(1)),
      schedule('15300', 'Total gain or loss', '-55.00', '$50.00 minus $100.00 minus $5.00 = -$55.00', from('15199'), ...costs(1)),
      schedule('15200', 'Total proceeds of disposition', '20.00', '$20.00', ...proceeds(2)),
      schedule('15301', 'Total gain or loss', '16.95', '$20.00 minus $3.00 minus $0.05 = $16.95', from('15200'), ...costs(2)),
      schedule('11', totalLabel, '38.85', '$76.90 + -$55.00 + $16.95. Any other line in this total is blank', from('13200'), from('15300'), from('15301')),
      schedule('12', 'Amount from line 11 of the previous page', '38.85', 'Line 11', from('11')),
      schedule('14', 'Line 12 minus line 13', '38.85', 'Line 12. Line 13 is blank', from('12')),
      schedule('17400', 'Capital gains or losses from your T5, T5013, and T4PS slips', '10.05',
        'T5 box 18 amounts: $10.00 + $0.05', input('t5Slips[0].box18'), input('t5Slips[2].box18')),
      schedule('17', 'Add lines 14 to 16.', '48.90', '$38.85 + $10.05. Any other line in this total is blank', from('14'), from('17400')),
      schedule('19100', 'Total gains or losses before reserves: line 17 minus line 18', '48.90', 'Line 17. Line 18 is blank', from('17')),
      schedule('19700', 'Total capital gains or losses', '48.90', 'Line 19. Line 20 is blank', from('19100')),
      schedule('22', 'Amount from line 21 above', '48.90', 'Line 19700', from('19700')),
      schedule('24', 'Line 22 multiplied by the percentage from line 23', '24.45', '$48.90 times 50%', from('22'), rate),
      schedule('19900', finalLabel, '24.45', 'Line 24. Line 25 is blank.', from('24')),
      { ref: { form: 'T1', line: '12700' }, label: 'Taxable capital gains (complete Schedule 3)', value: money('24.45'),
        working: 'Schedule 3, line 19900', basis: [from('19900')] },
    ]);
    for (const line of ['15000', '23400', '23600', '26000']) expect(row(lines, line)?.value).toEqual(money('24.45'));
    for (const line of ['12000', '12010', '12100', '40425']) expect(row(lines, line)).toBeUndefined();
  });

  test('T5 alone, alongside interest and ordinary dividends, uses box 18 exactly once', () => {
    // $115 taxable dividend + $3 interest + ($6.01 x 50%) = $121.01.
    const { lines } = estimate(null, { t5Slips: [t5('6.01', { box10: '100.00', box11: '115.00', box12: '10.38', box13: '3.00' })] }).result;
    expect(row(lines, '11', 'Schedule 3')).toEqual(schedule('11', totalLabel, '0.00', 'No dispositions entered, so zero', input('capitalGains')));
    expect(row(lines, '15000')?.value).toEqual(money('121.01'));
    expect(row(lines, '40425')?.value).toEqual(money('10.38'));
  });

  test('negative and zero line 19900 leave 12700 blank without reducing other income', () => {
    // Loss $1.01 x 50% rounds to -$0.51. A $1.01 box 18 cancels the loss before inclusion.
    const loss = claim(sale('0.00', '1.00', '0.01'));
    const { lines } = estimate(loss, { t5Slips: [t5(null, { box13: '3.00' })] }).result;
    expect(row(lines, '11', 'Schedule 3')).toEqual(schedule('11', totalLabel, '-1.01', 'Line 13200. Any other line in this total is blank', from('13200')));
    expect(row(lines, '17', 'Schedule 3')).toEqual(schedule('17', 'Add lines 14 to 16.', '-1.01', 'Line 14. Any other line in this total is blank', from('14')));
    expect(row(lines, '19900', 'Schedule 3')).toEqual(schedule('19900', finalLabel, '-0.51',
      'Line 24. Line 25 is blank. Your net capital loss is not deducted in 2025. You can carry it forward indefinitely against future taxable capital gains. To apply it against taxable capital gains in 2022, 2023 or 2024, complete Form T1A.', from('24')));
    const zero = estimate(loss, { t5Slips: [t5('1.01', { box13: '3.00' })] }).result.lines;
    expect(row(zero, '19900', 'Schedule 3')).toEqual(schedule('19900', finalLabel, '0.00',
      'Line 24. Line 25 is blank. There is no taxable gain or net capital loss for 2025.', from('24')));
    for (const result of [lines, zero]) {
      expect(row(result, '12700')).toBeUndefined();
      expect(row(result, '15000')?.value).toEqual(money('3.00'));
    }
  });
});

function minimum(lines: readonly ResultLine[]) {
  const draft = createDraft(2025);
  draft.lines.push(...lines);
  return checkMinimumTax(draft, files.federal, false);
}

describe('Form T691 E (25)', () => {
  // 19700 minus 12700. Odd cents are already rounded on 12700. For a loss show
  // the magnitude on 22 but use zero on 23 as directed at row 15.
  test.each([
    ['0.00', '0.01', '-0.01', '0.00', '0.01', '0.00'],
    ['0.01', '0.01', '0.00', '0.00', '0.00', '0.00'],
    ['0.02', '0.01', '0.01', '0.01', '0.00', '0.00'],
    ['0.03', '0.01', '0.02', '0.01', '0.01', '0.01'],
    ['0.04', '0.01', '0.03', '0.02', '0.01', '0.01'],
  ])('proceeds %s and cost %s', (p, c, gross, taxable, difference, added) => {
    const { lines } = estimate(claim(sale(p, c))).result;
    expect(T691_T1_LINES['12700']).toBe('used');
    expect(minimum(lines).part1).toMatchObject({
      1: dollars(taxable), 15: dollars(gross), 16: 0, 17: 0, 18: 0, 19: 0, 20: dollars(gross),
      21: dollars(taxable), 22: dollars(difference), 23: dollars(added),
      27: dollars(taxable) + dollars(added), 81: dollars(taxable) + dollars(added), 82: dollars(taxable) + dollars(added),
    });
  });

  // T1 p5 column 3: $20,081.25 + 26% of (12700 - $114,750). Less $16,129 x 14.5%
  // = $2,338.71. T691: 20.5% of (19700 - $177,882) less $1,169.36 (half the credit).
  // Regular vs minimum: .39 gives 32,181.56 vs 32,181.55, .53 gives 32,181.58 each,
  // .54 gives 32,181.58 vs 32,181.59. Part 5 line 11 must refuse even one cent.
  test.each([
    ['340569.39', '170284.70', '32181.56', '32181.55'],
    ['340569.53', '170284.77', '32181.58', '32181.58'],
  ])('gain %s is still supported', (gain, taxable, regular, amt) => {
    const { lines } = estimate(claim(sale(gain))).result;
    expect(row(lines, '12700')?.value).toEqual(money(taxable));
    const check = minimum(lines);
    expect(check.part1[103]).toBe(dollars(amt));
    expect(check.part3[15]).toBe(dollars(regular));
    expect(check.part5[11]).toBe(0);
  });
  test('one cent owed gives only the refusal, including for T5 alone', () => {
    for (const answer of [run(claim(sale('340569.54'))), run(null, { t5Slips: [t5('340569.54')] })]) {
      expect(answer).toEqual({ status: 'unsupported', reasons: [{
        code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
        message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
      }] });
    }
  });
});

describe('income effects', () => {
  // T1: 30,000 x 14.5% - 2,338.71 = 2,011.29. SK428: 30,000 x 10.5% -
  // round(19,491 x 10.5%) = 1,103.44. T1 row 167 = 3,114.73 less any instalments.
  test('a gain changes the balance or refund', () => {
    const gain = claim(sale('60000.00'));
    expect(estimate(gain).outcome).toEqual({ kind: 'balanceOwing', amount: dollars('3114.73') });
    expect(estimate(gain, { taxInstalments: '4000.00' }).outcome).toEqual({ kind: 'refund', amount: dollars('885.27') });
  });
  test('Schedule 6 increases adjusted income only', () => {
    // Working income 20,000 gives the $1,633 maximum. Net 30,000 reduces it by
    // 15% x (30,000 - 26,855) = 471.75. Line 45300 = 1,161.25.
    const { lines } = estimate(claim(sale('20000.00')), {
      t4Slips: [{ box10: 'SK', box14: '20000.00', box16: null, box16A: null, box18: null, box20: null,
        box22: null, box24: '0.00', box26: '0.00', box28: { cppQpp: false, ei: false, ppip: false },
        box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false }],
      canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true,
        advancedBasic: '0.00', advancedDisability: '0.00' },
    }).result;
    expect(row(lines, '5', 'Schedule 6')?.value).toEqual(money('20000.00'));
    expect(row(lines, '15', 'Schedule 6')?.value).toEqual(money('30000.00'));
    expect(row(lines, '45300')?.value).toEqual(money('1161.25'));
  });
  test('medical and donation limits use the included amount', () => {
    // 3% x 30,000 is $900, below both ceilings. Schedule 9 row 9 = 75% x 30,000.
    const { lines } = estimate(claim(sale('60000.00')), {
      medicalExpenses: { expenses: '1000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false },
      donations: { charities: '25000.00', governments: '0.00', foreignUniversities: '0.00', unitedNationsAndForeignCharities: '0.00',
        ecologicalAndCultural: '0.00', ecologicalFeb2014To2015: '0.00' },
    }).result;
    expect(row(lines, '33200')?.value).toEqual(money('100.00'));
    expect(row(lines, '58769', 'SK428')?.value).toEqual(money('100.00'));
    expect(row(lines, '34000', 'Schedule 9')?.value).toEqual(money('22500.00'));
  });
  test('5000-D1 page 3 phases out the basic personal amount', () => {
    // 177,882 + (75,532 / 2) = 215,648. Half of the $1,591 supplement remains.
    const { lines } = estimate(claim(sale('75532.00')), { t5Slips: [t5(null, { box13: '177882.00' })] }).result;
    expect(row(lines, '30000')?.value).toEqual(money('15333.50'));
  });
});
