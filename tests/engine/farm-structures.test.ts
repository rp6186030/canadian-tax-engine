// T4002 Chapters 4 and 6, RC4060 pp.68–69, 84–85 and 107–108. Invented amounts.
import { expect, test } from 'vitest';
import { building, entries, farm, land, row } from './farm-building-helpers';
import { claim, estimate, from, input, interest, s3, z } from './farm-land-helpers';
import { expectMinimumTax } from './minimum-tax-assertions';

const fence = { ...building, structure: 'fence' };
const field = 'farmCca.classes[0].';
const at = (i: number, name: string) => input(field + 'dispositions[' + i + '].' + name);
const confirmed = input('farmCca.meetsConditions');
const parcel = (key: string) => input('farmLandSales[0].' + key);

test.each(['T2042', 'T1175'] as const)('%s uses no land gain to reduce a fence loss', form => {
  // Class 6 with no prior CCA. $100,000 less ($80,000 - $1,000) leaves $21,000.
  // The $5,000 gain on the land stays on Schedule 3. The fence has no capital loss.
  const agri = form === 'T1175';
  const a = estimate({ ...entries([row(fence, { openingUcc: '100000.00' })]), farming: { ...farm, agriPrograms: agri } });
  expect(a.lines(form, 'Calculation A, Class 6')).toEqual([]);
  expect(a.lines(form, 'Area D')).toEqual([]);
  const area = 'Area E, Class 6';
  const e = from(form, area);
  a.check(form, area)('3', 7900000, 'Proceeds of disposition (should not be more than the capital cost)',
    'Add the lesser of capital cost and proceeds less selling expenses for each item',
    input(field + 'class'), confirmed, at(0, 'structure'), at(0, 'capitalCost'), at(0, 'proceeds'), at(0, 'sellingExpenses'));
  a.check(form, area)('5', 7900000, 'Business part (column 3 minus column 4)', 'Column 3. No personal use', e('3'), confirmed);
  a.check(form, 'Area E')('9928', 7900000, 'Total building dispositions in the year: Total of column 5', '$79,000.00', e('5'));
  a.check(form, 'Area A, Class 6')('5', 7900000, 'Proceeds of dispositions in the year (see Areas D and E below)',
    'Business part from Area E, column 5', e('5'));
  expect(a.amount('9924', form, 'Area F')).toBe(2500000);
  expect(a.amount(agri ? '9896' : '9790', agri ? 'T1163' : form)).toBe(2100000);
  expect(a.amount('14100')).toBe(-2100000);
  const check = a.check('Schedule 3');
  check('10999', 10500000, 'Total proceeds of disposition', '$25,000.00 + $80,000.00',
    parcel('qualified'), parcel('yearAcquired'), parcel('meetsConditions'), parcel('proceeds'),
    at(0, 'qualified'), at(0, 'yearAcquired'), at(0, 'landSale'), at(0, 'structure'), at(0, 'proceeds'));
  check('11000', 500000, 'Total gain or loss',
    '$25,000.00 minus $20,000.00 minus $0.00 = $5,000.00. $80,000.00 minus $100,000.00 minus $1,000.00, not below zero = $0.00',
    s3('10999'), parcel('adjustedCostBase'), parcel('outlaysAndExpenses'), at(0, 'capitalCost'), at(0, 'sellingExpenses'));
  expect(a.amount('12700')).toBe(250000);
  expect(a.amount('25400')).toBe(250000);
  // $15,000 taxable, below both personal amounts. All $100 paid comes back.
  expect(estimate({ ...entries([row(fence, { openingUcc: '100000.00' })]), taxInstalments: '100.00' }).outcome)
    .toEqual({ kind: 'refund', amount: 10000 });
});

const machine = { capitalCost: '5000.00', proceeds: '6000.50', sellingExpenses: '500.00' };
const silo = { ...fence, structure: 'silo', proceeds: '80000.50', qualified: 'no' };

test.each(['T2042', 'T1175'] as const)('%s splits one Class 8 across D and E, then pools it once', form => {
  // Equipment capped at $5,000, silo $79,000.50 ($79,001 on T1175), opening $80,000.
  // Schedule 3 always keeps cents. The $500.50 machine gain is the only non-qualified gain.
  const agri = form === 'T1175';
  const a = estimate({ ...entries([row({}, { class: '8', dispositions: [silo, machine], openingUcc: '80000.00' })]),
    farming: { ...farm, agriPrograms: agri } });
  const d = from(form, 'Area D, Class 8');
  const e = from(form, 'Area E, Class 8');
  const net = agri ? 7900100 : 7900050;
  a.check(form, 'Area D, Class 8')('3', 500000, 'Proceeds of disposition (should not be more than the capital cost)',
    'Add the lesser of capital cost and proceeds less selling expenses for each item',
    input(field + 'class'), confirmed, at(1, 'capitalCost'), at(1, 'proceeds'), at(1, 'sellingExpenses'));
  a.check(form, 'Area D')('9926', 500000, 'Total equipment dispositions in the year: Total of column 5', '$5,000.00', d('5'));
  a.check(form, 'Area E')('9928', net, 'Total building dispositions in the year: Total of column 5',
    agri ? '$79,001.00' : '$79,000.50', e('5'));
  a.check(form, 'Area A, Class 8')('5', net + 500000, 'Proceeds of dispositions in the year (see Areas D and E below)',
    'Business part from Areas D and E, column 5', d('5'), e('5'));
  expect(a.amount(agri ? '9575' : '9600', agri ? 'T1163' : form)).toBe(net - 7500000);
  expect(a.amount('14100')).toBe(net - 7500000);
  expect(a.lines(form, 'Calculation A, Class 8')).toEqual([]);
  const check = a.check('Schedule 3');
  check('13599', 8600100, 'Total proceeds of disposition', '$6,000.50 + $80,000.50',
    at(1, 'proceeds'), at(0, 'qualified'), at(0, 'yearAcquired'), at(0, 'landSale'), at(0, 'structure'), at(0, 'proceeds'));
  check('13800', 50050, 'Total gain or loss',
    '$6,000.50 minus $5,000.00 minus $500.00, not below zero = $500.50. $80,000.50 minus $100,000.00 minus $1,000.00, not below zero = $0.00',
    s3('13599'), at(1, 'capitalCost'), at(1, 'sellingExpenses'), at(0, 'capitalCost'), at(0, 'sellingExpenses'));
  expect(a.amount('10999', 'Schedule 3')).toBe(2500000);
  expect(a.amount('11000', 'Schedule 3')).toBe(500000);
  expect(a.amount('12700')).toBe(275025);
  expect(a.amount('25400')).toBe(250000);
});

test('one Class 8 building on the same parcel as a silo and equipment uses the entire pool', () => {
  // $164,000 × $100,000 / $205,000 = $80,000. Building price $79,000 moves $1,000.
  // Area E = ($80,000 - $1,000) + $79,000.50. Area D = $5,000.
  const barn = { ...building, structure: 'building', proceeds: '79000.00' };
  const a = estimate(entries([row({}, { class: '8', openingUcc: '164000.00', dispositions: [barn, machine, silo] })]));
  expect(a.amount('9', 'T2042', 'Calculation A, Class 8')).toBe(8000000);
  expect(a.amount('9928', 'T2042', 'Area E')).toBe(15800050);
  expect(a.amount('9926', 'T2042', 'Area D')).toBe(500000);
  expect(a.amount('9924', 'T2042', 'Area F')).toBe(2400000);
  expect(a.amount('9790', 'T2042')).toBe(99950);
});

test('a qualifying fixed structure alone can cause minimum tax', () => {
  // $400,000 interest and $1,350,000 less $100,000 cost. No recapture.
  const full = { ...entries([row({ ...silo, qualified: 'yes', proceeds: '1350000.00', sellingExpenses: z },
    { class: '8', openingUcc: '100000.00' })], [{ ...land, qualified: 'no', proceeds: '20000.00' }]), ...interest('400000.00') };
  // No claim. $1,025,000 taxable. Federal $310,915.22 exceeds $300,730.18 minimum.
  const none = estimate({ ...full, capitalGainsDeduction: { ...claim, claimed: z } });
  expect(none.lines('T691')).toEqual([]);
  expect(none.outcome).toEqual({ kind: 'balanceOwing', amount: 45336940 });
  // T691: $400,000 + $625,000 - 40% × $625,000 = $775,000. Less $177,882,
  // times 20.5%, less $1,054.01, gives $121,355.18. SK adds $8,344.98.
  const a = estimate(full);
  expectMinimumTax(a, 1668996);
  expect(['1', '15', '21', '87', '93', '103'].map(l => a.amount(l, 'T691', 'Part 1')))
    .toEqual([40000000, 125000000, 62500000, 25000000, 77500000, 12135518]);
  expect(a.amount('25400')).toBe(62500000);
  expect(a.amount('41700')).toBe(12135518);
  expect(a.amount('42800')).toBe(6017416);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 18152934 });
});

test('opening pools keep the full remaining cost, with Class 8 additions in B and Class 6 in C', () => {
  // $90,000 + $100,000 - $79,000 = $111,000. Add half the $21,000 net addition.
  // Class 6 gets 10% of $121,500, Class 8 gets 20%. No class cost is needed for either.
  for (const [number, structure, letter, total, cca] of [
    ['6', 'fence', 'C', '9927', 1215000], ['8', 'silo', 'B', '9925', 2430000],
  ] as const) {
    const a = estimate(entries([row({ ...fence, structure, yearAcquired: 2025 },
      { class: number, additions: '100000.00', hasPropertyAtYearEnd: true })]));
    const part = 'Area A, Class ' + number;
    a.check('T2042', part)('3', 10000000, 'Cost of additions in the year (see Areas B and C below)',
      'Business part from Area ' + letter + ', column 5', input(field + 'class'), input(field + 'additions'));
    a.check('T2042', 'Area ' + letter)(total, 10000000,
      'Total ' + (number === '6' ? 'building' : 'equipment') + ' additions in the year: Total of column 5',
      '$100,000.00', from('T2042', part)('3'));
    expect(a.lines('T2042', number === '6' ? 'Area B' : 'Area C')).toEqual([]);
    expect(a.amount('19', 'T2042', part)).toBe(12150000);
    expect(a.amount('21', 'T2042', part)).toBe(cca);
    expect(a.amount('22', 'T2042', part)).toBe(11100000 - cca);
    expect(a.amount('14100')).toBe(-cca);
  }
});

test('one cent either side of the Class 6 balance and capital cost after selling costs', () => {
  // UCC $90,000, cost $100,000, fees $1,000. Only proceeds above cost give a gain.
  for (const [proceeds, loss, recovery, gain] of [
    ['90999.99', 1, 0, 0], ['91000.00', 0, 0, 0], ['91000.01', 0, 1, 0],
    ['100999.99', 0, 999999, 0], ['101000.00', 0, 1000000, 0], ['101000.01', 0, 1000000, 1],
  ] as const) {
    const a = estimate(entries([row({ ...fence, proceeds, qualified: 'no' })]));
    if (loss) expect(a.amount('9790', 'T2042')).toBe(loss);
    else expect(a.lines('T2042')).not.toContain('9790');
    if (recovery) expect(a.amount('9600', 'T2042')).toBe(recovery);
    else expect(a.lines('T2042')).not.toContain('9600');
    expect(a.amount('13800', 'Schedule 3')).toBe(gain);
    expect(a.amount('9928', 'T2042', 'Area E')).toBe(9000000 + recovery - loss);
    expect(a.amount('9924', 'T2042', 'Area F')).toBe(2500000);
  }
});

test('T1175 rounds each item before adding, while Schedule 3 and T936 keep cents', () => {
  // 49, 50 and 51 cents round to 0, 1 and 1 dollars. A further two 49s round
  // to zero separately. $2.48 of gross proceeds contributes no capital gain.
  const dispositions = ['0.49', '0.50', '0.51', '0.49', '0.49'].map(proceeds => ({
    ...fence, capitalCost: '1.00', proceeds, sellingExpenses: z, qualified: 'no',
  }));
  const a = estimate({ ...entries([row({}, { dispositions, openingUcc: z })]), farming: { ...farm, agriPrograms: true } });
  expect(a.amount('9928', 'T1175', 'Area E')).toBe(200);
  expect(a.amount('13599', 'Schedule 3')).toBe(248);
  expect(a.amount('13800', 'Schedule 3')).toBe(0);
  expect(a.amount('14100')).toBe(200);
  // $102,000 - $100,000 - $1,000 cancels parcel 1's $1,000 loss. Parcel 2 stays qualified.
  const b = estimate(entries([row({ ...fence, proceeds: '102000.00', qualified: 'no' }, { openingUcc: '100000.00' })],
    [{ ...land, proceeds: '19000.00', qualified: 'no' }, land]));
  expect(b.amount('13800', 'Schedule 3')).toBe(0);
  expect(b.amount('20', 'T936', 'Chart A')).toBe(0);
  expect(b.amount('25400')).toBe(250000);
});
