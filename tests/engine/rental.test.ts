// T776, 5000-R, T1A and T691 E (25). Amounts below are from the printed forms.
import { describe, expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { coOwnerHelp, rentalConditionsQuestion } from '../../engine/input/sections/rentalIncome';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type Basis, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const zero = '0.00';
const empty = {
  advertising: zero, insurance: zero, interestAndBankCharges: zero, office: zero, professionalFees: zero,
  management: zero, repairs: zero, salaries: zero, propertyTaxes: zero, travel: zero, utilities: zero, other: zero,
};
type Changes = Record<string, unknown>;
const rental = (grossRents = zero, expenses: Changes = {}, personalPortion = zero, otherIncome = zero) =>
  ({ grossRents, expenses: { ...empty, ...expenses }, personalPortion, otherIncome, meetsConditions: true });
const entries = (rentalIncome: unknown, changes: Changes = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, rentalIncome, ...changes,
});
const interest = (noSlip: string) => ({ otherInterest: { noSlip, creditedNotReceived: zero, onTaxRefund: zero } });
const tips = (tips: string) => ({ otherEmploymentIncome: { tips, occasionalEarnings: zero, meetsConditions: true } });
const run = (rent: unknown, changes?: Changes) => calculateReturn(entries(rent, changes), files);
function estimate(rent: unknown, changes?: Changes) {
  const answer = run(rent, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1') => moneyAt(answer.result, { form, line });
  return { ...answer, amount };
}
function minimum(answer: ReturnType<typeof estimate>) {
  const draft = createDraft(2025);
  draft.lines.push(...answer.result.lines);
  return checkMinimumTax(draft, files.federal, false);
}
const t776 = (line: string) => ({ form: 'T776' as const, line });
const from = (line: string): Basis => ({ kind: 'line', ref: t776(line) });
const input = (key: string): Basis => ({ kind: 'input', name: 'rentalIncome.' + key });
const costRows = [
  ['8521', 'Advertising', 'advertising', '1.01'],
  ['8690', 'Insurance', 'insurance', '2.02'],
  ['8710', 'Interest and bank charges', 'interestAndBankCharges', '3.03'],
  ['8810', 'Office expenses', 'office', '4.04'],
  ['8860', 'Professional fees (including legal and accounting fees)', 'professionalFees', '5.05'],
  ['8871', 'Management and administration fees', 'management', '6.06'],
  ['8960', 'Repairs and maintenance', 'repairs', '7.07'],
  ['9060', "Salaries, wages, and benefits (including employer's contributions)", 'salaries', '8.08'],
  ['9180', 'Property taxes', 'propertyTaxes', '9.09'],
  ['9200', 'Travel', 'travel', '10.10'],
  ['9220', 'Utilities', 'utilities', '11.11'],
  ['9270', 'Other expenses', 'other', '12.12'],
] as const;

describe('Form T776 and T1 row 13', () => {
  test('the whole ledger in order, including both transfers and every source', () => {
    // 8141 + 8230 = 120 + 10.50. A = (1 + ... + 12) × 1.01 = 78.78.
    // 1 = 78.78 - 8.28 = 70.50. 9369 through 9946 = 130.50 - 70.50 = 60.
    const costs = Object.fromEntries(costRows.map(([, , key, value]) => [key, value]));
    const answer = estimate(rental('120.00', costs, '8.28', '10.50'));
    const line = (id: string, label: string, value: string, working: string, ...basis: Basis[]) => ({
      ref: id === '12599' || id === '12600' ? { form: 'T1', line: id } : t776(id),
      label, value: { kind: 'money', amount: dollars(value) }, working, basis,
    });
    const ledger = answer.result.lines.filter(({ ref }) => ref.form === 'T776' || ['12599', '12600'].includes(ref.line));
    expect(ledger).toEqual([
      line('8141', 'Total of all your gross rents in the year you receive them', '120.00', 'Gross rents for all units', input('grossRents')),
      line('8230', 'Other income (for example, premiums and leases, sharecropping)', '10.50', 'Other rental income for all properties', input('otherIncome')),
      line('8299', 'Total gross rental income', '130.50', '$120.00 + $10.50. Any other line in this total is blank', from('8141'), from('8230')),
      ...costRows.map(([id, label, key, value]) => line(id, label, value, 'Total before personal use', input('expenses.' + key))),
      line('A', 'Total expenses', '78.78', '$1.01 + $2.02 + $3.03 + $4.04 + $5.05 + $6.06 + $7.07 + $8.08 + $9.09 + $10.10 + $11.11 + $12.12. Any other line in this total is blank',
        ...costRows.map(([id]) => from(id))),
      line('9949', 'Total for personal portion', '8.28', 'Personal share of total expenses', input('personalPortion')),
      line('1', 'Deductible expenses', '70.50', '$78.78 minus $8.28. Line 9366 is blank', from('A'), from('9949')),
      line('9369', 'Net income (loss) before adjustments', '60.00', '$130.50 minus $70.50', from('8299'), from('1')),
      line('3', 'Subtotal', '60.00', 'Sole owner. Use all of line 9369. Amount 2 and line 9945 are blank', from('9369'), input('meetsConditions')),
      line('4', 'Subtotal', '60.00', 'Amount 3. Line 9947 is blank', from('3')),
      line('5', 'Subtotal', '60.00', 'Amount 4. Line 9948 is blank', from('4')),
      line('6', 'Net income (loss)', '60.00', 'Amount 5. No capital cost allowance claimed on line 9936', from('5'),
        { kind: 'input', name: 'questions.rentalExceptions' }),
      line('9946', 'Your net income (loss)', '60.00', 'Amount 6 for a sole owner', from('6')),
      line('12599', 'Rental income (complete Form T776) Gross', '130.50', 'Form T776, line 8299', from('8299')),
      line('12600', 'Rental income (complete Form T776) Net', '60.00', 'Form T776, line 9946', from('9946')),
    ]);
    for (const id of ['21', '28', '15000', '23400', '23600', '26000']) expect(answer.amount(id)).toBe(6000);
    expect(answer.checklist).toContainEqual({
      code: 'RENTAL_NO_CCA', field: 'rentalIncome', cra: null,
      message: 'This estimate leaves out capital cost allowance (CCA). You can claim any amount from zero to the maximum allowed for the year. You cannot use CCA to create or increase a rental loss.',
    });
  });

  test('other income alone, no expenses, no employment credit, balance and refund', () => {
    // 5000-R pages 5–6: 30,000 × 14.5% - round(16,129 × 14.5%) = 2,011.29.
    // SK428: 30,000 × 10.5% - round(19,491 × 10.5%) = 1,103.44. Total 3,114.73.
    const only = rental(zero, {}, zero, '30000.00');
    const answer = estimate(only);
    expect(answer.result.lines.filter(row => row.ref.form === 'T776' && row.ref.line === 'A')).toEqual([{
      ref: t776('A'), label: 'Total expenses', value: { kind: 'money', amount: 0 }, working: 'No rental expenses entered', basis: [input('expenses')],
    }]);
    expect(answer.amount('42000')).toBe(201129);
    expect(answer.amount('42800')).toBe(110344);
    expect(answer.outcome).toEqual({ kind: 'balanceOwing', amount: 311473 });
    expect(estimate(only, { taxInstalments: '4000.00' }).outcome).toEqual({ kind: 'refund', amount: 88527 });
  });

  test.each([['0.99', 99], ['1.00', 100]])('personal portion %s up to the entire cost', (personal, net) => {
    // 1.00 - (1.00 - personal portion) = personal portion.
    const answer = estimate(rental('1.00', { insurance: '1.00' }, personal));
    expect(answer.amount('12600')).toBe(net);
    expect(answer.result.lines.find(row => row.ref.form === 'T776' && row.ref.line === 'A')).toEqual({
      ref: t776('A'), label: 'Total expenses', value: { kind: 'money', amount: 100 },
      working: 'Line 8690. Any other line in this total is blank', basis: [from('8690')],
    });
    expect(answer.result.lines.some(row => row.ref.line === '8521')).toBe(false);
  });
});

describe('deductions without a separate T776 expense line', () => {
  // T4036 ch. 3: elect to deduct a ramp paid for in 2025. Gross 12,000
  // less 3,000 gives net 9,000. With 50,000 interest, taxable = 59,000.
  // Federal 8,319.38 + 1,625 × 20.5% - 2,338.71 = 6,313.80.
  // SK 5,613.62 + 5,537 × 12.5% - 2,046.56 = 4,259.19.
  // T4036 ch. 2: 6,000 earned less 12,000 of prior rent written off
  // leaves a 6,000 loss. Federal 44,000 × 14.5% - 2,338.71 = 4,041.29.
  // SK 44,000 × 10.5% - 2,046.56 = 2,573.44.
  test.each([
    ['wheelchair ramp', '12000.00', '3000.00', '9000.00', '59000.00', '10572.99'],
    ['uncollectible rent', '6000.00', '12000.00', '-6000.00', '44000.00', '6614.73'],
  ])('%s is deducted once and gross rents stay intact', (_, gross, other, net, taxable, balance) => {
    const answer = estimate(rental(gross, { other }), interest('50000.00'));
    expect(answer.amount('9270', 'T776')).toBe(dollars(other));
    expect(answer.amount('12599')).toBe(dollars(gross));
    expect(answer.amount('12600')).toBe(dollars(net));
    expect(answer.amount('26000')).toBe(dollars(taxable));
    expect(answer.outcome).toEqual({ kind: 'balanceOwing', amount: dollars(balance) });
  });
});

const withdrawal = (box22: string) => ({ t4rspSlips: [{ box22, hasOtherAmounts: false, meetsConditions: true }] });
const retiring = (box67: string) => ({ t4Slips: [{
  box10: 'SK', box14: zero, box16: null, box16A: null, box18: null, box20: null, box22: null,
  box24: zero, box26: zero, box28: { cppQpp: false, ei: false, ppip: false },
  box44: null, box52: null, box55: null, box67, hasOtherBoxesOrCodes: false,
}] });

test('net rent, a T4RSP withdrawal and a retiring allowance each enter total income once', () => {
  // T776 12,000 - 3,000 = 9,000. T1 row 21 adds T4RSP box 22 and T4 box 67.
  // Tax at 30,000 is 4,350 - 2,338.71 federal plus 3,150 - 2,046.56 SK.
  const answer = estimate(rental('12000.00', { other: '3000.00' }), { ...withdrawal('15000.00'), ...retiring('6000.00') });
  expect(answer.amount('12600')).toBe(900000);
  expect(answer.amount('12900')).toBe(1500000);
  expect(answer.amount('13000')).toBe(600000);
  expect(answer.amount('15000')).toBe(3000000);
  expect(answer.outcome).toEqual({ kind: 'balanceOwing', amount: 311473 });
});

describe('T1A Part 2 and T691 Part 1', () => {
  const lossReason = { status: 'unsupported', reasons: [{
    code: 'RENTAL_LOSS_CARRY', field: 'rentalIncome', cra: 'T1 lines 15000, 23600 and 25000; Form T1A Part 2',
    message: 'Your rental loss leaves total income below zero or may create a non-capital loss to carry to another year. BrightTax cannot calculate this. Check Form T1A.',
  }] };
  const possibleTax = { status: 'unsupported', reasons: [{
    code: 'RENTAL_MINIMUM_TAX', field: 'rentalIncome.minimumTaxCarryingCharges', cra: 'Form T691 Part 1, lines 5 to 7',
    message: 'Enter your share of rental carrying charges for Form T691. Include the qualifying interest and financing costs you deducted this year, such as the deductible part of a mortgage processing fee. Leave out routine bank account fees and depreciation. Enter 0.00 if none apply. If unsure, check with the CRA.',
  }] };
  test.each([['99.99', -1, 1, 0], ['100.00', 0, 0, 0], ['100.01', 1, 0, 1]])(
    'rent %s against 100 in interest, including a one-cent loss and profit', (gross, net, adjustment, before) => {
      // Row 7 = max(0, 100 - gross). The screen uses the smallest C giving
      // that worst case. Income of 1.00 plus rent less 100 goes to row 1.
      const answer = estimate(rental(gross, { interestAndBankCharges: '100.00' }), interest('1.00'));
      expect(answer.amount('12600')).toBe(net);
      expect(answer.amount('15000')).toBe(100 + net);
      expect(minimum(answer).part1).toMatchObject({
        1: 100 + net, 5: adjustment, 6: before, 7: adjustment, 12: 100 + before, 13: 100 + before, 27: 100 + before,
      });
    });

  test('a loss cannot exceed other income after deductions, including T5007', () => {
    // T1A C = 100, D = 99.99 / 100 / 100.01. Only the first has G > 0.
    const loss = rental(zero, { repairs: '100.00' });
    expect(run(loss, interest('99.99'))).toEqual(lossReason);
    expect(estimate(loss, interest('100.00')).amount('26000')).toBe(0);
    expect(estimate(loss, interest('100.01')).amount('26000')).toBe(1);
    // C = 100. D = 100.01 less line 22100 of .01 or .02. A cent left in G stops the return.
    const investment = (amount: string) => ({ ...interest('100.01'),
      investmentExpenses: { carryingCharges: amount, interestExpenses: zero, otherExpenses: zero, meetsConditions: true } });
    expect(estimate(loss, investment('0.01')).amount('23600')).toBe(0);
    expect(run(loss, investment('0.02'))).toEqual(lossReason);
    // 14700 adds 200 to D, then 25000 adds it to C. Positive 23600 alone cannot absorb a loss.
    const benefits = { t5007Slips: [{ box10: '200.00', box11NeedsReview: false }] };
    expect(run(loss, { ...interest('99.99'), ...benefits })).toEqual(lossReason);
    expect(estimate(loss, { ...interest('100.00'), ...benefits }).amount('26000')).toBe(0);
  });

  test.each([['183586.17', 116935], ['183586.21', 116936]])(
    'full loss %s leaves minimum tax one cent below or equal to the available credit', (loss, grossTax) => {
      // Interest income exactly offsets the loss. Regular tax and T691 row 1 are zero.
      // Row 98 = 50% × round(16,129 × 14.5%) = 1,169.36. Row 97 =
      // round((loss - 177,882) × 20.5%). This gives 1,169.35 or 1,169.36 respectively.
      const answer = estimate(rental(zero, { interestAndBankCharges: loss }), interest(loss));
      const check = minimum(answer);
      expect(check.part1).toMatchObject({ 1: 0, 7: dollars(loss), 12: dollars(loss), 93: dollars(loss), 97: grossTax, 98: 116936, 103: 0 });
      expect(check.part5[11]).toBe(0);
      expect(answer.outcome).toEqual({ kind: 'zero' });
    });

  test('one more cent of loss can mean one cent of minimum tax, including ambiguous charges', () => {
    // 183,586.22 - 177,882 = 5,704.22. × 20.5% = 1,169.3651 → 1,169.37.
    // All borrowing interest gives exactly 0.01 due. With bank fees or personal
    // interest C could be smaller. The upper bound must still refuse without
    // asserting liability. Even 8710 blank cannot exclude interest under 9270.
    const income = interest('183586.22');
    for (const entry of [
      rental(zero, { interestAndBankCharges: '183586.22' }),
      rental('100.00', { interestAndBankCharges: '183687.22' }, '1.00'),
      rental(zero, { interestAndBankCharges: '0.01', other: '183586.21' }),
      rental(zero, { other: '183586.22' }),
    ]) expect(run(entry, income)).toEqual(possibleTax);
    // A dollar of personal use really is removed before bounding the loss.
    expect(estimate(rental(zero, { interestAndBankCharges: '183587.21' }, '1.00'), interest('183586.21')).amount('15000')).toBe(0);
  });
});

describe('downstream forms', () => {
  const canadaWorkersBenefit = { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: zero, advancedDisability: zero };
  const medicalExpenses = { expenses: '1000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false };
  test('rental income is neither Schedule 6 working income nor 45200 earned income', () => {
    const answer = estimate(rental('5000.00'), { canadaWorkersBenefit, medicalExpenses });
    expect(answer.amount('5', 'Schedule 6')).toBe(0);
    expect(answer.amount('15', 'Schedule 6')).toBe(500000);
    expect(answer.amount('45300')).toBe(0);
    expect(answer.amount('45200')).toBe(0);
    // 4,390 earned minus 390 rental loss leaves 4,000 net. 1,000 - 3% × 4,000
    // = 880 eligible. 25% of that gives 220, with no income reduction (D1 p9).
    const loss = estimate(rental(zero, { insurance: '390.00' }), { ...tips('4390.00'), medicalExpenses });
    expect(loss.amount('33200')).toBe(88000);
    expect(loss.amount('45200')).toBe(22000);
    expect(loss.outcome).toEqual({ kind: 'refund', amount: 22000 });
  });
  test('Schedule 6 uses net rent for the reduction and Schedule 9 for the donation limit', () => {
    // 10,000 working income gives min(7,000 × 27%, 1,633). Net income
    // 10,000 + 18,855 - 1,000 = 27,855. Subtract 15% × 1,000 = 150.
    // Schedule 9 line 6 limits 21,000 to 75% × 27,855 = 20,891.25.
    const donations = { charities: '21000.00', governments: zero, foreignUniversities: zero,
      unitedNationsAndForeignCharities: zero, ecologicalAndCultural: zero, ecologicalFeb2014To2015: zero };
    const answer = estimate(rental('18855.00', { repairs: '1000.00' }), { ...tips('10000.00'), canadaWorkersBenefit, donations });
    expect(answer.amount('5', 'Schedule 6')).toBe(1000000);
    expect(answer.amount('15', 'Schedule 6')).toBe(2785500);
    expect(answer.amount('45300')).toBe(148300);
    expect(answer.amount('34000', 'Schedule 9')).toBe(2089125);
  });
  test.each([['0.99', 0], ['1.00', 0], ['1.01', 0], ['1.02', 1]])('EI repayment with net rent %s', (gross, repayment) => {
    // T4E: 81,124 + 1,000 + rent less 82,125. Multiply positive excess by 30%.
    // One cent rounds to zero, two cents to one. Only a positive amount reaches 42200.
    const answer = estimate(rental(gross), { ...interest('81124.00'),
      t4eSlips: [{ box7: '30%', box14: '1000.00', box15: '1000.00', hasStoppingBoxes: false }] });
    expect(answer.amount('23500')).toBe(repayment);
    expect(answer.amount('23600')).toBe(8212400 + dollars(gross) - repayment);
    if (repayment) expect(answer.amount('42200')).toBe(1);
    else expect(answer.result.lines.some(row => row.ref.line === '42200')).toBe(false);
  });
});

describe('entries, limits and privacy', () => {
  const maximum = '90071992547409.91'; // last safe whole cent, not a CRA cap
  function invalid(rent: unknown, field: string, changes?: Changes) {
    const answer = run(rent, changes);
    expect(answer).toMatchObject({ status: 'invalid', problems: [{ field }] });
    expect(answer).not.toHaveProperty('outcome');
    expect(answer).not.toHaveProperty('result');
    expect(JSON.stringify(answer)).not.toMatch(/private|8675309|90071992547409/);
  }
  test('missing is invalid, null and all-zero claims are identical', () => {
    invalid(undefined, 'rentalIncome');
    const { rentalIncome: absent, ...missing } = entries(null);
    expect(absent).toBeNull();
    expect(calculateReturn(missing, files)).toEqual({ status: 'invalid', problems: [{ field: 'rentalIncome', message: 'This is required.' }] });
    const none = run(null);
    expect(none.status).toBe('estimate');
    for (const meetsConditions of [true, false]) expect(run({ ...rental(), meetsConditions })).toEqual(none);
  });
  test.each(['grossRents', 'otherIncome', 'personalPortion', ...Object.keys(empty)])('requires a valid nonnegative amount for %s', key => {
    for (const value of [null, undefined, '', 'private-8675309', '-0.01', '0.001', 8675309, false, '90071992547409.92']) {
      if (Object.hasOwn(empty, key)) invalid(rental(zero, { [key]: value }), 'rentalIncome.expenses.' + key);
      else invalid({ ...rental(), [key]: value }, 'rentalIncome.' + key);
    }
  });
  test('requires named fields, the complete expense group and a boolean', () => {
    invalid([], 'rentalIncome');
    invalid({ ...rental(), 'private-8675309': 1 }, 'rentalIncome');
    invalid(rental('1.00', { 'private-8675309': true }), 'rentalIncome.expenses');
    for (const expenses of [null, undefined, [], 'private-8675309']) invalid({ ...rental(), expenses }, 'rentalIncome.expenses');
    for (const meetsConditions of [null, undefined, 'private-8675309', 8675309]) invalid({ ...rental(), meetsConditions }, 'rentalIncome.meetsConditions');
    invalid(rental('1.00', { insurance: '1.00' }, '1.01'), 'rentalIncome.personalPortion');
    invalid(rental(zero, {}, '0.01'), 'rentalIncome.personalPortion');
  });
  test('personal portion cannot hide overflow, and gross is never added to total income', () => {
    invalid(rental(maximum, {}, zero, '0.01'), 'rentalIncome');
    invalid(rental('1.00', { other: maximum, repairs: '0.01' }, maximum), 'rentalIncome.expenses');
    invalid(rental('0.01'), 'rentalIncome', interest(maximum));
    invalid(rental('0.01'), 't5007Slips[0].box10', { t5007Slips: [{ box10: maximum, box11NeedsReview: false }] });
    // A plus a cent of other costs would overflow even before 9949. At A = max
    // and gross = max they cancel. Add one cent elsewhere without overflowing.
    expect(estimate(rental(maximum, { insurance: maximum }), interest('0.01')).amount('15000')).toBe(1);
    expect(estimate(rental(maximum)).amount('15000')).toBe(Number.MAX_SAFE_INTEGER);
    // T1 15000 remains safe, but T691 row 12 adds the loss back.
    invalid(rental(zero, { interestAndBankCharges: '0.01' }), 'rentalIncome', {
      ...interest(maximum), t4aSlips: [{ box042: '0.01', hasOtherBoxes: false }],
    });
  });
  test('net rent, RRSP withdrawals and retiring allowances share the safe-cent limit', () => {
    // Rent of .02 less .01 insurance leaves a cent. With a cent
    // on 13000, 12900 can be at most the maximum minus two cents.
    const rent = rental('0.02', { insurance: '0.01' });
    invalid(rent, 't4rspSlips[0].box22', withdrawal(maximum));
    invalid(rent, 't4Slips[0].box67', retiring(maximum));
    invalid(rent, 't4Slips[0].box67', { ...withdrawal('90071992547409.90'), ...retiring('0.01') });
    expect(estimate(rent, { ...withdrawal('90071992547409.89'), ...retiring('0.01') }).amount('15000')).toBe(Number.MAX_SAFE_INTEGER);
    // A cent of loss cannot absorb overflow in either individual T1 line.
    const loss = rental(zero, { insurance: '0.01' });
    invalid(loss, 't4rspSlips[0].box22', { ...withdrawal(maximum),
      rrspRepayments: { hbpRequired: '0.01', hbpDesignated: zero, llpRequired: zero, llpDesignated: zero } });
    invalid(loss, 't4aSlips[0].box028', { ...retiring(maximum), t4aSlips: [{ box028: '0.01', hasOtherBoxes: false }] });
  });
  test('a loss cannot mask a slip subtotal or Schedule 6 working income above safe cents', () => {
    // A cent over the maximum still overflows 13000 or 14700 before the
    // one-cent rental loss would bring the combined total back in range.
    const loss = rental(zero, { repairs: '0.01' });
    invalid(loss, 't4aSlips[0].box130', { t4aSlips: [{ box042: maximum, box130: '0.01', hasOtherBoxes: false }] });
    invalid(loss, 't5007Slips[0].box11', { t5007Slips: [{ box10: maximum, box11: '0.01', box11NeedsReview: false }] });
    // Schedule 6 adds the taxable cent of the award to employment before rent.
    invalid(loss, 't4aSlips', {
      ...tips(maximum), t4aSlips: [{ box105: '500.01', hasOtherBoxes: false }],
      otherDues: { amount: '1.00', meetsConditions: true },
      canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: zero, advancedDisability: zero },
    });
  });
  test('rental, capital gain and later benefits must fit together', () => {
    // 12600 = .01. Schedule 3 line 19900 = .02 × 50% = .01. T5007
    // leaves only a cent of room, so line 15000 would be one cent too large.
    invalid(rental('0.01'), 't5007Slips[0].box10', {
      capitalGains: { meetsConditions: true, dispositions: [{ type: 'shares', proceeds: '1.02', adjustedCostBase: '1.00', outlaysAndExpenses: zero }] },
      t5007Slips: [{ box10: '90071992547409.90', box11NeedsReview: false }],
    });
  });
  test.each([rental('8675309.00'), rental(zero, {}, zero, '8675309.00'), rental(zero, { utilities: '8675309.00' }),
    rental('1.00', { other: '1.00' })])('unconfirmed conditions stop every nonempty claim even at break-even', entry => {
    expect(run({ ...entry, meetsConditions: false })).toEqual({ status: 'unsupported', reasons: [{
      field: 'rentalIncome.meetsConditions', code: 'RENTAL_CONDITIONS', cra: 'Form T776; Guide T4036',
      message: 'Check ownership, rental income and eligible expenses against Guide T4036. BrightTax needs the rental conditions confirmed before it can show an estimate.',
    }] });
  });
  test('an excluded rental is refused even without an amount', () => {
    expect(QUESTIONS.rentalExceptions.ask).toBe(`Did any of these apply to your rentals in 2025? Answer yes if you are unsure. Leave out rentals fully reported on the T5013 slips you entered.
- You rented through a trust or a partnership, even without a T5013 slip. A partnership can exist if you run a business together for profit, even without a written agreement.
  Answer no for simply owning a rental together as an investment, including with your spouse or common-law partner.
- An owner was added or removed, or anyone’s ownership percentage changed in 2025. Answer no if you, or you and your co-owners together, bought the whole property in 2025 and have kept the same shares since. Also answer no if the whole property was sold in 2025, everyone’s share stayed the same until the sale and you entered your share under rental sales, farm land sales or in the home and land section.
- You agreed to split the net rent differently from your shares of ownership, or someone is on title but may not be a real owner, such as a parent added only to get the mortgage.
- A gift, transfer or loan means the person who provided the property or money must report someone else’s rental income or loss. This can happen between spouses or common-law partners, or with a related child, niece or nephew who was under 18 at the end of 2025. A gift to any other adult usually does not count. An interest-free or low-interest loan between adult relatives can count, so check it.
  Answer no for this point if each owner paid for their own share. That can be with their own savings or bank loan, a joint mortgage they both pay, or a joint account where each put in enough to cover their share. If you paid for some or all of your spouse or common-law partner’s share, or they paid for some or all of yours, including mortgage principal, check who must report the rent. Answer yes if unsure.
- You rented property outside Canada or used a tax shelter.
- You had a short-term rental. This includes residential property rented or offered for rent for less than 90 consecutive days.
- Did you start renting a home you used to live in, move into a former rental, or otherwise change its use in 2025? Include changes affecting only part of a home. For a small rental use of your own home, answer no for this point if you made no structural changes to rent it out and you claim no CCA on the building. An actual change of use may have to be reported even with no CCA claim.
- Did you sell, trade in or give away rental property, or receive compensation you must report as proceeds on Form T776, such as for destroyed or stolen property? Leave out sales entered under rental sales or farm land sales. Count other disposals even if you claim no CCA. Leave out a home you entered in the home and land section if its rental or business use was minor, you made no structural changes for that use and nobody claimed CCA on it.
- Leave out sales entered under rental sales or farm land sales. For anything else, do you have to add past CCA back to income or deduct a terminal loss? Check this if you no longer own anything in a class that still has a balance.
- You want to claim motor vehicle expenses for your rentals. Answer no for costs you leave out.
- You rented part of your home and have yet to split shared costs between rental and personal use.
- You had to account for GST/HST on your rental operations.`);
    for (const rent of [null, rental(), rental('8675309.00')]) {
      expect(run(rent, { questions: { ...questions, rentalExceptions: true } })).toEqual({ status: 'unsupported', reasons: [{
        code: 'RENTAL_EXCEPTIONS', field: 'questions.rentalExceptions', cra: 'Forms T776 and T691; Guide T4036',
        message: 'BrightTax cannot cover these rental situations yet. Check the rental questions and Guide T4036 before using an estimate.',
      }] });
    }
  });
});

describe('Guide T4036 conditions shown with the amounts entered', () => {
  const question = (entry: unknown) => {
    const checked = checkInput(entries(entry));
    if (checked.status !== 'supported' || !checked.input.rentalIncome) throw new Error('Expected rental amounts');
    return rentalConditionsQuestion(checked.input.rentalIncome);
  };
  // Chapters 1 and 2. The guide allows almost no receivables under cash,
  // provided there are no outstanding expenses and the results barely differ.
  const base = `Are these statements true for your rentals? Skip statements about costs you did not have. Answer no if any applicable statement is false or you are unsure. Check Guide T4036.
- I owned each Canadian rental in this group on my own.
- I held the rental property to earn a profit. I left out payments just for sharing household costs with family or roommates.
- I provided at most basic services such as heat, light, parking or laundry facilities.
- I did not run a rental business or offer tenants extra services such as cleaning, security or meals.
- I entered all my 2025 rentals, grouped by owners and ownership percentages. I used one of these methods.
- Accrual counts income when earned and expenses when incurred.
- Cash counts income when received and expenses when paid. A postdated cheque held as security counts when payable.
- Cash is allowed only if almost nothing was owed to me and no expenses were outstanding at year-end. It must give almost the same net result as accrual.
- I reported rent in money under gross rents. I used line 8230 for other rental income, including rent in goods or services.
- I included any rent recovered in 2025 after an earlier write-off.
- If I claimed uncollectible rent, I used accrual. I included the rent in income for 2025 or an earlier year, or it was deemed included.
- I have proof that any rent I wrote off became uncollectible in 2025 and was still owed at year-end.
- For any write-off involving a tenant I did not deal with at arm’s length, I verified the facts supporting the amount.
- I entered any eligible write-off once in Other expenses (line 9270), even if it exceeded the year’s rent. I did not reduce gross rents.
- I can deduct eligible disability-related changes, such as a wheelchair ramp, in the year I paid for them.
- If I chose this deduction, I entered the eligible amount paid in 2025 in Other expenses (line 9270). I left it out of the building’s capital cost.`;
  const otherIncome = `
- I used fair market value for any goods, services or crop shares received as rent.
- I included the reportable part of any payments for granting, extending, allowing or cancelling a lease or sublease.`;
  // Chapter 3, current or capital, special situations, 9949 and renting below market value.
  const general = `
- I entered full expenses before personal use. I counted each cost once and entered any personal share separately.
- After removing personal use, I claimed only reasonable costs to earn rent that Guide T4036 allows for 2025.
- Current expenses usually recur or restore the property. A new appliance or an improvement beyond the original condition is usually a capital cost. I excluded capital costs except for eligible disability-related changes I chose to deduct.
- I excluded land transfer taxes, penalties on tax assessments and the value of my own work.
- I applied the timing rules in Guide T4036 to any prepaid expenses. I did not deduct them twice.
- For any construction or renovation, I followed Guide T4036. I limited eligible interest, legal and accounting fees and property taxes for that work to rent from that building.
- I did not use vacant land interest or property taxes to create or increase a loss on that land.
- I am not claiming a loss caused by charging someone I know less than I would charge another tenant.`;
  const personal = '\n- I split shared costs using a reasonable basis such as floor area, number of rooms or use of shared rooms.';
  const groups = {
    advertising: 'Advertising covers rental ads or fees for finding tenants.',
    insurance: 'Insurance includes only the premiums for coverage in 2025.',
    interestAndBankCharges: `I claimed only eligible interest and bank charges. I left out loan principal and did not deduct interest for personal use.
- I can include interest on money borrowed to buy or improve the rental and interest paid to tenants on deposits.
- For any lump-sum interest, rate reduction fees and early payoff penalties or bonuses I claimed, I spread the cost over the remaining original loan term.
- I used only the allowable share of any loan fees, such as mortgage application and guarantee fees. Usually this is 20% a year for five years, reduced for a short fiscal period.
- I checked the rules in Guide T4036 for any early repayment or fees deductible in full.
- I did not also claim rental interest on line 22100.`,
    office: 'Office expenses are small supplies such as stationery. I excluded equipment and furniture.',
    professionalFees: `Professional fees are for rental work such as preparing leases, collecting overdue rent or keeping accounts.
- I excluded legal fees for buying the property.`,
    management: 'Management fees are for managing the property, collecting rent or finding tenants.',
    repairs: `Repairs cover labour and materials for minor repairs or maintenance.
- In Repairs and maintenance, I left out improvements and work needed to make a newly bought building suitable to rent.`,
    salaries: 'Wages and benefits are for rental employees and can include eligible employer contributions.',
    propertyTaxes: 'Property taxes cover the time the property was available for rent.',
    travel: `Travel covers reasonable costs of getting to the property. I excluded meals, lodging and motor vehicle expenses.
- If I have one rental property, it is in my area. I counted only trips to take tools and materials for necessary repairs or maintenance I did myself.
- If I have multiple properties, they are at two or more sites away from my home. In that case I can also count trips to collect rent, supervise repairs or manage them.`,
    utilities: 'My rental agreement makes me responsible for the utilities I included.',
    other: `I used Other expenses for eligible deductions with no separate expense line on Form T776. I left out amounts entered elsewhere.
- For landscaping I used the amount paid in 2025. For condo fees I used only current costs.
- I checked the allowable share of any lease cancellation or phone costs. I excluded the basic home phone rate and the cost of buying a phone.`,
  };
  test('co-owners enter whole amounts and claim any separate costs just once', () => {
    // T4036 Chapters 2 and 3, lines 8299, 8710, 9949 and 9945.
    expect(coOwnerHelp).toEqual({
      ownershipPercent: 'Enter the percentage of the property you own, for example 50 for half or 33.333333 for one third. Use your share of ownership, not a different split you agreed on. Leave it blank only if you own the whole property. Group rentals only when all owners and shares match. Round to six decimal places if needed.',
      coOwnerExpenses: 'Enter only your own extra deductible expenses on line 9945. Leave out anything already in the expenses for all owners or claimed elsewhere. Enter 0.00 if you have none.',
    });
    const sole = '- I owned each Canadian rental in this group on my own.';
    const shared = `- I entered my ownership percentage for this group of Canadian rentals. I used the same share for income and losses.
- I entered the rent and other income for all owners. For each shared cost I claimed, I entered the full expense and included all owners’ personal use in the personal portion.`;
    const extra = `
- On line 9945 I claimed only my own eligible rental costs, such as interest on my own loan to buy my share. I excluded loan principal and personal costs.
- I left these costs out of the shared expenses. I did not claim them anywhere else, including line 22100.`;
    const entry = { ...rental('8675309.00'), ownershipPercent: '37.5', coOwnerExpenses: zero };
    expect(question(entry)).toBe(base.replace(sole, shared));
    expect(question({ ...entry, coOwnerExpenses: '8675309.00' })).toBe(
      base.replace(sole, shared + extra) + general.slice(general.indexOf('\n- After')));
    expect(question({ ...entry, ...rental('200.00', { repairs: '85.00' }, '5.00'), coOwnerExpenses: '7.00' })).toBe(
      base.replace(sole, shared + extra) + general + '\n- ' + groups.repairs + personal);
  });
  test('income without expenses asks only about income', () => {
    expect(question(rental('100.00'))).toBe(base);
    expect(question(rental(zero, {}, zero, '1.00'))).toBe(base + otherIncome);
  });
  test.each(Object.entries(groups))('only the %s group when it is the only expense', (key, text) => {
    expect(question(rental(zero, { [key]: '8675309.00' }))).toBe(base + general + '\n- ' + text);
  });
  test('mixed use adds the personal share check once after all applicable groups', () => {
    const costs = Object.fromEntries(Object.keys(groups).map(key => [key, '1.00']));
    expect(question(rental('100.00', costs, '0.01', '1.00'))).toBe(
      base + otherIncome + general + '\n- ' + Object.values(groups).join('\n- ') + personal);
  });
});
