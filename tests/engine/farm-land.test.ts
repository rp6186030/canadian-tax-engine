import { expect, test } from 'vitest';
import { claim, estimate, gain, history, input, interest, parcel, run, s3, z } from './farm-land-helpers';

test('one parcel, no history, no other investment activity or losses', () => {
  // Schedule 3: 151000 - 50000 - 1000 = 100000. T657: 50000 is below all limits.
  const a = estimate();
  const check = a.check('Schedule 3');
  const field = (key: string) => input('farmLandSales[0].' + key);
  check('10999', 15100000, 'Total proceeds of disposition', '$151,000.00', field('qualified'), field('yearAcquired'), field('meetsConditions'), field('proceeds'));
  check('11000', 10000000, 'Total gain or loss', '$151,000.00 minus $50,000.00 minus $1,000.00 = $100,000.00',
    s3('10999'), field('adjustedCostBase'), field('outlaysAndExpenses'));
  a.check('T2042', 'Area F')('9924', 15100000, 'Total proceeds from all land dispositions in the year',
    '$151,000.00', field('use'), field('proceeds'));
  expect(a.lines('Schedule 3')).toEqual(['10999', '11000', '11', '12', '14', '17', '19100', '19700', '22', '24', '19900']);
  expect(a.lines('T936', 'Chart A')).toEqual([]);
  expect(a.lines('T936', 'Part 1')).toEqual(['7', 'A']);
  expect(a.lines('T936', 'Part 2')).toEqual(['13', 'B']);
  expect(a.lines('T936', 'Part 3')).toEqual(['14', '16', '18', '19', '21', 'C']);
  expect(a.lines('T657', 'Step 1')).toEqual(['1', '3', '5', '7', '8', '10', '12', '13', '15', '16', '19', '20', '21']);
  expect(a.lines('T657', 'Step 2')).toEqual(['8', '9', '13', '14', '15', '16', '17', '18', '19']);
  expect(a.lines('T657', 'Chart 2')).toEqual([]);
  expect(a.lines('T691')).toEqual([]);
  expect(a.amount('12700')).toBe(5000000);
  expect(a.amount('23600')).toBe(5000000);
  expect(a.amount('25400')).toBe(5000000);
  expect(a.amount('25700')).toBe(5000000);
  expect(a.amount('26000')).toBe(0);
  expect(a.outcome).toEqual({ kind: 'zero' });
  expect(a.codes).toEqual(['FARM_LAND_RECORDS', 'FARM_LAND_NET_INCOME', 'FARM_LAND_FORMS', 'FARM_LAND_HISTORY_BLANK', 'FARM_LAND_ZERO_TAX']);
});

test('a widow sells qualified farm land inherited directly from her spouse at tax cost', () => {
  // Her spouse bought in 1989. She inherited in 2021 on a rollover at the verified
  // $95,000 ACB and farmed it herself. Schedule 3: 280000 - 95000 - 5000 = 180000.
  // Line 19900 and T657 Q are both 90000. The deduction leaves $30000 interest taxable.
  const a = estimate({ maritalStatus: 'widowed', ...interest('30000.00'),
    farmLandSales: [{ ...parcel, yearAcquired: 2021, proceeds: '280000.00',
      adjustedCostBase: '95000.00', outlaysAndExpenses: '5000.00' }] });
  expect(a.amount('11000', 'Schedule 3')).toBe(18000000);
  expect(a.amount('12700')).toBe(9000000);
  expect(a.amount('23600')).toBe(12000000);
  expect(a.amount('Q', 'T657', 'Chart 2025 Part 2')).toBe(9000000);
  expect(a.amount('25400')).toBe(9000000);
  expect(a.amount('26000')).toBe(3000000);
});

test('two qualified parcels include the loss and keep the whole taxable gain in net income', () => {
  // 100000 - 40000 = 60000. T1 pp.5–6 and SK428 pp.1–3 on $30000 interest:
  // 4350 - 2338.71 + 3150 - 2046.56 = 3114.73. Instalments 4000 leave 885.27.
  const entries = { farmLandSales: [parcel, { ...parcel, proceeds: '11000.00' }], ...interest('30000.00') };
  const a = estimate(entries);
  expect(a.amount('10999', 'Schedule 3')).toBe(16200000);
  expect(a.amount('11000', 'Schedule 3')).toBe(6000000);
  expect(a.amount('23400')).toBe(6000000);
  expect(a.amount('25400')).toBe(3000000);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 311473 });
  expect(estimate({ ...entries, taxInstalments: '4000.00' }).outcome).toEqual({ kind: 'refund', amount: 88527 });
});

test('no entry, all zeros and false answers leave the old result intact', () => {
  const empty = run({ farmLandSales: [], capitalGainsDeduction: null });
  expect(run({ farmLandSales: undefined, capitalGainsDeduction: undefined })).toEqual(empty);
  expect(run({ farmLandSales: [{ ...parcel, yearAcquired: 1971, use: 'unsure', qualified: 'unsure',
    proceeds: z, adjustedCostBase: z, outlaysAndExpenses: z, meetsConditions: false }],
    capitalGainsDeduction: { claimed: z, history, meetsConditions: false } })).toEqual(empty);
  expect(empty.status).toBe('estimate');
});

test('legal smaller and skipped claims leave a reminder, even at the provincial threshold', () => {
  // 50000 taxable gain + 13463 interest - 10000 claim = 53463. T1237 line 12 = 40000.
  for (const amount of ['13463.00', '13463.01']) {
    const a = estimate({ ...interest(amount), capitalGainsDeduction: { ...claim, claimed: '10000.00' } });
    expect(a.codes).toContain('FARM_LAND_ROOM');
    expect(a.notes.find(n => n.code === 'FARM_LAND_CREDIT')?.message).toBe('A taxable farm gain remains. If line 26000 is more than $53,463.00, check Form T1237 for a Saskatchewan credit. This estimate leaves out line 61499 of Form SK428.');
    expect(a.lines('SK428')).not.toContain('61499');
  }
  for (const entry of [{ ...claim, claimed: z }, { claimed: z, history: 'unsure', meetsConditions: false }]) {
    const a = estimate({ capitalGainsDeduction: entry });
    expect(a.amount('26000')).toBe(5000000);
    expect(a.lines('T1')).not.toContain('25400');
    expect(a.codes).toContain(entry.meetsConditions ? 'FARM_LAND_ROOM' : 'FARM_LAND_SKIPPED');
    expect(a.codes).toContain('FARM_LAND_CREDIT');
  }
});

test('OAS recovery uses the taxable gain before a full deduction', () => {
  // 5000-D1 p.2: (10000 + 200000/2 - 93454) x 15% = 2481.90.
  const a = estimate({ ...gain('200000.00'), birthYear: 1950, t4aOas: { box18: '10000.00', box20: null, box21: null, box22: null } });
  expect(a.amount('23400')).toBe(11000000);
  expect(a.amount('23500')).toBe(248190);
  expect(a.amount('23600')).toBe(10751810);
  expect(a.amount('25400')).toBe(10000000);
  expect(a.amount('26000')).toBe(751810);
});
