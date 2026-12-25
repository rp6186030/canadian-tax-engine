// Invented entries, worked from the forms in docs/business-vehicle-2025.md.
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

const files = { federal: rates, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
type Fields = Record<string, unknown>;
const z = '0.00';
const max = '90071992547409.91';
const expenses = { advertising: z, meals: z, badDebts: z, insurance: z, interestAndBankCharges: z, taxesLicencesMemberships: z,
  office: z, supplies: z, professionalFees: z, management: z, rent: z, repairs: z, salaries: z, propertyTaxes: z,
  travel: z, utilities: z, fuel: z, delivery: z, other: z };
const business = { kind: 'business', sales: '4600.00', otherIncome: z, expenses, goodsSold: null, homeOffice: null, meetsConditions: true };
const car = { businessKm: '1', totalKm: '1', fuel: z, insurance: z, licence: z, maintenance: z, electricity: z,
  other: z, interest: null, parking: z, supplementaryInsurance: z, meetsConditions: true };
const loan = { amount: '400.00', days: 30, vehicle: 'passengerAfter2023' };
const entries = (businessVehicle: unknown, changes: Fields = {}) => ({ ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6,
  maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true, questions, selfEmployment: business, businessVehicle, ...changes });
const run = (vehicle: unknown, changes?: Fields) => calculateReturn(entries(vehicle, changes), files);
function estimate(fields: Fields, changes?: Fields) {
  const a = run({ ...car, ...fields }, changes);
  if (a.status !== 'estimate') throw new Error(JSON.stringify(a));
  const amount = (line: string, form: FormId = 'T2125', part?: string) => moneyAt(a.result, part ? { form, line, part } : { form, line });
  return { ...a, amount, t1: (line: string) => amount(line, 'T1') };
}
const ref = (line: string) => ({ form: 'T2125', line });
const input = (key: string) => ({ kind: 'input', name: 'businessVehicle.' + key });
const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
const source = (line: string) => ({ kind: 'line', ref: ref(line) });
const row = (line: string, amount: number, label: string, working: string, ...basis: unknown[]) => ({
  ref: ref(line), value: { kind: 'money', amount }, label, working, basis,
});
const cost = (line: string, amount: number, label: string, key: string) =>
  row(line, amount, label, 'Entered on Form T2125', input(key));
const sum = (terms: string) => terms + '. Any other line in this total is blank';
const chart = (a: ReturnType<typeof estimate>) => a.result.lines.filter(r =>
  r.ref.form === 'T2125' && (r.ref.line.startsWith('Chart') || r.ref.line === '9281'));

test('T2125 p. 7 and Part 4, complete labels, workings and sources in printed order', () => {
  // 30 days caps 400 at 350. 810.01 / 3 rounds to 270.00, then add 7.25 and 13 in full.
  const a = estimate({ totalKm: '3', fuel: '100.01', interest: loan, insurance: '200.00', licence: '61.00',
    maintenance: '39.00', electricity: '50.00', other: '10.00', parking: '7.25', supplementaryInsurance: '13.00' },
  { selfEmployment: { ...business, expenses: { ...expenses, delivery: '1.00', other: '2.00' } } });
  expect(chart(a)).toEqual([
    { ref: ref('Chart A 1'), value: { kind: 'count', count: 1 }, label: 'Kilometres you drove in the fiscal period that was part of earning business income',
      working: 'Business kilometres', basis: [input('businessKm')] },
    { ref: ref('Chart A 2'), value: { kind: 'count', count: 3 }, label: 'Total kilometres you drove in the fiscal period',
      working: 'Total kilometres', basis: [input('totalKm')] },
    cost('Chart A 3', 10001, 'Fuel and oil', 'fuel'),
    cost('Chart B 17', 40000, 'Total interest payable (accrual method) or paid (cash method) in the fiscal period', 'interest.amount'),
    row('Chart B 18', 35000, 'Line 18', '($350.00 ÷ 30) × 30 days, rounded once to cents',
      input('interest.vehicle'), rate('businessVehicleInterestAfter2023'), rate('businessVehicleInterestDays'), input('interest.days')),
    row('Chart B 19', 35000, 'Available interest expense', 'Lesser of $400.00 and $350.00', source('Chart B 17'), source('Chart B 18')),
    row('Chart A 4', 35000, 'Interest (use Chart B below)', 'Chart B amount 19', source('Chart B 19')),
    cost('Chart A 5', 20000, 'Insurance', 'insurance'),
    cost('Chart A 6', 6100, 'Licence and registration', 'licence'),
    cost('Chart A 7', 3900, 'Maintenance and repairs', 'maintenance'),
    cost('Chart A 9', 5000, 'Electricity for zero-emission vehicles', 'electricity'),
    cost('Chart A 10', 1000, 'Other expenses (specify):', 'other'),
    row('Chart A 12', 81001, 'Total motor vehicle expenses', sum('$100.01 + $350.00 + $200.00 + $61.00 + $39.00 + $50.00 + $10.00'),
      ...[3, 4, 5, 6, 7, 9, 10].map(n => source('Chart A ' + n))),
    row('Chart A 13', 27000, 'Business use part', '1/3 times $810.01, rounded once to cents',
      source('Chart A 1'), source('Chart A 2'), source('Chart A 12')),
    cost('Chart A 14', 725, 'Business parking fees', 'parking'),
    cost('Chart A 15', 1300, 'Supplementary business insurance', 'supplementaryInsurance'),
    row('Chart A 16', 29025, 'Allowable motor vehicle expenses', sum('$270.00 + $7.25 + $13.00'),
      source('Chart A 13'), source('Chart A 14'), source('Chart A 15')),
    row('9281', 29025, 'Motor vehicle expenses (not including CCA) (amount 16 of Chart A)', 'Chart A amount 16',
      source('Chart A 16'), input('meetsConditions')),
  ]);
  expect(a.result.lines.find(r => r.ref.line === '9368')).toEqual(row('9368', 29325, 'Total expenses',
    sum('$1.00 + $290.25 + $2.00'), source('9275'), source('9281'), source('9270')));
  expect(a.amount('9369')).toBe(430675);
});

test.each([
  ['passengerAfter2023', 1, 1167], ['passengerAfter2023', 30, 35000], ['passengerAfter2023', 365, 425833],
  ['passenger2001To2023', 1, 1000], ['passenger2001To2023', 30, 30000], ['passenger2001To2023', 365, 365000],
] as const)('Chart B, %s over %i days at the limit and one cent either side', (vehicle, days, limit) => {
  // 35000 × days / 30 cents = 1166 2/3, 35000 or 425833 1/3. Earlier purchases get exactly 1000 cents a day.
  for (const delta of [-1, 0, 1]) {
    const paid = limit + delta;
    const amount = String(paid).replace(/(..)$/, '.$1');
    const a = estimate({ interest: { vehicle, amount, days } });
    expect(a.amount('Chart B 17')).toBe(paid);
    expect(a.amount('Chart B 18')).toBe(limit);
    for (const line of ['Chart B 19', 'Chart A 4', 'Chart A 12', 'Chart A 13', 'Chart A 16', '9281']) {
      expect(a.amount(line)).toBe(delta < 0 ? paid : limit);
    }
  }
});

test('finish Chart B before applying the business fraction on Chart A', () => {
  // 350 / 30 for one day gives 11.67. Half is 5.835, which rounds up to 5.84.
  const a = estimate({ interest: { ...loan, days: 1, amount: '12.00' }, totalKm: '2' });
  expect(chart(a)).toContainEqual(row('Chart B 18', 1167, 'Line 18', '($350.00 ÷ 30) × 1 day, rounded once to cents',
    input('interest.vehicle'), rate('businessVehicleInterestAfter2023'), rate('businessVehicleInterestDays'), input('interest.days')));
  expect(a.amount('9281')).toBe(584);
});

test('the earlier passenger limit has its own source and non-passenger interest skips Chart B entirely', () => {
  const earlier = estimate({ interest: { ...loan, vehicle: 'passenger2001To2023' } });
  expect(chart(earlier)).toContainEqual(row('Chart B 18', 30000, 'Line 18', '($300.00 ÷ 30) × 30 days, rounded once to cents',
    input('interest.vehicle'), rate('businessVehicleInterest2001To2023'), rate('businessVehicleInterestDays'), input('interest.days')));
  const truck = estimate({ interest: { ...loan, vehicle: 'notPassenger', days: 1 } });
  expect(chart(truck).some(r => r.ref.line.startsWith('Chart B'))).toBe(false);
  expect(chart(truck)).toContainEqual(row('Chart A 4', 40000, 'Interest (use Chart B below)',
    'Chart B does not limit interest on this motor vehicle', input('interest.amount'), input('interest.vehicle')));
  expect(truck.amount('9281')).toBe(40000);
});

test.each([
  ['0', '1', '1.00', 0], ['1', '1', '1.00', 100], ['1', '2', '0.01', 1], ['1', '3', '0.01', 0], ['2', '3', '0.01', 1],
  ['1', '3', '100.00', 3333], ['2', '3', '100.00', 6667],
  ['4503599627370495', '9007199254740991', '0.01', 0], ['4503599627370496', '9007199254740991', '0.01', 1],
] as const)('Chart A 13, %s/%s of %s rounded once', (businessKm, totalKm, fuel, share) => {
  // Half a cent rounds up. At the safe integer limit the last two fractions straddle one half.
  const a = estimate({ businessKm, totalKm, fuel, parking: '1.00', supplementaryInsurance: '2.00' });
  expect([a.amount('Chart A 13'), a.amount('9281')]).toEqual([share, share + 300]);
});

test.each(['parking', 'supplementaryInsurance'])('%s alone needs no division or interest', key => {
  const a = estimate({ businessKm: '0', totalKm: '0', [key]: '1.00' });
  expect(chart(a).filter(r => r.ref.line.startsWith('Chart B') || r.ref.line === 'Chart A 4')).toEqual([]);
  expect(chart(a)).toContainEqual(row('Chart A 12', 0, 'Total motor vehicle expenses', sum('$0.00 + $0.00 + $0.00 + $0.00 + $0.00 + $0.00'),
    ...[3, 5, 6, 7, 9, 10].map(n => source('Chart A ' + n))));
  expect(chart(a)).toContainEqual(row('Chart A 13', 0, 'Business use part', 'No shared costs to divide',
    source('Chart A 1'), source('Chart A 2'), source('Chart A 12')));
  expect(a.amount('9281')).toBe(100);
});

test('a blank claim and all-zero costs are the same, even with false answers and no business', () => {
  for (const selfEmployment of [business, null, { ...business, sales: z, meetsConditions: false }]) {
    const changes = { selfEmployment };
    const empty = { ...car, meetsConditions: false };
    expect(run(empty, changes)).toEqual(run(null, changes));
    expect(run({ ...empty, interest: { ...loan, days: 0, amount: z } }, changes)).toEqual(run(null, changes));
  }
  expect(run({ ...car, interest: { ...loan, amount: z }, fuel: '1.00' })).toEqual(run({ ...car, fuel: '1.00' }));
  expect(run(undefined)).toMatchObject({ status: 'invalid', problems: [{ field: 'businessVehicle' }] });
  expect(run({ ...car, fuel: '1.00' }, { selfEmployment: null })).toEqual({ status: 'invalid', problems: [{
    field: 'businessVehicle', message: 'Enter your business details before claiming vehicle costs.',
  }] });
});

function invalid(raw: unknown, key: string) {
  const a = run(raw);
  expect(a).toMatchObject({ status: 'invalid', problems: [{ field: 'businessVehicle' + key }] });
  expect(a).not.toHaveProperty('outcome');
  expect(JSON.stringify(a)).not.toContain('private-value');
}
test('required entries and malformed groups never echo a value or an extra key', () => {
  for (const raw of ['private-value', [], { ...car, 'private-value': 'private-value' }]) invalid(raw, '');
  for (const key of Object.keys(car)) invalid({ ...car, [key]: undefined }, '.' + key);
  for (const key of Object.keys(loan)) invalid({ ...car, interest: { ...loan, [key]: undefined } }, '.interest.' + key);
  for (const interest of ['private-value', [], { ...loan, 'private-value': 'private-value' }]) invalid({ ...car, interest }, '.interest');
  invalid({ ...car, meetsConditions: 'private-value' }, '.meetsConditions');
  invalid({ ...car, interest: { ...loan, vehicle: 'private-value' } }, '.interest.vehicle');
  for (const amount of [null, 'private-value', '1.203', 20, '-0.01', '90071992547409.92']) {
    for (const key of ['fuel', 'insurance', 'licence', 'maintenance', 'electricity', 'other', 'parking', 'supplementaryInsurance']) {
      invalid({ ...car, [key]: amount }, '.' + key);
    }
    invalid({ ...car, interest: { ...loan, amount } }, '.interest.amount');
  }
});
test('whole distances, days with interest and a positive divisor for each shared cost', () => {
  for (const key of ['businessKm', 'totalKm']) {
    for (const value of ['private-value', 1, '1.5', '-1', '', '9007199254740992']) invalid({ ...car, [key]: value }, '.' + key);
  }
  invalid({ ...car, businessKm: '2', fuel: '1.00' }, '.businessKm');
  for (const key of ['fuel', 'insurance', 'licence', 'maintenance', 'electricity', 'other', 'interest']) {
    invalid({ ...car, totalKm: '0', businessKm: '0', [key]: key === 'interest' ? loan : '1.00' }, '.totalKm');
  }
  for (const days of [null, 'private-value', '30', 0, -1, 365.5, 366, 1.5]) invalid({ ...car, interest: { ...loan, days } }, '.interest.days');
  expect(run({ ...car, interest: { ...loan, days: 366 } }, { taxYear: 2024 })).toMatchObject({ status: 'unsupported', reasons: [{ field: 'taxYear' }] });
});

test('unconfirmed conditions or an excluded claim stop the estimate', () => {
  expect(run({ ...car, fuel: '1.00', meetsConditions: false })).toEqual({ status: 'unsupported', reasons: [{
    code: 'BUSINESS_VEHICLE_CONDITIONS', field: 'businessVehicle.meetsConditions', cra: 'Form T2125, lines 9281 and 9936 and Guide T4002',
    message: 'Check the costs and records for one vehicle with the CRA. You can leave out depreciation or lease costs and still claim separate running costs.',
  }] });
  for (const claim of [null, { ...car, fuel: '1.00' }]) {
    const refused = run(claim, { questions: { ...questions, selfEmployment: true } });
    expect(refused).toMatchObject({ status: 'unsupported', reasons: [{ field: 'questions.selfEmployment', code: 'SELF_EMPLOYMENT' }] });
    expect(refused).not.toHaveProperty('outcome');
  }
});

test('the omission note changes only with an active claim', () => {
  const notes = (fields: Fields) => estimate(fields).checklist.filter(i => i.code === 'BUSINESS_COSTS_OMITTED').map(i => i.message);
  expect(notes({ meetsConditions: false })).toEqual([
    'This estimate leaves out capital cost allowance (CCA) and motor vehicle expenses. You may choose to claim no CCA. Check whether claiming eligible costs would reduce your tax.',
  ]);
  expect(notes({ parking: '1.00' })).toEqual([
    'This estimate leaves out capital cost allowance (CCA). If you leased the vehicle, it also leaves out lease costs. Check whether claiming eligible costs would reduce your tax.',
  ]);
});

test('Chart A 12 and 16, Part 4 and combined income check their own limits', () => {
  // The chart totals overflow by one cent. Even a 0% business share cannot hide an unprintable row 12.
  invalid({ ...car, businessKm: '0', fuel: max, insurance: '0.01' }, '');
  invalid({ ...car, interest: { ...loan, vehicle: 'notPassenger', amount: max }, fuel: '0.01' }, '');
  invalid({ ...car, fuel: max, parking: '0.01' }, '');
  invalid({ ...car, parking: max, supplementaryInsurance: '0.01' }, '');
  expect(run({ ...car, parking: max }, { selfEmployment: { ...business, expenses: { ...expenses, other: '0.01' } } }))
    .toMatchObject({ status: 'invalid', problems: [{ field: 'selfEmployment.expenses' }] });
  // Interest enters 12 after the passenger cap. The maximum safe total can still be divided.
  const capped = estimate({ businessKm: '0', fuel: '90071992547059.91', interest: { ...loan, amount: max } });
  expect(capped.amount('Chart A 12')).toBe(Number.MAX_SAFE_INTEGER);
  // Line 21 is at the safe limit, row 27 adds zero after 9281, or one cent too much.
  const changes = { selfEmployment: { ...business, sales: '1.00' }, otherInterest: { noSlip: max, creditedNotReceived: z, onTaxRefund: z } };
  expect(estimate({ fuel: '1.00' }, changes).t1('15000')).toBe(Number.MAX_SAFE_INTEGER);
  expect(run({ ...car, fuel: '0.99' }, changes)).toMatchObject({ status: 'invalid', problems: [{ field: 'selfEmployment' }] });
});

test('T4002 chapter 3 and Charts A and B, only relevant statements and both purchase periods', () => {
  const ask = (fields: Fields) => {
    const answer = checkInput(entries({ ...car, ...fields }));
    if (answer.status !== 'supported' || !answer.input.businessVehicle) throw new Error('Expected a vehicle claim');
    return businessVehicleConditionsQuestion(answer.input.businessVehicle);
  };
  const basic = `Can you confirm these statements? Answer no if any is false or you are unsure. Check Guide T4002, line 9281.
- I entered reasonable costs for just one vehicle used to earn business income. I kept records for this fiscal period.
- I excluded personal trips and commuting from business use, including driving to work for an employer. If my home is the base of my business, trips from home to its clients or work sites count as business trips.
- I counted each trip only once, even if I also used the vehicle for a job. I never deducted the same share of a cost twice.
- I removed any refunds, rebates, grants or other assistance for these costs. I did not subtract an employer's payments for job trips. If I claimed input tax credits on any of these costs, I entered those costs before GST/HST.
- I left out the purchase price, loan principal, improvements and capital cost allowance. I excluded any lease payments and costs bundled into them.`;
  const shared = `
- My records show the business kilometres and total kilometres driven in this vehicle for the same period. The total includes personal and job trips in it, but no trips in other vehicles.
- I entered the full running costs before dividing them by use. BrightTax works out the business share.`;
  const interest = `
- I included only interest on money borrowed to buy this vehicle.
- I used the vehicle table and definitions in Guide T4002 to choose the type. A pickup, van or SUV can be either type. It depends on its seats, what it carried and how much I used it for business in the year I bought it.
- A vehicle bought to use more than 50% as a taxi is not a passenger vehicle. A zero-emission passenger vehicle counts as a passenger vehicle.
- I used interest payable for the fiscal period with the accrual method or interest paid with the cash method.`;
  const passenger = `
- I counted the days in the period for which that interest was payable or paid under my method.
- If I share ownership, all owners together stay within the interest limit for one owner.`;
  const parking = '\n- I entered only business parking fees in full. I left out parking fines.';
  const insurance = '\n- I entered the extra premium for business use in full and kept it out of regular insurance.';
  const electricity = '\n- The electricity was for a zero-emission vehicle.';
  const other = '\n- Other costs are eligible running expenses with no separate line on Chart A.';
  expect(ask({ parking: '1.00' })).toBe(basic + parking);
  expect(ask({ supplementaryInsurance: '1.00' })).toBe(basic + insurance);
  for (const key of ['fuel', 'licence', 'maintenance', 'insurance']) expect(ask({ [key]: '1.00' })).toBe(basic + shared);
  expect(ask({ electricity: '1.00' })).toBe(basic + shared + electricity);
  expect(ask({ other: '1.00' })).toBe(basic + shared + other);
  expect(ask({ interest: { ...loan, vehicle: 'notPassenger' } })).toBe(
    basic + shared + interest + '\n- The vehicle is a motor vehicle other than a passenger vehicle.');
  expect(ask({ interest: { ...loan, vehicle: 'passenger2001To2023' } })).toBe(
    basic + shared + interest + '\n- I bought this passenger vehicle from 2001 through 2023.' + passenger);
  expect(ask({ interest: loan, electricity: '1.00', other: '1.00', parking: '1.00', supplementaryInsurance: '1.00' })).toBe(
    basic + shared + electricity + other + interest + '\n- I bought this passenger vehicle after 2023.' + passenger + parking + insurance);
});

test.each([
  ['business', '13499', '13500'], ['professional', '13699', '13700'], ['commission', '13899', '13900'],
])('%s profit changes CPP and turns a balance into a refund', (kind, gross, net) => {
  // S8 Part 4, both below the income tax thresholds. 1100 × (9.9% + 2%) = 130.90 before,
  // 1000 × (9.9% + 2%) = 119 after. T1 row 167 subtracts 120 in instalments.
  const changes = { selfEmployment: { ...business, kind }, taxInstalments: '120.00' };
  expect(run(null, changes)).toMatchObject({ status: 'estimate', outcome: { kind: 'balanceOwing', amount: 1090 } });
  const a = estimate({ totalKm: '2', fuel: '200.00' }, changes);
  expect([a.t1(gross), a.t1(net), a.t1('27'), a.t1('15000')]).toEqual([460000, 450000, 450000, 450000]);
  expect([a.t1('42100'), a.t1('31000'), a.t1('22200'), a.t1('48400')]).toEqual([11900, 4950, 6950, 100]);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 100 });
});

test.each([
  ['1100.01', 349999, 0, 0], ['1100.00', 350000, 0, 0], ['1099.99', 350001, 1, 0],
  ['1099.95', 350005, 5, 0], ['1099.94', 350006, 6, 1],
] as const)('S8 Part 4 line 9 after %s vehicle costs', (fuel, earnings, excess, due) => {
  // 4600 less 9281, then 3500 exemption. 5 cents × 9.9% rounds down, 6 cents rounds up. 2% still zero.
  const a = estimate({ fuel });
  expect([a.amount('1', 'S8', 'Part 4'), a.amount('9', 'S8', 'Part 4'), a.t1('42100')]).toEqual([earnings, excess, due]);
  expect(a.outcome).toEqual(due ? { kind: 'balanceOwing', amount: due } : { kind: 'zero' });
});

const homeOffice = { heat: '50.00', electricity: z, insurance: z, maintenance: z, mortgageInterest: z,
  propertyTaxes: z, other: z, personalPart: z, carriedForward: z };
test.each([['49.99', 5001, 5000, 0, 1], ['50.00', 5000, 5000, 0, 0], ['50.01', 4999, 4999, 1, 0]] as const)(
  'Part 7 limits home costs after %s for parking', (parking, net, allowed, carry, profit) => {
    // 5D is 100 minus parking. 7P is the lesser of 50 and 5D. Carry only the unused part.
    const a = estimate({ parking }, { selfEmployment: { ...business, sales: '100.00', homeOffice } });
    expect(['5D', '7N', '7P', '9945', '7O', '9946'].map(line => a.amount(line))).toEqual([net, net, allowed, allowed, carry, profit]);
    expect(a.checklist.some(i => i.code === 'BUSINESS_HOME_CARRYFORWARD')).toBe(carry > 0);
  });

test('a vehicle can be the only expense or turn a profit into a loss, with T1A Part 2 checked', () => {
  const otherInterest = { noSlip: '1.00', creditedNotReceived: z, onTaxRefund: z };
  const a = estimate({ fuel: '1.00' }, { selfEmployment: { ...business, sales: z }, otherInterest });
  expect([a.t1('13500'), a.t1('15000')]).toEqual([-100, 0]);
  // 10 - 11 = -1. 7N is zero and all 50 carries forward. D - E covers C exactly.
  const changes = { selfEmployment: { ...business, sales: '10.00', homeOffice }, otherInterest };
  const loss = estimate({ fuel: '11.00' }, changes);
  expect(['5D', '7N', '7O', '9946'].map(line => loss.amount(line))).toEqual([-100, 0, 5000, -100]);
  expect(loss.t1('15000')).toBe(0);
  // Another cent of cost or deduction makes G positive.
  for (const refused of [run({ ...car, fuel: '11.01' }, changes),
    run({ ...car, fuel: '11.00' }, { ...changes, otherDues: { amount: '0.01', meetsConditions: true } })]) {
    expect(refused).toMatchObject({ status: 'unsupported', reasons: [{ code: 'BUSINESS_LOSS_CARRY' }] });
    expect(refused).not.toHaveProperty('outcome');
  }
});

function minimum(a: ReturnType<typeof estimate>, employed = false) {
  const draft = createDraft(2025);
  draft.lines.push(...a.result.lines);
  return checkMinimumTax(draft, rates, employed);
}

test('one vehicle for both a job and a business, T777, S8 Part 5 and T691', () => {
  // Of 1000, 4/10 belongs on T2125 and 3/10 on T777. The job used the CPP exemption.
  // S8 rows 43–44 use 4200 × 9.9% and 2%. Line 22200 is half the base plus 84.
  const t4Slips = [{ box10: 'SK', box14: '4500.00', box16: '59.50', box16A: null, box18: null, box20: null, box22: null,
    box24: z, box26: '4500.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false }];
  const vehicle = { totalKm: '10000', fuel: '1000.00', licence: z, maintenance: z, insurance: z, other: z };
  const employmentExpenses = { legalFees: z, lodging: z, parking: z, officeSupplies: z, otherExpenses: z, homeOffice: null, meetsConditions: true,
    vehicle: { ...vehicle, workKm: '3000', reimbursements: z } };
  const a = estimate({ ...vehicle, businessKm: '4000' }, { t4Slips, employmentExpenses });
  expect([a.amount('9281'), a.amount('30', 'T777'), a.t1('22900'), a.amount('1', 'S8', 'Part 5')]).toEqual([40000, 30000, 30000, 420000]);
  expect([a.t1('42100'), a.t1('22200'), a.t1('22215'), a.t1('31000'), a.t1('30800')]).toEqual([49980, 29190, 1000, 20790, 4950]);
  // 8700 - 300 - 291.90 - 10. T691 adds back half of the three deductions, none of the $400.
  expect(minimum(a, true).part1).toMatchObject({ 1: 809810, 57: 29190, 58: 1000, 68: 0, 69: 30000, 80: 30095 });
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 49980 });
});

test.each([
  ['100.05', -5, 117293], ['100.01', -1, 117294], ['100.00', 0, 117294], ['99.99', 1, 117295],
] as const)('T691 with %s of vehicle interest, changing only Chart B 17', (amount, taxable, gross) => {
  // 4600 - vehicle interest + 362707.36 - 367137.86 - 69.50 = signed row 1.
  // Row 80 = (367137.86 + 69.50)/2 = 183603.68. Vehicle interest stays out of row 68.
  // Row 97 = (row 1 + 183603.68 - 177882) × 20.5%. Row 98 = round(16178.50 × 14.5%)/2.
  // Part 3 line 15 is zero. A cent above 1172.94 therefore leaves a cent on Part 5 line 11.
  const changes = { otherInterest: { noSlip: '362707.36', creditedNotReceived: z, onTaxRefund: z },
    investmentExpenses: { carryingCharges: z, interestExpenses: '367137.86', otherExpenses: z, meetsConditions: true } };
  const interest = { ...loan, amount };
  if (gross > 117294) {
    const answer = run({ ...car, interest }, changes);
    expect(answer).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED' }] });
    expect(answer).not.toHaveProperty('outcome');
    expect(answer).not.toHaveProperty('result');
    return;
  }
  const a = estimate({ interest }, changes);
  const check = minimum(a);
  expect(check.part1).toMatchObject({ 1: taxable, 57: 6950, 58: 0, 68: 36713786, 80: 18360368, 97: gross, 98: 117294, 103: 0 });
  expect(check.part5[11]).toBe(0);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
});

test('T1 Step 6 includes changes to both income taxes and CPP', () => {
  // S8: 26500 × 9.9% = 2623.50 and × 2% = 530. Deduct 1311.75 + 530, leaving 28158.25.
  // T1: 14.5% on 28158.25 less 14.5% on 16129 + 1311.75, each rounded separately.
  // SK428: 10.5% on 28158.25 less 10.5% on 19491 + 1311.75. Add both taxes and 3153.50 CPP.
  const a = estimate({ totalKm: '2', fuel: '2000.00' }, { selfEmployment: { ...business, sales: '31000.00' } });
  expect(a.amount('58280', 'SK428')).toBe(131175);
  expect([a.t1('26000'), a.t1('42000'), a.t1('42800'), a.t1('42100')]).toEqual([2815825, 155404, 77233, 315350]);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 547987 });
});
