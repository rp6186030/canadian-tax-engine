// Invented examples from T4037 ch. 5, Schedule 3 pp. 3–4, T4PS and T5008 p. 2,
// Folio S4-F8-C1 ¶1.5–1.9, T1 p. 5 and T691 pp. 2–3. Amounts below are cents.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { CAPITAL_SCOPE_INSTRUCTIONS, CAPITAL_SLIP_QUESTIONS } from '../../engine/input/capital-slips';
import { CONVERTED_ABIL_QUESTIONS } from '../../engine/input/sections/netCapitalLosses';
import { SUPERFICIAL_LOSS_QUESTIONS } from '../../engine/input/sections/capitalGains';
import { parseRateFile } from '../../engine/rate-file';
import { expectMinimumTax } from './minimum-tax-assertions';
import { blocked, estimate, input, invalid, one, prior, questions, rate, run, z } from './t5013-helpers';

const s = 'Schedule 3';
const detail = 'BrightTax superficial losses';
const loss = { type: 'shares', proceeds: '80.00', adjustedCostBase: '100.00', outlaysAndExpenses: '1.01' };
const full = { ...loss, superficialLoss: 'fullSelf', replacementConfirmed: true };
const sales = (...dispositions: unknown[]) => ({ capitalGains: { dispositions, meetsConditions: true } });
const ps = (box34: string) => ({ box34, hasOtherAmounts: false });
const negative = { box21: '-31.01', soleSlipConfirmed: true, capitalConditionsConfirmed: true };
const gain = { t4psSlips: [ps('200.02')] };
const converted = (year: number, craConfirmed = true) => ({ year, craConfirmed });
const claim = (...convertedAbil: unknown[]) => ({ available: '110.00', claimed: '90.00', meetsConditions: true, convertedAbil });
const maximum = '90071992547409.91';
function minimum(answer: ReturnType<typeof estimate>) {
  const draft = createDraft(2025);
  draft.lines.push(...answer.result.lines);
  return checkMinimumTax(draft, parseRateFile(federal), false).part1;
}

test('T4037 requires both date tests, including adjacent years, rights, plans and exceptions', () => {
  const q = SUPERFICIAL_LOSS_QUESTIONS.superficialLoss;
  expect(q).toContain('from 30 calendar days before the sale through 30 calendar days after it');
  expect(q).toContain('Check both years');
  expect(q).toContain('TFSA, RRSP or FHSA');
  expect(q).toContain('At the end of the 30th day after the sale, did you or an affiliated person still own the replacement or have the right to buy it?');
  expect(q).toContain('including if it was sold and no replacement or right remained');
  expect(q).toContain('check the exceptions in Guide T4037');
  expect(SUPERFICIAL_LOSS_QUESTIONS.replacementConfirmed).toContain('full replacement or the right to buy it at the end of day 30');
  expect(SUPERFICIAL_LOSS_QUESTIONS.meetsConditions).not.toContain('You included no superficial loss');
});

test.each(['fullSelf', 'fullAffiliate', 'fullRegistered'])('full replacement by %s leaves columns 2–4 intact', superficialLoss => {
  const a = estimate(sales({ ...full, superficialLoss }));
  const path = 'capitalGains.dispositions[0].';
  const advice = superficialLoss === 'fullSelf'
    ? 'You can usually add this loss once to the cost of the replacement you bought outside a plan. Keep the calculation and use the revised average cost when you sell, this year or later.'
    : 'Guide T4037 does not settle the replacement cost for this buyer. Check with the CRA before adjusting any cost.';
  a.check(s, detail, '1', 2101, 'Loss denied on sale 1',
    '$80.00 minus $100.00 minus $1.01 = -$21.01. The whole loss is superficial. ' + advice,
    ...['proceeds', 'adjustedCostBase', 'outlaysAndExpenses', 'superficialLoss', 'replacementConfirmed'].map(k => input(path + k)));
  a.check(s, undefined, '13199', 8000, 'Total proceeds of disposition', '$80.00', input(path + 'type'), input(path + 'proceeds'));
  a.check(s, undefined, '13200', 0, 'Total gain or loss', '$80.00 minus $100.00 minus $1.01 plus denied loss $21.01 = $0.00',
    prior(s, '13199'), input(path + 'adjustedCostBase'), input(path + 'outlaysAndExpenses'), prior(s, '1', detail));
  for (const line of ['11', '14', '17', '19100', '19700', '24', '19900']) expect(a.amount(line, s)).toBe(0);
  a.blank('12700');
  expect(a.checklist.map(x => x.code)).not.toContain('NET_CAPITAL_LOSS');
});

test('replacement sold before the end of day 30 or bought outside the window, no other right retained', () => {
  const a = estimate(sales({ ...loss, superficialLoss: 'none' }));
  expect(a.result).toEqual(estimate(sales(loss)).result);
  expect(a.amount('13200', s)).toBe(-2101);
  expect(a.amount('19900', s)).toBe(-1051);
  a.blank('1', s, detail);
  a.blank('12700');
});

test('revised fund cost and previous-year crypto denial enter the subsequent sales only once', () => {
  // Replacement cost 78.99 + 21.01 denied = 100.00. Other identical units cost 100.00.
  // Sell half the pool for 150.01, gain 50.01. Crypto ACB 50 + prior denial 20, loss 10.
  // Bond loss denied in full. 40.01 x 50% rounds to 20.01 and T691 restores 20.00.
  const a = estimate(sales(full, { ...loss, proceeds: '150.01', outlaysAndExpenses: z },
    { ...full, type: 'bonds' }, { ...loss, type: 'crypto', proceeds: '60.00', adjustedCostBase: '70.00', outlaysAndExpenses: z }));
  expect(a.amount('13199', s)).toBe(23001);
  expect(a.amount('13200', s)).toBe(5001);
  expect(a.amount('3', s, detail)).toBe(2101);
  expect(a.amount('15300', s)).toBe(0);
  expect(a.amount('15301', s)).toBe(-1000);
  expect(a.amount('12700')).toBe(2001);
  expect(minimum(a)).toMatchObject({ 1: 2001, 15: 4001, 21: 2001, 23: 2000, 82: 4001 });
});

test('100 sold and 40 replaced, unresolved status and missing confirmation', () => {
  expect(run(sales({ ...loss, superficialLoss: 'partial' }))).toEqual({ status: 'unsupported', reasons: [{
    code: 'PARTIAL_SUPERFICIAL_LOSS', field: 'capitalGains.dispositions[0].superficialLoss', cra: 'Guide T4037, chapter 5',
    message: 'Only part was replaced or kept. Ask the CRA how much loss you can claim and how much to add to the replacement cost.',
  }] });
  blocked(sales({ ...loss, superficialLoss: 'unsure' }), 'SUPERFICIAL_LOSS_UNCONFIRMED');
  blocked(sales({ ...full, replacementConfirmed: false }), 'SUPERFICIAL_LOSS_UNCONFIRMED');
  invalid(sales({ ...loss, superficialLoss: 'fullSelf' }), 'capitalGains.dispositions[0].replacementConfirmed');
  invalid(sales({ ...full, superficialLoss: 'none' }), 'capitalGains.dispositions[0].replacementConfirmed');
  invalid(sales({ ...full, proceeds: '101.01' }), 'capitalGains.dispositions[0].superficialLoss');
  invalid(sales({ ...loss, superficialLoss: 'PrivateText' }), 'capitalGains.dispositions[0].superficialLoss');
  blocked({ capitalGains: { dispositions: [full], meetsConditions: false } }, 'CAPITAL_GAINS_CONDITIONS_NOT_MET');
});

test('T4037 Chart 1 and T4PS page 2 combine signed amounts once before T3 and inclusion', () => {
  const a = estimate({ t4psSlips: [ps('11.11'), ps('-20.00'), ps(z)], ...one({ box151: '-3.00' }),
    t5Slips: [{ box18: '10.00', hasOtherBoxesOrCodes: false }],
    t3Conditions: true, t3Slips: [{ box21: '4.00', hasOtherBoxesOrCodes: false }] });
  a.check(s, undefined, '17400', -189, 'Capital gains or losses from your T5, T5013, and T4PS slips',
    'T5 box 18 and T5013 box 151 and T4PS box 34 amounts: $10.00 + -$3.00 + $11.11 + -$20.00 + $0.00',
    input('t5Slips[0].box18'), input('t5013Slips[0].box151'), ...[0, 1, 2].map(i => input(`t4psSlips[${i}].box34`)));
  expect(a.amount('17600', s)).toBe(400);
  expect(a.amount('19700', s)).toBe(211);
  expect(a.amount('12700')).toBe(106);
  expect(minimum(a)).toMatchObject({ 15: 211, 21: 106, 23: 105 });
  expect(estimate({ t4psSlips: [ps('-0.01')] }).amount('19900', s)).toBe(-1);
  expect(estimate({ t4psSlips: [ps(z)] }).amount('17400', s)).toBe(0);
});

test('T4PS rejects other amounts, an unreviewed slip, a blank box or an unfamiliar key', () => {
  blocked({ t4psSlips: [{ box34: z, hasOtherAmounts: true }] }, 'T4PS_OTHER_AMOUNTS');
  invalid({ t4psSlips: [{ box34: '1.00' }] }, 't4psSlips[0].hasOtherAmounts');
  invalid({ t4psSlips: [{ ...ps(z), box34: null }] }, 't4psSlips[0].box34');
  invalid({ t4psSlips: [{ ...ps(z), box38: '1.00' }] }, 't4psSlips[0].box38');
  invalid({ t4psSlips: new Array(1) }, 't4psSlips[0]');
});

test('T5008 page 2 prescribes two separate entries, no $1 adjustment to the actual loss', () => {
  const a = estimate({ negativeT5008: negative });
  const sources = ['box21', 'soleSlipConfirmed', 'capitalConditionsConfirmed'].map(k => input('negativeT5008.' + k));
  a.check(s, undefined, '13199', 100, 'Total proceeds of disposition', 'The sole T5008 has a negative box 21. Enter $1.00 as instructed on the slip.',
    ...sources, rate('negativeT5008Proceeds'));
  a.check(s, undefined, '13200', -3101, 'Total gain or loss', 'Copy the negative amount from T5008 box 21 without adjusting it for line 13199 or box 20.', ...sources);
  expect(a.amount('19700', s)).toBe(-3101);
  expect(a.amount('19900', s)).toBe(-1551);
  a.blank('12700');
  expect(minimum(a)).toMatchObject({ 15: -3101, 21: 0, 22: 3101, 23: 0 });
});

test('T5008 does not relax the ordinary sale reader or override evidence of a second slip', () => {
  const t4 = { box10: 'SK', box14: '30.00', box16: null, box16A: null, box18: null, box20: null, box22: null,
    box24: z, box26: z, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false };
  for (const other of [gain, sales(loss), { t4Slips: [t4] }, { t5Slips: [{ box18: z, hasOtherBoxesOrCodes: false }] }]) {
    blocked({ ...other, negativeT5008: negative }, 'T5008_OTHER_SLIPS');
  }
  blocked({ negativeT5008: { ...negative, soleSlipConfirmed: false } }, 'T5008_OTHER_SLIPS');
  blocked({ negativeT5008: { ...negative, capitalConditionsConfirmed: false } }, 'T5008_CAPITAL_CONDITIONS');
  invalid({ negativeT5008: { ...negative, box21: z } }, 'negativeT5008.box21');
  invalid({ negativeT5008: { ...negative, box20: z } }, 'negativeT5008.box20');
  invalid({ negativeT5008: [negative, negative] }, 'negativeT5008');
  invalid(sales({ ...loss, proceeds: '-0.01' }), 'capitalGains.dispositions[0].proceeds');
});

test('2004 and 2014 conversions, oldest first, one combined balance and an optional partial claim', () => {
  // T1 12700 = 200.02 / 2. 25300 = 90 of 110 available. T691 1 = 10.01, 23 = 100.01, 42 = 0.
  const a = estimate({ ...gain, netCapitalLosses: claim(converted(2004), converted(2014)) });
  for (const line of ['12700', '15000', '23600']) expect(a.amount(line)).toBe(10001);
  for (const line of ['25300', '25700']) expect(a.amount(line)).toBe(9000);
  expect(a.amount('26000')).toBe(1001);
  for (const line of ['21699', '21700', '25200']) a.blank(line);
  a.blank('17800', s);
  expect(minimum(a)).toMatchObject({ 1: 1001, 15: 20002, 21: 10001, 23: 10001, 42: 0, 80: 0, 82: 11002 });
  expect(a.checklist.map(x => x.code)).toContain('CAPITAL_LOSS_CARRYFORWARD');
});

test('conversion and confirmation required only for a positive claim, still subject to both ceilings', () => {
  for (const row of [converted(2003), converted(2015), converted(2014, false)]) {
    blocked({ ...gain, netCapitalLosses: claim(converted(2006), row) }, 'CONVERTED_ABIL_UNCONFIRMED');
    const saved = estimate({ ...gain, netCapitalLosses: { ...claim(row), claimed: z } });
    saved.blank('25300');
    expect(saved.checklist.map(x => x.code)).toContain('CAPITAL_LOSS_UNCONFIRMED');
    expect(saved.checklist.map(x => x.code)).not.toContain('CAPITAL_LOSS_ROOM');
  }
  const loss = claim(converted(2014));
  blocked({ ...gain, netCapitalLosses: { ...loss, meetsConditions: false } }, 'NET_CAPITAL_LOSS_CONDITIONS');
  invalid({ ...gain, netCapitalLosses: { ...loss, claimed: '100.02' } }, 'netCapitalLosses.claimed');
  invalid({ ...gain, netCapitalLosses: { ...loss, available: '89.99' } }, 'netCapitalLosses.claimed');
  invalid({ ...gain, netCapitalLosses: claim(converted(2004), converted(2004)) }, 'netCapitalLosses.convertedAbil[1].year');
  invalid({ ...gain, netCapitalLosses: claim({ year: 2014 }) }, 'netCapitalLosses.convertedAbil[0].craConfirmed');
  invalid({ ...gain, nonCapitalLosses: loss }, 'nonCapitalLosses');
});

test('scope exceptions apply only to checked entries on the new pages', () => {
  expect(CAPITAL_SCOPE_INSTRUCTIONS.capitalGains).toContain('T4PS box 34 and a negative T5008 box 21 already entered separately');
  expect(CAPITAL_SCOPE_INSTRUCTIONS.otherInvestmentIncome).toContain('there is no other amount and box 40 is not Yes');
  expect(CAPITAL_SCOPE_INSTRUCTIONS.lossesOfOtherYears).toContain('the CRA confirmed as net capital losses and you entered on line 25300');
  expect(CAPITAL_SLIP_QUESTIONS.soleSlipConfirmed).toContain('Count all tax slips, even those unrelated to this sale.');
  expect(CAPITAL_SLIP_QUESTIONS.hasOtherAmounts).toContain('Include box 38 even though it is already in box 34.');
  expect(CONVERTED_ABIL_QUESTIONS.meetsConditions).toContain('2004 through 2014');
  expect(CONVERTED_ABIL_QUESTIONS.craConfirmed).toContain('Check that you can deduct the same amount for minimum tax.');
});

test('unchanged answers to broad scope questions are never silently cleared', () => {
  for (const key of ['capitalGains', 'otherInvestmentIncome', 'lossesOfOtherYears']) {
    expect(run({ ...gain, netCapitalLosses: claim(converted(2014)), questions: { ...questions, [key]: true } }))
      .toMatchObject({ status: 'unsupported', reasons: [{ field: 'questions.' + key }] });
  }
  expect(run({ t4psSlips: [], negativeT5008: null })).toEqual(run({}));
});

test('safe totals and the T691 boundary after a denied loss', () => {
  invalid({ t4psSlips: [ps(maximum), ps('0.01')] }, 't4psSlips');
  invalid(sales({ ...full, adjustedCostBase: maximum, proceeds: z }), 'capitalGains.dispositions[0]');
  invalid({ ...sales(full), t4psSlips: [ps('0.02')], t5007Slips: [{ box10: maximum, box11NeedsReview: false }] });
  // T691 (340569.54 − 177882) × 20.5% − 1169.36 = 32181.59. Regular tax
  // 20081.25 + (170284.77 − 114750) × 26% − 2338.71 = 32181.58.
  expectMinimumTax(run({ ...sales(full), t4psSlips: [ps('340569.54')] }), 1);
});
