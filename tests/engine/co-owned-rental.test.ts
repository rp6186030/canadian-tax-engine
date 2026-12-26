// Invented entries. T776, T691, 5000-R, SK428 and Schedule 6 E (25).
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type Basis, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates as federal } from './federal/helpers';

const files = { federal, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
type Fields = Record<string, unknown>;
const z = '0.00';
const max = '90071992547409.91';
const expenses = { advertising: z, insurance: z, interestAndBankCharges: z, office: z, professionalFees: z,
  management: z, repairs: z, salaries: z, propertyTaxes: z, travel: z, utilities: z, other: z };
const property = (number: string, openingUcc = z, additions = z, claim: string | null = null) =>
  ({ class: number, openingUcc, additions, claim });
const cca = (classes: unknown[], landAdditions = z, meetsConditions = true) => ({ classes, landAdditions, meetsConditions });
const group = (grossRents: string, ownershipPercent = '50', coOwnerExpenses = z) =>
  ({ grossRents, expenses, personalPortion: z, otherIncome: z, meetsConditions: true, ownershipPercent, coOwnerExpenses });
const entries = (rentalIncome: unknown, changes: Fields = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, rentalIncome, ...changes,
});
const interest = (noSlip: string) => ({ otherInterest: { noSlip, creditedNotReceived: z, onTaxRefund: z } });
const run = (income: unknown, changes?: Fields) => calculateReturn(entries(income, changes), files);
function estimate(income: unknown, changes?: Fields) {
  const answer = run(income, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T776', part?: string) =>
    moneyAt(answer.result, part ? { form, line, part } : { form, line });
  return { ...answer, amount, t1: (line: string) => amount(line, 'T1'),
    column: (number: string, line: string) => amount(line, 'T776', 'Area A, Class ' + number) };
}
function minimum(answer: ReturnType<typeof estimate>, employment = false) {
  const draft = createDraft(2025);
  draft.lines.push(...answer.result.lines);
  return checkMinimumTax(draft, federal, employment);
}
const old = property('1', '25000.00');
const path = 'rentalIncome.cca';
const list = path + '.classes';
function invalid(income: unknown, field: string, changes?: Fields) {
  const answer = run(income, changes);
  expect(answer).toMatchObject({ status: 'invalid', problems: [{ field }] });
  expect(answer).not.toHaveProperty('result');
  expect(answer).not.toHaveProperty('outcome');
  expect(JSON.stringify(answer)).not.toMatch(/private|8675309|90071992547409/);
}

const coOwners = { code: 'RENTAL_CO_OWNERS', field: 'rentalIncome', cra: null,
  message: 'Complete Part 2 of Form T776 with the other owners’ details. Compare the whole rental amounts and ownership percentages with them. BrightTax cannot check another return. Rounding two shares can make a cent of difference. Use line 9945 only for eligible costs of your own, such as interest on your own loan to buy your share. If a cost is in the shared expenses on any owner’s return, leave it off line 9945, even if you paid the bill yourself. Leaving out an eligible cost may increase your tax.' };
const ccaShare = { code: 'RENTAL_CCA_SHARE', field: path, cra: null,
  message: 'Form T776 page 7, note 10 says to claim only your share of amount ii on line 9936. Area A here already shows your share. Do not split it again.' };

test('whole rents, shared deductions and own costs in two different ownership groups', () => {
  // T776 pp. 1–2. First: 3,000 × 25% − 50 = 700. Second: 500 + 100 −
  // (900.01 − 100) = −200.01. Half rounds to −100.01, less 10 = −110.01.
  // Gross 3,600 on 12599. Combined amount 5 = 589.99. No claim, so 12600 = 589.99.
  const answer = estimate({ ...group('3000.00', '25', '50.00'), additionalProperties: [
    { ...group('500.00', '50', '10.00'), otherIncome: '100.00', expenses: { ...expenses, repairs: '900.01' }, personalPortion: '100.00' },
  ] });
  const ledger = answer.result.lines.filter(({ ref }) => ref.form === 'T776' || ['12599', '12600'].includes(ref.line));
  const ref = (line: string, part?: string) => ({ form: 'T776' as const, line, ...(part && { part }) });
  const from = (line: string, part?: string): Basis => ({ kind: 'line', ref: ref(line, part) });
  const row = (part: string | undefined, line: string, label: string, amount: number, working: string, ...basis: Basis[]) =>
    ({ ref: line.length === 5 ? { form: 'T1', line } : ref(line, part), label, value: { kind: 'money', amount }, working, basis });
  function set(part: string, field: string, loss: boolean) {
    const source = (key: string): Basis => ({ kind: 'input', name: field + '.' + key });
    const prior = (id: string) => from(id, part);
    const subtotal = loss ? -11001 : 70000;
    return [
      row(part, '8141', 'Total of all your gross rents in the year you receive them', loss ? 50000 : 300000, 'Gross rents for all units', source('grossRents')),
      row(part, '8230', 'Other income (for example, premiums and leases, sharecropping)', loss ? 10000 : 0, 'Other rental income for all properties', source('otherIncome')),
      row(part, '8299', 'Total gross rental income', loss ? 60000 : 300000,
        (loss ? '$500.00 + $100.00' : '$3,000.00 + $0.00') + '. Any other line in this total is blank', prior('8141'), prior('8230')),
      ...loss ? [
        row(part, '8960', 'Repairs and maintenance', 90001, 'Total before personal use', source('expenses.repairs')),
        row(part, 'A', 'Total expenses', 90001, 'Line 8960. Any other line in this total is blank', prior('8960')),
      ] : [row(part, 'A', 'Total expenses', 0, 'No rental expenses entered', source('expenses'))],
      row(part, '9949', 'Total for personal portion', loss ? 10000 : 0, 'Personal share of total expenses', source('personalPortion')),
      row(part, '1', 'Deductible expenses', loss ? 80001 : 0,
        (loss ? '$900.01 minus $100.00' : '$0.00 minus $0.00') + '. Line 9366 is blank', prior('A'), prior('9949')),
      row(part, '9369', 'Net income (loss) before adjustments', loss ? -20001 : 300000,
        loss ? '$600.00 minus $800.01' : '$3,000.00 minus $0.00', prior('8299'), prior('1')),
      row(part, '2', 'Co-owners: calculate your share of net income from line 9369', loss ? -10001 : 75000,
        (loss ? '-$200.01 times 50%' : '$3,000.00 times 25%') + ', rounded to cents', prior('9369'), source('ownershipPercent'), source('meetsConditions')),
      row(part, '9945', 'Other expenses of the co-owner', loss ? 1000 : 5000,
        'Your deductible expenses not claimed elsewhere', source('coOwnerExpenses'), source('meetsConditions')),
      row(part, '3', 'Subtotal', subtotal, loss ? '-$100.01 minus $10.00' : '$750.00 minus $50.00', prior('2'), prior('9945')),
      row(part, '4', 'Subtotal', subtotal, 'Amount 3. Line 9947 is blank', prior('3')),
      row(part, '5', 'Subtotal', subtotal, 'Amount 4. Line 9948 is blank', prior('4')),
    ];
  }
  expect(ledger).toEqual([
    ...set('Rental 1', 'rentalIncome', false), ...set('Rental 2', 'rentalIncome.additionalProperties[0]', true),
    row(undefined, '8299', 'Total gross rental income', 360000, '$3,000.00 + $600.00', from('8299', 'Rental 1'), from('8299', 'Rental 2')),
    row(undefined, '5', 'Subtotal', 58999, '$700.00 - $110.01', from('5', 'Rental 1'), from('5', 'Rental 2')),
    row(undefined, '6', 'Net income (loss)', 58999, 'Amount 5. No capital cost allowance claimed on line 9936',
      from('5'), { kind: 'input', name: 'questions.rentalExceptions' }),
    row(undefined, '9946', 'Your net income (loss)', 58999, 'Amount 6 for all rental groups', from('6')),
    row(undefined, '12599', 'Rental income (complete Form T776) Gross', 360000, 'Form T776, line 8299', from('8299')),
    row(undefined, '12600', 'Rental income (complete Form T776) Net', 58999, 'Form T776, line 9946', from('9946')),
  ]);
  expect(answer.checklist).toContainEqual(coOwners);
  expect(answer.checklist).not.toContainEqual(ccaShare);
});

test('a single group keeps the unqualified T776 references and transfers to both outcomes', () => {
  // (82,000 − 2,000) × 37.5% = 30,000. T1 pp. 5–6: 4,350 − 2,338.71 = 2,011.29.
  // SK428 pp. 1–2: 3,150 − 2,046.56 = 1,103.44. Total 3,114.73, or 885.27 back after 4,000 paid.
  const income = { ...group('82000.00', '37.5'), expenses: { ...expenses, insurance: '2000.00' } };
  const a = estimate(income);
  expect([a.t1('12599'), a.amount('2'), a.amount('9945'), a.t1('12600'), a.t1('15000')]).toEqual([8200000, 3000000, 0, 3000000, 3000000]);
  expect(a.result.lines.find(r => r.ref.form === 'T776' && r.ref.line === '9946')).toEqual({
    ref: { form: 'T776', line: '9946' }, label: 'Your net income (loss)', value: { kind: 'money', amount: 3000000 },
    working: 'Amount 6 for a co-owner', basis: [{ kind: 'line', ref: { form: 'T776', line: '6' } }],
  });
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 311473 });
  expect(estimate(income, { taxInstalments: '4000.00' }).outcome).toEqual({ kind: 'refund', amount: 88527 });
});

test('two married half owners reconcile to the unchanged sole owner within a cent', () => {
  // Each reports 62,000.01 gross. Half rounds to 31,000.01. Own UCC 25,000 × 4% = 1,000.
  // Combined 60,000.02 is one cent above the sole owner’s 62,000.01 − 2,000.
  const sole = { grossRents: '62000.01', expenses, otherIncome: z, personalPortion: z, meetsConditions: true,
    cca: cca([property('1', '50000.00')]) };
  for (const optional of [{ ownershipPercent: '100' }, { coOwnerExpenses: z },
    { ownershipPercent: '100.000000', coOwnerExpenses: z, additionalProperties: [] }]) {
    expect(run({ ...sole, ...optional })).toEqual(run(sole));
  }
  const whole = estimate(sole);
  const married = { maritalStatus: 'married', partner: { netIncome: '30000.01', claimPartnerAmount: false, meetsConditions: false } };
  const one = estimate({ ...group('62000.01'), cca: cca([old]) }, married);
  const two = estimate({ ...group('62000.01', '50.00'), cca: cca([old]) }, married);
  for (const a of [one, two]) {
    expect([a.t1('12599'), a.amount('2'), a.amount('9936'), a.t1('12600')]).toEqual([6200001, 3100001, 100000, 3000001]);
    expect(a.checklist).toContainEqual(coOwners);
    expect(a.checklist).toContainEqual(ccaShare);
  }
  expect(one.amount('9936') + two.amount('9936')).toBe(whole.amount('9936'));
  expect(one.t1('12600') + two.t1('12600')).toBe(whole.t1('12600') + 1);
  expect(whole.t1('12600')).toBe(6000001);
});

test('smallest and largest six-place shares, including both signs of a half cent', () => {
  // On $1 million a millionth of a percent is one cent. On a cent, round away at 50%.
  expect(estimate(group('1000000.00', '0.000001')).t1('12600')).toBe(1);
  expect(estimate(group('1000000.00', '99.999999')).t1('12600')).toBe(99999999);
  for (const [percent, expected] of [['49.999999', 0], ['50', 1], ['50.000001', 1]] as const) {
    expect(estimate(group('0.01', percent)).amount('2')).toBe(expected);
    const loss = { ...group(z, percent), expenses: { ...expenses, utilities: '0.01' } };
    expect(estimate(loss, interest('1.00')).amount('2')).toBe(expected ? -1 : 0);
  }
});

test('combined CCA room after a loss and separate costs, to one cent', () => {
  // 25% × 3,000 − 50 − (50% × 200) = 600. Class 1 allows 4% × 25,000 = 1,000.
  const income = { ...group('3000.00', '25', '50.00'),
    additionalProperties: [{ ...group(z), expenses: { ...expenses, utilities: '200.00' } }] };
  for (const claim of [null, '599.99', '600.00']) {
    const a = estimate({ ...income, cca: cca([{ ...old, claim }]) });
    const used = dollars(claim ?? '600.00');
    expect([a.amount('5'), a.amount('9936'), a.column('1', '24'), a.t1('12600')]).toEqual([60000, used, 2500000 - used, 60000 - used]);
    expect(minimum(a).part1).toMatchObject({ 1: 60000 - used, 5: used, 6: 60000, 7: 0 });
  }
  invalid({ ...income, cca: cca([{ ...old, claim: '600.01' }]) }, list + '[0].claim');
  for (const cost of ['500.00', '500.01']) {
    // 1,000 × 50% less 500 or 500.01. No CCA, even with a positive whole-property profit.
    const entry = group('1000.00', '50', cost);
    const a = estimate({ ...entry, cca: cca([old]) }, interest('1.00'));
    expect(a.amount('9936')).toBe(0);
    expect(a.t1('12600')).toBe(50000 - dollars(cost));
    invalid({ ...entry, cca: cca([{ ...old, claim: '0.01' }]) }, list + '[0].claim');
  }
});

test('one CCA worksheet for shared and sole rentals uses the amounts already split', () => {
  // Own additions: 1,000 building and 100 equipment. Note 8 adds half to each base.
  // 1,500 × 4% + 150 × 20% = 90. Land stays separate. 100 + 50% × 600 − 90 = 310.
  const a = estimate({ ...group('100.00', '100'), additionalProperties: [group('600.00')],
    cca: cca([property('1', z, '1000.00'), property('8', z, '100.00')], '300.00') });
  expect(a.checklist).toContainEqual(ccaShare);
  expect(a.amount('9923', 'T776', 'Area F')).toBe(30000);
  expect(a.amount('9925', 'T776', 'Area B')).toBe(10000);
  expect(a.amount('9927', 'T776', 'Area C')).toBe(100000);
  expect([a.column('1', '23'), a.column('8', '23'), a.amount('ii', 'T776', 'Area A')]).toEqual([6000, 3000, 9000]);
  expect([a.amount('9936'), a.t1('12599'), a.t1('12600')]).toEqual([9000, 70000, 31000]);
});

test('T691 Part 1 rows 5–7 include possible carrying charges in 9945 and Part 5 stops at one cent', () => {
  // The only rental cost is interest on this owner's loan. Other interest income offsets it exactly.
  // T691 row 98: 50% × round(16,129 × 14.5%) = 1,169.36. Row 97: 20.5% ×
  // (183,586.21 − 177,882) rounds to 1,169.36, then 1,169.37 with one more cent.
  const a = estimate(group(z, '50', '183586.21'), interest('183586.21'));
  const check = minimum(a);
  expect(check.part1).toMatchObject({ 1: 0, 5: 18358621, 6: 0, 7: 18358621, 12: 18358621, 97: 116936, 98: 116936, 103: 0 });
  expect(check.part5[11]).toBe(0);
  expect(run(group(z, '50', '183586.22'), interest('183586.22'))).toEqual({ status: 'unsupported', reasons: [{
    field: 'rentalIncome.minimumTaxCarryingCharges', code: 'RENTAL_MINIMUM_TAX', cra: 'Form T691 Part 1, lines 5 to 7',
    message: 'Enter your share of rental carrying charges for Form T691. Include the qualifying interest and financing costs you deducted this year, such as the deductible part of a mortgage processing fee. Leave out routine bank account fees and depreciation. Enter 0.00 if none apply. If unsure, check with the CRA.',
  }] });
  expect(run(group(z, '50', '1.01'), interest('1.00'))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'RENTAL_LOSS_CARRY' }] });
});

test('Schedule 6 includes the net share in family income only', () => {
  // 36,000 × 50% − 145 = 17,855 rent. Tips alone give min(1,633, 7,000 × 27%).
  // Subtract 15% × (27,855 − 26,855) to get 1,483 on 45300.
  const a = estimate(group('36000.00', '50', '145.00'), {
    otherEmploymentIncome: { tips: '10000.00', occasionalEarnings: z, meetsConditions: true },
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: z, advancedDisability: z },
  });
  expect([a.amount('5', 'Schedule 6'), a.amount('15', 'Schedule 6'), a.t1('45300')]).toEqual([1000000, 2785500, 148300]);
});

test('zero groups need no confirmations, active groups and exceptions stop without a number', () => {
  const empty = { ...group(z), meetsConditions: false };
  expect(run({ ...empty, additionalProperties: [empty], cca: cca([], z, false) })).toEqual(run(null));
  expect(estimate({ ...empty, additionalProperties: [group('2.00'), empty] }).t1('12600')).toBe(100);
  const cost = { ...empty, coOwnerExpenses: '8675309.00' };
  for (const [value, field] of [[cost, 'rentalIncome'], [{ ...group('1.00'), additionalProperties: [cost] },
    'rentalIncome.additionalProperties[0]']] as const) {
    expect(run(value)).toEqual({ status: 'unsupported', reasons: [{
      code: 'RENTAL_CONDITIONS', field: field + '.meetsConditions', cra: 'Form T776; Guide T4036',
      message: 'Check ownership, rental income and eligible expenses against Guide T4036. BrightTax needs the rental conditions confirmed before it can show an estimate.',
    }] });
  }
  for (const answer of [
    run(group('8675309.00'), { questions: { ...questions, rentalExceptions: true } }),
    run({ ...group('8675309.00'), cca: cca([old], z, false) }),
  ]) {
    expect(answer.status).toBe('unsupported');
    expect(JSON.stringify(answer)).not.toMatch(/8675309|outcome|result/);
  }
});

test('malformed or incomplete shares, extra costs and groups give private field errors', () => {
  const rent = group('1000.00');
  for (const ownershipPercent of [0, 50, '', '0', '00.000000', '100.000001', '101', '-1', '1e2', '50%', '1.0000001',
    null, undefined, 'private-8675309', '50\n']) invalid({ ...rent, ownershipPercent }, 'rentalIncome.ownershipPercent');
  for (const coOwnerExpenses of [undefined, null, 'private-8675309', '-0.01', '0', 0]) {
    invalid({ ...rent, coOwnerExpenses }, 'rentalIncome.coOwnerExpenses');
  }
  invalid(group('1000.00', '100', '0.01'), 'rentalIncome.coOwnerExpenses');
  const field = 'rentalIncome.additionalProperties';
  for (const additionalProperties of [null, undefined, {}, 'private-8675309']) invalid({ ...rent, additionalProperties }, field);
  for (const additionalProperties of [[null], new Array(1), [{ ...rent, cca: null }], [{ ...rent, 'private-8675309': true }]]) {
    invalid({ ...rent, additionalProperties }, field + '[0]');
  }
  for (const key of ['grossRents', 'otherIncome', 'expenses', 'coOwnerExpenses', 'meetsConditions', 'personalPortion']) {
    const row: Fields = { ...rent };
    delete row[key];
    invalid({ ...rent, additionalProperties: [row] }, field + '[0].' + key);
  }
  invalid({ ...rent, additionalProperties: [{ ...rent, personalPortion: '0.01' }] }, field + '[0].personalPortion');
});

test('oversized signed rows stop before netting and gross is checked apart from net', () => {
  const field = 'rentalIncome.additionalProperties';
  // A one-cent loss rounds away from zero at half. Subtracting the largest accepted 9945 overflows.
  const loss = { ...group(z, '50', max), expenses: { ...expenses, repairs: '0.01' } };
  invalid({ ...loss, additionalProperties: [group('2.00')] }, 'rentalIncome.coOwnerExpenses');
  invalid({ ...group(z, '50', max), additionalProperties: [group(z, '25', '0.01')] }, field);
  invalid({ ...group(max), additionalProperties: [group('0.01')] }, field);
  invalid({ ...group(z), additionalProperties: [{ ...group(max), otherIncome: '0.01' }] }, field + '[0]');
  // Whole gross fits. The net share adds one cent to an already full 15000.
  invalid(group('0.01'), 'rentalIncome', interest(max));
  expect(estimate(group(max, '0.000001')).t1('12599')).toBe(dollars(max));
});
