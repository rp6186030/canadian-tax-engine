// Invented cases worked from Schedule 3, T1, SK428 and T691 E (25). No return fixtures.
import { describe, expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax, T691_T1_LINES } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { CAPITAL_GAINS_QUESTION } from '../../engine/input/sections/capitalGains';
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

  test('row 24 reads the supplied rate once after netting dispositions and box 18', () => {
    // Deliberately altered test data: (3 cents - 2 cents + 5 cents) x 25% = 1.5 cents, rounded to 2.
    const changed = structuredClone(federal);
    changed.values.capitalGainsInclusionRate.rate = '25%';
    const answer = calculateReturn(entries(claim(sale('0.03'), sale('0.00', '0.02')), { t5Slips: [t5('0.05')] }),
      { ...files, federal: parseRateFile(changed) });
    if (answer.status !== 'estimate') throw new Error(answer.status);
    expect(row(answer.result.lines, '24', 'Schedule 3')).toEqual(schedule('24', 'Line 22 multiplied by the percentage from line 23',
      '0.02', '$0.06 times 25%', from('22'), rate));
    expect(row(answer.result.lines, '12700')?.value).toEqual(money('0.02'));
  });

  test('T5 alone, alongside interest and ordinary dividends, uses box 18 exactly once', () => {
    // $115 taxable dividend + $3 interest + ($6.01 x 50%) = $121.01.
    const { lines } = estimate(null, { t5Slips: [t5('6.01', { box10: '100.00', box11: '115.00', box12: '10.38', box13: '3.00' })] }).result;
    expect(row(lines, '11', 'Schedule 3')).toEqual(schedule('11', totalLabel, '0.00', 'No dispositions entered, so zero', input('capitalGains')));
    expect(row(lines, '15000')?.value).toEqual(money('121.01'));
    expect(row(lines, '40425')?.value).toEqual(money('10.38'));
  });

  test('the checklist points to a loss only when the final Schedule 3 line is negative', () => {
    // Schedule 3 page 4: 3 cents lost less 2 cents from T5 box 18 leaves a 1-cent
    // loss before inclusion, or a 1-cent net loss after rounding. A third cent cancels it.
    const loss = claim(sale('0.00', '0.03'));
    const notes = (claim: unknown, changes = {}) => estimate(claim, changes).checklist.filter(item => item.code === 'NET_CAPITAL_LOSS');
    expect(notes(loss, { t5Slips: [t5('0.02')] })).toEqual([{
      code: 'NET_CAPITAL_LOSS', cra: 'Schedule 3 line 19900', field: null,
      message: 'You can carry the net capital loss on Schedule 3 line 19900 forward indefinitely against future taxable capital gains.',
    }]);
    expect(notes(loss, { t5Slips: [t5('0.03')] })).toEqual([]);
    expect(notes(loss, { t5Slips: [t5('0.04')] })).toEqual([]);
    expect(notes(null)).toEqual([]);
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

describe('entries and refusals', () => {
  test('none, an empty list and a zero placeholder with no confirmation do nothing', () => {
    const empty = estimate(null);
    for (const value of [claim(), { dispositions: [], meetsConditions: false }, { dispositions: [sale()], meetsConditions: false }]) {
      expect(estimate(value)).toEqual(empty);
    }
    for (const box18 of [undefined, null]) expect(estimate(null, { t5Slips: [t5(box18)] })).toEqual(empty);
    expect(row(estimate(claim(sale())).result.lines, '13200', 'Schedule 3')?.value).toEqual(money('0.00'));
    expect(row(estimate(null, { t5Slips: [t5('0.00')] }).result.lines, '17400', 'Schedule 3')?.value).toEqual(money('0.00'));
  });

  test('each nonzero column needs confirmation, including a break-even disposition', () => {
    for (const d of [sale('0.01'), sale('0.00', '0.01'), sale('0.00', '0.00', '0.01'), sale('1.00', '1.00')]) {
      expect(run({ dispositions: [d], meetsConditions: false })).toEqual({ status: 'unsupported', reasons: [{
        field: 'capitalGains.meetsConditions', code: 'CAPITAL_GAINS_CONDITIONS_NOT_MET', cra: 'Schedule 3, Part 3',
        message: 'Check the disposition conditions and adjusted cost base with the CRA. An estimate needs all applicable conditions to be confirmed.',
      }] });
    }
  });

  const secret = 'private-test-only';
  const bad = (value: unknown, field: string, changes = {}) => {
    const answer = run(value, changes);
    expect(answer).toEqual({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
    expect(JSON.stringify(answer)).not.toContain(secret);
  };
  test('missing, sparse, unrecognized and malformed entries do not leak values or field names', () => {
    bad(undefined, 'capitalGains');
    bad([], 'capitalGains');
    bad({ ...claim(), [secret]: true }, 'capitalGains');
    bad({ dispositions: [] }, 'capitalGains.meetsConditions');
    bad({ ...claim(), meetsConditions: secret }, 'capitalGains.meetsConditions');
    bad({ meetsConditions: true }, 'capitalGains.dispositions');
    bad({ ...claim(), dispositions: secret }, 'capitalGains.dispositions');
    bad({ ...claim(), dispositions: Array(1) }, 'capitalGains.dispositions[0]');
    bad(claim(null), 'capitalGains.dispositions[0]');
    bad(claim({ ...sale(), [secret]: secret }), 'capitalGains.dispositions[0]');
    bad(claim({ ...sale(), type: secret }), 'capitalGains.dispositions[0].type');
    bad(claim({ ...sale(), type: undefined }), 'capitalGains.dispositions[0].type');
    for (const key of ['proceeds', 'adjustedCostBase', 'outlaysAndExpenses']) {
      for (const amount of [undefined, null, secret, 0, '-0.01', '1.001', '90071992547409.92']) {
        bad(claim(sale(), { ...sale(), [key]: amount }), 'capitalGains.dispositions[1].' + key);
      }
    }
    for (const amount of [secret, '-0.01', 1, '90071992547409.92']) bad(null, 't5Slips[0].box18', { t5Slips: [t5(amount)] });
  });

  test.each([
    ['capitalGains', 'CAPITAL_GAINS'], ['capitalGainsSplitIncome', 'CAPITAL_GAINS_SPLIT_INCOME'],
    ['splitIncome', 'SPLIT_INCOME'],
    ['lossesOfOtherYears', 'LOSSES_OF_OTHER_YEARS'],
  ])('%s stops even when a sale or T5 was entered', (id, code) => {
    for (const birthYear of [2008, 2007]) {
      expect(run(claim(sale('1.00')), { birthYear, questions: { ...questions, [id]: true }, t5Slips: [t5('1.00')] }))
        .toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code, field: 'questions.' + id })] });
      // T1206 pages 1 and 6 do not turn an ordinary arm’s-length listed share sale into a dividend.
      expect(estimate(claim(sale('1.00')), { birthYear }).outcome).toEqual({ kind: 'zero' });
    }
  });

  test('box 18 keeps the slip checks', () => {
    for (const changes of [{ box21: 'C' }, { box23: '3' }, { box27: secret }, { hasOtherBoxesOrCodes: true }]) {
      const answer = run(null, { t5Slips: [t5('1.00', changes)] });
      expect(answer).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ message: expect.any(String) })] });
      expect(JSON.stringify(answer)).not.toContain(secret);
    }
  });

  test('oversized totals give a field error at the first unsafe amount', () => {
    // One cent beyond the safe whole-cent range, at each aggregation point.
    const max = '90071992547409.91';
    bad(claim(sale('0.00', max, '0.01')), 'capitalGains.dispositions[0]');
    bad(claim(sale(max, max), sale('0.01')), 'capitalGains.dispositions');
    bad(claim(sale('0.00', max), sale('0.00', '0.01')), 'capitalGains.dispositions');
    bad(claim(sale(max), sale('0.01', '0.00', '0.00', 'bonds')), 'capitalGains.dispositions');
    bad(null, 't5Slips', { t5Slips: [t5(max), t5('0.01')] });
    bad(claim(sale(max)), 't5Slips', { t5Slips: [t5('0.01')] });
    bad(claim(sale('0.01')), 'capitalGains.dispositions', { t5Slips: [t5(null, { box13: max })] });
    // Taxable half fits T1, but T691 adds the remainder and exceeds the range by one cent.
    bad(null, 'input', { t5Slips: [t5(max, { box13: '0.01' })] });
    // A $0.01 add-back to the exact limit on row 81 overflows row 82.
    bad(null, 'input', { t5Slips: [t5(max, { box13: '0.01' })], investmentExpenses: {
      carryingCharges: '0.01', interestExpenses: '0.00', otherExpenses: '0.00', meetsConditions: true,
    } });
    // The largest individual loss cancels exactly with the largest box 18.
    expect(estimate(claim(sale('0.00', max)), { t5Slips: [t5(max)] }).outcome).toEqual({ kind: 'zero' });
  });
});

describe('complete questions, including the direction for uncertainty', () => {
  test('T4037 identical properties and superficial loss, T5008 boxes 20/21 and the supported investment scope', () => {
    expect(CAPITAL_GAINS_QUESTION).toBe([
      'Do all your dispositions meet these conditions? Answer no if you are unsure.',
      '- You disposed of each investment in 2025. Include exchanges of one crypto-asset for another.',
      '- You held it as an investment. You did not trade it as a business or buy it for quick resale. Selling shares or units soon after using employee options to buy them does not count as quick resale by itself.',
      '- You held it outside a registered account. For a joint sale, enter your share only of the proceeds, adjusted cost base and selling expenses.',
      '- You sold or exchanged it at fair market value with someone you dealt with at arm’s length. This generally means you were unrelated and each acted in your own interest.',
      '- Enter all amounts in Canadian dollars. Report interest separately. Answer no for Treasury bills (T-bills) or stripped bonds.',
      '- For foreign amounts, use the exchange rate on the sale date for proceeds. Convert each purchase cost at the rate on the purchase date. Convert each selling expense at the rate on the date you incurred it.',
      '- If you have a T5008, check the proceeds in box 21. Check the adjusted cost base against your records. Box 20 may need adjusting.',
      '- You followed the CRA rules for identical properties. Use your own average cost at each purchase when those rules apply. Include identical investments you own separately and your share of those you own jointly.',
      '- You included no superficial loss. For a sale at a loss, check your own accounts, joint accounts and those of affiliated persons, including your spouse or common-law partner.',
      '- A loss is superficial only if both of these happened:',
      '  1. You or an affiliated person bought or had the right to buy the same or identical property from 30 calendar days before the sale through 30 calendar days after it.',
      '  2. You or an affiliated person still owned that property or had the right to buy it 30 calendar days after the sale.',
      '- If only one or neither happened, the loss is not superficial. If both happened, check the exceptions in Guide T4037.',
      '- Enter each disposition once. Enter gains shown in T3 box 21 or T5 box 18 only on the slip.',
    ].join('\n'));
  });
  test('Schedule 3 exclusions and the line 17800 exception, lines 16100, 17600, 19200 and 19890, and SK428 line 61499', () => {
    expect(QUESTIONS.capitalGains.ask).toBe([
      'Did any of these apply in 2025? Answer yes if any apply or you are unsure.',
      '- Leave out anything you bought, sold or held inside a registered account, such as a TFSA or RRSP. Also leave out sales, trade-ins and scrapped items reported under farm or business equipment depreciation.',
      '- For all the points below, leave out sales entered under rental sales or in the home and land section.',
      '- You disposed of a home, cottage, land, other real estate, a right to buy a home, flipped property or depreciable property. Include a fully exempt sale you have not entered.',
      '- You sold personal-use property, such as a car or furniture, for more than $1,000 and made a gain. Count a gain only if the price exceeded your adjusted cost base plus selling expenses. Use $1,000 if your adjusted cost base was lower.',
      '- You had a gain or loss on listed personal property, such as art, jewellery, coins or stamps.',
      '- You disposed of qualified small business corporation shares, qualified farm or fishing property or private company shares. Leave out a loss you entered in the business investment loss section. Also leave out private company shares you got through employee options if you know they were not qualified small business corporation shares and you entered the sale on Schedule 3.',
      '- You traded options or made short sales. Leave out employee option benefits entered on a T4 or Form T1212 and ordinary sales of the shares or units entered on Schedule 3.',
      '- Your net gain or net loss on foreign currency itself was more than CAN$200 for the year.',
      '- You sold a Treasury bill (T-bill) or a stripped bond, or one matured.',
      '- You had a foreclosure, a conditional sale repossession, a reserve or a deferral. Leave out benefits entered on Form T1212.',
      '- You had a business investment loss that you did not enter in the business investment loss section.',
      '- You donated securities.',
      '- You gave or sold an investment to a family member, or sold one you received from a family member.',
      '- You had gains or losses on a T5013 or T4PS slip or a negative amount in T5008 box 21.',
      '- You want to claim a capital loss from another year. Leave out net capital losses covered by the separate line 25300 section. Non-capital losses go in the line 25200 section.',
      '- You disposed of a partnership interest, had gains from a graduated rate estate, or had gains that a tax treaty exempts from Canadian tax (deducted on line 25600).',
      '- You want to claim the Saskatchewan farm and small business capital gains tax credit.',
      '- You have another 2025 disposition, gain or loss to report that you did not enter here. Apart from sales entered under rental sales or in the home and land section and items reported under farm or business equipment depreciation or business investment losses, only publicly traded shares, mutual fund units, the private company shares described above, ordinary bonds, crypto-assets, T3 box 21 and T5 box 18 amounts are covered.',
    ].join('\n'));
  });
  test('T1206 pages 1, 2 and 6 screen both minors and other split income', () => {
    expect(QUESTIONS.capitalGainsSplitIncome.ask).toBe([
      'Did you have a gain on shares not listed on a designated stock exchange, a partnership or trust interest, or debt such as a private loan? Answer no if you had no gains.',
      '- Answer no if your only gains were on shares listed on a designated stock exchange, mutual funds, publicly traded bonds or crypto-assets.',
      '- Leave out mutual funds, publicly listed or traded debt, government debt with fully exempt interest, and bank or credit union deposits.',
      '- If you were 18 or older at the end of 2025, count only gains that came directly or indirectly from a business a relative owns or is involved in.',
      '- If you were under 18 at the end of 2025, answer no if neither parent was a Canadian tax resident at any time in 2025.',
      '- Other minors should count these gains even without a family business. Include shares sold directly or indirectly to someone you did not deal with at arm’s length, including through a trust.',
      '- Answer yes if any such gain remains or you are unsure.',
    ].join('\n'));
  });
});
