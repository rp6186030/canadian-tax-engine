// T1163 E (25) pp. 3–5 and T1175 E (25) pp. 1–3. See docs/agri-programs-2025.md.
import { allowable, nonAllowable, otherIncome, totalA, totalC } from '../input/sections/agriPrograms';
import type { Farm } from '../input/sections/farming';
import type { SupportedTaxInput } from '../input/types';
import { minCents, subtract, ZERO } from '../money';
import type { RateFile } from '../rate-file';
import { equipment9936 } from './business-cca';
import { agriVehicle } from './business-vehicle';
import { equipmentAdjustment, equipmentAreas } from './farm-cca';
import { farmDollars } from './farm-dollars';
import { farmInventory } from './farm-inventory';
import { farmNet14100 } from './farm-loss';
import { businessRows } from './self-employment';
import { show, worksheet, type LineAmount, type Worksheet } from './worksheet';

const homeRows = [
  ['heat', '1', 'Heat'], ['electricity', '2', 'Electricity'], ['insurance', '3', 'Insurance'],
  ['maintenance', '4', 'Maintenance'], ['mortgageInterest', '5', 'Mortgage interest'],
  ['propertyTaxes', '6', 'Property taxes'], ['other', '8', 'Other expenses (specify)'],
] as const;

function homeCosts(sheet: Worksheet, office: NonNullable<Farm['homeOffice']>) {
  const { entered, total } = businessRows(sheet);
  const costs = homeRows.flatMap(([key, line, label]) => {
    const value = farmDollars(office[key], 'farming.homeOffice.' + key);
    return value ? [entered([line, label], value, 'homeOffice.' + key)] : [];
  });
  const current = total('9', 'Subtotal: Add amounts 1 to 8', costs, 'homeOffice');
  const prior = entered(['10', 'Business-use-of-home expenses carryforward claimed on line 9940 of Form T1163, T1164, T1273, or T1274'],
    farmDollars(office.carriedForward, 'farming.homeOffice.carriedForward'), 'homeOffice.carriedForward');
  return { current, prior, all: total('Total', 'Total: Add amounts 9 and 10', [current, prior], 'homeOffice') };
}

export function agriForm(form: Worksheet, file: RateFile, entry: Farm, vehicle: SupportedTaxInput['businessVehicle'],
  cca: SupportedTaxInput['businessCca'], farmCca: SupportedTaxInput['farmCca'], prices: ReadonlyMap<string, LineAmount>) {
  const { input, entered, total, minus, copy } = businessRows(form);
  const sheet = worksheet(file.year, 'T1175', undefined, form.lines);
  const home = entry.homeOffice && homeCosts(sheet, entry.homeOffice);
  const areas = farmCca ? equipmentAreas(sheet, file, farmCca, prices) : undefined;
  const amount = (group: 'income' | 'expenses', row: readonly [string, string]) => {
    const code = row[0];
    const path = group + '.' + code;
    const value = farmDollars(entry[group][code] ?? ZERO, input(path).input);
    const adjustments = code === '9575' ? areas?.recapture : code === '9896' ? areas?.terminal : undefined;
    const current = code === '9896' && home?.current.amount ? home.current : undefined;
    if (current || adjustments?.length) return [equipmentAdjustment(form, row, value, input(path), adjustments ?? [], current)];
    return value ? [entered(row, value, path)] : [];
  };
  const listed = (group: 'income' | 'expenses', row: typeof totalA | typeof totalC) => {
    const value = entry[group][row[0]];
    const path = group + '.' + row[0];
    return value ? entered(row, farmDollars(value, input(path).input), path) : total(row[0], row[1], [], group);
  };
  const a = listed('income', totalA);
  const b = total('Total B', 'Total B: Total of other farming income', otherIncome.flatMap(row => amount('income', row)), 'income');
  const gross = total('9959', 'Gross farming income', [a, b], 'income');
  const c = listed('expenses', totalC);
  const d = total('Total D', 'Total D: Total of allowable expenses', allowable.flatMap(row => amount('expenses', row)), 'expenses');
  const costs: LineAmount[] = [];
  let depreciation: LineAmount | undefined;
  let road: ReturnType<typeof agriVehicle> | undefined;
  for (const row of nonAllowable) {
    if (row[0] === '9820' && vehicle) {
      road = agriVehicle(form, file, vehicle);
      costs.push(road.costs);
    }
    if (row[0] === '9937') {
      if (road?.loan) costs.push(road.loan);
      if (areas || cca || vehicle?.cca) {
        depreciation = equipment9936(sheet, file, cca, vehicle, areas, form);
        costs.push(depreciation);
      }
    }
    costs.push(...amount('expenses', row));
  }
  const e = total('Total E', 'Total E: Total of non-allowable expenses', costs, 'expenses');
  const expenses = total('9968', 'Total expenses', [c, d, e], 'expenses');
  const net = minus('9969', 'Net income (loss) before adjustments', gross, expenses, 'expenses');

  // RC4060 p. 57 tests 9969, before deducting last year's home expenses.
  const prior = home?.prior.amount ? copy('9940', 'Other deductions', home.prior, 'Form T1175, line 10') : null;
  const label = 'Subtotal: Line 9969 minus line 9940';
  const before = prior ? minus('A', label, net, prior, 'homeOffice') : copy('A', label, net, 'Line 9969. Line 9940 is blank');
  const stock = total('B', 'Subtotal: Line 9941 plus line 9942', farmInventory(form, entry, net), 'inventory');
  const adjusted = total('C', 'Subtotal: Amount A plus amount B', [before, stock], 'inventory');
  const after = form.money('9944', 'Net income (loss) after adjustments', adjusted.amount,
    'Sole owner. Use amount C', [adjusted, input('meetsConditions')]);
  const parts = [after];
  if (home?.all.amount && after.amount < ZERO) {
    const loss = subtract(ZERO, after.amount);
    parts.push(form.money('9934', 'Adjustment to business-use-of-home expenses', minCents(home.all.amount, loss),
      `Lesser of home expenses of ${show(home.all.amount)} and the loss of ${show(loss)} on line 9944`, [home.all, after]));
  }
  const actual = total('9946', 'Net farming income (loss)', parts, 'homeOffice');
  const t1 = worksheet(file.year, 'T1', undefined, form.lines);
  t1.money('14099', 'Farming income Gross', gross.amount, 'Form T1163, line 9959', [gross]);
  return farmNet14100(t1, file, entry, actual, !!depreciation?.amount);
}
