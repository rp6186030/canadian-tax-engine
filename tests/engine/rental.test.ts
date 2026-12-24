// T776, 5000-R, T1A and T691 E (25). Amounts below are from the printed forms.
import { describe, expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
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
const t776 = (line: string) => ({ form: 'T776' as const, part: ['8141', '8230', '8299'].includes(line) ? 'Part 3' : 'Part 4', line });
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

describe('T1A Part 2 and T691 Part 1', () => {
  const lossReason = { status: 'unsupported', reasons: [{
    code: 'RENTAL_LOSS_CARRY', field: 'rentalIncome', cra: 'T1 lines 15000, 23600 and 25000; Form T1A Part 2',
    message: 'Your rental loss leaves total income below zero or may create a non-capital loss to carry to another year. BrightTax cannot calculate this. Check Form T1A.',
  }] };
  const possibleTax = { status: 'unsupported', reasons: [{
    code: 'RENTAL_MINIMUM_TAX', field: 'rentalIncome', cra: 'Form T691 line 67830; T1 line 41700',
    message: 'Alternative minimum tax may apply. BrightTax checked the full rental loss because the exact carrying charges are unknown. Check Form T691 before relying on an estimate.',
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
