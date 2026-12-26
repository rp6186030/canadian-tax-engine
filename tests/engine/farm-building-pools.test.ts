// Ordinary classes from T4002 ch.4 and RC4060 pp.107–108. No special elections.
import { expect, test } from 'vitest';
import { building, entries, farm, land, row } from './farm-building-helpers';
import { estimate, from, input, rate, rent, run, s3, z } from './farm-land-helpers';

const field = 'farmCca.classes[0].';
const sold = (key: string) => input(field + 'dispositions[0].' + key);
const retained = { hasPropertyAtYearEnd: true };
const atCost = { ...land, proceeds: '20000.00' };

test.each([['1', '4%', 146600], ['3', '5%', 183250], ['6', '10%', 366500]] as const)('Class %s, additions and a one-day year', (number, percent, limit) => {
  // $36500 opening + $200 additions - $100 proceeds = $36600. Note 8 adds
  // half of net additions, for $36650 × rate / 365. Round once to cents.
  const pool = row({ yearAcquired: number === '3' ? 1980 : 2002, proceeds: '100.00', capitalCost: '100.00', sellingExpenses: z },
    { ...retained, class: number, openingUcc: '36500.00', additions: '200.00' });
  const values = entries([pool], [atCost]);
  const a = estimate({ ...values, farmCca: { ...values.farmCca, days: 1 } });
  const name = 'Area A, Class ' + number;
  const col = from('T2042', name);
  const amount = { '1': 402, '3': 502, '6': 1004 }[number];
  expect(['7', '14', '16', '17', '18', '19', '22'].map(l => a.amount(l, 'T2042', name)))
    .toEqual([3660000, 10000, 10000, 5000, 0, 3665000, 3660000 - amount]);
  a.check('T2042', name)('21', amount, 'CCA for the year',
    'Maximum claimed. Limit is column 19 times ' + percent + ' times 1/365, rounded once to cents, up to column 7 ($' + (amount / 100).toFixed(2) + ' maximum)',
    col('19'), rate('rentalCcaRate' + number), input('farmCca.days'), rate('businessCcaYearDays'), col('7'),
    input(field + 'claim'), input('farmCca.meetsConditions'), input(field + 'hasPropertyAtYearEnd'));
  // $36650 times 4%, 5% or 10% for a full year.
  const choose = (claim: number) => entries([{ ...pool, claim: (claim / 100).toFixed(2) }], [atCost]);
  expect(estimate(choose(limit)).amount('9936', 'T2042')).toBe(limit);
  expect(estimate(choose(limit - 1)).amount('9936', 'T2042')).toBe(limit - 1);
  expect(run(choose(limit + 1))).toMatchObject({ status: 'invalid', problems: [{ field: field + 'claim' }] });
});

test('continuing class uses its pre-sale UCC fraction with a half-cent tie', () => {
  // $180000.01 × 100000/200000 = $90000.005, rounded once to $90000.01.
  // With ample land gain, $10000.01 shifts. 5% of $90000 remains deductible.
  const pool = row({ yearAcquired: 1980, sellingExpenses: z }, { class: '3', ...retained, openingUcc: '180000.01', classCapitalCost: '200000.00' });
  const a = estimate(entries([pool], [{ ...land, proceeds: '40000.00' }]));
  const calc = 'Calculation A, Class 3';
  a.check('T2042', calc)('9', 9000001, 'Cost amount of the building just before you disposed of it',
    'Opening UCC plus additions, times building cost divided by class cost, rounded to cents',
    input(field + 'openingUcc'), input(field + 'additions'), input(field + 'hasPropertyAtYearEnd'),
    sold('capitalCost'), input(field + 'classCapitalCost'));
  expect(a.amount('9928', 'T2042', 'Area E')).toBe(9000001);
  expect(a.amount('9924', 'T2042', 'Area F')).toBe(2999999);
  expect(a.amount('9936', 'T2042')).toBe(450000);
  expect(a.amount('11000', 'Schedule 3')).toBe(999999);
  expect(a.amount('25400')).toBe(500000);
});

test('a separate machine sale and two classes of buildings each appear exactly once', () => {
  // Building 1 gain $1000, building 3 below cost gives zero. Cap $101000 at $100000.
  // Machine $20100 less $10000 gives $10100. Land $5000 per parcel, both qualified.
  const one = row({ qualified: 'no', proceeds: '102000.00' }, { class: '1', ...retained, additions: '20000.00' });
  const three = row({ yearAcquired: 1980, landSale: 2, proceeds: '100000.00' }, { class: '3', ...retained, additions: '30000.00' });
  const machine = { ...one, class: '8', openingUcc: '10000.00', additions: z,
    dispositions: [{ proceeds: '20100.00', capitalCost: '10000.00', sellingExpenses: z }] };
  const a = estimate(entries([one, three, machine], [land, land]));
  const col = (area: string, n: number) => from('T2042', 'Area ' + area + ', Class ' + n);
  a.check('T2042', 'Area C')('9927', 5000000, 'Total building additions in the year: Total of column 5',
    '$20,000.00 + $30,000.00', col('A', 1)('3'), col('A', 3)('3'));
  a.check('T2042', 'Area E')('9928', 19900000, 'Total building dispositions in the year: Total of column 5',
    '$100,000.00 + $99,000.00', col('E', 1)('5'), col('E', 3)('5'));
  expect(a.amount('9926', 'T2042', 'Area D')).toBe(1000000);
  expect(a.amount('10999', 'Schedule 3')).toBe(15000000);
  expect(a.amount('11000', 'Schedule 3')).toBe(1000000);
  const schedule = a.check('Schedule 3');
  const other = (key: string) => input('farmCca.classes[2].dispositions[0].' + key);
  schedule('13599', 12210000, 'Total proceeds of disposition', '$20,100.00 + $102,000.00',
    other('proceeds'), sold('qualified'), sold('yearAcquired'), sold('landSale'), sold('proceeds'));
  schedule('13800', 1110000, 'Total gain or loss',
    '$20,100.00 minus $10,000.00 minus $0.00, not below zero = $10,100.00. $102,000.00 minus $100,000.00 minus $1,000.00, not below zero = $1,000.00',
    s3('13599'), other('capitalCost'), other('sellingExpenses'), sold('capitalCost'), sold('sellingExpenses'));
  expect(a.amount('20', 'T936', 'Chart A')).toBe(555000);
  expect(a.amount('25400')).toBe(500000);
  expect(a.checklist.filter(x => x.code.startsWith('FARM_BUILDING_'))).toEqual([
    { code: 'FARM_BUILDING_RECORDS', field: 'farmCca', cra: null,
      message: 'List each building separately on Schedule 3. Keep the acquisition year, class records, market values and price and cost split. If you replace a building, ask the CRA about deferring a gain or recapture. Check any mortgage penalty separately.' },
    { code: 'FARM_BUILDING_ELECTION', field: 'farmCca', cra: null,
      message: 'This estimate uses ordinary Class 1. For a new building you kept, check Guide T4002, Chapter 4. Electing a separate class in the year you acquired it may allow more depreciation.' },
    { code: 'FARM_BUILDING_QUALIFICATION', field: 'farmCca', cra: null,
      message: 'You treated a building as unqualified. Check its ownership and farm use separately from the land. If it qualifies, you may be able to deduct part of a gain.' },
  ]);
});

test.each([false, true])('recapture alone is earned income, program farm %s', agriPrograms => {
  // $101000 after fees gives $1000 gain plus $4500 recapture. S8 Part 4
  // (4500 - 3500) × 11.9% = 119. Deduct $69.50. S6 27% × 1500 = 405.
  const values = { ...entries([row({ proceeds: '102000.00', qualified: 'no' }, { openingUcc: '95500.00', claim: z })], [atCost]),
    farming: { ...farm, agriPrograms }, otherInterest: null, capitalGainsDeduction: null };
  const a = estimate(values);
  const form = agriPrograms ? 'T1175' : 'T2042';
  const classRow = from(form, 'Area A, Class 6');
  const line = agriPrograms ? '9575' : '9600';
  const check = a.check(form, 'Area A, Class 6');
  check('21', 0, 'CCA for the year', 'Recapture on line ' + line, classRow('7'));
  check('22', 0, 'UCC at the end of the year', 'Recapture on line ' + line, classRow('7'));
  a.check(form, 'Area E, Class 6')('3', 10000000, 'Proceeds of disposition (should not be more than the capital cost)',
    'Add the lesser of capital cost and proceeds less selling expenses for each item',
    input(field + 'class'), input('farmCca.meetsConditions'), sold('capitalCost'), sold('proceeds'), sold('sellingExpenses'));
  a.check(agriPrograms ? 'T1163' : 'T2042')(line, 450000, agriPrograms
    ? 'Resales, rebates, GST/HST for non-allowable expenses, and recapture of capital cost allowance (CCA)' : 'Other income (specify):',
    'Recapture from negative amounts in Area A column 7', classRow('7'));
  expect(['14099', '14100', '12700', '22200', '31000', '42100', '23600'].map(l => a.amount(l)))
    .toEqual([450000, 450000, 50000, 6950, 4950, 11900, 493050]);
  expect(a.amount('1', 'S8', 'Part 4')).toBe(450000);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
  const b = estimate({ ...values, canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false,
    meetsConditions: true, advancedBasic: z, advancedDisability: z } });
  expect([b.amount('3', 'Schedule 6'), b.amount('45300')]).toEqual([450000, 40500]);
  expect(b.outcome).toEqual({ kind: 'refund', amount: 28600 });
});

test('T1175 rounds each capped sale separately and land only once', () => {
  // Each price $80000.49 + $5000.01 of land gain shifts to $85000.50.
  // Area E rounds twice to $170002. Area F adds two $20000.25 shares before rounding.
  const first = { ...building, proceeds: '80000.49', sellingExpenses: z };
  const pool = row({}, { dispositions: [first, { ...first, landSale: 2 }], openingUcc: '180000.00' });
  const parcel = { ...land, proceeds: '25000.26', adjustedCostBase: '20000.25' };
  const a = estimate({ ...entries([pool], [parcel, parcel]), farming: { ...farm, agriPrograms: true } });
  expect(a.amount('13', 'T1175', 'Calculation A, Class 6')).toBe(8500050);
  expect(a.amount('9928', 'T1175', 'Area E')).toBe(17000200);
  expect(a.amount('9924', 'T1175', 'Area F')).toBe(4000100);
  expect(a.amount('9896', 'T1163')).toBe(999800);
  expect(a.amount('10999', 'Schedule 3')).toBe(21000150);
  expect(a.amount('11000', 'Schedule 3')).toBe(0);
});

test('cash inventory reduces the loss before the restricted loss calculation', () => {
  // $6000 terminal less $1000 mandatory inventory. Deduct $2500 plus half
  // of the next $2500. The other $1250 is restricted.
  const inventory = { purchasedValue: '1000.00', fairMarketValue: '1000.00', optional: z };
  const a = estimate({ ...entries(), farming: { ...farm, method: 'cash', lossType: 'restricted', inventory } });
  expect(a.amount('9942', 'T2042')).toBe(100000);
  expect(a.amount('9946', 'T2042')).toBe(-500000);
  expect(a.amount('14100')).toBe(-375000);
  expect(a.amount('P', 'T1A', 'Part 4')).toBe(125000);
});

test('T936 Chart A still distinguishes a building gain that cancels a land loss', () => {
  // Building $102000 - $100000 - $1000 offsets the first parcel's $1000 loss.
  // Only the qualified second parcel adds $5000 × 50% to taxable gains.
  const a = estimate(entries([row({ proceeds: '102000.00', qualified: 'no' }, { openingUcc: '100000.00' })],
    [{ ...land, proceeds: '19000.00', qualified: 'no' }, land]));
  expect(a.amount('13800', 'Schedule 3')).toBe(0);
  expect(a.amount('11000', 'Schedule 3')).toBe(500000);
  expect(a.amount('20', 'T936', 'Chart A')).toBe(0);
  expect(a.amount('25400')).toBe(250000);
});

test.each([['0.49', 0], ['0.50', 100], ['0.51', 100]] as const)('T1175 keeps the cents of %s on Schedule 3', (proceeds, rounded) => {
  // T1175 p.1 rounds at 50 cents, so a fully depreciated asset gives zero or $1 recapture.
  const a = estimate({ ...entries([row({ proceeds, capitalCost: '1.00', sellingExpenses: z }, { openingUcc: z })],
    [{ ...land, proceeds, adjustedCostBase: proceeds }]), farming: { ...farm, agriPrograms: true } });
  expect(a.amount('9928', 'T1175', 'Area E')).toBe(rounded);
  expect(a.amount('9924', 'T1175', 'Area F')).toBe(rounded);
  expect(a.amount('14100')).toBe(rounded);
  expect(a.amount('10999', 'Schedule 3')).toBe(Number(proceeds.slice(2)) * 2);
});

test('T936 Chart A keeps zero rows when a building gain offsets a separate rental land loss', () => {
  // Qualified farm land breaks even. The $1,000 farm building gain cancels
  // a $1,000 rental land loss on 13800. Chart A line 1 is zero, so skip to 20.
  const rental = { yearAcquired: 2001, capitalCost: '100000.00', proceeds: '100000.00', sellingExpenses: z,
    housingUnit: false, meetsConditions: true,
    land: { adjustedCostBase: '20000.00', proceeds: '19000.00', sellingExpenses: z } };
  const rentalClass = { class: '1', openingUcc: '100000.00', additions: z, hasPropertyAtYearEnd: false,
    claim: null, dispositions: [rental] };
  const a = estimate({ ...entries([row({ proceeds: '102000.00', qualified: 'no' }, { openingUcc: '100000.00' })], [atCost]),
    rentalIncome: { ...rent('10000.00').rentalIncome, cca: { classes: [rentalClass], landAdditions: z, meetsConditions: true } } });
  expect(a.amount('13800', 'Schedule 3')).toBe(0);
  expect(a.lines('T936', 'Chart A')).toEqual(['1', '20']);
  expect(a.amount('1', 'T936', 'Chart A')).toBe(0);
  expect(a.amount('20', 'T936', 'Chart A')).toBe(0);
});
