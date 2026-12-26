// Invented figures, worked from T2125 E (25) pp. 3, 5–9 and T4002 chapters 3–4.
import { expectNegativeBasic } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { businessVehicleConditionsQuestion } from '../../engine/input/sections/businessVehicle';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates } from './federal/helpers';

type Fields = Record<string, unknown>;
const files = { federal: rates, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const z = '0.00';
const max = '90071992547409.91';
const expenses = { advertising: z, meals: z, badDebts: z, insurance: z, interestAndBankCharges: z, taxesLicencesMemberships: z,
  office: z, supplies: z, professionalFees: z, management: z, rent: z, repairs: z, salaries: z, propertyTaxes: z,
  travel: z, utilities: z, fuel: z, delivery: z, other: z };
const business = { kind: 'business', sales: '4600.00', otherIncome: z, expenses, goodsSold: null, homeOffice: null, meetsConditions: true };
const high = { selfEmployment: { ...business, sales: '90000.00' } };
const car = { businessKm: '1', totalKm: '1', fuel: z, insurance: z, licence: z, maintenance: z, electricity: z,
  other: z, interest: null, parking: z, supplementaryInsurance: z, meetsConditions: true };
const loan = { amount: '400.00', days: 30, vehicle: 'passengerAfter2023' };
const opening = { class: '10', passenger: true, cost: z, costBeforeTax: z, openingUcc: '4000.00', days: 365, claim: null };
const purchase = { ...opening, class: '10.1', openingUcc: z, cost: '55500.00', costBeforeTax: '50000.00' };
const electric = { ...purchase, class: '54', costBeforeTax: '70000.00', cost: '77700.00' };
const lease = { year: 2025, listPrice: '41000.00', daysLeased: 365, charges: '7200.00', deductedBefore: z };
const businessCca = { days: 365, meetsConditions: true, classes: [{ class: '8', openingUcc: z, additions: '100.00', claim: null }] };
const entries = (fields: Fields, changes: Fields = {}) => ({ ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6,
  maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true, questions, selfEmployment: business,
  businessVehicle: { ...car, cca: null, lease: null, ...fields }, ...changes });
const run = (fields: Fields, changes?: Fields) => calculateReturn(entries(fields, changes), files);

function estimate(fields: Fields, changes?: Fields) {
  const a = run(fields, changes);
  if (a.status !== 'estimate') throw new Error(JSON.stringify(a));
  const amount = (line: string, part?: string, form: FormId = 'T2125') => moneyAt(a.result, part ? { form, line, part } : { form, line });
  return { ...a, amount, t1: (line: string) => amount(line, undefined, 'T1'),
    columns: (n: string, ...cols: string[]) => cols.map(c => amount(c, 'Area A, Class ' + n)),
    chart: (...rows: string[]) => rows.map(c => amount(c, 'Chart C')) };
}

test.each([
  ['10', '37999.99', '42179.99', 4217999, 2109000, 1898100],
  ['10', '38000.00', '42180.00', 4218000, 2109000, 1898100],
  ['10.1', '38000.01', '42180.01', 4218000, 2109000, 1898100],
  ['54', '60999.99', '67709.99', 6770999, 15798998, 6770999],
  ['54', '61000.00', '67710.00', 6771000, 15799000, 6771000],
  ['54', '61000.01', '67710.01', 6771000, 15799000, 6771000],
] as const)('passenger Class %s at %s before GST and PST', (number, costBeforeTax, cost, basis, adjustment, allowed) => {
  // 38,000 and 61,000 × 1.11. Class 10.1 starts strictly above 38,000.
  // Col 17 = 1/2 or 7/3 of 3 rounded to cents. Col 21 = 30% of 3 + 17, capped by 7.
  const a = estimate({ cca: { ...purchase, class: number, cost, costBeforeTax } }, high);
  expect(a.columns(number, '3', '7', '17', '19', '21', '22')).toEqual([basis, basis, adjustment, basis + adjustment, allowed, basis - allowed]);
  expect(a.amount('9936')).toBe(allowed);
});

test.each([
  ['10', 365, 499501], ['10', 214, 292858], ['10', 1, 1368],
  ['10.1', 365, 1898100], ['10.1', 214, 1112859], ['10.1', 1, 5200],
  ['54', 365, 6771000], ['54', 214, 3969847], ['54', 1, 18551],
] as const)('short year, Class %s over %i days', (number, days, limit) => {
  // Col 19 in cents = 1110001 + 555001, 4218000 + 2109000 or 6771000 + 15799000.
  // Multiply by 30 × days / 36500 before rounding. One cent more must fail before dividing by kilometres.
  const vehicle = number === '54' ? electric : number === '10.1' ? purchase
    : { ...purchase, class: '10', costBeforeTax: '10000.01', cost: '11100.01' };
  const cca = { ...vehicle, days };
  for (const claim of [null, String(limit).replace(/(..)$/, '.$1')]) {
    expect(estimate({ cca: { ...cca, claim } }, high).amount('9936')).toBe(limit);
  }
  invalid({ cca: { ...cca, claim: String(limit + 1).replace(/(..)$/, '.$1') }, totalKm: '2' }, 'cca.claim');
});

test('non-passenger purchases escape both caps and old balances keep their class', () => {
  // A truck at 99,999.99 × 1.5 × 30% gives 45,000. Class 54 adds 7/3 and allows all of 77,700.01.
  const van = { ...purchase, passenger: false, class: '10', costBeforeTax: '90090.08', cost: '99999.99' };
  expect(estimate({ cca: van, interest: { ...loan, vehicle: 'notPassenger' } }, high).columns('10', '3', '21')).toEqual([9999999, 4500000]);
  expect(estimate({ cca: { ...electric, passenger: false, cost: '77700.01', costBeforeTax: '70000.01' } }, high)
    .columns('54', '3', '17', '21')).toEqual([7770001, 18130002, 7770001]);
  for (const number of ['10', '10.1', '54']) {
    // No new adjustment. 4,000 × 30% = 1,200.
    const a = estimate({ cca: { ...opening, class: number } });
    expect(a.columns(number, '2', '19', '21', '22')).toEqual([400000, 400000, 120000, 280000]);
    expect(a.result.lines.some(r => r.ref.line === '9925')).toBe(false);
  }
});

test.each([
  [2025, 4218011, 1485550, 719998, 595482], [2024, 4106961, 1418025, 720007, 579812],
  [2023, 3996006, 1282975, 719999, 564141], [2022, 3774000, 1215450, 720000, 532800],
  [2021, 3329989, 1080400, 720002, 470118], [2019, 3329989, 1080400, 720002, 470118],
] as const)('Chart C %i, both list price branches and both limits', (year, floor, days, low, highPrice) => {
  // Endnotes 11–13. 24 = [44706,43529,42353,40000,35294] × 1.11 × .85 or 60000 × .85.
  // 25 = [1100,1050,950,900,800] × 1.11 × 365/30. 27 = [38000,37000,36000,34000,30000] × 1.11 × 7200 / rounded 24.
  // 2024 and pre-2022 can give more than 7200. Row 28 uses only 26 and 27.
  const terms = { ...lease, year, listPrice: '30000.00' };
  const a = estimate({ lease: terms }, high);
  expect(a.chart('24', '25', '26', '27', '28')).toEqual([floor, days, days, low, low]);
  expect(a.amount('9281')).toBe(low);
  expect(estimate({ lease: { ...terms, listPrice: '60000.00' } }, high).chart('24', '27', '28')).toEqual([5100000, highPrice, highPrice]);
  expect(estimate({ lease: { ...terms, charges: '25000.00' } }, high).chart('26', '28')).toEqual([days, days]);
});

function invalid(fields: Fields, key: string, changes?: Fields) {
  const a = run(fields, changes);
  expect(a).toMatchObject({ status: 'invalid', problems: [expect.objectContaining({ field: 'businessVehicle.' + key })] });
  expect(JSON.stringify(a)).not.toContain('private-value');
  expect(a).not.toHaveProperty('outcome');
}

test('Area A adds equipment once. Only the vehicle has a personal part. Chart B stays separate.', () => {
  // 100 × 1.5 × .2 = 30. Vehicle choice 100.01 / 2 = 50.005, rounded up. Interest limited to 350 / 2.
  const a = estimate({ cca: { ...purchase, claim: '100.01' }, totalKm: '2', interest: loan }, { businessCca });
  expect(a.amount('9925', 'Area B')).toBe(4228000);
  expect(a.amount('ii', 'Area A')).toBe(13001);
  expect(a.columns('10.1', '21', '22')).toEqual([10001, 4207999]);
  expect(['9936', '9281', '9368', '9946'].map(line => a.amount(line))).toEqual([8001, 17500, 25501, 434499]);
  expect(estimate({ cca: opening, businessKm: '0' }).amount('9936')).toBe(0);
  expect(estimate({ lease, businessKm: '0' }).amount('9281')).toBe(0);
  expect(estimate({ cca: { ...opening, claim: z } }).columns('10', '21', '22')).toEqual([0, 400000]);
});

test('oversized worksheet amounts give field errors before any arithmetic can overflow', () => {
  invalid({ cca: { ...electric, cost: max, costBeforeTax: max, passenger: false } }, 'cca.cost');
  invalid({ cca: { ...purchase, class: '10', cost: max, costBeforeTax: max, passenger: false } }, 'cca');
  invalid({ lease: { ...lease, charges: max, year: 2024 } }, 'lease.charges');
  invalid({ cca: purchase }, 'cca', { businessCca: { ...businessCca, classes: [{ class: '12', openingUcc: z, additions: max, claim: z }] } });
  invalid({ cca: opening }, 'cca', { businessCca: { ...businessCca, classes: [{ class: '12', openingUcc: max, additions: z, claim: null }] } });
  // Line 21 at the safe limit plus net earnings of zero is safe. One cent more overflows row 28.
  const changes = { selfEmployment: { ...business, sales: '1.00' }, otherInterest: { noSlip: max, creditedNotReceived: z, onTaxRefund: z } };
  for (const claim of [depreciation, leasing]) {
    expect(estimate(claim('1.00'), changes).t1('15000')).toBe(Number.MAX_SAFE_INTEGER);
    expect(run(claim('0.99'), changes)).toMatchObject({ status: 'invalid', problems: [{ field: 'selfEmployment' }] });
  }
});

const depreciation = (claim: string) => ({ cca: { ...opening, claim } });
const leasing = (charges: string) => ({ lease: { ...lease, charges } });

test.each([
  ['100.05', -5, 117293], ['100.01', -1, 117294], ['100.00', 0, 117294], ['99.99', 1, 117295],
] as const)('T691 with %s of either vehicle cost, no rental add-back', (amount, taxable, gross) => {
  // 4600 - amount + 362707.36 - 367137.86 - 69.50 = signed row 1. Rows 5–7 and 41 are zero.
  // Row 80 = (367137.86 + 69.50)/2. Row 97 = (row 1 + 183603.68 - 177882) × 20.5%.
  // Row 98 = round(16178.50 × 14.5%)/2. Part 3 line 15 is zero. A cent over 1172.94 reaches Part 5 line 11.
  const changes = { otherInterest: { noSlip: '362707.36', creditedNotReceived: z, onTaxRefund: z },
    investmentExpenses: { carryingCharges: z, interestExpenses: '367137.86', otherExpenses: z, meetsConditions: true } };
  for (const fields of [depreciation(amount), leasing(amount)]) {
    if (gross > 117294) {
      const a = run(fields, changes);
      expectNegativeBasic(a);
      continue;
    }
    const a = estimate(fields, changes);
    const draft = createDraft(2025);
    draft.lines.push(...a.result.lines);
    const check = checkMinimumTax(draft, rates, false);
    expect(check.part1).toMatchObject({ 1: taxable, 5: 0, 6: 0, 7: 0, 57: 6950, 58: 0, 68: 36713786, 80: 18360368, 97: gross, 98: 117294, 103: 0 });
    expect(check.part5[11]).toBe(0);
    expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
  }
});

function ask(fields: Fields) {
  const answer = checkInput(entries(fields));
  if (answer.status !== 'supported' || !answer.input.businessVehicle) throw new Error('Expected a vehicle claim');
  return businessVehicleConditionsQuestion(answer.input.businessVehicle);
}

test('an opening balance asks about the adjusted 2024 balance without asking about a purchase', () => {
  const question = ask({ cca: opening });
  expect(question.split('\n')).toContain('- I kept the class and whole-vehicle balance from Area A, column 19 of my 2024 Form T2125. This balance covers only this vehicle. If that form shows no balance for it, leave out this claim.');
  expect(question).not.toContain('I bought the vehicle new or used');
});

test('legacy and empty entries preserve the complete result. A zero choice cannot hide a real cost.', () => {
  const costs = { fuel: '10.00', interest: loan };
  expect(run(costs)).toEqual(run({}, { businessVehicle: { ...car, ...costs } }));
  const empty = run({}, { businessVehicle: null });
  const blank = { ...opening, openingUcc: z, days: 0, claim: z };
  const unused = { ...lease, charges: z, listPrice: z, daysLeased: 0, year: 0 };
  expect(run({ cca: blank, lease: unused, meetsConditions: false, totalKm: '0', businessKm: '0' })).toEqual(empty);
  expect(run({ ...depreciation(z), meetsConditions: false })).toEqual(empty);
  expect(run({ cca: { ...blank, claim: null } })).toEqual(empty);
  expect(run({ lease: unused, ...costs })).toEqual(run(costs));
  for (const fields of [{ cca: opening }, { lease }, { ...depreciation(z), fuel: '1.00' }]) {
    expect(run({ ...fields, meetsConditions: false })).toEqual({ status: 'unsupported', reasons: [{
      code: 'BUSINESS_VEHICLE_CONDITIONS', field: 'businessVehicle.meetsConditions', cra: 'Form T2125, lines 9281 and 9936 and Guide T4002',
      message: 'Check the costs and records for one vehicle with the CRA. You can leave out depreciation or lease costs and still claim separate running costs.',
    }] });
  }
  for (const key of ['selfEmployment', 'employmentExpenses']) {
    expect(run({ cca: opening }, { questions: { ...questions, [key]: true } })).toEqual({
      status: 'unsupported', reasons: [expect.objectContaining({ field: 'questions.' + key })],
    });
  }
});

test('bad values, missing keys, impossible dates and conflicting entries give private field errors', () => {
  for (const [key, group] of [['cca', opening], ['lease', lease]] as const) {
    for (const value of [undefined, 'private-value', [], { ...group, 'private-value': z }]) invalid({ [key]: value }, key);
    for (const name of Object.keys(group)) {
      for (const value of [undefined, 'private-value', ...(name === 'claim' ? [] : [null])]) {
        invalid({ [key]: { ...group, [name]: value } }, key + '.' + name);
      }
    }
    invalid({ [key]: group, totalKm: '0', businessKm: '0' }, 'totalKm');
    expect(run({ [key]: group }, { selfEmployment: null })).toMatchObject({ status: 'invalid', problems: [{ field: 'businessVehicle' }] });
  }
  for (const value of ['-0.01', '1.2', 1, '90071992547409.92']) {
    for (const key of ['cost', 'costBeforeTax', 'openingUcc', 'claim']) invalid({ cca: { ...opening, [key]: value } }, 'cca.' + key);
    for (const key of ['charges', 'deductedBefore', 'listPrice']) invalid({ lease: { ...lease, [key]: value } }, 'lease.' + key);
  }
  for (const days of [0, -1, 1.5, 366, '30', Infinity, NaN]) {
    invalid({ cca: { ...opening, days } }, 'cca.days');
    invalid({ lease: { ...lease, daysLeased: days } }, 'lease.daysLeased');
  }
  for (const year of [0, -1, 2026, 2024.5, '2025']) invalid({ lease: { ...lease, year } }, 'lease.year');
  invalid({ lease: { ...lease, listPrice: z } }, 'lease.listPrice');
  invalid({ lease: { ...lease, deductedBefore: '0.01' } }, 'lease.deductedBefore');
  invalid({ lease: { ...lease, year: 2024, daysLeased: 732 } }, 'lease.daysLeased');
  // 366 + 365 days. Amount 25 = 1050 × 1.11 × 731 / 30.
  expect(estimate({ lease: { ...lease, year: 2024, daysLeased: 731 } }, high).chart('25')).toEqual([2839935]);
  expect(run({ lease: { ...lease, year: 2026, daysLeased: 366 } }, { taxYear: 2026 })).toMatchObject({ status: 'unsupported', reasons: [{ field: 'taxYear' }] });
  invalid({ cca: { ...purchase, openingUcc: '0.01' } }, 'cca.cost');
  invalid({ cca: { ...purchase, costBeforeTax: z } }, 'cca.costBeforeTax');
  invalid({ cca: { ...purchase, costBeforeTax: '55500.01' } }, 'cca.costBeforeTax');
  invalid({ cca: { ...opening, costBeforeTax: '0.01' } }, 'cca.costBeforeTax');
  invalid({ cca: { ...opening, openingUcc: z, claim: '0.01' } }, 'cca.claim');
  for (const cca of [{ ...purchase, class: '10' }, { ...purchase, passenger: false }, { ...purchase, costBeforeTax: '38000.00' },
    { ...opening, class: '10.1', passenger: false }, { ...opening, class: '55' }]) invalid({ cca }, 'cca.class');
  invalid({ lease, interest: loan }, 'lease');
  invalid({ lease, cca: opening }, 'lease');
  invalid({ cca: purchase, interest: { ...loan, vehicle: 'passenger2001To2023' } }, 'interest.vehicle');
  invalid({ cca: opening, interest: { ...loan, vehicle: 'notPassenger' } }, 'interest.vehicle');
  invalid({ cca: { ...opening, passenger: false }, interest: loan }, 'interest.vehicle');
  invalid({ cca: { ...opening, days: 29 }, interest: loan }, 'interest.days');
  invalid({ cca: { ...opening, days: 364 } }, 'cca.days', { businessCca });
});

test('Chart C day, price and deduction boundaries', () => {
  // 2024, 31 cumulative days × $1,165.50 / 30 = $1,204.35. Amount 26 cannot go below zero.
  const terms = { ...lease, year: 2024, daysLeased: 31, charges: '100.00' };
  for (const [deductedBefore, eligible] of [['1104.34', 10000], ['1104.35', 10000], ['1104.36', 9999],
    ['1204.34', 1], ['1204.35', 0]] as const) {
    expect(estimate({ lease: { ...terms, deductedBefore } }).chart('28')).toEqual([eligible]);
  }
  invalid({ lease: { ...terms, deductedBefore: '1204.36' } }, 'lease.deductedBefore');
  // 2025 first day at 1221 / 30. Amount 24 = max(list, 49623.66) × 85%.
  for (const [listPrice, divisor] of [['49623.65', 4218011], ['49623.66', 4218011], ['49623.67', 4218012]] as const) {
    expect(estimate({ lease: { ...lease, daysLeased: 1, listPrice } }).chart('24', '25', '28')).toEqual([divisor, 4070, 4070]);
  }
});

test('CPP threshold, home office, loss check and final refund for both expenses', () => {
  for (const claim of [depreciation, leasing]) {
    // 4600 minus costs minus the 3500 exemption. 6 cents × 9.9% rounds up, × 2% stays zero.
    for (const [cost, net, due] of [['1100.01', 349999, 0], ['1100.00', 350000, 0], ['1099.99', 350001, 0], ['1099.94', 350006, 1]] as const) {
      const a = estimate(claim(cost));
      expect([a.t1('13500'), a.amount('9', 'Part 4', 'S8'), a.t1('42100')]).toEqual([net, Math.max(0, net - 350000), due]);
    }
    const homeOffice = { heat: '50.00', electricity: z, insurance: z, maintenance: z, mortgageInterest: z,
      propertyTaxes: z, other: z, personalPart: z, carriedForward: z };
    const changes = { selfEmployment: { ...business, sales: '100.00', homeOffice },
      otherInterest: { noSlip: '1.00', creditedNotReceived: z, onTaxRefund: z } };
    // 5D is 100 less cost. 7P cannot exceed positive 5D. A dollar of interest covers at most a dollar of loss.
    for (const [cost, net, allowed, carry, profit] of [['49.99', 5001, 5000, 0, 1], ['50.00', 5000, 5000, 0, 0],
      ['50.01', 4999, 4999, 1, 0], ['101.00', -100, 0, 5000, -100]] as const) {
      const a = estimate(claim(cost), changes);
      expect(['9369', '5D', '9945', '7O', '9946'].map(line => a.amount(line))).toEqual([net, net, allowed, carry, profit]);
    }
    const refused = run(claim('101.01'), changes);
    expect(refused).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'BUSINESS_LOSS_CARRY' })] });
    expect(JSON.stringify(refused).includes('You can claim less CCA on business property or choose zero.')).toBe(claim === depreciation);
    // Before and after: $1100 and $1000 × (9.9% + 2%) minus $120 instalments.
    const paid = { taxInstalments: '120.00' };
    expect(estimate({}, paid).outcome).toEqual({ kind: 'balanceOwing', amount: 1090 });
    expect(estimate(claim('100.00'), paid).outcome).toEqual({ kind: 'refund', amount: 100 });
  }
});

const ref = (part: string, line: string) => part ? { form: 'T2125', line, part } : { form: 'T2125', line };
const from = (part: string, line: string) => ({ kind: 'line', ref: ref(part, line) });
const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
const taxes = [rate('vehicleGst'), rate('vehiclePst')];
const input = (key: string) => ({ kind: 'input', name: 'businessVehicle.' + key });
const confirmed = input('meetsConditions');
const row = (part: string, line: string, amount: number, label: string, working: string, ...basis: unknown[]) =>
  ({ ref: ref(part, line), value: { kind: 'money', amount }, label, working, basis });

test('Chart C, all printed rows, sources and working through Chart A 12 and 13', () => {
  // 2024 lease. 365 × 1165.50 / 30 = 14180.25. Subtract 7000 leaving 7180.25,
  // less than 7200.07 from 41070 × 7200 / 41069.61. Add one cent before dividing by two.
  const a = estimate({ lease: { ...lease, year: 2024, deductedBefore: '7000.00' }, fuel: '0.01', totalKm: '2' });
  const c = 'Chart C';
  const at = (n: string) => from(c, n);
  const year = input('lease.year');
  expect(a.result.lines.filter(r => r.ref.part === c || ['Chart A 8', 'Chart A 12', 'Chart A 13'].includes(r.ref.line))).toEqual([
    row(c, '20', 720000, 'Total lease charges incurred in your current fiscal period for the vehicle', 'Entered on Form T2125', input('lease.charges')),
    row(c, '21', 700000, 'Total lease payments deducted before your current fiscal period for the vehicle', 'Entered on Form T2125', input('lease.deductedBefore')),
    { ref: ref(c, '22'), value: { kind: 'count', count: 365 }, label: 'Total number of days the vehicle was leased in your current and previous fiscal periods',
      working: 'Cumulative days leased', basis: [input('lease.daysLeased')] },
    row(c, '23', 4100000, "Manufacturer's list price", 'Entered on Form T2125', input('lease.listPrice')),
    row(c, '24', 4106961, 'Line 24', 'Greater of amount 23 and $48,317.19 including GST and PST, times 85%, rounded to cents',
      at('23'), year, rate('leaseList2024'), ...taxes, rate('leasePriceRate')),
    row(c, '25', 1418025, 'Line 25', '$1,165.50 including GST and PST times amount 22 divided by 30, rounded to cents',
      year, rate('leaseMonthly2024'), ...taxes, at('22'), rate('leaseDays')),
    row(c, '26', 718025, 'Line 26', 'Amount 25 minus amount 21', at('25'), at('21')),
    row(c, '27', 720007, 'Line 27', '$41,070.00 including GST and PST times amount 20 divided by amount 24, rounded to cents',
      year, rate('vehicleLimit2024'), ...taxes, at('20'), at('24')),
    row(c, '28', 718025, 'Eligible leasing cost', 'Lesser of amounts 26 and 27', at('26'), at('27')),
    row('', 'Chart A 8', 718025, 'Leasing (use Chart C below)', 'Chart C amount 28', at('28')),
    row('', 'Chart A 12', 718026, 'Total motor vehicle expenses',
      '$0.01 + $0.00 + $0.00 + $0.00 + $7,180.25 + $0.00 + $0.00. Any other line in this total is blank',
      ...[3, 5, 6, 7, 8, 9, 10].map(n => from('', 'Chart A ' + n))),
    row('', 'Chart A 13', 359013, 'Business use part', '1/2 times $7,180.26, rounded once to cents',
      from('', 'Chart A 1'), from('', 'Chart A 2'), from('', 'Chart A 12')),
  ]);
  expect(a.amount('9281')).toBe(359013);
});

const field = (name: string) => input('cca.' + name);
const costLabel = 'Cost of additions in the year (see Areas B and C below)';
const costInputs = ['class', 'passenger', 'costBeforeTax', 'cost'].map(field);
const group = (a: ReturnType<typeof estimate>) => a.result.lines.filter(r => r.ref.form === 'T2125' && (r.ref.part || r.ref.line === '9936'));
const baseLabel = 'Cost of remaining additions from column 10 that are RIIPs or ZEVs acquired after 2024';
const adjustmentLabel = 'UCC adjustment for current-year additions of RIIPs and ZEVs acquired after 2024';

test('entire Class 54 ledger, whole vehicle until 9936', () => {
  // 61000 × 1.11 × (1 + 7/3) × 30% = 67710. Choice 100.01 leaves 67609.99.
  // Half rounds to 50.01 so personal use is 50.00.
  const a = estimate({ cca: { ...electric, claim: '100.01' }, totalKm: '2' });
  const part = 'Area A, Class 54';
  const at = (n: string) => from(part, n);
  expect(group(a)).toEqual([
    row(part, '3', 6771000, costLabel, 'Whole vehicle from Area B, column 5. Lesser of cost and $67,710.00 including GST and PST',
      ...costInputs, rate('vehicleLimit54'), ...taxes, confirmed),
    row(part, '7', 6771000, 'UCC after additions and dispositions', 'Opening balance plus purchases. No dispositions', at('3')),
    row(part, '10', 6771000, 'Cost of remaining additions after immediate expensing', 'Column 3. No immediate expensing', at('3')),
    row(part, '12', 6771000, baseLabel, 'Zero-emission vehicle acquired after 2024', at('10'), confirmed),
    row(part, '13', 6771000, 'Remaining UCC after immediate expensing', 'Column 7. No immediate expensing', at('7')),
    row(part, '17', 15799000, adjustmentLabel, 'Column 12 times 7/3, rounded to cents',
      at('12'), rate('businessCcaFactor54Numerator'), rate('businessCcaFactor54Denominator')),
    row(part, '19', 22570000, 'Base amount for CCA', 'Column 13 plus column 17. No half-year reduction', at('13'), at('17')),
    row(part, '21', 10001, 'CCA for the year',
      'Chosen claim. Limit is column 19 times 30% times 365/365, rounded once to cents, up to column 7 ($67,710.00 maximum)',
      at('19'), rate('businessCcaRateVehicle'), field('days'), rate('businessCcaYearDays'), at('7'), field('claim'), confirmed),
    row(part, '22', 6760999, 'UCC at the end of the year', '$67,710.00 minus $100.01', at('7'), at('21')),
    row('Area B', '9925', 6771000, 'Total equipment additions in the year: Total of column 5', '$67,710.00', at('3')),
    row('Area A', 'ii', 10001, 'Total CCA claim for the year: Total of column 21', '$100.01', at('21')),
    row('', '9936', 5001, 'Capital cost allowance (CCA)',
      'Area A amount ii minus $50.00 of personal use. Business share is 1/2 of vehicle column 21, rounded to cents',
      from('Area A', 'ii'), at('21'), input('businessKm'), input('totalKm'), confirmed),
  ]);
});

test('Class 10.1 and 10, opening balance, ordinary purchase and purchase limit sources', () => {
  // 42180 × 1.5 × .3 = 18981, versus 4000 × .3 = 1200 on an opening balance.
  const part = 'Area A, Class 10.1';
  const at = (n: string) => from(part, n);
  const a = group(estimate({ cca: purchase }, high));
  expect(a).toContainEqual(row(part, '3', 4218000, costLabel,
    'Whole vehicle from Area B, column 5. Lesser of cost and $42,180.00 including GST and PST',
    ...costInputs, rate('vehicleLimit2025'), ...taxes, confirmed));
  expect(a).toContainEqual(row(part, '12', 4218000, baseLabel, 'All additions qualify as RIIPs', at('10'), confirmed));
  expect(a).toContainEqual(row(part, '17', 2109000, adjustmentLabel, 'Column 12 times 50%, rounded to cents', at('12'), rate('businessCcaFactorVehicle')));
  const ten = 'Area A, Class 10';
  expect(group(estimate({ cca: { ...purchase, class: '10', passenger: false } }, high))).toContainEqual(
    row(ten, '3', 5550000, costLabel, 'Whole vehicle from Area B, column 5. No cost limit for this class and type', ...costInputs, confirmed));
  const prior = group(estimate({ cca: opening }));
  expect(prior).toContainEqual(row(ten, '2', 400000, 'Undepreciated capital cost (UCC) at the start of the year',
    'Adjusted closing balance from 2024', field('class'), field('openingUcc')));
  expect(prior).toContainEqual(row(ten, '19', 400000, 'Base amount for CCA', 'Column 13. No additions', from(ten, '13')));
  expect(prior).toContainEqual(row(ten, '21', 120000, 'CCA for the year',
    'Maximum claimed. Limit is column 19 times 30% times 365/365, rounded once to cents, up to column 7 ($1,200.00 maximum)',
    from(ten, '19'), rate('businessCcaRateVehicle'), field('days'), rate('businessCcaYearDays'), from(ten, '7'), field('claim'), confirmed));
});

// Compare whole sentences to T4002 chapter 3 (line 9281 and vehicle table),
// definitions (Passenger vehicle and ZEV), and chapter 4 (columns 2 and 3, special situations).
const basic = `Can you confirm these statements? Answer no if any is false or you are unsure. Check Guide T4002, chapters 3 and 4. You can leave out the lease or depreciation claim and keep separate running costs.
- I entered reasonable costs for just one vehicle used to earn business income. I kept records for this fiscal period.
- I excluded personal trips and commuting from business use, including driving to work for an employer. If my home is the base of my business, trips from home to its clients or work sites count as business trips.
- I counted each trip only once, even if I also used the vehicle for a job. I never deducted the same share of a cost twice.`;
const running = `
- For running costs, I took off refunds, rebates, grants and other assistance. I left out GST/HST I claimed back. I did not subtract an employer's payments for job trips.
- I kept purchases, loan principal, improvements, depreciation, lease payments and costs bundled into them out of running costs.`;
const records = `
- My records show the business kilometres and total kilometres driven in this vehicle for the same period. The total includes personal and job trips in it, but no trips in other vehicles.`;
const job = `
- I left vehicle depreciation and lease costs out of any job claim on Form T777, even if I also drove this vehicle for work.`;
const type = job + '\n- My vehicle is a passenger vehicle in the Guide T4002 table for the year I bought or leased it. Most cars are. For a pickup, van or SUV, I checked its seats and how much I used it to carry goods, equipment or passengers for business.';
const otherType = job + `
- I checked the vehicle definitions in Guide T4002 for the year I bought or leased it. Most cars and station wagons are passenger vehicles.
- A pickup or van with up to three seats including the driver is outside that group if I used it more than 50% to carry goods or equipment to earn income.
- A pickup, van or SUV is also outside that group if I used it 90% or more to carry goods, equipment or passengers to earn income. I checked any special rules that apply, including for pickups at remote or special work sites.`;
const ownership = `
- I still owned the vehicle at the end of my business year. I used it in my business and did not rent it out.
- I entered amounts for the whole vehicle. BrightTax works out the business share by kilometres. If I share ownership, our combined claims stay within the limit for one owner.`;
const owned = basic + records + type + ownership;
const other = basic + records + otherType + ownership;
const full = '\n- My business ran from January 1 to December 31, 2025.';
const short = '\n- My business started or stopped in 2025. I counted every day it ran, including the first and last, regardless of when I bought the vehicle.';
const truck = '\n- My vehicle is outside the passenger vehicle group.';
const bought = `
- I bought the vehicle new or used in 2025 to use in my business, even if I also use it personally. It was ready to use before my business year ended. If I first had it only for personal use, I can leave out this claim.
- I entered the full price before tax and before any trade-in. For the full cost, I added the sales taxes I paid to that price.
- I bought the vehicle in an ordinary sale at arm's length. The seller and I were unrelated for tax purposes and each acted independently. No transfer postponed tax. As far as I know, neither I nor anyone I did not deal with at arm's length owned or acquired it before. I counted a relative, business or partnership only if we did not deal at arm's length.
- I received no government incentive, grant or rebate on the purchase price. GST/HST credits are covered separately.
- It is not a taxi, a daily rental vehicle or a freight truck rated over 11788 kg.`;
const netCost = '\n- I took any GST/HST I claimed back on this purchase off the full cost.';
const noCredit = '\n- I did not claim back GST/HST on this purchase.';
const later = '\n- My business use was below 90%. I did not subtract any GST/HST credit from the purchase cost for 2025.';
const regular = '\n- My vehicle is not fully electric, hydrogen powered or a plug-in hybrid with a battery of at least 7 kWh.';
const zeroEmission = '\n- Class 54: My vehicle is fully electric, hydrogen powered or a plug-in hybrid with a battery of at least 7 kWh. I did not choose to give up Class 54 treatment.';
const both = '\n- I paid both GST and Saskatchewan PST. It does not matter if a trade-in lowered them. If either tax did not apply, I can leave out this claim.';

test('T4002 limits and credits, including either side of 90% and the two types of Class 54', () => {
  const small = { ...purchase, class: '10', cost: '38000.00', costBeforeTax: '38000.00' };
  expect(ask({ cca: small })).toBe(owned + full + bought + netCost + regular + '\n- Class 10: The price before tax was at most $38,000.00.');
  expect(ask({ cca: { ...purchase, passenger: false, days: 214, class: '10' } })).toBe(other + short + truck + bought + netCost + regular);
  expect(ask({ cca: { ...electric, passenger: false } })).toBe(other + full + truck + bought + netCost + zeroEmission);
  expect(ask({ cca: electric })).toBe(owned + full + bought + noCredit + zeroEmission + both);
  expect(ask({ cca: electric, businessKm: '89', totalKm: '100' })).toBe(owned + full + bought + later + zeroEmission + both);
  expect(ask({ cca: small, businessKm: '89', totalKm: '100' })).toBe(owned + full + bought + later + regular +
    '\n- Class 10: The price before tax was at most $38,000.00.');
  expect(ask({ cca: { ...electric, passenger: false }, businessKm: '89', totalKm: '100' })).toBe(
    other + full + truck + bought + netCost + zeroEmission);
  expect(ask({ cca: { ...electric, cost: '67710.00', costBeforeTax: '61000.00' } })).toBe(owned + full + bought + netCost + zeroEmission);
  for (const businessKm of ['89', '90', '91']) {
    const fields = { cca: purchase, businessKm, totalKm: '100' };
    const defer = businessKm === '89';
    expect(ask(fields)).toBe(owned + full + bought + (defer ? later : noCredit) + regular +
      '\n- Class 10.1: The price before tax was more than $38,000.00.' + both);
    const a = estimate(fields, high);
    // The 90% rule affects timing of GST credits only. 18981 × businessKm / 100 dollars.
    expect(a.amount('9936')).toBe(18981 * Number(businessKm));
    expect(a.checklist.find(i => i.code === 'VEHICLE_CCA_BALANCE')?.message).toBe(
      'Keep the whole balance in column 22 for next year. A higher claim up to the maximum may reduce tax or CPP now and leave less for later.'
      + (defer ? ' Subtract any GST/HST credit received on the vehicle purchase in 2025 from the opening balance for 2026.' : ''));
  }
});

test('the opening balance and lease questions skip inapplicable purchase conditions', () => {
  const prior = `
- I kept the class and whole-vehicle balance from Area A, column 19 of my 2024 Form T2125. This balance covers only this vehicle. If that form shows no balance for it, leave out this claim.
- I subtracted any investment tax credit for it claimed or refunded in 2024 or carried back from 2024. I can confirm this if I had none.`;
  expect(ask({ cca: opening })).toBe(owned + full + prior +
    '\n- If I used it less than 90% for business in 2024, I also subtracted any GST/HST credit I received on the purchase in 2024.');
  expect(ask({ cca: { ...opening, passenger: false } })).toBe(other + full + truck + prior);
  const leased = `
- I leased a passenger vehicle for my business. An electric passenger car counts too. I did not lease it out to anyone else.
- I used the year I signed the lease and the manufacturer’s list price. I counted all days leased through the end of this business year, including earlier years.
- I entered this period’s full lease charges, including GST, Saskatchewan PST and any insurance or maintenance in the lease. I kept those items out of running costs.
- I have no repayment coming from the lease and did not claim back GST/HST on it.
- If any deposit was refundable, all my deposits together came to $1,000.00 or less. I can confirm this if I had no refundable deposit.
- If I share the lease, our combined claims stay within the limit for one person.`;
  expect(ask({ lease })).toBe(basic + records + type + leased);
  expect(ask({ lease: { ...lease, year: 2024 }, fuel: '1.00' })).toBe(basic + running + records +
    '\n- I entered the full running costs before dividing them by use. BrightTax works out the business share.' + type + leased +
    '\n- I entered all lease payments I deducted in earlier periods, or zero if I deducted none.');
  for (const fields of [depreciation(z), leasing('100.00')]) {
    expect(estimate(fields).checklist.find(i => i.code === 'BUSINESS_COSTS_OMITTED')?.message).toBe(
      'Check for eligible costs you left out, including equipment depreciation. Claiming them may reduce your tax.');
  }
});

test('over-limit purchases need both taxes, without imposing a dealer tax rule on ordinary private purchases', () => {
  // An over-limit vehicle with no sales taxes cannot meet the confirmation.
  for (const base of [purchase, electric]) {
    const cca = { ...base, cost: base.costBeforeTax };
    expect(run({ cca }, high)).toEqual({ status: 'unsupported', reasons: [{
      code: 'VEHICLE_CCA_TAXES', field: 'businessVehicle.cca.cost', cra: 'Guide T4002, Chapter 4, Classes 10.1 and 54',
      message: 'The full cost includes no sales tax. Add the GST and Saskatchewan PST you paid. If either tax did not apply, leave out vehicle depreciation.',
    }] });
  }
  // At $61,000, Class 54 is still within the limit. A net credit can leave no sales tax.
  expect(estimate({ cca: { ...electric, cost: '61000.00', costBeforeTax: '61000.00' } }, high).columns('54', '3')).toEqual([6100000]);
  // Ordinary Class 10 at 10,000 plus 6% still allows the full 10,600 basis.
  expect(estimate({ cca: { ...purchase, class: '10', cost: '10600.00', costBeforeTax: '10000.00' } }, high).columns('10', '3')).toEqual([1060000]);
});

test('a personal trade-in can reduce both taxes without reducing the price for Class 10.1 or 54', () => {
  // RC4022 and PST-18: $55,000 less $20,000 leaves $35,000 taxable. Add $3,850 to $55,000.
  // T4002 limits column 3 to $38,000 × 1.11. Column 21 = $42,180 × 1.5 × 30%.
  const suv = { ...purchase, costBeforeTax: '55000.00', cost: '58850.00' };
  expect(estimate({ cca: suv }, high).columns('10.1', '3', '21')).toEqual([4218000, 1898100]);
  // At $70,000 less $20,000 the tax is $5,500. Class 54 permits the full $61,000 × 1.11.
  expect(estimate({ cca: { ...electric, cost: '75500.00' } }, high).columns('54', '3', '21')).toEqual([6771000, 6771000]);
});

test('a pickup with a recovered GST credit uses net cost. A personal car can still have running costs.', () => {
  // $70,000 + $4,200 PST + $3,500 GST less $3,500 credit = $74,200.
  // $74,200 × 1.5 × 30% = $33,390 before the 95% split. No passenger limit.
  const cca = { ...purchase, class: '10', passenger: false, costBeforeTax: '70000.00', cost: '74200.00' };
  const fields = { cca, businessKm: '95', totalKm: '100' };
  expect(ask(fields)).toBe(other + full + truck + bought + netCost + regular);
  const a = estimate(fields, high);
  expect(a.columns('10', '3', '21')).toEqual([7420000, 3339000]);
  expect(a.amount('9936')).toBe(3172050);
  // No gain when the personal car has declined in value. Claim half of $100 fuel only.
  const fuel = estimate({ fuel: '100.00', totalKm: '2' });
  expect(fuel.amount('9281')).toBe(5000);
  expect(fuel.result.lines.some(r => r.ref.line === '9936')).toBe(false);
});
