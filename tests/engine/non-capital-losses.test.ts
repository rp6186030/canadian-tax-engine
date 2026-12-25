// Invented entries. Expectations from T1, SK428, T691 and T1A E (25).
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax, T691_T1_LINES } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { NON_CAPITAL_LOSS_QUESTIONS } from '../../engine/input/sections/nonCapitalLosses';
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
const field = 'nonCapitalLosses.claimed';
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions };
const claim = (claimed: string, available = claimed, meetsConditions = true) => ({ claimed, available, meetsConditions });
const income = (box13: string, box18 = zero) => ({ t5Slips: [{ box13, box18, hasOtherBoxesOrCodes: false }] });
const payments = (box10: string) => ({ t5007Slips: [{ box10, box11NeedsReview: false }] });
const run = (nonCapitalLosses: unknown, changes = {}) => calculateReturn({ ...base, nonCapitalLosses, ...changes }, files);
function estimate(loss: unknown, changes = {}) {
  const answer = run(loss, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1') => moneyAt(answer.result, { form, line });
  const notes = answer.checklist.filter(item => item.field === field);
  const draft = createDraft(2025);
  draft.lines.push(...answer.result.lines);
  return { ...answer, amount, notes, minimum: checkMinimumTax(draft, files.federal, false) };
}

test('omitted, blank and zero entries with either answer leave the entire estimate unchanged', () => {
  const { nonCapitalLosses, ...original } = base;
  const before = calculateReturn({ ...original, ...income('30000.00') }, files);
  expect(before.status).toBe('estimate');
  for (const loss of [nonCapitalLosses, claim(zero), claim(zero, zero, false)]) {
    expect(run(loss, income('30000.00'))).toEqual(before);
  }
});

test('T1 row 62 is voluntary and reduces both taxes, even without gains', () => {
  // 31,000 interest less 1,000. Federal 14.5% x 30,000 less 14.5% x 16,129.
  // SK 10.5% x 30,000 less 10.5% x 19,491. Without the claim add 250.
  const changes = income('31000.00');
  const loss = claim('1000.00', '1500.00');
  const { result, amount, outcome } = estimate(loss, changes);
  expect(result.lines.find(l => l.ref.line === '25200')).toEqual({
    ref: { form: 'T1', line: '25200' }, label: 'Non-capital losses of other years',
    value: { kind: 'money', amount: 100000 },
    working: 'You chose $1,000.00 from your unused non-capital losses of $1,500.00.',
    basis: [{ kind: 'input', name: field }, { kind: 'input', name: 'nonCapitalLosses.available' },
      { kind: 'input', name: 'nonCapitalLosses.meetsConditions' }],
  });
  for (const line of ['15000', '23400', '23600']) expect(amount(line)).toBe(3100000);
  expect(amount('25700')).toBe(100000);
  expect(amount('26000')).toBe(3000000);
  expect(amount('42000')).toBe(201129);
  expect(amount('42800')).toBe(110344);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 311473 });
  expect(estimate(null, changes).outcome).toEqual({ kind: 'balanceOwing', amount: 336473 });
  expect(estimate(loss, { ...changes, taxInstalments: '4000.00' }).outcome).toEqual({ kind: 'refund', amount: 88527 });
  expect(estimate(claim('1000.00'), changes).outcome).toEqual(outcome);
  expect(estimate(claim('1000.00', max), changes).outcome).toEqual(outcome);
  expect(run(claim('1000.01', '1000.00'), changes)).toEqual({ status: 'invalid', problems: [{
    field, message: 'The claim exceeds your unused non-capital losses. Check your CRA balance.',
  }] });
});

test('invalid groups, amounts and confirmations give field errors without repeating private text', () => {
  const secret = 'private-value';
  const bad = (loss: unknown, key = 'nonCapitalLosses') => {
    const answer = run(loss);
    expect(answer).toMatchObject({ status: 'invalid', problems: [{ field: key }] });
    expect(JSON.stringify(answer)).not.toContain(secret);
  };
  for (const value of [[], false, secret, { ...claim(zero), [secret]: secret }]) bad(value);
  for (const key of ['available', 'claimed', 'meetsConditions']) {
    const partial: Record<string, unknown> = claim(zero);
    delete partial[key];
    bad(partial, 'nonCapitalLosses.' + key);
    for (const value of [null, secret, 1, '', '1.2', '-0.01', '90071992547409.92']) {
      bad({ ...claim(zero), [key]: value }, 'nonCapitalLosses.' + key);
    }
  }
  expect(run(claim('1.00', zero), { taxYear: 2024 })).toMatchObject({ status: 'unsupported', reasons: [{ field: 'taxYear' }] });
});

test('T4002 chapter 5, CRA lines 21700 and 25200, and T691 row 41 note 9', () => {
  expect(NON_CAPITAL_LOSS_QUESTIONS).toEqual({
    available: [
      'How much do you have in unused non-capital losses from before 2025?',
      '- Use your own balance from your latest CRA assessment, reassessment or My Account. Include unrestricted farm losses.',
      '- Leave out amounts already used, carried back or expired. Leave this section blank if you have no losses to enter.',
      '- For losses from tax years ending after 2005, you can generally carry the unused amount forward up to 20 years.',
      '- Check with the CRA if you are unsure of the balance or a loss is close to expiring.',
    ].join('\n'),
    claimed: [
      'How much do you choose to deduct on line 25200 for 2025?',
      '- You can use up to your available balance against any type of income. Use the oldest losses of each type first.',
      '- Enter 0.00 to save the losses. If unsure, check with the CRA before claiming them.',
    ].join('\n'),
    meetsConditions: [
      'Do the losses you want to claim meet all these conditions? Answer no if unsure.',
      '- If you claim 0.00, you can answer no and still get an estimate.',
      '- None are restricted farm losses, fishing losses or limited partnership losses.',
      '- None began as a business investment loss. Look for a loss on shares or a debt of a corporation on your earlier return, under Business investment loss.',
      '- No part came from depreciation (capital cost allowance) or carrying charges such as interest on any of these properties:',
      '  - Rental or leasing property, including a multiple-unit residential building.',
      '  - A certified feature film or certified production.',
      '- No part came from resource expenditures or depletion allowances.',
    ].join('\n'),
  });
  expect(run(claim('0.01', '0.01', false))).toEqual({ status: 'unsupported', reasons: [{
    field: 'nonCapitalLosses.meetsConditions', code: 'NON_CAPITAL_LOSS_CONDITIONS', cra: 'T1 line 25200 and Form T691 row 41',
    message: 'Some losses need separate rules or a minimum tax adjustment for depreciation, carrying charges, resource expenditures or depletion allowances. Check the original loss with the CRA or enter 0.00 to continue without this claim.',
  }] });
  expect(run(null, { questions: { ...questions, lossesOfOtherYears: true } })).toEqual({ status: 'unsupported', reasons: [{
    field: 'questions.lossesOfOtherYears', code: 'LOSSES_OF_OTHER_YEARS', cra: 'T1 line 25200',
    message: 'Restricted farm losses need net farming income. The CRA guide describes fishing losses against net fishing income, which BrightTax does not cover. Business investment losses have different carryforward rules.',
  }] });
});

// T1 taxable T = 400,000 less claim. Regular = 8,319.38 + 20.5% x (T - 57,375)
// less 14.5% x 14,538. T691 minimum = 20.5% x (T + half claim - 177,882)
// less half of 2,108.01. Round both half amounts independently at rows 80 and 98.
test.each([
  ['311895.70', '88104.30', '12510.88', '12510.87'],
  ['311895.71', '88104.29', '12510.87', '12510.87'],
  ['311895.80', '88104.20', '12510.86', '12510.86'],
])('T691 minimum at or a penny below regular tax, claim %s', (claimed, taxable, regular, amt) => {
  const { amount, minimum } = estimate(claim(claimed), income('400000.00'));
  expect(T691_T1_LINES['25200']).toBe('used');
  expect(amount('26000')).toBe(dollars(taxable));
  expect(minimum.part1[103]).toBe(dollars(amt));
  expect(minimum.part3[15]).toBe(dollars(regular));
  expect(minimum.part5[11]).toBe(0);
});

test('a penny more on 25200 makes minimum tax payable and stops the estimate', () => {
  // At .81 regular falls to 12,510.85. Rounded half goes up a cent, so minimum stays 12,510.86.
  expect(run(claim('311895.81'), income('400000.00'))).toEqual({ status: 'unsupported', reasons: [{
    field: 'input', code: 'MINIMUM_TAX_OWED', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
  }] });
});
