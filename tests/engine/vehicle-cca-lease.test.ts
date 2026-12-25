// Invented figures, worked from T2125 E (25) pp. 3, 5–9 and T4002 chapters 3–4.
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
      expect(a).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })] });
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
  expect(question.split('\n')).toContain('- I kept the class and whole-vehicle balance from Area A, column 19 of my 2024 Form T2125. This balance covers only this vehicle.');
  expect(question).not.toContain('I bought the vehicle new or used');
});
