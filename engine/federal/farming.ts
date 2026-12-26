// T2042 E (25), pp. 2–5, T4002 ch. 3, lines 9941 and 9942. See docs/farming-2025.md.
import { farmSales } from './farm-building';
import { farmDollars } from './farm-dollars';
import { EntryError } from '../entry-error';
import type { AddedLine } from '../added-lines';
import { agriForm } from './agri-programs';
import { farmInventory } from './farm-inventory';
import { farmExpenses, incomeRows, type Farm } from '../input/sections/farming';
import type { SupportedTaxInput } from '../input/types';
import { cents, ZERO } from '../money';
import type { RateFile } from '../rate-file';
import { farmNet14100 } from './farm-loss';
import { equipmentAdjustment, equipmentAreas } from './farm-cca';
import { equipment9936 } from './business-cca';
import { motorVehicleExpenses } from './business-vehicle';
import { businessRows } from './self-employment';
import { show, worksheet, type LineAmount } from './worksheet';

export function farmForm(entry: Farm, file: RateFile, vehicle: SupportedTaxInput['businessVehicle'],
  cca: SupportedTaxInput['businessCca'], farmCca: SupportedTaxInput['farmCca'], prices: ReadonlyMap<string, LineAmount>,
  form = worksheet(file.year, entry.agriPrograms ? 'T1163' : 'T2042')) {
  if (entry.agriPrograms) return agriForm(form, file, entry, vehicle, cca, farmCca, prices);
  const { input, entered, total, minus, copy, netIncome } = businessRows(form);
  const areas = farmCca ? equipmentAreas(form, file, farmCca, prices) : undefined;
  const amount = (group: 'income' | 'expenses', row: readonly [string, string]) => {
    const value = entry[group][row[0]];
    const adjustments = row[0] === '9600' ? areas?.recapture : row[0] === '9790' ? areas?.terminal : undefined;
    if (adjustments?.length) return [equipmentAdjustment(form, row, value ?? ZERO, input(group + '.' + row[0]), adjustments)];
    return value ? [entered(row, value, group + '.' + row[0])] : [];
  };
  const gross = total('9659', 'Gross income', incomeRows.flatMap(row => amount('income', row)), 'income');
  const before = copy('4A', 'Gross income (line 9659 of Part 3)', gross, 'Line 9659');
  const costs: LineAmount[] = [];
  for (const row of farmExpenses) {
    if (vehicle && row[0] === '9820') costs.push(motorVehicleExpenses(form, file, vehicle));
    costs.push(...amount('expenses', row));
  }
  const subtotal = total('4B', 'Subtotal of expenses', costs, 'expenses');
  const deductions = [subtotal];
  if (areas || cca || vehicle?.cca) deductions.push(equipment9936(form, file, cca, vehicle, areas));
  const expenses = total('9898', 'Total farm expenses', deductions, 'expenses');
  const net = minus('9899', 'Net income (loss) before inventory adjustments', before, expenses, 'expenses');
  const adjustments = [net, ...farmInventory(form, entry, net)];
  const adjusted = total('4C', 'Net income (loss) after inventory adjustments', adjustments, 'inventory');
  const share = form.money('5A', 'Your share of amount 4C or the amount from your T5013 slip, Statement of Partnership Income',
    adjusted.amount, 'Sole owner. Use all of amount 4C', [adjusted, input('meetsConditions')]);
  const sum = copy('5B', 'Total', share, 'Amount 5A. Lines 9951 and 9974 are blank');
  const final = copy('5C', 'Net income (loss) after adjustments', sum, 'Amount 5B. Line 9943 is blank');
  const actual = netIncome(final, entry.homeOffice);
  const t1 = worksheet(file.year, 'T1', undefined, form.lines);
  t1.money('14099', 'Farming income Gross', gross.amount, 'Form T2042, line 9659', [gross]);
  return farmNet14100(t1, file, entry, actual, !!deductions[1]?.amount);
}

export const farmingNet: AddedLine = (input, files) => draft => {
  const { farming, businessVehicle, businessCca, farmCca } = input;
  const sales = farmSales(input);
  const land = sales.land.filter(s => s.use === 'farm');
  if (land.length) {
    const sum = Number(land.reduce((n, s) => n + BigInt(s.proceeds), 0n));
    if (!Number.isSafeInteger(sum)) throw new EntryError('farmLandSales', 'Total proceeds on line 9924 are too large. Check your farm land sales.');
    const total = cents(sum);
    const program = farming?.agriPrograms;
    worksheet(draft.taxYear, program ? 'T1175' : 'T2042', 'Area F', draft.lines).money('9924',
      'Total proceeds from all land dispositions in the year', program ? farmDollars(total, 'farmLandSales') : total,
      land.map(s => show(s.proceeds)).join(' + ') + (program ? ', rounded to the nearest dollar' : ''),
      land.flatMap(s => [{ input: s.path + '.use' }, sales.prices.get(s.path) ?? { input: s.path + '.proceeds' }]));
  }
  if (!farming || !('method' in farming)) return null;
  return farmForm(farming, files.federal, businessVehicle, businessCca, farmCca, sales.prices,
    worksheet(draft.taxYear, farming.agriPrograms ? 'T1163' : 'T2042', undefined, draft.lines));
};
