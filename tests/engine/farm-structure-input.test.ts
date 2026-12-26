import { expect, test } from 'vitest';
import { building, entries, farm, land, row } from './farm-building-helpers';
import { claim, estimate, interest, max, run, z } from './farm-land-helpers';

const group = 'farmCca.classes[0]';
const list = group + '.dispositions';
const field = list + '[0]';
const fence = { ...building, structure: 'fence' };
const machine = { capitalCost: '10000.00', proceeds: '5000.00', sellingExpenses: z };
const silo = { ...building, structure: 'silo' };
const change = (sale: object, pool: object = {}) => entries([row({ ...fence, ...sale }, pool)]);
const mixed = (sales: object[], pool: object = {}) => entries([row({}, { class: '8', dispositions: sales, ...pool })]);

function invalid(value: object, key: string) {
  const answer = run(value);
  expect(answer.status, key).toBe('invalid');
  if (answer.status === 'invalid') expect(answer.problems.map(p => p.field)).toContain(key);
  expect(JSON.stringify(answer)).not.toMatch(/private-input|900719925474|100000\.00|80000\.00/);
  expect(answer).not.toHaveProperty('result');
}
function blocked(value: object, field: string, code: string, message: string) {
  expect(run(value)).toEqual({ status: 'unsupported', reasons: [{ code, field, message, cra: expect.any(String) }] });
}

test('T4002 CCA chart and RC4060 pp.107–108 require the right class for each structure', () => {
  // $90,000 less $79,000 = $11,000. The Class 8 building alone uses $5,000 of land gain.
  for (const [number, options] of [
    ['6', ['fence', 'dugout', 'dike', 'lagoon', 'irrigationPond', 'waterTower']],
    ['8', ['silo', 'wellEquipment', 'building']],
  ] as const) {
    for (const structure of options) {
      const a = estimate(change({ structure }, { class: number }));
      expect(a.amount('9790', 'T2042')).toBe(structure === 'building' ? 600000 : 1100000);
      expect(a.lines('T2042', 'Calculation A, Class ' + number).length).toBe(structure === 'building' ? 16 : 0);
      invalid(change({ structure }, { class: number === '6' ? '8' : '6' }), field + '.structure');
    }
  }
  for (const number of ['1', '3']) invalid(change({}, { class: number }), field + '.structure');
  for (const structure of [undefined, null, '', 'dam', 'pavedRoad', 'private-input', true, 1]) invalid(change({ structure }), field + '.structure');
  for (const key of Object.keys(fence)) {
    for (const value of [undefined, null, false, 'private-input']) invalid(change({ [key]: value }), field + '.' + key);
  }
  for (const key of ['capitalCost', 'proceeds', 'sellingExpenses']) {
    for (const value of ['-0.01', '1.001', 100, '90071992547409.92']) invalid(change({ [key]: value }), field + '.' + key);
  }
  invalid(mixed([silo, ...Array(1)]), list + '[1]');
  invalid(mixed([silo, { ...machine, structure: 'silo' }]), list + '[1].landSale');
  invalid(mixed([silo], { structureAdditions: z }), group);
  invalid(change({}, { classCapitalCost: '100000.00', hasPropertyAtYearEnd: true }), group + '.classCapitalCost');
  invalid(change({ yearAcquired: 2025 }, { openingUcc: z, additions: '99999.99' }), group + '.additions');
  invalid(change({ yearAcquired: 2026 }), field + '.yearAcquired');
  invalid({ ...change({ yearAcquired: 1981 }), birthYear: 1982 }, field + '.yearAcquired');
  for (const landSale of [0, 1.5, 2]) invalid(change({ landSale }), field + '.landSale');
  for (const use of ['other', 'rental']) invalid(entries([row(fence)], [{ ...land, use }]), field + '.landSale');
  invalid(entries([row(fence)], []), field + '.landSale');
  invalid({ ...change({}), farming: null }, 'farmCca');
  invalid({ ...change({}), capitalGainsDeduction: null }, 'capitalGainsDeduction');
  invalid({ ...change({}), capitalGainsDeduction: { ...claim, claimed: '2500.01' } }, 'capitalGainsDeduction.claimed');
});

test('no estimate for an expensed or uncertain cost, classification, ownership or qualification', () => {
  const example = change({});
  const { classes, days } = example.farmCca;
  invalid({ ...example, farmCca: { classes, days } }, 'farmCca.meetsConditions');
  blocked({ ...example, farmCca: { ...example.farmCca, meetsConditions: false } }, 'farmCca.meetsConditions', 'FARM_STRUCTURE_CONDITIONS',
    'Check the class, cost, price split and sale conditions with the CRA. If the cost was already deducted as an expense, is unknown or was left out of a class, ask how to report it. Do not guess or use zero for a missing amount.');
  blocked(change({ qualified: 'unsure' }), field + '.qualified', 'FARM_BUILDING_QUALIFICATION',
    'Check with the CRA whether this property is real estate and meets the ownership and farming tests in Guide T4002, Chapter 6. Check it separately from the land. Choose No for an estimate without treating it as qualified. Your tax may be lower if it qualifies.');
  blocked(change({ yearAcquired: 1971 }), field + '.yearAcquired', 'FARM_BUILDING_EARLY',
    'A structure owned before 1972 needs a separate calculation. Check Form T1105 with the CRA.');
  expect(estimate(change({ yearAcquired: 1972 })).amount('14100')).toBe(-1100000);
  blocked(entries([row()], [land, { ...land, meetsConditions: false }]), 'farmLandSales[1].meetsConditions', 'FARM_LAND_CONDITIONS',
    'This entry is for land alone. Enter buildings and structures such as fences separately under farm depreciation. Check the sale conditions, ownership, cost and any special gain or loss rules with the CRA. A home, quota or movable bin needs a separate check.');
  blocked(change({ sellingExpenses: '80000.01' }), field + '.sellingExpenses', 'FARM_BUILDING_COSTS',
    'Selling costs exceed the structure price. Ask the CRA how to report these costs.');
  expect(estimate({ ...change({ sellingExpenses: '80000.00' }), ...interest('100000.00') }).amount('9790', 'T2042')).toBe(9000000);
  blocked(mixed([silo, { ...machine, sellingExpenses: '5000.01' }]), list + '[1].sellingExpenses', 'FARM_SALE_COSTS',
    'Selling costs exceed what you received. Ask the CRA how to report the costs and the sale on Form T2042.');
});

test('empty answers leave a return alone, known zero proceeds and fully depreciated items count', () => {
  const blank = { ...silo, capitalCost: z, proceeds: z, sellingExpenses: z, qualified: 'unsure' };
  const zero = mixed([blank], { openingUcc: z, claim: z });
  expect(run({ ...zero, farmCca: { ...zero.farmCca, meetsConditions: false } })).toEqual(run(entries([])));
  // Fully depreciated $100,000 fence. $100 received means $100 recapture. A real zero stays in E.
  for (const [proceeds, recapture] of [[z, 0], ['100.00', 10000]] as const) {
    const a = estimate(change({ proceeds, sellingExpenses: z }, { openingUcc: z, claim: z }));
    expect(a.amount('9928', 'T2042', 'Area E')).toBe(recapture);
    expect(a.amount('14100')).toBe(recapture);
    expect(a.lines('T2042', 'Area D')).toEqual([]);
  }
  // The first empty row must not change the machine's field path.
  blocked(mixed([blank, silo, { ...machine, sellingExpenses: '5000.01' }]), list + '[2].sellingExpenses', 'FARM_SALE_COSTS',
    'Selling costs exceed what you received. Ask the CRA how to report the costs and the sale on Form T2042.');
});

test('unsafe sale totals, mixed pools, recapture and taxable gains return field errors', () => {
  invalid(change({ proceeds: max }), 'farmLandSales');
  const largest = { ...silo, proceeds: max, capitalCost: max, sellingExpenses: z };
  const cent = { proceeds: '0.01', capitalCost: '0.01', sellingExpenses: z };
  // Keep the other Schedule 3 group separate. D + E now exceeds the safe integer by one cent.
  const huge = { ...mixed([largest, cent]), farmLandSales: [{ ...land, qualified: 'no' }] };
  invalid(huge, list);
  invalid({ ...huge, farming: { ...farm, agriPrograms: true } }, field + '.proceeds');
  invalid({ ...change({ ...cent, proceeds: '0.03' }, { openingUcc: '0.01' }),
    farmLandSales: [{ ...land, qualified: 'no' }], ...interest(max) }, 'farmLandSales');
  invalid({ ...change(cent, { openingUcc: z }), farmLandSales: [{ ...land, proceeds: land.adjustedCostBase }],
    ...interest(max) }, 'farming');
});

test('a landlord or other owner is not sent to farm depreciation', () => {
  for (const use of ['rental', 'other']) {
    const parcel = { ...land, use };
    blocked(entries([], [{ ...parcel, meetsConditions: false }]), 'farmLandSales[0].meetsConditions', 'FARM_LAND_CONDITIONS',
      'This entry is for land alone. BrightTax covers buildings and structures such as fences only when you sell them with land from your own farm. If you rented the land out or held it for another use, check with the CRA how to report them. Check the sale conditions, ownership, cost and any special gain or loss rules too.');
    for (const [sale, kind] of [[building, 'building'], [fence, 'structure']] as const) {
      expect(run(entries([row(sale)], [parcel]))).toEqual({ status: 'invalid', problems: [{
        field: field + '.landSale',
        message: 'Choose the farm land sale for this ' + kind + '. The parcel must be used for your own farm. If you rented the land out or held it for another use, check with the CRA how to report this sale.',
      }] });
    }
  }
});

test('an unsure fence seller can choose No and estimate without a qualified gain', () => {
  // A $5,000 fence sold for $2,000 gives a $3,000 terminal loss but no capital loss.
  const sale = { capitalCost: '5000.00', proceeds: '2000.00', sellingExpenses: z };
  const pool = { openingUcc: '5000.00' };
  const no = estimate(change({ ...sale, qualified: 'no' }, pool));
  expect(no.amount('9790', 'T2042')).toBe(300000);
  expect(no.amount('13800', 'Schedule 3')).toBe(0);
  expect(no.outcome).toEqual(estimate(change(sale, pool)).outcome);
  expect(no.checklist.map(n => n.code)).toContain('FARM_STRUCTURE_QUALIFICATION');
});
