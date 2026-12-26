// T4002 Chapter 4 Calculation A. T2042 and T1175 Areas A, E and F. Invented sales.
import { expect, test } from 'vitest';
import { building, entries, farm, land, row } from './farm-building-helpers';
import { claim, estimate, from, input, interest, rate, s3, z } from './farm-land-helpers';
import { expectMinimumTax } from './minimum-tax-assertions';

const calc = 'Calculation A, Class 6';
const area = 'Area A, Class 6';
const field = 'farmCca.classes[0].';
const at = (key: string) => input(field + 'dispositions[0].' + key);
const parcel = (key: string) => input('farmLandSales[0].' + key);
const confirmed = input('farmCca.meetsConditions');
const left = input(field + 'hasPropertyAtYearEnd');

test.each(['T2042', 'T1175'] as const)('%s shifts the land gain before subtracting the selling cost', form => {
  // $5000 of land gain can move to a building $10000 below its UCC. Area E gets
  // $85000 - $1000 and the empty pool gives a $6000 loss. T1 taxable $30000.
  const agri = form === 'T1175';
  const a = estimate({ ...entries(), farming: { ...farm, agriPrograms: agri } });
  const check = a.check(form, calc);
  const r = from(form, calc);
  check('1', 8000000, 'FMV of the building when you disposed of it', 'Your share of the building price at market value', at('proceeds'), confirmed);
  check('2', 2500000, 'FMV of the land just before you disposed of it', 'Your share of the land price at market value',
    parcel('proceeds'), at('landSale'), parcel('meetsConditions'), confirmed);
  check('3', 10500000, 'Line 1 plus line 2', '$80,000.00 + $25,000.00', r('1'), r('2'));
  check('4', 2000000, agri ? 'Seller’s adjusted cost base of the land' : "Seller's adjusted cost base of the land", 'Your share of the land cost after adjustments', parcel('adjustedCostBase'));
  const gains = 'Total capital gains (without reserves) from any disposition of the land (such as a change in use) by you, or by a person not dealing at arm’s length with you, in the three-year period before you disposed of the building, to you or to another person not dealing at arm’s length with you';
  check('5', 0, agri ? gains : gains.replaceAll('’', "'"),
    'No earlier gains covered by this rule', confirmed, rate('farmLandGainYears'));
  check('6', 2000000, agri ? 'Line 4 minus line 5 (if negative, enter “0”)' : 'Line 4 minus line 5 (if negative, enter "0")', 'Line 5 is zero', r('4'), r('5'));
  check('7', 2000000, agri ? 'Line 2 or line 6, whichever amount is less' : 'Line 2 or line 6, (whichever amount is less)', 'Lesser of the land price and line 6', r('2'), r('6'));
  check('8', 8500000, agri ? 'Line 3 minus line 7 (if negative, enter “0”)' : 'Line 3 minus line 7 (if negative, enter "0")', 'Combined price minus line 7, not below zero', r('3'), r('7'));
  check('9', 9000000, 'Cost amount of the building just before you disposed of it', 'Opening UCC plus additions',
    input(field + 'openingUcc'), input(field + 'additions'), left);
  check('10', 10000000, 'Capital cost of the building just before you disposed of it', 'Building cost before depreciation', at('capitalCost'));
  check('11', 9000000, 'Line 9 or line 10, whichever amount is less', 'Lesser of cost amount and capital cost', r('9'), r('10'));
  check('12', 9000000, 'Line 1 or line 11, whichever amount is more', 'Greater of building price and line 11', r('1'), r('11'));
  check('13', 8500000, 'Deemed proceeds of disposition of the building', 'Lesser of lines 8 and 12', r('8'), r('12'));
  check('14', 10500000, agri ? 'Proceeds of disposition of the land and the building' : 'Proceeds of disposition of the land and building',
    'Combined price at market value', r('3'));
  check('15', 8500000, 'Amount from line 13', 'Deemed building price', r('13'));
  check('16', 2000000, 'Deemed proceeds of disposition of the land', 'Line 14 minus line 15', r('14'), r('15'));
  const e = from(form, 'Area E, Class 6');
  const net = a.check(form, 'Area E, Class 6');
  net('3', 8400000, 'Proceeds of disposition (should not be more than the capital cost)',
    'Add the lesser of capital cost and proceeds less selling expenses for each item',
    input(field + 'class'), confirmed, at('capitalCost'), r('13'), at('sellingExpenses'));
  net('5', 8400000, 'Business part (column 3 minus column 4)', 'Column 3. No personal use', e('3'), confirmed);
  a.check(form, 'Area E')('9928', 8400000, 'Total building dispositions in the year: Total of column 5', '$84,000.00', e('5'));
  a.check(form, 'Area F')('9924', 2000000, 'Total proceeds from all land dispositions in the year',
    '$20,000.00' + (agri ? ', rounded to the nearest dollar' : ''), parcel('use'), r('16'));
  const col = a.check(form, area);
  const c = from(form, area);
  col('2', 9000000, 'Undepreciated capital cost (UCC) at the start of the year', 'Adjusted closing balance from 2024',
    input(field + 'class'), input(field + 'openingUcc'));
  col('5', 8400000, 'Proceeds of dispositions in the year (see Areas D and E below)', 'Business part from Area E, column 5', e('5'));
  col('7', 600000, 'UCC after additions and dispositions', 'Opening balance plus purchases minus proceeds', c('2'), c('5'));
  const why = 'No property left. Terminal loss on line ' + (agri ? '9896' : '9790');
  col('21', 0, 'CCA for the year', why, c('7'), left);
  col('22', 0, 'UCC at the end of the year', why, c('7'), left);
  expect(a.lines(form, area)).toEqual(['2', '5', '7', '21', '22']);
  expect(a.lines(form, 'Area D')).toEqual([]);
  a.check(agri ? 'T1163' : 'T2042')(agri ? '9896' : '9790', 600000,
    agri ? 'Other (specify):' : 'Total other expenses (see column 7 of Area A on page 5)',
    'Terminal losses from positive amounts in Area A column 7 with no property left', c('7'), left);
  expect(a.amount('14100')).toBe(-600000);
  expect(a.amount('14099')).toBe(0);
  const schedule = a.check('Schedule 3');
  schedule('10999', 10500000, 'Total proceeds of disposition', '$20,000.00 + $85,000.00',
    parcel('qualified'), parcel('yearAcquired'), parcel('meetsConditions'), r('16'), at('qualified'), at('yearAcquired'), at('landSale'), r('13'));
  schedule('11000', 0, 'Total gain or loss',
    '$20,000.00 minus $20,000.00 minus $0.00 = $0.00. $85,000.00 minus $100,000.00 minus $1,000.00, not below zero = $0.00',
    s3('10999'), parcel('adjustedCostBase'), parcel('outlaysAndExpenses'), at('capitalCost'), at('sellingExpenses'));
  expect(a.lines('T1')).not.toContain('12700');
  expect(a.lines('T1')).not.toContain('25400');
  expect(a.lines('T691')).toEqual([]);
  // T1 and SK428: 4350 - 2338.71 + 3150 - 2046.56. Instalments 4000 leave 885.27.
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 311473 });
  expect(estimate({ ...entries(), taxInstalments: '4000.00' }).outcome).toEqual({ kind: 'refund', amount: 88527 });
});

test('a qualified building alone can trigger minimum tax, with no rental adjustment', () => {
  // $400000 interest. Building price $1350000 less $100000 basis. Land at cost.
  // Without sale, federal 58399.85 + 146586 × 33% - 2108.01 exceeds minimum.
  const income = interest('400000.00');
  const before = estimate({ ...income, farmLandSales: [], capitalGainsDeduction: null });
  expect(before.lines('T691')).toEqual([]);
  expect(before.amount('41700')).toBe(10466522);
  const full = { ...entries([row({ proceeds: '1350000.00', sellingExpenses: z }, { openingUcc: '100000.00' })],
    [{ ...land, qualified: 'no', proceeds: '20000.00' }]), ...income };
  // No deduction: 1025000 taxable. Federal 310915.22 > minimum 300730.18.
  const none = estimate({ ...full, capitalGainsDeduction: { ...claim, claimed: z } });
  expect(none.lines('T691')).toEqual([]);
  expect(none.codes).toContain('FARM_LAND_ROOM');
  expect(none.outcome).toEqual({ kind: 'balanceOwing', amount: 45336940 });
  // T691: 400000 + 625000 - 40% × 625000 = 775000. (775000 - 177882) × 20.5%
  // less 1054.01 gives 121355.18. SK428 adds 8344.98 to 51829.18.
  const a = estimate(full);
  expect(a.amount('11000', 'Schedule 3')).toBe(125000000);
  expect(a.amount('13800', 'Schedule 3')).toBe(0);
  expect(a.amount('12700')).toBe(62500000);
  expect(a.amount('25400')).toBe(62500000);
  expect(a.amount('14100')).toBe(0);
  expectMinimumTax(a, 1668996);
  expect(['1', '15', '21', '87', '93', '103'].map(l => a.amount(l, 'T691', 'Part 1')))
    .toEqual([40000000, 125000000, 62500000, 25000000, 77500000, 12135518]);
  expect(a.lines('T691', 'Part 1')).not.toContain('6');
  expect(a.amount('42800')).toBe(6017416);
  expect(a.amount('41700')).toBe(12135518);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 18152934 });
});

test.each([[z, 0], ['1.00', 100]] as const)('gross thresholds with %s selling costs', (sellingExpenses, fee) => {
  // Line 9 $90k, line 10 $100k. Repeat with $110k UCC so line 10 controls.
  // With land gain $5k, shift one cent below the smaller amount, none at or above it.
  for (const [openingUcc, threshold, prices] of [
    ['90000.00', 9000000, ['89999.99', '90000.00', '90000.01']],
    ['110000.00', 10000000, ['99999.99', '100000.00', '100000.01']],
  ] as const) {
    for (const [i, proceeds] of prices.entries()) {
      const a = estimate(entries([row({ proceeds, sellingExpenses }, { openingUcc })]));
      expect(a.lines('T2042', calc)).toHaveLength(i ? 0 : 16);
      expect(a.amount('9924', 'T2042', 'Area F')).toBe(i ? 2500000 : 2499999);
      expect(a.amount('9928', 'T2042', 'Area E')).toBe(Math.min(10000000, threshold + (i === 2 ? 1 : 0) - fee));
    }
  }
  // Land just below, at, and above ACB. Only a positive difference can move.
  for (const [i, proceeds] of ['19999.99', '20000.00', '20000.01'].entries()) {
    const a = estimate(entries([row({ sellingExpenses })], [{ ...land, proceeds }]));
    expect(a.amount('13', 'T2042', calc)).toBe(i === 2 ? 8000001 : 8000000);
    expect(a.amount('11000', 'Schedule 3')).toBe(i ? 0 : -1);
  }
});

test('two buildings share one parcel without sharing the land gain twice', () => {
  // Two costs of $100000 share $180000 equally. Land at cost leaves both
  // prices at $80000. Each contributes $79000 to E. Fees on land stay a loss.
  const a = estimate(entries([row({}, { openingUcc: '180000.00', dispositions: [building, building] })],
    [{ ...land, proceeds: '20000.00', outlaysAndExpenses: '10.00' }]));
  a.check('T2042', calc + ', building 2')('9', 9000000, 'Cost amount of the building just before you disposed of it',
    'Opening UCC plus additions, times building cost divided by class cost, rounded to cents',
    input(field + 'openingUcc'), input(field + 'additions'), left, at('capitalCost'), input(field + 'dispositions[1].capitalCost'));
  expect(a.amount('9924', 'T2042', 'Area F')).toBe(2000000);
  expect(a.amount('9928', 'T2042', 'Area E')).toBe(15800000);
  expect(a.amount('9790', 'T2042')).toBe(2200000);
  expect(a.amount('10999', 'Schedule 3')).toBe(18000000);
  expect(a.amount('11000', 'Schedule 3')).toBe(-1000);
});

test('Folio S3-F4-C1 paragraph 1.93 limits Calculation A to the yard needed for the shop', () => {
  // Whole quarter: $25,000 - $20,000 moves $5,000. Yard: $5,000 - $4,000 moves
  // only $1,000. The other $20,000 - $16,000 stays a land gain. Both total $105,000.
  const quarter = estimate(entries());
  const split = estimate(entries([row()], [
    { ...land, proceeds: '5000.00', adjustedCostBase: '4000.00' },
    { ...land, proceeds: '20000.00', adjustedCostBase: '16000.00' },
  ]));
  for (const [a, moved] of [[quarter, 500000], [split, 100000]] as const) {
    expect(a.amount('13', 'T2042', calc)).toBe(8000000 + moved);
    expect(a.amount('9924', 'T2042', 'Area F')).toBe(2500000 - moved);
    expect(a.amount('9928', 'T2042', 'Area E')).toBe(7900000 + moved);
    expect(a.amount('9790', 'T2042')).toBe(1100000 - moved);
    expect(a.amount('10999', 'Schedule 3')).toBe(10500000);
    expect(a.amount('11000', 'Schedule 3')).toBe(500000 - moved);
  }
});
