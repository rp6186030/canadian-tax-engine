import { expect, test } from 'vitest';
import { added, claim, estimate, from, gain, half, input, interest, parcel, rate, run, t1, z } from './farm-land-helpers';
import { expectMinimumTax, expectNegativeBasic } from './minimum-tax-assertions';

const part = from('T691', 'Part 1');
const full = { ...interest('400000.00'), ...gain('1250000.00') };

test('the qualified gain and full deduction together cause minimum tax', () => {
  // T1 pp.5–7: credit 14538 x 14.5% = 2108.01. On 400000, regular tax
  // 58399.85 + 146586 x 33% - 2108.01 = 104665.22, minimum 44480.18.
  const before = estimate({ ...interest('400000.00'), farmLandSales: [], capitalGainsDeduction: null });
  expect(before.lines('T691')).toEqual([]);
  expect(before.amount('41700')).toBe(10466522);
  // Without the claim, 1025000 taxable, adjusted 1650000. Regular tax
  // 58399.85 + 771586 x 33% - 2108.01 = 310915.22 exceeds minimum 300730.18.
  const noClaim = estimate({ ...full, capitalGainsDeduction: { ...claim, claimed: z } });
  expect(noClaim.lines('T691')).toEqual([]);
  expect(noClaim.amount('41700')).toBe(31091522);
  expect(noClaim.outcome).toEqual({ kind: 'balanceOwing', amount: 45336940 });
  // T691: 400000 + 625000 - 40% x 625000 = 775000. (775000 - 177882) x 20.5%
  // - round(2108.01/2) = 121355.18. Part 5 excess = 16689.96.
  // SK428 18024.49 + 247250 x 14.5% - 2046.56 + 8344.98 = 60174.16.
  const a = estimate(full);
  expectMinimumTax(a, 1668996);
  expect(a.amount('42800')).toBe(6017416);
  expect(a.amount('41700')).toBe(12135518);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 18152934 });
  const check = a.check('T691', 'Part 1');
  check('87', 25000000, 'Lifetime capital gains exemption: Enter the amount from line 25400 of your return × 40%',
    '$625,000.00 times 40%', t1('25400'), rate('minimumTaxCapitalGainsDeductionRate'));
  check('88', 25000000, 'Line 86 plus line 87', '$0.00 + $250,000.00' + added, part('86'), part('87'));
  check('92', 25000000, 'Line 88 plus line 91', 'Line 88' + added, part('88'));
  check('93', 77500000, 'Adjusted taxable income', '$1,025,000.00 minus $250,000.00, not below zero', part('83'), part('92'));
  expect(a.codes).not.toContain('FARM_LAND_CREDIT');
});

test.each([['1250000.00', 0], ['1250000.01', 1]] as const)('Schedule 3 gain %s at the lifetime ceiling', (amount, extra) => {
  // Odd cent rounds up on 19900 and K. E caps N at 625000. T691 adjusted 415000 or
  // 415000.01, net minimum 47555.18 less regular 3691.99. SK428 adds 21931.60.
  const a = estimate({ ...interest('40000.00'), ...gain(amount) });
  expect(a.amount('12700')).toBe(62500000 + extra);
  expect(a.amount('K', 'T657', 'Chart 2025 Part 2')).toBe(62500000 + extra);
  expect(a.amount('25400')).toBe(62500000);
  expect(a.amount('26000')).toBe(4000000 + extra);
  expect(a.codes.includes('FARM_LAND_CREDIT')).toBe(Boolean(extra));
  expectMinimumTax(a, 4386319);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 7164022 });
  expectNegativeBasic(run(gain(amount))); // T691 Part 2 line 7 below zero with no other income
});

test('rented parcel without other rent still reaches T691, even when only claiming carryover', () => {
  // 50000 taxable rent gain, 30000 taxable income + 50000 - 20000 = 60000
  // under the basic exemption. Part 8 room 2011.29. SK428 allows half the $100.
  const a = estimate({ ...interest('30000.00'), farmLandSales: [{ ...parcel, use: 'rental' }],
    minimumTaxCarryover: { available: '100.00', from2018: z, claimed: '100.00', meetsConditions: true } });
  expect(a.lines('T776')).toEqual([]);
  expect(a.codes).toContain('FARM_LAND_RENTAL');
  const check = a.check('T691', 'Part 1');
  check('5', 0, 'CCA and carrying charges (2) claimed on rental and leasing property (included on line 12600 of your return)',
    'CCA $0.00 plus carrying charges $0.00', input('rentalIncome'));
  check('6', 5000000, 'Net income from rental and leasing property before CCA and carrying charges (if negative, enter "0") (3)',
    '$0.00 plus $0.00 plus $100,000.00 times 50% for rental gains, not below zero', part('5'),
    ...['use', 'proceeds', 'adjustedCostBase', 'outlaysAndExpenses'].map(k => input('farmLandSales[0].' + k)), half);
  expect(a.amount('93', 'T691', 'Part 1')).toBe(6000000);
  expect(a.amount('103', 'T691', 'Part 1')).toBe(0);
  expect(a.amount('40427')).toBe(10000);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 296473 });
});

test('T691 row 87 rounds once and adds to the dividend adjustments, including a printed zero', () => {
  // T936 uses taxable dividends of $115 plus $30000 interest. T691 row 84
  // uses $115 x 13.0435% = $15.00. A 1 or 2 cent claim adds 0 or 1 cent on 87.
  const fields = { ...interest('30000.00'),
    t5Slips: [{ box10: '100.00', box11: '115.00', box12: '10.38', hasOtherBoxesOrCodes: false }],
    minimumTaxCarryover: { available: '1.00', claimed: z, from2018: z, meetsConditions: true } };
  for (const [claimed, extra] of [['0.01', 0], ['0.02', 1]] as const) {
    const a = estimate({ ...fields, capitalGainsDeduction: { ...claim, claimed } });
    a.check('T936', 'Part 2')('8', 3011500, 'Investment income (lines 12000 and 12100)', '$115.00 + $30,000.00' + added, t1('12000'), t1('12100'));
    expect(a.amount('87', 'T691', 'Part 1')).toBe(extra);
    expect(a.amount('88', 'T691', 'Part 1')).toBe(1500 + extra);
  }
  const blank = estimate({ ...fields, capitalGainsDeduction: { ...claim, claimed: z } });
  expect(blank.lines('T691', 'Part 1')).not.toContain('87');
  expect(blank.amount('88', 'T691', 'Part 1')).toBe(1500);
});
