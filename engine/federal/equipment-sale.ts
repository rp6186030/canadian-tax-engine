// Schedule 3 E (25), Part 3 line 5. Keep the entered cents even for T1175.
import { activeClass } from '../input/sections/equipmentSales';
import type { TaxInput } from '../input/types';
import { depreciableGain } from './cca';

export function equipmentSales(input: Pick<TaxInput, 'farmCca' | 'businessCca'>) {
  const section = input.farmCca ? 'farmCca' : 'businessCca';
  const classes = input[section]?.classes ?? [];
  const list = section + '.classes';
  const field = classes.length === 1 ? list + '[0].dispositions' : list;
  const parts = classes.flatMap((row, i) => {
    if (!activeClass(row)) return [];
    return row.dispositions.flatMap((sale, j) => {
      if ('landSale' in sale) return [];
      const { proceeds, sellingExpenses, capitalCost } = sale;
      const path = 'path' in sale ? sale.path + '.' : `${list}[${i}].dispositions[${j}].`;
      return { proceeds, adjustedCostBase: capitalCost, outlaysAndExpenses: sellingExpenses,
        gain: depreciableGain(capitalCost, proceeds, sellingExpenses), depreciable: true,
        priceSources: [{ input: path + 'proceeds' }],
        costs: [{ input: path + 'capitalCost' }, { input: path + 'sellingExpenses' }] };
    });
  });
  return { field, parts };
}
export type EquipmentSales = ReturnType<typeof equipmentSales>;
