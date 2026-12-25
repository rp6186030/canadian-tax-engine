// T2042 E (25), pp. 2–5, T4002 ch. 3, lines 9941 and 9942. See docs/farming-2025.md.
import type { AddedLine } from '../added-lines';
import { EntryError } from '../entry-error';
import { farmExpenses, incomeRows, type Farm } from '../input/sections/farming';
import type { SupportedTaxInput } from '../input/types';
import { floorAtZero, minCents, subtract, ZERO } from '../money';
import type { RateFile } from '../rate-file';
import { UnsupportedError } from '../unsupported-error';
import { farmAdjustment, farmAreas } from './farm-cca';
import { equipment9936 } from './business-cca';
import { motorVehicleExpenses } from './business-vehicle';
import { businessRows } from './self-employment';
import { show, worksheet, type LineAmount } from './worksheet';

export function farmForm(entry: Farm, file: RateFile, vehicle: SupportedTaxInput['businessVehicle'],
  cca: SupportedTaxInput['businessCca'], farmCca: SupportedTaxInput['farmCca'], form = worksheet(file.year, 'T2042')) {
  const { input, entered, total, minus, copy, netIncome } = businessRows(form);
  const areas = farmCca ? farmAreas(form, file, farmCca) : undefined;
  const amount = (group: 'income' | 'expenses', row: readonly [string, string]) => {
    const value = entry[group][row[0]];
    const adjustments = row[0] === '9600' ? areas?.recapture : row[0] === '9790' ? areas?.terminal : undefined;
    if (adjustments?.length) return [farmAdjustment(form, row, value ?? ZERO, input(group + '.' + row[0]), adjustments)];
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
  const stock = entry.inventory;
  const loss = floorAtZero(subtract(ZERO, net.amount));
  if (entry.method === 'cash' && loss && !stock) {
    throw new EntryError('farming.inventory', 'Line 9899 shows a loss. Enter the purchased stock you still held at year-end and the value of all farm stock. Enter zero if none.');
  }
  const adjustments = [net];
  let canAddInventory = false;
  if (stock && entry.method === 'cash') {
    const mandatory = minCents(loss, stock.purchasedValue);
    // T4002 line 9942 allows cash cost for specified animals even above market.
    const limit = floorAtZero(subtract(stock.fairMarketValue, mandatory));
    canAddInventory = stock.optional < limit;
    if (stock.optional > limit) throw new EntryError('farming.inventory.optional',
      'The optional adjustment cannot exceed the market value of all farm stock less the mandatory adjustment. Enter a smaller amount or zero.');
    if (stock.optional) adjustments.push(form.money('9941', 'Optional inventory adjustment included in the current year',
      stock.optional, `Chosen amount, up to ${show(stock.fairMarketValue)} minus ${show(mandatory)} mandatory adjustment`,
      [input('inventory.optional'), input('inventory.fairMarketValue'), net, input('inventory.purchasedValue'), input('method')]));
    if (mandatory) adjustments.push(form.money('9942', 'Mandatory inventory adjustment included in the current year',
      mandatory, `Lesser of the loss of ${show(loss)} and purchased inventory of ${show(stock.purchasedValue)}`,
      [net, input('inventory.purchasedValue'), input('method')]));
  }
  const adjusted = total('4C', 'Net income (loss) after inventory adjustments', adjustments, 'inventory');
  if (adjusted.amount < ZERO) throw new UnsupportedError({
    code: 'FARM_LOSS', field: 'farming', cra: 'T2042 amount 4C and Guide T4002, Chapter 5',
    message: 'A farm loss remains after inventory adjustments. How much you can deduct depends on whether farming was your main source of income. Check Chapter 5 of Guide T4002 or ask the CRA before claiming the loss.'
      + (canAddInventory ? ' With the cash method, you can also choose to add inventory to income, up to its market value. You deduct that amount next year.' : '')
      + (deductions[1]?.amount ? ' You can also choose a smaller depreciation claim or zero.' : ''),
  });
  const share = form.money('5A', 'Your share of amount 4C or the amount from your T5013 slip, Statement of Partnership Income',
    adjusted.amount, 'Sole owner. Use all of amount 4C', [adjusted, input('meetsConditions')]);
  const sum = copy('5B', 'Total', share, 'Amount 5A. Lines 9951 and 9974 are blank');
  const final = copy('5C', 'Net income (loss) after adjustments', sum, 'Amount 5B. Line 9943 is blank');
  return { gross, result: netIncome(final, entry.homeOffice) };
}

export const farmingNet: AddedLine = ({ farming, businessVehicle, businessCca, farmCca }, files) => draft => {
  if (!farming || farming.agriPrograms) return null;
  const { gross, result } = farmForm(farming, files.federal, businessVehicle, businessCca, farmCca,
    worksheet(draft.taxYear, 'T2042', undefined, draft.lines));
  const t1 = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  t1.money('14099', 'Farming income Gross', gross.amount, 'Form T2042, line 9659', [gross]);
  return t1.money('14100', 'Farming income Net', result.amount, 'Form T2042, line 9946', [result]);
};
