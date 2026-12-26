// T5013-INST (Rev. 25), S8, T2204, T776, T936 and T657 E (25).
import { expect, test } from 'vitest';
import { claim, history, rent, sale } from './farm-land-helpers';
import { blocked, box, estimate, input, invalid, one, prior, questions, slip, z } from './t5013-helpers';

const business = (sales: string) => ({ kind: 'business', sales, otherIncome: z, goodsSold: null, homeOffice: null, meetsConditions: true,
  expenses: { advertising: z, meals: z, badDebts: z, insurance: z, interestAndBankCharges: z, taxesLicencesMemberships: z, office: z,
    supplies: z, professionalFees: z, management: z, rent: z, repairs: z, salaries: z, propertyTaxes: z, travel: z, utilities: z, fuel: z, delivery: z, other: z } });
const t4 = { box10: 'SK', box14: '1000.00', box16: z, box16A: z, box18: '16.40', box20: null, box22: null, box24: '1000.00', box26: '1000.00',
  box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false };
const label = 'Net partnership income (limited or non-active partners only)';
const net = prior('T1', '12200');
const months = prior('S8', 'A', 'Part 2');

test('a limited and a non-active partner report only the allocated net for CPP and tax', () => {
  // 5000 - 500 = 4500. CPP on 4500 - 3500 = 99 base + 20 enhanced.
  // Credit base 49.50 and deduction 69.50. Below both personal amounts. $120 withheld covers $119.
  const a = estimate({ t5013Slips: [
    slip({ box003: 'CAN', box004: '1', box104: '5000.00', box010: '5000.00', box118: '6000.00', box168: '120.00' }),
    slip({ box002: '1', box116: '-500.00', box020: '-500.00', box118: '700.00' }),
  ] });
  a.check('T1', undefined, '12200', 450000, label, 'Sum of slips: $5,000.00 + -$500.00', box('box104'), box('box116', 1));
  a.check('T1', undefined, '13499', 670000, 'Business income Gross', '$6,000.00 + $700.00', box('box118'), box('box118', 1));
  a.check('S8', 'Part 4', '1', 450000, 'Pensionable net self-employment earnings',
    'T1 line 12200 times 12/12. Line 27 is blank', net, months);
  for (const line of ['13500', '27', '12599', '12600']) a.blank(line);
  expect(['15000', '22200', '23600', '31000', '42100'].map(line => a.amount(line))).toEqual([450000, 6950, 443050, 4950, 11900]);
  expect(a.amount('58280', 'SK428')).toBe(4950);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 100 });
  const gross = estimate(one({ box118: '1.00' }));
  gross.blank('12200');
  gross.blank('27');
  expect(gross.amount('13499')).toBe(100);
});

test('Schedule 8 uses the exemption and both annual ceilings on line 12200', () => {
  // Row 9 starts above 3500. At 71300 it reaches 67800. At 81200 row 6 reaches 9900.
  // 67800 x (9.9% + 2%) = 8068.20. The next 9900 x 8% adds 792.
  for (const [box104, base, second, payable] of [
    ['3499.99', 0, 0, 0], ['3500.00', 0, 0, 0], ['3500.01', 1, 0, 0],
    ['71299.99', 6779999, 0, 806820], ['71300.00', 6780000, 0, 806820], ['71300.01', 6780000, 1, 806820],
    ['81199.99', 6780000, 989999, 886020], ['81200.00', 6780000, 990000, 886020], ['81200.01', 6780000, 990000, 886020],
  ] as const) {
    const a = estimate(one({ box104 }));
    expect([a.amount('9', 'S8', 'Part 4'), a.amount('6', 'S8', 'Part 4'), a.amount('42100')]).toEqual([base, second, payable]);
  }
  invalid({ ...one({ box104: '1.00' }), t4Slips: [{ ...t4, box16: '90071992547409.91', box16A: '0.01' }] }, 't4Slips[0].box16A');
});

test('Schedule 8 prorates the combined net once, with and without T4 earnings', () => {
  // 18th birthday in June. (8000.01 + 1000.01) x 6/12 = 4500.01, not 4500.02.
  for (const job of [true, false]) {
    const a = estimate({ birthYear: 2007, birthMonth: 6, selfEmployment: business('8000.01'), t4Slips: job ? [t4] : [],
      ...one({ box104: '1000.01', box118: '1200.00' }) });
    a.check('S8', job ? 'Part 5' : 'Part 4', '1', 450001, 'Pensionable net self-employment earnings',
      'T1 line 27 plus line 12200, together times 6/12', prior('T1', '27'), net, months);
    a.check('T1', undefined, '13499', 920001, 'Business income Gross', '$8,000.01 + $1,200.00', prior('T2125', '8299'), box('box118'));
    expect(a.amount('27')).toBe(800001);
  }
  // A net loss must not refund CPP paid on a $4500 job. Part 3 base 49.50 and enhanced 10.
  const a = estimate({ ...one({ box104: '-500.00' }), t4Slips: [{ ...t4, box14: '4500.00', box26: '4500.00', box16: '59.50' }] });
  expect(a.amount('1', 'S8', 'Part 5')).toBe(-50000);
  expect([a.amount('30800'), a.amount('22215')]).toEqual([4950, 1000]);
  a.blank('42100');
  a.blank('44800');
  blocked({ ...one({ box104: '5000.00' }), questions: { ...questions, cpt30ElectionOrRevocation: true } }, 'CPT30_ELECTION');
});

test('T2204 line 7 is zero below $2000, with or without positive combined net', () => {
  for (const [box104, insurable] of [['-1.01', 0], ['-1.00', 0], ['-0.99', 100000]] as const) {
    const a = estimate({ t4Slips: [t4], selfEmployment: business('1.00'), ...one({ box104 }) });
    // $1 sole business, then -1.01/-1/-.99. Line 8 keeps all premiums. Line 16 is limited by row 7.
    expect(['1', '7', '15', '16'].map(n => a.amount(n, 'T2204'))).toEqual([insurable, 0, 1640, 0]);
    expect(a.amount('45000')).toBe(1640);
  }
  blocked({ ...one({ box104: '1.00' }), questions: { ...questions, selfEmployment: true } }, 'SELF_EMPLOYMENT');
});

test('12200 changes net income but does not supply earnings to Schedule 6, D1 or T778', () => {
  // $4500 from 12200 gives no working income. Tips of $3000 supply 2/3 x $3000 for T778.
  const a = estimate({ ...one({ box104: '4500.00' }),
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: z, advancedDisability: z },
    medicalExpenses: { expenses: '1000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false } });
  a.blank('3', 'Schedule 6');
  expect([a.amount('5', 'Schedule 6'), a.amount('15', 'Schedule 6'), a.amount('45300'), a.amount('45200')]).toEqual([0, 443050, 0, 0]);
  const b = estimate({ ...one({ box104: '4500.00' }), dependentChildren: [{ netIncome: z, claim: 'none' }],
    otherEmploymentIncome: { tips: '3000.00', occasionalEarnings: z, meetsConditions: true },
    childCare: { childrenBorn2019OrLater: 1, childrenBorn2009To2018: 0, expenses: '3000.00', otherPerson: null, meetsConditions: true } });
  expect(b.amount('6', 'T778')).toBe(200000);
  expect(b.amount('21400')).toBe(200000);
});

const row7 = 'Partners: your share of amount 6, or the amount from your T5013 slip, Statement of Partnership Income';
test('T776 groups only rental slips, handles gross only, and never infers gross from net', () => {
  // Separate T776s. 100 - 10 + 0 = 90. Box 117 is informational.
  const a = estimate({ t5013Slips: [slip({ box113: '1.00' }), slip({ box107: '100.00' }),
    slip({ box002: '1', box110: '-10.00', box117: '30.00' }), slip({ box117: '10.00' })] });
  const parts = ['Partnership 1', 'Partnership 2', 'Partnership 3'];
  for (const [index, key, cents] of [[1, 'box107', 10000], [2, 'box110', -1000], [3, 'box117', 0]] as const) {
    const part = parts[index - 1]!;
    a.check('T776', part, '7', cents, row7, index === 3 ? 'Gross rent only. No net rent reported' : 'Net rent from the slip', box(key, index));
    a.check('T776', part, '9946', cents, 'Your net income (loss)', 'Amount 7. Lines 9974 and 9943 are blank', prior('T776', '7', part));
    a.blank('9943', 'T776', part);
    a.blank('9974', 'T776', part);
  }
  a.check('T1', undefined, '12599', 4000, 'Rental income (complete Form T776) Gross', '$30.00 + $10.00', box('box117', 2), box('box117', 3));
  a.check('T1', undefined, '12600', 9000, 'Rental income (complete Form T776) Net', '$100.00 - $10.00 + $0.00',
    ...parts.map(part => prior('T776', '9946', part)));
  estimate(one({ box107: '1.00' })).blank('12599');
});

test('own CCA uses net rent after partnership CCA and tests both possible box 212 limits', () => {
  // Own $100 gross plus -$20 on the slip leaves $80 of room. Class 8 permits $200 on $1000.
  const own = (amount: string | null) => ({ rentalIncome: { ...rent('100.00').rentalIncome, cca: {
    meetsConditions: true, landAdditions: z, classes: [{ class: '8', openingUcc: '1000.00', additions: z, claim: amount }] } } });
  const funds = { box107: '-20.00', box117: '400.00', box040: '10.00', box220: '10.00' };
  const a = estimate({ ...one(funds), ...own(null) });
  expect([a.amount('12599'), a.amount('9936', 'T776'), a.amount('12600')]).toEqual([50000, 8000, 0]);
  invalid({ ...one(funds), ...own('80.01') }, 'rentalIncome.cca.classes[0].claim');
  // $5 in 212 leaves $75 on the lower reading. One cent beyond needs advice.
  const adjusted = one({ ...funds, box210: '5.00', box212: '5.00' });
  expect(estimate({ ...adjusted, ...own('75.00') }).amount('12600')).toBe(500);
  blocked({ ...adjusted, ...own('75.01') }, 'T5013_RENTAL_CCA');
  expect(estimate({ ...one({ box107: '20.00' }), ...own(null) }).amount('9936', 'T776')).toBe(12000);
});

test('the second automatic CCA claim keeps both rental shares and the first claim in its sources', () => {
  // Room $100 + $20 - $10. Class 8 uses $20 of that. Class 12 can claim the remaining $90.
  const a = estimate({ rentalIncome: { ...rent('100.00').rentalIncome, cca: { landAdditions: z, meetsConditions: true,
    classes: ['8', '12'].map(number => ({ class: number, openingUcc: '100.00', additions: z, claim: null })) } },
    t5013Slips: [slip({ box107: '20.00' }), slip({ box107: '-10.00' })] });
  expect(a.amount('23', 'T776', 'Area A, Class 12')).toBe(9000);
  const row = a.result.lines.find(r => r.ref.part === 'Area A, Class 12' && r.ref.line === '21');
  expect(row?.basis.slice(-5)).toEqual([prior('T776', '5'), prior('T776', '9946', 'Partnership 1'),
    prior('T776', '9946', 'Partnership 2'), input('rentalIncome.cca.classes'), prior('T776', '23', 'Area A, Class 8')]);
});

test('T936 uses the signed total on 12200. Chart A and T657 keep box 151 outside T3', () => {
  // $100000 land gain plus box 151 of $200. Half is 50100. $100 other taxable gain.
  // Expenses 10 + 20 + 30 = 60. Income 40 + 100 = 140. No cumulative loss.
  const a = estimate({ ...sale, ...one({ box104: '-30.00', box107: '-20.00', box128: '40.00', box151: '200.00',
    rentalCapitalGain: z, box210: '10.00', box211: '10.00', box211Type: 'interest' }) });
  a.check('T936', 'Part 1', '3', 3000, 'Limited or non-active partnership losses (line 12200) other than allowable capital losses',
    'Loss on line 12200 shown as a positive amount', net);
  a.blank('10', 'T936', 'Part 2');
  expect(['1', '2', 'A'].map(line => a.amount(line, 'T936', 'Part 1'))).toEqual([1000, 2000, 6000]);
  expect(['8', 'B'].map(line => a.amount(line, 'T936', 'Part 2'))).toEqual([4000, 14000]);
  expect(a.amount('1', 'T936', 'Chart A')).toBe(5010000);
  expect(a.amount('8', 'T657', 'Step 1')).toBe(5010000);
  a.blank('9', 'T657', 'Step 1');
  expect(a.amount('25400')).toBe(5000000);
  const b = estimate({ ...sale, t5013Slips: [slip({ box104: '30.00' }), slip({ box002: '1', box116: '-10.00', box110: '4.00' })] });
  b.check('T936', 'Part 2', '10', 2000, 'Net income from limited or non-active partnership (line 12200) other than taxable capital gains',
    'T1 line 12200', net);
  b.blank('3', 'T936', 'Part 1');
  expect(b.amount('9', 'T936', 'Part 2')).toBe(400);
  const c = estimate({ ...sale, ...one({ box104: z }) });
  c.blank('3', 'T936', 'Part 1');
  c.blank('10', 'T936', 'Part 2');
});

test('the shared Form T1A check counts 25400 when line 12200 is a loss', () => {
  // Prior investment income covers CNIL. Current 23600 = 50000 less $1.
  const entry = { ...sale, ...one({ box104: '-1.00' }) };
  const deduction = (claimed: string) => ({ ...entry, capitalGainsDeduction: { ...claim, claimed, history: { ...history, investmentIncome: '1.00' } } });
  expect(estimate(deduction('49999.00')).amount('26000')).toBe(0);
  blocked(deduction('49999.01'), 'FARM_LAND_LOSS_CARRY');
});

test('Schedule 3 nets a loss against T5 gains even if the result is negative', () => {
  const a = estimate({ ...one({ box151: '-20.01' }), t5Slips: [{ box18: '20.00', hasOtherBoxesOrCodes: false }] });
  a.check('Schedule 3', undefined, '17400', -1, 'Capital gains or losses from your T5, T5013, and T4PS slips',
    'T5 box 18 and T5013 box 151 amounts: $20.00 + -$20.01', input('t5Slips[0].box18'), box('box151'));
  // Minus half a cent rounds away from zero. It does not reduce line 15000.
  expect(a.amount('19900', 'Schedule 3')).toBe(-1);
  a.blank('12700');
});
