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
  for (const rentalOrResource of [secret, 1, '', [], {}]) {
    bad({ ...claim('1.00'), rentalOrResource }, 'nonCapitalLosses.rentalOrResource');
  }
  expect(run(null, { netCapitalLosses: { ...claim(zero), rentalOrResource: false } })).toMatchObject({
    status: 'invalid', problems: [{ field: 'netCapitalLosses' }],
  });
  expect(run(claim('1.00', zero), { taxYear: 2024 })).toMatchObject({ status: 'unsupported', reasons: [{ field: 'taxYear' }] });
});

test('T4002 chapter 5, CRA lines 21700 and 25200, and T691 row 41 note 9', () => {
  expect(NON_CAPITAL_LOSS_QUESTIONS).toEqual({
    available: [
      'How much do you have in unused non-capital losses from before 2025?',
      '- This is usually a loss from your own business, farm, rental property or job that was more than your other income that year.',
      '- Leave out losses from selling investments such as shares or crypto-assets. Net capital losses go in the line 25300 section.',
      '- Enter the total non-capital loss balance from your latest CRA assessment, reassessment or My Account, without amounts already used, carried back or expired.',
      '- For losses from tax years ending after 2005, you can generally carry the unused amount forward up to 20 years. Check with the CRA if a loss is close to expiring.',
      '- Leave this section blank if you have no such losses. If unsure of the balance, leave it blank for now and ask the CRA. Your estimate will not include the loss until you enter it.',
    ].join('\n'),
    claimed: [
      'How much do you choose to deduct on line 25200 for 2025?',
      '- You can use up to your available balance against any type of income. Use the oldest losses of each type first.',
      '- Enter 0.00 to save the losses. If unsure, check with the CRA before claiming them.',
    ].join('\n'),
    meetsConditions: [
      'Do the losses you want to claim meet all these conditions? Answer no if unsure.',
      '- If you claim 0.00, you can answer no and still get an estimate.',
      '- None are net capital losses, limited partnership losses or fishing losses.',
      '- None are restricted farm losses. This is the part of a farm loss you could not deduct that year because farming was not your main source of income.',
      '- None began as a business investment loss. Check your earlier return for a loss on shares of a small business corporation or money it owed you.',
    ].join('\n'),
    rentalOrResource: [
      'Did any part of the losses you want to claim come from one of these? Leave this blank if unsure.',
      '- Depreciation (capital cost allowance) or carrying charges, such as mortgage interest, on a rental or leasing property or a multiple-unit residential building.',
      '- Depreciation or carrying charges on a certified feature film or certified production.',
      '- Resource expenditures or depletion allowances.',
      '- Answer no if the only depreciation was on ordinary business equipment, such as a laptop or shop fixtures you used yourself.',
    ].join('\n'),
  });
  expect(run(claim('0.01', '0.01', false))).toEqual({ status: 'unsupported', reasons: [{
    field: 'nonCapitalLosses.meetsConditions', code: 'NON_CAPITAL_LOSS_CONDITIONS', cra: 'T1 line 25200',
    message: 'BrightTax covers only ordinary business, property, employment and farm losses on line 25200. Net capital losses go in the line 25300 section. Check the type of loss with the CRA, or enter 0.00 to continue without this claim.',
  }] });
  expect(run(null, { questions: { ...questions, lossesOfOtherYears: true } })).toEqual({ status: 'unsupported', reasons: [{
    field: 'questions.lossesOfOtherYears', code: 'LOSSES_OF_OTHER_YEARS', cra: 'T1 line 25200',
    message: 'BrightTax does not cover these losses yet. Restricted farm losses can be used only against net farming income. For a fishing loss, ask the CRA whether you can use it against your 2025 income. Business investment losses have different carryforward rules. To continue without claiming them, answer no.',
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
  const { amount, minimum } = estimate({ ...claim(claimed), rentalOrResource: false }, income('400000.00'));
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

const note = (code: string, message: string, cra = 'T1 line 25200') => ({ field, code, message, cra });
const carry = note('NON_CAPITAL_LOSS_CARRYFORWARD',
  'For losses from tax years ending after 2005, you can generally carry the unused amount forward up to 20 years. Keep a record for each year and check with the CRA if a loss is close to expiring.');
const room = note('NON_CAPITAL_LOSS_ROOM',
  'You have taxable income left and unused non-capital losses. You can choose to claim more on line 25200.');
const excess = note('NON_CAPITAL_LOSS_EXCESS',
  'Part of your claim on line 25200 gives no further reduction in taxable income. You can lower the claim to keep that part until it expires.');
const reminder = ' A claim can still change unused tuition or the credits your spouse or common-law partner can use.';
const noSaving = note('NON_CAPITAL_LOSS_ZERO_TAX',
  'Your federal and Saskatchewan income tax would be zero even without the claim on line 25200. You could save these losses until they expire.' + reminder);
const choice = note('LOSS_CHOICE',
  'You can use net capital losses only against taxable capital gains. Non-capital losses can reduce any type of income. You choose how much of each to claim.',
  'T1 lines 25200 and 25300');

test('an unconfirmed balance with no claim adds only a records note', () => {
  for (const changes of [{}, income('30000.00'), { ...income(zero, '100.00'), netCapitalLosses: claim('1.00') }]) {
    const before = estimate(null, changes);
    const after = estimate(claim(zero, '100.00', false), changes);
    expect(after.result).toEqual(before.result);
    expect(after.outcome).toEqual(before.outcome);
    expect(after.notes).toEqual([note('NON_CAPITAL_LOSS_UNCONFIRMED',
      'Line 25200 is blank. Keep your records for each year and check the loss type and expiry with the CRA before claiming it.')]);
    expect(after.checklist.filter(item => item.field !== field)).toEqual(before.checklist);
  }
});

test('taxable income, remaining balance and tax before the claim give distinct reminders', () => {
  // 18,000 is above the federal basic amount but below SK. 16,000 is below both.
  expect(estimate(claim(zero, '1.00')).notes).toEqual([carry]);
  expect(estimate(claim(zero, '1.00'), income('18000.00')).notes).toEqual([carry, room]);
  expect(estimate(claim(zero, '1.00'), income('16000.00')).notes).toEqual([carry, room, note('NON_CAPITAL_LOSS_ZERO_TAX',
    'Your federal and Saskatchewan income tax is already zero. A claim would not lower it.' + reminder)]);
  const smaller = note('NON_CAPITAL_LOSS_ZERO_TAX',
    'Your federal and Saskatchewan income tax is zero with this claim. A smaller claim may give the same result and save more of the loss.' + reminder);
  expect(estimate(claim('2000.00'), income('18000.00')).notes).toEqual([smaller]);
  // 40,000 less 30,000 leaves 10,000, below both basic amounts. Even 25,000 leaves only 15,000.
  expect(estimate(claim('30000.00'), income('40000.00')).notes).toEqual([smaller]);
  expect(estimate(claim('2000.00', '2000.01'), income('18000.00')).notes).toEqual([carry, room, smaller]);
  // 30,000 net leaves tax even with a refund from instalments.
  expect(estimate(claim('1000.00', '1000.01'), { ...income('31000.00'), taxInstalments: '4000.00' }).notes).toEqual([carry, room]);
});

test('T1 25000 comes off first. One cent above the income left stays on 25200', () => {
  // Payments add 10 to both 23600 and 25700. Claim 99.99, 100 or 100.01 against 100.
  const changes = { ...income('100.00'), ...payments('10.00') };
  const below = estimate(claim('99.99', '100.01'), changes);
  expect(below.amount('26000')).toBe(1);
  expect(below.notes).toEqual([carry, room, noSaving]);
  const at = estimate(claim('100.00', '100.01'), changes);
  expect(at.amount('26000')).toBe(0);
  expect(at.notes).toEqual([carry, noSaving]);
  const over = estimate(claim('100.01'), changes);
  expect(over.amount('25200')).toBe(10001);
  expect(over.amount('25700')).toBe(11001);
  expect(over.amount('26000')).toBe(0);
  expect(over.minimum.part1[1]).toBe(-1);
  expect(over.notes).toEqual([excess, noSaving]);
  expect(estimate(claim('0.01')).notes).toEqual([excess, noSaving]);
});

const expenses = (keys: readonly string[], insurance: string) =>
  ({ ...Object.fromEntries(keys.map(key => [key, zero])), insurance });
const rental = (loss: string) => ({ rentalIncome: { grossRents: zero, otherIncome: zero,
  expenses: expenses(expenseKeys, loss), personalPortion: zero, meetsConditions: true } });
const business = (loss: string, sales = zero) => ({ selfEmployment: { kind: 'business', sales, otherIncome: zero,
  expenses: expenses(costKeys, loss), goodsSold: null, homeOffice: null, meetsConditions: true } });

test.each([['RENTAL_LOSS_CARRY', rental], ['BUSINESS_LOSS_CARRY', business]] as const)(
  'T1A counts 25300 but excludes 25200 for %s', (code, activity) => {
    // T1A A = 100 + 10. B = 60 + 10 + 40. No carryover, even with 25200.
    const changes = { ...income(zero, '200.00'), ...payments('10.00'), ...activity('60.00') };
    const mixed = estimate(claim('0.01'), { ...changes, netCapitalLosses: claim('40.00') });
    expect(mixed.amount('25700')).toBe(5001);
    expect(mixed.notes).toEqual([excess, choice, noSaving]);
    expect(mixed.checklist.filter(item => item.field === 'netCapitalLosses.claimed')).toEqual([]);
    // One cent more on 25300 instead gives L = 0.01, regardless of 25200.
    expect(run(claim('0.01'), { ...changes, netCapitalLosses: claim('40.01') })).toMatchObject({
      status: 'unsupported', reasons: [{ code, field: 'netCapitalLosses.claimed' }],
    });
    // The existing stop still applies where a loss of 100.01 already exceeds 100.
    const over = { ...changes, ...activity('100.01') };
    expect(run(claim('1.00'), over)).toEqual(run(null, over));
    expect(run(claim('1.00'), over)).toMatchObject({ status: 'unsupported', reasons: [{ code }] });
  });

test('T691 combines rows 50 and 51 before rounding and leaves 25300 out of row 53', () => {
  // 30,000 + 200 / 2 less 0.01 dues, 100.01 non-capital and 40 capital gives 29,959.98.
  // Row 23 restores 100. Row 80 = 50% x (100.01 + 0.01), once. Row 82 = 30,109.99.
  const { minimum, notes } = estimate(claim('100.01'), { ...income('30000.00', '200.00'),
    otherDues: { amount: '0.01', meetsConditions: true }, netCapitalLosses: claim('40.00') });
  expect(minimum.part1).toMatchObject({
    1: 2995998, 23: 10000, 34: 3005998, 41: 0, 42: 0, 43: 0, 44: 3005998,
    48: 10001, 49: 0, 50: 10001, 51: 1, 52: 0, 53: 10002, 54: 10002,
    63: 10002, 78: 10002, 80: 5001, 81: 3005998, 82: 3010999,
  });
  expect(notes).toEqual([choice]);
});

test('oversized totals report fields before Step 4 or T691 can overflow', () => {
  // MAX is safe alone. A cent of 25000 or 25300 puts 25700 over MAX.
  expect(estimate(claim(max)).amount('25200')).toBe(Number.MAX_SAFE_INTEGER);
  for (const changes of [payments('0.01'), { ...income(zero, '0.02'), netCapitalLosses: claim('0.01') }]) {
    expect(run(claim(max), changes)).toEqual({ status: 'invalid', problems: [{
      field, message: 'The deductions on lines 25000, 25200 and 25300 are too large together. Check the entries.',
    }] });
  }
  // With no income, a cent of dues overflows signed row 1. Matching income instead
  // makes row 1 fit but pushes row 53 (dues) or 78 (interest) over MAX.
  const dues = { otherDues: { amount: '0.01', meetsConditions: true } };
  const fees = { investmentExpenses: { carryingCharges: zero, interestExpenses: '0.01', otherExpenses: zero, meetsConditions: true } };
  for (const changes of [dues, { ...income('0.01'), ...dues }, { ...income('0.01'), ...fees }]) {
    expect(run(claim(max), changes)).toEqual({ status: 'invalid', problems: [{
      field, message: 'The claim and other amounts make the minimum tax calculation too large. Check the entries.',
    }] });
  }
  // Box 18 x 50% plus MAX workers’ compensation. The claim never reduces 15000.
  expect(run(claim('0.01'), { ...income(zero, '0.02'), ...payments(max) })).toMatchObject({
    status: 'invalid', problems: [{ field: 't5007Slips[0].box10' }],
  });
});

test('T2209 note 3 deducts 25300 only, even with both losses. T2036 uses the same denominator', () => {
  // Net = 44,000 + 2,000 x 50% + 5,000. Note 3 = 50,000 - 1,000. Taxable = 39,000.
  // Federal 5,655 - 2,338.71 and SK 4,095 - 2,046.56. Multiply by 5/49 for each credit.
  // Both fit within 750. Balance = 3,316.29 + 2,048.44 - 338.40 - 209.02.
  const answer = run(claim('10000.00'), { ...income('44000.00', '2000.00'), netCapitalLosses: claim('1000.00'),
    foreignIncomeConditions: true, foreignTaxConditions: true,
    foreignIncome: [{ country: 'USA', interest: zero, dividends: '5000.00', taxPaid: '750.00' }] });
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  expect(moneyAt(answer.result, { form: 'T1', line: '26000' })).toBe(3900000);
  for (const [form, line, tax] of [['T2209', '2', '3,316.29'], ['T2036', '4', '2,048.44']]) {
    expect(answer.result.lines.find(l => l.ref.form === form && l.ref.line === line)?.working)
      .toBe(`$5,000.00 divided by ($50,000.00 minus $1,000.00) times $${tax}`);
  }
  expect(moneyAt(answer.result, { form: 'T1', line: '40500' })).toBe(33840);
  expect(moneyAt(answer.result, { form: 'SK428', line: '70' })).toBe(20902);
  expect(answer.outcome).toEqual({ kind: 'balanceOwing', amount: 481731 });
});

test('a business profit still earns the same CPP on Schedule 8 Part 4', () => {
  // 43,500 less 3,500 = 40,000. Base 9.9% = 3,960. First additional 2% = 800.
  // Half of base goes to 31000. Half plus 800 goes to 22200. Total payable 4,760.
  for (const loss of [null, claim('1000.00')]) {
    const { amount, minimum } = estimate(loss, business(zero, '43500.00'));
    expect(amount('31000')).toBe(198000);
    expect(amount('42100')).toBe(476000);
    expect(amount('22200')).toBe(278000);
    expect(amount('23600')).toBe(4072000);
    expect(amount('26000')).toBe(loss ? 3972000 : 4072000);
    expect(minimum.part1[63]).toBe(loss ? 378000 : 278000);
  }
  // Even a normal positive CPP deduction overflows row 63 with MAX on 25200.
  expect(run(claim(max), business(zero, '43500.00'))).toMatchObject({ status: 'invalid', problems: [{ field }] });
});

test('Schedule 2 and SK(S2) use the other person’s income for transfers', () => {
  // Partner has 10,000 taxable, below both basic amounts. Both pension amounts transfer in full.
  // Claimant: 31,000 less 1,000. Federal 4,350 - 14.5% x 18,129. SK 3,150 - 10.5% x 20,491.
  const common = { ageAmount: zero, disabilityAmount: zero, tuitionUsed: zero };
  const { amount, outcome } = estimate(claim('1000.00'), {
    ...income('31000.00'), maritalStatus: 'married',
    partner: { netIncome: '10000.00', claimPartnerAmount: false, meetsConditions: true },
    partnerTransfers: {
      taxableIncome: '10000.00',
      federal: { ...common, pensionIncomeAmount: '2000.00', basicPersonalAmount: '16129.00', tuitionTransferred: zero, line96: zero },
      saskatchewan: { ...common, pensionIncomeAmount: '1000.00', basicPersonalAmount: '19491.00', seniorSupplementary: zero, line31: zero },
    },
  });
  expect(amount('32600')).toBe(200000);
  expect(amount('58640', 'SK428')).toBe(100000);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 271973 });
});

test('tuition is saved even with zero tax, and federal zero alone is insufficient', () => {
  // 21,000 less 1,000 leaves 20,000 on Schedule 11 row 11 and SK(S11) row 2.
  // Tuition used = 20,000 less the basic amounts of 16,129 and 19,491 respectively.
  const tuition = { canadianFees: zero, foreignFees: zero, unusedFederal: '5000.00', unusedSaskatchewan: '5000.00',
    trainingCreditLimit: zero, trainingCreditClaimed: zero, transferredOut: zero, monthsPartTime: 0,
    monthsFullTime: 0, disabilityOrImpairment: false, livedInSaskatchewanAtEndOf2024: true };
  const loss = claim('1000.00', '2000.00');
  const both = estimate(loss, { ...income('21000.00'), tuition });
  expect(both.amount('32300')).toBe(387100);
  expect(both.amount('58560', 'SK428')).toBe(50900);
  expect(both.amount('20', 'Schedule 11')).toBe(112900);
  expect(both.amount('8', 'Schedule SK(S11)')).toBe(449100);
  expect(both.notes).toEqual([carry, room, noSaving]);
  const federalOnly = estimate(loss, { ...income('21000.00'), tuition: { ...tuition, unusedSaskatchewan: zero } });
  expect(federalOnly.amount('41700')).toBe(0);
  expect(federalOnly.amount('82', 'SK428')).toBe(5344); // 2,100 less 2,046.56
  expect(federalOnly.notes).toEqual([carry, room]);
});

test('mixed claims compare one at a time and give one zero-tax reminder', () => {
  // Net 18,000. Either claim of 2,000 leaves 16,000 below both basic amounts.
  // Dropping both would restore federal tax. Removing 25200 alone saves that loss.
  const mixed = estimate(claim('2000.00'), { ...income('14000.00', '8000.00'), netCapitalLosses: claim('2000.00') });
  expect(mixed.notes).toEqual([choice, noSaving]);
  expect(mixed.checklist.filter(item => item.code.endsWith('LOSS_ZERO_TAX'))).toEqual([noSaving]);
  // Conversely, removing 25200 leaves 17,999.99 above the federal threshold.
  // Removing 25300 alone still leaves 16,000. Keep the existing 25300 reminder.
  const small = estimate(claim('2000.00'), { ...income('14000.00', '8000.00'), netCapitalLosses: claim('0.01') });
  expect(small.notes).toEqual([choice]);
  expect(small.checklist.filter(item => item.code.endsWith('LOSS_ZERO_TAX')).map(i => i.code)).toEqual(['CAPITAL_LOSS_ZERO_TAX']);
});

test('an excess on 25300 itself still warrants the T1A reminder beside 25200', () => {
  // 100 gain less 60 carrying charges leaves 40. 25300 of 40.01 gives T1A G of one cent.
  const mixed = estimate(claim('1.00'), { ...income(zero, '200.00'), netCapitalLosses: claim('40.01'),
    investmentExpenses: { carryingCharges: '60.00', interestExpenses: zero, otherExpenses: zero, meetsConditions: true } });
  expect(mixed.notes).toEqual([excess, choice, noSaving]);
  expect(mixed.checklist.filter(item => item.field === 'netCapitalLosses.claimed').map(i => i.code)).toEqual(['CAPITAL_LOSS_EXCESS']);
});

test('rental loss with ordinary pay passes even if all of it needs the row 41 adjustment', () => {
  // T691 row 1 = 70,000 − 5,000. Even restoring 5,000 on row 41 leaves 93 below 177,882.
  const pay = { t4Slips: [{ box10: 'SK', box14: '70000.00', box16: null, box16A: null, box18: null,
    box20: null, box22: null, box24: zero, box26: zero, box28: { cppQpp: false, ei: false, ppip: false },
    box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false }] };
  const loss = claim('5000.00');
  const ordinary = run({ ...loss, rentalOrResource: false }, pay);
  expect(ordinary).toMatchObject({ status: 'estimate' });
  for (const answer of [{}, { rentalOrResource: true }, { rentalOrResource: null }]) {
    expect(run({ ...loss, ...answer }, pay)).toEqual(ordinary);
    expect(run({ ...claim(zero, zero, false), ...answer }, pay)).toEqual(run(null, pay));
  }
});

test('T691 tests the full claim only when adjustment is possible and the first check passes', () => {
  // 400,000 interest. Row 41 = row 48 restores the claim in full. Row 80 is zero.
  // Row 103 = 20.5% × (400,000 − 177,882) − round(2,108.01 × 50%) = 44,480.18.
  // T1 42000 = 36,495.57 + 29% × (400,000 − claim − 177,882) − 2,108.01.
  const changes = income('400000.00');
  for (const [claimed, regular] of [['187315.84', 4448019], ['187315.87', 4448018]] as const) {
    const a = estimate({ ...claim(claimed), rentalOrResource: true }, changes);
    const draft = createDraft(2025);
    draft.lines.push(...a.result.lines);
    const full = checkMinimumTax(draft, files.federal, false, dollars(zero), dollars(zero), 'full');
    const amount = dollars(claimed);
    expect(full.part1).toMatchObject({ 1: 40000000 - amount, 41: amount, 43: amount, 44: 40000000,
      48: amount, 49: amount, 50: 0, 53: 0, 54: 0, 78: 0, 80: 0, 81: 40000000, 82: 40000000,
      93: 40000000, 103: 4448018 });
    expect(full.part3[15]).toBe(regular);
    expect(full.part5[11]).toBe(0);
  }
  // A cent more reduces regular tax to 44,480.17. With 41 at zero only half is added back.
  const loss = claim('187315.88');
  expect(estimate({ ...loss, rentalOrResource: false }, changes).amount('42000')).toBe(4448017);
  for (const answer of [{}, { rentalOrResource: true }, { rentalOrResource: null }]) {
    expect(run({ ...loss, ...answer }, changes)).toEqual({ status: 'unsupported', reasons: [{
      field: 'nonCapitalLosses.rentalOrResource', code: 'NON_CAPITAL_LOSS_MINIMUM_TAX', cra: 'Form T691 row 41; T1 line 41700',
      message: 'Alternative minimum tax may apply. BrightTax tested your whole claim because losses from rental or leasing property, certified films, resource expenditures or depletion allowances can need an adjustment on Form T691. If none of your loss came from these, answer no to that question. Otherwise, check Form T691 or enter 0.00 on line 25200 to leave out this claim.',
    }] });
    // At 311,895.81 even the first check is one cent over, so no follow-up question.
    expect(run({ ...claim('311895.81'), ...answer }, changes)).toMatchObject({
      status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED' }],
    });
  }
});

test('a claim alone activates the total-income check and cannot hide a cent over the limit', () => {
  // Box 18 gives 1 cent on 12700. Line 25200 only reduces taxable income, after 15000.
  expect(run(claim('0.01'), income(max, '0.02'))).toEqual({ status: 'invalid', problems: [{
    field: 'capitalGains', message: 'These amounts make a total too large to calculate safely. Check the entries.',
  }] });
  // Interest MAX − 1 cent gives exactly MAX on 15000. Row 23 adds the other cent.
  // With a 2-cent claim, row 34 is MAX − 1 and row 80 is 1. The full row 41 overflows row 44.
  const changes = income('90071992547409.90', '0.02');
  expect(estimate({ ...claim('0.02'), rentalOrResource: false }, changes).minimum.part1[82]).toBe(Number.MAX_SAFE_INTEGER);
  expect(run(claim('0.02'), changes)).toEqual({ status: 'invalid', problems: [{
    field, message: 'The claim and other amounts make the minimum tax calculation too large. Check the entries.',
  }] });
});
