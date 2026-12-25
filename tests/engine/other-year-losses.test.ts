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
  'Your federal and Saskatchewan income tax would be zero even without this claim. You could save these losses for a later year. A claim can still change unused tuition or the credits your spouse or common-law partner can use.');
const excess = note('CAPITAL_LOSS_EXCESS',
  'You claimed more than you needed to bring taxable income to zero. Claiming less keeps more net capital losses for later years. The excess may count as a non-capital loss. Check Part 2 of Form T1A.',
  'T1 line 25300 and Form T1A Part 2');

test('omission, blank and all zero with either answer leave the whole return unchanged', () => {
  const { netCapitalLosses, ...original } = base;
  const before = calculateReturn({ ...original, ...t5('60000.00') }, files);
  expect(before.status).toBe('estimate');
  for (const value of [netCapitalLosses, claim(zero), claim(zero, zero, false)]) expect(run(value, t5('60000.00'))).toEqual(before);
});

test('unconfirmed losses with a zero claim give only the records note, with or without gains', () => {
  // T1 row 63 stays blank even when Schedule 3 sends 1,000 or 30,000 to 12700.
  for (const changes of [{}, t5('2000.00'), t5('60000.00')]) {
    const before = estimate(null, changes);
    const saved = estimate(claim(zero, '3000.00', false), changes);
    expect(saved.result.lines.some(r => r.ref.line === '25300')).toBe(false);
    expect(saved.result).toEqual(before.result);
    expect(saved.outcome).toEqual(before.outcome);
    expect(saved.checklist).toEqual([...before.checklist, note('CAPITAL_LOSS_UNCONFIRMED',
      'You claimed none of these losses, so line 25300 is blank. Keep your records for each year. How and when you can use a loss depends on its type and year. Check with the CRA before you claim it.')]);
  }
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
    'Your federal and Saskatchewan income tax is already zero. A claim would not lower it. A claim can still change unused tuition or the credits your spouse or common-law partner can use.')]);
  expect(estimate(claim('1.00'), t5('10000.00')).notes).toEqual([noSaving]);
  expect(estimate(claim('18000.00'), t5('36000.00')).notes).toEqual([]);
  // 18,000 less 2,000 is below both basic amounts. Another dollar cannot lower tax.
  expect(estimate(claim('2000.00', '2001.00'), t5('36000.00')).notes).toEqual([carry, room, note('CAPITAL_LOSS_ZERO_TAX',
    'With your current claim, federal and Saskatchewan income tax is zero. Claiming more would not lower it. A claim can still change unused tuition or the credits your spouse or common-law partner can use.')]);
  expect(estimate(claim('100.00'), { ...t5('60000.00'), taxInstalments: '6000.00' }).notes).toEqual([]);
});

test('T4037 chapter 5, T691 note 10 and the remaining 25200 question', () => {
  expect(NET_CAPITAL_LOSS_QUESTIONS).toEqual({
    available: [
      'How much do you have in unused net capital losses from years before 2025?',
      '- Use only your own balance from your latest CRA notice of assessment or reassessment or from CRA My Account.',
      '- Leave this section blank if you have no losses to enter.',
      '- Leave out losses already used or carried back. The CRA amount already reflects the inclusion rate. Do not halve it again.',
      '- Enter the total for all years. Keep your own record of each year’s balance.',
      '- If unsure, check with the CRA before entering an amount.',
    ].join('\n'),
    claimed: [
      'How much do you choose to deduct on line 25300 for 2025?',
      '- Use the oldest losses first. The most you can claim is the smaller of your available balance and your taxable capital gains on line 12700.',
      '- Line 12700 includes gains from T3 box 21 and T5 box 18 after Schedule 3 combines gains and losses and applies the inclusion rate.',
      '- Enter 0.00 if line 12700 is blank or zero, or if you choose to save all your losses. If unsure, check Schedule 3 and your CRA balance.',
    ].join('\n'),
    meetsConditions: [
      'Do your losses meet all these conditions? Answer no if unsure or if you have no losses.',
      '- If you claim 0.00, answering no does not stop your estimate.',
      '- Losses from 2001 to 2024 meet the 50% inclusion rate test.',
      '- For a loss from 2000, confirm the 50% rate on your 2000 notice of assessment or latest reassessment.',
      '- Answer no if any of these losses are from 1988 to 1999. The rate was not 50% in those years.',
      '- For earlier losses, confirm the rate was 50%. Answer no for any loss or sale agreement before May 23, 1985.',
      '- These are ordinary net capital losses. They exclude listed personal property, business investment, farm, limited partnership and non-capital losses.',
      '- None came from a mortgage foreclosure or conditional sale repossession.',
    ].join('\n'),
  });
  expect(QUESTIONS.lossesOfOtherYears.ask).toBe([
    'Do you want to claim any of these losses from years before 2025? Answer no if unsure. The line 25200 section checks the type before any claim.',
    '- A fishing loss or a restricted farm loss. A restricted farm loss is the part you could not deduct that year because farming was not your main source of income.',
    '- A business investment loss on shares of a small business corporation or money it owed you. Look under Business investment loss on your earlier return.',
    '- Answer no for any other loss. Business, rental, job and other farm losses go in the line 25200 section. Net capital losses go in the line 25300 section.',
  ].join('\n'));
});

test('unconfirmed losses and the separate exclusions each return reasons alone', () => {
  expect(run(claim('1.00', '1.00', false), t5('2.00'))).toEqual({ status: 'unsupported', reasons: [{
    field: 'netCapitalLosses.meetsConditions', code: 'NET_CAPITAL_LOSS_CONDITIONS', cra: 'T1 line 25300 and Form T691 line 67922',
    message: 'Check the loss type, dates, inclusion rate and any foreclosure or repossession with the CRA. BrightTax cannot apply these losses without confirmation. To continue without them, enter 0.00 as your claim on line 25300.',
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
  // Without a claim the existing guard at 12900 reports the combined-income error.
  // A positive claim checks 12700 with the later income in dividend-totals first.
  const before = run(null, changes);
  expect(before).toMatchObject({ status: 'invalid', problems: [{ field: 'capitalGains' }] });
  expect(run(claim(zero, zero, false), changes)).toEqual(before);
  expect(run(claim(zero, '0.01'), changes)).toEqual(before);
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

// T1 page 5 rows 70–76 and SK428 page 1 rows 1–8. Interest is $1 below each threshold.
// Box 18 adds $2. Use $0, $1 and $2. Each column below uses its own printed base tax
// plus the rounded product of its marginal rate and excess over the lower threshold.
// E.g. at $114,750 use $8,319.38 + 20.5% x $57,375, not the next column's constant.
test.each([
  ['57374.00', 'T1', '76', '8319.59', '8319.38', '8319.23'],
  ['114749.00', 'T1', '76', '20081.51', '20081.26', '20081.05'],
  ['177881.00', 'T1', '76', '36495.86', '36495.57', '36495.31'],
  ['253413.00', 'T1', '76', '58400.18', '58399.85', '58399.56'],
  ['53462.00', 'SK428', '8', '5613.75', '5613.62', '5613.51'],
  ['152749.00', 'SK428', '8', '18024.64', '18024.50', '18024.37'],
] as const)('crosses the bracket above %s of interest', (interest, form, line, above, at, below) => {
  const changes = t5('4.00', interest);
  expect(estimate(null, changes).amount(line, form)).toBe(dollars(above));
  expect(estimate(claim('1.00'), changes).amount(line, form)).toBe(dollars(at));
  expect(estimate(claim('2.00'), changes).amount(line, form)).toBe(dollars(below));
  // T1 row 62 reduces 26000 dollar for dollar, just like row 63.
  expect(estimate(null, { ...changes, nonCapitalLosses: claim('1.00') }).amount(line, form)).toBe(dollars(at));
  expect(estimate(null, { ...changes, nonCapitalLosses: claim('2.00') }).amount(line, form)).toBe(dollars(below));
});

test('a couple: both age amounts, partner credits, medical threshold and OAS recovery retain net income', () => {
  // 23400 = 8,000 + 82,000 + 10,000. OAS recovery = (100,000 - 93,454) x 15%.
  // Age = 9,028 - (99,018.10 - 45,522) x 15%. SK net exceeds 81,633. Medical 3% exceeds 2,834.
  // Schedule 5 & SK428: 16,129 and 21,440 less the partner's own 10,000.
  const changes = {
    ...t5('20000.00', '82000.00'), birthYear: 1958, maritalStatus: 'married',
    partner: { netIncome: '10000.00', claimPartnerAmount: true, meetsConditions: true },
    t4aOas: { box18: '8000.00', box20: null, box21: null, box22: null },
    medicalExpenses: { expenses: '4000.00', wageLossPlanIncome: false, attendantOrFacilityCare: false, meetsConditions: true },
  };
  for (const loss of [null, { netCapitalLosses: claim('10000.00') }, { nonCapitalLosses: claim('10000.00') }]) {
    const { amount } = estimate(null, { ...changes, ...loss });
    expect(amount('23500')).toBe(dollars('981.90'));
    expect(amount('42200')).toBe(dollars('981.90'));
    expect(amount('23600')).toBe(dollars('99018.10'));
    expect(amount('26000')).toBe(dollars(loss ? '89018.10' : '99018.10'));
    expect(amount('30100')).toBe(dollars('1003.58'));
    expect(amount('58080', 'SK428')).toBe(0);
    expect(amount('30300')).toBe(dollars('6129.00'));
    expect(amount('58120', 'SK428')).toBe(dollars('11440.00'));
    expect(amount('109')).toBe(dollars('2834.00'));
  }
});

test('Schedule 9 keeps the net income limit but switches rates at row 17, including T691 row 99', () => {
  // Net 254,414 x 75% = 190,810.50. After a 1,000 deduction row 19 is zero.
  // First 200 x 14.5% plus 800 x 33% before or 29% after. T691 takes 80% of each.
  const changes = { ...t5('2000.00', '253414.00'), donations: { charities: '1000.00', governments: zero,
    foreignUniversities: zero, unitedNationsAndForeignCharities: zero, ecologicalAndCultural: zero, ecologicalFeb2014To2015: zero } };
  for (const loss of [null, { netCapitalLosses: claim('1000.00') }, { nonCapitalLosses: claim('1000.00') }]) {
    const { amount, minimum } = estimate(null, { ...changes, ...loss });
    expect(amount('9', 'Schedule 9')).toBe(dollars('190810.50'));
    expect(amount('17', 'Schedule 9')).toBe(dollars(loss ? '253414.00' : '254414.00'));
    expect(amount('34900')).toBe(dollars(loss ? '261.00' : '293.00'));
    expect(minimum.part1[99]).toBe(dollars(loss ? '208.80' : '234.40'));
  }
});

const tuition = {
  canadianFees: zero, foreignFees: zero, unusedFederal: '5000.00', unusedSaskatchewan: '5000.00',
  trainingCreditLimit: zero, trainingCreditClaimed: zero, transferredOut: zero, monthsPartTime: 0,
  monthsFullTime: 0, disabilityOrImpairment: false, livedInSaskatchewanAtEndOf2024: true,
};

test('zero federal tax alone does not give a zero-tax note while Saskatchewan tax remains', () => {
  // 42,000 x 50% less 1,000 = 20,000. Federal tuition covers 20,000 - 16,129.
  // SK428 row 82 = 20,000 x 10.5% less 2,046.56, with no provincial tuition.
  const { amount, notes } = estimate(claim('1000.00', '2000.00'), {
    ...t5('42000.00'), tuition: { ...tuition, unusedSaskatchewan: zero },
  });
  expect(amount('41700')).toBe(0);
  expect(amount('82', 'SK428')).toBe(dollars('53.44'));
  expect(notes).toEqual([carry, room]);
});

test('Schedule 11 and SK(S11) use the reduced taxable income and leave more unused tuition', () => {
  // Lines 11 and 2 take 20,000 directly. Subtract 16,129 and 19,491 respectively.
  // Both taxes are zero even without the claim. The claim preserves tuition.
  const { amount, notes } = estimate(claim('1000.00'), { ...t5('42000.00'), tuition });
  expect(amount('32300')).toBe(dollars('3871.00'));
  expect(amount('58560', 'SK428')).toBe(dollars('509.00'));
  expect(amount('20', 'Schedule 11')).toBe(dollars('1129.00'));
  expect(amount('8', 'Schedule SK(S11)')).toBe(dollars('4491.00'));
  expect(notes).toEqual([noSaving]);
});

// G = box 18. T1 taxable = round(G / 2) - 1,000. Regular tax = 20,081.25 +
// 26% x (taxable - 114,750) - 2,338.71. T691 restores G - round(G / 2) at row 23.
// Minimum = 20.5% x (G - 1,000 - 177,882) - 1,169.36. Row 42 makes no adjustment.
test.each([
  ['339836.07', '168918.04', '31826.23', '31826.22'],
  ['339836.08', '168918.04', '31826.23', '31826.23'],
  ['339836.17', '168918.09', '31826.24', '31826.24'],
])('T691 at or one cent below regular tax for gain %s', (gain, taxable, regular, amt) => {
  const { minimum, amount } = estimate(claim('1000.00'), t5(gain));
  expect(amount('26000')).toBe(dollars(taxable));
  expect(minimum.part1[103]).toBe(dollars(amt));
  expect(minimum.part3[15]).toBe(dollars(regular));
  expect(minimum.part5[11]).toBe(0);
});
test('one cent of AMT due to the claim gives no number', () => {
  // .18 gives 31,826.24 regular and 31,826.25 minimum. Without the claim regular
  // tax increases by 260 and minimum by 205, so the same return is supported.
  expect(run(null, t5('339836.18')).status).toBe('estimate');
  expect(run(claim('1000.00'), t5('339836.18'))).toEqual({ status: 'unsupported', reasons: [{
    field: 'input', code: 'MINIMUM_TAX_OWED', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
  }] });
});
