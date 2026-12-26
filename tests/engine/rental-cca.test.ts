// Invented entries. T776, T691, 5000-R, SK428 and Schedule 6 E (25).
import { expectMinimumTax } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { rentalCcaConditionsQuestion, rentalCcaFieldHelp } from '../../engine/input/sections/rentalCca';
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
const rent = (claim: unknown, grossRents = '31000.00', changes: Fields = {}) =>
  ({ grossRents, expenses, personalPortion: z, otherIncome: z, meetsConditions: true, cca: claim, ...changes });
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

test('old building changes the balance and the refund', () => {
  // 25,000 × 4% = 1,000. 5000-R pp. 5–6: 30,000 × 14.5% − round(16,129 × 14.5%) = 2,011.29.
  // SK428: 30,000 × 10.5% − round(19,491 × 10.5%) = 1,103.44. Without CCA add 250.
  const income = rent(cca([old]));
  const a = estimate(income);
  expect(a.t1('12599')).toBe(3100000);
  for (const line of ['12600', '15000', '23400', '23600', '26000']) expect(a.t1(line)).toBe(3000000);
  expect(a.amount('9946')).toBe(3000000);
  expect(a.t1('42000')).toBe(201129);
  expect(a.t1('42800')).toBe(110344);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 311473 });
  expect(estimate(rent(null)).outcome).toEqual({ kind: 'balanceOwing', amount: 336473 });
  expect(estimate(income, { taxInstalments: '4000.00' }).outcome).toEqual({ kind: 'refund', amount: 88527 });
  expect(minimum(a).part1).toMatchObject({ 1: 3000000, 5: 100000, 6: 3100000, 7: 0, 12: 3000000 });
});

test.each([
  // Opening 100 plus purchase 10.10 plus 5.05 at column 17, except Class 12.
  // 115.15 × 4%, 5%, 10%, 20% gives 4.606, 5.7575, 11.515, 23.03. Class 12 gets 110.10.
  ['1', 461], ['3', 576], ['6', 1152], ['8', 2303], ['12', 11010],
] as const)('Class %s applies the proposed 2025 factor and rate', (number, claim) => {
  const a = estimate(rent(cca([property(number, '100.00', '10.10')])));
  expect(a.column(number, '17')).toBe(number === '12' ? 0 : 505);
  expect(a.column(number, '19')).toBe(number === '12' ? 11010 : 11515);
  expect(a.column(number, '21')).toBe(claim);
  expect(a.column(number, '23')).toBe(claim);
  expect(a.column(number, '24')).toBe(11010 - claim);
});

test.each(['1', '3', '6'])('repeat Class %s rows get separate balances even across empty entries', number => {
  // Each class can claim at least 4% × 50,000. Chosen amounts of 1 and 2 reduce UCC separately.
  const a = estimate(rent(cca([property(number), property(number, '50000.00', z, '1.00'),
    property(number, '60000.00', z, '2.00')])));
  expect(a.column(number, '24')).toBe(4999900);
  expect(a.column(number + ', building 2', '24')).toBe(5999800);
  expect(a.amount('9936')).toBe(300);
});

test('column 17 rounds first and land is excluded', () => {
  // 3 cents × 1/2 = 1.5 rounds to 2. Base 5 × 10% rounds to 1 (unrounded base would give zero).
  const a = estimate(rent(cca([property('6', z, '0.03')], '200000.00')));
  expect(a.column('6', '17')).toBe(2);
  expect(a.column('6', '21')).toBe(1);
  expect(a.column('6', '24')).toBe(2);
  expect(a.amount('9927', 'T776', 'Area C')).toBe(3);
  expect(a.amount('9923', 'T776', 'Area F')).toBe(20000000);
});

test.each([['999.99', 99999, 0], ['1000.00', 100000, 0], ['1000.01', 100000, 1]] as const)(
  'maximum is the lesser of 1,000 and combined net rent %s', (gross, claim, net) => {
    const a = estimate(rent(cca([old]), gross));
    expect(a.amount('9936')).toBe(claim);
    expect(a.t1('12600')).toBe(net);
    expect(minimum(a).part1).toMatchObject({ 5: claim, 6: claim + net, 7: 0 });
  });

test('chosen claims are reserved first, then each automatic class in order', () => {
  // 2,000 + 5 − (600 − 5) = 1,410. Reserve the final 400. The first building
  // gets 1,000, the next gets the last 10, and the appliance gets zero.
  const a = estimate(rent(cca([old, old, property('8', z, '500.00'), property('12', z, '400.00', '400.00')]),
    '2000.00', { otherIncome: '5.00', expenses: { ...expenses, utilities: '600.00' }, personalPortion: '5.00' }));
  expect(a.amount('5')).toBe(141000);
  expect(['1', '1, building 2', '8', '12'].map(n => a.column(n, '23'))).toEqual([100000, 1000, 0, 40000]);
  expect(a.amount('9936')).toBe(141000);
  expect(a.t1('12600')).toBe(0);
  expect(a.checklist.filter(note => note.code.startsWith('RENTAL_'))).toEqual([{
    code: 'RENTAL_CCA_BALANCES', field: path, cra: null,
    message: 'Rental CCA cannot create or increase a loss. BrightTax reserves your chosen claims first, then uses the remaining rental income in entry order for maximum claims. You can split the claim differently. This estimate leaves out CCA on anything you did not enter. A larger allowable claim may reduce tax now but leaves less for later. If you already pay no income tax, consider claiming less. Keep these Form T776 column 24 balances for next year. Class 1 $24,000.00. Class 1, building 2 $24,990.00. Class 8 $500.00. Class 12 $0.00.',
  }]);
});

test('chosen claims must fit both limits to the cent', () => {
  // 4% of 25,000 = 1,000. Two chosen claims of 10 and 5 fit a 15 subtotal exactly.
  for (const claim of ['999.99', '1000.00']) expect(estimate(rent(cca([{ ...old, claim }]))).amount('9936')).toBe(dollars(claim));
  invalid(rent(cca([property('8'), { ...old, claim: '1000.01' }])), list + '[1].claim');
  const pair = cca([{ ...old, claim: '10.00' }, { ...old, claim: '5.00' }]);
  for (const gross of ['15.00', '15.01']) expect(estimate(rent(pair, gross)).amount('9936')).toBe(1500);
  invalid(rent(pair, '14.99'), list + '[1].claim');
  invalid(rent(cca([property('1', z, z, '0.01')])), list + '[0].claim');
});

test('zero net rent and a loss leave all balances intact', () => {
  // With no net income before CCA the permitted total is zero, even if another source covers the loss.
  for (const cost of [z, '0.01', '500.00']) {
    const costs = { expenses: { ...expenses, interestAndBankCharges: cost } };
    const income = interest('500.00');
    const a = estimate(rent(cca([old, property('8', z, '20.00')]), z, costs), income);
    expect(a.amount('9936')).toBe(0);
    expect(a.column('1', '24')).toBe(2500000);
    expect(a.column('8', '24')).toBe(2000);
    expect(a.t1('12600')).toBe(0 - dollars(cost));
    expect(minimum(a).part1).toMatchObject({ 5: dollars(cost), 6: 0, 7: dollars(cost) });
    invalid(rent(cca([{ ...old, claim: '0.01' }]), z, costs), list + '[0].claim', income);
  }
});

test('Schedule 6 includes net rent only in adjusted net income', () => {
  // 10,000 earned. 27% of 7,000 exceeds the 1,633 cap. Net income 28,855 falls to 27,855.
  // Subtract 15% above 26,855: 300 then 150. No other credits payable.
  const changes = { otherEmploymentIncome: { tips: '10000.00', occasionalEarnings: z, meetsConditions: true },
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: z, advancedDisability: z } };
  const a = estimate(rent(cca([old]), '18855.00'), changes);
  expect(a.amount('5', 'Schedule 6')).toBe(1000000);
  expect(a.amount('15', 'Schedule 6')).toBe(2785500);
  expect(a.t1('45300')).toBe(148300);
  expect(estimate(rent(null, '18855.00'), changes).t1('45300')).toBe(133300);
});

test('a cent more CCA can make minimum tax payable', () => {
  // T1 taxable T = 999,900 + 1,100 − CCA − 593,751.16. T691 row 7 is zero.
  // T1 33800 = (14,538 + 1,471) × 14.5% = 2,321.31. Regular tax =
  // 58,399.85 + 33% × (T − 253,414) − 2,321.31. Row 103 =
  // round(20.5% × (T + 296,875.58 − 177,882)) − round(2,321.31 × 50%).
  // At 999.97, 1,000.03 and 1,000.04 the differences are −.01, zero and +.01.
  const changes = { t4Slips: [{
    box10: 'SK', box14: '999900.00', box16: null, box16A: null, box18: null, box20: null, box22: null, box24: z, box26: z,
    box28: { cppQpp: false, ei: false, ppip: false }, box44: '593751.16', box52: null, box55: null, hasOtherBoxesOrCodes: false,
  }] };
  const income = (claim: string) => rent(cca([property('1', '50000.00', z, claim)]), '1100.00');
  for (const [claim, regular, amt] of [['999.97', 10651405, 10651404], ['1000.03', 10651403, 10651403]] as const) {
    const a = estimate(income(claim), changes);
    expect(a.t1('42000')).toBe(regular);
    expect(minimum(a, true).part1).toMatchObject({ 5: dollars(claim), 6: 110000, 7: 0, 103: amt });
  }
  // T = 406,248.80 gives 106,514.03 minimum against 106,514.02 regular.
  expectMinimumTax(run(income('1000.04'), changes), 1);
});

test('T691 full loss screen survives a maximum request that gets no CCA', () => {
  // 20.5% × (183,586.21 − 177,882) rounds to 1,169.36, the available half credit.
  // At 183,586.22 it rounds to 1,169.37. Regular income and tax are zero.
  const loss = (amount: string) => rent(cca([old]), z, { expenses: { ...expenses, interestAndBankCharges: amount } });
  const a = estimate(loss('183586.21'), interest('183586.21'));
  expect(minimum(a).part1).toMatchObject({ 5: 18358621, 6: 0, 7: 18358621, 97: 116936, 98: 116936, 103: 0 });
  expect(run(loss('183586.22'), interest('183586.22'))).toMatchObject({
    status: 'unsupported', reasons: [{ field: 'rentalIncome.minimumTaxCarryingCharges', code: 'RENTAL_MINIMUM_TAX' }],
  });
});

test('omitted, null, empty or declined CCA leaves the original estimate untouched', () => {
  const { cca: blank, ...without } = rent(null);
  expect(blank).toBeNull();
  const original = run(without);
  expect(run(rent(null))).toEqual(original);
  for (const flag of [true, false]) {
    expect(run(rent(cca([], z, flag)))).toEqual(original);
    expect(run(rent(cca([property('1'), property('12', z, z, z)], z, flag)))).toEqual(original);
    expect(run(rent(cca([property('1')], z, flag), z, { meetsConditions: false }))).toEqual(run(null));
  }
  expect(run(rent(cca([{ ...old, claim: z }, property('3')], z, false)))).toEqual(original);
  const a = estimate(rent(cca([{ ...old, claim: z }])));
  expect(a.amount('9936')).toBe(0);
  expect(a.column('1', '24')).toBe(2500000);
  expect(a.checklist.map(n => n.code)).not.toContain('RENTAL_NO_CCA');
  const land = estimate(rent(cca([], '60000.00')));
  expect(land.amount('9923', 'T776', 'Area F')).toBe(6000000);
  expect(land.result.lines.some(r => r.ref.form === 'T776' && r.ref.line === '9936')).toBe(false);
  expect(land.checklist.map(n => n.code)).toContain('RENTAL_NO_CCA');
});

test('unconfirmed entries and excluded rentals stop without amounts', () => {
  for (const claim of [null, '1.00']) {
    expect(run(rent(cca([property('1', '8675309.00', z, z), property('6', '8675309.00', z, claim)], z, false))))
      .toEqual({ status: 'unsupported', reasons: [{
        code: 'RENTAL_CCA_CONDITIONS', field: path + '.meetsConditions', cra: 'Form T776, Area A and Guide T4036, Chapter 4',
        message: 'Check your rental CCA conditions with the CRA. If unsure, leave out that property or leave the whole CCA section blank. You can still get an estimate without the claim. Keep your own balance for anything you leave out.',
      }] });
  }
  for (const claim of [null, cca([old])]) {
    expect(run(rent(claim), { questions: { ...questions, rentalExceptions: true } })).toMatchObject({
      status: 'unsupported', reasons: [{ code: 'RENTAL_EXCEPTIONS' }],
    });
  }
});

test('bad groups, missing fields and unsupported or duplicate equipment classes are private field errors', () => {
  for (const bad of [undefined, 'private-8675309', false, 8675309]) {
    invalid(rent(bad), path);
    invalid(rent({ ...cca([]), classes: bad }), list);
    invalid(rent(cca([bad])), list + '[0]');
  }
  for (const bad of [undefined, 'private-8675309', null, 8675309]) {
    invalid(rent({ ...cca([old]), meetsConditions: bad }), path + '.meetsConditions');
  }
  invalid(rent(cca(Array(1))), list + '[0]');
  invalid(rent({ ...cca([]), 'private-8675309': true }), path);
  invalid(rent(cca([{ ...old, 'private-8675309': true }])), list + '[0]');
  for (const number of ['10', '50', '13', 'private-8675309', 1, undefined]) {
    invalid(rent(cca([{ ...old, class: number }])), list + '[0].class');
  }
  for (const number of ['8', '12']) invalid(rent(cca([property(number), old, property(number)])), list + '[2].class');
});

test.each(['openingUcc', 'additions', 'claim', 'landAdditions'])('check %s before calculating', key => {
  for (const bad of [undefined, '', 'private-8675309', 8675309, '-0.01', '1.001', '90071992547409.92', ...(key === 'claim' ? [] : [null])]) {
    if (key === 'landAdditions') invalid(rent({ ...cca([old]), [key]: bad }), path + '.' + key);
    else invalid(rent(cca([{ ...old, [key]: bad }])), list + '[0].' + key);
  }
});

test('large amounts fail at the affected class, area or income total', () => {
  // Column 7 exceeds safe cents by one. Column 19 overflows even when 7 fits.
  invalid(rent(cca([property('1', max, '0.01')])), list + '[0]');
  invalid(rent(cca([property('1', z, max)])), list + '[0]');
  // Each base fits separately. Equipment or building additions together exceed the safe range.
  for (const [one, two] of [['8', '12'], ['1', '1']] as const) {
    invalid(rent(cca([property(one, z, '50000000000000.00'), property(two, z, '50000000000000.00')])), list);
  }
  // A cent for Class 12 takes total income exactly back to the limit. Two cents of rent exceed it.
  const penny = cca([property('12', z, '0.01')]);
  expect(estimate(rent(penny, '0.01'), interest(max)).t1('15000')).toBe(Number.MAX_SAFE_INTEGER);
  invalid(rent(penny, '0.02'), 'rentalIncome', interest(max));
});

const ref = (line: string, part?: string) => part ? { form: 'T776' as const, line, part } : { form: 'T776' as const, line };
const from = (line: string, part?: string): Basis => ({ kind: 'line', ref: ref(line, part) });
const input = (name: string): Basis => ({ kind: 'input', name: path + '.' + name });
const rate = (id: string): Basis => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
const conditions = input('meetsConditions');
const row = (part: string | undefined, line: string, label: string, amount: number, working: string, ...basis: Basis[]) =>
  ({ ref: ref(line, part), label, value: { kind: 'money', amount }, working, basis });

test('all printed columns, totals, workings and sources for purchases and a chosen claim', () => {
  // Building: opening 100,000 + 20,000, plus 10,000 for the base only. 4% is 5,200.
  // Choose 3,000. Appliance 1,000 × 1.5 × 20% = 300. Tools 125 × 100% = 125.
  const a = estimate(rent(cca([property('3'), property('1', '100000.00', '20000.00', '3000.00'),
    property('8', z, '1000.00'), property('12', z, '125.00')], '6000.00')));
  const b = 'Area A, Class 1';
  const e = 'Area A, Class 8';
  const t = 'Area A, Class 12';
  const at = (line: string) => from(line, b);
  const source = (key: string) => input('classes[1].' + key);
  const adj = 'UCC adjustment for current-year additions of RIIPs and ZEVs acquired after 2024';
  const lines = a.result.lines.filter(r => r.ref.form === 'T776');
  expect(lines.filter(r => r.ref.part === b)).toEqual([
    row(b, '2', 'Undepreciated capital cost (UCC) at the start of the year', 10000000,
      'Adjusted closing balance from 2024', source('class'), source('openingUcc')),
    row(b, '3', 'Cost of additions in the year (see Areas B and C below)', 2000000,
      'Rental part from Area C, column 5', source('class'), source('additions')),
    row(b, '7', 'UCC after additions and dispositions', 12000000,
      'Opening balance plus purchases. No dispositions', at('2'), at('3')),
    row(b, '10', 'Cost of remaining additions after immediate expensing', 2000000,
      'Column 3. No immediate expensing', at('3')),
    row(b, '12', 'Cost of remaining additions from column 10 that are RIIPs or ZEVs acquired after 2024', 2000000,
      'All additions qualify as RIIPs', at('10'), conditions),
    row(b, '13', 'Remaining UCC after immediate expensing', 12000000,
      'Column 7. No immediate expensing', at('7')),
    row(b, '17', adj, 1000000, 'Column 12 times 50%, rounded to cents', at('12'), rate('rentalCcaFactor')),
    row(b, '19', 'Base amount for CCA', 13000000, 'Column 13 plus column 17. No half-year reduction', at('13'), at('17')),
    row(b, '21', 'Available CCA for the year', 300000,
      'Chosen claim. Class limit is column 19 times 4%, rounded to cents, up to column 7 ($5,200.00 maximum)',
      at('19'), rate('rentalCcaRate1'), at('7'), source('claim'), conditions, from('5')),
    row(b, '23', 'CCA claim for the year', 300000, 'Column 21. Column 22 is blank', at('21')),
    row(b, '24', 'UCC at the end of the year', 11700000, '$120,000.00 minus $3,000.00', at('7'), at('23')),
  ]);
  for (const part of [e, t]) expect(lines.filter(r => r.ref.part === part).map(r => r.ref.line))
    .toEqual(['3', '7', '10', '12', '13', '17', '19', '21', '23', '24']);
  expect(lines).toEqual(expect.arrayContaining([
    row(e, '3', 'Cost of additions in the year (see Areas B and C below)', 100000,
      'Rental part from Area B, column 5', input('classes[2].class'), input('classes[2].additions')),
    row(e, '7', 'UCC after additions and dispositions', 100000,
      'Opening balance plus purchases. No dispositions', from('3', e)),
    row(e, '21', 'Available CCA for the year', 30000,
      'Maximum within $28,000.00 of rental income left after chosen and earlier automatic claims. Class limit is column 19 times 20%, rounded to cents, up to column 7 ($300.00 maximum)',
      from('19', e), rate('businessCcaRate8'), from('7', e), input('classes[2].claim'), conditions, from('5'), input('classes')),
    row(t, '17', adj, 0, 'Column 12 times 0%, rounded to cents', from('12', t), rate('rentalCcaFactor12')),
    row(t, '21', 'Available CCA for the year', 12500,
      'Maximum within $27,700.00 of rental income left after chosen and earlier automatic claims. Class limit is column 19 times 100%, rounded to cents, up to column 7 ($125.00 maximum)',
      from('19', t), rate('businessCcaRate12'), from('7', t), input('classes[3].claim'), conditions, from('5'), input('classes'), from('23', e)),
    row('Area B', '9925', 'Total equipment additions in the year: Total of column 5', 112500,
      '$1,000.00 + $125.00', from('3', e), from('3', t)),
    row('Area C', '9927', 'Total building additions in the year: Total of column 5', 2000000,
      '$20,000.00', at('3')),
    row('Area F', '9923', 'Total cost of all land additions in the year', 600000,
      'Land is excluded from CCA', input('landAdditions')),
    row('Area A', 'ii', 'Total CCA claim for the year: Total of column 23', 342500,
      '$3,000.00 + $300.00 + $125.00', at('23'), from('23', e), from('23', t)),
    row(undefined, '9936', 'Total CCA claim for the year', 342500,
      'Area A amount ii. Only the rental share is included', from('ii', 'Area A'), conditions),
    row(undefined, '6', 'Net income (loss)', 2757500, '$31,000.00 minus $3,425.00', from('5'), from('9936')),
  ]));
});

test('opening only leaves the purchase columns blank and refers to the original row', () => {
  const b = 'Area A, Class 1';
  const a = estimate(rent(cca([property('1'), old])));
  const lines = a.result.lines.filter(r => r.ref.form === 'T776' && r.ref.part);
  expect(lines.map(r => r.ref.line)).toEqual(['2', '7', '13', '19', '21', '23', '24', 'ii']);
  expect(lines).toEqual(expect.arrayContaining([
    row(b, '7', 'UCC after additions and dispositions', 2500000, 'Opening balance plus purchases. No dispositions', from('2', b)),
    row(b, '19', 'Base amount for CCA', 2500000, 'Column 13. No additions', from('13', b)),
    row(b, '21', 'Available CCA for the year', 100000,
      'Maximum within $31,000.00 of rental income left after chosen and earlier automatic claims. Class limit is column 19 times 4%, rounded to cents, up to column 7 ($1,000.00 maximum)',
      from('19', b), rate('rentalCcaRate1'), from('7', b), input('classes[1].claim'), conditions, from('5'), input('classes')),
    row('Area A', 'ii', 'Total CCA claim for the year: Total of column 23', 100000, '$1,000.00', from('23', b)),
  ]));
});

test('questions for each entry follow T4036 definitions and Chapters 4–5, and T4002 Chapter 4', () => {
  function question(rows: unknown[], land = z, includesHome = false) {
    const check = checkInput(entries(rent(cca(rows, land))));
    if (check.status !== 'supported' || !check.input.rentalIncome?.cca) throw new Error('Expected a CCA entry');
    return rentalCcaConditionsQuestion(check.input.rentalIncome.cca, includesHome);
  }
  const ask = 'Do these statements apply to the property in your CCA claim? If unsure, leave out that property or leave the whole CCA section blank. You can still get an estimate without the claim. Keep your own balance for anything you leave out.';
  const common = `
- CCA cannot create or increase a rental loss. BrightTax limits the total claim to combined net rental income before CCA.
- My rentals can use one CCA limit. If you charge separately to lease equipment, check whether it needs a separate limit. If it does or you’re unsure, leave the whole CCA claim blank. Keep reporting all rental and leasing income and expenses.
- My tax year covers all of 2025. Buying a property or starting to rent it during the year does not shorten my tax year.
- I entered only the rental share of property I own in each class. I excluded land, vehicles and the cost of buying a lease or improving property I lease from someone else.
- I checked the classes in Guide T4036 or Guide T4002, Chapter 4. I did not also deduct these costs as expenses.`;
  const opening = `
- I checked any 2024 investment tax credits I claimed, was refunded or carried back and adjusted the opening balance as needed. I still owned property in each class at the end of 2025.
- If the rental share changed or last year's form used full cost and deducted the personal share from the annual claim, I left that class out or confirmed its rental-only balance separately before entering it.`;
  const building = `
- I left out buildings with extra allowances, including the proposed 10% rate for new purpose-built rental housing and qualifying conversions from commercial use.
- Before claiming CCA on a home you live in or used to live in, check Chapter 5 of Guide T4036. A claim can affect your principal residence exemption and can make you report a change of use.
- I checked that no subsection 45(2) election is in effect for any home or former home in my building claim. If I want to keep the CRA's treatment for a small rental use of my home, with no structural changes, I leave the building claim out.`;
  const equipment = '\n- I grouped equipment by class. I did not choose a separate class for any of it.';
  const purchases = `
- I bought the items or paid for the eligible improvements in 2025. For purchases, I dealt at arm's length with each seller. We were unrelated for tax purposes and each acted independently. A previous landlord can have claimed CCA.
- No purchase involved a transfer that postponed tax. As far as I know, neither I nor anyone I did not deal with at arm's length owned or acquired any of these purchases before. I counted a relative, business or partnership only if we did not deal at arm's length.
- I subtracted any government grants, subsidies, rebates and taxes I claimed back before calculating my rental share. I left out my own labour.`;
  const land = '\n- I included the land share of any purchase costs such as legal fees and land transfer tax on line 9923.';
  const acquired = `
- I entered buildings and improvements complete or at least 90% rented by the end of 2025. I checked improvements separately.
- If you were earning rent during unfinished construction or renovations, Guide T4036 explains when the CRA may allow a claim. Leave out work that was not complete and less than 90% rented by the end of 2025.
- If I improved an older building, I checked Guide T4036 for costs I may have to split between classes.`;
  const used = '\n- I first used each equipment purchase to earn rent in 2025.';
  const buy = (n: string) => property(n, z, '8675309.00');
  expect(question([], '8675309.00')).toBe(ask + land);
  const short = `Confirm each statement that applies. You can leave the CCA claim blank and still get an estimate.
- I used the building’s class and its confirmed rental-only opening balance, adjusted for any investment tax credits. I still owned it on December 31, 2025.
- I used the ordinary rate for this class and counted eligible costs only once. If I lived in this property, I checked the home and change-of-use rules before claiming.
- My rentals can use one CCA limit. If you charge separately to lease equipment, check whether it needs a separate limit. If it does or you’re unsure, leave the whole CCA claim blank. Keep reporting all rental and leasing income and expenses.`;
  // T776 note 10. A co-owner must see this in both versions, even if only the second group is shared.
  const share = '\n- I used only my share of each opening balance, purchase, improvement, land cost and claim that I entered. BrightTax will not split these amounts again.';
  const shared = { grossRents: '100.00', otherIncome: z, expenses, personalPortion: z, meetsConditions: true,
    ownershipPercent: '50', coOwnerExpenses: z };
  for (const entry of [shared, { ...rent(null), additionalProperties: [shared] }]) {
    const check = checkInput(entries({ ...entry, cca: cca([old]) }));
    if (check.status !== 'supported' || !check.input.rentalIncome?.cca) throw new Error('Expected shared CCA');
    const claim = check.input.rentalIncome.cca;
    expect(rentalCcaConditionsQuestion(claim)).toBe(short.replace('\n', share + '\n'));
    expect(rentalCcaConditionsQuestion(claim, true)).toBe(ask + share + common + opening + building);
  }
  expect(question([old, property('8')])).toBe(short);
  for (const n of ['1', '3', '6']) expect(question([property(n, '25000.00')])).toBe(short);
  expect(question([old], z, true)).toBe(ask + common + opening + building);
  expect(question([old, old])).toBe(ask + common + opening + building);
  expect(question([property('12', '100.00'), property('1')])).toBe(ask + common + opening + equipment);
  expect(question([{ ...old, claim: z }, buy('8')])).toBe(ask + common + opening + equipment + purchases + used);
  for (const n of ['1', '3', '6']) expect(question([buy(n)])).toBe(ask + common + building + purchases + acquired);
  for (const n of ['8', '12']) expect(question([buy(n)])).toBe(ask + common + equipment + purchases + used);
  expect(question([old, buy('3'), buy('8')], '1.00')).toBe(ask + common + opening + building + equipment +
    purchases + land + acquired + used);
});

test('class and opening help appears at the relevant field, before the conditions', () => {
  const opening = 'For property you already rented before 2025, enter the confirmed rental-only opening balance in BrightTax. Use the rental-only closing balance from Area A, column 21 of your 2024 T776 if available. If that column is blank because you never claimed CCA, check the opening balance before entering it.';
  const first = ' For a building always used only as a rental, with no earlier CCA or other adjustments, use its cost without land, including eligible capital costs from before 2025.';
  const mixed = ' If use was mixed or changed, leave out this class unless you confirmed the rental-only balance separately. Never enter a pre-2025 cost as a 2025 addition.';
  const separate = ' Use a separate row for each rental building acquired after 1971 with a building capital cost of $50,000.00 or more. Include costs of buying the building, such as its share of legal fees. Leave land out of that test. Group smaller buildings in the same class.';
  const calendarYear = 'My tax year covers all of 2025. Buying a property or starting to rent it during the year does not shorten my tax year.';
  const details = {
    '1': "Class 1 includes most buildings acquired after 1987, including older buildings bought later. A condo unit normally uses the building's class. Check the condo's class before choosing it.",
    '3': 'Class 3 covers certain older buildings and eligible improvements. See the dates and limits in Guide T4036.',
    '6': 'Class 6 includes certain frame, log or metal buildings, usually acquired before 1979 or without below-ground supports. Check the materials and dates in Guide T4036.',
    '8': "Class 8 includes freestanding appliances such as stoves and fridges, furniture, phones and tools costing $500.00 or more each. Central heating such as a furnace, plumbing and wiring generally go in the building's class.",
    '12': 'Class 12 includes tools and kitchen utensils costing less than $500.00 each, china, cutlery and linens. Leave out phones and computers whatever they cost.',
  };
  for (const n of ['1', '3', '6', '8', '12'] as const) {
    const sole = rentalCcaFieldHelp(n);
    expect(rentalCcaFieldHelp(n, true)).toEqual({
      ...sole,
      openingUcc: 'Enter your share only. If your old form shows the whole property, confirm your own balance before using it. '
        + (n === '8' || n === '12' ? '' : 'If you already rented the building before 2025, used it only as a rental and have no other adjustments, use your part of its cost without land, less the CCA you claimed yourself. ')
        + sole.openingUcc,
      additions: 'Enter your share only. ' + sole.additions,
      claim: 'Enter your share only. Leave the claim blank for the maximum allowed on your share.',
      landAdditions: 'Enter your share only of the land cost on line 9923.',
    });
  }
  for (const n of ['1', '3', '6'] as const) expect(rentalCcaFieldHelp(n)).toEqual({
    calendarYear, ordinaryRate: 'I left out buildings with extra allowances, including the proposed 10% rate for new purpose-built rental housing and qualifying conversions from commercial use.',
    class: details[n] + separate, openingUcc: opening + first + mixed,
    additions: 'Keep the additions field for 2025 purchases and eligible improvements only. Split the purchase price and shared costs in proportion to the building and land values. Include the land share that comes with a condo. Enter only the rental part of the building under additions. Enter the land cost separately on line 9923.',
  });
  for (const n of ['8', '12'] as const) expect(rentalCcaFieldHelp(n)).toEqual({
    calendarYear, ordinaryRate: null,
    class: details[n], openingUcc: opening + mixed, additions: 'Enter only the rental part of equipment bought in 2025.',
  });
});

test('older buildings, rental-only balances and improvements use different bases', () => {
  // T776 columns 2 and 19: a first claim on an older building uses 4% of 192,000.
  // A separately confirmed 25% share is 48,000. Neither gets the 50% purchase adjustment.
  const older = estimate(rent(cca([property('1', '192000.00')])));
  expect(older.amount('9936')).toBe(768000);
  const mixed = estimate(rent(cca([property('1', '48000.00')])));
  expect(mixed.amount('9936')).toBe(192000);
  // A qualifying 5,000 central heating improvement versus freestanding appliances:
  // columns 17 and 19 give 2,500 and 7,500. Class 1 uses 4%, Class 8 uses 20%.
  const additions = estimate(rent(cca([property('1', z, '5000.00'), property('8', z, '5000.00')])));
  expect(additions.column('1', '23')).toBe(30000);
  expect(additions.column('8', '23')).toBe(150000);
});

test('an unconfirmed combined limit stops even a building-only claim, but the rental can stand alone', () => {
  // IT-195R4 paragraphs 11–13: equipment earning zero under a separate limit cannot use
  // the building's 10,000. Omit the whole deduction and retain every dollar of net rent.
  for (const rows of [[old], [property('8', z, '1000.00')], [old, property('8', z, '1000.00')]]) {
    expect(run(rent(cca(rows, z, false), '10000.00'))).toMatchObject({
      status: 'unsupported', reasons: [{ code: 'RENTAL_CCA_CONDITIONS', field: path + '.meetsConditions' }],
    });
  }
  expect(estimate(rent(null, '10000.00')).t1('12600')).toBe(1000000);
  // T776 without CCA: 10,000 rent plus 600 equipment rent less 100 repairs.
  const omitted = estimate(rent(null, '10600.00', { expenses: { ...expenses, repairs: '100.00' } }));
  expect(omitted.t1('12599')).toBe(1060000);
  expect(omitted.t1('12600')).toBe(1050000);
});

test('the business and rental checklists distinguish the two lines numbered 9936', () => {
  const selfEmployment = { kind: 'business', sales: '1000.00', otherIncome: z, goodsSold: null, homeOffice: null,
    meetsConditions: true, expenses: { advertising: z, meals: z, badDebts: z, insurance: z, interestAndBankCharges: z,
      taxesLicencesMemberships: z, office: z, supplies: z, professionalFees: z, management: z, rent: z,
      repairs: z, salaries: z, propertyTaxes: z, travel: z, utilities: z, fuel: z, delivery: z, other: z } };
  const car = { businessKm: '1', totalKm: '1', fuel: z, insurance: z, licence: z, maintenance: z, electricity: z,
    other: z, interest: null, parking: '1.00', supplementaryInsurance: z, meetsConditions: true };
  for (const businessVehicle of [null, car]) {
    const a = estimate(rent(cca([old])), { selfEmployment, businessVehicle });
    expect(a.checklist.find(n => n.code === 'BUSINESS_COSTS_OMITTED')?.message).toBe(businessVehicle
      ? 'This estimate leaves out business CCA. If you leased the vehicle, it also leaves out lease costs. Check whether claiming eligible costs would reduce your tax.'
      : 'This estimate leaves out business CCA and motor vehicle expenses. You may choose to claim no CCA. Check whether claiming eligible costs would reduce your tax.');
    expect(a.checklist.some(n => n.code === 'RENTAL_NO_CCA')).toBe(false);
  }
  const businessCca = { days: 365, classes: [property('12', z, '100.00')], meetsConditions: true };
  const both = estimate(rent(cca([old])), { selfEmployment, businessCca });
  // T2125 Class 12 gets 100%, T776 Class 1 gets 4%. Only the latter enters T691 row 5.
  expect(both.amount('9936', 'T2125')).toBe(10000);
  expect(both.amount('9936')).toBe(100000);
  expect(minimum(both).part1[5]).toBe(100000);
  // T2125 Class 10: 4,000 × 30% × 1/2 business use adds 600 to the 100 for equipment.
  // With a lease instead, only equipment goes on T2125 line 9936. T776 and T691 stay the same.
  const vehicle = { class: '10', passenger: true, openingUcc: '4000.00', cost: z, costBeforeTax: z, days: 365, claim: null };
  const lease = { year: 2025, listPrice: '41000.00', daysLeased: 365, charges: '400.00', deductedBefore: z };
  for (const costs of [{ cca: vehicle, lease: null }, { cca: null, lease }]) {
    const mixed = estimate(rent(cca([old])), { selfEmployment, businessCca, businessVehicle: { ...car, totalKm: '2', ...costs } });
    expect(mixed.amount('9936', 'T2125')).toBe(costs.cca ? 70000 : 10000);
    expect(mixed.amount('9936')).toBe(100000);
    expect(minimum(mixed).part1[5]).toBe(100000);
    expect(mixed.checklist.find(n => n.code === 'BUSINESS_COSTS_OMITTED')?.message)
      .toBe('Check for eligible costs you left out, including equipment depreciation. Claiming them may reduce your tax.');
    expect(mixed.checklist.some(n => n.code === 'RENTAL_NO_CCA')).toBe(false);
  }
  expect(estimate(rent(null), { selfEmployment, businessCca }).checklist.find(n => n.code === 'RENTAL_NO_CCA')?.message)
    .toBe('This estimate leaves out rental CCA. You cannot use CCA to create or increase a rental loss.');
});
