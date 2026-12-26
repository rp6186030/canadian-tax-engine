import { expect, test } from 'vitest';
import { moneyAt } from '../../engine/result';
import { claim, estimate, from, input, interest, parcel, rent, s3, t1, z } from './farm-land-helpers';

const first = (name: string) => input('farmLandSales[0].' + name);
const second = (name: string) => input('farmLandSales[1].' + name);
const line9924 = 'Total proceeds from all land dispositions in the year';
const farm = { agriPrograms: true, method: 'cash', income: { 9950: '4400.00' }, expenses: {},
  inventory: null, homeOffice: null, meetsConditions: true };

test('non-qualifying land and investment land share one pair of Schedule 3 rows', () => {
  // Investment loss 90000 - 100000 - 5000 = -15000, farm gain 100000.
  const a = estimate({ farmLandSales: [{ ...parcel, qualified: 'no', use: 'other' }], capitalGainsDeduction: null,
    homeSales: [{ type: 'investmentLand', yearAcquired: 2001, proceeds: '90000.00', adjustedCostBase: '100000.00',
      outlaysAndExpenses: '5000.00', meetsConditions: true }] });
  const home = (name: string) => input('homeSales[0].' + name);
  const check = a.check('Schedule 3');
  check('13599', 24100000, 'Total proceeds of disposition', '$90,000.00 + $151,000.00',
    home('type'), home('yearAcquired'), home('proceeds'), first('qualified'), first('yearAcquired'), first('meetsConditions'), first('proceeds'));
  check('13800', 8500000, 'Total gain or loss', '$90,000.00 minus $100,000.00 minus $5,000.00 = -$15,000.00. $151,000.00 minus $50,000.00 minus $1,000.00 = $100,000.00',
    s3('13599'), home('adjustedCostBase'), home('outlaysAndExpenses'), first('adjustedCostBase'), first('outlaysAndExpenses'));
  expect(a.amount('12700')).toBe(4250000);
  for (const form of ['T657', 'T936', 'T776', 'T2042', 'T1175'] as const) expect(a.lines(form)).toEqual([]);
  expect(a.lines('Schedule 3')).not.toContain('10999');
  expect(a.codes).toEqual(['FARM_LAND_RECORDS', 'FARM_LAND_NET_INCOME']);
});

test('T1175 rounds only the total of the two prices, while Schedule 3 keeps cents', () => {
  // 61000.25 + 71000.25 = 132000.50. Gains 10000.25 and 20000.25.
  // The machine adds 1200 - 200 = 1000 on 13800 only. S3 taxable 15500.25.
  const farmCca = { days: 365, meetsConditions: true, classes: [{ class: '8', openingUcc: '100.00', additions: z,
    claim: null, hasPropertyAtYearEnd: false, dispositions: [{ proceeds: '1200.00', capitalCost: '200.00', sellingExpenses: z }] }] };
  const fields = { farming: farm, farmCca, farmLandSales: [{ ...parcel, proceeds: '61000.25' },
    { ...parcel, qualified: 'no', proceeds: '71000.25' }] };
  const a = estimate(fields);
  a.check('T1175', 'Area F')('9924', 13200100, line9924, '$61,000.25 + $71,000.25, rounded to the nearest dollar',
    first('use'), first('proceeds'), second('use'), second('proceeds'));
  expect(a.amount('13599', 'Schedule 3')).toBe(7220025);
  expect(a.amount('13800', 'Schedule 3')).toBe(2100025);
  expect(a.amount('12700')).toBe(1550025);
  expect(a.amount('25400')).toBe(500013);
  expect(a.lines('T2042')).toEqual([]);
  expect(estimate({ ...fields, farmLandSales: [{ ...parcel, proceeds: '61000.24' }, fields.farmLandSales[1]] })
    .amount('9924', 'T1175', 'Area F')).toBe(13200000);
});

test('T776 includes the proceeds of rented farm land with and without rental depreciation', () => {
  const rented = { ...parcel, use: 'rental' };
  const fields = { farmLandSales: [rented], ...rent('10000.00') };
  estimate(fields).check('T776', 'Area F')('9924', 15100000, line9924, '$151,000.00', first('proceeds'), first('use'));
  // Building gain 116000 - 100000 - 1000 = 15000, associated land gain 5000.
  // Rent 10000 + recapture 10000 + half of all rental gains 120000 = 80000.
  const building = { yearAcquired: 2020, housingUnit: true, capitalCost: '100000.00', proceeds: '116000.00',
    sellingExpenses: '1000.00', meetsConditions: true, land: { proceeds: '25000.00', adjustedCostBase: '20000.00', sellingExpenses: z } };
  const cca = { landAdditions: z, meetsConditions: true, classes: [{ class: '1', openingUcc: '90000.00', additions: z,
    claim: null, hasPropertyAtYearEnd: false, dispositions: [building] }] };
  const a = estimate({ ...fields, rentalIncome: { ...fields.rentalIncome, cca },
    minimumTaxCarryover: { available: '100.00', from2018: z, claimed: z, meetsConditions: true } });
  a.check('T776', 'Area F')('9924', 17600000, line9924, '$25,000.00 + $151,000.00',
    input('rentalIncome.cca.classes[0].dispositions[0].land.proceeds'), first('proceeds'), first('use'));
  expect(a.amount('6', 'T691', 'Part 1')).toBe(8000000);
  expect(a.amount('12700')).toBe(6000000);
  expect(a.amount('25400')).toBe(5000000);
  expect(a.codes).not.toContain('FARM_LAND_RENTAL');
});

test('T2209 note 3 subtracts the deduction and T2036 gets the remaining foreign tax', () => {
  // 2000 / (100000 - 50000) x (50000 x 14.5% - 2338.71) = 196.45. $3.55 remains.
  const a = estimate({ ...interest('48000.00'), foreignIncomeConditions: true, foreignTaxConditions: true,
    foreignIncome: [{ country: 'USA', interest: '2000.00', dividends: z, taxPaid: '200.00' }] });
  a.check('T2209')('2', 19645, 'Line 2', '$2,000.00 divided by ($100,000.00 minus $50,000.00) times $4,911.29',
    from('T2209')('43300'), t1('23600'), t1('25400'), t1('42900'));
  expect(a.amount('40500')).toBe(19645);
  expect(a.amount('5', 'T2036')).toBe(355);
});

test('Schedule 11 uses taxable income, benefit estimates keep the taxable gain in family net income', () => {
  // S11 line 11 is zero with the deduction, 50000 without. Either way 23600 = 50000.
  const tuition = { canadianFees: z, foreignFees: z, unusedFederal: '1000.00', unusedSaskatchewan: z,
    trainingCreditLimit: z, trainingCreditClaimed: z, transferredOut: z, monthsPartTime: 0, monthsFullTime: 0,
    disabilityOrImpairment: false, livedInSaskatchewanAtEndOf2024: true };
  const benefits = { stable: true, ccb: 'no', cgeb: 'yes', children: [] };
  const a = estimate({ tuition, benefits });
  const b = estimate({ tuition, benefits, capitalGainsDeduction: { ...claim, claimed: z } });
  expect(a.amount('11', 'Schedule 11')).toBe(0);
  expect(a.amount('20', 'Schedule 11')).toBe(100000);
  expect(b.amount('11', 'Schedule 11')).toBe(5000000);
  expect(b.amount('20', 'Schedule 11')).toBe(0);
  expect(a.benefits).toEqual(b.benefits);
  if (a.benefits?.status !== 'estimate') throw new Error('Expected benefit estimate');
  expect(moneyAt(a.benefits.result, { form: 'CGEB', part: '2026-07', line: '5' })).toBe(5000000);
});
