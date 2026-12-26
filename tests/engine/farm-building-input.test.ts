import { expect, test } from 'vitest';
import { building, entries, farm, land, row } from './farm-building-helpers';
import { claim, estimate, interest, max, run, z } from './farm-land-helpers';

const group = 'farmCca.classes[0]';
const items = group + '.dispositions';
const sale = items + '[0]';
const secret = 'private-test-only';
const change = (s: object, c: object = {}) => entries([row(s, c)]);
function invalid(fields: object, field: string) {
  const a = run(fields);
  expect(a.status).toBe('invalid');
  if (a.status === 'invalid') expect(a.problems.map(p => p.field)).toContain(field);
  expect(JSON.stringify(a)).not.toMatch(/private-test-only|90071992547409|80000\.00|100000\.00|499\.99/);
  expect(a).not.toHaveProperty('result');
}
function stop(fields: object, field: string, code: string, message: string) {
  expect(run(fields)).toEqual({ status: 'unsupported', reasons: [{ field, code, message, cra: expect.any(String) }] });
}

test('malformed values, missing answers, extra keys and sparse arrays never reach a return', () => {
  for (const key of Object.keys(building)) {
    for (const bad of [null, undefined, secret, false]) invalid(change({ [key]: bad }), sale + '.' + key);
  }
  for (const key of ['capitalCost', 'proceeds', 'sellingExpenses']) {
    for (const bad of ['-0.01', '0.001', 100, '90071992547409.92']) invalid(change({ [key]: bad }), sale + '.' + key);
  }
  for (const bad of [null, undefined, secret, false]) invalid(change({}, { dispositions: bad }), items);
  for (const bad of [Array(2), [null], [secret], [[]]]) invalid(change({}, { dispositions: bad }), sale);
  invalid(change({ [secret]: secret }), sale);
  invalid(change({}, { [secret]: secret }), group);
  invalid(entries([row(), row()]), 'farmCca.classes[1].class');
  for (const yearAcquired of [999, 2000.5, 2026, '2025']) invalid(change({ yearAcquired }), sale + '.yearAcquired');
  invalid({ ...change({ yearAcquired: 1980 }), birthYear: 1981 }, sale + '.yearAcquired');
  for (const landSale of [0, -1, 1.5, '1', 2]) invalid(change({ landSale }), sale + '.landSale');
  invalid(entries([row()], []), sale + '.landSale');
  for (const use of ['rental', 'other']) invalid(entries([row()], [{ ...land, use }]), sale + '.landSale');
  invalid({ ...entries(), farming: null }, 'farmCca');
});

test('only a continuing pool below cost needs pre-sale class cost', () => {
  // T4002 line 9 includes every cost still in the pool, including new additions.
  const retained = { hasPropertyAtYearEnd: true };
  for (const classCapitalCost of [undefined, null, z, secret, '99999.99']) {
    invalid(change({}, { ...retained, classCapitalCost }), group + '.classCapitalCost');
  }
  invalid(change({}, { ...retained, classCapitalCost: '100000.00', additions: '100000.01' }), group + '.classCapitalCost');
  invalid(change({}, { classCapitalCost: z }), group + '.classCapitalCost');
  invalid(change({ proceeds: '100000.00' }, { ...retained, classCapitalCost: '110000.00' }), group + '.classCapitalCost');
  invalid(change({}, { additions: '100000.01' }), group + '.hasPropertyAtYearEnd');
  invalid(change({}, { dispositions: [] }), group + '.hasPropertyAtYearEnd');
  invalid(change({ yearAcquired: 2025 }, { additions: '99999.99' }), group + '.additions');
  invalid(change({ yearAcquired: 2025 }, { additions: '100000.00' }), group + '.openingUcc');
  invalid(change({}, { claim: '0.01' }), group + '.claim');
  invalid(change({}, { openingUcc: z, claim: '0.01' }), group + '.claim');
});

test('an empty Class 6 with property left needs a balance, a purchase or a sale', () => {
  const empty = row({}, { openingUcc: z, additions: z, claim: z, dispositions: [], hasPropertyAtYearEnd: true });
  expect(run(entries([empty]))).toEqual({ status: 'invalid', problems: [{
    field: group + '.hasPropertyAtYearEnd',
    message: 'There is no balance, purchase or sale here. Enter the missing amounts or leave out this class if everything was fully depreciated.',
  }] });
  expect(run(entries([{ ...empty, hasPropertyAtYearEnd: false }]))).toEqual(run(entries([])));
});

test('zero rows, an explicit waiver and a real zero-price disposal', () => {
  const blank = { ...land, proceeds: z, adjustedCostBase: z, qualified: 'unsure', meetsConditions: false };
  const inactive = row({ capitalCost: z, proceeds: z, sellingExpenses: z, qualified: 'unsure' }, { openingUcc: z, claim: z });
  const empty = { farmLandSales: [], capitalGainsDeduction: null };
  expect(run({ ...empty, farmLandSales: [blank], farmCca: { days: 365, classes: [inactive], meetsConditions: false },
    capitalGainsDeduction: { claimed: z, history: 'unsure', meetsConditions: false } })).toEqual(run(empty));
  // First row inactive, link still points at raw row 2. Nothing available on the land.
  const a = estimate(entries([row({ landSale: 2, proceeds: z, sellingExpenses: z }, { openingUcc: z, claim: z })],
    [blank, { ...land, proceeds: z }]));
  expect(a.amount('9924', 'T2042', 'Area F')).toBe(0);
  expect(a.amount('9928', 'T2042', 'Area E')).toBe(0);
  expect(a.amount('2', 'T2042', 'Area A, Class 6')).toBe(0);
  expect(a.amount('9936', 'T2042')).toBe(0);
  expect(a.lines('T2042', 'Area A, Class 6')).toEqual(['2', '5', '7', '13', '19', '21', '22']);
  expect(a.amount('10999', 'Schedule 3')).toBe(0);
  expect(a.amount('11000', 'Schedule 3')).toBe(-2000000);
  expect(a.lines('Schedule 3')).not.toContain('13599');
  expect(a.lines('T2042')).not.toContain('9600');
  expect(a.lines('T2042')).not.toContain('9790');
});

test('unsupported buildings and sales return a reason with no number', () => {
  const structures = 'Enter each building or structure separately with its class, year, farm land sale and qualification. For Class 8, say which kind of structure you sold. If unsure, check the class and costs with the CRA.';
  stop(change({}, { class: '8', hasPropertyAtYearEnd: true }), items, 'FARM_BUILDING_SALE', structures);
  stop({ ...entries(), farmCca: { ...entries().farmCca, meetsConditions: false } }, 'farmCca.meetsConditions', 'FARM_BUILDING_CONDITIONS',
    'Check the price split, ownership, class and sale conditions with the CRA before estimating tax.');
  stop(entries([row()], [{ ...land, meetsConditions: false }]), 'farmLandSales[0].meetsConditions', 'FARM_LAND_CONDITIONS',
    'Only land needed to use the building counts when part of the land price moves to it. Link that land to the building and enter any extra land as a second farm land sale. Split the price, cost and selling costs reasonably between the two entries. Check any other unmet sale conditions with the CRA. This estimate does not cover a home, quota, movable bins or a structure whose class or cost is unclear.');
  stop(entries([row({ proceeds: '90000.00' })], [{ ...land, meetsConditions: false }]), 'farmLandSales[0].meetsConditions', 'FARM_LAND_CONDITIONS',
    'Enter each building, fence, dugout, dike, lagoon, silo, well equipment or other supported structure separately under farm depreciation. Check the price split, ownership and sale conditions with the CRA. A home, quota or movable bin in the sale needs a separate check.');
  for (const number of ['1', '3']) stop(change({}, { class: number, dispositions: [], hasPropertyAtYearEnd: true }), items, 'FARM_BUILDING_CLASS',
    'BrightTax covers Class 1 and 3 farm depreciation only in a class with a building sold with land. Check any separate claim with the CRA.');
  stop(change({ qualified: 'unsure' }), sale + '.qualified', 'FARM_BUILDING_QUALIFICATION',
    'Check who owned and used this building and when. Ask the CRA about Guide T4002, Chapter 6. Choose No for an estimate without treating the building as qualified. Your tax may be lower if it qualifies.');
  stop(change({ yearAcquired: 1971 }), sale + '.yearAcquired', 'FARM_BUILDING_EARLY',
    'A building owned before 1972 needs a separate calculation. Check Form T1105 with the CRA.');
  expect(estimate(change({ yearAcquired: 1972 })).amount('14100')).toBe(-600000);
  stop(change({}, { openingUcc: '180000.00', dispositions: [building, building] }), sale + '.landSale', 'FARM_SHARED_LAND',
    'Part of the land price would move to a building. Several buildings share this parcel. Ask the CRA how to divide the land amount before estimating tax.');
  // T4037. Fees may exceed the initial allocation but must fit after moving $5000.
  stop(change({ sellingExpenses: '85000.01' }), sale + '.sellingExpenses', 'FARM_BUILDING_COSTS',
    'Selling costs exceed the building proceeds after any land adjustment. Ask the CRA how to report these costs.');
  expect(estimate({ ...change({ sellingExpenses: '85000.00' }), ...interest('100000.00') }).amount('9790', 'T2042')).toBe(9000000);
});

test('deduction choice follows the combined qualified gain after the price adjustment', () => {
  const gain = entries([row({ proceeds: '102000.00' })], [{ ...land, qualified: 'no' }]);
  invalid({ ...gain, capitalGainsDeduction: null }, 'capitalGainsDeduction');
  invalid({ ...gain, capitalGainsDeduction: { ...claim, claimed: '500.01' } }, 'capitalGainsDeduction.claimed');
  invalid({ ...entries(), capitalGainsDeduction: { ...claim, claimed: '0.01' } }, 'capitalGainsDeduction.claimed');
  const waived = estimate({ ...gain, capitalGainsDeduction: { claimed: z, history: 'unsure', meetsConditions: false } });
  expect(waived.lines('T657')).toEqual([]);
  expect(waived.lines('T936')).toEqual([]);
  expect(waived.codes).toContain('FARM_LAND_SKIPPED');
  expect(estimate({ ...entries(), capitalGainsDeduction: null }).lines('T657')).toEqual([]);
});

test('unsafe cents in the pool, Calculation A, Schedule 3 or combined income give field errors', () => {
  // Largest safe cents plus one. Each input alone still fits.
  invalid(change({}, { openingUcc: max, additions: '0.01' }), group);
  invalid(change({}, { dispositions: [{ ...building, capitalCost: max }, building] }), group);
  invalid(entries([row()], [{ ...land, proceeds: max }]), sale);
  invalid(change({ proceeds: max }), 'farmLandSales');
  // Separate qualified and other property. Recapture of $1 exceeds the available cent.
  const whole = entries([row({ capitalCost: '1.00', proceeds: '1.00', sellingExpenses: z }, { openingUcc: z })],
    [{ ...land, proceeds: '20000.00' }]);
  invalid({ ...whole, ...interest('90071992547408.92') }, 'farming');
  invalid({ ...change({ proceeds: '101000.02' }, { openingUcc: '100000.00' }), ...interest(max) }, 'farmLandSales');
});

test('all eight farm classes can appear once, with buildings and equipment on separate worksheets', () => {
  // $1000 in each remaining equipment pool. CCA = 200 + 300 + 1000 + 400 + 550.
  const classes = ['1', '3', '6'].map(number => row({ yearAcquired: number === '3' ? 1980 : 2002,
    proceeds: '100000.00', sellingExpenses: z }, { class: number, openingUcc: '100000.00' }));
  const machines = ['8', '10', '12', '16', '50'].map(number => ({ ...row(), class: number,
    dispositions: [], hasPropertyAtYearEnd: true, openingUcc: '1000.00' }));
  const a = estimate(entries([...classes, ...machines]));
  expect(a.amount('9936', 'T2042')).toBe(245000);
  expect(a.amount('9928', 'T2042', 'Area E')).toBe(30000000);
  expect(a.amount('9924', 'T2042', 'Area F')).toBe(2500000);
  expect(a.checklist.map(x => x.code)).not.toContain('FARM_BUILDING_ELECTION');
});

test('the income limit uses both adjusted prices from Calculation A', () => {
  // The entire $5,000 land gain moves to the building. At $85,000 UCC,
  // there is no taxable gain and no terminal loss. Using the old land price
  // would add $2,500 to a full line 15000. Using the old building price
  // would invent a $5,000 cash loss and require an inventory adjustment.
  const a = estimate({ ...entries([row({ sellingExpenses: z }, { openingUcc: '85000.00' })]),
    farming: { ...farm, method: 'cash' }, ...interest(max), capitalGainsDeduction: null });
  expect(a.amount('15000')).toBe(Number.MAX_SAFE_INTEGER);
  expect(a.amount('14100')).toBe(0);
  expect(a.lines('T1')).not.toContain('12700');
});
