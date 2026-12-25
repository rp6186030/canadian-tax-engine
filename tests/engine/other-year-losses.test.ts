// Invented entries. Expected answers from T4037 chapter 5, T1, SK428, T1A and T691 E (25).
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax, T691_T1_LINES } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { NET_CAPITAL_LOSS_QUESTIONS } from '../../engine/input/sections/netCapitalLosses';
import { expenseKeys } from '../../engine/input/sections/rentalIncome';
import { costKeys } from '../../engine/input/sections/selfEmployment';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const zero = '0.00';
const max = '90071992547409.91';
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions };
const claim = (claimed: string, available = claimed, meetsConditions = true) => ({ claimed, available, meetsConditions });
const t5 = (box18: string, box13 = zero) => ({ t5Slips: [{ box18, box13, hasOtherBoxesOrCodes: false }] });
const sale = (proceeds: string, adjustedCostBase: string) => ({ capitalGains: {
  dispositions: [{ type: 'shares', proceeds, adjustedCostBase, outlaysAndExpenses: zero }], meetsConditions: true,
} });
const payments = (box10: string) => ({ t5007Slips: [{ box10, box11NeedsReview: false }] });
const fees = (carryingCharges: string) => ({ investmentExpenses: {
  carryingCharges, interestExpenses: zero, otherExpenses: zero, meetsConditions: true,
} });
const run = (netCapitalLosses: unknown, changes = {}) => calculateReturn({ ...base, netCapitalLosses, ...changes }, files);
function estimate(loss: unknown, changes = {}) {
  const answer = run(loss, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1') => moneyAt(answer.result, { form, line });
  const notes = answer.checklist.filter(item => item.field === 'netCapitalLosses.claimed');
  const draft = createDraft(2025);
  draft.lines.push(...answer.result.lines);
  return { ...answer, amount, notes, minimum: checkMinimumTax(draft, files.federal, false) };
}
const note = (code: string, message: string, cra = 'T1 line 25300') =>
  ({ code, message, field: 'netCapitalLosses.claimed', cra });
const carry = note('CAPITAL_LOSS_CARRYFORWARD',
  'You can carry unused net capital losses forward indefinitely against future taxable capital gains. Keep a separate balance for each year.');
const room = note('CAPITAL_LOSS_ROOM',
  'Your unused losses and taxable gains on line 12700 allow a larger claim. You can choose how much to use this year.');
const noSaving = note('CAPITAL_LOSS_ZERO_TAX',
  'Your federal and Saskatchewan income tax would be zero even without this claim. You could save these losses for a later year.');
const excess = note('CAPITAL_LOSS_EXCESS',
  'You claimed more than you needed to bring taxable income to zero. Claiming less keeps more net capital losses for later years. The excess may count as a non-capital loss. Check Part 2 of Form T1A.',
  'T1 line 25300 and Form T1A Part 2');

test('omission, blank and all zero with either answer leave the whole return unchanged', () => {
  const { netCapitalLosses, ...original } = base;
  const before = calculateReturn({ ...original, ...t5('60000.00') }, files);
  expect(before.status).toBe('estimate');
  for (const value of [netCapitalLosses, claim(zero), claim(zero, zero, false)]) expect(run(value, t5('60000.00'))).toEqual(before);
});

test('T5 box 18 alone, complete T1 row 63, Step 4 and final balance or refund', () => {
  // Schedule 3: 62,000 x 50% = 31,000. Choose 1,000 of 1,500. T1 26000 = 30,000.
  // Federal 4,350 - 2,338.71 (16,129 x 14.5%). SK 3,150 - 2,046.56 (19,491 x 10.5%).
  // Total 3,114.73. Without 25300 both taxes rise by 1,000 x (14.5% + 10.5%).
  const gains = t5('62000.00');
  const loss = claim('1000.00', '1500.00');
  const { amount, result, notes, outcome } = estimate(loss, gains);
  expect(result.lines.find(r => r.ref.form === 'T1' && r.ref.line === '25300')).toEqual({
    ref: { form: 'T1', line: '25300' }, label: 'Net capital losses of other years',
    value: { kind: 'money', amount: dollars('1000.00') },
    working: 'You chose $1,000.00. The limit is the lesser of your unused losses ($1,500.00) and line 12700 ($31,000.00).',
    basis: [{ kind: 'input', name: 'netCapitalLosses.claimed' }, { kind: 'input', name: 'netCapitalLosses.available' },
      { kind: 'input', name: 'netCapitalLosses.meetsConditions' }, { kind: 'line', ref: { form: 'T1', line: '12700' } }],
  });
  for (const line of ['12700', '15000', '23400', '23600']) expect(amount(line)).toBe(dollars('31000.00'));
  expect(amount('25700')).toBe(dollars('1000.00'));
  expect(amount('26000')).toBe(dollars('30000.00'));
  expect(amount('42000')).toBe(dollars('2011.29'));
  expect(amount('42800')).toBe(dollars('1103.44'));
  expect(notes).toEqual([carry, room]);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: dollars('3114.73') });
  expect(estimate(null, gains).outcome).toEqual({ kind: 'balanceOwing', amount: dollars('3364.73') });
  expect(estimate(loss, { ...gains, taxInstalments: '4000.00' }).outcome).toEqual({ kind: 'refund', amount: dollars('885.27') });
});

test('both limits to the cent after netting a sale and box 18, with no second halving', () => {
  // (10.01 + 10 - 12) x 50% = 4.005 -> 4.01. Interest leaves positive tax.
  const gains = { ...t5('10.01', '30000.00'), ...sale('10.00', '12.00') };
  const full = estimate(claim('4.01'), gains);
  expect(full.amount('25300')).toBe(dollars('4.01'));
  expect(full.notes).toEqual([]);
  expect(estimate(claim('4.01', '4.02'), gains).notes).toEqual([carry]);
  expect(estimate(claim('4.00', '4.01'), gains).notes).toEqual([carry, room]);
  expect(estimate(claim('4.00'), gains).notes).toEqual([]);
  expect(run(claim('4.01', '4.00'), gains)).toEqual({ status: 'invalid', problems: [{
    field: 'netCapitalLosses.claimed', message: 'The claim exceeds your unused net capital losses. Check your CRA balance.',
  }] });
  expect(run(claim('4.02'), gains)).toEqual({ status: 'invalid', problems: [{
    field: 'netCapitalLosses.claimed', message: 'The claim exceeds your taxable capital gains on line 12700. Enter zero if you have no taxable gains.',
  }] });
  // The largest representable balance is never added to 15000 or to the chosen claim.
  expect(estimate(claim('4.01', max), gains).amount('26000')).toBe(dollars('30000.00'));
});

test('no 12700 for a 2025 loss, break-even sale or no gains, and no automatic use', () => {
  for (const changes of [sale(zero, '2.00'), sale('1.00', '1.00'), {}]) {
    expect(run(claim('0.01'), changes)).toMatchObject({ status: 'invalid', problems: [{ field: 'netCapitalLosses.claimed' }] });
    const saved = estimate(claim(zero, '1.00'), changes);
    expect(saved.result.lines.some(r => ['12700', '25300', '25700'].includes(r.ref.line))).toBe(false);
    expect(saved.notes).toEqual([carry]);
  }
  // 2025 loss: -2 x 50% = -1, distinct from the unused balance.
  const loss = estimate(claim(zero, '1.00'), sale(zero, '2.00'));
  expect(loss.amount('19900', 'Schedule 3')).toBe(dollars('-1.00'));
  expect(loss.checklist.map(i => i.code)).toContain('NET_CAPITAL_LOSS');
  const saved = estimate(claim(zero, '1.00'), t5('60000.00'));
  expect(saved.notes).toEqual([carry, room]);
  expect(saved.amount('26000')).toBe(dollars('30000.00'));
});

test('zero income tax before a claim, distinct from a refund or tax reduced to zero by the claim', () => {
  // 10,000 x 50% is below both basic amounts. 36,000 x 50% exceeds the federal one only.
  expect(estimate(claim(zero, '1.00'), t5('10000.00')).notes).toEqual([carry, room, note('CAPITAL_LOSS_ZERO_TAX',
    'Your federal and Saskatchewan income tax is already zero. A claim would not lower it.')]);
  expect(estimate(claim('1.00'), t5('10000.00')).notes).toEqual([noSaving]);
  expect(estimate(claim('18000.00'), t5('36000.00')).notes).toEqual([]);
  expect(estimate(claim('100.00'), { ...t5('60000.00'), taxInstalments: '6000.00' }).notes).toEqual([]);
});

test('T4037 chapter 5, T691 note 10 and the remaining 25200 question', () => {
  expect(NET_CAPITAL_LOSS_QUESTIONS).toEqual({
    available: [
      'How much do you have in unused net capital losses from years before 2025?',
      '- Use only your own balance from your latest CRA notice of assessment or reassessment or from CRA My Account.',
      '- Leave this section blank if you have no losses to enter.',
      '- Leave out losses already used or carried back. The CRA amount already reflects the inclusion rate. Do not halve it again.',
      '- Keep a separate balance for each year. If unsure, check with the CRA before entering an amount.',
    ].join('\n'),
    claimed: [
      'How much do you choose to deduct on line 25300 for 2025?',
      '- Use the oldest losses first. The most you can claim is the smaller of your available balance and your taxable capital gains on line 12700.',
      '- Line 12700 includes gains from T5 box 18 after Schedule 3 combines gains and losses and applies the inclusion rate.',
      '- Enter 0.00 if line 12700 is blank or zero, or if you choose to save all your losses. If unsure, check Schedule 3 and your CRA balance.',
    ].join('\n'),
    meetsConditions: [
      'Do your losses meet all these conditions? Answer no if unsure or if you have no losses.',
      '- Losses from 2001 to 2024 meet the 50% inclusion rate test.',
      '- For earlier losses, confirm the rate was 50%. Answer no for any loss or sale agreement before May 23, 1985.',
      '- These are ordinary net capital losses. They exclude listed personal property, business investment, farm, limited partnership and non-capital losses.',
      '- None came from a mortgage foreclosure or conditional sale repossession.',
    ].join('\n'),
  });
  expect(QUESTIONS.lossesOfOtherYears.ask).toBe([
    'Do you want to claim a non-capital loss from an earlier year? Answer yes if you are unsure.',
    '- Include farm losses and restricted farm losses.',
    '- Answer no if you only want to claim net capital losses on line 25300.',
  ].join('\n'));
});

test('unconfirmed losses and the separate exclusions each return reasons alone', () => {
  expect(run(claim('1.00', '1.00', false), t5('2.00'))).toEqual({ status: 'unsupported', reasons: [{
    field: 'netCapitalLosses.meetsConditions', code: 'NET_CAPITAL_LOSS_CONDITIONS', cra: 'T1 line 25300 and Form T691 line 67922',
    message: 'Check the loss type, dates, inclusion rate and any foreclosure or repossession with the CRA. BrightTax cannot apply these losses without confirmation.',
  }] });
  for (const id of ['lossesOfOtherYears', 'limitedPartnership', 'capitalGains', 'diedIn2025'] as const) {
    const { code, message, cra } = QUESTIONS[id];
    expect(run(claim('1.00'), { ...t5('2.00'), questions: { ...questions, [id]: true } })).toEqual({
      status: 'unsupported', reasons: [{ field: 'questions.' + id, code, message, cra }],
    });
  }
});

test('wrong shapes, unknown fields, missing and unsafe amounts never echo the entry', () => {
  const secret = 'private-string';
  function bad(value: unknown, field = 'netCapitalLosses') {
    const answer = run(value);
    expect(answer).toMatchObject({ status: 'invalid', problems: [{ field }] });
    expect(JSON.stringify(answer)).not.toContain(secret);
  }
  for (const value of [[], false, secret, { ...claim(zero), [secret]: secret }]) bad(value);
  for (const key of ['available', 'claimed', 'meetsConditions']) {
    const partial: Record<string, unknown> = claim(zero);
    delete partial[key];
    bad(partial, 'netCapitalLosses.' + key);
    for (const value of [null, secret, 1, '', '1.2', '-0.01', '90071992547409.92']) {
      bad({ ...claim(zero), [key]: value }, 'netCapitalLosses.' + key);
    }
  }
  expect(run(claim('1.00', zero), { taxYear: 2024 })).toMatchObject({ status: 'unsupported', reasons: [{ field: 'taxYear' }] });
});

const costs = (keys: readonly string[], insurance: string) => ({
  ...Object.fromEntries(keys.map(key => [key, zero])), insurance,
});
const rental = (loss: string) => ({ rentalIncome: { grossRents: zero, otherIncome: zero,
  expenses: costs(expenseKeys, loss), personalPortion: zero, meetsConditions: true } });
const business = (loss: string) => ({ selfEmployment: { kind: 'business', sales: zero, otherIncome: zero,
  expenses: costs(costKeys, loss), goodsSold: null, homeOffice: null, meetsConditions: true } });

test.each([['RENTAL_LOSS_CARRY', rental], ['BUSINESS_LOSS_CARRY', business]] as const)(
  'T1A Part 2: %s only suggests a smaller claim if that clears the check', (code, activity) => {
    // A = 100 + 10. B = 60 + 10 + claim. At 40, L = 0. At 40.01, L = .01.
    const income = { ...t5('200.00'), ...payments('10.00') };
    const changes = { ...income, ...activity('60.00') };
    const boundary = estimate(claim('40.00'), changes);
    expect(boundary.amount('25700')).toBe(dollars('50.00'));
    expect(boundary.amount('26000')).toBe(0);
    expect(boundary.notes).toEqual([noSaving]);
    expect(run(claim('40.01'), changes)).toEqual({ status: 'unsupported', reasons: [{
      code, field: 'netCapitalLosses.claimed', cra: 'Form T1A Part 2',
      message: 'This claim combined with a rental or business loss may create a non-capital loss to carry over. Check Form T1A. To get past this check, claim less on line 25300 so lines 25000 and 25300 together do not exceed your net income on line 23600.',
    }] });
    // 100.01 + 10 already exceeds 110. Even a zero claim cannot fix it.
    const over = { ...income, ...activity('100.01') };
    const before = run(null, over);
    expect(before).toMatchObject({ status: 'unsupported', reasons: [{ code }] });
    expect(run(claim('0.01'), over)).toEqual(before);
    expect(run(claim(zero, '1.00'), over)).toEqual(before);
  });

test('T1A loss outside business and rental gives a warning, never a cap at taxable income', () => {
  // 12700 = 100.00, less 60.00 of fees. Payments add 10 to both 23600 and 25700.
  // 40.01 is legal, T1A B − F = 0.01. T691 starts at -0.01 even though 26000 is zero.
  const changes = { ...t5('200.00'), ...payments('10.00'), ...fees('60.00') };
  expect(estimate(claim('40.00'), changes).notes).toEqual([noSaving]);
  const over = estimate(claim('40.01'), changes);
  expect(over.notes).toEqual([excess, noSaving]);
  expect(over.amount('25300')).toBe(dollars('40.01'));
  expect(over.amount('26000')).toBe(0);
  expect(over.minimum.part1[1]).toBe(-1);
});

test('one cent over the safe total is a field error even when a loss offsets income', () => {
  // A penny of gain and a penny of rental loss cancel at 15000 but 25000 + 25300 exceeds MAX.
  const changes = { ...t5('0.02'), ...payments(max) };
  expect(run(claim('0.01'), changes)).toMatchObject({ status: 'invalid', problems: [{ field: 't5007Slips[0].box10' }] });
  expect(run(claim('0.01'), { ...changes, ...rental('0.01') })).toEqual({ status: 'invalid', problems: [{
    field: 'netCapitalLosses.claimed', message: 'The deductions on lines 25000 and 25300 are too large together. Check both entries.',
  }] });
});

test('T691 uses signed income even when two different legal claims both give zero on 26000', () => {
  // 370,000 x 50% - 10,000 fees = 175,000 net. Claim 185,000 -> signed -10,000.
  // Add 185,000 at row 23 and half the fees at 80. Row 97 = 2,118 x 20.5% = 434.19.
  // Claim only 175,000 -> row 82 = 190,000. 12,118 x 20.5% - 1,169.36 = 1,314.83 AMT.
  const changes = { ...t5('370000.00'), ...fees('10000.00') };
  const full = estimate(claim('185000.00'), changes);
  expect(full.amount('26000')).toBe(0);
  expect(full.notes).toEqual([excess]);
  expect(T691_T1_LINES['25300']).toBe('used');
  expect(full.minimum.part1).toMatchObject({
    1: -1000000, 15: 37000000, 21: 18500000, 23: 18500000, 27: 17500000, 33: 17500000, 34: 17500000,
    42: 0, 43: 0, 44: 17500000, 53: 0, 80: 500000, 81: 17500000, 82: 18000000, 97: 43419, 98: 116936, 103: 0,
  });
  expect(run(claim('175000.00'), changes)).toEqual({ status: 'unsupported', reasons: [{
    code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
  }] });
});
